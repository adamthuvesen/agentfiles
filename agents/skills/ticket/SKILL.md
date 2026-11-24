---
name: ticket
description: "Takes a Linear issue to a PR that is ready to merge: read or create it, plan, ship and babysit, then close it after the merge. Use for a Linear id or URL."
---

# Ticket

Carry one Linear issue through to a PR that is ready to merge, and close the issue once that PR merges.

Done means the PR is ready to merge, as the `ship` skill's babysit mode defines it, and the issue is In Review with the PR linked. When the user asks you to merge and the merge lands, done means the issue is Done with a comment linking the PR. For an answer issue, done means the answer is posted and the issue is Done.

One issue, one branch, one PR. An issue that asks for an answer, such as an analysis, skips the worktree, `ship` and merge: do the work, post the answer as one comment, and move the issue to Done.

## Workflow

1. **Resolve the issue.**
   - An id or URL: read the issue, its comments and its attachments. The description is the scope. Comments can narrow it, and the newest comment from a person wins. A comment synced from Slack counts as the person who wrote it.
   - A sentence: search Linear for an open issue that already covers it, and use that one. Otherwise draft a new issue in the team the repository or the user names, show the user the title and description, and create it once they agree. Write it for a person. Put agent detail, such as files and reproduction steps, in a collapsed "Agent notes" section at the end.
   - The issue is Done, Canceled or a duplicate: stop and say so.
   - Code goes in the current repository, or in the one the issue or the user names. Ask only when none fits.
   - Teams name their states differently. Read them once, and use the team's names for In Progress and In Review.
2. **Start.** Move the issue to In Progress. Assign it to the user only when they ask. Create a fresh worktree from the latest default branch, on the issue's own branch name, unless the repository's `AGENTS.md` sets another branch rule. A session that is already an isolated checkout, such as a cloud container, only needs the branch.
3. **Plan.** Run `plan` against the repository and post the plan to the issue as one comment. Continue without a new approval gate unless the issue leaves a product decision open. Then ask once, with options and a recommendation.
4. **Implement.** Build what the issue asks, with the repository's checks.
5. **Ship and babysit.** Run `ship` in babysit mode, with the issue id in the PR body so Linear links the PR. Linear can move the issue on its own when the PR opens and merges. Read its state before you change it.
6. **Hand over.** When the PR is ready to merge, move the issue to In Review if Linear did not, and report what the PR still waits on, such as approvals. Merge only when the user asks.
7. **Close.** After the PR merges, whoever merged it, move the issue to Done if Linear did not, and add one comment: the PR link, what changed in a sentence or two, and anything left open.

## Boundaries

- Close an issue that needs a PR only after that PR has merged.
- Work found along the way that the issue does not ask for becomes a draft follow-up issue for the user to approve. The PR stays the size of the issue.
- When the work cannot finish, leave the issue open with a comment naming the blocker.
- Without Linear access, say so and continue with `plan` and `ship` alone if the user agrees. Never invent an issue id.

## Output

The issue link, the PR link or the answer comment, the state of both, what the PR waits on, and any follow-up issues drafted.
