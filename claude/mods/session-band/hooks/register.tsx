import { atom, read, update } from 'claude-code'
import type { EngineInterface, ProcessRunResult, Register } from 'claude-code'

import type { SessionBandPr } from '../types'

const repo = atom({ plugin: 'session-band', key: 'repo' } as const, null)
const isHidden = atom({ plugin: 'session-band', key: 'isHidden' } as const, false)

// gh is slow and rate-limited, so the PR is polled on a timer; the repo check runs on every refresh.
const PR_POLL_MS = 90_000
const GIT_OR_GH = /(^|[\s;&|(])(git|gh)\s/

const FAILED = new Set(['FAILURE', 'ERROR', 'CANCELLED', 'TIMED_OUT', 'ACTION_REQUIRED', 'STARTUP_FAILURE'])
const PENDING = new Set(['PENDING', 'EXPECTED', 'QUEUED', 'IN_PROGRESS', 'WAITING', 'REQUESTED'])

type Check = { status?: string; conclusion?: string; state?: string }
type PrView = {
  number: number
  state: string
  isDraft: boolean
  statusCheckRollup: Check[] | null
  reviewDecision: string | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isCheck(value: unknown): value is Check {
  return isRecord(value) && ['status', 'conclusion', 'state'].every(key => value[key] === undefined || value[key] === null || typeof value[key] === 'string')
}

function isPrView(value: unknown): value is PrView {
  return isRecord(value) && typeof value.number === 'number' && Number.isSafeInteger(value.number)
    && typeof value.state === 'string' && typeof value.isDraft === 'boolean'
    && (value.reviewDecision === null || typeof value.reviewDecision === 'string')
    && (value.statusCheckRollup === null || (Array.isArray(value.statusCheckRollup) && value.statusCheckRollup.every(isCheck)))
}

const FAILED_RUN: ProcessRunResult = { exitCode: -1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false }

let isRefreshing = false
let poll: { cancel: () => void } | null = null

function run($: EngineInterface, argv: string[], cwd: string) {
  return $.process.run(argv, { cwd, timeoutMs: 20_000 }).catch(() => FAILED_RUN)
}

async function readPr($: EngineInterface, cwd: string): Promise<SessionBandPr | null> {
  const ran = await run($, ['gh', 'pr', 'view', '--json', 'number,state,isDraft,statusCheckRollup,reviewDecision'], cwd)
  if (ran.exitCode !== 0) return null

  let view: PrView
  try {
    const parsed: unknown = JSON.parse(ran.stdout)
    if (!isPrView(parsed) || ran.isStdoutTruncated) return null
    view = parsed
  } catch {
    return null
  }
  const pr: SessionBandPr = { number: view.number, state: view.state, isDraft: view.isDraft, passing: 0, failing: 0, pending: 0, unknown: 0, review: view.reviewDecision ?? '' }
  for (const check of view.statusCheckRollup ?? []) {
    // CheckRun items carry status/conclusion; StatusContext items carry state.
    const outcome = check.conclusion || check.state || ''
    if (FAILED.has(outcome)) pr.failing += 1
    else if (PENDING.has(outcome) || PENDING.has(check.status ?? '')) pr.pending += 1
    else if (['SUCCESS', 'NEUTRAL', 'SKIPPED'].includes(outcome)) pr.passing += 1
    else pr.unknown += 1
  }
  return pr
}

async function refresh($: EngineInterface, withPr: boolean): Promise<void> {
  // A reload drops timers, so the poll is (re)started by whichever refresh comes first.
  poll ??= $.clock.every(PR_POLL_MS, () => void refresh($, true))
  if (isRefreshing) return
  isRefreshing = true
  try {
    const cwd = await $.session.cwd()
    const inRepo = await run($, ['git', 'rev-parse', '--is-inside-work-tree'], cwd)
    if (inRepo.exitCode !== 0) {
      await update($, repo, () => null)
      return
    }

    const previousPr = (await read($, repo))?.pr ?? null
    const pr = withPr ? await readPr($, cwd) : previousPr

    await update($, repo, () => ({ pr }))
  } finally {
    isRefreshing = false
  }
}

function describePr(pr: SessionBandPr): string {
  const state = pr.isDraft && pr.state === 'OPEN' ? 'draft' : pr.state.toLowerCase()
  return `PR #${pr.number} ${state}`
}

const REVIEW_LABELS: Record<string, string> = {
  APPROVED: 'review: approved',
  CHANGES_REQUESTED: 'review: changes requested',
  REVIEW_REQUIRED: 'review: required',
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'band', description: 'Toggle the git/PR band above the prompt.' })
    await refresh($, true)
    return next(e)
  })

  // Refreshes run on a timer, outside the dispatch, so they never delay the turn or the tool result.
  on('session.end', ($, e, next) => {
    poll?.cancel()
    poll = null
    return next(e)
  })

  on('turn.complete', ($, e, next) => {
    $.clock.after(0, () => void refresh($, false))
    return next(e)
  })

  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const result = await next(e)
    if (GIT_OR_GH.test(e.command)) $.clock.after(0, () => void refresh($, true))
    return result
  })

  on('command.run', { command: 'band' }, async $ => {
    const hidden = await update($, isHidden, value => !value)
    return { text: hidden ? 'session-band hidden.' : 'session-band shown.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const state = await read($, repo)
    if (e.props.hasSurvey || state === null || (await read($, isHidden))) return next(e)

    const { Box, Text } = $.ui.resolve(e)
    const parts: JSX.Element[] = []
    const pr = state.pr
    if (pr) {
      parts.push(<Text dimColor>{describePr(pr)}</Text>)
      const checks: JSX.Element[] = []
      if (pr.failing > 0) checks.push(<Text color="error">✗ {pr.failing}</Text>)
      if (pr.pending > 0) checks.push(<Text color="warning">● {pr.pending}</Text>)
      if (pr.unknown > 0) checks.push(<Text color="warning">? {pr.unknown}</Text>)
      if (pr.passing > 0) checks.push(<Text dimColor>✓ {pr.passing}</Text>)
      if (checks.length > 0) parts.push(<Box gap={1}>{checks}</Box>)
      const review = REVIEW_LABELS[pr.review]
      if (review) parts.push(<Text dimColor>{review}</Text>)
    }
    if (parts.length === 0) return next(e)

    // Another plugin's band (context-bar) draws beneath this line rather than being replaced by it.
    const below = await next(e)
    return (
      <Box flexDirection="column">
        <Box>
          {parts.flatMap((part, index) => (index === 0 ? [part] : [<Text dimColor> · </Text>, part]))}
        </Box>
        {below}
      </Box>
    )
  })
}
