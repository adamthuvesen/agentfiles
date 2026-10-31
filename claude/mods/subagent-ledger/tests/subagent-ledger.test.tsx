import type { Engine, MockClock, Mounted } from 'claude-code/testing'
import type { On, TurnUsage } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

const SPAWN_BASE = { prompt: 'p', provider: { plugin: 'engine', tier: 'core' }, parentModel: 'opus', fork: false } as const

function stubEngine(on: On): MockClock {
  const clock = mock.clock(on, { now: 1_000_000 })
  let spawned = 0
  on('agent.spawn', (_engine, e) => ({ model: 'opus', agentId: e.resume?.agentId ?? `agent-${++spawned}` }))
  on('agent.list', () => ({ value: [] }))
  on('turn.complete', () => ({ text: '' }))
  on('turn.step', async function* (_engine, e) {
    const usage: TurnUsage = { model: 'opus', input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 50_000, cache_creation_input_tokens: 3000 }
    return { turnId: e.turnId, index: e.index, answer: '', toolUses: [], stopReason: 'end_turn', usage }
  })
  on('ui.render', { component: 'Spinner' }, (engine, e) => {
    const { Text } = engine.ui.resolve(e)
    return <Text>{`${e.props.word}${e.props.suffix}`}</Text>
  })
  return clock
}

function mountPane($: Engine, surface: 'terminal' | 'desktop' = 'terminal') {
  return $.ui.mount({
    plugin: 'subagent-ledger', surface, component: 'Pane', requestId: 'subagents',
    props: { title: 'Subagents', bodyColumns: 120 } as never,
  })
}

async function paneRows(pane: Mounted<'terminal' | 'desktop', 'Pane'>) {
  const rows = await pane.findAll({ type: 'Text', text: /^● / })
  const footer = await pane.find({ type: 'Text', text: / agents · / })
  return { rows: rows.map(row => ({ text: row.text, props: row.props })), footer: footer?.text }
}

async function step($: Engine, agentId: string | undefined, index: number) {
  const stream = $.turn.step({ turnId: 't', index, model: 'opus', messageCount: 1, agentId })
  for await (const _chunk of stream) { /* drain */ }
  return stream.result
}

async function spawn($: Engine, subagentType: string, description: string, background: boolean) {
  return $.agent.spawn({ ...SPAWN_BASE, tool_use_id: `tu-${description}`, subagentType, description, background })
}

const COMPLETE = { answer: '', durationMs: 1, isAborted: false, turnId: 't' } as const

test('tracks steps and tokens per agent and ends it on its turn.complete', async ($, on) => {
  const clock = stubEngine(on)
  const { agentId } = await spawn($, 'researcher', 'find the event', false)
  expect(agentId).toBe('agent-1')
  await step($, agentId, 0)
  await step($, agentId, 1)
  await step($, undefined, 0) // main loop step: not counted
  await clock.advance(134_000)
  await $.turn.complete({ ...COMPLETE, agentId, reason: 'answer' })

  const { rows, footer } = await paneRows(await mountPane($))
  expect(rows.map(row => row.text)).toEqual(['● researcher — find the event · 2m14s · 2 steps · 108k tok'])
  expect(rows[0]?.props).toMatchObject({ dimColor: true })
  expect(footer).toBe('1 agents · 0 running · 0 failed · 2 steps · in 2k · out 400 · cache read 100k · cache write 6k')
})

test('a background agent stays running after its tool call until its own turn ends, and an error marks it failed', async ($, on) => {
  stubEngine(on)
  const { agentId } = await spawn($, 'implementer', 'build it', true)
  await step($, agentId, 0)
  const pane = await mountPane($)
  expect((await paneRows(pane)).rows[0]?.props).toMatchObject({ bold: true })
  await $.turn.complete({ ...COMPLETE, agentId, reason: 'error' })
  expect((await paneRows(pane)).rows[0]?.props).toMatchObject({ color: 'error' })
})

test('a resume reopens the agent\'s row and keeps its usage', async ($, on) => {
  stubEngine(on)
  const { agentId } = await spawn($, 'researcher', 'find the event', false)
  await step($, agentId, 0)
  await $.turn.complete({ ...COMPLETE, agentId, reason: 'answer' })
  await $.agent.spawn({ ...SPAWN_BASE, tool_use_id: 'tu-resume', subagentType: 'researcher', description: 'follow up', background: false, resume: { agentId: agentId! } })
  await step($, agentId, 0)

  const { rows, footer } = await paneRows(await mountPane($))
  expect(rows.map(row => row.text)).toEqual(['● researcher — find the event · 0s · 2 steps · 108k tok'])
  expect(rows[0]?.props).toMatchObject({ bold: true })
  expect(footer).toMatch(/^1 agents · 1 running · /)
})

test('ignores steps from loops the agent list does not name (engine forks)', async ($, on) => {
  stubEngine(on)
  await step($, 'compaction-fork', 0)
  expect((await paneRows(await mountPane($))).rows).toEqual([])
})

for (const surface of ['terminal', 'desktop'] as const) {
  test(`spinner counts running agents on ${surface}`, async ($, on) => {
    stubEngine(on)
    const props = { word: 'Sauteing', message: null, suffix: '…', mode: 'requesting' } as const
    const idle = await $.ui.mount({ plugin: 'subagent-ledger', surface, component: 'Spinner', props })
    expect(JSON.stringify(await idle.drawn())).not.toMatch(/agent/)

    await spawn($, 'researcher', 'a', true)
    await spawn($, 'reviewer', 'b', true)
    const busy = await $.ui.mount({ plugin: 'subagent-ledger', surface, component: 'Spinner', props })
    expect(JSON.stringify(await busy.drawn())).toMatch(/… · 2 agents/)
  })

  test(`pane lists running first, then finished newest first, with totals on ${surface}`, async ($, on) => {
    const clock = stubEngine(on)
    const first = await spawn($, 'researcher', 'old done', false)
    await clock.advance(1000)
    const second = await spawn($, 'reviewer', 'new failed', false)
    await clock.advance(1000)
    const third = await spawn($, 'implementer', 'still going', true)
    await step($, third.agentId, 0)
    await clock.advance(1000)
    await $.turn.complete({ ...COMPLETE, agentId: first.agentId, reason: 'answer' })
    await clock.advance(1000)
    await $.turn.complete({ ...COMPLETE, agentId: second.agentId, reason: 'aborted' })

    const { rows, footer } = await paneRows(await mountPane($, surface))
    expect(rows.map(row => row.text)).toEqual([
      '● implementer (bg) — still going · 2s · 1 steps · 54k tok',
      '● reviewer — new failed · 3s · 0 steps · 0 tok',
      '● researcher — old done · 3s · 0 steps · 0 tok',
    ])
    expect(rows[0]?.props).toMatchObject({ bold: true })
    expect(rows[1]?.props).toMatchObject({ color: 'error' })
    expect(rows[2]?.props).toMatchObject({ dimColor: true })
    expect(footer).toMatch(/^3 agents · 1 running · 1 failed · 1 steps · /)
  })
}
