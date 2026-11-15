---
name: skill-name
description: Does X. Use when Y. Use sibling-skill for Z. (Concise, front-loading the trigger.)
---

# Skill Title

Produce <artifact or outcome> for the user's request.

Done means <observable result, passing check, or concrete decision>.

## Optional Sections

Include only sections that change how this task is performed. Omit empty guardrail, workflow, output, and handoff sections.

- **NEVER:** reserve for hard boundaries that prevent concrete failures. State the safe alternative.
- **Workflow:** include steps when order matters or the task has failure-prone procedures. Do not copy a generic read, act, check itinerary.
- **Multiple workflows:** keep the root a short router with conditional links to references. Keep shared boundaries inline.

## Portability

- Keep canonical `SKILL.md` frontmatter to `name` and `description`. Put host UI or invocation metadata in host-specific sidecars or projections
- Refer to the user's request instead of relying on a host argument placeholder
- Use capability language and the `researcher`, `implementer`, or `reviewer` specialist when relevant, and avoid tool-specific helper names
- If current external facts matter, require primary sources and a graceful unavailable-source path

## Writing Rules

The description is a **context pointer**: its wording, not the body's quality, decides whether the skill fires. Front-load the word that triggers it, give one trigger per genuinely distinct branch (synonyms restating a branch are that branch written twice), and cut identity the body already carries. When a skill gets skipped in practice, sharpen the pointer before touching the body.

- **Concrete cues.** Prefer concise wording that has worked in practice. A leading word can clarify behavior, but stronger pressure language is not a substitute for a clear instruction. Add emphasis only to a specific instruction that is demonstrably skipped.
- **Prompt the positive.** State the target behavior directly. Reserve prohibitions for hard boundaries and pair them with the safe alternative.
- **Completion criteria.** Make the Done line observable and sufficient for the requested outcome. Internal planning and review should continue authorized work without adding approval gates.
- **Disclose by branch.** Inline what every run needs; push what only some paths reach into `references/` behind a pointer. A buried step turns compliance into a coin flip.
- **Prune to what changes behavior.** Delete any sentence the model already obeys by default — the whole sentence, not words from it. Document only what the environment cannot answer: the unwritten convention, the reason behind a choice, the gotcha no config confesses. Restating `--help`, config, or layout is a cache that goes stale.

## Where Skills Live

**Global skills** are canonical in dotfiles `agents/skills/` and distributed by `./install.sh`, which installs every tracked `agents/skills/<name>/SKILL.md` directory. A new skill directory reaches the tools after `git add` and the next installer run. An untracked directory stays local. `npx skills update -g` is a no-op for local-directory sources.

**Per-repo skills** follow agents.md plus the Agent Skills standard:

- `AGENTS.md` at the repo root is the agent entry point. Do not add a `CLAUDE.md`: Claude Code loads `AGENTS.md` itself when a repo has none.
- Skills live in `.agents/skills/`, the cross-client canonical path for Claude, Codex, and Cursor, with a `.claude/skills` symlink for Claude discovery.
- Docs live in `docs/`, read by humans and agents alike, linked from `AGENTS.md`. There is no required human-vs-agent split. `.agents/docs/` is optional and earns its place only in a skill-bearing repo, for progressive-disclosure docs beside the skills. A repo with no skills puts everything in `docs/`.

**Symlink trap:** never run project-scope `npx skills add -a claude-code` in a repo whose `.claude/skills` is a whole-directory symlink to `../.agents/skills`. The CLI writes through the symlink into the canonical directory. Manage per-repo skills by hand there.

## File Output

Include only when the skill writes files. State whether file output is the default or opt-in, the exact path rule, overwrite behavior, and the inline response contract.

## Output

Show a compact, adaptable template with only the sections every run needs. Make optional sections conditional instead of requiring empty filler.

## Handoff

Name the closest preceding and following skills only when the boundary is easy to confuse. Use plain skill names rather than host-specific invocation syntax.
