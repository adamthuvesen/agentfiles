# Correctness and Data Lens

Find changed code that computes the wrong result on a reachable input. This lens covers logic, state, data semantics, and contract compatibility. A candidate from this lens must name the input or state that produces the wrong result.

## Select this lens for

Changed branch conditions, boundaries, or ordering. New or changed data shapes, schemas, joins, aggregations, or filters. Unit, time zone, rounding, or null handling changes. Anything a downstream reader consumes: API responses, persisted rows, cache entries, events, exported types.

## Checks

- Branch conditions: inverted comparisons, off-by-one boundaries, wrong operator precedence, a condition that can never be true or never false.
- State: reads of stale or partially updated state, updates that skip one of several copies, initialization that only happens on one path.
- External boundaries: missing validation, silent coercion, dropped records, defaults that mask malformed input.
- Error paths: failures that report success, swallowed exceptions, retries that never stop, partial writes left behind.
- Compatibility: schema, API, migration, cache, and serialization changes against every reader and writer that still exists, including old versions during rollout.
- Data semantics: units, time zones, inclusive versus exclusive boundaries, join cardinality and fanout, aggregation grain, null propagation through comparisons and arithmetic.

## Worked examples

Each example shows the shape to hunt for, not a string to match.

**Boundary drift.** The filter is inclusive, the docstring and the consumer assume exclusive:

```python
def rows_before(cutoff: date) -> list[Row]:
    return [r for r in rows if r.day <= cutoff]  # consumer treats cutoff as exclusive
```

Failure path: the cutoff day is processed twice, once in each window. Wrong aggregates on every boundary day.

**Null-swallowing comparison.** SQL where a null in either column silently drops the row:

```sql
where amount != excluded_amount
```

Failure path: rows with a null `excluded_amount` vanish from the result instead of being kept. Silent undercount, no error anywhere.

**Partial state update.** One copy of duplicated state is updated, the other still holds the old value:

```typescript
setItems(items.filter((i) => i.id !== id));
// itemCountRef.current not decremented
```

Failure path: the next read of `itemCountRef` sees a count for a list that no longer has that many items. Off-by-one behavior far from this line.

**Error path reports success.** The catch logs and continues, and the caller treats the return as complete:

```python
try:
    publish(batch)
except PublishError:
    logger.warning("publish failed")
return len(batch)  # caller records all rows as delivered
```

Failure path: a failed publish is counted as delivered. Data loss that only an end-to-end reconciliation would surface.

## What disproves a candidate

- The suspicious input cannot reach the code: a caller validates it, a type forbids it, or the schema constrains it. Cite the guard's location.
- A test pins the exact behavior the candidate calls wrong, and the test asserts the output, not just that the code ran.
- The apparent mismatch is two readers with the same convention: both sides treat the boundary, unit, or null the same way. Cite both sites.
- The old and new readers never coexist: the migration completes before the new writer deploys, shown by the rollout order in the change or the repository's deploy convention.
