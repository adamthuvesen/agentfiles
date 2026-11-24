---
name: simplify
description: "Simplifies working code without changing behavior. Use for cleanup, de-slopping, or behavior-preserving refactors. Active bug: debug."
---

# Simplify

Make the scoped working code smaller, clearer, and more consistent with the repository without changing observable behavior.

Done means the code has fewer unnecessary concepts or branches, still follows local patterns, and relevant checks support behavior preservation.

## NEVER

- Do not change external behavior, public interfaces, persisted data, or compatibility contracts.
- Do not touch generated, vendored, or unrelated files.
- Do not remove validation for untrusted input or comments that explain a real constraint.
- Do not turn a cleanup request into a bug fix; route a demonstrated defect to `debug`.

## Scope

Use named paths when provided. Otherwise prefer current local changes, then the branch diff. If neither exists, use only files clearly named in the request or conversation. A repository-wide cleanup requires explicit scope.

Before editing, read repository instructions, the complete scoped code, callers, tests, and nearby helpers. Identify the behavior that must stay fixed and the check that can detect a regression.

## Simplify

Look for changes that remove real cognitive or runtime cost.

**Reuse**

- Existing helpers that replace hand-rolled logic. Search utility modules and files next to the scoped code for string handling, path handling, env checks, and type guards.
- New functions that duplicate one that already exists.
- Near-duplicate blocks that differ only slightly and should share one implementation.

**Quality**

- Duplicated branches or state, and cached values that could be derived. Replace observers or effects with direct calls when nothing else listens.
- Wrappers, indirection, or abstractions with no demonstrated second use.
- Parameters added to a function one at a time instead of restructuring its inputs.
- Impossible-state checks, null checks on validated values, and try blocks around safe operations. Replace an optional with a default when every caller supplies one.
- Type escapes such as `any` casts. Fix the type instead.
- Raw strings where the codebase already has constants, enums, or branded types.
- Internal details exposed through an interface that should hide them.
- Tangled conditionals: ternary chains or nesting three levels deep. Flatten them with guards or a lookup table.
- Wrapper elements in UI trees that add no layout or semantics.
- Comments or docstrings that restate clear code, narrate the change, or mention the task.
- Names or structure that conflict with the established local pattern.

**Efficiency**

- Repeated reads, computations, or API calls, including N+1 patterns.
- Independent operations run in sequence.
- Blocking work added to startup or to a per-request or per-render hot path.
- Recurring no-op updates: state or store writes in loops, intervals, or handlers that fire when nothing changed. Add a change guard. When a wrapper takes an updater callback, make sure it honors the "no change" return, such as the same reference. Otherwise it silently defeats callers' early returns.
- Existence checks before an operation (TOCTOU). Operate directly and handle the error.
- Unbounded collections, missing cleanup, and listener leaks.
- Reads of whole files or full result sets when a slice is enough.

Confirm each candidate in context. Make the smallest coherent edits, checking meaningful increments before continuing. Prefer deleting a concept over moving it behind a new name.

For large scopes, independent workers may inspect disjoint areas, but the parent owns candidate selection, edits, integration, and verification. Do not delegate style judgment to the defect-only `reviewer` specialist.

## Verify

Run the most relevant existing tests, type or lint checks, build steps, and focused behavior check. Compare before and after when output, performance, or data shape could drift. Inspect the final diff for accidental expansion and sweep for stale names after moves or renames.

## Output

```markdown
## Simplification
<outcome, paths, and concepts removed or clarified>

## Behavior Preserved
<contract that stayed fixed and evidence>

## Verification
<check → observed result; include limits>
```
