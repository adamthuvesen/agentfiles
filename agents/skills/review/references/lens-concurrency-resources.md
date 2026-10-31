# Concurrency and Resources Lens

Find changed code that breaks under interleaving, failure, or load. This lens covers races, async ordering, cleanup on error paths, timeouts, retries, and anything that grows without a bound. A candidate from this lens must name the interleaving, failure, or growth that triggers the bad outcome.

## Select this lens for

Shared mutable state reached by more than one request, task, or render. New `async`, `await`, `Promise`, thread, or worker code. Any handle that must be released: files, connections, subprocesses, listeners, locks, cursors. New calls to a dependency that can hang or fail, new retry logic, and loops or fan-out whose size comes from data.

## Checks

- Read-modify-write on shared state: a load, a decision, and a store that another actor can interleave. Check-then-act against a database row or a cache with no unique constraint or conditional write behind it.
- Async ordering: state read before an `await` and acted on after it, unawaited promises, work that keeps running after the caller is cancelled or the component unmounts.
- Cleanup on error paths: a resource acquired outside the `try` or without a context manager, a listener added with no matching removal, a lock released only on the success branch.
- Timeouts and retries: calls to a dependency that can hang with no deadline, retries with no cap or backoff, retries wrapped around an operation that is not idempotent.
- Growth: loops, queues, fan-out, batch sizes, and allocations driven by input with no enforced limit. Caches that only ever insert.
- Hot paths: N+1 I/O inside a loop, and blocking or CPU-heavy calls on a request path or inside an async event loop.

## Worked examples

Each example shows the shape to hunt for, not a string to match.

**Check-then-act on a row.** Two requests both see no existing row and both insert:

```python
row = await db.fetch_one("select id from account where email = :e", {"e": email})
if row is None:
    await db.execute("insert into account (email) values (:e)", {"e": email})
```

Failure path: concurrent signups create duplicate accounts. Without a unique index the database accepts both, and every later lookup picks one at random.

**State read after an await.** The value is captured before the call and used after it:

```typescript
const next = count + 1;
await saveCount(next);
setCount(next); // another update may have landed during saveCount
```

Failure path: a second click during the request overwrites the newer count with the older one. Lost update, no error, and the number is wrong only after fast clicks.

**Resource acquired before the guard.** The open happens outside the block that closes it:

```python
proc = await asyncio.create_subprocess_exec(*cmd)
try:
    await asyncio.wait_for(proc.communicate(), timeout=30)
finally:
    ...  # nothing kills proc on timeout
```

Failure path: every timeout leaves a live subprocess. Process count climbs until the host runs out of slots.

**Retry over a non-idempotent effect.** The wrapper retries a call that already had an effect:

```typescript
await retry(() => chargeCard(customerId, amount), { attempts: 3 });
```

Failure path: the first charge succeeds and the response times out, so the retry charges again. Double billing that no log records as an error.

## What disproves a candidate

- The code runs in a context that serializes access: a single worker, a lock the caller already holds, a queue with one consumer, or a database constraint that rejects the second write. Cite the serializing mechanism.
- The framework guarantees the ordering the code assumes, for example a runtime that never interleaves two handlers for the same key. Cite the guarantee, not the habit.
- The loop, batch, or fan-out has a proven bound. Cite where the limit is enforced, not where it happens to be small today.
- The resource is closed by an owner elsewhere: a pool, a context manager one frame up, or a caller that always finalizes. Cite the owner.
