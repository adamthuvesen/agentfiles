---
name: glowup
description: Glows up a prompt. Core mode by default; pro mode asks what an expert would do, then rewrites to it or redoes work. Use for "glowup", "improve this prompt".
---

# Glowup

Make a prompt, or a task already in progress, better than the user wrote it, without making it bigger or smuggling in assumptions.

Done means the user has one improved prompt, a single blocking question, or (in pro mode on work in progress) the redone work with its check result.

## Pick the mode

- **Core (default):** the user says "core", or gives a prompt to improve with no mode. Make it say what they meant, clearly. Add nothing they did not imply.
- **Pro:** the user says "pro", "deeper", "go further", or similar. Or the skill was invoked with no prompt, or with only feedback on work already done in this conversation ("too shallow", "not good enough"). Pro mode adds what an expert would ask for, and shows every addition before the rewrite.

Never start pro mode on your own. A prompt that quietly grows more ambitious is the failure core mode exists to prevent.

## Both modes

- Keep every user specific: tone, audience, domain terms, source material, paths, URLs, commands, dates and times, format, explicit do/don't rules. Never swap a stated specific for a placeholder.
- Keep the prompt portable across tools and models. Keep it coding-specific only when the source is about code.
- For repo work, have the prompt tell the assistant to read root instruction files (`AGENTS.md`, `CLAUDE.md`) and relevant docs first, if they exist.
- Leave non-critical gaps as placeholders (`<audience>`). When the gaps are the task itself (who it is for, what it says, and the facts it rests on are all unknown), a prompt made of placeholders is a template, not a rewrite. Ask one compact question instead and return no prompt.
- If the user names a target tool, adapt lightly: Claude likes clean sections and delimiters; Codex and Cursor want concrete files, commands, and verification steps.

## Core

Return the improved prompt only, with no explanation, variants, or rationale unless asked.

Core makes the prompt clearer. It never makes the prompt smarter than the user wrote it. Expert criteria, methods, checks, caveats, and extra deliverables belong to pro mode, even when they look obviously right.

1. Pull out what the source already says: objective, context, constraints, audience, source material, desired output.
2. Match rewrite depth to the source. Touch a decent prompt lightly. Untangle a messy one aggressively, but only rearrange and sharpen what is there.
3. Put the objective first. Add a section only for content the source holds. A tight paragraph often beats scaffolding.
4. Keep vague quality words in the user's own words ("not cringe", "make it pop"). Do not expand them into your own list of rules.
5. Where the executing assistant would need an input the source points at but does not give ("these notes", "my repo"), add a labeled placeholder for it. A placeholder names the input, never a guess at its content: `<failure output>`, not `<stale entries, cache never invalidated>`. Do not add placeholders for things the source never mentioned.

Every line of the result must trace back to the source, to a placeholder, or to the repo-instructions rule above. Avoid corporate tone and ritual phrases. Worked examples: `references/core-examples.md`.

## Pro

Aim for a deeper version of the task, not a bigger one. Prefer better inputs, methods, and checks over more deliverables. Add a deliverable only when the outside check needs it or it replaces a weaker one the user asked for. Extra drafts, variants, and alternative openings count as deliverables. A method may draft alternatives, but the output stays what the user asked for.

Answer these four questions, one to three lines each:

1. **Expert move:** what would a top professional in this field do here that the user is not asking for? Stay inside the task: a move that starts a separate task, such as sending a calendar invite alongside a message, is scope creep.
2. **Raw material:** what source would they start from instead of something already digested? Skip this when the task has no upstream source, such as a short email.
3. **Methods and tools:** which specific methods and tools would they use?
4. **Outside check:** what, other than the assistant or the user, would show the result is right? Name a test, real data, a primary source, a benchmark, or a real reader. Your own judgment is never the check: when you cannot run it, say so and name who or what can.

Match the depth to the task. A trivial task gets short answers and a brief that is still small. When an honest expert would change little, say so and return a prompt close to the source. Invented depth is worse than none.

**Case A, a prompt the user has not started.** Give the four answers, then the rewritten prompt that asks for exactly that. Do not carry the prompt out, not even partly inside the answers. The prompt must keep every user specific and make the outside check an explicit step. On a trivial task, leave the check in your answer and keep it out of the prompt.

**Case B, work already in progress.** "The task" is that work, and the user's feedback is part of it.

1. Give the four answers for the task.
2. Rewrite the brief: the original request plus the feedback, deepened by the answers.
3. Pause when the new brief changes the goal, widens the scope, or needs a decision, money, or access that only the user can give. Show the brief and wait. Otherwise continue.
4. Redo the work to the new brief. Start from the raw material in answer 2 and use the methods in answer 3. Before reporting, run the check in answer 4 and say what it showed.

## Output

Core:

````markdown
```markdown
<improved prompt>
```
````

Pro, Case A:

````markdown
**Expert move:** ...
**Raw material:** ...
**Methods and tools:** ...
**Outside check:** ...

```markdown
<rewritten prompt>
```
````

Pro, Case B: the four answers, the new brief, then either the pause or the redone work with its check result.
