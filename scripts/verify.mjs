import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { buildSite } from "./build.mjs";

const DIST = path.join(process.cwd(), "dist");

function readDist(rel) {
  const full = path.join(DIST, rel);
  assert.ok(fs.existsSync(full), `Expected built file to exist: ${rel}`);
  return fs.readFileSync(full, "utf8");
}

console.log("Running build & verification suite…");
const { essays, notes, logEntries, projects, books, brokenLinks } = buildSite();

// 1. Core routes & feeds exist
const requiredFiles = [
  "index.html",
  "essays/index.html",
  "notes/index.html",
  "projects/index.html",
  "bookshelf/index.html",
  "now/index.html",
  "colophon/index.html",
  "404.html",
  "rss.xml",
  "llms.txt",
  "sitemap.xml",
  "search.json",
  "previews.json",
  "styles/fonts.css",
  "styles/tokens.css",
  "styles/main.css",
  "styles/sidenotes.css",
  "styles/components.css",
  "scripts/site.js",
  "assets/favicon.svg",
  "assets/fleur-de-lis.png",
  "assets/katex/katex.min.css",
];

for (const file of requiredFiles) {
  readDist(file);
}

// 2. Zero broken wikilinks
assert.equal(brokenLinks.length, 0, `Broken wikilinks found: ${JSON.stringify(brokenLinks)}`);

// 3. Every essay and note emits both HTML and raw .md
for (const doc of [...essays, ...notes]) {
  const html = readDist(`${doc.dirName}/${doc.slug}/index.html`);
  readDist(`${doc.dirName}/${doc.slug}.md`);
  assert.ok(html.includes(doc.title), `Title missing in ${doc.url}`);
  assert.ok(html.includes('name="viewport"'), `Viewport meta missing in ${doc.url}`);
}

// 4. Verify sidenotes, KaTeX, TOC, self-hosted fonts, fleur-de-lis, and backlinks rendered properly
const essayHtml = readDist(`essays/${essays[0].slug}/index.html`);
assert.ok(essayHtml.includes('class="sidenote"'), "Expected Tufte sidenote markup in sample essay");
assert.ok(essayHtml.includes('class="katex"'), "Expected rendered KaTeX math in sample essay");
assert.ok(essayHtml.includes('class="toc-mobile"'), "Expected mobile collapsible TOC in sample essay");
assert.ok(essayHtml.includes('class="brand-lys"'), "Expected Fleur-de-lis SVG emblem in header");
assert.ok(essayHtml.includes('id="image-lightbox"'), "Expected image lightbox markup");
assert.ok(!essayHtml.includes("fonts.googleapis.com"), "Expected zero external Google Fonts links");
assert.ok(!essayHtml.includes("@@TOKEN_"), "Unreplaced token placeholder found in HTML");

const fontFiles = fs.readdirSync(path.join(DIST, "assets", "fonts")).filter((f) => f.endsWith(".woff2"));
assert.ok(fontFiles.length >= 4, `Expected self-hosted woff2 font files, found ${fontFiles.length}`);

// 5. Verify backlinks exist on linked note
const linkedNote = notes.find((n) => {
  const h = readDist(`notes/${n.slug}/index.html`);
  return h.includes('class="backlinks-section"');
});
assert.ok(linkedNote, "Expected at least one note with reciprocal backlinks rendered");

// 5b. Verify unified Home log rendered
const homeHtml = readDist("index.html");
assert.ok(logEntries.length >= 1, "Expected at least one entry parsed from content/log.md");
assert.ok(homeHtml.includes('id="home-log-stream"'), "Expected unified Home log stream in index.html");
assert.ok(homeHtml.includes('class="log-month"'), "Expected month grouping headings in Home log");

// 6. Verify JSON indexes and RSS
const previews = JSON.parse(readDist("previews.json"));
assert.equal(Object.keys(previews).length, essays.length + notes.length);

const search = JSON.parse(readDist("search.json"));
assert.equal(search.length, essays.length + notes.length + projects.length + books.length);

const rss = readDist("rss.xml");
assert.ok(rss.startsWith('<?xml version="1.0"'), "Invalid RSS XML header");
assert.ok(rss.includes("<rss version=\"2.0\""), "Missing RSS 2.0 root element");

const llms = readDist("llms.txt");
assert.ok(llms.includes("## Essays") && llms.includes("## Notes"), "Incomplete llms.txt");

console.log("✓ All verification assertions passed.");
