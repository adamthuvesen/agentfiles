import type { ContextCategory, On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { allocateCells, barSvg, formatShare, formatTokens, legendGroups, turnsToCompact } from '../hooks/register'

const used = (name: string, tokens: number): ContextCategory => ({ name, tokens, color: 'text', isDeferred: false, kind: 'used' })

const WINDOW = 1_000_000
const BUFFER = 33_000

function categories(messages: number): ContextCategory[] {
  const rows = [
    used('System prompt', 3_400),
    used('System tools', 12_000),
    used('MCP tools', 2_600),
    used('Custom agents', 1_100),
    used('Memory files', 4_900),
    used('Skills', 2_200),
    used('Messages', messages),
  ]
  const total = rows.reduce((sum, row) => sum + row.tokens, 0)
  return [
    ...rows,
    { name: 'Free space', tokens: WINDOW - BUFFER - total, color: 'text', isDeferred: false, kind: 'free' },
    { name: 'Autocompact buffer', tokens: BUFFER, color: 'text', isDeferred: false, kind: 'buffer' },
    { name: 'Deferred tools', tokens: 40_000, color: 'text', isDeferred: true, kind: 'deferred' },
  ]
}

function stub(on: On, engineBand?: string) {
  const clock = mock.clock(on)
  const context: { messages: number; gate?: Promise<void>; onRead?: () => void } = { messages: 186_000 }
  on('session.start', () => ({ cwd: '/repo' }))
  on('command.register', () => ({ value: { command: 'context-bar' } }))
  on('prompt.submit', (_engine, e) => ({ text: e.text }))
  on('turn.complete', () => ({ text: '' }))
  on('session.usage', async () => {
    const rows = categories(context.messages)
    // A held read returns what it read before the hold, like a slow usage call.
    context.onRead?.()
    await context.gate
    const total = rows.filter(row => row.kind === 'used').reduce((sum, row) => sum + row.tokens, 0)
    return {
      value: {
        startedAt: 0,
        rateLimits: [],
        context: {
          tokens: total,
          window: WINDOW,
          percent: Math.round((total / WINDOW) * 100),
          breakdown: {
            categories: rows,
            totalTokens: total,
            maxTokens: WINDOW,
            rawMaxTokens: WINDOW,
            autocompactSource: 'model-default',
            percentage: Math.round((total / WINDOW) * 100),
            gridRows: [],
            model: 'claude-opus-5-5',
            memoryFiles: [],
            mcpTools: [],
            agents: [],
            autoCompactThreshold: 950_000,
            isAutoCompactEnabled: true,
            apiUsage: null,
          },
        },
      },
    }
  })
  // The engine draws nothing of its own in this band.
  on('ui.render', (engine, e) => {
    const { Box, Text } = engine.ui.resolve(e)
    return engineBand ? <Text>{engineBand}</Text> : <Box />
  })
  return { clock, context }
}

async function band($: Engine, surface: 'terminal' | 'desktop') {
  const ui = await $.ui.mount({
    plugin: 'context-bar',
    surface,
    component: 'AbovePrompt',
    props: { hasSurvey: false, isWorking: false, maxRows: 10, bodyColumns: 120, scroll: { offset: 0, bodyRows: 10 }, view: {} },
  })
  const texts = (await ui.findAll({ type: 'Text' })).map(element => element.text)
  const svgs = await ui.findAll({ type: 'Svg' })
  const gridCells = (await ui.findAll({ type: 'Box' })).filter(element => typeof element.props.width === 'string')
  await ui.unmount()
  return {
    texts,
    svgCount: svgs.length,
    hasGlyphBar: texts.some(text => text.startsWith('▀')),
    gridWidths: gridCells.map(element => element.props.width),
    legend: texts.filter(text => text.startsWith('■ ')).map(text => text.slice(2)),
  }
}

const start = { cwd: '/repo', surface: 'terminal', isInteractive: true } as const
const run = { args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 160 } } as const

// The bar starts hidden; tests that draw it turn it on first.
async function showBar($: Engine) {
  await $.command.run({ command: 'context-bar', ...run })
}

async function turn($: Engine, clock: { advance: (ms: number) => Promise<void> }, context: { messages: number }, growth: number) {
  await $.prompt.submit({ text: 'go', wait: false, origin: { kind: 'composer' } })
  context.messages += growth
  await $.turn.complete({ answer: '', isAborted: false, turnId: 't', reason: 'answer', durationMs: 1 })
  await clock.advance(1)
}

test('formats tokens and shares the way the header and legend print them', async () => {
  expect([1_000_000, 950_000, 212_200, 4_900, 999].map(formatTokens)).toEqual(['1M', '950k', '212k', '4.9k', '999'])
  expect([186_000, 3_400, 900, 0].map(tokens => formatShare(tokens, WINDOW))).toEqual(['19%', '0.3%', '<0.1%', '0%'])
})

test('every group gets at least one cell and the bar fills its width exactly', async () => {
  const cells = allocateCells([186_000, 200], BUFFER, WINDOW, 100)
  expect(cells.used).toEqual([19, 1])
  expect([...cells.used, cells.free, cells.buffer].reduce((sum, n) => sum + n, 0)).toBe(100)

  const over = allocateCells([1_200_000], BUFFER, WINDOW, 100)
  expect([...over.used, over.free, over.buffer].reduce((sum, n) => sum + n, 0)).toBe(100)
})

test('past the legend limit the smallest categories fold into other', async () => {
  const state = { used: [3, 2, 1].map((n, index) => ({ name: `C${index}`, tokens: n * 1000 })), free: 0, buffer: 0, window: WINDOW, total: 6000, autoCompactAt: null }
  expect(legendGroups(state, null, 3).map(group => group.name)).toEqual(['c0', 'c1', 'c2'])
  const folded = legendGroups(state, { total: 4000, byName: { C1: 1500, C2: 500 } }, 2)
  expect(folded.map(group => [group.name, group.tokens, group.growth])).toEqual([
    ['c0', 3000, 3000],
    ['other', 3000, 1000],
  ])
  expect(folded[1]?.members).toEqual(['C1', 'C2'])
})

test('forecasts turns to compaction from recent growth, and only once it has three turns', async () => {
  const state = { used: [], free: 0, buffer: 0, window: WINDOW, total: 230_000, autoCompactAt: 950_000 }
  expect(turnsToCompact(state, [220_000, 230_000])).toBe(null)
  expect(turnsToCompact(state, [210_000, 220_000, 230_000])).toBe(72)
  expect(turnsToCompact({ ...state, autoCompactAt: null }, [210_000, 220_000, 230_000])).toBe(null)
  expect(turnsToCompact(state, [230_000, 230_050, 230_000])).toBe(null)
})

test('draws the header, the bar and a two-row legend grid in bar order', async ($, on) => {
  const { clock } = stub(on)
  await $.session.start(start)
  await clock.advance(1)
  await showBar($)
  for (const surface of ['terminal', 'desktop'] as const) {
    const view = await band($, surface)
    expect(view.texts).toContain(' 21% ')
    expect(view.texts.some(text => text.includes('compacts at 950k · 738k to go'))).toBe(true)
    // The terminal fits three columns, so two rows hold six groups and skills and agents fold into
    // other; desktop text is narrower per column, so four columns hold all seven.
    const expected = {
      terminal: { names: ['messages', 'tools', 'memory', 'system', 'mcp', 'other'], width: '33%' },
      desktop: { names: ['messages', 'tools', 'memory', 'system', 'mcp', 'skills', 'agents'], width: '25%' },
    }[surface]
    expect(view.legend.map(text => text.split(' ')[0])).toEqual(expected.names)
    expect(view.gridWidths.filter(width => width === expected.width).length).toBe(expected.names.length)
    expect(view.texts).toContain('186k 19%')
    expect(view.texts.some(text => /free|buffer|deferred/.test(text))).toBe(false)
    // Desktop draws the bar as one SVG (proportional fonts overflow a glyph run); the terminal as text.
    expect(view.svgCount).toBe(surface === 'desktop' ? 1 : 0)
    expect(view.hasGlyphBar).toBe(surface === 'terminal')
  }
})

test('shows what this turn added, then a forecast once three turns have run', async ($, on) => {
  const { clock, context } = stub(on)
  await $.session.start(start)
  await clock.advance(1)
  await showBar($)

  await turn($, clock, context, 5_000)
  let view = await band($, 'terminal')
  // The header's turn total, and messages' own growth in front of its size.
  expect(view.texts).toContain('+5k')
  expect(view.texts).toContain('+5k 191k 19%')
  expect(view.texts).toContain(' this turn')
  expect(view.texts.some(text => text.includes('to go'))).toBe(true)

  await turn($, clock, context, 5_000)
  await turn($, clock, context, 5_000)
  view = await band($, 'terminal')
  // 227.2k used, 5k a turn: (950k - 227.2k) / 5k rounds up to 145.
  expect(view.texts.some(text => text.includes('~145 turns to compact at 950k'))).toBe(true)
})

test('a subagent turn does not count toward the main forecast', async ($, on) => {
  const { clock, context } = stub(on)
  await $.session.start(start)
  await clock.advance(1)
  await showBar($)

  for (let index = 0; index < 3; index += 1) {
    context.messages += 5_000
    await $.turn.complete({ answer: '', isAborted: false, turnId: `sub-${index}`, reason: 'answer', durationMs: 1, agentId: 'agent-1' })
    await clock.advance(1)
  }

  const view = await band($, 'terminal')
  expect(view.texts.some(text => text.includes('to compact'))).toBe(false)
})

test('a turn that ends during a refresh still refreshes after it', async ($, on) => {
  const { clock, context } = stub(on)
  await $.session.start(start)
  await clock.advance(1)
  await showBar($)
  // Hide it again, so the next toggle shows it and starts the held refresh.
  await showBar($)

  let release = () => {}
  context.gate = new Promise(resolve => { release = resolve })
  const reading = new Promise<void>(resolve => { context.onRead = resolve })
  const shown = showBar($)
  await reading
  context.messages += 50_000
  await $.turn.complete({ answer: '', isAborted: false, turnId: 't', reason: 'answer', durationMs: 1 })
  const ticked = clock.advance(1)
  await new Promise(resolve => setTimeout(resolve, 10))
  release()
  await Promise.all([shown, ticked])
  await clock.advance(1)

  expect((await band($, 'terminal')).texts).toContain(' 26% ')
})

test('/context-bar shows the hidden bar and hides it again', async ($, on) => {
  const { clock } = stub(on, 'engine band')
  await $.session.start(start)
  await clock.advance(1)

  expect((await band($, 'terminal')).texts).toEqual(['engine band'])
  expect((await $.command.run({ command: 'context-bar', ...run })).text).toBe('context-bar shown.')
  const { texts } = await band($, 'terminal')
  expect(texts).toContain(' 21% ')
  // The band below (another plugin's, or the engine's) still draws under the bar.
  expect(texts).toContain('engine band')
  expect((await $.command.run({ command: 'context-bar', ...run })).text).toBe('context-bar hidden.')
  expect((await band($, 'terminal')).texts).toEqual(['engine band'])
})

test('the SVG bar is laid out in percentages, so it fills whatever width the host gives it', async () => {
  const state = { used: [], free: 0, buffer: BUFFER, window: WINDOW, total: 186_400, autoCompactAt: 950_000 }
  const groups = [
    { name: 'messages', color: '#E07A5F', tokens: 186_000, growth: 0, members: ['Messages'] },
    { name: 'other', color: '#94A3B8', tokens: 400, growth: 0, members: ['Skills', 'Custom agents'] },
  ]
  const svg = barSvg(state, groups)
  expect(svg).not.toContain('viewBox')
  expect(svg).toContain('<rect x="0%" y="4" width="18.8%" height="6" fill="#E07A5F"')
  // The 400-token group is far under one cell and still gets one: 0.4% of the bar.
  expect(svg).toContain('<rect x="18.8%" y="4" width="0.4%" height="6" fill="#94A3B8"')
  // The buffer fills the last 33k, and the tick marks the compaction point at 95%.
  expect(svg).toContain('<rect x="96.8%" y="4" width="3.2%"')
  expect(svg).toContain('<rect x="95%" y="1"')
})
