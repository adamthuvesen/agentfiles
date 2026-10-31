---
name: measure
description: "Vets a measured number (speedup, regression, metric move, eval score) before you report or act on it. Also runs hillclimb loops and blinded evals."
---

# Measure

Vet the number in the user's request before anyone reports it or acts on it, or run the measurement loop the request names.

Done means the number ships with its unit, run count, range, and the thing that limits it, or with an explicit **inconclusive** verdict that names the missing check.

## Choose the Branch

- **A number to vet:** a benchmark, a before-and-after, a regression claim, a metric that moved, an eval score. Use the checklist below.
- **Improve one metric over many attempts:** use [references/hillclimb.md](references/hillclimb.md). Vet its harness with the checklist first.
- **Test how a prompt, skill, model, or agent change affects behavior:** use [references/eval-blinding.md](references/eval-blinding.md). Vet the resulting scores with the checklist.

A quick ballpark the user asked for needs one run. Still answer questions 4 and 7, and say it was one run. A choice between options is never a ballpark.

## Before You Run

- Write down the claim you expect to make, in the words you would ship: "export is 30% faster at p50 on the 60k-row dataset", or "activation rose 2.1 points for the treatment group". The questions below test that sentence.
- Read the measurement script or query. Note what it times or counts, and what it ignores.
- For timing on a shared machine, check the load (`uptime`) and the core count. If you cannot stop the competing work, alternate the sides so both see the same noise, and say so.

## The Questions

Answer each one with evidence from a run or a query, not from reading the code.

1. **Why not double?** Name the limiter that keeps the number from being twice as good. For performance, profile in a run you do not report, because profilers slow the work. Check CPU per process, I/O wait, and the load generator, which can saturate first. For a metric, find what moves it: the numerator, the denominator, or a change in the segment mix. If a change did not move the number, the limiter explains why. Find it before you call the change useless.
2. **Are the sides comparable?** For performance, run each side the way production runs it: release builds, production flags, warm or cold caches as production sees them, and the same data. For a metric, use the same population, window, event definitions, and filters. If one side ran on defaults or a different definition, you compared setups, not options. Fix that, then measure again before you pick a winner.
3. **Does it break a limit?** Do the arithmetic. Compare bytes per second with disk and network bandwidth. Compare operations per second with the available cores. If you remove a piece that takes 10% of the run, the run gets at most about 11% faster. A lift far larger than any past experiment, or a total larger than its population, points to a join fan-out, a double count, or a cache. A result past a limit measured something other than the work.
4. **Did it error?** Count failures, non-success responses, nulls, and dropped rows, and check that the outputs are correct, not just present. Rejections are often fast, and timeouts and retries are slow, so errors bend timings. If the script does not count errors, add the count.
5. **Does it reproduce?** Run each side at least 5 times. Alternate the sides (A, B, A, B) so warmup and drift do not favor one side. Report the median and the range. For a metric, compare the move with its normal variation across past periods, or use the experiment's interval. For an LLM eval, repeat the runs, because outputs change between runs. A gap smaller than the normal variation is no measurable difference.
6. **Does it matter?** Next to a micro result, measure the end-to-end path a user waits on, with realistic sizes. Report the micro result as a share of the whole. For a metric, state the effect size in the unit the decision uses, not only its significance.
7. **Did the work happen?** Confirm that the work ran inside the timed region or the counted rows. The request reached the server, the rows were written, the filter applied, the exposure was logged, and the code used the result. Generators that nobody iterates, promises that nobody awaits, results the JIT discards, and timeouts all produce numbers for work that never happened.

## Verdict

Lead with one word: **faster**, **slower**, **better**, **worse**, **no measurable difference**, or **inconclusive**.

Give the number with its unit, the run count, the range, and the limiter. Example: "p50 41 ms → 33 ms, median of 7 runs per side, range 32–35 ms after, bound by JSON parsing on one core."

Call it **inconclusive** in each of these cases:

- you claim a difference but cannot name the limiter
- the sides were not comparable
- you could not answer questions 4 and 7

Name the gap.

A PR body or a status update carries one primary number. Put the runs, the range, and the limiter evidence in a linked artifact or notes file.

## Handoff

- Finding a slowness or a metric break whose cause is unknown: `debug`, then vet its before-and-after numbers here.
- Choosing a library or approach from published benchmarks: gather the evidence with a `researcher`. Vendor numbers stay labeled as vendor-reported.
