import type { On } from 'claude-code'
import { expect, test } from 'claude-code/testing'

function stub(on: On) {
  const sent: string[][] = []
  on('session.cwd', () => ({ value: '/work/demo-repo' }))
  on('session.id', () => ({ value: 'abc' }))
  on('ui.toast', () => ({ value: undefined }))
  on('process.run', (_engine, e) => {
    sent.push([...e.argv])
    return { value: { exitCode: 0, stdout: "", stderr: "", isStdoutTruncated: false, isStderrTruncated: false } }
  })
  return sent
}

test('notifies on a permission prompt but not on the idle reminder', async ($, on) => {
  const sent = stub(on)
  on('classic.Notification', () => ({}))
  await $.classic.Notification({ message: 'Claude needs your permission to use Bash', notification_type: 'permission_prompt' })
  await $.classic.Notification({ message: 'Claude is waiting for your input', notification_type: 'idle_prompt' })
  expect(sent.length).toBe(1)
  expect(sent[0]).toContain('Claude Code · demo-repo')
})

test('notifies when a long main turn ends, not a short one', async ($, on) => {
  const sent = stub(on)
  on('turn.complete', () => ({ text: '' }))
  const base = { answer: 'Built the mod.', isAborted: false, turnId: 't', reason: 'answer' } as const
  await $.turn.complete({ ...base, durationMs: 30_000 })
  await $.turn.complete({ ...base, durationMs: 300_000 })
  expect(sent.length).toBe(1)
  expect(sent[0]).toContain('Done after 5 min')
})
