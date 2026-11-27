---
name: commit
description: "Commits an explicit set of local changes in atomic conventional commits and never pushes. Push or PR: shipit."
---

# Commit

Commit the local changes the user placed in scope, on the branch that is already checked out. Invocation authorizes local commits only, never a push or pull request.

Done means the intended changes are committed, hooks ran, no unrelated file was included, and the remaining worktree state is reported.

## NEVER

- Do not commit changes that aren't yours or aren't in scope. An explicit commit request needs no confirmation. Your own completed work is committable per AGENTS.md (Committing). A skill routing here on its own authorizes neither.
- Do not push, fetch, or pull.
- Do not switch or create a branch. "Commit" means the current branch. When it is `main` or another protected branch, commit there, then suggest a feature branch, or `shipit`, which moves the commits to one.
- Do not blanket-stage with `git add .` or `git add -A`.
- Do not stage secrets, credentials, environment files, large binaries, or an unexplained untracked tree.
- Do not skip hooks, or add AI attribution unless the repository asks for it.
- Do not assume every dirty file belongs to this request.

## Scope Gate

1. Read repository instructions and run `git status --short`, unstaged and staged diffs, the current branch, and recent commit subjects.
2. Resolve the intended files from the user's request and this task's edits. Preserve unrelated pre-existing changes. When nothing in scope is changed, say so and stop.
3. Commit on the current branch. When the user wants the work somewhere else they will say so, for example "check out a branch and commit".
4. If the tree holds changes you did not make and scope is unclear, show the groups and ask which belong. This is the only pause this skill makes on its own.
5. If `HEAD` is detached, or a merge, rebase, cherry-pick, or revert is in progress, stop and report that state. A commit there does not land on "the current branch".

## Commit

1. Default to atomic commits: group intended changes by one reviewable concern, and separate docs, tests, generated artifacts, and production changes only when they are independently meaningful. Do not split proof from the behavior it proves. This is a strong default rather than a hard rule. When the user asks for one commit, or for the local history to be squashed or reordered into a clearer story, do that instead and rewrite only unpushed commits.
2. Stage named paths or hunks for the first group. `git add -p` is interactive and does not work in an agent shell. To stage part of a file, write the wanted hunks to a patch and run `git apply --cached <patch>`. Inspect `git diff --cached` before committing.
3. Write the message by [Message Format](#message-format).
4. Commit normally so hooks run. If a hook changes files or fails, inspect the result, fix only the in-scope cause, restage deliberately, and retry.
5. Repeat for the next intended group. Finish with `git status --short` and the created commit subjects.

## Message Format

Match the repository's convention from recent commit subjects: scope format, capitalization, and length. When none exists, use `type(scope): description`:

- Subject under 72 characters. Add a short body only for a reason the diff does not show, and a `BREAKING CHANGE:` footer when the change breaks a public interface.
- Scope is optional. Use it when it names the area a reader would look for.
- Imperative mood: "add", not "added". Lowercase description unless it starts with a proper noun. No trailing period.
- Keep wording the user supplied for the message.
- Use the `writing` standard: plain verbs, concrete nouns, no filler.

| Type | Use for | Not for |
|------|---------|---------|
| `feat` | New capability, endpoint, or function | Bug fixes, refactors |
| `fix` | Incorrect behavior corrected, crash prevented | New features, style-only changes |
| `refactor` | Code restructured with no behavior change | Anything that fixes a bug or adds capability |
| `docs` | Documentation or comments only | Any code change |
| `test` | Tests added or updated | Production code changes |
| `chore` | Dependencies, config, build tooling | Production logic changes |
| `style` | Whitespace or formatting with zero logic change | Any logic or behavior change |
| `perf` | Performance improvement | Feature additions or bug fixes |

```text
feat(auth): add password reset endpoint
fix(api): handle null response from external service
refactor(models): extract base class for data processors
```

## Output

```text
<hash> <subject>
<hash> <subject>

Remaining worktree: clean | <concise status>
```

Include hook warnings or failures. Omit the second commit line when only one commit was created. Keep the type choice, grouping, and wording internal: no preamble and no rationale for the message.
