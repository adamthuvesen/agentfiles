---
name: correct
description: "Makes mistakes agents keep repeating in a repo impossible: enforce each by architecture, types, lint, hook, or test before docs. Use when asked to correct."
---

# Correct

Change the repository in the user's request so the next agent cannot repeat the mistakes the user keeps correcting.

Done means each repeated mistake class has its evidence, the highest enforcement level that works, a check proven to fail on a real past instance, and a row in the repository's rule table.

Assume every contributor is an agent that sees only the files it opened, copies the nearest example, and takes the shortest path that compiles. Design the repository so that a change that looks right from one file is right for the whole repository.

## NEVER

- Do not fix a class with a docs or agent-instruction rule when a higher level can enforce it. Text is the level nothing fails on.
- Do not add a check you have not seen fail on a real past mistake. A check that never fails is a decoration.
- Do not codify a single occurrence. A class needs at least two instances.
- Do not read session history from other repositories.

## 1. Find the Mistake Classes

Collect corrections from these places, scoped to this repository:

- `git log`: reverts, fixups, "actually" and "oops" commits, and fixes that undo a recent change.
- PR review comments, with `gh`. Look for the same objection on different PRs.
- Persistent memory: correction, feedback, and pitfall entries for this project, in the native memory and in Engram when available. Each one records a mistake that happened.
- The agent instruction files and comments that explain workarounds. A rule written twice is a rule that did not hold.
- This client's session transcripts for this repository, when they are readable. Look for the user correcting the agent.

Group the mistakes into classes. A class counts once it has happened twice. Rank the classes by frequency multiplied by cost.

## 2. Pick the Highest Level That Works

For each class, take the first level that makes the mistake impossible or loud:

1. **Architecture removes it.** Give each piece of state one owner and each task one supported way. Hide internals so the wrong import fails. Replace hand-synced lists with one source of truth. Delete the old way and the dead code an agent would copy.
2. **Types or a check reject it.** Make the bad state unrepresentable. If bad code still compiles, add a lint rule, a CI check, or an agent hook whose error message names the file, type, or function to use instead. If the bad pattern is already common, fail only on new additions.
3. **A test catches it.** Test the behavior a user observes. Fix or delete any test that would still pass if every function it calls returned nothing.
4. **Docs or an agent rule state it.** Use this level only for judgment calls that no check can decide.

Write down why each higher level did not work. That reason is part of the deliverable.

## 3. Fix and Prove

- Fix the top classes now, one atomic commit per class.
- Prove each new check fails on a real past instance. Check out or replay the offending change, run the check, and capture the failure. Then show it passes on the fixed tree.
- Run the same command locally and in CI. A check that only runs in one place drifts.
- An exception goes on the offending line, with a reason, an expiry date, and the name of the human who approved it.

## 4. Keep the Rule Table

Keep one table in the repository's agent instruction file, under a heading such as `## Enforced Rules`:

```markdown
| Rule | Enforced by | Added |
|---|---|---|
| Use `paths.repo_dir()`, never a literal home path | `ruff` rule TID251 in `pyproject.toml` | 2026-10-04 |
| Commit generated lockfiles with the change | CI step `lockfile-drift` | 2026-10-04 |
```

When the user corrects an agent in a later session, look up the rule. A missing rule is a new class candidate. A rule that exists with nothing enforcing it is a repeat, so raise it to a higher level in the same change. Remove a row once its mistake can no longer happen, for example when the code it guarded is deleted.

## Output

```markdown
## Classes
<class: instances with evidence (commit, PR comment, memory entry), level chosen, why higher levels did not work>

## Proof
<check → failure on the past instance → pass on the fixed tree>

## Commits
<one subject per class>

## Not Fixed
<lower-ranked classes, and constraints left at the docs level with the reason>
```

## Handoff

- One known mistake to fix now, with no pattern behind it: fix it directly, or use `debug` when the cause is unknown.
- A durable fact that no check can enforce: store it in memory instead.
