---
name: grill
description: "Interviews the user in rounds to settle material product or design decisions. Use when the user explicitly asks to be grilled or interviewed."
---

# Grill

Interview the user until you reach a shared understanding of what they want. Map the material decisions and ask them in dependency order.

Done means the decisions that can materially change the outcome are settled, delegated, or named as assumptions. Minor reversible choices may remain with the implementing agent.

## NEVER

While performing this skill's phase:

- Do not implement, plan, or draft the thing under discussion; this skill only aligns
- Do not answer a decision question on the user's behalf, even when your recommendation feels obvious
- Do not ask the user for a fact you could look up yourself in the filesystem, repo, or with a researcher
- Do not ask a question whose answer depends on another question still open in the same round

## Workflow

1. State the topic back in one or two lines so the user can correct the framing before questioning starts.
2. Work in **rounds**. Each round contains the material decisions whose prerequisites are already settled. Ask the independent questions together, then wait for the user's answers.
3. Format every question like this, numbered within the round:

   ```
   ❓ **Q1 — <question title>**: <question body, with concrete options where they exist>

   ➡️ <your recommended answer, with the one-line reason>
   ```

   Separate consecutive questions with a horizontal rule (`---`).

4. Finding facts is your job, never the user's. When a question needs a fact from the environment, look it up or dispatch a researcher. Ask the other independent questions while that work runs.
5. Each answered round may reveal or unblock another material decision. Continue until further questions would only settle minor reversible details.
6. Summarize the settled decisions, delegated choices, and material assumptions compactly. If the user already authorized the work that follows, continue without asking them to confirm the same decisions again.

## Handoff

When the settled outcome is an authorized code change, continue with plan when explicit sequencing helps, or implement directly when the work is bounded. Otherwise return the decision summary.
