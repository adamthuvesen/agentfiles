export type SessionBandPr = {
  number: number
  state: string
  isDraft: boolean
  passing: number
  failing: number
  pending: number
  unknown: number
  review: string
}

export type SessionBandRepo = {
  pr: SessionBandPr | null
}

declare module 'claude-code' {
  interface PluginState {
    'session-band': { repo: SessionBandRepo | null; isHidden: boolean }
  }
}
