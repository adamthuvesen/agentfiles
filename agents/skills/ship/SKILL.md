---
name: ship
description: "Commits and pushes changes. Defaults to a feature-branch PR; explicit “push main” ships directly. Babysit owns a PR through merge."
---

# Ship

Ship the changes the user placed in scope. The default path is an atomic commit, feature-branch push, and GitHub pull request. A direct push to `main` is a separate mode with a stricter activation gate. Only an explicit babysit request extends a PR through CI, merge, and cleanup.

Done in PR mode means intended changes are committed, the remote feature branch is current, and exactly one PR represents it. Done in direct-main mode means the named `main` branch passed its checks and was pushed normally without a PR. In babysit mode, done means the checked head is merged per the merge policy, or a review-list PR is reported as ready and waiting for review. After a merge, the PR's worktree, local branch, and remote branch are gone, local `main` is fast-forwarded, and anything dirty or unmerged is kept and reported. The chat itself is never archived or hidden.

## NEVER

- Do not treat automatic skill loading or code readiness as approval. An explicit request to ship, push, or open a PR is full approval for the whole default chain: branch, commits, push, and PR. Do not ask again for any step inside it.
- Do not merge or delete branches in normal mode. Only “ship and babysit,” `--babysit`, or an equally explicit request to own the PR through merge authorizes that lifecycle.
- Never push `main` or `master` outside the explicit direct-main mode. Never bypass project-owned hooks or add AI attribution. Merge only as the merge policy in global `AGENTS.md` allows.
- Do not force-push a branch someone else may have pulled, and never rewrite history on `main` or `master`. Tidying your own unpushed or solo feature-branch history is expected work, not a violation. Returning local `main` to its remote ref after its unpushed commits moved to a feature branch is not a rewrite either: those commits were never `main`'s published history. The one exception is the `hq` snapshot push in Direct-Main Mode step 2.
- Do not blanket-stage, include unrelated dirty files, or stage secrets, environment files, unexplained binaries, or an unreviewed untracked tree.
- Never push a branch whose name restates the prompt that started the work (`can-you-help-me-debug-this-see-screenshot`, `fix-the-thing-i-mentioned`) or carries a tool-generated slug or id. Rename it to the convention first; the name outlives the session and is read by people who never saw the prompt.
- Do not create a duplicate PR for a branch that already has one.
- Do not push before confirming the repository, remote, branch, base, authentication required by the selected delivery mode, and intended change scope.
- Do not hide failed or unrun checks behind a positive summary.
- In PR and babysit modes, never push a commit no review has read. A fix written for a review finding, a failing check or a PR comment is new code, and it goes through the review step again before it reaches the remote. Direct-main mode has no review step and skips this.
- Do not wrap the user-facing ship report in a fenced code block. Write it as markdown with a clickable `[#n](url)` PR line.

## Preflight

Before a write or network mutation:

1. Read repository instructions and inspect status, staged and unstaged diffs, current branch, remotes, upstream divergence, recent commits, and the intended base branch. Note any repository rules for branch names, PR titles, and PR bodies: agent instruction files (`AGENTS.md`, `CLAUDE.md` and the guides they point to for PR work), `CONTRIBUTING.md`, a PR template (`.github/pull_request_template.md`, `.github/PULL_REQUEST_TEMPLATE/`, or `docs/pull_request_template.md`), and CI workflows that check PR conventions. Repository rules win over this skill's defaults wherever they cover the same thing.
2. Resolve the files and commits that belong to this request. A change you made for this task under the scope rule in global `AGENTS.md`, such as an improvement to code the task touches, belongs to the request. List each one in the PR body or the report. If several plausible dirty-tree groups remain and the user did not authorize all of them, ask which belong. When there are no in-scope changes and no unpushed commits, say there is nothing to ship and stop.
3. Resolve the delivery mode before changing branch state.
4. In PR or babysit mode, confirm `gh` is installed and authenticated, then check whether the current branch already has a PR and reuse it when present.
5. In PR mode, settle the branch name before any push. Create the repository's standard feature branch when currently on `main` or `master`. When local `main` is ahead of its remote, settle any commit outside the request under step 2 first, create the branch at `HEAD` so the commits move with it, then return local `main` to the remote ref (`git branch -f main origin/main`). A local `main` left ahead diverges on the pull after a squash or rebase merge. Otherwise keep the current branch, and rename it when its name does not describe the change.
6. Name the feature branch by the repository's branch rule when step 1 found one, exactly as written, including any prefix a CI check enforces. Otherwise fall back to `<owner>/<type>-<short-description>`, where the type matches the primary commit's Conventional Commit type and the description names the change in two to four words. Take the fallback's owner prefix from the user's convention, or from branches a person wrote — a slug some tool generated is a default nobody chose, so a repository full of them is not precedent to follow. Either way, derive the description from the diff you are about to ship, not from the request that prompted it: at ship time the change is known, which is why the name is settled here rather than when the branch was created. Rename an unpushed branch in place, keeping the worktree, and leave any tool-managed directory name alone.

## Mode Gate

- **PR:** the default when the `ship` skill is explicitly invoked or the user asks to ship, push, or create a PR. Always work from a feature branch, checking one out when the current branch is `main` or `master`. Commit, check, push the branch, and create or update its PR, then stop. Squashing or reordering the branch's own commits into a clearer story before pushing is in scope.
- **Direct main:** use only when the user explicitly names `main` or `master` as the push target, or says “push” in a repository whose `AGENTS.md` makes push mean direct `main` (for example `hq` and `brain`). A bare “ship” or “push it” in any other repository never selects this mode.
- **Babysit:** after shipping, monitor the current PR head, fix in-scope CI failures and review comments, push fixes, wait for all merge gates, merge, and clean remote and local branch state. Read [references/babysit.md](references/babysit.md) fully before continuing.

Direct-main and babysit modes cannot be combined because direct-main has no PR to monitor. Babysit authorizes follow-up commits, pushes, the policy-compliant merge, and the full cleanup in the reference, including removal of the chat's own PR worktree. It never authorizes `workspace_archive` or another action that hides the chat. It does not authorize unrelated fixes, bypasses, destructive handling of unknown work, or product decisions outside the original scope.

## PR Mode

Every PR title must use a Conventional Commit prefix: `<type>: <summary>` or
`<type>(<scope>): <summary>` (for example, `feat:`, `fix:`, or `refactor:`).
Use the primary commit's type and scope when they describe the whole PR.
Keep a title the user supplied, and add the prefix when it is missing. Keep the title under 72 characters.
When the repository's rules add to this, such as a scope list or casing, follow them too.

1. Commit each intended concern atomically using the `commit` skill's staging, hook, and message rules.
2. Run the relevant repository checks before pushing. If a required check cannot run, state why and continue only when the user's ship request still authorizes the known risk.
3. Review before the push, alongside the step 2 checks. Run the `review` skill with `--base=<remote>/<base> --cross-model`, so a finder from the other model family reads the change before the PR opens. Fix the confirmed findings that are in scope, and apply the in-scope **cut** findings in the same fix round. Commit, then review the fix commits again with `--base=<the commit before the fixes> --cross-model`. The fixes are the newest code and the least read, and that is where review bots find the most. Stop after two rounds. If a confirmed in-scope finding is still open, do not push: report it and ask the user how to proceed. List in the PR body's notes section, or the template's nearest equivalent, only findings that are out of scope or that the user accepted. Skip this step only when the user said to skip review. Drop `--cross-model` only when the user asks or the Codex CLI is unavailable, and say so in the report.
4. Push the feature branch normally and set its upstream when needed.
5. If a PR exists, report its URL and update its body only when the current description is stale or the user requested an edit.
6. Otherwise create one PR against the confirmed base. Use the user's draft choice; default to the repository convention. If PR creation fails after the push, report the error, the pushed branch, and a compare URL. Never end on a silent failure.
7. In normal mode, report the PR and stop. In babysit mode, follow the referenced state machine until merged and cleaned up or genuinely blocked.

## Direct-Main Mode

1. Require the current branch and the push target to be the same `main` or `master` branch. Stop rather than switching, merging, or moving changes when they differ.
2. Confirm the remote and upstream, fetch the target ref using Git credentials, and compare the local and remote heads. Continue when local `HEAD` is equal to or ahead of the remote target. Stop when authentication fails or the remote target is missing. When the remote target moved ahead or diverged in one of the user's own repositories (`adamthuvesen/*`), rebase the local commits onto it, rerun the checks, and continue. Stop only on a real rebase conflict. In `hq` only, when the divergence comes from `snapshot-history` rewriting local `main`, do not rebase: push with `--force-with-lease` in step 6 and say so in the report. In any other repository, stop and report the divergence.
3. Inspect every unpublished commit in `<remote>/<branch>..HEAD`; all will be pushed. Stop and name any commit outside the user's approved scope.
4. Commit each intended concern atomically using the `commit` skill's staging, hook, and message rules.
5. Run the relevant repository checks. A required failure stops the push.
6. Push the named branch normally without force, except for the `hq` snapshot case in step 2, which uses `--force-with-lease`. A non-fast-forward rejection is a new divergence: handle it as in step 2.
7. Do not create a PR. Report the remote, branch, commits, checks, and remaining worktree state.

## PR Body

When preflight step 1 found a repository PR template or written body rules, fill that template with verified facts. Keep its section order and headings, and follow its own guidance on what to write and what to delete. Never leave placeholder text or invent content to fill a field. Use the fallback below only when the repository defines no body.

Either way, apply `writing` to the title and body unless the repository names a different prose guide. Write the body the way a teammate would explain the change in person: plain words, short sentences, no template filler. Say why the change is needed, not only what changed. Lead with the problem or motivation, then the change itself. A reviewer who reads nothing else should come away knowing both. Start every bullet with a capital letter. When an exact lowercase command or identifier would come first, add a capitalized label before it.

The fallback body contains only sections that carry information. Summary bullets name outcomes and review-relevant changes, usually two to four, not a file-by-file inventory. Cut bullets that say nothing, such as "updated code" or "made changes". Notes holds only what changes how a reviewer reads the PR. Verification is always present: when nothing ran, write `Not run (<reason>)`. Its last line records the step 3 review, so the bot comment rate can later be split by whether the review ran: the head SHA that was reviewed, which must be the SHA pushed, the finders that ran, the rounds, and the confirmed findings fixed and left open. When the review did not run, the line says so and gives the reason.

```markdown
### Summary
- <why: the problem or motivation driving this change>
- <what: the change made, in plain terms>

### Notes
- <risk, migration, rollout, or reviewer focus; omit when none>

### Verification
- `<command>` → <observed result>
- Local review: `<short head SHA>`, <finders>, <n> rounds, <n> fixed, <n> open
```

Use issue-closing syntax only when the issue is known. Do not infer one from a coincidental number.

## Output

Write the report as markdown, not a fenced code block. Chat clients cannot turn URLs inside fences into links. Use a markdown PR link `[#<n>](url)` with the pull request number and the full GitHub URL. If the number is unknown, use the full URL as the link text.

PR: [#72](https://github.com/example/repo/pull/72)
Branch: `origin/fix-parser` → `main`
Commits: 3
Checks: unit and rust tests passed
Remaining worktree: clean

In babysit mode, use the completion report from the reference instead.

In direct-main mode, replace the PR line with `Direct: origin/main`.
