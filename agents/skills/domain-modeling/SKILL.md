---
name: domain-modeling
description: "Refines a repository's domain model. Use when resolving terminology, testing domain relationships, or deciding whether to record an ADR."
---

# Domain Modeling

Settle domain terms, relationships, and rules while designing. Done means each resolved point has one authoritative home. Report when the existing code and docs are sufficient. For review-only requests, return findings and recommendations.

## Workflow

1. **Find the owner.** Follow the repo's entry instructions to its domain docs, architecture docs, contracts, or glossaries. If a glossary map exists, use it to locate the relevant context. Resolve which context owns the term before editing.
2. **Test the meaning.** Compare terms with code, schemas, and source data. Use concrete cases to test identity, ownership, and state transitions. Surface conflicting definitions and propose precise names for distinct concepts. Ask the user when a material conflict remains unresolved.
3. **Enforce the rules.** When implementation is in scope, use architecture and types to prevent invalid states. Validate external inputs at their boundary. Use prose for domain meaning, relationships, ownership, and rationale.
4. **Update the authoritative home as each point settles.** Extend the existing doc where readers look for the concept. Link to definitions owned elsewhere. Update stale references when a definition moves.

## Glossaries and decisions

Keep a useful glossary in place. Create one only when readers need a separate vocabulary reference. Use the repo's format or the [glossary example](references/GLOSSARY-FORMAT.md). Limit the glossary to project terms. Keep specs and implementation notes in the relevant design docs.

Preserve the rationale for decisions that are hard to reverse, surprising without context, and the result of a real tradeoff. Link to the existing rationale or record an ADR. Use the repo's decision record conventions or the [ADR format](references/ADR-FORMAT.md) as a default.

## Rules for a repo glossary

- **Size.** List only terms an agent could misuse: overloaded words, business definitions, and contract words shared across repos. Never list a term that only restates a code name. Target 8 to 20 terms and 60 lines or fewer. Keep at most about 3 ADRs per repo, 30 lines or fewer each. Each ADR must pass the three-part test.
- **Accuracy.** Take every definition from the code, the repo docs, or a source the user confirms. Mark a term with no source `unconfirmed` and ask about it. Never guess. Every cited path must exist.
- **Cross-repo.** The repo that owns a contract defines its term. Other repos list the term with a one-line pointer to the owner.
- **Name drift.** When a code identifier disagrees with a term, list it under `## Name drift` in the glossary. Rename it later, and only when the drift causes real mistakes.
- **Upkeep.** The repo's `AGENTS.md` carries this line, word for word:

  > Domain terms are in `GLOSSARY.md` and decisions in `docs/adr/`. A change that adds, renames, or redefines a term, or reverses a decision, updates them in the same commit.

  Until the repo has its first ADR, use the shorter form, so the line cites no missing directory:

  > Domain terms are in `GLOSSARY.md`. A change that adds, renames, or redefines a term updates it in the same commit.

## Handoff

Use grill when the user asks for an interview. Use writing for the resulting docs.
