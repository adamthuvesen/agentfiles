# Code Prose and Identifiers

Apply these rules only to text and names created or changed by the task. A wording pass does not authorize public API, schema, persistence, or compatibility changes.

The em dash and semicolon rule covers prose only: comments, docstrings, field descriptions, CLI help, and error text. It says nothing about statement terminators in the code itself.

## Names

- Use the concrete domain term: `invoice_total` over `value`, `retry_deadline` over `manager`.
- Keep one name for one concept across code, tests, configuration, and docs.
- Prefer names that make the type or unit obvious when confusion is plausible.
- Match established repository and framework conventions.

## Comments and Docstrings

- Comments explain a constraint, invariant, tradeoff, or surprising reason. Delete narration of obvious code.
- Docstrings lead with behavior, then non-obvious inputs, outputs, side effects, and failures. Do not restate the signature.
- Keep workarounds tied to the condition that makes them necessary.
- Do not mention the task, prompt, or editing process in permanent comments.

## Field and Tool Descriptions

Start with the noun. Include units, allowed values, defaults, and special meanings when relevant.

Good: `Retry budget in seconds. 0 disables retries.`

Weak: `This field is used to represent the amount of time that retries may occur.`

Descriptions read by a model are instructions. State exactly what belongs in the field and any constraint the model must follow.

## CLI and Error Text

- CLI help names the action, required input, defaults, and risky effects.
- Errors say what failed and the smallest useful correction, without blaming the reader.
- Write concise stderr messages for expected failures. Do not expose raw tracebacks as user guidance.
- Keep terminology identical between help text, errors, documentation, and flags.
