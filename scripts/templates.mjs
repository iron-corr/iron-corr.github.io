import { escapeHtml } from "./markdown.mjs";

const STATUS_META = {
  seed: { glyph: "◦", label: "seed", description: "Early fragment or working hypothesis" },
  evolving: { glyph: "◐", label: "evolving", description: "Actively refined note" },
  settled: { glyph: "●", label: "settled", description: "Mature, durable synthesis" },
  essay: { glyph: "", label: "essay", description: "Long-form essay" },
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

function renderStatusGlyph(status) {
  if (!status) return "";
  const key = String(status).toLowerCase();
  const info = STATUS_META[key];
  if (!info || !info.glyph) return "";
  return `<span class="status-glyph" title="${escapeHtml(info.label)}: ${escapeHtml(info.description)}" aria-label="${escapeHtml(info.label)}">${info.glyph}</span>`;
}

const FLEUR_DE_LIS_SVG = `<svg class="brand-lys" viewBox="0 0 64 64" width="16" height="16" fill="currentColor" aria-hidden="true">
  <path d="M32 5C28.2 12.2 24.4 20.6 25.8 34.5H38.2C39.6 20.6 35.8 12.2 32 5Z"/>
  <path d="M24.6 34.5C22.4 24.5 16.4 17.5 10.6 20.4C6.5 22.4 6.8 29.2 12.2 31.4C14.8 32.4 17.1 30.8 16.4 28.4C15.9 26.8 14.1 26.7 13.5 27.9C11.9 27.1 11.9 24.6 14 24.1C17.4 23.3 19.6 28.4 20.4 34.5H24.6Z"/>
  <path d="M39.4 34.5C41.6 24.5 47.6 17.5 53.4 20.4C57.5 22.4 57.2 29.2 51.8 31.4C49.2 32.4 46.9 30.8 47.6 28.4C48.1 26.8 49.9 26.7 50.5 27.9C52.1 27.1 52.1 24.6 50 24.1C46.6 23.3 44.4 28.4 43.6 34.5H39.4Z"/>
  <rect x="17" y="36.2" width="30" height="4.4" rx="2.2"/>
  <path d="M27.4 42.2H36.6C35.8 49.4 34.2 54.4 32 59C29.8 54.4 28.2 49.4 27.4 42.2Z"/>
  <path d="M25.6 42.2H21.2C20.5 47.4 18.2 50.8 14.8 51.6C17.6 54.2 22.4 52.8 24.8 47.4C25.3 45.9 25.5 44.1 25.6 42.2Z"/>
  <path d="M38.4 42.2H42.8C43.5 47.4 45.8 50.8 49.2 51.6C46.4 54.2 41.6 52.8 39.2 47.4C38.7 45.9 38.5 44.1 38.4 42.2Z"/>
</svg>`;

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
        ${FLEUR_DE_LIS_SVG}
        <span>${escapeHtml(config.name)}</span>
      </a>
      <nav class="site-nav" aria-label="Primary navigation">
        <div class="nav-links">${navLinks}</div>
        <div class="nav-actions">
          <button type="button" class="icon-btn search-trigger" data-open-palette aria-label="Search site" title="Search (⌘K or /)">
            <svg class="icon-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <circle cx="9" cy="9" r="5.75" stroke="currentColor" stroke-width="1.5"/>
              <path d="M13.5 13.5L17 17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
            </svg>
          </button>
          <button type="button" class="icon-btn theme-toggle" data-toggle-theme aria-label="Toggle light / dark theme" title="Toggle theme">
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
    .join('<span class="sep" aria-hidden="true">/</span>');

  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-row">
        <div class="footer-links">
          <a href="/colophon/">Colophon</a>
          <span class="sep" aria-hidden="true">/</span>
          <a href="/rss.xml">RSS</a>
          <span class="sep" aria-hidden="true">/</span>
          <a href="/llms.txt">llms.txt</a>
        </div>
        <div class="footer-links">${socials}</div>
      </div>
      <div class="footer-meta">
        <span>© ${new Date().getUTCFullYear()} ${escapeHtml(config.name)}</span>
        <span class="sep" aria-hidden="true">·</span>
        <span>Updated ${buildDate}</span>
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
        <input type="search" id="palette-input" class="palette-input" placeholder="Search essays, notes, projects, books…" autocomplete="off" spellcheck="false" />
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
  <div class="hover-preview" id="hover-preview" role="tooltip" hidden></div>
  <div class="lightbox-backdrop" id="image-lightbox" hidden aria-hidden="true">
    <figure class="lightbox-figure" role="dialog" aria-modal="true" aria-label="Image preview">
      <img id="lightbox-img" src="" alt="" />
      <figcaption id="lightbox-caption"></figcaption>
    </figure>
  </div>`;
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
    : `<p class="newsletter-pending">Subscribe via <a href="/rss.xml">RSS</a> — email delivery via Substack can be connected anytime in <code>site.config.js</code>.</p>`;

  return `
  <section class="newsletter-strip" aria-labelledby="newsletter-heading">
    <h2 id="newsletter-heading" class="section-heading">${escapeHtml(nl.heading)}</h2>
    ${hasSubstack ? `<p class="newsletter-desc">${escapeHtml(nl.description)}</p>` : ""}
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
  <link rel="icon" type="image/svg+xml" href="/assets/favicon.svg" />
  <link rel="stylesheet" href="/styles/fonts.css" />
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

function formatMonthYear(dateInput) {
  if (!dateInput) return "Undated";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "Undated";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

function formatShortMonthDay(dateInput) {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

export function renderHomePage({
  config,
  introHtml,
  pinnedItems = [],
  unifiedLog = [],
}) {
  const nl = config.newsletter;
  const hasSubstack = Boolean(nl?.enabled && nl.substackUrl && nl.substackUrl.trim());
  const topSubscribeHtml = nl?.enabled
    ? `<div class="home-subscribe">
        ${
          hasSubstack
            ? `<form class="newsletter-form newsletter-form-inline" action="${escapeHtml(nl.substackUrl.replace(/\/$/, ""))}/api/v1/free" method="post" target="_blank">
                 <label class="sr-only" for="home-nl-email">Email address</label>
                 <input id="home-nl-email" name="email" type="email" required placeholder="${escapeHtml(nl.placeholder)}" autocomplete="email" />
                 <button type="submit">${escapeHtml(nl.buttonLabel)}</button>
               </form>`
            : `<p class="home-subscribe-note">Follow via <a href="/rss.xml">RSS</a> · Substack email subscription ready in <code>site.config.js</code>.</p>`
        }
      </div>`
    : "";

  const pinnedHtml = pinnedItems.length
    ? `<section class="home-section home-pinned" aria-labelledby="pinned-heading">
        <h2 id="pinned-heading" class="section-heading">Pinned</h2>
        <ul class="plain-list">
          ${pinnedItems
            .map((item) => {
              const linkAttrs = item.internal
                ? `class="internal-link" data-preview="${escapeHtml(item.url)}"`
                : `target="_blank" rel="noopener noreferrer"`;
              return `<li class="pinned-item">
                <a href="${escapeHtml(item.url)}" ${linkAttrs}>${escapeHtml(item.title)}</a>${item.summary ? `<span class="inline-desc"> — ${escapeHtml(item.summary)}</span>` : ""}
              </li>`;
            })
            .join("")}
        </ul>
      </section>`
    : "";

  // Group unified log entries by Month + Year
  const groups = [];
  const groupMap = new Map();
  for (const item of unifiedLog) {
    const label = formatMonthYear(item.date);
    if (!groupMap.has(label)) {
      const g = { label, items: [] };
      groupMap.set(label, g);
      groups.push(g);
    }
    groupMap.get(label).items.push(item);
  }

  const groupsHtml = groups
    .map(
      (g) => `<div class="log-group" data-log-group>
        <h3 class="log-month">${escapeHtml(g.label)}</h3>
        <ul class="log-entries">
          ${g.items
            .map((item) => {
              const shortDate = formatShortMonthDay(item.date);
              const isoDate = formatDateISO(item.date);

              if (item.kind === "log") {
                return `<li class="log-row log-row-entry" id="${escapeHtml(item.id)}" data-log-kind="log">
                  <time class="log-date" datetime="${isoDate}">${escapeHtml(shortDate)}</time>
                  <div class="log-content">
                    ${item.title ? `<div class="log-entry-title">${escapeHtml(item.title)}</div>` : ""}
                    <div class="log-entry-body prose">${item.html}</div>
                  </div>
                  <span class="log-kind">log</span>
                </li>`;
              }

              const linkAttrs = item.internal
                ? `class="log-link internal-link" data-preview="${escapeHtml(item.url)}"`
                : `class="log-link" target="_blank" rel="noopener noreferrer"`;

              return `<li class="log-row" data-log-kind="${escapeHtml(item.kind)}">
                <time class="log-date" datetime="${isoDate}">${escapeHtml(shortDate)}</time>
                <div class="log-content">
                  <a href="${escapeHtml(item.url)}" ${linkAttrs}>${escapeHtml(item.title)}</a>${item.status ? ` ${renderStatusGlyph(item.status)}` : ""}
                  ${item.kind === "project" && item.summary ? `<span class="inline-desc"> — ${escapeHtml(item.summary)}</span>` : ""}
                </div>
                <span class="log-kind">${escapeHtml(item.kind)}</span>
              </li>`;
            })
            .join("")}
        </ul>
      </div>`
    )
    .join("");

  return `
  <div class="page-column">
    <section class="home-manifesto prose">
      ${introHtml}
      ${topSubscribeHtml}
    </section>

    ${pinnedHtml}

    <section class="home-section home-log" aria-labelledby="log-heading">
      <div class="log-header">
        <h2 id="log-heading" class="section-heading">Log</h2>
        <div class="filter-bar log-filters" role="toolbar" aria-label="Filter home log">
          <button type="button" class="filter-link is-active" data-filter-log="all">All</button>
          <button type="button" class="filter-link" data-filter-log="essay">Essays</button>
          <button type="button" class="filter-link" data-filter-log="note">Notes</button>
          <button type="button" class="filter-link" data-filter-log="log">Log</button>
          <button type="button" class="filter-link" data-filter-log="project">Projects</button>
        </div>
      </div>

      <div class="log-stream" id="home-log-stream">
        ${groupsHtml}
      </div>
      <p class="empty-filter-msg" id="home-log-empty" hidden>No entries in this category yet.</p>
    </section>
  </div>`;
}

export function renderEssaysIndex({ essays }) {
  const rows = essays
    .map(
      (e) => `<article class="index-entry">
        <div class="index-entry-head">
          <time class="index-entry-date" datetime="${formatDateISO(e.date)}">${formatDateISO(e.date)}</time>
          <h2 class="index-entry-title">
            <a href="${e.url}" class="internal-link" data-preview="${e.url}">${escapeHtml(e.title)}</a>
          </h2>
        </div>
        ${e.summary ? `<p class="index-entry-summary">${escapeHtml(e.summary)}</p>` : ""}
      </article>`
    )
    .join("");

  return `
  <div class="page-column">
    <header class="page-header">
      <h1>Essays</h1>
      <p class="page-lede">Long-form writing and structured investigations.</p>
    </header>
    <div class="index-list">${rows}</div>
  </div>`;
}

export function renderNotesIndex({ notes }) {
  const allTags = Array.from(new Set(notes.flatMap((n) => n.tags || []))).sort();

  const items = notes
    .map(
      (n) => `<li class="note-row" data-status="${escapeHtml((n.status || "seed").toLowerCase())}" data-tags="${escapeHtml((n.tags || []).join(","))}">
        <time class="ledger-date" datetime="${formatDateISO(n.updated || n.date)}">${formatDateISO(n.updated || n.date)}</time>
        <div class="note-row-main">
          <a href="${n.url}" class="note-row-title internal-link" data-preview="${n.url}">${escapeHtml(n.title)}</a>
          ${renderStatusGlyph(n.status || "seed")}
          ${n.tags?.length ? `<span class="note-tags">${n.tags.map((t) => `#${escapeHtml(t)}`).join(" ")}</span>` : ""}
        </div>
      </li>`
    )
    .join("");

  return `
  <div class="page-column">
    <header class="page-header">
      <h1>Notes</h1>
      <p class="page-lede">Working notes and interlinked fragments. Maturity: <span class="mono-quiet">◦ seed</span>, <span class="mono-quiet">◐ evolving</span>, <span class="mono-quiet">● settled</span>.</p>
    </header>

    <div class="filter-bar" role="toolbar" aria-label="Filter notes by maturity">
      <button type="button" class="filter-link is-active" data-filter-status="all">All (${notes.length})</button>
      <button type="button" class="filter-link" data-filter-status="seed">◦ Seed</button>
      <button type="button" class="filter-link" data-filter-status="evolving">◐ Evolving</button>
      <button type="button" class="filter-link" data-filter-status="settled">● Settled</button>
    </div>

    ${
      allTags.length
        ? `<div class="tag-bar" role="toolbar" aria-label="Filter notes by topic">
            <button type="button" class="filter-link is-active" data-filter-tag="all">All topics</button>
            ${allTags.map((t) => `<button type="button" class="filter-link" data-filter-tag="${escapeHtml(t)}">#${escapeHtml(t)}</button>`).join("")}
          </div>`
        : ""
    }

    <ul class="notes-list" id="notes-list">${items}</ul>
    <p class="empty-filter-msg" id="notes-empty" hidden>No notes match this filter.</p>
  </div>`;
}

export function renderProjectsPage({ introHtml, projects }) {
  const items = projects
    .map((p) => {
      const titleHtml = p.url
        ? `<a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.name)}</a>`
        : escapeHtml(p.name);
      return `<article class="project-entry">
        <div class="project-head">
          <h2 class="project-title">${titleHtml}</h2>
          <span class="project-meta">${p.year ? escapeHtml(String(p.year)) : ""}${p.status ? ` · ${escapeHtml(p.status)}` : ""}</span>
        </div>
        ${p.description ? `<p class="project-desc">${escapeHtml(p.description)}</p>` : ""}
      </article>`;
    })
    .join("");

  return `
  <div class="page-column">
    <header class="page-header">
      <h1>Projects</h1>
      <div class="page-lede prose">${introHtml}</div>
    </header>
    <div class="projects-list">${items}</div>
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
    <h2 id="backlinks-heading" class="section-heading">Linked From</h2>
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

  if (doc.date) metaParts.push(`<time datetime="${formatDateISO(doc.date)}">${formatDateEditorial(doc.date)}</time>`);
  if (doc.updated && formatDateISO(doc.updated) !== formatDateISO(doc.date)) {
    metaParts.push(`Updated <time datetime="${formatDateISO(doc.updated)}">${formatDateEditorial(doc.updated)}</time>`);
  }
  metaParts.push(`${doc.minutes} min`);
  if (!isEssay && doc.status) {
    const info = STATUS_META[String(doc.status).toLowerCase()];
    metaParts.push(`${info?.glyph ? `${info.glyph} ` : ""}${escapeHtml(doc.status)}`);
  }
  if (doc.certainty) metaParts.push(`certainty: ${escapeHtml(doc.certainty)}`);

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
        <h1 class="article-title">${escapeHtml(doc.title)}</h1>
        ${doc.subtitle ? `<p class="article-subtitle">${escapeHtml(doc.subtitle)}</p>` : ""}
        <div class="article-meta-line">
          <span class="article-meta">${metaParts.join('<span class="sep" aria-hidden="true">·</span>')}</span>
          <span class="article-raw-actions">
            <button type="button" class="text-btn" data-copy-markdown="${escapeHtml(doc.rawUrl)}">Copy .md</button>
            <span class="sep" aria-hidden="true">/</span>
            <a href="${escapeHtml(doc.rawUrl)}" class="text-link">Raw</a>
          </span>
        </div>
      </header>

      ${mobileToc}

      <div class="prose">
        ${doc.html}
      </div>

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
            <h2 class="book-title">${b.favorite ? '<span class="book-fav" title="Essential reading" aria-label="Essential">* </span>' : ""}${escapeHtml(b.title)}</h2>
            <span class="book-author">— ${escapeHtml(b.author)}</span>
          </div>
          <span class="book-meta">${b.shelf ? escapeHtml(b.shelf) : ""}${b.yearRead ? ` · ${escapeHtml(String(b.yearRead))}` : ""}</span>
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
            <button type="button" class="filter-link is-active" data-filter-shelf="all">All (${books.length})</button>
            ${shelves.map((s) => `<button type="button" class="filter-link" data-filter-shelf="${escapeHtml(s)}">${escapeHtml(s)}</button>`).join("")}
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
      ${updated ? `<p class="page-updated">Updated <time datetime="${formatDateISO(updated)}">${formatDateEditorial(updated)}</time></p>` : ""}
    </header>
    <div class="prose">
      ${html}
    </div>
  </div>`;
}

export function renderNotFoundPage() {
  return `
  <div class="page-column not-found">
    <p class="mono-kicker">404</p>
    <h1>Page not found.</h1>
    <p class="page-lede">Return to the <a href="/">index</a>, browse <a href="/essays/">essays</a>, or press <kbd>/</kbd> to search.</p>
  </div>`;
}
