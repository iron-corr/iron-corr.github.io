/* ==========================================================================
   Progressive Enhancement Vanilla JS (~5 KB)
   - Paper / Ink theme toggle
   - Sidenote hover highlight & keyboard toggle
   - Desktop TOC scroll-spy
   - Gwern-style hover link previews (desktop pointer only)
   - Command Palette (⌘K / Ctrl+K / /)
   - Instant client-side filters (/notes/ & /bookshelf/)
   - Copy raw Markdown button
   ========================================================================== */

(() => {
  const docEl = document.documentElement;

  /* 1. Theme Toggle (Paper <-> Ink) */
  function toggleTheme() {
    const current = docEl.getAttribute("data-theme") === "ink" ? "ink" : "paper";
    const next = current === "ink" ? "paper" : "ink";
    docEl.setAttribute("data-theme", next);
    try {
      localStorage.setItem("site-theme", next);
    } catch (_) {}
  }

  document.querySelectorAll("[data-toggle-theme]").forEach((btn) => {
    btn.addEventListener("click", toggleTheme);
  });

  /* 2. Sidenotes: keyboard toggle + desktop hover highlight + desktop click pulse */
  const isWideDesktop = () =>
    window.matchMedia && window.matchMedia("(min-width: 1280px)").matches;

  document.querySelectorAll("label.margin-toggle").forEach((label) => {
    const inputId = label.getAttribute("for");
    const input = inputId ? document.getElementById(inputId) : null;
    const note = input ? input.nextElementSibling : null;

    label.addEventListener("click", (e) => {
      if (isWideDesktop() && note) {
        e.preventDefault();
        note.classList.remove("is-pulsing");
        void note.offsetWidth;
        note.classList.add("is-pulsing");
        setTimeout(() => note.classList.remove("is-pulsing"), 1200);
      }
    });

    label.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (isWideDesktop() && note) {
          note.classList.add("is-pulsing");
          setTimeout(() => note.classList.remove("is-pulsing"), 1200);
        } else if (input) {
          input.checked = !input.checked;
        }
      }
    });

    if (note) {
      label.addEventListener("mouseenter", () => note.classList.add("is-highlighted"));
      label.addEventListener("mouseleave", () => note.classList.remove("is-highlighted"));
    }
  });

  /* 3. Desktop Sticky TOC Scroll-Spy */
  const tocLinks = Array.from(document.querySelectorAll(".toc-rail [data-toc-link]"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    const headingMap = new Map();
    const headings = tocLinks
      .map((a) => {
        const id = a.getAttribute("data-toc-link");
        const el = id ? document.getElementById(id) : null;
        if (el) headingMap.set(el, a);
        return el;
      })
      .filter(Boolean);

    const setActive = (activeEl) => {
      tocLinks.forEach((a) => a.classList.remove("is-current"));
      const link = headingMap.get(activeEl);
      if (link) link.classList.add("is-current");
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) {
          setActive(visible[0].target);
        }
      },
      { rootMargin: "0px 0px -72% 0px", threshold: 0.1 }
    );

    headings.forEach((h) => observer.observe(h));
  }

  /* 4. Copy Raw Markdown Action */
  async function copyMarkdownFromUrl(rawUrl, triggerBtn) {
    if (!rawUrl) return;
    try {
      const res = await fetch(rawUrl);
      if (!res.ok) throw new Error("Fetch failed");
      const text = await res.text();
      await navigator.clipboard.writeText(text);
      if (triggerBtn) {
        const prev = triggerBtn.textContent;
        triggerBtn.textContent = "Copied";
        setTimeout(() => {
          triggerBtn.textContent = prev;
        }, 1600);
      }
    } catch (_) {
      window.location.href = rawUrl;
    }
  }

  document.querySelectorAll("[data-copy-markdown]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyMarkdownFromUrl(btn.getAttribute("data-copy-markdown"), btn);
    });
  });

  /* 5. Gwern-Style Hover Link Previews (strictly desktop fine-pointer devices) */
  const canHover = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const previewEl = document.getElementById("hover-preview");
  let previewCache = null;
  let previewLoading = null;
  let hoverTimer = null;

  async function loadPreviews() {
    if (previewCache) return previewCache;
    if (!previewLoading) {
      previewLoading = fetch("/previews.json")
        .then((r) => (r.ok ? r.json() : {}))
        .then((data) => {
          previewCache = data;
          return data;
        })
        .catch(() => ({}));
    }
    return previewLoading;
  }

  function escapeText(str) {
    const d = document.createElement("div");
    d.textContent = str || "";
    return d.innerHTML;
  }

  function positionPreview(anchor) {
    if (!previewEl) return;
    const rect = anchor.getBoundingClientRect();
    const cardW = Math.min(340, window.innerWidth - 24);
    const cardH = previewEl.offsetHeight || 140;
    let left = rect.left;
    if (left + cardW > window.innerWidth - 12) {
      left = window.innerWidth - cardW - 12;
    }
    if (left < 12) left = 12;

    let top = rect.bottom + 10;
    if (top + cardH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - cardH - 10);
    }

    previewEl.style.left = `${Math.round(left)}px`;
    previewEl.style.top = `${Math.round(top)}px`;
  }

  function hidePreview() {
    clearTimeout(hoverTimer);
    if (!previewEl) return;
    previewEl.classList.remove("is-visible");
    previewEl.hidden = true;
  }

  if (canHover && previewEl) {
    document.addEventListener("mouseover", (e) => {
      const link = e.target.closest("a[data-preview]");
      if (!link) return;
      const key = link.getAttribute("data-preview");
      if (!key) return;

      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(async () => {
        const map = await loadPreviews();
        const item = map[key];
        if (!item) return;

        previewEl.innerHTML = `
          <div class="hover-preview-meta">
            <span>${escapeText(item.kind)}${item.status && item.kind === "Note" ? ` · ${escapeText(item.status)}` : ""}</span>
            <span>${escapeText(item.date)}${item.minutes ? ` · ${item.minutes} min` : ""}</span>
          </div>
          <div class="hover-preview-title">${escapeText(item.title)}</div>
          <p class="hover-preview-excerpt">${escapeText(item.excerpt)}</p>
        `;
        previewEl.hidden = false;
        positionPreview(link);
        requestAnimationFrame(() => previewEl.classList.add("is-visible"));
      }, 220);
    });

    document.addEventListener("mouseout", (e) => {
      if (e.target.closest("a[data-preview]")) {
        hidePreview();
      }
    });

    window.addEventListener("scroll", hidePreview, { passive: true });
  }

  /* 6. Command Palette (⌘K / Ctrl+K / /) */
  const backdrop = document.getElementById("command-palette");
  const inputEl = document.getElementById("palette-input");
  const resultsEl = document.getElementById("palette-results");
  let searchCache = null;
  let activeItems = [];
  let selectedIdx = 0;

  function getStaticCommands() {
    const cmds = [
      { title: "Toggle Paper / Ink theme", kind: "Action", action: toggleTheme },
      { title: "Home", kind: "Page", url: "/" },
      { title: "Essays", kind: "Page", url: "/essays/" },
      { title: "Notes", kind: "Page", url: "/notes/" },
      { title: "Projects", kind: "Page", url: "/projects/" },
      { title: "Bookshelf", kind: "Page", url: "/bookshelf/" },
      { title: "Now", kind: "Page", url: "/now/" },
      { title: "Colophon", kind: "Page", url: "/colophon/" },
      { title: "RSS Feed", kind: "Feed", url: "/rss.xml" },
      { title: "llms.txt", kind: "Index", url: "/llms.txt" },
    ];
    const rawMd = document.body.getAttribute("data-markdown-url");
    if (rawMd) {
      cmds.unshift({
        title: "Copy current page as Markdown",
        kind: "Action",
        action: () => copyMarkdownFromUrl(rawMd),
      });
    }
    return cmds;
  }

  async function loadSearchIndex() {
    if (searchCache) return searchCache;
    try {
      const res = await fetch("/search.json");
      searchCache = res.ok ? await res.json() : [];
    } catch (_) {
      searchCache = [];
    }
    return searchCache;
  }

  function renderPaletteResults(query = "") {
    if (!resultsEl) return;
    const q = query.trim().toLowerCase();
    const pool = [...(searchCache || []), ...getStaticCommands()];

    activeItems = q
      ? pool.filter((item) => {
          const hay = `${item.title} ${item.kind} ${(item.tags || []).join(" ")} ${item.excerpt || ""}`.toLowerCase();
          return hay.includes(q);
        })
      : pool.slice(0, 10);

    selectedIdx = 0;

    if (!activeItems.length) {
      resultsEl.innerHTML = `<li class="palette-empty">No matches in the archive.</li>`;
      return;
    }

    resultsEl.innerHTML = activeItems
      .slice(0, 12)
      .map(
        (item, idx) => `
        <li role="option" aria-selected="${idx === 0 ? "true" : "false"}">
          <div class="palette-item${idx === 0 ? " is-selected" : ""}" data-palette-idx="${idx}">
            <span class="palette-item-title">${escapeText(item.title)}</span>
            <span class="palette-item-kind">${escapeText(item.kind)}</span>
          </div>
        </li>`
      )
      .join("");
  }

  function updateSelection(nextIdx) {
    const items = resultsEl ? Array.from(resultsEl.querySelectorAll(".palette-item")) : [];
    if (!items.length) return;
    selectedIdx = (nextIdx + items.length) % items.length;
    items.forEach((el, idx) => {
      el.classList.toggle("is-selected", idx === selectedIdx);
      el.parentElement.setAttribute("aria-selected", idx === selectedIdx ? "true" : "false");
    });
    items[selectedIdx].scrollIntoView({ block: "nearest" });
  }

  function executeItem(idx) {
    const item = activeItems[idx];
    if (!item) return;
    closePalette();
    if (typeof item.action === "function") {
      item.action();
    } else if (item.url) {
      window.location.href = item.url;
    }
  }

  async function openPalette() {
    if (!backdrop || !inputEl) return;
    hidePreview();
    backdrop.hidden = false;
    backdrop.setAttribute("aria-hidden", "false");
    inputEl.value = "";
    await loadSearchIndex();
    renderPaletteResults("");
    requestAnimationFrame(() => inputEl.focus());
  }

  function closePalette() {
    if (!backdrop) return;
    backdrop.hidden = true;
    backdrop.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll("[data-open-palette]").forEach((btn) => {
    btn.addEventListener("click", openPalette);
  });

  document.querySelectorAll("[data-close-palette]").forEach((btn) => {
    btn.addEventListener("click", closePalette);
  });

  if (backdrop) {
    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) closePalette();
    });
  }

  if (resultsEl) {
    resultsEl.addEventListener("click", (e) => {
      const row = e.target.closest("[data-palette-idx]");
      if (row) executeItem(Number(row.getAttribute("data-palette-idx")));
    });
  }

  if (inputEl) {
    inputEl.addEventListener("input", () => renderPaletteResults(inputEl.value));
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        updateSelection(selectedIdx + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        updateSelection(selectedIdx - 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        executeItem(selectedIdx);
      } else if (e.key === "Escape") {
        e.preventDefault();
        closePalette();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    const isInput = ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (backdrop && !backdrop.hidden) closePalette();
      else openPalette();
    } else if (e.key === "/" && !isInput && backdrop?.hidden) {
      e.preventDefault();
      openPalette();
    } else if (e.key === "Escape" && backdrop && !backdrop.hidden) {
      closePalette();
    }
  });

  /* 7. Notes Filtering (Maturity + Topic) */
  const notesList = document.getElementById("notes-list");
  if (notesList) {
    const rows = Array.from(notesList.querySelectorAll(".note-row"));
    const emptyMsg = document.getElementById("notes-empty");
    let currentStatus = "all";
    let currentTag = "all";

    function applyNotesFilter() {
      let visibleCount = 0;
      rows.forEach((row) => {
        const status = row.getAttribute("data-status") || "";
        const tags = (row.getAttribute("data-tags") || "").split(",").filter(Boolean);
        const matchStatus = currentStatus === "all" || status === currentStatus;
        const matchTag = currentTag === "all" || tags.includes(currentTag);
        const show = matchStatus && matchTag;
        row.hidden = !show;
        if (show) visibleCount++;
      });
      if (emptyMsg) emptyMsg.hidden = visibleCount > 0;
    }

    document.querySelectorAll("[data-filter-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentStatus = btn.getAttribute("data-filter-status");
        document.querySelectorAll("[data-filter-status]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        applyNotesFilter();
      });
    });

    document.querySelectorAll("[data-filter-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentTag = btn.getAttribute("data-filter-tag");
        document.querySelectorAll("[data-filter-tag]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        applyNotesFilter();
      });
    });
  }

  /* 8. Bookshelf Filtering */
  const booksList = document.getElementById("books-list");
  if (booksList) {
    const entries = Array.from(booksList.querySelectorAll(".book-entry"));
    document.querySelectorAll("[data-filter-shelf]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const shelf = btn.getAttribute("data-filter-shelf");
        document.querySelectorAll("[data-filter-shelf]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        entries.forEach((entry) => {
          entry.hidden = shelf !== "all" && entry.getAttribute("data-shelf") !== shelf;
        });
      });
    });
  }

  /* 8b. Home Unified Log Filtering (hides empty month groups automatically) */
  const homeLogStream = document.getElementById("home-log-stream");
  if (homeLogStream) {
    const logRows = Array.from(homeLogStream.querySelectorAll("[data-log-kind]"));
    const logGroups = Array.from(homeLogStream.querySelectorAll("[data-log-group]"));
    const emptyLogMsg = document.getElementById("home-log-empty");

    document.querySelectorAll("[data-filter-log]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const kind = btn.getAttribute("data-filter-log");
        document.querySelectorAll("[data-filter-log]").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");

        let totalVisible = 0;
        logRows.forEach((row) => {
          const show = kind === "all" || row.getAttribute("data-log-kind") === kind;
          row.hidden = !show;
          if (show) totalVisible++;
        });

        logGroups.forEach((group) => {
          const hasVisible = Array.from(group.querySelectorAll("[data-log-kind]")).some((r) => !r.hidden);
          group.hidden = !hasVisible;
        });

        if (emptyLogMsg) emptyLogMsg.hidden = totalVisible > 0;
      });
    });
  }

  /* 9. Click-to-Zoom Image Lightbox */
  const lightbox = document.getElementById("image-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    lightbox.setAttribute("aria-hidden", "true");
    if (lightboxImg) lightboxImg.src = "";
  }

  if (lightbox && lightboxImg) {
    document.addEventListener("click", (e) => {
      const img = e.target.closest("img[data-zoomable]");
      if (!img) return;
      lightboxImg.src = img.currentSrc || img.src;
      lightboxImg.alt = img.alt || "";
      if (lightboxCaption) {
        const cap = img.getAttribute("data-caption") || img.alt || "";
        lightboxCaption.textContent = cap;
        lightboxCaption.hidden = !cap;
      }
      lightbox.hidden = false;
      lightbox.setAttribute("aria-hidden", "false");
    });

    lightbox.addEventListener("click", closeLightbox);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !lightbox.hidden) closeLightbox();
    });
  }
})();
