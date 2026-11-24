# Babysit a Pull Request

Use this mode only after the user asks to babysit the PR or get it ready to merge. The goal is a PR a colleague can approve and merge: CI green, every review comment handled, and nothing left for the author to do. Pending CI is expected work, not a reason to stop. Read and fix review comments while checks run.

Babysit never merges on its own. It ends at ready to merge, or blocked. Merge only when the user asks for it on this PR. A standing approval from this session counts, such as "merge it once it is ready to merge".

## State Machine

1. Record the PR URL, base branch, feature branch, current head SHA, draft state, required checks, required reviews and unresolved review state. Read the review threads, review bodies, issue comments and commit comments already on the PR, including bot comments. When failing checks or unhandled feedback already exist, run a round on them (steps 3 to 8) before you start the watch. The watch reports only what changes after it starts.
2. Watch the PR as described in [Watching](#watching). Never write your own `sleep` or poll loop. A failing check or new comment needs action even while other checks are pending.
3. When the watch reports something, start a round. Read the whole PR state on the current head: every failing check, every unresolved review thread, review body and comment. Group what needs action by root cause. Threads that report the same defect share one fix.
4. Classify each failing check before you change code:
   - **Change-caused:** read the failed logs, reproduce when you can, use `debug` when the cause is unknown, and run the focused and required checks.
   - **Flaky:** rerun once, only when logs or history support flakiness. A pass on retry does not prove a deterministic defect is gone.
   - **Infrastructure or external:** do not patch unrelated code. Report the owner, permission, secret or service that blocks it.
5. Triage review comments in the same round. When the repository has its own PR-comment rule, that rule wins. Otherwise:
   - **People:** always handle feedback from a colleague. Fix it, or answer with the reason when you disagree, and leave the call to them. An open "changes requested" review stays open until that reviewer clears it.
   - **Bots, rounds 1 and 2:** fix every real, in-scope finding. Verify a finding against the code before you act on it.
   - **Bots, round 3 and later:** fix only critical findings: a failure on a path users take with inputs they really send, data loss or exposure, a security issue, or a CI blocker.
   - **Not fixed:** answer each bot finding you do not fix with `Not changing:` and a one-line reason, then resolve the thread.
   - **End of loop:** a round with nothing to push ends the fix loop. Go to Ready to Merge.

   Stop and ask the user for a product decision, a scope expansion, or reviewers who ask for opposite things.
6. Review the round, then push once. Make and check every fix in the round first and commit atomically. Run the `review` skill over the round's commits with `--base=<last pushed head>`. Fix its confirmed in-scope findings and review those fixes once more. Stop after two review passes. If a confirmed in-scope finding is still open, do not push: report it and ask the user. A round whose only fixes are mechanical, such as format, lint or a typo, skips this review. Then push. Never push after each thread or check: every push restarts CI and the review bots on a half-finished head.
7. After the push, reply on each addressed review thread with one or two sentences naming the fix and its commit, then resolve the thread. Leave a colleague's thread for them to resolve when the repository expects that. A duplicate thread gets a short pointer to the same fix.
8. After every push or base update, discard conclusions from the old head and read the PR state again. Checks and reviews of an earlier SHA do not count.
9. Continue round by round until the PR is ready to merge. After the second failed fix hypothesis, stop patching. Write down the assumption both fixes shared, and take it to the `advisor`, or to a `researcher` when the gap is a missing fact. Ask the user only for what neither can settle.

## Watching

Use the harness's own PR subscription or notification when it has one. Otherwise use the bundled watcher, `scripts/watch_pr.py` in this skill's directory. It polls every 30 seconds, returns on the first poll with something to act on, and prints what changed. It keeps a state file per PR in the temp directory, so the next call reports only new events.

```bash
python3 <this skill's directory>/scripts/watch_pr.py <pr-url> --max-minutes 1.5
```

- **Exit 0:** handle the printed events as one round (steps 3 to 8), then run the same command again. After a push it follows the new head. Green means the required checks pass, or every check when the branch has no required checks, and no check of any kind is pending. The report names checks that are not required and do not pass. Classify them as in step 4, but they do not block Ready to Merge.
- **Exit 3:** nothing changed within `--max-minutes`. Run the same command again.
- **Exit 1:** GitHub could not be read three times in a row. Check `gh auth status` and report the blocker.
- Keep `--max-minutes` below the harness's command timeout. Claude Code's Bash tool stops a command after 2 minutes by default, so the command above uses 1.5. Raise it where commands can run longer, up to the default of 9. Run it in the foreground. Do not use `gh pr checks --watch` or `gh run watch`: they return when the suite finishes and miss early failures and comments.

## Ready to Merge

The PR is ready to merge when all of these hold on the current head:

- Required checks pass, or every check when the branch has no required checks. No check of any kind is pending: the watcher reports green only when nothing is pending.
- Every review bot on the PR has finished on the current head or timed out, and its findings are triaged as in step 5. Wait up to 15 minutes for an expected bot, then continue and name the bot in the report.
- Every colleague's comment is fixed or answered, and no thread you own is unresolved.
- The branch is up to date with its base when the repository requires it, and there is no merge conflict.
- The PR holds only the intended commits, and the title and body still describe the change.

Then report and stop, unless the user already asked you to merge. Name what the PR still waits on, such as required approvals.

When the user asks you to merge, now or earlier in this session, merge once Ready to Merge holds. Check the list again on the current head, confirm the required approvals are present, and use the repository's merge method, bound to the current head. Never use `--admin` and never bypass branch protection. After the merge, remove your local worktree and branch when they hold nothing unmerged. Leave the remote branch alone unless the user also asked you to delete it, and report it when GitHub did not delete it.

## Completion Report

Write it as markdown, not a fenced code block.

PR: [#72](https://github.com/example/repo/pull/72) ready to merge at `abc1234`
CI: 1 failing check fixed, required checks pass
Reviews: 3 bot findings fixed, 1 answered `Not changing`, colleague comments handled
Waiting on: 1 required approval

When a blocker ends the run, replace the first line with `Blocked:` and name the smallest action that clears it.
