# Generated Skill Contract

The shape every `verify-<app>` skill follows. Create writes it and maintain enforces it. The fixed shape is what makes index hygiene and inventory diffs mechanical, so do not add sections or rename headings.

## Layout and Budgets

```text
verify-<app>/
  SKILL.md              ≤100 lines
  verify                one executable helper, ≤300 lines (any extension the repo's language needs)
  drives.*              optional per-feature drive logic the helper dispatches to
  features/README.md    index, conventions, inventory
  features/<slug>.md    ≤60 lines each; 3–5 at create
```

The run directory `.verify/` at the repo root is gitignored. `.verify/state/` holds PIDs, temp homes, and data dirs, and cleanup deletes it. `.verify/runs/<utc>-<sha7>[-dirty]/` holds evidence, and cleanup never touches it.

## SKILL.md

Frontmatter is `name: verify-<app>` and a `description` naming the app, its surface, and the verbs agents use: "Use to run, launch, drive, or verify <app>, or to prove a change to it works." Without frontmatter the skill never registers. Without those verbs, a host's built-in run flow never finds it.

Sections, in order, each grounded in what the repo actually does, with no placeholders:

- **Launch / Reset.** The helper's `launch` command, the ready signal (log line, port answering, prompt), and `reset`, which returns the instance to the baseline state without relaunching (reseed, reset the database, wipe the temp HOME). For a short-lived CLI, launch builds once and every drive gets its own isolated PTY or process.
- **Doctor.** The `doctor` command, and what it checks. See Doctor below.
- **Drive.** The `drive <feature-id>` command and the harness conventions. Stable handles (ARIA roles and names, data attributes, route paths, prompt strings, exit codes) over coordinates and tab order. State the session sequence (`launch`, `doctor`, one or more `drive`, `control` once, `clean`), which holds even when proving a single feature. State the flake rule: a failed drive is FAIL, and one retry after doctor and reset is recorded `flaky`.
- **Evidence.** What each drive captures, the manifest keys, and the redaction rule. Capture the action and the resulting state, and verify side effects (files written, rows changed, messages sent) through a second read-only view. A **Control** sub-bullet shows the exact `control` command and the assertion it mutates.
- **Cleanup.** The `clean` command. It stops only PIDs and sessions recorded in `.verify/state/`, writes the tripwire state (`empty`, or the logged calls) into the run directory, removes scratch state and any scaffolding the helper created, and leaves `.verify/runs/` intact.
- **Helper.** Every subcommand with a one-line invocation, plus the override variable. A helper the reader has to reverse-engineer is not a helper.

Point at the repo's own files for install steps, scripts, and quickstarts instead of copying them. A copy goes stale.

## Helper

One executable in the repo's scripting language or POSIX sh, with the subcommands `launch`, `doctor`, `reset`, `drive <feature-id>`, `control`, `clean`, and `exec -- <command>`, which runs an arbitrary command inside the isolation environment for diagnosis. It takes one documented override variable (for example `VERIFY_TARGET`) that exists only so the proof can point doctor at an undeclared target and watch it refuse. It may add other subcommands, such as `inventory`. Where a subcommand is a single existing repo command, the helper may delegate to it, but the subcommand still exists. The helper holds the isolation definition and builds each child environment from it as data, never by string-splitting, rechecks the allowlist before every child it starts, and puts the tripwire directory first on `PATH`. When drives outgrow the budget, keep the helper a dispatcher and move per-feature logic into `drives.*` beside it. Every `drive` appends one block to the run's `manifest.txt`:

```text
feature: <sub-feature id>
entry: <entry point used>
command: <replay form, `<helper> exec -- <argv>`, secrets redacted>
exit: <code of the command whose output decided the result>
result: pass | fail | flaky | unreachable
target: <port, dev target and schema, or temp HOME>
sha: <git HEAD>
dirty: true | false
started: <UTC ISO-8601>
```

A replay is valid only after a fresh `launch`, and the feature file names any state it assumes. `control` writes its own block with `feature: control:<sub-feature id>`, the mutated assertion in `command`, and `result: fail-observed | passed-unexpectedly`. A run whose manifest lacks a `fail-observed` control block proves nothing.

Redact the values of environment variables whose names contain `KEY`, `TOKEN`, `SECRET`, or `PASSWORD`, in the manifest and in every captured log.

## Doctor

A read-only command answering "is this instance worth driving?" It exits non-zero and says why when any check fails:

1. **Build identity.** The running instance matches the checkout. Prefer an app-exposed revision (health endpoint, `--version`, build info) compared with `git rev-parse HEAD`. Otherwise fall back to comparing the process start time with the newest source mtime, and report `stale: source newer than process`. A surface with no long-lived process (installer, library, pipeline, short-lived CLI) records a content fingerprint of the checkout at launch (HEAD, a hash of the tracked diff, and untracked files) and doctor rejects a drive when it has changed.
2. **Ownership.** The PID, port, or temp directory belongs to this run, recorded in `.verify/state/`.
3. **Allowlist.** The declared targets are the only ones doctor accepts: the loopback host and run port, the declared dev target or scratch schema, the run's temp HOME, and for a pipeline the named build role (writes only to that dev target or scratch schema) and the named read-only comparison role. Doctor compares the configured host, target, `HOME`, and connected role (for a warehouse, the session's current role) against that list and exits non-zero on anything else. It also confirms that the target's switches for external effects are set in the child environment and that the tripwire log is empty. Production is reachable only as a comparison source whose connected role equals the declared read-only role.

## features/README.md

Sections, in order:

- **Baseline preconditions.** Launch settings, disposable data locations keyed by run ID, seed data, and the doctor requirement.
- **Driving conventions.** Start each recipe from baseline and restore seeded data after a mutation.
- **Inventory.** One command that lists the surface's user-facing entry points (route table, CLI help tree, `dbt ls --select <selector>`, the installer's ownership manifest), plus how its output maps to `Inventory-id` values. Below it, an `Unmapped:` list of inventory IDs deliberately left out, each with a reason (one reason may cover a named group), so a new entry point is distinguishable from a known omission.
- **Proof, skip, and flake reporting.** Record the feature ID and entry point with every artifact. Report an unreachable path with the command attempted and the unmet prerequisite. Never report a skipped entry point as verified through a different one.
- **Control.** Which feature the control uses and which assertion it mutates.
- **Features.** A table with `Feature`, `File`, `Inventory ids`, and `Last verified` (`<sha7>[-dirty] <date> <created|clean|changed>`). A pass updates only this column, so the README's history is the pass history.

## Feature Files

An H1 title and one paragraph describing the user-visible behavior, then two key lines:

```text
Source: <entry-point paths a reader starts from>
Inventory-id: <ids from the inventory command>
```

Then exactly these four H2s, in order:

1. `Sub-features`: short IDs, one line each, and one ID per user entry point, so driving every ID drives every entry point. When the inventory is large and uniform (dozens of projected config files, generated routes), one ID may cover a class of entry points. It then lists the inventory IDs it covers, and its drive asserts every one of them, not a sample. These feed the manifest's `feature` key.
2. `How to get to it (user POV)`: every user entry point. A proof through one entry point does not cover the others.
3. `Driving it with <helper>`: starts with `Preconditions:`, then labeled bullets pairing a user action, the exact command, and the observable result, and ends with a **Proof** bullet naming the artifacts written.
4. `Gotchas`: traps that waste or invalidate a run (debounce, focus, default output formats, cached state).

Keep implementation detail out of the map. Name user paths, stable handles, required state, commands, and observable proof.

## Example Feature File

```markdown
# Export report

Export writes the current report as CSV from the CLI or the report page, and refuses an empty date range.

Source: src/cli/export.py, src/web/routes/report.py
Inventory-id: cli:report export, route:/reports/:id/export

## Sub-features

- `export-cli` writes a CSV with a header row and one row per metric.
- `export-web` downloads the same CSV from the report page.
- `export-empty` exits 2 with `no rows in range` for an empty date range.

## How to get to it (user POV)

- Run `app report export --from <date> --to <date> --out <file>`.
- Choose `Export CSV` on a report page.

## Driving it with ./verify

Preconditions: baseline seed loaded; `./verify doctor` exits 0.

- **Export.** Run `./verify drive export-cli`. Exit 0, and the CSV has header `metric,value` and 3 rows.
- **Web export.** Run `./verify drive export-web`, which chooses `Export CSV` on the seeded report. The downloaded file is byte-identical to the CLI export.
- **Empty range.** Run `./verify drive export-empty`. Exit 2, and stderr contains `no rows in range`.
- **Proof.** Artifacts in the run directory: `export-cli.csv`, `export-web.csv`, `export-empty.stderr`, and the manifest blocks.

## Gotchas

- Dates are inclusive and in UTC. A local-time boundary drops a day.
- The web export streams, so wait for the download to complete before reading the file.
```
