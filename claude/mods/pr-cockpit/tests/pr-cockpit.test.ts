import type { On, ProcessRunResult } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

const OK: ProcessRunResult = { exitCode: 0, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false }

const PR_JSON = JSON.stringify({
  number: 142,
  title: 'Add PR cockpit',
  url: 'https://github.com/acme/repo/pull/142',
  state: 'OPEN',
  isDraft: false,
  mergeable: 'MERGEABLE',
  reviewDecision: 'CHANGES_REQUESTED',
  headRefName: 'adam/feat-pr-cockpit',
  statusCheckRollup: [
    { __typename: 'CheckRun', name: 'lint', status: 'COMPLETED', conclusion: 'FAILURE' },
    { __typename: 'CheckRun', name: 'test', status: 'IN_PROGRESS', conclusion: '' },
    { __typename: 'StatusContext', context: 'deploy', state: 'SUCCESS' },
  ],
})

const THREADS_JSON = JSON.stringify({
  data: { repository: { pullRequest: { reviewThreads: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [
    { isResolved: false, path: 'src/a.ts', line: 12, comments: { nodes: [{ author: { login: 'kim' }, body: 'Rename this.\nIt reads oddly.' }] } },
    { isResolved: true, path: 'src/b.ts', line: 3, comments: { nodes: [{ author: { login: 'kim' }, body: 'Done already.' }] } },
  ] } } } },
})

const PANE_PROPS = {
  title: 'PR',
  isFocused: true,
  bodyColumns: 60,
  placement: 'dock',
  scroll: { offset: 0, bodyRows: 30 },
  view: {},
} as const

function stubGh(on: On, prView: ProcessRunResult, threads?: (argv: readonly string[]) => ProcessRunResult) {
  const submitted: string[] = []
  on('session.cwd', () => ({ value: '/work/repo' }))
  on('process.run', (_engine, e) => {
    const sub = e.argv.slice(1, 3).join(' ')
    if (sub === 'pr view') return { value: prView }
    if (sub === 'repo view') return { value: { ...OK, stdout: JSON.stringify({ owner: { login: 'acme' }, name: 'repo' }) } }
    return { value: threads?.(e.argv) ?? { ...OK, stdout: THREADS_JSON } }
  })
  on('prompt.submit', (_engine, e) => {
    submitted.push(e.text)
    return { text: e.text }
  })
  return submitted
}

test('a failing check shows the Fix button, which submits a prompt naming the check', async ($, on) => {
  const submitted = stubGh(on, { ...OK, stdout: PR_JSON })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'pr-cockpit', surface, component: 'Pane', requestId: 'pr-cockpit', props: PANE_PROPS })
    await ui.press({ key: 'refresh' })

    expect(await ui.find({ type: 'Text', text: '#142 Add PR cockpit' })).toBeDefined()
    expect((await ui.find({ type: 'Text', text: '✗ lint' }))?.props.color).toBe('error')
    expect(await ui.find({ type: 'Text', text: '1 pending' })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /src\/a\.ts:12 — kim: Rename this\.$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /src\/b\.ts/ })).toBeUndefined()

    await ui.press({ key: 'fix-checks' })
    expect(submitted.at(-1)).toContain('PR #142 has failing checks: lint.')
    expect(submitted.at(-1)).not.toContain('test')

    await ui.press({ key: 'address-comments' })
    expect(submitted.at(-1)).toContain('1 unresolved review threads:\n- src/a.ts:12 — kim: Rename this.')
    await ui.unmount()
  }
})

test('a branch with no PR shows the empty state and no action buttons', async ($, on) => {
  stubGh(on, { ...OK, exitCode: 1, stderr: 'no pull requests found for branch "main"\n' })
  for (const surface of ['terminal', 'desktop'] as const) {
    const ui = await $.ui.mount({ plugin: 'pr-cockpit', surface, component: 'Pane', requestId: 'pr-cockpit', props: PANE_PROPS })
    await ui.press({ key: 'refresh' })
    expect(await ui.find({ type: 'Text', text: 'No PR for this branch.' })).toBeDefined()
    expect(await ui.find({ key: 'fix-checks' })).toBeUndefined()
    await ui.unmount()
  }
})

test('a gh failure shows its first stderr line', async ($, on) => {
  stubGh(on, { ...OK, exitCode: 4, stderr: 'To get started with GitHub CLI, please run: gh auth login\nmore\n' })
  const ui = await $.ui.mount({ plugin: 'pr-cockpit', surface: 'terminal', component: 'Pane', requestId: 'pr-cockpit', props: PANE_PROPS })
  await ui.press({ key: 'refresh' })
  expect((await ui.find({ type: 'Text', text: /^gh failed: / }))?.text).toBe('gh failed: To get started with GitHub CLI, please run: gh auth login')
})

const start = { cwd: '/repo', surface: 'terminal', isInteractive: true } as const
const command = { command: 'pr', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: true, columns: 160 } } as const

function stubPane(on: On, initiallyOpen = false) {
  let isOpen = initiallyOpen
  on('ui.open', () => { isOpen = true; return { value: { isPlaced: true } } })
  on('ui.close', () => { isOpen = false; return { value: undefined } })
  on('ui.panes', () => ({ value: isOpen ? [{ id: 'pr-cockpit', title: 'PR', isShown: true, isFocused: true, isPlaced: true }] : [] }))
  on('command.register', () => ({ value: { command: 'pr' } }))
  on('session.start', () => ({ cwd: '/repo' }))
  on('session.end', (_engine, e) => ({ sessionId: e.sessionId }))
}

test('one refresh timer survives repeated open and session start, stops on close/end, resumes for an existing pane', {
  plugins: [{
    name: 'lifecycle-control',
    register(on) {
      on('command.run', { command: 'test-close-pr' }, async $ => {
        await $.ui.close({ id: 'pr-cockpit' })
        return { text: 'Closed.' }
      })
    },
  }],
}, async ($, on) => {
  const clock = mock.clock(on)
  let prViews = 0
  stubPane(on, true)
  on('session.cwd', () => ({ value: '/repo' }))
  on('process.run', (_engine, e) => {
    if (e.argv[1] === 'pr') prViews += 1
    return { value: { ...OK, exitCode: 1, stderr: 'no pull requests found' } }
  })
  // session.start is the supported fresh-load/reload event. Its pane inventory
  // survives a module reload, while the host cancels the old module's waits.
  await $.session.start(start)
  await $.session.start(start)
  await clock.advance(60_000)
  expect(prViews).toBe(1)
  await $.command.run(command)
  await $.command.run(command)
  await clock.settle()
  const afterOpen = prViews
  await clock.advance(60_000)
  expect(prViews).toBe(afterOpen + 1)
  await $.command.run({ ...command, command: 'test-close-pr' })
  await clock.advance(120_000)
  expect(prViews).toBe(afterOpen + 1)
  await $.command.run(command)
  await clock.settle()
  const afterReopen = prViews
  await clock.advance(60_000)
  expect(prViews).toBe(afterReopen + 1)
  await $.session.end({ reason: 'clear', sessionId: 's', resume: { id: 's' } })
  await clock.advance(120_000)
  expect(prViews).toBe(afterReopen + 1)
})

function threadPage(nodes: object[], hasNextPage: boolean, endCursor: string | null) {
  return JSON.stringify({ data: { repository: { pullRequest: { reviewThreads: { nodes, pageInfo: { hasNextPage, endCursor } } } } } })
}

const resolved = { isResolved: true, path: 'resolved.ts', line: 1, comments: { nodes: [] } }
const unresolved = { ...resolved, isResolved: false, path: 'last.ts', line: 51 }

test('paginates fifty resolved threads before finding the unresolved fifty-first thread', async ($, on) => {
  const cursors: string[][] = []
  stubGh(on, { ...OK, stdout: PR_JSON }, argv => {
    cursors.push([...argv])
    return { ...OK, stdout: argv.includes('cursor=page-2')
      ? threadPage([unresolved], false, null)
      : threadPage(Array.from({ length: 50 }, () => resolved), true, 'page-2') }
  })
  const ui = await $.ui.mount({ plugin: 'pr-cockpit', surface: 'terminal', component: 'Pane', requestId: 'pr-cockpit', props: PANE_PROPS })
  await ui.press({ key: 'refresh' })
  expect(cursors.length).toBe(2)
  expect(await ui.find({ type: 'Text', text: 'Unresolved threads (1)' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'last.ts:51' })).toBeDefined()
})

test('a failed later thread page reports incomplete data and preserves earlier unresolved threads', async ($, on) => {
  stubGh(on, { ...OK, stdout: PR_JSON }, argv => {
    return argv.includes('cursor=page-2')
      ? { ...OK, exitCode: 1, stderr: 'API rate limit exceeded' }
      : { ...OK, stdout: threadPage([unresolved], true, 'page-2') }
  })
  const ui = await $.ui.mount({ plugin: 'pr-cockpit', surface: 'terminal', component: 'Pane', requestId: 'pr-cockpit', props: PANE_PROPS })
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ type: 'Text', text: 'Unresolved threads (1+, incomplete)' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'gh failed: API rate limit exceeded' })).toBeDefined()
  expect(await ui.find({ key: 'address-comments' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: 'last.ts:51' })).toBeDefined()
})

test('unknown check conclusions stay unknown, malformed external PR JSON is an error', async ($, on) => {
  const pr: Record<string, unknown> = JSON.parse(PR_JSON)
  pr.statusCheckRollup = [{ name: 'future', status: 'COMPLETED', conclusion: 'NEW_OUTCOME' }]
  const answer = { ...OK, stdout: JSON.stringify(pr) }
  stubGh(on, answer)
  const ui = await $.ui.mount({ plugin: 'pr-cockpit', surface: 'terminal', component: 'Pane', requestId: 'pr-cockpit', props: PANE_PROPS })
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ type: 'Text', text: '1 unknown' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: '1 passing' })).toBeUndefined()
  answer.stdout = '{"number":"wrong"}'
  await ui.press({ key: 'refresh' })
  expect(await ui.find({ type: 'Text', text: /^gh failed: / })).toBeDefined()
})
