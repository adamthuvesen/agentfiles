# Verification Protocol

Every candidate finding passes through this protocol before it may be reported. The goal is to kill weak candidates, not to defend them. A reviewer who found a candidate wants it to be real. Verification exists to remove that thumb from the scale.

## Refute first

Attempt to disprove the candidate before gathering any more evidence for it.

Hand all candidates to a fresh `reviewer` specialist that did not find them, with only the candidates, the scope, and this protocol. The finder's reasoning stays behind. Without specialist support, run refutation as its own pass.

With `--cross-model`, run refutation on the other model family instead, because a refuter from the finder's family shares its blind spots. Send all candidates in one headless call. The flag is the user's opt-in, because the call sends the code to that model's vendor.

- From a Claude host, use Codex: `codex exec -s read-only -C <repo> -o <file> "<prompt>"`.
- From a Codex host, use a Claude model through `claude -p`: `claude -p --permission-mode plan "<prompt>"`.

A candidate that only the `--cross-model` finder raised already comes from the other family, so refute it with the fresh specialist instead. The prompt tells the refuter not to edit, create, or delete files. Ask for one verdict per candidate with the kill evidence or the reason none held. A headless call takes one to several minutes, so start it as soon as the candidate pool is final. If the CLI is missing or fails, say so under Checks and Limits and fall back to the fresh specialist. Re-read the raw files, not your notes, and argue the other side.

For each candidate, hunt for the evidence that would kill it:

1. A guard, validation, type, or constraint that makes the triggering input unreachable.
2. A caller contract that already excludes the bad state.
3. A test that pins the exact behavior the candidate calls wrong.
4. A convention or sibling site showing the code is consistent, not broken.
5. An infeasible path: the branch order, lock, or schedule the failure needs cannot occur.

Cite the file and line for whatever you find, in either direction. A candidate killed here is refuted. Record one line on what disproved it.

## Ground what remains

For candidates that survive refutation, buy certainty cheaply before reporting:

- Run the repository's own oracles when they bear on the claim: type check, lint, a targeted test. Their output is evidence in both directions.
- A claim of the form "input X produces wrong result Y" is a runnable claim. Construct X and run it when a safe, cheap harness exists: a unit test, a REPL call, a query against sample data. A narrated trace is a hypothesis, not an observation. Models simulate code poorly and confidently.
- Never run destructive, paid, or production-facing operations to verify a finding. State the limit instead.

## Verdicts

- **Confirmed:** the failure path was observed by running it, or every link in the path is cited from the code and no refutation held.
- **Plausible:** the reasoning survives refutation but a material link is unverified: the triggering input was not run, or an external behavior is assumed. Name the missing evidence.
- **Refuted:** the kill evidence holds. Drop the candidate. Keep one line for the report's limits section when the disproof was informative.

Severity is set after the verdict, from demonstrated impact and likelihood. Verification never raises severity to justify the work spent on it.
