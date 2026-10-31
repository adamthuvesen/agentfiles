# Maintain a Verification Skill

A feature map rots the moment the app changes. This pass re-derives every feature from source, drives every feature live, and ends in exactly one outcome:

- **clean**: every mapped feature got source and live coverage, the control observed FAIL, and nothing needed fixing. The only commit updates the `Last verified` column.
- **changed**: proven corrections to the skill, helper, or map, committed locally, with the `Last verified` column updated. Never push or open a PR from this pass.
- **blocked**: coverage could not finish, the control passed, or a proven fix could not land safely. Name exactly what blocked it.

## Edit Scope

Edit only the verification skill's own directory: its `SKILL.md`, helper, and `features/`. Product code stays untouched. A behavior the map describes that the app no longer does is either map drift (fix the map) or a product regression (report it, and never describe the broken behavior as correct).

## Pass

1. **Index and inventory.** Read `features/README.md` and list its sibling files. Fix missing, extra, duplicate, or dead index entries, and any feature file that breaks the contract in [feature-map.md](feature-map.md). Then run the `Inventory` command and take the set difference:
   - inventory IDs that are neither mapped nor listed as `Unmapped` are **new entry points**. Map each one, or add it to `Unmapped` with a reason.
   - mapped IDs missing from the inventory are **dead entries**. Confirm from source, then remove them or record the rename.
   - If the inventory command itself fails, that is drift. Fix it before continuing.
2. **Source wave.** Launch one read-only `researcher` per feature file, concurrently. Batch by app area when the map has more than about 8 files. Each researcher explains how the feature works from its `Source:` paths, flags likely drift with file and line citations, and returns one concise live recipe. Researchers never drive the app and never edit. Return shape: feature summary, source entry points, likely drift or none, recipe.
3. **Reconcile.** Every feature file has a returned summary. Spot-check cited drift and do not re-prove clean claims. Merge overlapping recipes into as few app states as practical. Order the live pass by churn: features whose `Source:` paths changed since the last pass (`git log <last-verified-sha>.. -- <paths>`) go first. Every feature still drives.
4. **Live pass.** Required even when the source wave looks clean. The parent alone drives, following the skill's own launch model: one long-lived instance driven serially for servers and UIs, a fresh isolated session per drive for short-lived CLIs. Exercise every entry point of every mapped feature, then run `control` once. Hold these through every failure:
   - Doctor before the first drive, on each fresh session where sessions are the unit, and after any failed or surprising drive. Where doctor cannot see the failure (a wedged UI on a healthy process), reset or relaunch rather than hoping.
   - Evidence captured so far survives every cleanup, checked at its path rather than assumed.
   - Nothing a drive started outlives its usefulness. Clean failed-iteration residue whether the session is stuck or exited.
   - A doctor failure caused by skill drift is drift: fix it under edit scope and retry once, restarting only what the fix invalidated, before calling the pass `blocked`.
   - A feature is `unreachable` only with the concrete prerequisite (auth, entitlement, OS, external state) and the route attempted. When the map omits that prerequisite, that is drift too.
5. **Triage.**
   - Wrong or missing user-POV description: map drift. Fix it.
   - Working behavior the harness cannot drive: harness gap. Fix it in the helper and document the invocation.
   - Behavior that is actually broken: product gap. Record it for the user and keep it out of this pass's commits.
   - Re-drive every harness or map fix live before it lands, and rerun `control` if the fix touched its feature or the helper's assertions. Final `clean` happens after the last re-drive.
6. **Land or stop.** Re-read every changed file, and stage only paths under the skill directory so unrelated changes in the tree stay untouched. For `changed`, commit per the repo's conventions, one commit per logical correction, and finish with the `Last verified` update. For `clean`, commit only that update as `chore(verify-<app>): pass at <sha7>`. For `blocked`, commit nothing and report coverage honestly.
