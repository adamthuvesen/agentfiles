# Helper and Skill Contract

Every `verify-<app>` skill has the same small shape. The logic lives in one executable helper, so the skill cannot drift from what runs.

## Layout

```text
.agents/skills/verify-<app>/
  SKILL.md     ≤60 lines
  verify       one executable helper in the repo's language (≤300 lines; move drives into drives.* beside it when they outgrow that)
```

`.verify/` at the repo root is gitignored. `.verify/runs/<utc>-<sha7>[-dirty]/` holds evidence, and the helper never deletes it. Scratch state (temp HOME, data dirs, PIDs) lives in a temp directory the helper removes when it exits, also on failure.

## Commands

```text
verify                 drives covering files changed against the merge base with main, plus uncommitted and untracked files; the smoke drive when nothing matches
verify all             every drive
verify <drive> ...     named drives
verify list            each drive: name, what it proves, the paths it covers
verify control         one drive against a wrong expectation; exits 0 only when its exact expected FAIL is observed
```

Each drive prints one line, `PASS|FAIL|FLAKY <drive> <seconds>s <what it proved or why it failed>`. The run ends with the evidence path and exits non-zero when any drive failed. A failure message names what was expected and what happened, so the agent can act on it without opening the logs.

## Drive Table

The helper holds one table, and `verify list`, change selection, and the docs all read from it:

```python
DRIVES = {
    "import": Drive("Importing the sample CSV adds 12 transactions", paths=["src/ledger/importer/**", "src/ledger/cli.py"], run=drive_import),
    "export": Drive("Export writes a CSV with a header and one row per account", paths=["src/ledger/export/**"], run=drive_export),
}
SMOKE = "import"
```

- **paths** are globs. A change to files every drive depends on (the lockfile, shared config, the helper itself) selects all drives.
- **run** starts from a clean baseline, drives the real entry point, and asserts the user-visible result: rendered text, exit code, file contents, rows. A status code alone is not a result.
- Give each drive its own timeout, and keep the sum of all drives under 60 seconds.

## Isolation

The helper builds every child environment from one definition, as data, never by string-splitting:

- a temp HOME and XDG directories, data directories, and config paths for the app
- a free loopback port for each server it starts
- the app's own switches for external effects (network calls, telemetry, schedulers) set to off
- for a target with machine-global effects, a tripwire directory first on `PATH` whose stubs (`launchctl`, `defaults`, `brew`, `security`, `op`, `crontab`) log the call and exit non-zero. The run fails when the log is not empty.

Before the first drive, a preflight check confirms that the build is this checkout (`--version` against `git rev-parse HEAD`, a build-info route, or a fingerprint of the tracked diff), that every target is on the declared allowlist, and that the switches are set. It exits with the reason when any check fails. Start each server in its own process group and stop that group on exit.

Add the helper's environment knobs only when a real target needs them. A small CLI needs a temp HOME and nothing more.

## Evidence

Each drive writes into the run directory: the command, stdout, stderr, exit code, and the artifacts that prove the result (screenshot, output file, query result). Redact the values of environment variables whose names contain `KEY`, `TOKEN`, `SECRET`, or `PASSWORD`. The run directory also holds `summary.json`: drive, result, seconds, and the git sha with a dirty flag.

## SKILL.md

Frontmatter: `name: verify-<app>`, and a `description` that names the app and the verbs agents use: "Use to run, launch, drive, or verify <app>, or to prove a change to it works." Then, briefly:

- **Run.** `verify` with no arguments after a change. `verify all` before handing over larger work. `verify list` to see the drives.
- **Reading results.** What a FAIL line means, where the evidence is, and what `FLAKY` means.
- **Limits.** What the drives cannot prove (paid runs, production, real accounts) and how to prove those by hand when needed.
- **Gotchas.** Only real traps found while building it.

Do not list the drives in SKILL.md. `verify list` is the one home for them.

## Wiring

- Write `.agents/skills/verify-<app>/`. For Claude, make `.claude/skills` a relative symlink to `../.agents/skills` when `.claude/skills` does not exist. When it is a real directory, add a per-skill symlink instead.
- Add a `just verify` recipe (or the repo's runner equivalent) that calls the helper with its arguments.
- In AGENTS.md, add one line: "Prove changes with `just verify` (`verify-<app>` skill at `<path>`)." Where the repo has an `## Enforced Rules` table, add a row for the control, citing the helper's control function.
- Add `.verify/` to `.gitignore`.
- CI runs `verify all` and `verify control` in the verify job when they need no secrets or paid services. Where a drive needs a local-only tool, CI skips that drive by name and says so.
