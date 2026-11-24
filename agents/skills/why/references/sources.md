# Sources

Find which categories this session can reach before you search. Check the connectors, MCP servers, plugins, and CLIs the session exposes. Use the client's connector or CLI for each service. Record a category with no route as a gap in Sources Consulted. Never record it as "nothing found".

Map each available service to one category by its primary evidence. When one service covers two categories, give it one investigator that covers both.

| Category | The "why" it surfaces best |
|---|---|
| Source control (git and `gh`, always available) | Rationale written during implementation and review |
| Tickets | The product or business forcing function |
| Long-form docs | Design rationale written before the code |
| Team chat | Decisions made in real time that never reached a doc |
| Observability | The runtime signal or exception that motivated defensive code |
| Product data | Usage, experiments, and where a number came from |
| Memory and notes | Earlier decisions and corrections from agent sessions and personal notes |

## Source control

- Pickaxe for the exact text: `git log -S '<literal>' -- <file>`, or `git log -G '<regex>'` for a pattern. This finds where a constant or guard first appeared, which is often earlier than the last-touch commit.
- `gh pr view <n> --json body,comments,reviews,closingIssuesReferences`. The review threads hold most of the signal, so read them in full.
- ADRs and decision notes: `rg -l -i 'decision|adr' --glob '*.md'`. Tests named after an edge case often encode the motive.
- Pitfalls: squash merges remove branch commits, so use the PR body instead. "Small refactor" messages can hide intentional behavior changes, so read the diff. A copied pattern means you should find and investigate the original. Skip bot commits.

## Incident angle

Run these queries when the target looks defensive: retries, timeouts, null guards, rate limits, feature flags, egress guards, or OOM handlers.

- Git: "fix for incident", "hotfix", a revert followed by "re-apply", "add guard".
- Tickets: labels for incidents, severity, postmortem action items, or reliability.
- Docs: postmortems that name the file, the feature, or the error string.
- Chat: incident channels around the commit date.
- Observability: formal incidents with timelines, and monitors created as postmortem actions.
- Product data: an error-event count that drops after the fix.

When several sources point to the same incident, treat the evidence as strong.
