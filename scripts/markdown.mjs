import { Marked } from "marked";
import katex from "katex";
import hljs from "highlight.js";

/**
 * Escapes HTML special characters for safe attribute / text rendering.
 */
export function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Creates a URL-safe slug from heading text.
 */
export function slugify(text = "") {
  return String(text)
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Strips Markdown formatting to produce clean plain-text excerpts for hover previews & search.
 */
export function stripMarkdown(md = "") {
  return md
    .replace(/^\[\^[^\]]+\]:.*(?:\n(?:[ \t]+.*))*/gm, "")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\$\$[\s\S]*?\$\$/g, " [math] ")
    .replace(/\$([^$\n]+?)\$/g, "$1")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~`>]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Computes word count and reading time in minutes.
 */
export function computeReadingStats(md = "") {
  const plain = stripMarkdown(md);
  const words = plain ? plain.split(/\s+/).filter(Boolean).length : 0;
  const minutes = Math.max(1, Math.round(words / 220));
  return { words, minutes };
}

/**
 * Extracts footnote / sidenote definitions from Markdown source.
 * Supports:
 *   [^1]: Sidenote text (numbered)
 *   [^*label]: Margin note text (unnumbered)
 */
function extractFootnoteDefs(src) {
  const defs = new Map();
  const lines = src.split(/\r?\n/);
  const kept = [];

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^\[\^([^\]]+)\]:\s*(.*)$/);
    if (match) {
      const id = match[1].trim();
      const parts = [match[2]];
      while (i + 1 < lines.length && /^(?: {2,}|\t)/.test(lines[i + 1])) {
        i++;
        parts.push(lines[i].replace(/^(?: {2,4}|\t)/, ""));
      }
      defs.set(id, parts.join("\n").trim());
    } else {
      kept.push(lines[i]);
    }
  }

  return { body: kept.join("\n"), defs };
}

/**
 * Renders Markdown to scholarly HTML with Tufte sidenotes, KaTeX math,
 * [[wikilinks]], syntax highlighting, TOC extraction, and outbound link tracking.
 */
export function renderMarkdown(source, { docIndex = new Map(), currentUrl = "", pagePrefix = "p" } = {}) {
  const outboundLinks = new Set();
  const brokenWikilinks = [];
  const toc = [];
  const usedHeadingIds = new Map();
  const tokens = [];

  const stash = (html) => {
    const key = `@@TOKEN_${tokens.length}@@`;
    tokens.push(html);
    return key;
  };

  // Helper to resolve [[slug]] or [[slug|Label]]
  const resolveWikilinks = (text) =>
    text.replace(/\[\[([^\]]+)\]\]/g, (_match, raw) => {
      const [rawTarget, rawLabel] = raw.split("|").map((s) => s.trim());
      const lookupKey = slugify(rawTarget);
      const target =
        docIndex.get(rawTarget) ||
        docIndex.get(rawTarget.toLowerCase()) ||
        docIndex.get(lookupKey);

      if (!target) {
        brokenWikilinks.push(rawTarget);
        return `<span class="broken-wikilink" title="Unresolved note: ${escapeHtml(rawTarget)}">${escapeHtml(rawLabel || rawTarget)}</span>`;
      }

      if (target.url !== currentUrl) {
        outboundLinks.add(target.url);
      }

      const label = rawLabel || target.title;
      return `<a href="${target.url}" class="internal-link" data-preview="${target.url}">${escapeHtml(label)}</a>`;
    });

  // Helper to render inline KaTeX math safely
  const renderMath = (text) => {
    // 1. Display math $$...$$
    let out = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr) => {
      const rendered = katex.renderToString(expr.trim(), {
        displayMode: true,
        throwOnError: false,
      });
      return stash(`<div class="math-block" role="math">${rendered}</div>`);
    });

    // 2. Inline math $...$ (avoid matching currency like $100)
    out = out.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_m, expr) => {
      const rendered = katex.renderToString(expr.trim(), {
        displayMode: false,
        throwOnError: false,
      });
      return stash(`<span class="math-inline">${rendered}</span>`);
    });

    return out;
  };

  // 1. Extract footnote definitions outside fenced code blocks
  const codeBlocks = [];
  let text = source.replace(/```[\s\S]*?```/g, (block) => {
    const key = `@@FENCE_${codeBlocks.length}@@`;
    codeBlocks.push(block);
    return key;
  });

  const { body, defs } = extractFootnoteDefs(text);
  text = body;

  // Protect inline code spans before math / wikilinks / sidenotes
  const inlineCodes = [];
  text = text.replace(/`[^`\n]+`/g, (span) => {
    const key = `@@INLINECODE_${inlineCodes.length}@@`;
    inlineCodes.push(span);
    return key;
  });

  // 2. Render math
  text = renderMath(text);

  // 3. Resolve [[wikilinks]]
  text = resolveWikilinks(text);

  // Inline parser for sidenote contents
  const inlineMarked = new Marked({ gfm: true, breaks: false });

  // 4. Replace sidenote / marginnote references [^id]
  let snCounter = 0;
  let mnCounter = 0;
  text = text.replace(/\[\^([^\]]+)\]/g, (full, rawId) => {
    const id = rawId.trim();
    if (!defs.has(id)) return full;

    let noteMd = defs.get(id);
    // Support math & wikilinks inside sidenotes too
    noteMd = renderMath(noteMd);
    noteMd = resolveWikilinks(noteMd);
    let noteHtml = inlineMarked.parseInline(noteMd);
    // Restore any stashed math inside sidenotes
    noteHtml = noteHtml.replace(/@@TOKEN_(\d+)@@/g, (_m, idx) => tokens[Number(idx)]);

    // Also track regular internal markdown links inside sidenotes
    const hrefRe = /href="(\/(?:essays|notes)\/[^"#]+)"/g;
    let hm;
    while ((hm = hrefRe.exec(noteHtml)) !== null) {
      if (hm[1] !== currentUrl) outboundLinks.add(hm[1]);
    }

    const isMarginNote = id.startsWith("*") || id.startsWith("mn-");
    if (isMarginNote) {
      mnCounter++;
      const domId = `${pagePrefix}-mn-${mnCounter}`;
      return stash(
        `<span class="sidenote-wrapper"><label for="${domId}" class="margin-toggle marginnote-symbol" tabindex="0" aria-label="Toggle margin note">⊕</label><input type="checkbox" id="${domId}" class="margin-toggle" /><span class="marginnote" data-sn-id="${domId}">${noteHtml}</span></span>`
      );
    }

    snCounter++;
    const domId = `${pagePrefix}-sn-${snCounter}`;
    return stash(
      `<span class="sidenote-wrapper"><label for="${domId}" class="margin-toggle sidenote-number" data-sn-num="${snCounter}" tabindex="0" aria-label="Toggle sidenote ${snCounter}"></label><input type="checkbox" id="${domId}" class="margin-toggle" /><span class="sidenote" data-sn-id="${domId}"><span class="sidenote-index" aria-hidden="true">${snCounter}. </span>${noteHtml}</span></span>`
    );
  });

  // Restore inline code and fenced code blocks before Marked parses the full document
  text = text.replace(/@@INLINECODE_(\d+)@@/g, (_m, idx) => inlineCodes[Number(idx)]);
  text = text.replace(/@@FENCE_(\d+)@@/g, (_m, idx) => codeBlocks[Number(idx)]);

  // 5. Configure Marked instance with custom scholarly renderer
  const md = new Marked({ gfm: true, breaks: false });
  const renderer = {
    heading({ tokens: headingTokens, depth }) {
      const renderedText = this.parser.parseInline(headingTokens);
      const plainText = renderedText.replace(/<[^>]+>/g, "").trim();
      let baseId = slugify(plainText) || `section-${toc.length + 1}`;
      const count = usedHeadingIds.get(baseId) || 0;
      usedHeadingIds.set(baseId, count + 1);
      const id = count > 0 ? `${baseId}-${count + 1}` : baseId;

      if (depth === 2 || depth === 3) {
        toc.push({ depth, id, text: plainText });
      }

      return `<h${depth} id="${id}">${renderedText}<a class="heading-anchor" href="#${id}" aria-label="Permalink to ${escapeHtml(plainText)}">§</a></h${depth}>\n`;
    },

    code({ text: codeText, lang }) {
      const cleanLang = (lang || "").trim().split(/\s+/)[0];
      let highlighted;
      let langClass = "";
      if (cleanLang && hljs.getLanguage(cleanLang)) {
        highlighted = hljs.highlight(codeText, { language: cleanLang }).value;
        langClass = ` language-${escapeHtml(cleanLang)}`;
      } else {
        highlighted = escapeHtml(codeText);
      }
      const badge = cleanLang
        ? `<span class="code-lang" aria-hidden="true">${escapeHtml(cleanLang)}</span>`
        : "";
      return `<div class="code-block">${badge}<pre><code class="hljs${langClass}">${highlighted}</code></pre></div>\n`;
    },

    table(token) {
      const headerCells = token.header
        .map((cell, i) => {
          const align = token.align[i] ? ` style="text-align:${token.align[i]}"` : "";
          return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
        })
        .join("");
      const rows = token.rows
        .map(
          (row) =>
            `<tr>${row
              .map((cell, i) => {
                const align = token.align[i] ? ` style="text-align:${token.align[i]}"` : "";
                return `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
              })
              .join("")}</tr>`
        )
        .join("\n");
      return `<div class="table-wrap"><table><thead><tr>${headerCells}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
    },

    link({ href, title, tokens: linkTokens }) {
      const label = this.parser.parseInline(linkTokens);
      const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
      const isInternal = href && /^\/(?:essays|notes)\/[^#]+/.test(href);
      const isExternal = href && /^https?:\/\//.test(href);

      if (isInternal) {
        const normalized = href.endsWith("/") ? href : `${href}/`;
        if (normalized !== currentUrl) outboundLinks.add(normalized);
        return `<a href="${escapeHtml(href)}" class="internal-link" data-preview="${escapeHtml(normalized)}"${titleAttr}>${label}</a>`;
      }

      if (isExternal) {
        return `<a href="${escapeHtml(href)}" class="external-link" target="_blank" rel="noopener noreferrer"${titleAttr}>${label}</a>`;
      }

      return `<a href="${escapeHtml(href || "#")}"${titleAttr}>${label}</a>`;
    },

    image({ href, title, text }) {
      const caption = title || text || "";
      return `<img src="${escapeHtml(href || "")}" alt="${escapeHtml(text || "")}"${title ? ` title="${escapeHtml(title)}"` : ""} loading="lazy" decoding="async" data-zoomable data-caption="${escapeHtml(caption)}" />`;
    },

    paragraph({ tokens: pTokens }) {
      if (pTokens && pTokens.length === 1 && pTokens[0].type === "image") {
        const img = pTokens[0];
        const caption = img.title || img.text || "";
        const imgTag = `<img src="${escapeHtml(img.href || "")}" alt="${escapeHtml(img.text || "")}" loading="lazy" decoding="async" data-zoomable data-caption="${escapeHtml(caption)}" />`;
        return `<figure class="prose-figure">${imgTag}${caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ""}</figure>\n`;
      }
      return `<p>${this.parser.parseInline(pTokens)}</p>\n`;
    },
  };

  md.use({ renderer });

  let html = md.parse(text);

  // Restore stashed HTML tokens (math + sidenotes)
  html = html.replace(/@@TOKEN_(\d+)@@/g, (_m, idx) => tokens[Number(idx)]);

  return {
    html,
    toc,
    outboundLinks: Array.from(outboundLinks),
    brokenWikilinks,
    sidenoteCount: snCounter + mnCounter,
  };
}
