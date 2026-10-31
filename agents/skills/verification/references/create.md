# Create a Verification Skill

Generate `verify-<app>` for a repo that has no scripted way to prove its behavior.

## 1. Interview the Repo, Not the User

Answer these from the codebase, and ask the user only what cannot be observed, such as credentials or which of two equally primary surfaces matters:

- **Surface.** What a user actually touches: web UI, CLI or TUI, HTTP service, library, data pipeline, config installer, LLM feature. Pick the primary one, note the rest, and take its recipe from [surfaces.md](surfaces.md).
- **Run.** The repo's own documented start command (package scripts, justfile, Makefile, README). Ports, env vars, seed data, auth.
- **Drive.** Existing harnesses first: Playwright or Cypress specs, CLI test fixtures, HTTP clients, a debug port. A generic recipe only when none exists.
- **Observe.** Screenshots, ARIA snapshots, transcripts, response bodies, exit codes, logs, rows.
- **Auth.** How a drive signs in without the user's session: a seeded dev account, a test token, or a dev-only bypass. With no such route, the affected features carry that prerequisite in the map instead of signing in through the user's profile.
- **Identity.** How a running instance proves which build it is: a version endpoint, `--version`, build info, or only process start time.
- **Isolate and reset.** Whether two instances can run side by side (ports, data dirs, profiles, temp HOME), and how to return one to baseline without relaunching. When state cannot be isolated from the user's (a fixed data directory, a single-instance lock), do not drive at all: report the missing override as a gap. Never drive an instance the run did not start.
- **Inventory.** One command that lists the surface's user-facing entry points. When nothing enumerates them, derive a listing from the routing or command-registration code and say how it was derived.

## 2. Place the Skill

- Follow an existing project-local skill directory convention when the repo has one. A directory the repo installs into users' tools, such as a shared global skill catalog, is not project-local.
- Otherwise write `.agents/skills/verify-<app>/`, which Codex and Cursor discover directly. For Claude, if `.claude/skills` does not exist, create `.claude/` and make `.claude/skills` a relative symlink to `../.agents/skills`. If it is a real directory, add a per-skill symlink `.claude/skills/verify-<app>` pointing at `../../.agents/skills/verify-<app>`.
- When `.claude/skills` is a whole-directory symlink, write files by hand. A skills installer run in project scope writes through the symlink into the canonical directory.
- Add one line to the repo's agent entry file (`AGENTS.md`, else `CLAUDE.md`): "Prove user-facing changes with the `verify-<app>` skill at `<path>`." Agents in hosts that do not discover skills find it only through this line. If neither file exists, create `AGENTS.md` with that line and say so.
- Append `.verify/` to `.gitignore`.

## 3. Isolate, Then Get a Working Baseline

Before the first run of anything, start the helper in the placed skill directory with its isolation definition and its `exec` subcommand, and diagnose the baseline only through `exec`. The definition covers temp HOME and XDG dirs, data dirs, ports, and the target's own switches for external effects. It also puts a tripwire directory first on `PATH`, whose stubs for machine-global commands (`launchctl`, `defaults`, `brew`, `security`, `op`, `crontab`, `systemctl`) log the call and exit non-zero. Confirm through `exec` that the stubs resolve and the switches are set before the first real run. Every command a drive calls (status and doctor CLIs included, not just the target) must honor those switches, and a read-only machine-global call counts as a leak too. When the target has machine-global effects and no switch that disables them, stop and report that gap. Do not drive it.

If the checkout does not build or start as-is, fix that first or report the exact failure before generating. A skill written against a broken base teaches wrong steps. When an irrelevant missing asset blocks startup (a static directory the API never serves, a sample config), the helper may create it, marked as verification scaffolding, and `clean` removes it.

## 4. Choose, Then Write Helper, Skill, and Map

1. Run the inventory command. Choose 3–5 features by user value and churn, covering every entry point of each chosen feature. List every other inventory ID under `Unmapped:` with a reason.
2. Choose the control: the cheapest mapped drive whose assertion can be inverted cleanly, such as an expected exit code, an exact string, or a row count.
3. Complete the helper started in step 3 (its drives, control, and override variable), then write `SKILL.md`, then the feature map, all per [feature-map.md](feature-map.md). The skill documents what the helper does, so the helper comes first.

Keep generated files within their budgets. Cut explanation before cutting commands or observable results.

## 5. Prove It

Run the skill's own instructions end to end: `launch`, `doctor`, `drive` one mapped feature, `control`, `clean`. Then confirm:

- The drive recorded `result: pass` with evidence in the run directory.
- The control recorded FAIL for the mutated assertion. A passing control blocks handover: the assertion cannot fail, so fix it and rerun.
- Doctor rejects a target off its allowlist. Set the helper's one documented override variable (for example `VERIFY_TARGET`, which exists only for this check) to an undeclared host, target, or HOME, run doctor and one drive, and observe both refuse without driving anything.
- After `clean`, no process or port the run started survives, and the run directory still exists.
- `clean` recorded the tripwire state in the run directory as empty. Any entry means isolation leaked: stop, report what ran, and restore it before anything else.

Run `clean` after every failed iteration too, so broken attempts do not strand processes and ports. A generated skill that was never executed is a draft, not a deliverable.

## 6. Cold-Read Check

The skill is written for an agent that has never seen the app, so test it with one. When subagents are available, give a fresh one only the skill path and one other mapped feature: "Using only `<path>`, verify `<feature-id>` and report the run directory and manifest." It starts after your `clean`, never alongside your instance, and edits neither the skill nor product code. Every point where it stalls, guesses, or reads product source to proceed is a gap in the skill. Fix the gaps and rerun the cold read, at most two rounds. A stall that survives the second round is reported under Gaps rather than iterated. Fixes made after the final round get an author proof run and are reported as not cold-read. When no subagent is available, re-read the skill as a stranger, following only what it says, and report that the cold read was done by the author.

## 7. Hand Over

Fill the `Last verified` column from the final proof run. Report with the Output shape in the skill root. Mention that `verification` also audits the skill later as the app changes.
