---
name: verification
description: "Creates or maintains a repo's verify-<app> skill: one fast command that drives the real app. To prove one change works, use that verify-<app> skill."
---

# Verification

Give a repository one fast command that proves a change works in the real app, or keep an existing one honest as the app changes. Fast checks prove the code is consistent. Verification proves the behavior: it starts the real artifact in a throwaway state, drives it the way a user does, and keeps evidence.

Done means one of:

- **Create:** the repo has a `verify-<app>` skill and helper per [references/helper.md](references/helper.md). `verify`, `verify all`, and `verify control` ran here, the control observed FAIL, `verify all` finished within its time budget, and the evidence directory exists afterwards.
- **Maintain:** `clean` or `changed`. Every drive passed live, the control observed FAIL, `verify list` matches the app's entry points, and the time budget holds. Or `blocked`, naming exactly what stopped the pass.

## Route

- No verification skill in the repo: create one.
- One exists and the request is to audit, update, extend, or speed it up: maintain it.
- One exists and the user wants to prove a single change: run its `verify` command. This skill is not needed.
- None exists and the user wants to prove a single change: prove it directly, then offer in one line to create the skill.
- An active failure with an unknown cause belongs to `debug`. A read-only defect scan belongs to `review`.

Look for an existing skill in `.agents/skills/`, `.claude/skills/`, and `.cursor/skills/`: a directory named `verify-*`.

## Size It to the Repo

Verification earns its place like tests do. Scale the drives to what users touch and what breaks:

- A small CLI or library: 1 to 3 drives, often a few seconds in total.
- An app with several surfaces: one drive per surface or core flow, usually 4 to 8.
- Never one drive per function. A drive proves a user-visible outcome; unit tests cover the rest.

The default time budget for `verify all` is 60 seconds on an idle machine, and shorter is better. A repository can state a larger budget in its `verify-<app>` skill, with the reason. A one-time build can run before the timed run, outside the budget. When the drives do not fit, make them cheaper (smaller fixtures, one browser for all pages, a tiny model config). Do not drop a drive to fit the budget.

## Create

1. **Read the repo, not the user.** Find the surface (web UI, CLI or TUI, service, library, pipeline, installer, training job, native app), the documented start command, existing harnesses (Playwright specs, CLI fixtures, smoke scripts), and how state is isolated. Take the recipe from [references/surfaces.md](references/surfaces.md). Ask the user only what the code cannot show.
2. **Get a working baseline.** If the checkout does not build or start, fix the documented step or report the failure first. A helper written against a broken base teaches wrong steps.
3. **Write the helper**, then the skill, then wire it in, all per [references/helper.md](references/helper.md).
4. **Prove it.** Run `verify all`, `verify control`, and `verify` with one changed file. Time `verify all`. Check that nothing the run started survives, and that the evidence directory does.

## Maintain

1. Run `verify all` and `verify control`. Fix any drive that fails because the harness drifted. A drive that fails because the app is broken is a product gap: report it, and never change the drive to accept broken behavior.
2. Compare `verify list` with the app's real entry points (routes, commands, jobs). Add a drive for a new core flow, and remove drives for entry points that no longer exist.
3. Check each drive's path globs against the current tree, so `verify` with no arguments still selects the right drives.
4. Time `verify all`, and make drives cheaper when the budget slips.
5. Commit corrections locally, one per logical fix. Never push from this pass.

## Prove a Fix

A drive that passes on HEAD alone does not show that the change fixed anything. Run the named drive on both sides:

1. Add a temporary `git worktree` for the merge base beside the checkout, never in `/tmp`, so the repo's relative paths and tools resolve the same way. Remove it afterwards.
2. Run the drive there. It must fail on its own assertion.
3. Run the same drive on HEAD. It must pass.

Report one verdict:

- **Proved:** fails on base, passes on head.
- **Not proved:** passes on both. The drive does not test the fix.
- **Could not run:** a harness, setup, or startup error on either side. This is never proof, because a crash looks like a failure.

## NEVER

- Never drive a target that is not local and disposable: remote hosts, shared staging, production databases, a dbt target other than dev, the user's real HOME or browser profile. A temp HOME does not isolate machine-global state (launchd, system preferences, keychain, package managers, cron). A target with such effects needs its own off switch, checked before every drive, and a tripwire that proves it held.
- Never spend money or write to production from a drive. Paid runs stay outside `verify` and need the user's approval.
- Never report a pass without a control. `verify control` re-drives one check against a deliberately wrong expectation and must observe FAIL. Mutate the assertion (expected text, exit code, row count), never the environment: a stopped server proves nothing about the drive. Store the expected failure detail as a constant and pass control only when that single failure appears. Any other failure, such as a crash, a tripwire hit, or a timeout, fails the control.
- Never launder a flake. A failed drive is FAIL. A pass on a retry is reported as `flaky`, never `pass`.
- Never drive an instance this run did not start. Stop only what the run started, by process group or PID, never by process name.
- Never let cleanup delete the evidence.
- Never prove through a side door: internal setters, test-only endpoints, or mocks beyond an existing production boundary.
- Never edit product code from this skill. A drift in the harness is fixed in the harness. A broken app is reported.

## Output

```markdown
## Verification
<skill path> · <surface> · `verify all`: <n> drives, <seconds>s · control: FAIL observed
Evidence: <run directory>

| Drive | Proves | Result | Time |

## Gaps
<product gaps, unfixed harness gaps, entry points with no drive and why>
```

Maintain adds an `Outcome:` line (`clean`, `changed`, or `blocked`, with the reason) and the commit subjects. Omit Gaps when there are none.

Afterwards, store non-obvious launch or isolation pitfalls when a persistent memory system is available.
