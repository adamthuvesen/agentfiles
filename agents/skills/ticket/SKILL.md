---
name: ticket
description: "Takes a Linear issue to Done: read or create it, plan, ship and babysit, merge, close. Use for a Linear id or URL, or work to track as a ticket."
---

# Ticket

Carry one Linear issue through to a merged PR and a closed issue.

Done means the PR merged where the merge policy allows it and the issue is Done with a comment linking the PR. On a review-list repo or a repo on neither list, done means the PR is green and waiting for review, and the issue is In Review.

One issue, one branch, one PR.

## Workflow

1. **Resolve the issue.**
   - An id or URL: read the issue, its comments and its attachments. The description is the scope. Comments can narrow it, and the newest comment from a person wins.
   - A sentence: search Linear for an open issue that already covers it, and use that one if it does. Otherwise create one in the team the repo or the user names, and ask only when no team fits. Write the title and description for a person. Put agent detail, such as files and reproduction steps, in a collapsed "Agent notes" section at the end.
   - The issue is Done, Canceled or a duplicate: stop and say so.
2. **Start.** Assign it to the user and move it to the team's started state. Create a fresh worktree from the latest default branch, at the worktree location in global `AGENTS.md`, on the issue's own branch name, unless the repo's `AGENTS.md` sets another branch rule. Never work in the main checkout: tickets run in parallel, and `ship` removes the worktree after the merge. A session that is already an isolated checkout, such as a cloud container, only needs the branch.
3. **Plan.** Run `plan` against the repo and post the plan to the issue as one comment. Continue without a new approval gate, unless the issue leaves a product decision open. Then ask once, with options and a recommendation.
4. **Implement.** Build what the issue asks, with the repo's checks.
5. **Ship and babysit.** Run `ship` in babysit mode, and put the issue id in the PR body so Linear links the PR. Linear can move the issue on its own when the PR opens and merges. Read its state before changing it, so you never undo the integration.
6. **Merge.** Merge only as the merge policy in global `AGENTS.md` allows. Where it does not, stop at green, move the issue to In Review and report.
7. **Close.** After the merge, move the issue to Done and add one comment: the PR link, what changed in a sentence or two, and anything left open.

## Boundaries

- Close an issue only after its PR has merged. An open, green PR leaves it In Review.
- Work found along the way that the issue does not ask for becomes a new issue, linked as related. The PR stays the size of the issue.
- When the work cannot finish, leave the issue open with a comment naming the blocker. Never move it back to the backlog silently.
- Without Linear access, say so and continue with `plan` and `ship` alone if the user agrees. Never invent an issue id.

## Output

The issue link, the PR link, the final state of both, and anything filed as a follow-up.
