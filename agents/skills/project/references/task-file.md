# Task File Template

Copy everything below the line into `tasks/<nn>-<slug>.md` and fill every `<...>`. The orchestrator owns this file. The Message to the worker section is what the worker receives, so it must stand alone. Delete a line that does not apply, and keep the worker rules verbatim.

---

````markdown
---
project: <project>
task: <nn>
status: queued
repo: <local path or owner/name>
after: [<task numbers that must be done first>]
pr:
---

# <nn> <short title>

## Message to the worker

```
You are a worker on project <project>, task <nn>: <short title>.

Goal: <the outcome, in one or two sentences>
Done when: <an open PR with checks passing | the PR ready to merge | an answer with evidence>
Scope: <what is in, and what to leave for another task>
Context: <what is already known, ruled out or decided>

Project instructions:
<the rules from instructions.md that apply, copied in>

Project memory:
<the facts from memory/ that bear on this task, copied in>

Worker rules:
0. Everything you need is in this message. Do not open the project folder or run the project skill.
1. The project instructions above are the user's own and win over the repository's AGENTS.md. Follow AGENTS.md for everything they do not cover, and say in your report where the two conflicted.
2. When you edit code, work on your own branch in your own worktree, never in the main checkout.
3. Ship with the ship skill and put "Project <project> task <nn>" in the PR body. For an open PR with checks passing, wait for CI to finish. When Done when says ready to merge, babysit the PR until it is ready to merge and stop there. Never merge, enable auto-merge or push to main.
4. When a decision is outside this brief, stop and report back with the question and your recommendation.
5. When done, report back in this shape:
   Outcome: <done | blocked>
   PR: <link or none>
   Result: <what changed or what you found, in two or three sentences>
   Checks: <what ran and how it ended>
   Memory: <durable facts the project should remember, or none>
```

## Result
````
