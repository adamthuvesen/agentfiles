# Security and Trust Lens

Find changed code that lets untrusted input or a missing authorization check produce compromise. This lens covers injection, access control, secret exposure, and trust boundaries between a caller and the data it reaches. A candidate from this lens must name who controls the input and what they gain.

## Select this lens for

New or changed request handlers, route definitions, and permission checks. Query, command, template, path, or URL strings built from values that arrive from outside the process. Changed authentication, session, token, or signature code. Anything that writes to logs, errors, telemetry, or a client payload. File uploads, archive extraction, redirects, and outbound requests aimed at a caller-supplied target.

## Checks

- Injection: values concatenated into SQL, shell commands, templates, file paths, URLs, log lines, or a deserializer instead of being bound, escaped, or passed as an argument list.
- Authorization: a handler that authenticates the caller but never checks the caller owns the object it loads, or that trusts a client-supplied role, tenant, or user id.
- Secrets and personal data: keys, tokens, cookies, passwords, or user records written into source, logs, error messages, telemetry events, or a response body.
- Trust boundaries: redirects and outbound requests to a caller-supplied target, signature or token checks that compare loosely or skip on absence, defaults that open a resource when config is missing.
- Path confinement: user-supplied names joined onto a root without checking the resolved path stays inside it, and archive entries that write outside the extraction root.
- Sibling parity: the same resource reached through a new route, job, or export path with fewer checks than the existing path applies.

## Worked examples

Each example shows the shape to hunt for, not a string to match.

**Query built by interpolation.** A request parameter lands in the SQL text:

```python
cursor.execute(f"select * from orders where customer = '{request.args['customer']}'")
```

Failure path: any caller sends a quote and a union, and reads every row in `orders`. Full table disclosure from one unauthenticated request.

**Fetch by id with no ownership check.** The sibling update route checks, this read route does not:

```typescript
const invoice = await db.invoice.findUnique({ where: { id: params.id } });
return Response.json(invoice); // no check that session.orgId === invoice.orgId
```

Failure path: a logged-in customer increments an id and reads another tenant's invoices. Cross-tenant data access with a normal session.

**Token in the error path.** The handler logs the request it failed on:

```python
except HTTPError as exc:
    logger.error("upstream call failed: %s headers=%s", exc, request.headers)
```

Failure path: the bearer token lands in log storage that a wider group can read. Anyone with log access replays the token against the upstream service.

**Path joined without confinement.** The name comes from the caller:

```python
target = ARCHIVE_ROOT / request.form["filename"]
target.write_bytes(payload)
```

Failure path: a caller sends `../../etc/cron.d/job` and writes outside the root. File write anywhere the process can reach.

## What disproves a candidate

- The value is not attacker-controlled at any call site: it comes from config, a constant, or an internal enum. Cite where it originates.
- A boundary already validates, binds, or escapes it: a parameterized driver, a schema validator, or a middleware check. Cite the guard.
- The finding is hardening beyond the threat model this code serves, not a reachable compromise. Cite the caller set or deployment boundary that bounds it.
- The value is already public or non-sensitive here: a public id, a redacted field, or data the same caller can read through a documented route. Cite that route or the redaction.
