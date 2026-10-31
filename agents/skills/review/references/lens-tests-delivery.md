# Tests and Delivery Lens

Find changed code whose safety net or delivery path is broken, so the next regression ships without anyone noticing. This lens covers test coverage, assertion quality, leftover references after a rename, generated artifacts, and rollout handling. A candidate from this lens must name the failure that would now reach production undetected, or the delivery step that breaks.

## Select this lens for

New or changed behavior that arrives with no test, or with a test that only touches the happy path. Renames, moves, and default changes. Anything generated from source: clients, snapshots, lockfiles, migrations, fixtures. Public interfaces, feature flags, and any change that has to roll out in an order.

## Checks

- Coverage of the risky path: the changed branch, the error case, and the boundary all exercised, not just the one input the author had in mind.
- Assertion quality: the test checks the returned value or the persisted row, not that a function ran, that a mock was called, or that the status code was 200.
- Test independence: the expected value is written by hand or comes from a fixture, not recomputed with the same code the test is meant to pin.
- Leftover references after a rename: old imports, paths, environment keys, config templates, snapshots, and CI workflow steps that still name the old thing.
- Generated artifacts: clients, schemas, snapshots, and lockfiles regenerated in the same change, so the committed artifact matches its source.
- Rollout: public behavior changed without a version bump, migration note, or flag, and checks that are skipped, flaky, environment-dependent, or allowed to fail in CI.

## Worked examples

Each example shows the shape to hunt for, not a string to match.

**Mock asserted instead of behavior.** The only collaborator is mocked and the test checks the call:

```python
def test_sync(mocker):
    push = mocker.patch("sync.push")
    sync_users()
    push.assert_called_once()
```

Failure path: `sync_users` can send the wrong users, in the wrong shape, and the test still passes. It pins the call, not the result.

**Default changed in one place.** The code default moves, the template keeps the old value:

```python
RETRY_LIMIT = 5  # was 3
```

Failure path: `config/production.yaml` and the CI workflow still set `retry_limit: 3`, so every deployed environment keeps the old behavior. The change only works on a developer laptop.

**Artifact contradicts its source.** The OpenAPI spec gains a required field, the checked-in client does not:

```
api/openapi.yaml      modified
api/client/models.ts  unchanged
```

Failure path: callers compile against a client that omits the required field. The server rejects the request at runtime, and no test in this diff runs the generator.

**Tests exercise the old branch only.** A new case is added, the test table is not:

```typescript
if (plan === "enterprise") return seatPrice(user); // new
return flatPrice(user);
```

Failure path: every existing case is a non-enterprise plan, so the new branch has never run. A bug in `seatPrice` ships green.

## What disproves a candidate

- The behavior is covered at another level: an integration or end-to-end test asserts it. Cite the test and the assertion it makes.
- The artifact is regenerated inside this change. Cite the generated file in the diff.
- The interface is not public or not shipped, so compatibility handling is not owed. Cite the internal-only marker, the private package setting, or the caller list that shows a single in-repo consumer.
- The skipped or excluded check is documented as out of scope for this change. Cite the skip reason, the issue link, or the line in the change description.
