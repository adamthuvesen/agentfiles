# Glowup: Core Examples

Worked examples for core mode in the `glowup` skill. Each one shows what core may change and what it must leave for pro mode.

## 1. Light touch

Source:
> Summarize these meeting notes into 5 bullets for execs. Keep it crisp and call out risks.

Improved prompt:
```markdown
Summarize the meeting notes below in 5 crisp bullets for executives. Call out risks.

Meeting notes:
<paste notes>
```

Not added: a focus on decisions or next steps, a format for the risks. The user asked for neither.

## 2. Vague request

Source:
> Give me ideas for a side project.

Improved prompt:
```markdown
Give me ideas for a side project.
```

Not added: an idea count, categories, a "simplest v1" for each idea, or a placeholder for skills and interests. The source never mentions them. A vague prompt that already says what the user means gets no spec.

## 3. Messy dictation

Source:
> ok so i need like a script that goes thru my downloads folder and um moves the pdfs into folders by year i think based on when they were made?? dont delete anything. im on mac

Improved prompt:
```markdown
Write a script that moves the PDFs in my Downloads folder into one subfolder per year.

- Platform: macOS
- Year: use the file's creation date
- Do not delete any files
```

Not added: a dry-run flag, handling for name collisions, logging, a language choice. Those are good ideas, and they are pro mode's job.

## 4. Analysis request

Source:
> Figure out which of our onboarding emails actually help new users activate, and suggest what to change.

Improved prompt:
```markdown
Find out which of our onboarding emails help new users activate, and suggest what to change.

Onboarding emails: <list, or where to find them>
Activation: <what counts as an activated user>
Data: <where email and product data lives>
```

Not added: correlation-versus-causation caveats, a metrics table, a test plan. Those make the analysis better, which is pro mode. Core only makes it clearer.

## 5. Coding

Source:
> Help me fix a flaky test in my repo.

Improved prompt:
```markdown
Help me fix a flaky test in my repository.

Before acting, read `AGENTS.md`, `CLAUDE.md`, and relevant repo docs if they exist.

Test: <path>
Failure output: <error or how it flakes>
```

Not added: "find the root cause before patching", "avoid unrelated refactors". The repo-instructions line is the one addition core always makes for repo work.

## 6. Already good

Source:
> Rewrite the email below so it sounds less defensive. Keep it under 150 words and keep the ask for a Friday deadline.

Improved prompt:
```markdown
Rewrite the email below so it sounds less defensive. Keep it under 150 words and keep the ask for a Friday deadline.

Email:
<paste email>
```

A clear prompt comes back almost unchanged. That is a correct result, not a lazy one.
