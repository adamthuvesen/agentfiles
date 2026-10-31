# Differential Register

A ranked set of competing root-cause hypotheses, maintained in writing through the investigation. The measured failure mode it prevents is anchoring: the first plausible cause absorbs all attention, evidence-gathering quietly becomes confirmation, and confidence rises without accuracy. Forcing a ranked differential is the strongest evidenced intervention in diagnostic work, and it only works when the candidates are genuinely different.

## Build the register

Before any fix, write two to four candidates:

| Hypothesis | Mechanism | Discriminating observation | Status |
| --- | --- | --- | --- |
| One line | How it produces every symptom | The check whose outcome separates this from the rivals | open, leading, or dead with the killing evidence |

Rules:

- Each candidate names a different mechanism. Three variants of the same idea is one hypothesis wearing costumes, and a register like that is worse than none.
- Include at least one candidate from outside the current frame. If all candidates live in the code, add one from configuration, environment, data shape, or timing.
- A candidate must explain every symptom, including its population and timing. A hypothesis that explains why the number is wrong but not why only a third of rows are affected is incomplete.
- Rank by plausibility given current evidence, and rerank as observations land. Recent changes outrank old code as suspects.

## Choose the next observation

Pick the cheapest check whose possible outcomes best separate the top rivals. Ask which result would surprise the leading hypothesis, not which would confirm it. A check that every open candidate survives teaches nothing regardless of its result.

Record each cycle in four parts: hypothesis tested, predicted observation, actual observation, verdict. The prediction is written before the check runs. A prediction written after the result is a rationalization.

## Closure gate

Before declaring a root cause:

1. The leader explains every observed symptom, with the mechanism traced end to end.
2. Each rival has a recorded observation that kills it. Preference is not an observation.
3. Ask what evidence would change your mind. If that evidence was never sought, seek it now. Naming the bias out loud measurably reduces it, so do it literally.
4. No observed fact contradicts the leader. A contradicting fact means the register is missing the real candidate.

## Stall rule

After two consecutive checks that no hypothesis failed, or two dead ends, the register is wrong, not the effort. Rebuild it with mechanisms outside the current frame and consult the `advisor` with a compact summary of symptoms, register, and observations. Grinding on a stale register is the failure mode, not the extra call.

## Worked example

Symptom: notification emails never arrive from the staging environment. Production works.

| Hypothesis | Mechanism | Discriminating observation | Status |
| --- | --- | --- | --- |
| Send disabled by env config | Staging config gates the send call | Read the flag staging actually resolves at runtime | leading |
| Queue consumer not running | Jobs enqueue but nothing drains | Queue depth over time in staging | open |
| Render error swallowed | Template throws, handler catches and drops | Send-path logs at error level around render | open |

The first observation is the runtime flag value, because it splits the register cleanly: if sending is enabled, one check killed the leader and promoted two rivals. Reading the config file is not enough, since the mechanism claims the resolved runtime value. That is the difference between narrating and observing.
