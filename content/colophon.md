---
title: "Colophon"
subtitle: "Typography, design principles, and technical architecture."
updated: 2026-12-09
---

This site is built for longevity, quiet reading, and minimal surface area.

## Design & Typography

- **Typefaces:** Body prose and headings are set in *Newsreader* (an optical-size editorial serif with true italics and oldstyle figures). Dates, indices, code, and keyboard hints are set in *IBM Plex Mono*.
- **Palette:** Dark charcoal ink (`#101114`) and off-white typography (`#E8E9EC`), accented with slate-blue (`#82AAD9`), alongside an optional pure-white light mode (`#FFFFFF`) with Archival Navy (`#1F3A5F`).
- **Marginalia:** Footnotes render as Edward Tufte–style sidenotes in the right margin on wide viewports (`>= 1280px`) and expand inline on tap for mobile readers—without requiring JavaScript.

## Architecture

- **Zero frontend frameworks & zero third-party requests:** Plain Markdown files in `content/` compile via a small, self-contained Node.js build script (`scripts/build.mjs`) directly into semantic HTML5, modular vanilla CSS, self-hosted `.woff2` fonts, self-hosted KaTeX assets, and a single progressive-enhancement script.
- **Machine-readable outputs:** Every essay and note is also served as raw Markdown (`.md`), indexed in `/llms.txt`, and syndicated via `/rss.xml`.

## Keyboard Shortcuts

- `⌘K` / `Ctrl+K` or `/` — Open search & command palette.
- `Esc` — Close open dialogs.
