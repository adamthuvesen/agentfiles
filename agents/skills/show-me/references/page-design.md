# ELI5 Page Design

Use this design reference when creating a standalone simple-explanation page. Adapt sections and visual choices to the topic and reader. Omit sections that do not help explain the topic.

## HTML Page Structure

### Hero
- ELI5 label badge
- Topic title
- One-liner subtitle (if someone reads nothing else, they get the gist)

### The Analogy
- Styled as a visually distinct card (gradient background, different text color)
- The analogy as a mini-story, 3-6 sentences, concrete and sensory
- Followed by a "where this breaks down" callout (amber left-border, smaller text)

### The Visual
- A CSS-based diagram embedded directly in the page
- Built with flexbox, colored boxes, arrow characters, and clear labels
- Meaningful colors: blue for input/data, green for output/success, orange for decisions,
  purple for processes, grey for context
- 5-8 elements max. More means you're explaining too much at once
- Include a diagram title in small uppercase text above it

### A Bit More Detail
- 2-3 short subsections building on the analogy
- Introduce real terminology tied back to the analogy
- If relevant, a "The part that trips people up" callout for common misconceptions

### Go Deeper (when useful or requested)
- Relevant source links with a short description
- `target="_blank"` so links open in new tabs

## Design System

Match the product's colors, type and spacing when there is a product style. Use this palette only when there is none.

```
Background:       #0f172a (dark slate)
Surface:          #1e293b (cards)
Text primary:     #f8fafc
Text secondary:   #cbd5e1
Text muted:       #94a3b8
Accent purple:    #7c3aed
Accent blue:      #1d4ed8
Accent green:     #059669
Accent orange:    #d97706
Accent amber:     #f59e0b

Font:             system font stack
Line height:      1.7
Max width:        900px centered
Border radius:    12-16px cards, 50px pills
```

For code-focused ELI5s, include syntax-highlighted code blocks using `<pre><code>` with
inline styles. Map each line of code back to the analogy.

Adapt the hero gradient to match the topic: green tones for nature/biology, blue for tech,
purple for abstract concepts. Keep the rest of the palette consistent.
