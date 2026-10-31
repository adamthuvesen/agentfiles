# Full-Audit Guide

Read this only for explicit `review --full` work. A full audit reviews code at rest instead of a diff, so scope discipline replaces diff discipline. The lens references carry the defect content. This guide carries how to cover a codebase with them.

## Set the scope

1. Inventory languages, entry points, data stores, background jobs, generated files, tests, and public interfaces.
2. Read repository instructions and identify excluded, vendored, generated, or archived paths.
3. Map trust boundaries: user input, authentication and authorization, secrets, filesystem paths, SQL or shell execution, network calls, serialization, and third-party callbacks.
4. State the files or areas actually inspected. A large repository may need a bounded audit by subsystem. Do not imply exhaustive coverage when time or context prevented it.

## Cover by lens

Apply every lens from the SKILL.md routing table to each subsystem in scope. In audit mode the omission lens asks a wider question: what this subsystem's siblings all have that it lacks, such as the one endpoint without authorization or the one job without a timeout.

Use searches to find candidates, then read whole functions and their callers. Do not mechanically walk every pattern against every line or stop after a fixed number of hits. When the host supports parallel reviewer specialists, split by subsystem and give each finder every lens, since audit candidates cluster by code area rather than by defect class.

Every candidate still goes through [verification.md](verification.md). Audit mode changes coverage, never the evidence bar.

## Coverage record

End the audit with:

- exact scope and exclusions
- subsystems and lenses inspected
- commands or reproductions run and their observed results
- files or systems not inspected
- assumptions that limit confidence

"No findings" means no material defects met the evidence bar in the inspected scope. It never means the whole codebase is bug-free.
