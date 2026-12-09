---
title: "Monograph Specimen"
subtitle: "A minimal authoring reference demonstrating sidenotes, math, code, tables, and wikilinks."
date: 2026-12-09
updated: 2026-12-09
status: essay
certainty: high
featured: true
tags:
  - meta
  - typography
summary: "Starter specimen showing how Tufte sidenotes, KaTeX formulas, code blocks, and digital garden backlinks render across desktop and mobile."
---

Replace or delete this file in `content/essays/specimen.md` once you publish your first essay. Every paragraph is set in *Newsreader* at a disciplined measure (`62ch`) with crisp archival paper contrast and Archival Navy accents.[^1]

[^1]: On wide desktop viewports (`>= 1280px`), numbered footnotes automatically float into the right margin as Tufte-style sidenotes. On tablets and mobile screens, tapping the superscript number expands this note inline without jumping to the bottom of the page.

## Margin Notes and Wikilinks

Alongside numbered sidenotes, you can write unnumbered margin notes using `[^*id]`.[^*margin] Internal links use either standard Markdown or Obsidian-style wikilinks such as [[evergreen-notes]] and [[working-fragment|working fragments]]. Hovering any internal link on desktop opens a lightweight preview card, and the target page automatically lists this essay under **Linked From**.

[^*margin]: Unnumbered margin notes are ideal for brief glosses, citations, or bibliographic pointers that sit quietly beside a paragraph.

> Good typography is invisible until it is absent—and when present, it signals care before a single argument is evaluated.

## Mathematics, Tables, and Code

Inline expressions such as $P(H \mid E) = \frac{P(E \mid H)P(H)}{P(E)}$ and display equations compile at build time via KaTeX with zero client-side layout shift:

$$
\mathbb{E}[X] = \int_{-\infty}^{\infty} x \, f(x) \, dx, \qquad \mathrm{Var}(X) = \mathbb{E}[X^2] - \left(\mathbb{E}[X]\right)^2
$$

Tables follow classic booktabs typography and scroll smoothly on small mobile screens:

| Element | Markdown Syntax | Desktop Behavior | Mobile Behavior |
| :--- | :--- | :--- | :--- |
| Sidenote | `[^1]` | Right margin float | Tap-to-expand inline |
| Wikilink | `[[slug]]` | Hover preview + backlink | Direct link + backlink |
| Math | `$...$` / `$$...$$` | Static KaTeX | Scrollable math block |

Fenced code blocks are syntax-highlighted statically at build time using a muted archival palette:

```python
def kelly_fraction(p: float, b: float) -> float:
    """Optimal fraction of bankroll to wager given win probability p and net odds b."""
    q = 1.0 - p
    return max(0.0, (b * p - q) / b)
```
