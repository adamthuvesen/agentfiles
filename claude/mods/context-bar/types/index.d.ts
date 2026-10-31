export type ContextBarCategory = {
  name: string
  tokens: number
}

export type ContextBarSnapshot = {
  /** Categories that occupy the window, largest first. */
  used: ContextBarCategory[]
  free: number
  buffer: number
  /** The window the breakdown measures against (the compaction window when smaller). */
  window: number
  total: number
  autoCompactAt: number | null
}

export type ContextBarTurns = {
  /** Each category's tokens when the latest prompt was sent: what this turn's growth is measured from. */
  base: { total: number; byName: Record<string, number> } | null
  /** The context total at the end of each recent turn, oldest first; a compaction clears it. */
  totals: number[]
}

declare module 'claude-code' {
  interface PluginState {
    'context-bar': { snapshot: ContextBarSnapshot | null; turns: ContextBarTurns; isHidden: boolean }
  }
}
