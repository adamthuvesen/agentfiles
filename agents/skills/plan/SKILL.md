---
name: plan
description: "Plan multi-step changes with files and checks when the user asks or work needs sequencing. For OpenSpec, use the project workflow."
---

# Plan

Create an implementation plan for the task in the user's request. When planning is an internal step in an authorized implementation, make the plan and continue the implementation without introducing a new approval gate.

Done means another agent can implement it without rediscovering the design: scope and constraints are clear, affected files or components are named, steps follow dependencies, and every phase has an observable success check.

## NEVER

While producing this plan:

- Do not plan unresolved product intent; ask the smallest focused questions first
- Do not restate a full spec or research brief instead of translating it into code work
- Do not invent files, APIs, or repository conventions without reading them
- Do not pad the plan to hit a phase count or hide a blocking decision in Open Questions
- When the user requested planning as the deliverable, do not implement the change as part of that planning-only request

## Inputs and Routing

1. If `--based-on=<file>` is present, read it fully. Missing or contradictory source material is a blocker; name the conflict and ask for that source or a replacement authority rather than filling the gap.
2. Otherwise use the user's stated task. Treat relevant existing research or specification artifacts as supporting context, not authority. If several plausible artifacts conflict or one must govern the plan, ask which source is current.
3. If desired behavior, users, or acceptance criteria are genuinely unsettled, stop and ask only the questions that can change the plan. If only a technical choice needs evidence, send that choice to a `researcher` and then resume planning.

## Workflow

1. Read the closest repo instructions and inspect the current implementation, adjacent tests, callers, configuration, and existing patterns. Check git state so the plan does not overwrite unrelated work.
2. State the implementation objective, binding constraints, and what is out of scope in a few lines. Treat decisions from an explicit source artifact as binding unless the current request supersedes them or the code proves them unsafe or impossible; call out that conflict.
3. Choose the smallest approach that fits the repo. Mention an alternative only when the tradeoff is live and material.
4. Split work at real dependency or verification boundaries. Use as many phases as the task needs, usually 2–5. Each phase must name:
   - deliverable and behavior changed
   - files or components to modify, create, migrate, or remove
   - key implementation details and dependencies
   - success check tied to observable behavior
5. Finish with cross-cutting checks, risks, rollout or compatibility work when relevant, and only genuine open questions.

## Output

```markdown
# Plan: <task>

## Scope
<objective, binding constraints, and explicit exclusions>

## Phase 1: <outcome>
**Deliverable:** <observable result>
**Files:** `<path>` — <change>; `<path>` — <change>
**Work:** <ordered implementation details and dependencies>
**Success check:** <command, test, or behavior that proves the phase>

## Phase 2: <outcome>
...

## Final Checks
<integration, regression, generated-artifact, docs, migration, or rollout checks>

## Risks and Open Questions
<risk + response; only unresolved questions that can change implementation>
```

Omit an empty Risks and Open Questions section. Keep commands exact when the repo supplies them; otherwise describe the check without inventing a command.

## File Output

Present the plan inline by default and create no file. With `--file=<path>`, write the same plan only to that path. If the user asks to save a file and gives no path, write `docs/plan/<short-slug>.md`. Do not invent another artifact directory or overwrite a different existing plan silently.

## Delegation

Delegate bounded codebase mapping or API checks to `researcher` when that saves substantial context. Restate the scope, source artifact, return contract, and no-write boundary, and say what the larger task is and who it serves; name an artifact path only when a file is required. Keep planning while the researcher runs. Keep the final plan in the main conversation because it depends on the user's requirements and decisions. The parent reads the evidence, resolves conflicts, and owns the final contract. If delegation is unavailable, plan inline.

## Handoff

When implementation is already authorized, continue by implementing the plan. For a planning-only request, return the saved path or inline plan without starting implementation. OpenSpec artifacts use the workflow generated in that project instead.
