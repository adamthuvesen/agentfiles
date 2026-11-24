import { atom, read, update } from 'claude-code'
import type { EngineInterface, ProcessRunResult, Register, Timer } from 'claude-code'

import type { PrSummary, PrThread, PrView } from '../types'
import { parsePr, parseRepo, parseThreadPage } from './github'

const PANE = 'pr-cockpit'
const REFRESH_MS = 60_000
const PR_FIELDS = 'number,title,url,state,isDraft,mergeable,reviewDecision,statusCheckRollup,headRefName'
const THREADS_QUERY = `query($owner: String!, $name: String!, $number: Int!, $cursor: String) {
  repository(owner: $owner, name: $name) { pullRequest(number: $number) { reviewThreads(first: 50, after: $cursor) { pageInfo { hasNextPage endCursor } nodes {
    isResolved path line comments(first: 1) { nodes { author { login } body } }
  } } } }
}`

const view = atom({ plugin: 'pr-cockpit', key: 'view' } as const, { kind: 'loading' })
const isFetching = atom({ plugin: 'pr-cockpit', key: 'isFetching' } as const, false)

function ghFailed(ran: ProcessRunResult): { kind: 'error'; message: string } {
  return { kind: 'error', message: `gh failed: ${ran.stderr.trim().split('\n')[0] || `exit ${ran.exitCode}`}` }
}

async function fetchView($: EngineInterface): Promise<PrView> {
  const cwd = await $.session.cwd()
  const gh = (args: string[]) => $.process.run(['gh', ...args], { cwd, timeoutMs: 30_000 })
  const [prRun, repoRun] = await Promise.all([
    gh(['pr', 'view', '--json', PR_FIELDS]),
    gh(['repo', 'view', '--json', 'owner,name']),
  ])
  if (prRun.exitCode !== 0) return /no pull requests found/i.test(prRun.stderr) ? { kind: 'none' } : ghFailed(prRun)
  if (repoRun.exitCode !== 0) return ghFailed(repoRun)

  if (prRun.isStdoutTruncated || repoRun.isStdoutTruncated) return { kind: 'error', message: 'gh returned truncated JSON' }
  const summary = parsePr(prRun.stdout)
  const repo = parseRepo(repoRun.stdout)
  let cursor: string | null = null
  const seen = new Set<string>()
  try {
    do {
      const threadsRun = await gh([
        'api', 'graphql', '-f', `query=${THREADS_QUERY}`,
        '-f', `owner=${repo.owner}`, '-f', `name=${repo.name}`, '-F', `number=${summary.number}`,
        ...(cursor === null ? [] : ['-f', `cursor=${cursor}`]),
      ])
      if (threadsRun.exitCode !== 0) return { kind: 'incomplete', pr: summary, message: ghFailed(threadsRun).message }
      if (threadsRun.isStdoutTruncated) throw new Error('gh returned truncated thread JSON')
      const page = parseThreadPage(threadsRun.stdout)
      summary.threads.push(...page.threads)
      cursor = page.nextCursor
      if (cursor !== null) {
        if (seen.has(cursor)) throw new Error('thread pagination repeated a cursor')
        seen.add(cursor)
      }
    } while (cursor !== null)
  } catch (error: unknown) {
    return { kind: 'incomplete', pr: summary, message: `Threads incomplete: ${String(error).split('\n')[0]}` }
  }
  return { kind: 'pr', pr: summary }
}

async function refresh($: EngineInterface): Promise<void> {
  let isClaimed = false
  await update($, isFetching, wasFetching => {
    isClaimed = !wasFetching
    return true
  })
  if (!isClaimed) return

  try {
    const next = await fetchView($).catch(
      (error: unknown): PrView => ({ kind: 'error', message: `gh failed: ${String(error).split('\n')[0]}` }),
    )
    await update($, view, () => next)
  } finally {
    await update($, isFetching, () => false)
  }
}

function threadLabel(thread: PrThread): string {
  const where = thread.line === null ? thread.path : `${thread.path}:${thread.line}`
  return `${where} — ${thread.author}: ${thread.firstLine}`
}

function fixChecksPrompt(pr: PrSummary): string {
  const names = pr.checks.filter(check => check.status === 'failing').map(check => check.name)
  return `PR #${pr.number} has failing checks: ${names.join(', ')}. Investigate the failing runs with \`gh run view --log-failed\` and fix them.`
}

function addressThreadsPrompt(pr: PrSummary): string {
  const list = pr.threads.map(thread => `- ${threadLabel(thread)}`).join('\n')
  return `PR #${pr.number} has ${pr.threads.length} unresolved review threads:\n${list}\nAddress each one.`
}

let autoRefresh: Timer | undefined
function stopRefresh(): void {
  autoRefresh?.cancel()
  autoRefresh = undefined
}
async function syncRefresh($: EngineInterface): Promise<void> {
  const isOpen = (await $.ui.panes()).some(pane => pane.id === PANE)
  if (isOpen) autoRefresh ??= $.clock.every(REFRESH_MS, () => void refresh($))
  else stopRefresh()
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'pr', description: "Show the current branch's PR, its checks and review threads" })
    await update($, isFetching, () => false)
    await syncRefresh($)
    return next(e)
  })

  on('session.end', ($, e, next) => {
    stopRefresh()
    return next(e)
  })

  on('command.run', { command: 'pr' }, async $ => {
    await $.ui.open({ id: PANE, title: 'PR' })
    await syncRefresh($)
    void refresh($)
    return { text: 'PR pane opened.' }
  })

  on('ui.close', async ($, e, next) => {
    const result = await next(e)
    if (e.id === PANE) await syncRefresh($)
    return result
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button } = $.ui.resolve(e)
    const current = await read($, view)
    const fetching = await read($, isFetching)
    const refreshButton = (
      <Button key="refresh" hotkey="r" onPress={() => refresh($)}>
        Refresh
      </Button>
    )

    if (current.kind !== 'pr' && current.kind !== 'incomplete') {
      const status =
        current.kind === 'error' ? (
          <Text color="error">{current.message}</Text>
        ) : (
          <Text dimColor>{current.kind === 'none' ? 'No PR for this branch.' : 'Loading PR…'}</Text>
        )
      return (
        <Box flexDirection="column">
          {status}
          <Box>{refreshButton}</Box>
        </Box>
      )
    }

    const { pr } = current
    const failing = pr.checks.filter(check => check.status === 'failing')
    const pendingCount = pr.checks.filter(check => check.status === 'pending').length
    const unknownCount = pr.checks.filter(check => check.status === 'unknown').length
    const passingCount = pr.checks.filter(check => check.status === 'passing').length
    const facts = [pr.state, pr.isDraft ? 'draft' : undefined, pr.mergeable, pr.reviewDecision, fetching ? 'refreshing…' : undefined]

    return (
      <Box flexDirection="column">
        <Text bold wrap="truncate-end">
          #{pr.number} {pr.title}
        </Text>
        <Text dimColor>{facts.filter(Boolean).join(' · ')}</Text>

        {current.kind === 'incomplete' && <Text color="warning">{current.message}</Text>}
        <Text dimColor>Check display does not establish merge readiness.</Text>
        <Text bold>Checks</Text>
        {pr.checks.length === 0 && <Text dimColor>No checks.</Text>}
        {failing.map(check => (
          <Text color="error" wrap="truncate-end">
            ✗ {check.name}
          </Text>
        ))}
        {unknownCount > 0 && <Text color="warning">{unknownCount} unknown</Text>}
        {pendingCount > 0 && <Text color="warning">{pendingCount} pending</Text>}
        {passingCount > 0 && <Text dimColor>{passingCount} passing</Text>}

        <Text bold>Unresolved threads ({pr.threads.length}{current.kind === 'incomplete' ? '+, incomplete' : ''})</Text>
        {pr.threads.map(thread => (
          <Text wrap="truncate-end">
            {threadLabel(thread)}
          </Text>
        ))}

        <Box>
          {refreshButton}
          {failing.length > 0 && (
            <Button key="fix-checks" hotkey="f" onPress={() => void $.prompt.submit({ text: fixChecksPrompt(pr) })}>
              Fix failing checks
            </Button>
          )}
          {current.kind === 'pr' && pr.threads.length > 0 && (
            <Button key="address-comments" hotkey="a" onPress={() => void $.prompt.submit({ text: addressThreadsPrompt(pr) })}>
              Address comments
            </Button>
          )}
        </Box>
      </Box>
    )
  })
}
