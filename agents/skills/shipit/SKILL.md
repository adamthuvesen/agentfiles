---
name: shipit
description: "Commits, pushes a feature branch and opens a PR. Babysit takes the PR to ready to merge: green CI and every comment handled. Commit only: commit."
---

# Ship

Ship the changes the user placed in scope as a pull request: atomic commits, a feature-branch push, and one PR. An explicit babysit request extends that through CI and review until the PR is ready to merge.

Done in PR mode means the intended changes are committed, the remote feature branch is current, and exactly one PR represents it. Done in babysit mode means the current head is ready to merge: required checks pass, review bots are triaged, colleagues' comments are handled, and the report says what the PR still waits on. A merge happens only when the user asks for it.

## NEVER

- Do not treat automatic skill loading or code readiness as approval. An explicit request to ship, push or open a PR approves the whole chain: branch, commits, push and PR. A `ticket` request, or a project task brief, counts as the ship request. Do not ask again inside it.
- Never push to `main`, `master` or another protected branch. Every change goes through a PR. This holds even when the repository's `AGENTS.md` allows direct pushes. When the user asks for a direct push, say that this skill ships through PRs and stop.
- Never merge, enable auto-merge, mark a draft ready, or delete a remote branch unless the user asks for that action on this PR. Never use `--admin`.
- Never force-push a branch someone else may have pulled. Tidying your own unpushed commits is fine.
- Never bypass the repository's hooks, or add AI attribution unless the repository asks for it.
- Do not blanket-stage, include unrelated dirty files, or stage secrets, environment files, unexplained binaries or an unreviewed untracked tree.
- Never push a branch whose name restates the prompt (`can-you-fix-the-thing`) or carries a tool-generated slug. Rename it first. An issue id is meaningful, so a `ticket` branch such as `feat/eng-142-json-stats` stays.
- Do not create a duplicate PR for a branch that already has one.
- Do not hide failed or unrun checks behind a positive summary.
- Never push a commit no review has read, unless the user waived review. A fix for a review finding, a failing check or a PR comment goes through the review step again before it is pushed. A fix for a mechanical check failure, such as format, lint or a typo, needs no full review. Read its diff before you push it.
- Do not wrap the ship report in a fenced code block. Write it as markdown with a clickable `[#n](url)` PR line.

## Preflight

Before a write or network change:

1. Read the repository's rules for branch names, PR titles and PR bodies: `AGENTS.md`, `CLAUDE.md` and the guides they point to, `CONTRIBUTING.md`, a PR template (`.github/pull_request_template.md`, `.github/PULL_REQUEST_TEMPLATE/` or `docs/pull_request_template.md`), and CI workflows that check PR conventions. Repository rules win over this skill's defaults.
2. Inspect status, staged and unstaged diffs, the current branch, remotes, upstream divergence, recent commits and the base branch.
3. Resolve the files and commits that belong to this request. If several dirty-tree groups remain and the user did not authorize all of them, ask which belong. When there is nothing in scope, say so and stop.
4. Confirm `gh` is installed and authenticated. Check whether the current branch already has a PR, and reuse it.
5. When on `main` or `master`, create a feature branch at `HEAD`. When local `main` is ahead of its remote, fetch the remote, run `git switch -c <branch>` so the commits move with it, then return the base to its remote ref with `git branch -f <base> <remote>/<base>`.
6. Name the branch by the repository's branch rule, exactly as written. Otherwise use `<type>/<short-description>`, where the type matches the primary commit's Conventional Commit type and the description names the change in two to four words. Derive it from the diff you ship, not from the request. A branch named `<type>/<issue-id>-<two-to-four-words>`, as `ticket` creates it, already meets this rule. Keep it.

## Modes

- **PR:** the default when the user asks to ship, push or open a PR. Commit, check, review, push the branch and create or update its PR, then stop.
- **Babysit:** when the user asks to babysit the PR or get it ready to merge. After PR mode, follow [references/babysit.md](references/babysit.md) until the PR is ready to merge or blocked. Read it fully before you continue.

Babysit authorizes follow-up commits and pushes to the PR's branch, replies on its review threads, and resolving threads you addressed. It does not authorize a merge, unrelated fixes, bypasses, or product decisions outside the original scope.

## PR Mode

Every PR title uses the repository's title format. When the repository has none, use a Conventional Commit prefix, `<type>: <summary>` or `<type>(<scope>): <summary>`, under 72 characters. Keep a title the user supplied and add the prefix when it is missing.

1. Commit each concern atomically with the `commit` skill's staging, hook and message rules.
2. Run the repository's checks for the change. If a required check cannot run, say why in the PR.
3. Review before the push. Run the `review` skill with `--base=<remote>/<base>`. Fix the confirmed in-scope findings, commit, and review the fix commits once more with `--base=<the commit before the fixes>`. Stop after two rounds. If a confirmed in-scope finding is still open, do not push: report it and ask the user. Add `--cross-model` when the user asks for it and the other model's CLI is installed. Skip the review only when the user says so.
4. Push the feature branch and set its upstream.
5. If a PR exists, report its URL. Update its body only when it is stale or the user asks.
6. Otherwise create one PR against the base. Use the user's draft choice, else the repository's convention. If creation fails after the push, report the error, the pushed branch and a compare URL.
7. In PR mode, report and stop. In babysit mode, continue with the reference.

## PR Body

When the repository has a PR template or written body rules, fill them with verified facts. Keep the section order and headings. Never leave placeholder text. Use the fallback below only when the repository defines no body.

Apply `writing` to the title and body unless the repository names another guide. Write the body the way a teammate explains the change in person. Lead with the problem or motivation, then the change. Start every bullet with a capital letter.

```markdown
### Summary
- <why: the problem or motivation>
- <what: the change, in plain terms>

### Notes
- <risk, migration, rollout, or reviewer focus; omit when none>

### Verification
- `<command>` → <observed result>
- Review: `<short head SHA>`, <n> rounds, <n> fixed, <n> open
```

Use issue-closing syntax only for a known issue.

## Output

PR: [#72](https://github.com/example/repo/pull/72)
Branch: `origin/fix/parser-crash` → `main`
Commits: 3
Checks: unit tests passed
Remaining worktree: clean

In babysit mode, use the completion report from the reference.
