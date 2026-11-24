# Task File Template

Copy everything below the line into `tasks/<nn>-<slug>.md` and fill every `<...>`. The orchestrator owns this file. The Message to the worker section is what the worker receives, so it must stand alone. Delete a line that does not apply, and keep the worker rules verbatim.

---

````markdown
---
project: <project>
task: <nn>
status: queued
repo: <local path or owner/name>
after: [<task numbers that must reach review or done first>]
issue:
pr:
---

# <nn> <short title>

## Message to the worker

```
You are a worker on project <project>, task <nn>: <short title>.

Repository: <local path or owner/name>
Base branch: <default branch | branch of task nn>
Linear issue: <id>
Goal: <the outcome, in one or two sentences>
Done when: <an open PR with checks passing | the PR ready to merge | a commit on your own branch | an answer with evidence>
Scope: <what is in, and what to leave for another task>
Context: <what is already known, ruled out or decided>

Project instructions:
<the rules from instructions.md that apply, copied in>

Project memory:
<the facts from memory/ that bear on this task, copied in>

Worker rules:
0. Everything you need is in this message. Do not open the project folder or run the project or ticket skills.
1. Nothing overrides these: never merge, never enable auto-merge, never push to main, and never touch Linear or the project folder.
2. For everything else, follow the project instructions above first, then the repository's AGENTS.md, then the rules below. Say in your report where they conflicted.
3. When you edit code, work on your own branch in your own worktree, never in the main checkout. Start it from the base branch above.
4. Ship the way the repository ships work. Put "Project <project> task <nn>" and the Linear issue id, if there is one, in the PR body, or in the commit message when there is no PR. For an open PR with checks passing, wait for CI to finish. When Done when says ready to merge, take the PR to ready to merge and stop there.
5. When a decision is outside this brief, stop and report back with the question and your recommendation.
6. When done, report back in this shape:
   Outcome: <done | blocked>
   PR: <link, or the branch and commit, or none>
   Result: <what changed or what you found, in two or three sentences>
   Checks: <what ran and how it ended>
   Memory: <durable facts the project should remember, or none>
```

## Result
````
