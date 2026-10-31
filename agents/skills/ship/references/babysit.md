# Babysit a Pull Request

Use this mode only after the user explicitly asks to babysit, land, merge when green, or own the PR through merge and cleanup. Pending CI is expected work, not a stopping condition. Read and fix in-scope review comments while checks are still pending.

## State Machine

1. Record the PR URL, base branch, feature branch, current head SHA, draft state, merge policy, required checks, required reviews, and unresolved review state. Read review threads, review bodies, issue comments, and commit comments already on the PR, including comments from bots.
2. Watch the PR as described in [Watching](#watching): the bundled watcher. Never write your own `sleep` or poll loop. A failing check or new comment needs action even while other checks are still pending.
3. When the watch reports something, start a round. Read the whole PR state on the current head, not only the reported events: every failing check, and every unresolved review thread, review body, and comment. Group what needs action by root cause. Threads that report the same defect share one fix.
4. Classify each failing check before changing code:
   - **Change-caused:** inspect the failed logs, reproduce when possible, use `debug` when the cause is unknown or implement directly when the change is settled, and run the focused and required checks.
   - **Flaky:** rerun once only when logs, history, or a passing equivalent path supports flakiness. A successful retry is not proof that a deterministic defect is gone. A rerun needs no push.
   - **Infrastructure or external:** do not patch unrelated code. Keep monitoring when the state can recover; report the exact owner, permission, secret, or service blocker when it cannot.
5. Triage review comments in the same round. When the repository has its own PR-comment rule, that rule wins. Otherwise:
   - **Rounds 1 and 2:** fix every real, in-scope bot finding.
   - **Round 3 and later:** fix only critical bot findings. Critical means it fails on a path users take with inputs they really send, loses or exposes data, is a security issue, or blocks CI. A failure that needs an unlikely or contrived input is not critical. Neither is a hardening idea or a style preference.
   - **Not fixed:** answer every bot finding you do not fix with `Not changing:` and a one-line reason, then resolve the thread.
   - **People:** always fix valid feedback from a person. An open "changes requested" review blocks the merge.
   - **End of loop:** a round with nothing to push ends the fix loop. Go to the merge gate.

   Stop for a product decision, a scope expansion, conflicting reviewer requests, or any approval still required by repository policy.
6. Review the round, then push once. Make and check every compatible fix in the round first and commit atomically. Then run the `review` skill over the round's commits with `--base=<last pushed head> --cross-model`, the Codex bot's own reviewer. Fix its confirmed in-scope findings and review those fixes once more the same way. Stop after two passes, and report a confirmed finding still open instead of pushing it. Every round gets this review, the third and later ones included: fixes are code nobody has read yet, and about half of all bot findings land on heads pushed after the first. Then push. Independent fixes may be separate commits, still in one push. Never push after each thread or check: every push restarts CI and the review bots on a half-finished head, which produces duplicate and contradictory feedback. Feedback that arrives before the push joins the round; anything later starts the next one. Do not hold a finished round open waiting for feedback that has not arrived.
7. After the push, reply on each addressed review thread with one or two sentences naming the fix and its commit, then resolve the thread with `resolveReviewThread`. A duplicate thread gets a short pointer to the same fix. Post the reply on the thread. A conversation comment on the PR leaves the thread open. Reply to a conversation comment that has no review thread. Leave a thread unresolved only when it still needs a decision.
8. After every push or base update, discard conclusions from the old head and read the PR state again. Checks for an earlier SHA never authorize a merge, and reviews of an earlier SHA are not new work. Keep watching; both watch paths follow the new head.
9. Continue round by round until the merge gate passes. After two or three failed fix hypotheses, stop patching, reframe the cause, and ask only for a decision the evidence cannot supply.

## Watching

Pick the path by what the harness offers, not by which agent you are.

### In other harnesses

Claude Code, Codex, Cursor, OpenCode, and Grok use the bundled watcher. It polls every 30 seconds, returns on the first poll with something to act on, and prints what changed. It keeps a state file per PR in the temp directory, so the next call reports only new events. Its first call marks the feedback and failing checks that step 1 already read.

```bash
python3 "$HOME/.agents/skills/ship/scripts/watch_pr.py" <pr-url>
```

- **Exit 0:** handle the printed events as one round (steps 3 to 8), then run the same command again. After a push it follows the new head.
- **Exit 3:** nothing changed within `--max-minutes`. Run the same command again at once.
- **Exit 1:** GitHub could not be read three times in a row. Check `gh auth status` and report the blocker.
- **Timeouts:** keep `--max-minutes` below the harness's command timeout. The default of 9 fits Claude Code with a 600000 ms Bash timeout and Codex. Use `--max-minutes 1.5` where a command can run for only about two minutes.
- Run it in the foreground. Do not wrap it in `sleep`, `until`, `gh pr checks --watch`, or `gh run watch`. Those return when the suite finishes, so they miss an early failure and every comment that lands during the run.

## Merge Gate

Merge only as the merge policy in global `AGENTS.md` allows. A repository on its review list, or on neither list, stops at this gate: report "ready, waiting for review" and do not merge.

Before merging, observe all of these on the current head:

- required checks pass and no relevant check is still pending or failing
- every review bot on the PR (Bugbot, Codex, Copilot, CodeRabbit, and the like) has finished reviewing the current head or timed out, and its findings are triaged as in step 5
- the PR targets the confirmed base and is mergeable or accepted by the repository's merge queue
- required approvals are present, no requested-changes review remains, and no blocking thread is unresolved
- the branch is up to date when repository policy requires it
- the PR contains only the intended commits and the final title and body still describe the change

Review bots often outlast CI, so green checks alone do not open the gate. A bot counts as expected when it has already reviewed or reacted on this PR, is a requested reviewer, reports a check or status, or reviewed recent PRs in the repository. It is finished on the current head when its check or status has concluded, or it has posted a review or summary for that SHA and cleared any in-progress signal such as Codex's 👀 reaction. Wait at most 15 minutes after the head landed for any expected bot, unless the user said to merge without it. After that, proceed without the bot. Do not mention the skipped bot in the report.

Mark a draft ready only because the explicit babysit request authorizes landing it. Use the repository's merge method or merge queue. Bind the merge to the recorded head with a match-head-commit precondition or API equivalent; if the head changed, restart the gate on the new SHA. When branch protection blocks an otherwise-ready PR, use an admin merge (`gh pr merge --admin`) only where the merge policy allows it. Never use it in a repository on the review list. Never merge a different head because its checks happened to pass.

If GitHub supports policy-compliant auto-merge, use it only when repository protection applies the required gates to every new head, and enable it only after every expected review bot has finished, since auto-merge does not wait for bots that are not required checks. Continue monitoring, record the head GitHub actually merged, and wait for the actual merged state before cleanup.

## Cleanup

After GitHub reports the PR merged, finish every step.

1. Record the merge commit and the PR's merged head.
2. Change to the main checkout, the surviving worktree that owns the confirmed base branch. Then stop every process whose cwd is inside the PR's worktree: dev servers, watchers, and test runners. The script matches by path, so servers in other worktrees survive. It spares the chat's own harness and MCP servers, which keep the worktree as their cwd, and force-kills survivors after 3 seconds.

   ```bash
   cd <main-checkout>
   bash "$HOME/.agents/skills/ship/scripts/kill_worktree_processes.sh" <pr-worktree>
   ```

3. Inspect the PR worktree's status and HEAD. HEAD must be reachable from a retained ref. Preserve a detached or otherwise unreachable commit with a clearly named rescue ref and report it. Keep a dirty worktree and report it. Do not stash or discard work to make cleanup look complete.
4. Remove the clean PR worktree with `git worktree remove`, even when it is the chat's own worktree.
5. Delete the local feature branch only when no worktree owns it, its tip equals the PR's recorded merged head, and it contains no later local commit. This proof works for merge, squash, and rebase strategies. Keep and report a branch that fails it.
6. If the merge did not remove the remote feature branch, delete it with an atomic lease tied to the recorded merged head: `git push --force-with-lease=refs/heads/<branch>:<recorded-head> <remote> --delete <branch>`. A stale-info rejection means another commit appeared. Keep the branch and report the divergence. This is a compare-and-swap deletion, never permission to rewrite branch history.
7. Require the main checkout to be clean, fast-forward local `main` with `git pull --ff-only`, and confirm the merge result is present. Run `git fetch --prune` and `git worktree prune`, then inspect status, branches, and worktrees again.
8. Never archive or hide the chat. Do not call `workspace_archive`.

If a step is unsafe, the PR can still be complete. Report the exact local state left behind instead of forcing a tidy result.

## Completion Report

Write the report as markdown, not a fenced code block, so the PR is a clickable `[#n](url)` link.

PR: [#72](https://github.com/example/repo/pull/72) merged as `abc1234`
Branch: `origin/fix-parser` deleted, local `fix-parser` deleted
CI: 1 failing check fixed, required checks passed on `abc1234`
Reviews: required approval present, no blocking threads
Local: worktree `/path/to/repo-fix-parser` removed, `main` at `/path/to/repo` fast-forwarded, clean

Cleaned up. Start a new chat for follow-ups.

Do not finish while the PR is merely open, queued, or waiting on a recoverable check. When an external blocker ends the run, replace the merge line with `Blocked:` and name the smallest action or state change required. A review-list repository ends with `PR: [#n](url) ready, waiting for review`.
