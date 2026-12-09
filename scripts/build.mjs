import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import config from "../site.config.js";
import {
  renderMarkdown,
  stripMarkdown,
  computeReadingStats,
  slugify,
  escapeHtml,
} from "./markdown.mjs";
import {
  renderBaseLayout,
  renderHomePage,
  renderEssaysIndex,
  renderNotesIndex,
  renderProjectsPage,
  renderArticlePage,
  renderBookshelfPage,
  renderSimplePage,
  renderNotFoundPage,
  formatDateISO,
} from "./templates.mjs";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const SRC_DIR = path.join(ROOT, "src");
const DIST_DIR = path.join(ROOT, "dist");

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeOut(relPath, content) {
  const fullPath = path.join(DIST_DIR, relPath);
  ensureDir(path.dirname(fullPath));
  fs.writeFileSync(fullPath, content, "utf8");
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return;
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function loadCollection(dirName, collectionType) {
  const dir = path.join(CONTENT_DIR, dirName);
  if (!fs.existsSync(dir)) return [];

  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md") && !f.startsWith("_"));

  return files
    .map((file) => {
      const slug = file.replace(/\.md$/, "");
      const rawFile = fs.readFileSync(path.join(dir, file), "utf8");
      const { data, content } = matter(rawFile);
      if (data.draft === true) return null;

      const stats = computeReadingStats(content);
      const plainExcerpt =
        data.summary ||
        stripMarkdown(content).slice(0, 210).replace(/\s+\S*$/, "") + "…";

      return {
        slug,
        collection: collectionType,
        dirName,
        url: `/${dirName}/${slug}/`,
        rawUrl: `/${dirName}/${slug}.md`,
        title: data.title || slug,
        subtitle: data.subtitle || "",
        date: data.date ? new Date(data.date).toISOString() : "",
        updated: data.updated ? new Date(data.updated).toISOString() : "",
        status: data.status || (collectionType === "essay" ? "essay" : "seed"),
        certainty: data.certainty || "",
        featured: Boolean(data.featured || data.pinned),
        dropcap: data.dropcap !== false,
        tags: Array.isArray(data.tags) ? data.tags : [],
        summary: data.summary || "",
        excerpt: plainExcerpt,
        words: stats.words,
        minutes: stats.minutes,
        body: content,
        rawFile,
      };
    })
    .filter(Boolean)
    .sort((a, b) => {
      const da = new Date(a.updated || a.date || 0).getTime();
      const db = new Date(b.updated || b.date || 0).getTime();
      return db - da;
    });
}

function loadLogEntries(docIndex, backlinkMap) {
  const fullPath = path.join(CONTENT_DIR, "log.md");
  if (!fs.existsSync(fullPath)) return [];

  const raw = fs.readFileSync(fullPath, "utf8");
  const lines = raw.split(/\r?\n/);
  const rawEntries = [];
  let current = null;

  for (const line of lines) {
    const m = line.match(/^##\s+(\d{4}-\d{2}-\d{2})(?:\s+[—–-]\s+(.+))?\s*$/);
    if (m) {
      if (current) rawEntries.push(current);
      current = { dateStr: m[1], title: (m[2] || "").trim(), bodyLines: [] };
    } else if (current) {
      current.bodyLines.push(line);
    }
  }
  if (current) rawEntries.push(current);

  return rawEntries
    .map((entry, idx) => {
      const bodyMd = entry.bodyLines.join("\n").trim();
      if (!bodyMd && !entry.title) return null;
      const rendered = renderMarkdown(bodyMd, {
        docIndex,
        currentUrl: "/",
        pagePrefix: `log-${idx}`,
      });

      const entryId = `log-${entry.dateStr}-${idx}`;
      for (const targetUrl of rendered.outboundLinks) {
        if (!backlinkMap.has(targetUrl)) backlinkMap.set(targetUrl, []);
        backlinkMap.get(targetUrl).push({
          url: `/#${entryId}`,
          title: `Log (${entry.dateStr})`,
          collection: "Log",
        });
      }

      return {
        id: entryId,
        date: new Date(`${entry.dateStr}T12:00:00Z`).toISOString(),
        dateStr: entry.dateStr,
        title: entry.title,
        html: rendered.html,
        plain: stripMarkdown(bodyMd),
      };
    })
    .filter(Boolean);
}

function loadSinglePage(fileName) {
  const fullPath = path.join(CONTENT_DIR, fileName);
  if (!fs.existsSync(fullPath)) {
    return { data: {}, content: "" };
  }
  const raw = fs.readFileSync(fullPath, "utf8");
  return matter(raw);
}

function escapeXml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildRss(configObj, items) {
  const baseUrl = configObj.url.replace(/\/$/, "");
  const nowRfc = new Date().toUTCString();
  const entries = items
    .map((item) => {
      const pubDate = item.date ? new Date(item.date).toUTCString() : nowRfc;
      const link = `${baseUrl}${item.url}`;
      return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(item.summary || item.excerpt)}</description>
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(configObj.title)}</title>
    <link>${escapeXml(baseUrl)}/</link>
    <description>${escapeXml(configObj.description)}</description>
    <language>${escapeXml(configObj.language || "en")}</language>
    <lastBuildDate>${nowRfc}</lastBuildDate>
    <atom:link href="${escapeXml(baseUrl)}/rss.xml" rel="self" type="application/rss+xml" />
${entries}
  </channel>
</rss>
`;
}

function buildLlmsTxt(configObj, essays, notes, projects, books) {
  const baseUrl = configObj.url.replace(/\/$/, "");
  const lines = [
    `# ${configObj.name}`,
    "",
    `> ${configObj.description}`,
    "",
    "## Essays",
    ...essays.map(
      (e) =>
        `- [${e.title}](${baseUrl}${e.rawUrl}): ${e.summary || e.excerpt}`
    ),
    "",
    "## Notes",
    ...notes.map(
      (n) =>
        `- [${n.title}](${baseUrl}${n.rawUrl}) (${n.status}): ${n.summary || n.excerpt}`
    ),
    "",
    "## Projects",
    ...projects.map(
      (p) =>
        `- ${p.url ? `[${p.name}](${p.url})` : p.name}: ${p.description || ""}`
    ),
    "",
    "## Pages",
    `- [Projects](${baseUrl}/projects/): ${projects.length} listed projects`,
    `- [Bookshelf](${baseUrl}/bookshelf/): ${books.length} annotated books`,
    `- [Now](${baseUrl}/now/): Current focus and inquiries`,
    `- [Colophon](${baseUrl}/colophon/): Design philosophy and technical architecture`,
    `- [RSS Feed](${baseUrl}/rss.xml)`,
    "",
  ];
  return lines.join("\n");
}

function buildSitemap(configObj, urls) {
  const baseUrl = configObj.url.replace(/\/$/, "");
  const entries = urls
    .map((u) => `  <url><loc>${escapeXml(`${baseUrl}${u}`)}</loc></url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</urlset>
`;
}

export function buildSite() {
  const t0 = performance.now();
  const buildDate = formatDateISO(new Date());

  // 1. Clean output directory
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  ensureDir(DIST_DIR);

  // 2. Load collections & build lookup index for [[wikilinks]]
  const essays = loadCollection("essays", "essay");
  const notes = loadCollection("notes", "note");
  const allDocs = [...essays, ...notes];

  const docIndex = new Map();
  for (const doc of allDocs) {
    docIndex.set(doc.slug, doc);
    docIndex.set(doc.slug.toLowerCase(), doc);
    docIndex.set(slugify(doc.title), doc);
    docIndex.set(doc.title.toLowerCase(), doc);
    docIndex.set(doc.url, doc);
  }

  // 3. Render Markdown for all essays & notes and accumulate link graph
  const backlinkMap = new Map();
  const brokenLinks = [];

  for (const doc of allDocs) {
    const rendered = renderMarkdown(doc.body, {
      docIndex,
      currentUrl: doc.url,
      pagePrefix: `${doc.collection[0]}-${doc.slug}`,
    });
    doc.html = rendered.html;
    doc.toc = rendered.toc;
    doc.outboundLinks = rendered.outboundLinks;
    doc.sidenoteCount = rendered.sidenoteCount;

    if (rendered.brokenWikilinks.length) {
      for (const b of rendered.brokenWikilinks) {
        brokenLinks.push({ from: doc.url, target: b });
      }
    }

    for (const targetUrl of rendered.outboundLinks) {
      if (!backlinkMap.has(targetUrl)) backlinkMap.set(targetUrl, []);
      backlinkMap.get(targetUrl).push({
        url: doc.url,
        title: doc.title,
        collection: doc.collection === "essay" ? "Essay" : "Note",
      });
    }
  }

  // 4. Load standalone pages, log entries, projects & bookshelf
  const homePage = loadSinglePage("home.md");
  const nowPage = loadSinglePage("now.md");
  const colophonPage = loadSinglePage("colophon.md");
  const logEntries = loadLogEntries(docIndex, backlinkMap);
  const projectsIntro = loadSinglePage("projects.md");
  const projectsPath = path.join(CONTENT_DIR, "projects.json");
  const projects = fs.existsSync(projectsPath)
    ? JSON.parse(fs.readFileSync(projectsPath, "utf8"))
    : [];
  const bookshelfIntro = loadSinglePage("bookshelf.md");
  const booksPath = path.join(CONTENT_DIR, "bookshelf.json");
  const books = fs.existsSync(booksPath)
    ? JSON.parse(fs.readFileSync(booksPath, "utf8"))
    : [];

  const homeHtml = renderMarkdown(homePage.content, { docIndex, currentUrl: "/", pagePrefix: "home" }).html;
  const nowHtml = renderMarkdown(nowPage.content, { docIndex, currentUrl: "/now/", pagePrefix: "now" }).html;
  const colophonHtml = renderMarkdown(colophonPage.content, { docIndex, currentUrl: "/colophon/", pagePrefix: "colophon" }).html;
  const projectsIntroHtml = renderMarkdown(projectsIntro.content, { docIndex, currentUrl: "/projects/", pagePrefix: "projects" }).html;
  const bookshelfIntroHtml = renderMarkdown(bookshelfIntro.content, { docIndex, currentUrl: "/bookshelf/", pagePrefix: "books" }).html;

  // 5. Assemble Pinned items + Unified Reverse-Chronological Home Log
  const pinnedItems = [
    ...essays
      .filter((e) => e.featured)
      .map((e) => ({
        title: e.title,
        url: e.url,
        summary: e.summary,
        kind: "essay",
        internal: true,
      })),
    ...notes
      .filter((n) => n.featured)
      .map((n) => ({
        title: n.title,
        url: n.url,
        summary: n.summary,
        kind: "note",
        internal: true,
      })),
    ...projects
      .filter((p) => p.pinned)
      .map((p) => ({
        title: p.name,
        url: p.url || "/projects/",
        summary: p.description,
        kind: "project",
        internal: !p.url,
      })),
  ];

  const unifiedLog = [
    ...essays.map((e) => ({
      kind: "essay",
      date: e.date,
      title: e.title,
      url: e.url,
      summary: e.summary,
      internal: true,
    })),
    ...notes.map((n) => ({
      kind: "note",
      date: n.updated || n.date,
      title: n.title,
      url: n.url,
      status: n.status,
      internal: true,
    })),
    ...projects
      .filter((p) => p.date || p.year)
      .map((p) => ({
        kind: "project",
        date: p.date
          ? new Date(`${p.date}T09:00:00Z`).toISOString()
          : new Date(`${p.year}-01-01T00:00:00Z`).toISOString(),
        title: p.name,
        url: p.url || "/projects/",
        summary: p.description,
        internal: !p.url,
      })),
    ...logEntries.map((l) => ({
      kind: "log",
      id: l.id,
      date: l.date,
      title: l.title,
      html: l.html,
    })),
  ].sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());

  writeOut(
    "index.html",
    renderBaseLayout({
      config,
      title: "",
      description: config.description,
      activePath: "/",
      bodyClass: "page-home",
      buildDate,
      content: renderHomePage({
        config,
        introHtml: homeHtml,
        pinnedItems,
        unifiedLog,
      }),
    })
  );

  writeOut(
    "essays/index.html",
    renderBaseLayout({
      config,
      title: "Essays",
      description: `Long-form essays by ${config.name}.`,
      activePath: "/essays/",
      bodyClass: "page-essays-index",
      buildDate,
      content: renderEssaysIndex({ essays }),
    })
  );

  writeOut(
    "notes/index.html",
    renderBaseLayout({
      config,
      title: "Notes",
      description: `Digital garden and working notes by ${config.name}.`,
      activePath: "/notes/",
      bodyClass: "page-notes-index",
      buildDate,
      content: renderNotesIndex({ notes }),
    })
  );

  for (const doc of allDocs) {
    const backlinks = backlinkMap.get(doc.url) || [];
    writeOut(
      `${doc.dirName}/${doc.slug}/index.html`,
      renderBaseLayout({
        config,
        title: doc.title,
        description: doc.summary || doc.excerpt,
        activePath: `/${doc.dirName}/`,
        bodyClass: `page-article page-${doc.collection}`,
        buildDate,
        rawMarkdownUrl: doc.rawUrl,
        content: renderArticlePage({ doc, backlinks, config }),
      })
    );
    // Emit raw Markdown alongside the rendered HTML
    writeOut(`${doc.dirName}/${doc.slug}.md`, doc.rawFile);
  }

  writeOut(
    "projects/index.html",
    renderBaseLayout({
      config,
      title: "Projects",
      description: `Selected projects by ${config.name}.`,
      activePath: "/projects/",
      bodyClass: "page-projects",
      buildDate,
      content: renderProjectsPage({ introHtml: projectsIntroHtml, projects }),
    })
  );

  writeOut(
    "bookshelf/index.html",
    renderBaseLayout({
      config,
      title: "Bookshelf",
      description: `Annotated reading list by ${config.name}.`,
      activePath: "/bookshelf/",
      bodyClass: "page-bookshelf",
      buildDate,
      content: renderBookshelfPage({ introHtml: bookshelfIntroHtml, books }),
    })
  );

  writeOut(
    "now/index.html",
    renderBaseLayout({
      config,
      title: nowPage.data.title || "Now",
      description: nowPage.data.subtitle || "What I am focused on right now.",
      activePath: "/now/",
      bodyClass: "page-simple",
      buildDate,
      content: renderSimplePage({
        title: nowPage.data.title || "Now",
        subtitle: nowPage.data.subtitle || "",
        updated: nowPage.data.updated || "",
        html: nowHtml,
      }),
    })
  );

  writeOut(
    "colophon/index.html",
    renderBaseLayout({
      config,
      title: colophonPage.data.title || "Colophon",
      description: colophonPage.data.subtitle || "Typography, architecture, and craft.",
      activePath: "/colophon/",
      bodyClass: "page-simple",
      buildDate,
      content: renderSimplePage({
        title: colophonPage.data.title || "Colophon",
        subtitle: colophonPage.data.subtitle || "",
        updated: colophonPage.data.updated || "",
        html: colophonHtml,
      }),
    })
  );

  writeOut(
    "404.html",
    renderBaseLayout({
      config,
      title: "Not Found",
      description: "Page not found.",
      activePath: "",
      bodyClass: "page-404",
      buildDate,
      content: renderNotFoundPage(),
    })
  );

  // 6. Generate previews.json (for Gwern-style hover cards)
  const previews = {};
  for (const doc of allDocs) {
    previews[doc.url] = {
      title: doc.title,
      kind: doc.collection === "essay" ? "Essay" : "Note",
      status: doc.status,
      date: formatDateISO(doc.updated || doc.date),
      excerpt: doc.summary || doc.excerpt,
      minutes: doc.minutes,
    };
  }
  writeOut("previews.json", JSON.stringify(previews, null, 2));

  // 7. Generate search.json (for Command Palette)
  const searchEntries = [
    ...essays.map((e) => ({
      title: e.title,
      url: e.url,
      kind: "Essay",
      date: formatDateISO(e.date),
      tags: e.tags,
      excerpt: e.summary || e.excerpt,
    })),
    ...notes.map((n) => ({
      title: n.title,
      url: n.url,
      kind: "Note",
      status: n.status,
      date: formatDateISO(n.updated || n.date),
      tags: n.tags,
      excerpt: n.summary || n.excerpt,
    })),
    ...projects.map((p) => ({
      title: p.name,
      url: p.url || "/projects/",
      kind: "Project",
      date: p.year ? String(p.year) : "",
      tags: p.status ? [p.status] : [],
      excerpt: p.description || "",
    })),
    ...books.map((b) => ({
      title: `${b.title} — ${b.author}`,
      url: "/bookshelf/",
      kind: "Book",
      date: b.yearRead ? String(b.yearRead) : "",
      tags: b.shelf ? [b.shelf] : [],
      excerpt: b.note || "",
    })),
  ];
  writeOut("search.json", JSON.stringify(searchEntries));

  // 8. Feeds & machine-readable index
  const feedItems = [...allDocs].sort(
    (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
  );
  writeOut("rss.xml", buildRss(config, feedItems));
  writeOut("llms.txt", buildLlmsTxt(config, essays, notes, projects, books));
  writeOut(".nojekyll", "");
  writeOut(
    "sitemap.xml",
    buildSitemap(config, [
      "/",
      "/essays/",
      "/notes/",
      "/projects/",
      "/bookshelf/",
      "/now/",
      "/colophon/",
      ...allDocs.map((d) => d.url),
    ])
  );

  // 9. Copy static styles, scripts, and self-hosted KaTeX CSS/fonts
  copyDirRecursive(path.join(SRC_DIR, "styles"), path.join(DIST_DIR, "styles"));
  copyDirRecursive(path.join(SRC_DIR, "scripts"), path.join(DIST_DIR, "scripts"));
  copyDirRecursive(path.join(SRC_DIR, "assets"), path.join(DIST_DIR, "assets"));

  const katexDist = path.join(ROOT, "node_modules", "katex", "dist");
  if (fs.existsSync(katexDist)) {
    const katexTarget = path.join(DIST_DIR, "assets", "katex");
    ensureDir(katexTarget);
    fs.copyFileSync(
      path.join(katexDist, "katex.min.css"),
      path.join(katexTarget, "katex.min.css")
    );
    copyDirRecursive(
      path.join(katexDist, "fonts"),
      path.join(katexTarget, "fonts")
    );
  }

  const elapsed = Math.round(performance.now() - t0);
  console.log(
    `Built site in ${elapsed}ms: ${essays.length} essays, ${notes.length} notes, ${logEntries.length} log entries, ${projects.length} projects, ${books.length} books.`
  );
  if (brokenLinks.length) {
    console.warn("Broken [[wikilinks]] detected:", brokenLinks);
  }
  return { essays, notes, logEntries, projects, books, brokenLinks };
}

// Run when executed directly
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  buildSite();
}
