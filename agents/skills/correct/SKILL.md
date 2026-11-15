---
name: correct
description: "Improves how agents change a repo when work reveals mistakes, repeated effort, or weak verification. Use for scoped fixes or requested agentic DX audits."
---

# Correct

Make the next correct change easier to discover, implement, or verify. Fix the repository weakness that made the mistake easy.

Done means you can name the weakness, show why the chosen fix works, and identify any material gaps left. A decision to leave the repository unchanged can also satisfy the task.

## Scope and Evidence

- **During a task**, start with friction you encountered. Trace the affected path and check whether the repository contributed to the problem. Fix small, directly related weaknesses within the task's scope.
- **For a requested audit**, inspect the named scope. Read its instructions, architecture, and representative development paths. Look for current weaknesses and relevant evidence in this repo's Git history, review feedback, memory, and transcripts. If available, use only this repo's items from the newest report in `~/.local/share/agent-audit/correct/`. Verify candidates against current behavior. Rank them by impact, likelihood, and confidence.
- Distinguish historical failures, demonstrated current defects, architectural weaknesses, and proactive improvements tied to a stated requirement. One consequential case can justify a fix. An isolated misunderstanding or an unsupported concern may need no repository change.
- Weigh a proactive guardrail by the friction it adds. A simpler architecture, a cheap check that stays silent on correct code, or a check on a costly boundary (spend, production writes, secrets, data leaks) needs no past failure. A guardrail that slows or blocks routine work, such as a slow test, a noisy lint rule, or a frequent blocking hook, needs evidence of a recurring failure.
- For a plan or review, deliver evidence, the proposed change, and acceptance criteria. For implementation, keep changes within the authorized scope. Record material gaps left outside scope with evidence, the affected owner, and observable acceptance criteria.

## Pick the Highest Level That Works

1. **Architecture removes the mistake.** Give state, behavior, and definitions one owner. Derive values that would otherwise need manual synchronization. Remove competing paths.
2. **Types, automated checks, or fast tests reject it.** Model valid states and validate at trust boundaries. If the mistake is still possible, use a focused lint rule, hook, CI check, or fast test in the `check` lane. Make the error name what failed and how to correct it.
3. **Verification against the real app catches it.** Use the repo's `verify-<app>` skill when the running application is needed to prove the observable contract.
4. **Prose explains it.** Point to the owner, working command, or example when discovery is the problem. Record judgment calls and rationale that cannot be enforced.
5. **Independent review evaluates it.** Use focused review for costly judgment calls beyond the reach of stronger checks. Repeated findings can justify stronger enforcement.

For each proposed guardrail, explain why the higher levels cannot address the problem more directly.

Where a repo's AGENTS.md has an `## Enforced Rules` table, every enforced rule is a row in it. A row names the rule, cites the check as `path::name` (a function, class, or test the file defines). The repo's fast lane fails on a missing section, an empty citation, or a name the cited file does not define. Add the row in the same change as the check. Where a repo has no table, follow its existing conventions.

## Prove and Finish

- Preserve contracts people depend on. State intentional behavior changes and migration needs.
- Show that the valid path works and the relevant wrong path fails. Replay a past failure when available. For a new guarantee, use a targeted failure case and label it as such. Separate observed results from proposed checks and unverified environments.
- If a skill's instructions cause the mistake, correct those instructions and add or update a case in its eval suite. Compare old and new behavior when the eval can run. Report any missing proof.
- Use the repo's normal verification commands and keep local checks aligned with CI. Remove instructions, checks, and examples that the change makes obsolete. Keep one authoritative home for each rule.
- Report the friction, its cause, the fix and proof, and any material follow-up. If no durable fix is warranted, state the reason.
