# Simple Explanations

Use this guidance for an explicit ELI5 request or a visual explanation that needs an accessible analogy.

Match depth and format to the question. A short explanation can stay inline. Use a diagram only when it adds understanding, and a standalone HTML page when the user asks for a shareable artifact or the explanation benefits from one. Ordinary plain-language questions do not require a file, browser, or external research.

Ground explanations of repository code in the relevant files: read them before you simplify, and cite files and lines. Verify uncertain or changing external facts against primary sources. Add further-reading links when requested or when they materially help the reader, without a resource quota.

For a standalone HTML explainer, read [page design](page-design.md). Save it to the user's requested path, or `/tmp/show-me-<topic-slug>.html` for a temporary artifact. Use the host's writable temporary directory if `/tmp` is unavailable. Open the page when the host supports it and the user wants to view it, then return its clickable path and a brief explanation. State any rendering limit.

## Technique

The reader is a smart adult who meets the topic for the first time. They want the intuition, not the textbook, and they do not want baby talk.

1. **Gauge the starting point.** Start one step beyond what the reader already knows, not at the very beginning. Read clues in the message, the project, and memory. A developer who asks "ELI5 Kubernetes" already knows servers. A person who asks "what even is an API?" needs an earlier start. When unsure, go simpler, but keep the knowledge the reader can build on.
2. **Find the core analogy.** Choose structural similarity, where the parts relate to each other the same way, over surface likeness. "Electricity is water in pipes" works because voltage maps to pressure, current to flow, and resistance to pipe width. Use familiar domains such as kitchens, mail, libraries, traffic, or factories, or the reader's own field when you know it. A bad analogy is worse than none because it plants a misconception that is hard to unlearn. When no clean mapping exists, use a concrete example.
3. **Mark where the analogy stops working.** Add a short note on the gap whenever it could mislead. An unmarked gap is what plants the misconception.
4. **Layer the depth.** Give the one-sentence version first, then the one-paragraph version, then the detail. The reader stops at the level they need.
5. **Chunk.** Working memory holds about four new items. Put no more than four new ideas in one section. For a concept with many parts, explain part A, lock it in, then build part B on it.
6. **Make the visual earn its place.** A diagram must teach something the text does not. A diagram that restates the words adds nothing.

## Guardrails

- Never trade correctness for simplicity. A wrong model that feels right is worse than confusion. If the simple version is not fully true, say so: "Here is the version that is true 90% of the time."
- Say when a topic is genuinely hard. "This one is tricky because..." makes the explanation more credible.
- Test the result: the reader can recall the core idea and explain it in their own words.
- Preserve technical truth even when the user suggests an incorrect simplification.
