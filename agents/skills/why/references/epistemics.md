# Epistemics

Code does not carry its own motive. The motive lives in records that are incomplete, biased, and sometimes missing. A confident guess is worse than an open gap, because the reader acts on it.

## Tiers

Put every claim in one tier. The tier decides its output section and its wording.

| Tier | Meaning | Wording | Section |
|---|---|---|---|
| **Direct** | A human wrote the reason down: a PR body, a ticket, a comment, a doc, a chat message | Plain and present tense. "This exists because X." The citation sits in the same line | What the Record Says |
| **Supported** | Several indirect items point the same way, but none states it | "The evidence points to X:" then list each item and what it adds | What the Record Says |
| **Inferred** | A reasonable reading that nothing states | "appears", "likely", "suggests", "is consistent with". Show the chain: "Given A and B, C is likely because D" | What We Infer |
| **Speculative** | Plausible, but other stories fit as well | "One possibility is X. We found no direct evidence." | Competing Hypotheses |
| **Unknown** | You searched and found nothing | "We searched A for B and C and found no rationale." Name each search | What We Don't Know |

Reserve "because", "the reason is", "was designed to", "fixes", and "the team decided" for Direct and Supported claims, each with a citation. Avoid "obviously", "clearly", "of course", and "just". Write "the evidence suggests", not "I think".

## Traps

- **Rationalization.** Code that makes sense today may exist for a reason that no longer applies, or for a reason that was wrong. Do not work backward from the current shape to a clean motive. A consistent pattern may be copy-paste, not a choice. An absence of evidence is not evidence of absence.
- **Sycophancy.** "Why do we do X, I assume for performance?" carries a hypothesis. Check it independently. Confirm it only with citations.
- **Recency.** The latest commit is rarely the origin. Trace back.
- **Mechanics as motive.** A diff from `limit = 50` to `limit = 100` shows the change, not the reason.
- **Instrumented is not caused.** An event, monitor, or metric shows that someone cared. Pair it with a written record before you claim it caused the code.

## Contradictions

When two sources disagree, show both with citations. Both can be true at once. For example, the ticket gives the business motive and the PR gives the author's framing. Do not choose the one that makes the tidier story.

## Calibration Check

Before you answer:

1. Each claim in What the Record Says has a citation. If one does not, move it down a tier.
2. The wording matches the tier.
3. No claim cites the code as evidence of its own intent.
4. What We Don't Know names specific searches. An empty gaps section is suspicious, because historical records almost always have gaps.
5. An embedded user hypothesis was tested, not confirmed by default.
