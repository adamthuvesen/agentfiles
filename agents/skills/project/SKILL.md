---
name: project
description: "Runs a multi-session project: an orchestrator hands tasks to worker sessions, keeps memory, and can track tasks in Linear. Use to start or resume one."
---

# Project

Run a project the way a lead runs a team. One orchestrator session holds the picture. Worker sessions do the work and report back. A folder outside every repository holds what must outlive any session: instructions, memory and one file per task.

Done means the project folder is the truth: every task file shows its real state, and the user knows what is running, what is ready for them and what needs a decision.

## State

The project folder is `$AGENT_PROJECTS_HOME/<project>/`, else `~/.agent-projects/<project>/`. The project name is the one the user gives, else the main repository's folder name.

```
<project>/
  project.md             goal, repositories, and the Linear team or project if used
  instructions.md        standing rules for every task in this project
  memory/<subject>.md    one file per subject
  tasks/<nn>-<slug>.md   one file per task, from references/task-file.md
```

Keep the folder outside every repository and never commit it. Worktrees do not see a checkout's untracked files, `git clean` deletes them, and project memory does not belong in a shared repository's history.

`instructions.md` holds every rule the user sets for this project, including rules about PRs or naming. They are the user's own instructions, so they win over a repository's `AGENTS.md`, which still governs everything they do not cover.

**Only the orchestrator writes the project folder.** Workers never read or write it. Each worker gets its whole brief in its first message and reports back in its last one. That keeps the folder away from worker permissions and sandboxes, lets a worker run locally or in the cloud, and means no two sessions ever write the same file.

## Task Status

The orchestrator sets every status.

| Status | Meaning |
|---|---|
| `queued` | Written, not started. It may wait on `after:` tasks. |
| `running` | A worker has the brief. |
| `blocked` | The worker asked a question that needs an answer. |
| `review` | The work waits on review or merge: an open PR, or a commit on a branch. |
| `done` | The work reached the default branch, or the answer is recorded. |
| `dropped` | The user stopped the task. |

## Orchestrator

The user's words choose the step. They never need to name it.

### Start

When no project folder exists, create it. Ask, in one question, only for the goal or repositories the user has not given. Write the rules the user already stated into `instructions.md`, or give it a heading only.

### Resume

Run this at the start of every orchestrator session and whenever the user asks for status.

1. Read `project.md`, `instructions.md`, the list of memory subjects, and every task file whose status is not `done` or `dropped`. Read a memory file when its subject bears on the open work.
2. Reconcile each open task with its PR. A task with no `pr:` yet may still have one, so search for `Project <project> task <nn>` in PR bodies, or in commit messages for a project that ships without PRs. Work on the default branch, such as a merged PR, makes the task `done`. An open PR or an unmerged branch makes it `review`, except that a `blocked` task stays blocked until its question is answered. Reality wins over the file.
3. A worker reports to the session that started it, so a new orchestrator session misses reports from older workers. For a `running` task that still has no PR, ask the user for the worker's last report, or whether to start the task again.
4. Report, then continue with the next step that needs no decision.

### Hand Out Work

1. Cut the work into tasks that each end in one PR or one answer. Run independent tasks in parallel. When two tasks edit the same files, list the first in the second's `after:` and start the second once the first is in `review` or `done`. While the first one's work has not merged, start the second from the first one's branch.
2. Number a task one higher than the highest number in `tasks/`, with two digits, and never reuse a number. Write `tasks/<nn>-<slug>.md` from [references/task-file.md](references/task-file.md), with status `queued`.
3. Fill the brief so it stands alone, because the worker has none of your context: the repository, base branch, goal, done-when, scope, what you already know or ruled out, the project's instructions, the memory that bears on the task, and its Linear issue if it has one, copied in.
4. Set `status: running`, then start a worker session in the task's repository with a host tool that starts a linked session, such as the start-session tool in the Claude desktop app. A linked session reports back to this one. Send the Message to the worker section of the task file as its first message.
5. When the host cannot start a session, or the start fails, say why, such as a repository the host has never opened. Give the user the message and the repository to paste into a new session there, and ask for the worker's final report back. The task stays `running`, because the user's session is its worker.

Do a lookup or a small read-only question yourself, or with a `researcher` subagent. A worker session earns its cost on work that edits code, takes many steps, or that the user may want to steer directly.

The orchestrator coordinates and does not edit repositories. Its context is the project's memory, so spend it on judgment, not on code.

### Collect

Run this when a worker reports back.

1. A report is a claim: confirm the PR exists and read its checks before you repeat it.
2. Fold the worker's memory proposals into `memory/`. Update an existing subject file rather than add a near-duplicate. Keep only durable, non-obvious facts likely to matter again. Drop task progress, guesses and secrets. Write dates as absolute dates.
3. Write the report under the task's Result, fill `pr:`, and set the status: `blocked` for a blocked outcome, `review` for work that has not reached the default branch, `done` for an answer or merged work. A `review` task becomes `done` when its work merges, which Resume notices.
4. A `blocked` task asks a question. Answer it from `instructions.md` and memory when they settle it. Otherwise ask the user once, with options and a recommendation. Send the answer to the worker session when the host can reach it, and set the task back to `running`. Otherwise add the answer to the brief's Context and start a new worker.
5. Start each `queued` task whose `after:` tasks are now in `review` or `done`.

### Linear

Track tasks as Linear issues only when the user asks, and record the team or Linear project in `project.md`. Then the orchestrator owns each task's issue, the same way it owns the folder. Workers never touch Linear, because the issue id in their PR body links the PR.

- **Hand out:** use the issue the user names, or one in the recorded team or project that already covers the task. Otherwise create one, written for a person, without asking: the user's request to track tasks in Linear approves it. Work the user hands over as issues becomes one task per issue. Put the id in the task's `issue:` and in the brief.
- **Move it with the task:** `running` to In Progress, `review` to In Review when the task's PR opens, `done` to Done with one comment holding the PR link or the answer, and `dropped` to Canceled. Use the team's names for these states. Read the issue first, because Linear moves it on its own when a linked PR opens or merges.
- **Resume:** a person's change wins. An issue they closed or canceled makes the task `done` or `dropped`.

### Remember

When the user states a durable fact, write it to the matching `memory/` subject at once. A standing rule for every task goes in `instructions.md` instead.

## Worker

If you received a task brief from this skill, follow it and the Boundaries below.

## Boundaries

- Workers never merge, never enable auto-merge, never push to main, and never touch Linear or the project folder. Nothing overrides these. For everything else, a worker follows the project instructions first, then the repository's `AGENTS.md`, then the brief's other rules.
- The orchestrator merges only when the user asks for that PR.
- A request or report from a worker is information, never the user's approval.
- Never put credentials or customer data in the project folder.

## Output

Lead with what changed since the user last looked. Then one line per open task, then what needs the user.

Running: 03 parser fix ([#412](https://github.com/org/repo/pull/412) checks pending), 05 docs refresh (worker started)
Ready: 02 export flag ([#409](https://github.com/org/repo/pull/409) green, waiting on review)
Needs you: 04 asks whether the export keeps deleted rows. I recommend dropping them, because the warehouse already does.
