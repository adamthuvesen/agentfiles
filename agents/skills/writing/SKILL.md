---
name: writing
description: "Draft or revise prose and deliberate naming for docs, copy, GitHub, or Slack. Not for incidental identifiers or comments in ordinary code edits."
---

# Writing

Write or revise the text in the user's task so a busy reader gets the point quickly and the result sounds like a person close to the work.

The purpose is that nothing you write reads as machine-written. Artifacts carry the author's name, not yours. This skill governs docs, product copy, commit messages, PR descriptions and comments, issues, Slack, and deliberate work on comments, errors, identifiers, or other wording. An ordinary code change does not activate the skill merely because it includes incidental identifiers or comments.

A conversational reply to the user is not one of them. Explaining your reasoning in chat can use whatever punctuation and length the explanation needs.

These rules apply to text you write or change, not to text that already exists. Do not sweep an untouched file to satisfy them, and leave structural punctuation alone: field separators in output templates and compact separators inside table cells are formatting, not prose.

Done means the main point appears early, facts and commands match the source, names are consistent, no sentence advertises its own polish, and every sentence helps the reader understand or act.

## NEVER

- Do not invent facts, first-hand experience, commands, paths, results, or certainty.
- Do not rename untouched fields or public interfaces merely for style.
- Do not rewrite unrelated text while editing a scoped artifact.
- Do not replace exact domain terms with friendlier but less precise words.
- Do not use corporate filler, dramatic hooks, generic praise, or forced symmetry. Emoji are decoration on every surface except Slack, which allows exactly one.
- Do not over-format prose into headings and bullets when a short paragraph is clearer.

## Workflow

1. Identify the reader, the real claim or ask, the evidence, and what the reader should do next. Preserve missing information instead of filling it in.
2. Read the target and nearby material. For repository text, check every command, path, flag, identifier, and capability against the codebase.
3. Match the surface:
   - Repo or technical documentation: read [references/repo-docs.md](references/repo-docs.md).
   - Comments, docstrings, identifiers, descriptions, CLI text, or errors: read [references/code-prose.md](references/code-prose.md).
   - GitHub issues, PRs, commits, or review comments: read [references/github.md](references/github.md).
   - Slack: read [references/slack.md](references/slack.md).
4. Put the answer, ask, or purpose first. Use concrete nouns and plain verbs around exact technical terms.
5. Cut throat-clearing, repeated points, vague abstractions, unsupported claims, and words that only make the text sound polished.
6. Read it once as the target reader. Check accuracy, clarity, tone, and whether the next action is obvious. For Slack, cut once more.

## Core Standard

- Follow the sentence rules in the Writing section of `AGENTS.md`: one idea per sentence, active voice, one term per concept, no idioms.
- Say what you mean. Mannered prose swaps a literal statement for metaphor or flourish (a dial worth turning, a point that earns its keep) to display the writer, and it drags in connotations you did not choose. When a literal phrase exists, use it.
- Prefer `use`, `run`, `check`, `make`, and `fix` when they mean the same thing as a longer word.
- Use concrete subjects. Cut adverbs and qualifiers that don't change the decision.
- Avoid em dashes and semicolons in every artifact. Use a comma, colon, or full stop. When a sentence needs one of them to hold together, it is usually two sentences. Both read as machine-written now, which is reason enough.
- Drop the stock phrases that mark text as generated: "delve", "foster", "leverage", "it's worth noting", "importantly", "genuinely", "Bottom line:", "In short:", "The simplest mental model is", and a question followed by its own answer. Do not close with a summary sentence.
- State the action itself. Do not list what you will not do, what stays unchanged, or how you will categorize results. Do not use contrastive framing ("X, not Y") that introduces an alternative nobody asked about. Do not coin hyphenated compound labels ("exact-head checks") for things a plain phrase already names.
- Bold carries emphasis where emphasis is doing work. Bold on every other phrase means none of it lands. Never bold mid-sentence to highlight a term, and use `code style` for identifiers instead.
- When drafting text the user will send or post, write the shortest version that still does the job. Aim well under what feels complete, because a first draft is usually 30 percent longer than it needs to be. Cut before returning it, not after the user asks.
- Cut padding, not substance. Keep the sentence that prevents a follow-up question or stops the text reading coldly to its reader.
- Let real constraints and tradeoffs provide the human texture. Do not manufacture personality with catchphrases.
- Keep caveats that affect a decision. Remove hedges that do not.

## Output

When writing is the requested artifact, return the finished text only unless the user asks for notes. When writing is part of a code change, apply these rules to the changed prose and identifiers, then report it with the parent workflow.
