# Localization Moves

Shortlist where the cause can live before reading anything deeply. Structural moves beat open-ended reading, and history moves beat both when the behavior used to work. Target the function level: a file is too coarse to reason about, a line too brittle to trust.

## History moves

For any regression, history is the cheapest oracle:

- `git log -p --since=<window> -- <suspect paths>` answers what changed recently. Most regressions trace to a recent change, so a fresh commit touching the symptom's path outranks any amount of code reading.
- `git blame` on the symptom region names the commit and intent behind each suspicious line.
- `git bisect` finds the breaking commit in log2(n) steps when a reproducible check exists. Requirements: a clean working tree, a deterministic check, and a property that flips once. Stash or commit local changes first, use `git bisect run <cmd>` for an automatable check, and always finish with `git bisect reset`. A flaky or gradual signal makes bisect lie silently. For those, verify each probe with repeated runs or bisect manually with judgment at each halving.

## Structure moves

- Trace the path backward from the symptom: which function produced the wrong value, which callers feed it, which config or schema shapes the input. Use structural search or the language server, not recall.
- Compare against a working sibling: the nearest path, branch, environment, or entity that behaves correctly. The difference between the working and broken path is a localization signal stronger than anything inside the broken path alone.
- Minimize the failing input: cut the reproduction down while the failure persists. Every removed piece eliminates candidates, and the minimal case often names the cause outright.

## Silent data bugs

Wrong numbers with no error have no failure signal to trace, so manufacture one first:

- Count at each stage: row counts, null rates, distinct keys, duplicates along the pipeline. The stage where the number goes wrong localizes the cause.
- Split by segment: by time window, entity type, source system, or population slice. The shape of who is affected is evidence. A bug hitting a third of rows has a mechanism that selects that third.
- Check grain and boundaries: join fanout, aggregation grain, inclusive versus exclusive windows, null comparison semantics. These produce silent skew, never errors.
- Default suspects, checked in order: a recent upstream change, schema or value drift from the source, silent null handling, join cardinality, partial or late loads.

## Environment-shaped failures

When behavior differs between local and remote, dev and prod, or one role and another, the code is usually the same and the world around it is not. Enumerate what actually differs: configuration, credentials and roles, data visibility under those roles, feature flags, library versions, region, clock. The same query can legitimately return different data under different roles or policies, so an identical-code different-result report localizes to the environment axis, not the code.

## Stop condition

Localization ends with a shortlist of one to three functions or config sites that the differential register's hypotheses live in. If the shortlist is still a directory, keep localizing. Reading a whole subsystem line by line is the move of last resort, not the default.
