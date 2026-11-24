# Sources

Find which categories this session can reach before you search. Check the connectors, MCP servers, plugins, and CLIs the session exposes. Reach a hosted service through the client's own connector first. Record a category with no route as a gap in Sources Consulted. Never record it as "nothing found".

Map each available service to one category by its primary evidence. When one service covers two categories (Datadog has both telemetry and error tracking), give it one investigator that covers both.

| Category | Services in this environment | The "why" it surfaces best |
|---|---|---|
| Source control | git, `gh` (always available) | Rationale written during implementation and review |
| Tickets | Linear | The product or business forcing function |
| Long-form docs | Notion, Google Drive (through the `google` skill) | Design rationale written before the code |
| Team chat | Slack | Decisions made in real time that never reached a doc |
| Telemetry and errors | Datadog (metrics, monitors, incidents, error tracking, logs) | The runtime signal or exception that motivated defensive code |
| Product data | Your data warehouse, Hex, Confidence | Usage, experiments, and where a number came from |
| Memory and notes | The client's memory, notes tools | Earlier decisions and corrections from agent sessions and personal notes |

## Source control

- Pickaxe for the exact text: `git log -S '<literal>' -- <file>`, or `git log -G '<regex>'` for a pattern. This finds where a constant or guard first appeared, which is often earlier than the last-touch commit.
- `gh pr view <n> --json body,comments,reviews,closingIssuesReferences`. The review threads hold most of the signal, so read them in full.
- ADRs and decision notes: `rg -l -i 'decision|adr' --glob '*.md'`. Tests named after an edge case often encode the motive.
- Pitfalls: squash merges remove branch commits, so use the PR body instead. "Small refactor" messages can hide intentional behavior changes, so read the diff. A copied pattern means you should find and investigate the original. Skip bot commits.

## Tickets (Linear)

- Fetch ticket IDs from the anchor first, with comments. Then search by feature name, symbol, and business term in several phrasings.
- Walk to the parent issue and the project. Sub-issues are tactical, and parents and project docs carry the motive.
- Labels such as customer, incident, compliance, or perf name the kind of motive. Check dates against the ship date, because tickets drift in scope and get reopened.

## Long-form docs (Notion, Google Drive)

- Search for the feature name, the key symbol, the ticket ID, and the PR URL. Fetch the full page, including comments.
- Specs, RFCs, and postmortems with an action-items section tie most directly to code. A doc written after the ship date is a retelling, not the original reasoning. Say so.

## Team chat (Slack)

- Start with the PR author's messages around the merge date. Then search the PR URL or `/pull/<n>`, the error string, and the feature name.
- Always fetch the whole thread. A single message read out of its thread can mislead.
- A joke or a passing "just do it" is not a decision. Note any retention cliff and unsearchable DMs as gaps.

## Telemetry and errors (Datadog)

- Incidents, monitors, and dashboards created near the ship date, and error-tracking issues whose first-seen time is close to the PR date.
- A monitor or an error that stops firing after the merge is circumstantial support. Pair it with a git or ticket citation before you claim causation.

## Product data (warehouse, Hex, Confidence)

- Confirm that a table exists before you report from it, and bound every query by time, usually 30 days on each side of the ship date.
- A threshold origin: compare the distribution (median, p99, max) of the relevant value before the PR with the constant in the code. A match suggests the number came from the data.
- Usage trajectory: daily counts around the merge. A step from zero means a launch. A step can also mean new instrumentation, so check for an instrumentation PR in the same window.
- Flag-gated code: look up the flag or experiment in Confidence for its exposure, its decision, and its dates. Look for Hex notebooks that analyzed it before the change.
- A window older than the table's retention is a gap, not a null result.

## Memory and notes

- Recall with the feature, the file, and the decision as queries, scoped to the repository's project.
- Memory cards are claims written by earlier agents. Cite them as Supported at most, and confirm them against a primary source when the answer depends on them.

## Incident angle

Run these queries when the target looks defensive: retries, timeouts, null guards, rate limits, feature flags, egress guards, or OOM handlers.

- Git: "fix for incident", "hotfix", a revert followed by "re-apply", "add guard".
- Linear: labels for incidents, severity, postmortem action items, or reliability.
- Notion: postmortems that name the file, the feature, or the error string.
- Slack: incident channels around the commit date.
- Datadog: formal incidents with timelines, and monitors created as postmortem actions.
- Product data: an error-event count that drops after the fix.

When several sources point to the same incident, treat the evidence as strong.
