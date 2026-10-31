---
name: verification
description: "Creates or maintains a repo's verify-<app> skill that drives the real app and proves behavior. To prove one change works, use that verify-<app> skill."
---

# Verification

Give a repository a project-local `verify-<app>` skill that launches the real app, drives it the way a user does, and leaves evidence that survives teardown. Or keep an existing one honest as the app changes. Everything written here is read cold, mid-task, by an agent that has never seen the app.

Done means one of:

- **Create:** a `verify-<app>` skill exists in the repo, its own instructions ran end to end once (launch, doctor, one mapped feature, control, cleanup), the control observed FAIL, a cold reader completed a drive from the skill alone, and the evidence directory still exists after cleanup.
- **Maintain:** `clean` or `changed`, with the inventory diffed against the map, every mapped feature driven live, a control observed FAIL, and coverage reported per feature. Or `blocked`, naming exactly what stopped the pass and the coverage reached.

## Route

- No verification skill in the repo: follow [references/create.md](references/create.md).
- One exists and the request is to audit, update, extend, or re-prove it: follow [references/maintain.md](references/maintain.md).
- One exists and the user wants to prove a single change works: use that `verify-<app>` skill directly. This skill is not needed.
- None exists and the user wants to prove a single change works: prove it directly, then offer in one line to create the skill.
- An active failure with an unknown cause belongs to `debug`. A read-only defect scan belongs to `review`.

Locate an existing skill in the repo's project-local skill directories (`.agents/skills/`, `.claude/skills/`, `.cursor/skills/`): a directory named `verify-*`, or one whose body has launch, doctor, and drive sections beside a `features/` map. Several candidates: ask which. Both branches write to the contract in [references/feature-map.md](references/feature-map.md) and take launch, drive, and control recipes from [references/surfaces.md](references/surfaces.md).

## NEVER

- Never drive a target that is not local and disposable: remote hosts, shared staging, production databases, a dbt target other than dev, the user's real HOME or browser profile. A temp HOME does not isolate machine-global state (launchd, system preferences, keychain, package managers, cron), so a target with such effects needs its own off switch and a tripwire proving it held. The generated doctor accepts only its declared targets, by command, not by prose.
- Never run the target with a hand-typed environment, including while diagnosing the baseline. Isolation lives in the helper from the first run, and every run goes through it (`exec -- <command>` for diagnosis). Retyped environments break silently, for example when a shell does not word-split a variable into separate assignments.
- Never report a pass without a control. Each run re-drives one mapped check against a deliberately wrong expectation and must observe FAIL. Mutate the assertion (expected text, exit code, row count), never the environment: a stopped server proves the doctor, not the drive. A control that passes means the harness cannot fail. Fix the assertion before anything is handed over or called clean.
- Never launder a flake. A failed drive is FAIL. One retry is allowed only after doctor and reset, and a pass on retry is recorded `flaky`, never `pass`.
- Never drive an instance this run did not start, or one not doctored since it last did something surprising. Refusing to double-drive a shared instance beats corrupting the user's session.
- Never let cleanup eat the proof. Stop what you started by PID or session, never by process name, and confirm the evidence exists at its named path after teardown.
- Never prove through a side door: internal setters, test-only endpoints, or mocks beyond an existing production boundary. When the safe path is a dry-run, observe what it actually skips (files, network, refs) instead of trusting its name.
- Never edit product code from this skill. When the map says one thing and the app does another, fix the map if the map drifted, and report a product gap if the app broke.

## Output

```markdown
## Verification skill
<path> · <surface> · helper: <invocation>

## Proof run
launch → doctor → drive <feature-id> → control (FAIL observed) → cleanup
Evidence: <run directory, confirmed after cleanup>

## Coverage
| Feature | Source read | Live | Result |
<result is pass, fail, flaky, unreachable (prerequisite), or drift fixed>

## Gaps
<product gaps, unfixed harness gaps, unmapped inventory, unmet prerequisites>
```

Maintain adds an `Outcome:` line (`clean`, `changed`, or `blocked`, with the reason when blocked) and the commit subjects. Create omits Coverage beyond the seeded features. Omit Gaps when there are none.

Afterwards, store non-obvious launch, isolation, or identity pitfalls when a persistent memory system is available.
