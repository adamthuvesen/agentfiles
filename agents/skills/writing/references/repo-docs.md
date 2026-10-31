# Repository and Technical Documentation

Use the document's job to decide its shape. Match nearby heading style, command style, and detail before changing the voice.

## Shared Rules

- Lead with what the reader came to learn or do.
- Verify commands, paths, flags, APIs, examples, and stated behavior against the repository.
- Show a real command or example before a long abstraction when that gets the reader working faster.
- Name constraints, unsafe operations, missing pieces, and tradeoffs directly.
- Keep real technical terms. Define an unfamiliar term once instead of replacing it with a vague everyday word.
- Remove anything the reader can get more accurately from the code unless the document is an explicit reference.

## README

The first screen should answer what the project is, when to use it, how to run the smallest useful path, and what it produces. Put setup and the first working example before design history. Keep architecture only when it helps someone operate or change the project.

## AGENTS.md

Write direct, checkable instructions. Lead with commands, precedence, boundaries, and traps. Keep durable rules here. Move detailed procedures into skills or runbooks. Every line should prevent a likely mistake.

## Architecture

Name the main pieces, their responsibilities, and the seams between them. Explain decisions that look odd without their constraint. Call out legacy areas and unstable boundaries. Use a small diagram only when it is clearer than prose.

## Runbooks

Write for a reader under pressure. State scope and danger first, use exact commands, include observable success and failure signals, and give a safe stopping point. Do not hide destructive or billable effects in background prose.

## References and Guides

References optimize for lookup: stable headings, exact terms, compact examples. Guides optimize for completion: prerequisites, ordered steps, proof, and troubleshooting. Do not force one document to do both jobs.
