# Hillclimb

Improve one measurable thing against a target over many attempts. A one-off fix belongs in `debug`. This is the loop.

The core rule: one change, one measurement, keep or revert. Never stack untested changes. Never claim a win from reading code.

## 1. Fix the Target

- Ground the workload before you choose the metric. Name the dimensions that can move the result, such as data size, history, state, and concurrency. Choose a case that reproduces the user's complaint. If no case reproduces it, fix the reproduction first.
- Fix one metric, the direction that counts as better, and a stop rule that pairs a target with a minimum number of attempts, so one lucky early win cannot end the run. Example: "at least 50% better than the baseline, and at least 10 attempts." Use the user's numbers when given.

## 2. Build and Freeze the Harness

- Build one repeatable command that prints the metric, sampled enough to clear the noise (a median of N runs, not one run). It must also print an error count and a count of the work done, so each attempt answers questions 4 and 7 of the checklist automatically.
- Prove the harness is sensitive: run contrasting realistic workloads and confirm the target case shows the symptom while easier cases separate as expected.
- Vet the harness with the `measure` checklist, then freeze it. Do not change it during the loop. If the harness is wrong, fix it in its own change and measure the baseline again.
- Record the baseline and a passing run of the regression gate (the tests that must keep passing) before any change.

## 3. Keep a Log

Keep `hillclimb.tsv` outside the tracked tree, with one row per attempt. Columns: id, hypothesis, change, before, after, delta, gate, verdict (kept or reverted), note. Read it before each attempt so you do not retry a dead idea.

## 4. Loop

Each hypothesis names a specific mechanism ("defer X off the boot path because it blocks first paint"), not "try memoizing something". For performance, try cheaper ideas first, in this order:

1. Do not do it. Stop work whose result nothing uses.
2. Do it, but not again.
3. Do it less.
4. Do it later.
5. Do it when nobody is waiting.
6. Do it concurrently.
7. Do it cheaper.

For each attempt:

- Make the change, or delegate it with a tight scope to the `implementer` role and review the diff. Run independent hypotheses in parallel only when each one has its own worktree.
- Measure before and after with the frozen harness, and run the regression gate.
- Keep the change only when the metric moves past the noise and the gate passes. Otherwise revert it in full. A change that "might help" is not kept.
- Commit each kept change on its own, staging only the files it touched. Log the row either way.

## 5. Push Past the First Plateau

After several rejected attempts in a row, change the category of idea, combine near-misses, re-read the source, or try something more radical. Correctness and simplicity outrank the number. Revert a win that breaks behavior. Keep a simplification that holds the number.

Stop when the stop rule is met, or when the remaining ideas cost more than they could return. Do not relax the stop rule to meet it. If you are stuck, report it.

## Report

The metric and the target, the baseline and the final value with the percent change, the attempt count (kept and reverted), one line per kept change, the log path, and the best idea not yet tried.
