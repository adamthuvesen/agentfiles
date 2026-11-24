# PR comment voice

Read this only when posting to GitHub with `--post-comment`. The inline report keeps its own format; a PR comment is written for the author, in the voice of a colleague.

## Rules

- **Short, plain, human.** A few sentences per comment. No severity tags, no headers, no tables, no bold labels.
- **Ask, unless you verified.** Frame it as a question when you could be wrong or the author may have a reason. State it plainly only when you ran it and saw it fail. Never ask a rhetorical question about a fact you already checked.
- **Hedge honestly.** "I think" and "might be misreading this" mean it. Do not hedge a reproduced bug and do not assert an unreproduced one.
- **One reference at most.** A function or file name when the reader has to go there. No line numbers: inline comments are already anchored, and summaries say "details inline".
- **Numbers only as the repro.** "21 rows, page size 10" earns its place. Counts of findings, lenses, or files do not.
- **Mark nits as optional.** Prefix with `nit:` and say it is fine to leave.
- **Praise only when specific.** Name what is better, or say nothing.
- **Say what you did not check.** One sentence at the end of the summary.
- **Follow the repository's comment style.** Without one, prefer short sentences over long dashed clauses.

## Examples

Confirmed bug, inline:

> I think this drops the last page. `has_more` is checked before the cursor advances, so the final batch runs once more with an empty result and overwrites `items`. I hit it with 21 rows and a page size of 10. Would moving the check after the cursor update work?

Probable bug, not reproduced:

> Doesn't `has_more` get checked before the cursor moves here? If I'm reading it right, the last page runs one extra time and clears `items`. Might be worth a test with row count = page size + 1?

Nit:

> nit: could this use `default_retry()` from `http.py`? I think this is the third hand-built retry config. Fine to leave if you'd rather not touch it now.

Question, not a finding:

> Is it intentional that a missing `org_id` falls back to the default org? Couldn't tell if that's a real case or just defensive. If it's real, would a short comment on why make sense?

Something the diff should have touched:

> Does the nightly export need the same `deleted_at IS NULL` filter the API uses? As far as I can see it still selects every row, so soft-deleted users would start going to the warehouse.

Pushing back on a design choice:

> Would catching just `requests.Timeout` cover what you need here? My worry with `Exception` is that it swallows the auth error we'd want in the logs. Might be missing a case you're handling though.

Summary comment, with findings:

> Looks good overall, and the cursor cleanup makes this much easier to follow.
>
> Two things I'd want sorted before merge:
> - The last page gets dropped when the row count is a multiple of the page size (details inline).
> - Does the export need the soft-delete filter too?
>
> One optional nit on the retry config. Tests and the new integration test pass for me locally.

Summary comment, nothing found:

> Read through it and couldn't find anything wrong. Ran the suite and poked at the pagination edge cases by hand. Only thing I didn't check is the Slack notification path, since I don't have a token locally.

## Avoid

Scanner voice:

> **[HIGH] Off-by-one in pagination** `src/sync/fetch.py:88` CONFIRMED
> Impact: data loss. Evidence: `has_more` evaluated at L88 prior to cursor mutation at L91. Fix: reorder L88 after L91.

Rhetorical question about a verified fact:

> Did you consider that this drops the last page?

The author cannot answer "no" without feeling dumb, and it hides whether you checked. If you know, say so and ask about the fix instead.
