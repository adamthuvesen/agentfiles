import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, Timer, TurnUsage } from 'claude-code'

import type { SubagentRecord } from '../types'

const PANE = 'subagents'
const MAX_RECORDS = 200
const agents = atom({ plugin: 'subagent-ledger', key: 'agents' } as const, [])

// Engine forks (compaction, memory) carry agent ids that $.agent.list() never
// names. Remember them so each later step skips the lookup.
const unlistedAgentIds = new Set<string>()
let redraw: Timer | undefined

function totalTokens(agent: SubagentRecord): number {
  return agent.inputTokens + agent.outputTokens + agent.cacheReadTokens + agent.cacheWriteTokens
}

function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000))
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m${String(seconds % 60).padStart(2, '0')}s`
  return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}m`
}

function formatTokens(count: number): string {
  if (count < 1000) return String(count)
  if (count < 1_000_000) return `${Math.round(count / 1000)}k`
  return `${(count / 1_000_000).toFixed(1)}M`
}

// Running first (newest start first), then finished (newest end first).
function inDisplayOrder(list: readonly SubagentRecord[]): SubagentRecord[] {
  const running = list.filter(agent => agent.status === 'running').sort((a, b) => b.startedAt - a.startedAt)
  const finished = list
    .filter(agent => agent.status !== 'running')
    .sort((a, b) => (b.endedAt ?? b.startedAt) - (a.endedAt ?? a.startedAt))
  return [...running, ...finished]
}

function newRecord(agentId: string, type: string, description: string, isBackground: boolean, startedAt: number): SubagentRecord {
  return {
    agentId, type, description, isBackground, startedAt,
    status: 'running', steps: 0,
    inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0,
  }
}

// A step from an agent this ledger did not see start (it began before the mod
// loaded): adopt it from the engine's own agent list, start time approximate.
async function adoptUnseenAgent($: EngineInterface, agentId: string): Promise<boolean> {
  if (unlistedAgentIds.has(agentId)) return false
  const known = (await read($, agents)).some(agent => agent.agentId === agentId)
  if (known) return true
  const listed = (await $.agent.list()).find(info => info.id === agentId)
  if (listed === undefined) {
    unlistedAgentIds.add(agentId)
    return false
  }
  const startedAt = await $.clock.now()
  await update($, agents, list => [...list, newRecord(agentId, listed.type, listed.description, false, startedAt)].slice(-MAX_RECORDS))
  return true
}

async function recordStep($: EngineInterface, agentId: string, usage: TurnUsage | null): Promise<void> {
  if (!(await adoptUnseenAgent($, agentId))) return
  await update($, agents, list =>
    list.map(agent =>
      agent.agentId !== agentId ? agent : {
        ...agent,
        // A finished agent that steps again was resumed (SendMessage).
        status: 'running',
        endedAt: undefined,
        steps: agent.steps + 1,
        inputTokens: agent.inputTokens + (usage?.input_tokens ?? 0),
        outputTokens: agent.outputTokens + (usage?.output_tokens ?? 0),
        cacheReadTokens: agent.cacheReadTokens + (usage?.cache_read_input_tokens ?? 0),
        cacheWriteTokens: agent.cacheWriteTokens + (usage?.cache_creation_input_tokens ?? 0),
      },
    ),
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'subagents', description: 'Show this session\'s subagents: status, time, steps, tokens' })
    // Running rows show a live duration, so redraw while any agent runs.
    redraw?.cancel()
    redraw = $.clock.every(1000, () => {
      void read($, agents).then(list => {
        if (list.some(agent => agent.status === 'running')) $.ui.invalidate('ui.render')
      })
    })
    return next(e)
  })

  on('session.end', ($, e, next) => {
    redraw?.cancel()
    redraw = undefined
    return next(e)
  })

  on('command.run', { command: 'subagents' }, async $ => {
    await $.ui.open({ id: PANE, title: 'Subagents' })
    return { text: 'Subagents pane opened.' }
  })

  // The Agent tool's spawn: the one event that holds type, description and
  // background together with the agent id its later turn events carry.
  on('agent.spawn', async ($, e, next) => {
    const started = await next(e)
    if (started.agentId === undefined) return started
    const agentId = started.agentId
    const startedAt = await $.clock.now()
    await update($, agents, list => {
      // A resume (SendMessage) spawns under the existing id: reopen that row and keep its usage.
      if (list.some(agent => agent.agentId === agentId)) {
        return list.map(agent => (agent.agentId === agentId ? { ...agent, status: 'running', endedAt: undefined } : agent))
      }
      return [...list, newRecord(agentId, e.subagentType, e.description, e.background, startedAt)].slice(-MAX_RECORDS)
    })
    return started
  })

  on('turn.step', async function* ($, e, next) {
    const response = yield* next(e)
    if (e.agentId !== undefined) await recordStep($, e.agentId, response.usage)
    return response
  })

  // A subagent's run ends with its own turn.complete, for background agents
  // too (their Agent tool call returns at once, long before this).
  on('turn.complete', async ($, e, next) => {
    const agentId = e.agentId
    if (agentId !== undefined) {
      const endedAt = await $.clock.now()
      const status = e.reason === 'answer' ? 'done' : 'failed'
      await update($, agents, list =>
        list.map(agent => (agent.agentId === agentId ? { ...agent, status, endedAt } : agent)),
      )
    }
    return next(e)
  })

  on('ui.render', { component: 'Spinner' }, async ($, e, next) => {
    const runningCount = (await read($, agents)).filter(agent => agent.status === 'running').length
    if (runningCount === 0) return next(e)
    const label = runningCount === 1 ? '1 agent' : `${runningCount} agents`
    return next({ ...e, props: { ...e.props, suffix: `${e.props.suffix} · ${label}` } })
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const list = inDisplayOrder(await read($, agents))
    const now = await $.clock.now()
    if (list.length === 0) return <Text dimColor>No subagents yet this session.</Text>

    const runningCount = list.filter(agent => agent.status === 'running').length
    const failedCount = list.filter(agent => agent.status === 'failed').length
    const steps = list.reduce((sum, agent) => sum + agent.steps, 0)
    const sum = (field: 'inputTokens' | 'outputTokens' | 'cacheReadTokens' | 'cacheWriteTokens') =>
      list.reduce((total, agent) => total + agent[field], 0)
    const room = Math.max(1, (e.viewport?.rows ?? 24) - 5)

    return (
      <Box flexDirection="column">
        {list.slice(0, room).map(agent => {
          const duration = formatDuration((agent.endedAt ?? now) - agent.startedAt)
          const background = agent.isBackground ? ' (bg)' : ''
          const line = `● ${agent.type}${background} — ${agent.description} · ${duration} · ${agent.steps} steps · ${formatTokens(totalTokens(agent))} tok`
          if (agent.status === 'failed') return <Text color="error" wrap="truncate-end">{line}</Text>
          if (agent.status === 'running') return <Text bold wrap="truncate-end">{line}</Text>
          return <Text dimColor wrap="truncate-end">{line}</Text>
        })}
        {list.length > room && <Text dimColor>… {list.length - room} more</Text>}
        <Text> </Text>
        <Text dimColor wrap="truncate-end">
          {`${list.length} agents · ${runningCount} running · ${failedCount} failed · ${steps} steps · ` +
            `in ${formatTokens(sum('inputTokens'))} · out ${formatTokens(sum('outputTokens'))} · ` +
            `cache read ${formatTokens(sum('cacheReadTokens'))} · cache write ${formatTokens(sum('cacheWriteTokens'))}`}
        </Text>
      </Box>
    )
  })
}
