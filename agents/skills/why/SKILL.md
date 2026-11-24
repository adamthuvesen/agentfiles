---
name: why
description: "Finds why code, a threshold, or a decision is the way it is, from git, tickets, docs, chat, telemetry, and data. How it works: show-me."
---

# Why

Answer the user's "why is it like this" question from the historical record, with each claim labeled by how well the record supports it.

Done means every source category available in this session was searched or skipped with a stated reason, every claim carries a citation or an explicit tier label, and the gaps name what was searched and found nothing.

## NEVER

- Do not cite code as evidence of its own intent. Code shows the mechanism. The motive lives in commits, reviews, tickets, docs, and conversations.
- Do not confirm a hypothesis the user embedded in the question. Treat it as one candidate and check it like the others.
- Do not fill a gap with a plausible story. "We searched A, B, and C and found nothing" is a valid and useful answer.
- Do not pick one side of conflicting evidence to make a tidy narrative. Show both with their citations.
- Do not write to any source while investigating. No comments, no ticket edits, no messages.

## 1. Anchor in the Code

Before you search anything else, pin the target:

- Files, line ranges, and key symbols. If the target is vague, state your best reading from the conversation and continue.
- Last-touch commits: `git blame -L <start>,<end> <file>`, then `git log --follow -p -- <file>` for the history through renames. Trace back past the latest commit, because the current shape is often many older decisions stacked together.
- PR numbers from commit subjects, then `gh pr view <n> --json title,body,author,mergedAt,comments,reviews,closingIssuesReferences`.
- Ticket IDs, doc links, incident names, and flag names that appear in those commits and PRs.

This anchor is the seed for every source search.

## 2. Search Every Available Source

Find which source categories this session can reach, using [references/sources.md](references/sources.md). It maps each category to the connectors and CLIs in this environment and gives the queries that find rationale there. Git and `gh` are always available.

Run one investigation per available category in parallel, using the `researcher` role when the host supports delegation. Give each one:

- the question, verbatim
- the code anchor
- its one category and that category's section from the sources reference
- the investigator contract below

Investigator contract: gather evidence and do not conclude. Quote the exact words with a precise location (PR, ticket ID, permalink, commit, `file:line`). Record every query run, including the ones that returned nothing. Record contradictions inside the source. Stay inside the assigned source, and list references to other sources as leads instead of chasing them. Write nothing anywhere. The final message is the findings, not a status line.

Skip a category only when no connector for it exists in this session (a gap, not a choice) or when it is provably irrelevant, such as error tracking for a build-time script. Write the reason down. When the target looks defensive (retries, timeouts, null guards, rate limits, flags, OOM handlers), each investigator also runs the incident queries from the sources reference.

A trivial target whose PR body already answers the question completely may be answered inline. Say that you took this shortcut and why.

Without delegation, search the categories yourself, one at a time, with the same contract.

## 3. Synthesize

Merge duplicate citations. Weigh the findings using the tiers in [references/epistemics.md](references/epistemics.md): Direct, Supported, Inferred, Speculative, Unknown. Spot-check any citation that is load-bearing or that you doubt, by opening it again. Do not pass an investigator's error into the answer.

## Output

```markdown
### Question
<the question in one or two sentences>

### Code
<paths, line ranges, symbols>

### What the Record Says
- **[Direct]** <claim>. Source: <citation>. "<short quote>"
- **[Supported]** <claim>. Evidence: <items and what each adds>

### What We Infer
- **[Inferred]** <hedged claim>. Reasoning: <A and B, so likely C>

### Competing Hypotheses
<each with evidence for and evidence against or missing; omit when one answer is clear>

### What We Don't Know
<each open question with the searches that came up empty, unavailable sources, and who would likely know>

### Sources Consulted
<one line per category: what was searched, or the skip reason>

### Confidence
<one or two sentences>
```

Omit What We Infer and Competing Hypotheses when they are empty. Never omit What We Don't Know or Sources Consulted.

When the question leads to a change of this code, end with a **Preserve / Change / Avoid / Risk** list derived from the findings.

## Handoff

- How the code works today, not why: explain it directly, or use `show-me` for a visual walkthrough.
- Choosing between options going forward: gather the evidence with a `researcher`.
- An active failure to fix: `debug`, which can use this skill's history step for regressions.

After answering, store a durable rationale finding when a persistent memory system is available and the answer took real digging.
