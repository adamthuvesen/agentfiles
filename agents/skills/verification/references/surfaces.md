# Surface Recipes

Starting points per surface. The repo's existing harness wins over any recipe here. Each entry gives identity, inventory, drive, isolation, reset, and a control.

## Web UI

- **Launch and identity.** The repo's dev or preview server on a run-specific port. Identity through a build-info or health route, or a revision rendered into the page. Fall back to process start time against source mtime.
- **Inventory.** The route table: file-system routes (for example a Next.js `app/` tree) or the router config.
- **Drive.** Browser automation with a disposable profile, reusing existing Playwright or Cypress setup and selectors. Locate by ARIA role and accessible name. Wait on a visible state, never a fixed sleep. The `drive` subcommand runs headless from the shell, through the repo's Playwright or Cypress or a browser script the skill ships. An agent-side browser is for exploring while writing the map, never the proof path.
- **Observe.** ARIA snapshot plus a screenshot with the app identity visible, and a second read-only view (reload, API read) for mutations.
- **Isolate and reset.** A per-run port and data directory. Reset by reseeding through the app's own seed or fixture command.
- **Control.** Assert a heading or status text that the page does not render.

## CLI or TUI

- **Launch and identity.** Build or install once, then compare `--version` or the binary's embedded revision with `git rev-parse HEAD`.
- **Inventory.** The help tree: walk `--help` for every subcommand, or read the command registration.
- **Drive.** One isolated process per drive, in a PTY or tmux session for interactive programs. Pass explicit config and data paths, and prefer machine-readable output flags.
- **Observe.** Command, stdout, stderr, and exit code, plus the files it wrote.
- **Isolate and reset.** A temp HOME and temp XDG dirs per drive, so reset means a fresh temp dir.
- **Control.** Expect the wrong exit code, or an exact string that stdout does not contain.

## HTTP Service

- **Launch and identity.** Start on a run-specific loopback port. Identity through a version or health endpoint that reports the revision.
- **Inventory.** The OpenAPI document or the router's route listing.
- **Drive.** Plain HTTP requests through the public API with realistic auth. No internal admin shortcuts unless users have them too.
- **Observe.** Request, status, headers that matter, and the body, plus a second read that confirms any write.
- **Isolate and reset.** A per-run database or schema. Reset through migrations and seed from empty.
- **Control.** Expect the wrong status code or a missing field.

## Library

- **Launch and identity.** Build the package, install it into a clean virtual environment or temp project, and confirm the installed version or revision.
- **Inventory.** The public exports: `__all__`, the package index, or the `exports` map.
- **Drive.** A short consumer script per feature that imports only the public API, run in the clean environment.
- **Observe.** Script output and exit code.
- **Isolate and reset.** A fresh environment per run.
- **Control.** Assert a return value the function does not produce.

## Data Pipeline

- **Launch and identity.** Build into the declared dev target or a scratch schema only. Identity is the compiled SQL or manifest from this checkout. Record the dev target and schema in the manifest.
- **Inventory.** `dbt ls --select <selector>` or the orchestrator's job list.
- **Drive.** Build the selected models, then run read-only queries for row counts, key uniqueness, null rates, and the before/after delta against the production build, read through a read-only role. Production is a comparison source, never a drive target.
- **Observe.** Query text, results, and the deltas.
- **Isolate and reset.** A per-run schema suffix. Reset by rebuilding from source, never by editing tables.
- **Refuse.** Any target other than dev, and any role that can write outside the dev target or scratch schema. The build role may write only there. On a read-only warehouse, compile the models, wrap each compiled SELECT in count, key-uniqueness, and null-rate queries, and compare them with the production table through the read-only role.
- **Control.** Assert a row count or delta the data does not have.

## Config or Installer

- **Launch and identity.** Run the installer into a temp HOME, from a copy of the checkout when the installer writes into its own tree. Identity is the checkout's content fingerprint, since the SHA misses uncommitted changes.
- **Inventory.** The installer's ownership or projection manifest: every file it claims to own.
- **Drive.** Install, then assert each projected file exists, has the expected link target or merged keys, and passes the repo's own validator. When isolation skips steps the validator checks, run the parts it can and record the rest `unreachable` with that prerequisite. Run the installer twice and confirm the second run changes no user-visible destination. Compare the installer's own bookkeeping files separately and report their churn.
- **Observe.** The file tree diff, link targets, and validator output.
- **Isolate and reset.** A new temp HOME per run, with HOME and the XDG variables pointed at it. A temp HOME does not isolate launchd, system preferences, keychains, or package managers, so set the installer's own external-effects switch and keep the tripwire first on `PATH`. Assert after every run that the tripwire log is empty. With no such switch, the installer cannot be driven safely: report the gap.
- **Control.** Assert that a file the installer does not own is present.

## LLM Feature

An LLM feature lives inside another surface. Take launch, identity, inventory, and isolation from that surface.

- **Drive.** Fixed inputs through the user path, with recorded or pinned model settings.
- **Observe.** Deterministic assertions on structure: schema validity, tool calls made, required fields, refusal on known-bad input. No LLM judge inside the harness.
- **Control.** Assert a tool call or field that the fixed input does not produce.
