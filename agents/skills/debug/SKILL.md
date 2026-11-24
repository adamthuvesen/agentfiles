---
name: debug
description: "Root-causes and fixes an active bug, error, or failing behavior when the cause is unknown. Read-only defect scan: review."
---

# Debug

Investigate the active failure in the user's request, prove its root cause, apply the smallest fix at the source, and check the behavior again.

Done means observed evidence supports one root cause that explains every symptom, rival causes were disqualified by evidence, the fix addresses that cause, and a relevant check shows the failure is gone without a material regression.

Route away when the request is not an active failure: a read-only defect scan with nothing failing belongs to `review`, and a change whose cause is already proven and approved is ordinary implementation.

## NEVER

- Do not pursue a single hypothesis. Write the differential register in [references/differential.md](references/differential.md) before any fix, unless the first observation already proves the cause outright.
- Do not present narrated execution as evidence. A claim about a runtime value or path counts only when an observed run, log, test, or query output backs it.
- Do not assert the state of anything unobservable from here, such as production data, deployed versions, or history beyond the checkout. When reconciling the code with a reported symptom requires such a claim, present it as an unverifiable hypothesis and name the observation that would settle it.
- Do not treat correlation, a pattern match, or a successful retry as root-cause proof. An intermittent failure that passes on retry stays open.
- Do not change several independent variables in one diagnostic step.
- Do not patch the symptom. The fix acts on the proven cause, and verification shows the causal chain broken, not the symptom hidden.
- Do not widen the task into proactive cleanup; use `review` or `simplify` separately.

## Investigate

1. Read the closest repository instructions, the complete error or symptom, and the path from input to failure. Recall repository-specific pitfalls when a persistent memory system is available.
2. For a regression that used to work, go to history first: `git log -p` and `git blame` on the suspect area, and bisect when a reproducible check exists. Most regressions trace to a recent change, and halving beats reading.
3. Localize structurally before reading deeply, using [references/localize.md](references/localize.md): trace the data or call path from the symptom to candidate functions. For a silent data bug with no error signal, manufacture the signal first with counts, null rates, and segment comparisons.
4. Obtain observable evidence. Prefer a minimal reproduction, but use a failing command, test, trace, log assertion, data comparison, or configuration check when the problem is intermittent, remote, or environment-specific.
5. Write the differential register: two to four candidate causes with genuinely different mechanisms, ranked by plausibility, each with the observation that would distinguish it. The failure mode this prevents is measured and real: an investigator anchored on the first plausible cause gains confidence without gaining accuracy.

If access or timing prevents useful evidence, stop and report the exact missing observation. Do not guess a fix.

## Prove

1. Choose the next check by discrimination: the cheapest observation whose possible outcomes best separate the top rival hypotheses. A check that the leading hypothesis would survive either way buys nothing.
2. Record each cycle: hypothesis, predicted observation, actual observation, verdict. Update the register instead of silently switching horses.
3. Read before running. Execute or instrument when the bug is stateful, intermittent, or reading leaves more than one rival standing.
4. Before declaring the cause, apply the closure gate: the cause explains every observed symptom, including its timing and population. Name the evidence that disqualified the runner-up. If any observed fact contradicts the leader, the investigation is not done.
5. After two non-discriminating observations or two dead ends, stop and rebuild the register with mechanisms outside the current frame, such as configuration, environment, or data rather than code. Consult the `advisor` with a compact evidence summary rather than grinding.

## Fix Loop

1. Apply the smallest source-level fix at the proven cause. Avoid unrelated refactors and defensive code for impossible trusted states.
2. Check whether the same cause exists at sibling sites. One root cause with several symptoms is one fix, applied everywhere it belongs.
3. Add a regression check when the behavior is reasonably testable. Otherwise define an equivalent before-and-after observation.
4. Re-run the failing observation, nearby regression checks, and any static or generated-artifact checks the change requires.
5. Inspect the final diff and status for diagnostic leftovers or unrelated edits.

## Output

```markdown
## Root Cause
<cause and the observed evidence that proves it>

## Rivals Considered
<each disqualified hypothesis with the observation that killed it, one line each>

## Fix
<paths and behavior changed>

## Verification
<check → observed result; include limits>

## Prevention
<test, assertion, monitoring, or process change only when it materially reduces recurrence>
```

Omit Rivals Considered when the first observation proved the cause. Omit Prevention when nothing useful belongs there. If no fix was justified, replace Fix and Verification with the differential register and the evidence still needed.

After the fix, store the pitfall when it is likely to recur and a persistent memory system is available.
