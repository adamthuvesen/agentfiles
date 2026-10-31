export type SubagentStatus = 'running' | 'done' | 'failed'

export type SubagentRecord = {
  agentId: string
  type: string
  description: string
  isBackground: boolean
  status: SubagentStatus
  startedAt: number
  endedAt?: number
  /** Model requests the agent made (`turn.step` events). */
  steps: number
  inputTokens: number
  outputTokens: number
  cacheReadTokens: number
  cacheWriteTokens: number
}

declare module 'claude-code' {
  interface PluginState {
    'subagent-ledger': { agents: SubagentRecord[] }
  }
}
