# agentfiles

Shared instructions, subagents, and skills for AI coding agents. They work in Claude Code, Codex, and Cursor.

They are written for shared team repositories: every change goes through a pull request, and a person approves anything that merges, deploys, or leaves your machine. A repository's own `AGENTS.md` wins over these defaults, except the Never list in `agents/AGENTS.md`, which always holds.

This repo is generated from a private source. Open issues here. Outside PRs are not merged. Changes land through the author's export.

## What the agent does on its own

| Without asking | Only when you ask | Never |
|---|---|---|
| Read code, logs, and data | Merge a PR or turn on auto-merge | Merge with `--admin` or skip required approvals |
| Edit files, run checks, commit on a feature branch | Mark a draft ready, delete a remote branch | Push to `main`, or force-push a shared branch |
| | Write to production, send messages as you, spend money | Commit secrets or skip Git hooks |

When you ask it to ship, it pushes its branch and opens a PR. When you ask it to babysit that PR, it fixes CI and answers review comments.

## What is here

| Path | What it is |
|---|---|
| `agents/AGENTS.md` | Global instructions every agent reads first: tone, writing rules, principles, working method, delegation, boundaries, memory. |
| `agents/agents/` | Four subagents: `researcher` (evidence), `implementer` (bounded writes), `reviewer` (diff review), `advisor` (judgment calls). |
| `agents/skills/` | Skills for the daily loop. See the list below. |
| `agents/SKILL-TEMPLATE.md` | How to write a skill: layout and frontmatter. |
| `claude/statusline-command.sh` | Claude Code status line. |

## Skills

| Skill | Use it to |
|---|---|
| `commit` | Make atomic conventional commits from an explicit set of changes. |
| `ship` | Commit, push, and open a PR. Babysit mode takes the PR to ready to merge: green CI and every comment handled. It merges only when you ask. |
| `ticket` | Take a Linear issue from read or create through plan and a ready-to-merge PR. It merges and closes the issue when you ask. |
| `project` | Run a project across sessions: an orchestrator hands tasks to worker sessions and keeps shared instructions and memory. |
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
| `writing` | Draft or revise prose for docs, PRs, and chat. |
| `glowup` | Rewrite a prompt the way an expert would. |

## Install

Install the skills for every supported agent with the [skills CLI](https://github.com/vercel-labs/skills):

```bash
npx skills add adamthuvesen/agentfiles -g
```

Copy `agents/AGENTS.md` to your tool's global instructions file: `~/.claude/CLAUDE.md` (Claude Code), `~/.codex/AGENTS.md` (Codex), or Cursor's user rules. The subagents are for Claude Code: copy `agents/agents/*.md` to `~/.claude/agents/`. Each one carries only `name` and `description` frontmatter, so it uses your default model. The files use Claude Code's format. In other clients, `AGENTS.md` tells the agent to start a fresh subagent or session with the subagent file's body as its brief, from `https://github.com/adamthuvesen/agentfiles/blob/main/agents/agents/<name>.md`.

The status line `claude/statusline-command.sh` needs `jq`. Copy it to `~/.claude/statusline-command.sh` and add this to `~/.claude/settings.json`:

```json
"statusLine": {"type": "command", "command": "~/.claude/statusline-command.sh"}
```

To remove it, delete the `statusLine` key.

## Make it yours

- **Voice.** The Tone section is a plain default. Replace it with how you like an agent to talk to you.
- **Approvals.** Keep the Boundaries section as it is. To let the agent do more in one session, say so in chat, for example "merge it once it is ready to merge". An approval in chat covers that session only.
- **Repository rules.** Put a repository's own branch, PR and merge rules in its `AGENTS.md`. They win over this file, except its Never list.

## License

MIT, except where a directory carries its own `LICENSE`.
