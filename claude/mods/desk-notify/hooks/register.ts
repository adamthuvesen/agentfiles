import type { EngineInterface, Register } from 'claude-code'

const NOTIFIER = '/opt/homebrew/bin/terminal-notifier'
const LONG_TURN_MS = 120_000

async function notify($: EngineInterface, subtitle: string, message: string): Promise<void> {
  const project = (await $.session.cwd()).split('/').pop() ?? 'Claude Code'
  const sessionId = await $.session.id()
  const ran = await $.process
    .run([
      NOTIFIER,
      '-title', `Claude Code · ${project}`,
      '-subtitle', subtitle,
      '-message', message.replace(/\s+/g, ' ').slice(0, 180) || subtitle,
      '-sound', 'default',
      // One live notification per session: a newer one replaces the older.
      '-group', `claude-${sessionId}`,
    ])
    .catch((error: unknown) => ({ exitCode: -1, stderr: String(error) }))
  // Exit 3 means macOS notifications are off for terminal-notifier.
  if (ran.exitCode !== 0) $.ui.toast(`desk-notify: notification failed (exit ${ran.exitCode}): ${ran.stderr.split('\n')[0]}`)
}

export const register: Register = on => {
  // Permission prompts and other waits. The idle reminder is skipped:
  // turn.complete below already covers a finished turn.
  on('classic.Notification', async ($, e, next) => {
    if (e.notification_type !== 'idle_prompt') await notify($, 'Needs you', e.message)
    return next(e)
  })

  on('tool.call', { tool: 'AskUserQuestion' }, async ($, e, next) => {
    await notify($, 'Has a question', e.questions[0]?.question ?? '')
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const isMainLongAnswer = e.agentId === undefined && !e.isAborted && e.durationMs >= LONG_TURN_MS
    if (isMainLongAnswer) {
      const minutes = Math.round(e.durationMs / 60_000)
      await notify($, `Done after ${minutes} min`, e.reason === 'error' ? 'The turn ended with an API error.' : e.answer)
    }
    return next(e)
  })
}
