# GitHub Writing

GitHub text should help someone understand, review, or act on the work without reconstructing the session.

## Issues

Start with the observed problem or requested outcome. Include reproduction or evidence, impact, expected behavior, and real constraints. Separate confirmed facts from likely causes. Do not prescribe an implementation before it is known to be right.

## Pull Requests

Include:

- what changed and why
- risk, migration, rollout, or reviewer focus when material
- exact checks run and observed results
- unresolved limits or follow-up work

Summarize outcomes, not a file inventory. Avoid victory-lap language and generic claims such as “improves robustness.”

Keep it short enough to read in full. Most PRs need well under 200 words, and a description that fills a screen usually repeats the diff or narrates the work rather than telling the reviewer what to check. Drop a section instead of padding it when there is nothing material to say.

## Review Comments

Put the problem and impact in the first sentence. Point to the tightest location and suggest a concrete fix direction. Mark `blocking`, `question`, `optional`, or `nit` only when the label helps the author weigh it. Do not dress style taste as a defect.

## Commit Messages

Follow repository convention. Prefer an imperative subject with a concrete object. Describe the change, not the editing activity. Keep generated attribution and filler out.

## Thread Replies

Answer the question or disagreement directly, then give the evidence or tradeoff. Keep the tone collegial without padding the point in apology or corporate language.
