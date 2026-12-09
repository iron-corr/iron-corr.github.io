---
title: "Colophon"
subtitle: "Typography, design principles, and technical architecture."
updated: 2026-12-09
---

This site is built for longevity, quiet reading, and minimal surface area.

## Design & Typography

- **Typefaces:** Body prose and headings are set in *Newsreader* (an optical-size editorial serif with true italics and oldstyle figures). Dates, indices, code, and keyboard hints are set in *IBM Plex Mono*.
- **Palette:** Warm archival paper (`#FAF8F5`) and deep typographic ink (`#171615`), accented with Oxford Oxblood rubrication (`#8C2D19`), alongside an optional dark *Ink* mode (`#141413`).
- **Marginalia:** Footnotes render as Edward Tufte–style sidenotes in the right margin on wide viewports (`>= 1280px`) and expand inline on tap for mobile readers—without requiring JavaScript.

## Architecture

- **Zero frontend frameworks:** Plain Markdown files in `content/` compile via a small, self-contained Node.js build script (`scripts/build.mjs`) directly into semantic HTML5, modular vanilla CSS, and a single progressive-enhancement script (~6 KB).
- **Machine-readable outputs:** Every essay and note is also served as raw Markdown (`.md`), indexed in `/llms.txt`, and syndicated via `/rss.xml`.

## Keyboard Shortcuts

- `⌘K` / `Ctrl+K` or `/` — Open search & command palette.
- `Esc` — Close open dialogs.
