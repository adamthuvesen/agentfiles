import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { ContextBarSnapshot, ContextBarTurns } from '../types'

const snapshot = atom({ plugin: 'context-bar', key: 'snapshot' } as const, null)
const turns = atom({ plugin: 'context-bar', key: 'turns' } as const, { base: null, totals: [] } as ContextBarTurns)
const isHidden = atom({ plugin: 'context-bar', key: 'isHidden' } as const, true)

// One fixed color per category, so a category keeps its color when the order changes.
const CATEGORY_COLORS: [RegExp, string][] = [
  [/^messages/i, '#E07A5F'],
  [/^system prompt/i, '#6C9BD2'],
  [/^system tools/i, '#5EC4B6'],
  [/^mcp server/i, '#7DD3FC'],
  [/^mcp/i, '#A78BFA'],
  [/agents/i, '#8CC152'],
  [/^memory/i, '#E9C46A'],
  [/^skills/i, '#F28DB2'],
  [/^slash/i, '#F4A261'],
]
// Short legend names leave room for more columns.
const SHORT_NAMES: [RegExp, string][] = [
  [/^system tools/i, 'tools'],
  [/^mcp server instructions/i, 'mcp instructions'],
  [/^custom agents/i, 'agents'],
  [/^memory files/i, 'memory'],
]
const OTHER_COLOR = '#94A3B8'
const LABEL_INK = '#1C1B1A'
const SWATCH = '■'
// Upper half blocks: half a row of color, and the empty lower half keeps the bar clear of the legend.
const BAR_GLYPH = '▀'
const LEGEND_ROWS = 2
// Measured on Claude desktop: a reported column is about 17px, a character about 9px.
const TEXT_COLUMNS_PER_CHAR = 0.55
const MAX_COLUMNS = 4
// Growth smaller than this is noise from the estimate, not something a turn did.
const MIN_GROWTH = 100
const FORECAST_TURNS = 8

// Off the terminal the bar is an SVG: proportional fonts make a run of glyphs overflow its cells.
const SVG_HEIGHT_PX = 14
const SVG_BAR_TOP_PX = 4
const SVG_BAR_PX = 6
// The band's width in pixels is unknown, so the SVG places everything in percentages: drawn
// as an image, its percentages resolve against the box the host gives it. 250 cells of 0.4%
// each keep the smallest category a visible sliver.
const SVG_CELLS = 250
const SVG_GAP_PX = 1.5
// Its own width only has to exceed any band: the host draws it at most as wide as the slot.
const SVG_WIDTH_PX = 4000
const TRACK_FILL = '#8A8A8A'
const BUFFER_FILL = '#C9A227'
const TICK_FILL = '#9CA3AF'

export type LegendGroup = { name: string; color: string; tokens: number; growth: number; members: string[] }

let inFlightRefresh: Promise<void> | null = null
let queuedRefresh: Promise<void> | null = null

function colorFor(name: string): string {
  return CATEGORY_COLORS.find(([pattern]) => pattern.test(name))?.[1] ?? OTHER_COLOR
}

function shortName(name: string): string {
  return SHORT_NAMES.find(([pattern]) => pattern.test(name))?.[1] ?? name.toLowerCase()
}

export function formatTokens(tokens: number): string {
  if (tokens >= 1_000_000) return `${Number((tokens / 1_000_000).toFixed(1))}M`
  if (tokens >= 10_000) return `${Math.round(tokens / 1000)}k`
  if (tokens >= 1000) return `${Number((tokens / 1000).toFixed(1))}k`
  return String(tokens)
}

export function formatShare(tokens: number, window: number): string {
  const share = (tokens / window) * 100
  if (share >= 1) return `${Math.round(share)}%`
  if (share >= 0.1) return `${share.toFixed(1)}%`
  return tokens > 0 ? '<0.1%' : '0%'
}

function formatGrowth(tokens: number): string {
  return tokens >= MIN_GROWTH ? `+${formatTokens(tokens)}` : ''
}

// A refresh asked for during one in flight runs once after it, since the in-flight read may predate the change.
function refresh($: EngineInterface): Promise<void> {
  if (inFlightRefresh === null) {
    inFlightRefresh = readSnapshot($).finally(() => { inFlightRefresh = null })
    return inFlightRefresh
  }
  queuedRefresh ??= inFlightRefresh.catch(() => {}).then(() => {
    queuedRefresh = null
    return refresh($)
  })
  return queuedRefresh
}

async function readSnapshot($: EngineInterface): Promise<void> {
  // `summary` estimates locally; `full` would send a token-count request per tool and memory file.
  const breakdown = (await $.session.usage({ breakdown: 'summary' })).context.breakdown
  if (!breakdown) return
  const sumOf = (kind: string) => breakdown.categories.filter(category => category.kind === kind).reduce((sum, category) => sum + category.tokens, 0)
  const next: ContextBarSnapshot = {
    used: breakdown.categories
      .filter(category => category.kind === 'used' && category.tokens > 0)
      .map(({ name, tokens }) => ({ name, tokens }))
      .sort((a, b) => b.tokens - a.tokens),
    free: sumOf('free'),
    buffer: sumOf('buffer'),
    window: breakdown.rawMaxTokens,
    total: breakdown.totalTokens,
    autoCompactAt: breakdown.isAutoCompactEnabled ? (breakdown.autoCompactThreshold ?? null) : null,
  }
  await update($, snapshot, () => next)
}

// Largest first; past `limit` entries, the tail folds into one `other` group, so the legend
// keeps to its rows and the bar shows exactly the legend's groups.
export function legendGroups(state: ContextBarSnapshot, base: ContextBarTurns['base'], limit: number): LegendGroup[] {
  const groups = state.used.map(category => ({
    name: shortName(category.name),
    color: colorFor(category.name),
    tokens: category.tokens,
    growth: base ? category.tokens - (base.byName[category.name] ?? 0) : 0,
    members: [category.name],
  }))
  if (groups.length <= limit) return groups
  const tail = groups.slice(limit - 1)
  return [
    ...groups.slice(0, limit - 1),
    {
      name: 'other',
      color: OTHER_COLOR,
      tokens: tail.reduce((sum, group) => sum + group.tokens, 0),
      growth: tail.reduce((sum, group) => sum + group.growth, 0),
      members: tail.flatMap(group => group.members),
    },
  ]
}

// Every group that holds tokens gets at least one cell, so each legend color is findable on the bar.
export function allocateCells(used: number[], buffer: number, window: number, width: number): { used: number[]; free: number; buffer: number } {
  const cellsFor = (tokens: number) => (tokens > 0 ? Math.max(1, Math.round((tokens / window) * width)) : 0)
  const usedCells = used.map(cellsFor)
  const bufferCells = cellsFor(buffer)
  let free = width - bufferCells - usedCells.reduce((sum, cells) => sum + cells, 0)
  // Over the window, or rounding up the small ones: take the overflow from the largest segment.
  while (free < 0) {
    const largest = Math.max(...usedCells)
    if (largest <= 1) break
    usedCells[usedCells.indexOf(largest)] = largest - 1
    free += 1
  }
  return { used: usedCells, free: Math.max(0, free), buffer: bufferCells }
}

// The average growth over the last few turns, projected to the compaction point.
export function turnsToCompact(state: ContextBarSnapshot, totals: number[]): number | null {
  if (state.autoCompactAt === null || totals.length < 3) return null
  const recent = totals.slice(-FORECAST_TURNS)
  const perTurn = ((recent.at(-1) ?? 0) - (recent[0] ?? 0)) / (recent.length - 1)
  if (perTurn < MIN_GROWTH) return null
  return Math.max(0, Math.ceil((state.autoCompactAt - state.total) / perTurn))
}

export function barSvg(state: ContextBarSnapshot, groups: LegendGroup[]): string {
  const cells = allocateCells(
    groups.map(group => group.tokens),
    state.buffer,
    state.window,
    SVG_CELLS,
  )
  const percentOf = (share: number) => `${Number((share * 100).toFixed(3))}%`
  const at = (cell: number) => percentOf(cell / SVG_CELLS)
  const bar = (x: string, width: string, fill: string, opacity = 1) =>
    `<rect x="${x}" y="${SVG_BAR_TOP_PX}" width="${width}" height="${SVG_BAR_PX}" fill="${fill}" fill-opacity="${opacity}"/>`
  const segments: string[] = []
  // A gap is a black stroke in the mask, so it shows the band's own background whatever its theme.
  const gaps: string[] = []
  let cell = 0
  groups.forEach((group, index) => {
    const span = cells.used[index] ?? 0
    if (span <= 0) return
    segments.push(bar(at(cell), at(span), group.color))
    cell += span
    gaps.push(`<rect x="${at(cell)}" y="0" width="${SVG_GAP_PX}" height="${SVG_HEIGHT_PX}" fill="black"/>`)
  })
  if (cells.buffer > 0) segments.push(bar(at(SVG_CELLS - cells.buffer), at(cells.buffer), BUFFER_FILL, 0.55))
  const tick =
    state.autoCompactAt === null
      ? ''
      : `<rect x="${percentOf(state.autoCompactAt / state.window)}" y="1" width="2" height="${SVG_HEIGHT_PX - 2}" rx="1" fill="${TICK_FILL}"/>`
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${SVG_WIDTH_PX}" height="${SVG_HEIGHT_PX}">`,
    `<clipPath id="bar"><rect x="0" y="${SVG_BAR_TOP_PX}" width="100%" height="${SVG_BAR_PX}" rx="${SVG_BAR_PX / 2}"/></clipPath>`,
    `<mask id="gaps"><rect width="100%" height="100%" fill="white"/>${gaps.join('')}</mask>`,
    `<g clip-path="url(#bar)" mask="url(#gaps)">${bar('0', '100%', TRACK_FILL, 0.22)}${segments.join('')}</g>`,
    tick,
    '</svg>',
  ].join('')
}

// Fixed light fills, not theme keys: the light theme's `success` is a dark green the dark label ink disappears on.
function levelColor(percent: number): string {
  if (percent >= 80) return '#F08A80'
  if (percent >= 50) return '#F2C35B'
  return '#8FD19E'
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'context-bar', description: 'Toggle the context-window bar above the prompt (hidden by default).' })
    const result = await next(e)
    $.clock.after(0, () => void refresh($))
    return result
  })

  // The window as the prompt is sent is the base this turn's growth is measured from.
  on('prompt.submit', async ($, e, next) => {
    const state = await read($, snapshot)
    if (state) {
      const base = { total: state.total, byName: Object.fromEntries(state.used.map(category => [category.name, category.tokens])) }
      await update($, turns, value => ({ ...value, base }))
    }
    return next(e)
  })

  // The fill moves with each API response, mid-turn included; refreshes run off the dispatch.
  on('session.measure', ($, e, next) => {
    if (e.changed.includes('context')) $.clock.after(0, () => void refresh($))
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    // A subagent's turns are not the main session's growth; counting them
    // inflates the forecast toward a premature compact prediction.
    if (e.agentId !== undefined) return next(e)
    $.clock.after(0, async () => {
      await refresh($)
      const state = await read($, snapshot)
      if (state) await update($, turns, value => ({ ...value, totals: [...value.totals, state.total].slice(-FORECAST_TURNS) }))
    })
    return next(e)
  })

  // A compaction resets the window, so growth and the forecast start over.
  on('session.compact', async ($, e, next) => {
    const result = await next(e)
    await update($, turns, () => ({ base: null, totals: [] }))
    $.clock.after(0, () => void refresh($))
    return result
  })

  on('command.run', { command: 'context-bar' }, async $ => {
    const hidden = await update($, isHidden, value => !value)
    if (!hidden) await refresh($)
    return { text: hidden ? 'context-bar hidden.' : 'context-bar shown.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const state = await read($, snapshot)
    if (e.props.hasSurvey || state === null || state.window <= 0 || (await read($, isHidden))) return next(e)
    const { base, totals } = await read($, turns)

    const elements = $.ui.resolve(e)
    const { Box, Text } = elements
    const width = Math.max(20, e.props.bodyColumns - 2)
    // The terminal draws its [-] collapse mark over the band's top-right corner.
    const headerWidth = e.surface === 'terminal' ? width - 4 : width
    const percent = Math.round((state.total / state.window) * 100)

    // Columns come from the widest name; the legend keeps to two rows of them, `other` folding the rest.
    // Off the terminal, text is proportional and about half a reported column per character.
    const charColumns = e.surface === 'terminal' ? 1 : TEXT_COLUMNS_PER_CHAR
    const cellWidth = Math.ceil((Math.max(...state.used.map(category => shortName(category.name).length)) + 2 + 3 * 6) * charColumns) + 3
    const columns = Math.max(1, Math.min(MAX_COLUMNS, Math.floor(width / cellWidth)))
    const groups = legendGroups(state, base, columns * LEGEND_ROWS)

    const turnGrowth = base ? formatGrowth(state.total - base.total) : ''
    const forecast = turnsToCompact(state, totals)
    const header = (
      <Box justifyContent="space-between" width={headerWidth}>
        <Box gap={1}>
          <Text bold>◆ context</Text>
          <Text>
            {formatTokens(state.total)} <Text dimColor>of {formatTokens(state.window)}</Text>
          </Text>
          <Text backgroundColor={levelColor(percent)} color={LABEL_INK} bold>
            {` ${percent}% `}
          </Text>
          {turnGrowth ? (
            <Text>
              <Text color="success">{turnGrowth}</Text>
              <Text dimColor> this turn</Text>
            </Text>
          ) : null}
        </Box>
        {state.autoCompactAt !== null ? (
          <Text dimColor>
            {forecast !== null
              ? `~${forecast} ${forecast === 1 ? 'turn' : 'turns'} to compact at ${formatTokens(state.autoCompactAt)}`
              : `compacts at ${formatTokens(state.autoCompactAt)} · ${formatTokens(Math.max(0, state.autoCompactAt - state.total))} to go`}
          </Text>
        ) : null}
      </Box>
    )

    // The terminal's table carries an Svg that draws nothing, so branch on the surface, not the table.
    const Svg = e.surface !== 'terminal' && 'Svg' in elements ? elements.Svg : null
    const cells = allocateCells(
      groups.map(group => group.tokens),
      state.buffer,
      state.window,
      width,
    )
    const bar = Svg ? (
      <Box width={width}>
        <Svg
          source={barSvg(state, groups)}
          alt={`Context ${percent}% full: ${groups.map(group => `${group.name} ${formatShare(group.tokens, state.window)}`).join(', ')}`}
          height={SVG_HEIGHT_PX}
        />
      </Box>
    ) : (
      <Box>
        {groups.map((group, index) => ((cells.used[index] ?? 0) > 0 ? <Text color={group.color}>{BAR_GLYPH.repeat(cells.used[index] ?? 0)}</Text> : null))}
        {cells.free > 0 ? <Text dimColor>{BAR_GLYPH.repeat(cells.free)}</Text> : null}
        {cells.buffer > 0 ? <Text color="warning" dimColor>{BAR_GLYPH.repeat(cells.buffer)}</Text> : null}
      </Box>
    )

    // Left to right in the bar's order, in equal-width columns so the swatches line up. In each
    // column the name gives way first (truncating), and the numbers are one right-aligned run,
    // so they end on the column's edge and can never overlap each other.
    const rows = Array.from({ length: Math.ceil(groups.length / columns) }, (_, row) => groups.slice(row * columns, (row + 1) * columns))
    const legend = (
      <Box flexDirection="column" width={width}>
        {rows.map(row => (
          <Box>
            {row.map(group => (
              <Box width={`${Math.floor(100 / columns)}%`} paddingRight={3}>
                <Box flexGrow={1} flexShrink={1} marginRight={1}>
                  <Text wrap="truncate">
                    <Text color={group.color}>{SWATCH}</Text> {group.name}
                  </Text>
                </Box>
                <Box flexShrink={0}>
                  <Text>
                    {formatGrowth(group.growth) ? <Text color="success">{formatGrowth(group.growth)} </Text> : null}
                    {formatTokens(group.tokens)} <Text dimColor>{formatShare(group.tokens, state.window)}</Text>
                  </Text>
                </Box>
              </Box>
            ))}
          </Box>
        ))}
      </Box>
    )

    const below = await next(e)
    return (
      <Box flexDirection="column">
        <Box flexDirection="column" paddingX={1}>
          {header}
          {bar}
          {legend}
        </Box>
        {below}
      </Box>
    )
  })
}
