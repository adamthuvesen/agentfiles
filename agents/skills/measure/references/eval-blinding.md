# Blinded Evals

Test how a prompt, skill, model, or agent change affects behavior. A candidate that can tell it is being tested behaves differently, and a candidate that can reach the answer key scores perfectly while learning nothing. Blinding is the experiment. Without it the score is not evidence.

## Blinding Rules

- Keep the words eval, test, judge, rubric, score, benchmark, candidate, and compare out of every path, file name, and prompt the candidate sees.
- Write the candidate prompt as a real user request. State the goal, never what is being measured.
- Do not ask the candidate to list the skills, rules, or files it used. Grade that from what it actually did.
- Use directory names a real user might pick, or opaque hashes. Never use case IDs or descriptive names.
- Do not tell a candidate that other candidates exist.
- Put the candidate where it cannot reach the answer: a separate checkout outside the repository that holds the answer key, with no history that contains the fix. Stripping refs is not enough when objects are shared, so confirm that the answer commit is unreachable before you trust a surprising catch.
- The judge may know it is judging. It sees outputs only under neutral labels, never model or variant names.
- To compare two variants, one judge scores both sets in a single pass on one scale, without knowing which set is which.

## Steps

1. **Frame.** Name the variant under test and the behavior that counts as success. Write 3 to 6 concrete rubric criteria for the judge only.
2. **Set up the environments.** Create one working directory per candidate with the variant in place, plus the context a real task would have, such as a project skeleton and the skills a candidate would read.
3. **Write one organic prompt.** Use the same prompt for every candidate.
4. **Run the candidates in parallel.** When the question is about models, use different models. Otherwise repeat each variant enough times to see its spread. When the runs or the repo's runner cost money, get the user's approval first.
5. **Judge blind.** Use a judge from a different model family than the candidates when one is available.
6. **Check behavior from transcripts.** Grade what each candidate opened and ran from its session record, not from its own report.
7. **Read every output yourself.** Compare your reading with the judge's verdict. If they disagree, the judge is biased or the rubric is unclear. Resolve the disagreement before you report.

Then vet the scores with the `measure` checklist. Repeat runs, report the spread, and treat a gap inside the spread as no difference.

When a repository has its own eval or bench runner, use it, and apply these rules to how its cases are built.

## Report

Name the variant under test, the rubric, a note on each candidate, the judge's verdict, your synthesis, and whether to promote the variant.
