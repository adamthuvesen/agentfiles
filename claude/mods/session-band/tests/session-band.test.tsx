import type { On, ProcessRunResult } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

const OK: ProcessRunResult = { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false }

const PR_VIEW = JSON.stringify({
  number: 142,
  state: 'OPEN',
  isDraft: false,
  reviewDecision: 'APPROVED',
  statusCheckRollup: [
    { __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' },
    { __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'FAILURE' },
    { __typename: 'CheckRun', status: 'IN_PROGRESS', conclusion: '' },
    { __typename: 'StatusContext', state: 'SUCCESS' },
  ],
})

function stub(on: On, answers: { git: ProcessRunResult; gh: ProcessRunResult }) {
  const runs: string[] = []
  const clock = mock.clock(on)
  on('session.cwd', () => ({ value: '/repo' }))
  on('session.start', () => ({ cwd: '/repo' }))
  on('command.register', () => ({ value: { command: 'band' } }))
  on('process.run', (_engine, e) => {
    runs.push(e.argv.join(' '))
    return { value: e.argv[0] === 'gh' ? answers.gh : answers.git }
  })
  return { runs, clock }
}

async function bandTexts($: Engine, surface: 'terminal' | 'desktop') {
  const ui = await $.ui.mount({
    plugin: 'session-band',
    surface,
    component: 'AbovePrompt',
    props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 120, scroll: { offset: 0, bodyRows: 10 }, view: {} },
  })
  const texts = (await ui.findAll({ type: 'Text' })).map(element => element.text)
  await ui.unmount()
  return texts
}

const start = { cwd: '/repo', surface: 'terminal', isInteractive: true } as const

test('shows the PR summary', async ($, on) => {
  stub(on, { git: { ...OK, stdout: 'true\n' }, gh: { ...OK, stdout: PR_VIEW } })
  // Whatever draws beneath (the engine, or context-bar) stays under the line.
  on('ui.render', (engine, e) => {
    const { Text } = engine.ui.resolve(e)
    return <Text>below</Text>
  })
  await $.session.start(start)
  for (const surface of ['terminal', 'desktop'] as const) {
    const texts = await bandTexts($, surface)
    expect(texts.some(text => /[↑↓]/.test(text))).toBe(false)
    expect(texts.some(text => text.includes('changed'))).toBe(false)
    expect(texts).toContain('PR #142 open')
    expect(texts).toContain('✗ 1')
    expect(texts).toContain('● 1')
    expect(texts).toContain('✓ 2')
    expect(texts).toContain('review: approved')
    expect(texts.at(-1)).toBe('below')
  }
})

test('omits the PR section when gh fails, and hides outside a repo', async ($, on) => {
  const answers = { git: { ...OK, stdout: 'true\n' }, gh: { ...OK, exitCode: 1, stderr: 'no pull requests found' } }
  const { clock } = stub(on, answers)
  on('turn.complete', () => ({ text: '' }))
  // The engine's own band: what the mod yields to outside a repo.
  on('ui.render', (engine, e) => {
    const { Text } = engine.ui.resolve(e)
    return <Text>engine band</Text>
  })
  await $.session.start(start)
  const texts = await bandTexts($, 'terminal')
  expect(texts).toEqual(['engine band'])

  answers.git = { ...OK, exitCode: 128, stderr: 'not a git repository' }
  await $.turn.complete({ answer: '', isAborted: false, turnId: 't', reason: 'answer', durationMs: 1 })
  await clock.advance(1)
  expect(await bandTexts($, 'terminal')).toEqual(['engine band'])
})

test('refreshes after git/gh Bash commands only, and on the poll timer', async ($, on) => {
  const { runs, clock } = stub(on, { git: OK, gh: OK })
  on('tool.call', () => ({ result: 'ok' }))
  await $.session.start(start)
  expect(runs.length).toBe(2)

  await $.tool.call({ tool: 'Bash', command: 'ls -la' })
  await clock.advance(1)
  expect(runs.length).toBe(2)

  await $.tool.call({ tool: 'Bash', command: 'git push origin feat' })
  await clock.advance(1)
  expect(runs.slice(2)).toEqual(['git rev-parse --is-inside-work-tree', 'gh pr view --json number,state,isDraft,statusCheckRollup,reviewDecision'])

  await clock.advance(90_000)
  expect(runs.length).toBe(6)
})

test('unknown and empty completed conclusions do not count as passing', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>below</Text>
  })
  stub(on, { git: OK, gh: { ...OK, stdout: JSON.stringify({
    number: 142, state: 'OPEN', isDraft: false, reviewDecision: null,
    statusCheckRollup: [
      { status: 'COMPLETED', conclusion: '' },
      { status: 'COMPLETED', conclusion: 'FUTURE_CONCLUSION' },
    ],
  }) } })
  await $.session.start(start)
  const texts = await bandTexts($, 'terminal')
  expect(texts).toContain('? 2')
  expect(texts.some(text => text.includes('✓'))).toBe(false)
})

test('malformed PR JSON does not enter stored typed state', async ($, on) => {
  stub(on, { git: OK, gh: { ...OK, stdout: '{"number":"wrong","statusCheckRollup":{}}' } })
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine band</Text>
  })
  await $.session.start(start)
  expect(await bandTexts($, 'terminal')).toEqual(['engine band'])
})
