export type PrCheck = { name: string; status: 'failing' | 'pending' | 'passing' | 'unknown' }

export type PrThread = { path: string; line: number | null; author: string; firstLine: string }

export type PrSummary = {
  number: number
  title: string
  url: string
  state: string
  isDraft: boolean
  mergeable: string
  reviewDecision: string
  checks: PrCheck[]
  threads: PrThread[]
}

export type PrView =
  | { kind: 'loading' }
  | { kind: 'none' }
  | { kind: 'error'; message: string }
  | { kind: 'pr'; pr: PrSummary }
  | { kind: 'incomplete'; pr: PrSummary; message: string }

declare module 'claude-code' {
  interface PluginState {
    'pr-cockpit': { view: PrView; isFetching: boolean }
  }
}
