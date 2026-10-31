# Omission Lens

Find what the change should have touched but did not. The method inverts normal review: enumerate the promises the change makes, then check every surface that must move with it. A candidate from this lens must name the site where the missing code belongs and the behavior that breaks without it.

## Select this lens for

Every non-trivial diff. This is the one lens with no signal gate, because a diff shows added lines and never shows the line that is absent.

## Checks

- Callers and consumers: after a signature, semantics, or contract change, search every call site and every consumer of the return value. One updated caller and four stale ones is the common shape.
- New variants: a new enum case, event type, status value, or union member has switch sites, lookup maps, serializers, and exhaustiveness checks in other files. Find each one and confirm it handles the new case.
- Derived data: a new write path must invalidate or recompute every cache, index, materialized view, search document, and denormalized column that reads the same rows.
- Migrations: schema changes need the migration, and migrations that add a non-null or derived column need a backfill for rows that already exist.
- Symmetry: open without close, add without remove, subscribe without unsubscribe, acquire without release, feature flag on without the off path. Every new half of a pair needs its other half.
- New failure modes and branches: a call that can now fail needs a handler, and a new branch needs a test that reaches it.
- Stale by-products: generated clients, lockfiles, snapshots, config defaults, environment samples, and docs that the change makes wrong.
- Inherited guards: a new endpoint, query, or job that skips the authorization check, rate limit, or input validation that all of its siblings have.

## Worked examples

Each example shows the shape to hunt for, not a string to match.

**Unhandled new variant.** The union gains `archived`, and a switch two files away still covers three cases:

```typescript
switch (doc.status) {
  case "draft": return editable(doc);
  case "published": return readonly(doc);
  // no "archived" case, and no default that throws
}
```

Failure path: archived documents fall through and render as undefined. No compiler error, because the switch has no exhaustiveness check.

**Cache not invalidated by the new writer.** The change adds a bulk import path, and the invalidation list still names only the single-row writer:

```python
def bulk_import(rows):
    db.insert_many(rows)
    # price_cache.invalidate(...) never called here
```

Failure path: the cache serves pre-import prices until its natural expiry. Stale reads with no error.

**Renamed column with a missed consumer.** The model and the ORM callers move to `net_amount`, and a raw query or a dbt ref still asks for the old name:

```sql
select order_id, amount from fct_orders
```

Failure path: the query fails at run time, or worse, resolves against a stale view and returns numbers nobody notices are old.

**Retry without the cleanup its sibling has.** The new delete flow copies the write flow but drops the compensating step:

```python
def delete_export(export_id):
    db.delete_export(export_id)
    # blob_store.remove(...) present in create_export's rollback, missing here
```

Failure path: orphaned blobs accumulate with no owner row. Cost and privacy exposure that no test covers.

## What disproves a candidate

- The missing handling exists somewhere else: a wrapper, a base class, a middleware, or a default branch already covers it. Cite that site.
- The consumer is generated and this change regenerates it. Cite the generated artifact in the diff or the codegen step in the build.
- A default or fallback path covers the new case on purpose, and a test pins that behavior. Cite the fallback and the test.
- The surface has no other consumer. Show the search that proves it and state its scope: which command, which paths, and which callers live outside the repository.
