# agentfiles

My instructions, subagents, and skills for AI coding agents. They work in Claude Code, Codex, Cursor, OpenCode, and Grok.

This repo is exported from my private dotfiles. Work-specific rules, MCP wiring, secrets, and machine setup stay private. Open issues here, but expect changes to land through the next export, not through merged PRs.

## What is here

| Path | What it is |
|---|---|
| `agents/AGENTS.md` | Global instructions every agent reads first: tone, writing rules, principles, working method, delegation, boundaries, memory. |
| `agents/agents/` | Four subagents: `researcher` (evidence), `implementer` (bounded writes), `reviewer` (diff review), `advisor` (judgment calls). |
| `agents/skills/` | Skills for the daily loop. See the list below. |
| `agents/SKILL-TEMPLATE.md` | How I write a skill: layout, frontmatter, and evals. |
| `claude/statusline-command.sh` | Claude Code status line. |
| `claude/mods/` | Claude Code mods. See the list below. |

## Skills

| Skill | Use it to |
|---|---|
| `commit` | Make atomic conventional commits from an explicit set of changes. |
| `ship` | Commit, push, and open a PR. Babysit mode owns the PR through merge. |
| `ticket` | Take a Linear issue from read or create through plan, PR, merge, and Done. |
| `review` | Review a diff, branch, or PR for demonstrated defects. |
| `simplify` | Simplify working code without changing behavior. |
| `debug` | Find the root cause of a bug and fix it. |
| `plan` | Plan a multi-step change with its files and checks. |
| `verification` | Create a repo's `verify-<app>` skill that drives the real app. |
| `measure` | Vet a measured number before you report it. |
| `why` | Find why code or a decision is the way it is. |
| `correct` | Make a repeated agent mistake impossible through types, lint, hooks, or tests. |
| `domain-modeling` | Settle a repo's domain terms in a glossary and record decisions as ADRs. |
| `grill` | Get interviewed in rounds until a product or design decision is settled. |
| `show-me` | Understand the current topic through diagrams, code sketches, and small HTML pages. |
| `eli5` | Get a concept explained simply. |
| `diagram-design` | Draw editorial HTML/SVG diagrams in 44 types, or import draw.io, Mermaid, and Excalidraw. |
| `writing` | Draft or revise prose for docs, PRs, and chat. |
| `glowup` | Rewrite a prompt the way an expert would. |

## Mods

| Mod | What it does |
|---|---|
| `context-bar` | Keeps a context-window bar above the prompt. |
| `subagent-ledger` | Shows each subagent's status, duration, and tokens live. |
| `session-band` | Shows the current repo, branch, and PR checks in a band above the prompt. |
| `pr-cockpit` | Keeps a pane with the current branch's PR: checks, review state, and open threads. |
| `desk-notify` | Sends a macOS notification when a turn needs you or a long turn finishes. Needs `terminal-notifier`. |

## Install

Install the skills for every supported agent with the [skills CLI](https://github.com/vercel-labs/skills):

```bash
npx skills add adamthuvesen/agentfiles -g
```

Use the instructions and subagents as a starting point, not as a drop-in. `agents/AGENTS.md` is written for me: it names me, my stack, and my merge habits. Copy it to `~/.claude/CLAUDE.md` (Claude Code), `~/.codex/AGENTS.md` (Codex), or your tool's global instructions file, and then edit it.

Copy `agents/agents/*.md` to `~/.claude/agents/` to use the subagents in Claude Code. Each one carries only `name` and `description` frontmatter, so it uses your default model.

My private repo also projects the subagents into Codex, Cursor, OpenCode, and Grok with per-tool model pins. That installer is not in this repo, so some docs still mention `install.sh`.

## License

MIT, except where a directory carries its own `LICENSE`.
