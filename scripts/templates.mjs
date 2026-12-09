import { escapeHtml } from "./markdown.mjs";

const STATUS_META = {
  seed: { glyph: "◦", label: "Seed", description: "Early fragment or working hypothesis" },
  evolving: { glyph: "◐", label: "Evolving", description: "Actively refined note" },
  settled: { glyph: "●", label: "Settled", description: "Mature, durable synthesis" },
  essay: { glyph: "§", label: "Essay", description: "Long-form monograph" },
};

export function formatDateISO(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatDateEditorial(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return String(dateInput);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function renderStatusPill(status) {
  if (!status) return "";
  const key = String(status).toLowerCase();
  const info = STATUS_META[key] || { glyph: "·", label: status, description: "" };
  return `<span class="status-pill status-${escapeHtml(key)}" title="${escapeHtml(info.description)}"><span class="status-glyph" aria-hidden="true">${info.glyph}</span>${escapeHtml(info.label)}</span>`;
}

function renderHeader(config, activePath) {
  const navLinks = config.nav
    .map((item) => {
      const isActive =
        activePath === item.href ||
        (item.href !== "/" && activePath.startsWith(item.href));
      return `<a href="${item.href}" class="nav-link${isActive ? " is-active" : ""}"${isActive ? ' aria-current="page"' : ""}>${escapeHtml(item.label)}</a>`;
    })
    .join("");

  return `
  <header class="site-header">
    <div class="header-inner">
      <a href="/" class="site-brand" aria-label="${escapeHtml(config.name)} — Home">
        <span class="brand-glyph" aria-hidden="true">${escapeHtml(config.monogram || "§")}</span>
        <span class="brand-name">${escapeHtml(config.name)}</span>
      </a>
      <nav class="site-nav" aria-label="Primary navigation">
        <div class="nav-links">${navLinks}</div>
        <div class="nav-actions">
          <button type="button" class="icon-btn search-trigger" data-open-palette aria-label="Search site (Command K)" title="Search (⌘K)">
            <svg class="icon-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="5.75" stroke="currentColor" stroke-width="1.5"/>
              <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
            <kbd class="kbd-hint" aria-hidden="true">⌘K</kbd>
          </button>
          <button type="button" class="icon-btn theme-toggle" data-toggle-theme aria-label="Toggle Paper / Ink theme" title="Toggle Paper / Ink theme">
            <span class="theme-glyph" aria-hidden="true">◐</span>
          </button>
        </div>
      </nav>
    </div>
  </header>`;
}

function renderFooter(config, buildDate) {
  const socials = config.social
    .map(
      (s) =>
        `<a href="${escapeHtml(s.href)}"${s.href.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : ""}>${escapeHtml(s.label)}</a>`
    )
    .join('<span class="sep" aria-hidden="true">·</span>');

  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-row">
        <div class="footer-links">
          <a href="/colophon/">Colophon</a>
          <span class="sep" aria-hidden="true">·</span>
          <a href="/rss.xml">RSS</a>
          <span class="sep" aria-hidden="true">·</span>
          <a href="/llms.txt">llms.txt</a>
        </div>
        <div class="footer-links">${socials}</div>
      </div>
      <div class="footer-meta">
        <span>© ${new Date().getUTCFullYear()} ${escapeHtml(config.name)}</span>
        <span class="sep" aria-hidden="true">·</span>
        <span>Typeset in Newsreader &amp; IBM Plex Mono · Built ${buildDate}</span>
      </div>
    </div>
  </footer>`;
}

function renderCommandPalette() {
  return `
  <div class="palette-backdrop" id="command-palette" hidden aria-hidden="true">
    <div class="palette-dialog" role="dialog" aria-modal="true" aria-label="Search and commands">
      <div class="palette-header">
        <svg class="icon-svg palette-search-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="5.75" stroke="currentColor" stroke-width="1.5"/>
          <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
        <input type="search" id="palette-input" class="palette-input" placeholder="Search essays, notes, books, or commands…" autocomplete="off" spellcheck="false" />
        <button type="button" class="palette-close" data-close-palette aria-label="Close search">Esc</button>
      </div>
      <ul class="palette-results" id="palette-results" role="listbox"></ul>
      <div class="palette-footer">
        <span><kbd>↑↓</kbd> navigate</span>
        <span><kbd>↵</kbd> open</span>
        <span><kbd>Esc</kbd> close</span>
      </div>
    </div>
  </div>
  <div class="hover-preview" id="hover-preview" role="tooltip" hidden></div>`;
}

export function renderNewsletterBlock(config) {
  if (!config.newsletter?.enabled) return "";
  const nl = config.newsletter;
  const hasSubstack = Boolean(nl.substackUrl && nl.substackUrl.trim());

  const formHtml = hasSubstack
    ? `<form class="newsletter-form" action="${escapeHtml(nl.substackUrl.replace(/\/$/, ""))}/api/v1/free" method="post" target="_blank">
         <label class="sr-only" for="nl-email">Email address</label>
         <input id="nl-email" name="email" type="email" required placeholder="${escapeHtml(nl.placeholder)}" autocomplete="email" />
         <button type="submit">${escapeHtml(nl.buttonLabel)}</button>
       </form>`
    : `<div class="newsletter-pending">
         <span class="mono-note">Substack integration ready — configure <code>newsletter.substackUrl</code> in <code>site.config.js</code>, or subscribe via <a href="/rss.xml">RSS</a>.</span>
       </div>`;

  return `
  <section class="newsletter-box" aria-labelledby="newsletter-heading">
    <div class="newsletter-copy">
      <h2 id="newsletter-heading" class="section-label">${escapeHtml(nl.heading)}</h2>
      <p>${escapeHtml(nl.description)}</p>
    </div>
    ${formHtml}
  </section>`;
}

export function renderBaseLayout({
  config,
  title,
  description,
  activePath = "/",
  bodyClass = "",
  content,
  buildDate,
  rawMarkdownUrl = "",
}) {
  const pageTitle = title ? `${title} — ${config.name}` : config.title;
  const metaDesc = description || config.description;

  return `<!DOCTYPE html>
<html lang="${escapeHtml(config.language || "en")}" data-theme="${escapeHtml(config.defaultTheme || "paper")}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeHtml(metaDesc)}" />
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(config.name)} — RSS" href="/rss.xml" />
  ${rawMarkdownUrl ? `<link rel="alternate" type="text/markdown" href="${escapeHtml(rawMarkdownUrl)}" />` : ""}
  <meta property="og:title" content="${escapeHtml(pageTitle)}" />
  <meta property="og:description" content="${escapeHtml(metaDesc)}" />
  <meta property="og:type" content="website" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:ital,wght@0,400;0,500;1,400&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400;1,6..72,500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/katex/katex.min.css" />
  <link rel="stylesheet" href="/styles/tokens.css" />
  <link rel="stylesheet" href="/styles/main.css" />
  <link rel="stylesheet" href="/styles/sidenotes.css" />
  <link rel="stylesheet" href="/styles/components.css" />
  <script>
    (function(){
      try {
        var saved = localStorage.getItem('site-theme');
        if (saved === 'ink' || saved === 'paper') {
          document.documentElement.setAttribute('data-theme', saved);
        }
      } catch (e) {}
    })();
  </script>
</head>
<body class="${escapeHtml(bodyClass)}"${rawMarkdownUrl ? ` data-markdown-url="${escapeHtml(rawMarkdownUrl)}"` : ""}>
  <a class="skip-link" href="#main-content">Skip to content</a>
  ${renderHeader(config, activePath)}
  <main id="main-content" class="site-main">
    ${content}
  </main>
  ${renderFooter(config, buildDate)}
  ${renderCommandPalette()}
  <script src="/scripts/site.js" defer></script>
</body>
</html>`;
}

export function renderHomePage({ config, introHtml, featuredEssays, recentEssays, recentNotes }) {
  const startHereHtml = featuredEssays.length
    ? `<section class="home-section start-here" aria-labelledby="start-here-heading">
        <div class="section-head">
          <h2 id="start-here-heading" class="section-label">Start Here</h2>
        </div>
        <ul class="featured-list">
          ${featuredEssays
            .map(
              (e) => `<li class="featured-item">
                <a href="${e.url}" class="featured-title internal-link" data-preview="${e.url}">${escapeHtml(e.title)}</a>
                ${e.summary ? `<p class="featured-summary">${escapeHtml(e.summary)}</p>` : ""}
              </li>`
            )
            .join("")}
        </ul>
      </section>`
    : "";

  const essaysLedger = recentEssays
    .map(
      (e) => `<li class="ledger-row">
        <a href="${e.url}" class="ledger-title internal-link" data-preview="${e.url}">${escapeHtml(e.title)}</a>
        <span class="ledger-dots" aria-hidden="true"></span>
        <time class="ledger-date" datetime="${formatDateISO(e.date)}">${formatDateISO(e.date)}</time>
      </li>`
    )
    .join("");

  const notesLedger = recentNotes
    .map(
      (n) => `<li class="ledger-row">
        <span class="ledger-title-group">
          ${renderStatusPill(n.status)}
          <a href="${n.url}" class="ledger-title internal-link" data-preview="${n.url}">${escapeHtml(n.title)}</a>
        </span>
        <span class="ledger-dots" aria-hidden="true"></span>
        <time class="ledger-date" datetime="${formatDateISO(n.updated || n.date)}">${formatDateISO(n.updated || n.date)}</time>
      </li>`
    )
    .join("");

  return `
  <div class="page-column">
    <section class="home-manifesto prose">
      ${introHtml}
    </section>

    ${startHereHtml}

    <section class="home-section" aria-labelledby="essays-heading">
      <div class="section-head">
        <h2 id="essays-heading" class="section-label">Essays</h2>
        <a href="/essays/" class="section-more">All essays →</a>
      </div>
      <ul class="ledger-list">${essaysLedger}</ul>
    </section>

    <section class="home-section" aria-labelledby="notes-heading">
      <div class="section-head">
        <h2 id="notes-heading" class="section-label">Digital Garden · Notes</h2>
        <a href="/notes/" class="section-more">All notes →</a>
      </div>
      <ul class="ledger-list">${notesLedger}</ul>
    </section>

    ${renderNewsletterBlock(config)}
  </div>`;
}

export function renderEssaysIndex({ essays }) {
  const rows = essays
    .map(
      (e) => `<article class="index-entry">
        <div class="index-entry-head">
          <h2 class="index-entry-title">
            <a href="${e.url}" class="internal-link" data-preview="${e.url}">${escapeHtml(e.title)}</a>
          </h2>
          <time class="index-entry-date" datetime="${formatDateISO(e.date)}">${formatDateISO(e.date)}</time>
        </div>
        ${e.summary ? `<p class="index-entry-summary">${escapeHtml(e.summary)}</p>` : ""}
        <div class="index-entry-meta">
          <span>${e.minutes} min read</span>
          ${e.certainty ? `<span class="sep">·</span><span>Certainty: ${escapeHtml(e.certainty)}</span>` : ""}
          ${e.tags?.length ? `<span class="sep">·</span><span>${e.tags.map((t) => `#${escapeHtml(t)}`).join(" ")}</span>` : ""}
        </div>
      </article>`
    )
    .join("");

  return `
  <div class="page-column">
    <header class="page-header">
      <h1>Essays</h1>
      <p class="page-lede">Long-form monographs and structured investigations. Sidenotes appear in the margin on wide displays and expand inline on mobile.</p>
    </header>
    <div class="index-list">${rows}</div>
  </div>`;
}

export function renderNotesIndex({ notes }) {
  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags || []))).sort();

  const items = notes
    .map(
      (n) => `<li class="note-row" data-status="${escapeHtml((n.status || "seed").toLowerCase())}" data-tags="${escapeHtml((n.tags || []).join(","))}">
        <div class="note-row-main">
          ${renderStatusPill(n.status || "seed")}
          <a href="${n.url}" class="note-row-title internal-link" data-preview="${n.url}">${escapeHtml(n.title)}</a>
        </div>
        <div class="note-row-meta">
          ${n.tags?.length ? `<span class="note-tags">${n.tags.map((t) => `#${escapeHtml(t)}`).join(" ")}</span>` : ""}
          <time datetime="${formatDateISO(n.updated || n.date)}">${formatDateISO(n.updated || n.date)}</time>
        </div>
      </li>`
    )
    .join("");

  return `
  <div class="page-column">
    <header class="page-header">
      <h1>Notes</h1>
      <p class="page-lede">A working digital garden of interlinked fragments, heuristics, and evolving ideas. Maturity progresses from <span class="mono-inline">◦ Seed</span> to <span class="mono-inline">◐ Evolving</span> to <span class="mono-inline">● Settled</span>.</p>
    </header>

    <div class="filter-bar" role="toolbar" aria-label="Filter notes by maturity">
      <button type="button" class="filter-pill is-active" data-filter-status="all">All (${notes.length})</button>
      <button type="button" class="filter-pill" data-filter-status="seed">◦ Seed</button>
      <button type="button" class="filter-pill" data-filter-status="evolving">◐ Evolving</button>
      <button type="button" class="filter-pill" data-filter-status="settled">● Settled</button>
    </div>

    ${
      allTags.length
        ? `<div class="tag-bar" role="toolbar" aria-label="Filter notes by topic">
            <button type="button" class="tag-pill is-active" data-filter-tag="all">All topics</button>
            ${allTags.map((t) => `<button type="button" class="tag-pill" data-filter-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join("")}
          </div>`
        : ""
    }

    <ul class="notes-list" id="notes-list">${items}</ul>
    <p class="empty-filter-msg" id="notes-empty" hidden>No notes match this filter combination.</p>
  </div>`;
}

function renderTocList(toc) {
  return `<ol class="toc-list">
    ${toc
      .map(
        (h) =>
          `<li class="toc-item toc-depth-${h.depth}"><a href="#${escapeHtml(h.id)}" data-toc-link="${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`
      )
      .join("")}
  </ol>`;
}

function renderBacklinks(backlinks) {
  if (!backlinks || backlinks.length === 0) return "";
  return `
  <section class="backlinks-section" aria-labelledby="backlinks-heading">
    <h2 id="backlinks-heading" class="section-label">Linked From</h2>
    <ul class="backlinks-list">
      ${backlinks
        .map(
          (b) => `<li>
            <a href="${b.url}" class="internal-link" data-preview="${b.url}">${escapeHtml(b.title)}</a>
            <span class="backlink-kind">${escapeHtml(b.collection)}</span>
          </li>`
        )
        .join("")}
    </ul>
  </section>`;
}

export function renderArticlePage({ doc, backlinks, config }) {
  const isEssay = doc.collection === "essay";
  const hasToc = doc.toc && doc.toc.length >= 2;
  const metaParts = [];

  if (doc.date) metaParts.push(`<span>Published <time datetime="${formatDateISO(doc.date)}">${formatDateEditorial(doc.date)}</time></span>`);
  if (doc.updated && formatDateISO(doc.updated) !== formatDateISO(doc.date)) {
    metaParts.push(`<span>Updated <time datetime="${formatDateISO(doc.updated)}">${formatDateEditorial(doc.updated)}</time></span>`);
  }
  metaParts.push(`<span>${doc.minutes} min read · ${doc.words.toLocaleString("en-US")} words</span>`);
  if (doc.certainty) metaParts.push(`<span>Certainty: ${escapeHtml(doc.certainty)}</span>`);

  const tagsHtml = doc.tags?.length
    ? `<div class="article-tags">${doc.tags.map((t) => `<span class="meta-tag">#${escapeHtml(t)}</span>`).join("")}</div>`
    : "";

  const desktopToc = hasToc
    ? `<aside class="toc-rail" aria-label="Table of contents">
        <div class="toc-sticky">
          <div class="toc-title">Contents</div>
          ${renderTocList(doc.toc)}
        </div>
      </aside>`
    : `<div class="toc-rail-empty" aria-hidden="true"></div>`;

  const mobileToc = hasToc
    ? `<details class="toc-mobile">
        <summary>Contents <span class="toc-count">(${doc.toc.length})</span></summary>
        ${renderTocList(doc.toc)}
      </details>`
    : "";

  return `
  <div class="monograph-shell${hasToc ? " has-toc" : ""}">
    ${desktopToc}
    <article class="monograph-article">
      <header class="article-header">
        <div class="article-kicker">
          <a href="${isEssay ? "/essays/" : "/notes/"}" class="kicker-back">← ${isEssay ? "Essays" : "Notes"}</a>
          ${renderStatusPill(doc.status || (isEssay ? "essay" : "seed"))}
        </div>
        <h1 class="article-title">${escapeHtml(doc.title)}</h1>
        ${doc.subtitle ? `<p class="article-subtitle">${escapeHtml(doc.subtitle)}</p>` : ""}
        <div class="article-meta">
          ${metaParts.join('<span class="sep" aria-hidden="true">·</span>')}
        </div>
        <div class="article-tools">
          ${tagsHtml}
          <div class="article-raw-actions">
            <button type="button" class="text-btn" data-copy-markdown="${escapeHtml(doc.rawUrl)}">Copy .md</button>
            <span class="sep" aria-hidden="true">·</span>
            <a href="${escapeHtml(doc.rawUrl)}" class="text-link">Raw</a>
          </div>
        </div>
      </header>

      ${mobileToc}

      <div class="prose${isEssay && doc.dropcap !== false ? " has-dropcap" : ""}">
        ${doc.html}
      </div>

      <hr class="ornament-rule" aria-hidden="true" />

      ${renderBacklinks(backlinks)}
      ${isEssay ? renderNewsletterBlock(config) : ""}
    </article>
  </div>`;
}

export function renderBookshelfPage({ introHtml, books }) {
  const shelves = Array.from(new Set(books.map((b) => b.shelf).filter(Boolean))).sort();

  const items = books
    .map(
      (b) => `<article class="book-entry" data-shelf="${escapeHtml(b.shelf || "General")}">
        <div class="book-head">
          <div class="book-title-wrap">
            <h2 class="book-title">${b.favorite ? '<span class="book-fav" title="Essential reading" aria-label="Essential">★ </span>' : ""}${escapeHtml(b.title)}</h2>
            <span class="book-author">by ${escapeHtml(b.author)}</span>
          </div>
          <div class="book-meta">
            ${b.shelf ? `<span class="book-shelf-tag">${escapeHtml(b.shelf)}</span>` : ""}
            ${b.yearRead ? `<span class="book-year">${escapeHtml(String(b.yearRead))}</span>` : ""}
          </div>
        </div>
        ${b.note ? `<p class="book-note">${escapeHtml(b.note)}</p>` : ""}
      </article>`
    )
    .join("");

  return `
  <div class="page-column">
    <header class="page-header">
      <h1>Bookshelf</h1>
      <div class="page-lede prose">${introHtml}</div>
    </header>

    ${
      shelves.length > 1
        ? `<div class="filter-bar" role="toolbar" aria-label="Filter books by shelf">
            <button type="button" class="filter-pill is-active" data-filter-shelf="all">All (${books.length})</button>
            ${shelves.map((s) => `<button type="button" class="filter-pill" data-filter-shelf="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join("")}
          </div>`
        : ""
    }

    <div class="books-list" id="books-list">${items}</div>
  </div>`;
}

export function renderSimplePage({ title, subtitle, updated, html }) {
  return `
  <div class="page-column">
    <header class="page-header">
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<p class="page-lede">${escapeHtml(subtitle)}</p>` : ""}
      ${updated ? `<p class="page-updated">Last updated <time datetime="${formatDateISO(updated)}">${formatDateEditorial(updated)}</time></p>` : ""}
    </header>
    <div class="prose">
      ${html}
    </div>
  </div>`;
}

export function renderNotFoundPage() {
  return `
  <div class="page-column not-found">
    <p class="mono-kicker">404 · Not Found</p>
    <h1>This page is not in the archive.</h1>
    <p class="page-lede">Return to the <a href="/">index</a>, browse <a href="/essays/">essays</a>, or press <kbd>⌘K</kbd> to search.</p>
  </div>`;
}
