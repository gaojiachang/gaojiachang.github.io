(function () {
  var rootEl = document.documentElement;
  var body = document.body;
  var active = body.dataset.active || "";
  var relRoot = body.dataset.root || "./";
  var isFile = window.location.protocol === "file:";
  var isNotePage = body.classList.contains("note-page");

  function pageUrl(target) {
    if (target === "about") return isFile ? relRoot + "index.html" : "/";
    if (target === "notes") return isFile ? relRoot + "notes/index.html" : "/notes/";
    return isFile ? relRoot + "notes/" + target : "/notes/" + target;
  }

  // 2-state theme ("light" | "dark")
  function getTheme() {
    try {
      return localStorage.getItem("theme") === "dark" ? "dark" : "light";
    } catch (e) {
      return "light";
    }
  }

  function setTheme(next) {
    var t = next === "dark" ? "dark" : "light";
    rootEl.setAttribute("data-theme", t);
    try {
      localStorage.setItem("theme", t);
    } catch (e) {}
  }

  setTheme(getTheme());

  // Shared top navbar (no left brand, no "ctrl k" text, no footer)
  var header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML =
    '<nav class="nav-inner" aria-label="Main navigation">' +
    '<a class="nav-link' + (active === "about" ? " active" : "") + '" href="' + pageUrl("about") + '">about</a>' +
    '<a class="nav-link' + (active === "notes" ? " active" : "") + '" href="' + pageUrl("notes") + '">notes</a>' +
    '<button id="search-toggle" class="icon-btn" type="button" title="Search" aria-label="Search">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="11" cy="11" r="7"></circle>' +
    '<line x1="20" y1="20" x2="16.65" y2="16.65"></line>' +
    "</svg>" +
    "</button>" +
    (isNotePage
      ? '<button id="export-shots" class="icon-btn" type="button" title="导出截图" aria-label="导出截图">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>' +
        '<circle cx="12" cy="13" r="4"></circle>' +
        "</svg>" +
        "</button>"
      : "") +
    '<button id="theme-toggle" class="icon-btn" type="button" title="Toggle theme" aria-label="Toggle light/dark theme">' +
    '<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"></circle>' +
    '<path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"></path>' +
    "</svg>" +
    '<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>' +
    "</svg>" +
    "</button>" +
    "</nav>" +
    (isNotePage ? '<div id="reading-progress" class="reading-progress" aria-hidden="true"></div>' : "");
  body.insertBefore(header, body.firstChild);

  var themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      setTheme(rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  }

  var exportBtn = document.getElementById("export-shots");
  if (exportBtn) {
    exportBtn.addEventListener("click", function () {
      if (typeof window.exportNoteScreenshots === "function") {
        window.exportNoteScreenshots(exportBtn);
        return;
      }
      exportBtn.disabled = true;
      exportBtn.classList.add("is-busy");
      var s = document.createElement("script");
      s.src = relRoot + "assets/export-shots.js?v=f9a6db0";
      s.onload = function () {
        exportBtn.disabled = false;
        exportBtn.classList.remove("is-busy");
        if (typeof window.exportNoteScreenshots === "function") {
          window.exportNoteScreenshots(exportBtn);
        }
      };
      s.onerror = function () {
        exportBtn.disabled = false;
        exportBtn.classList.remove("is-busy");
      };
      document.head.appendChild(s);
    });
  }

  // PV counter client (default: Abacus; override via window.PV_CONFIG for self-hosted Worker + KV)
  var rawPvCfg = window.PV_CONFIG || {};
  var pvCfg = {
    provider: rawPvCfg.provider || "abacus", // "abacus" | "custom"
    baseUrl: String(rawPvCfg.baseUrl || "https://abacus.jasoncameron.dev").replace(/\/+$/, ""),
    namespace: rawPvCfg.namespace || "gaojiachang.github.io",
    timeoutMs: rawPvCfg.timeoutMs || 6000,
  };
  var isLocalHost =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "::1" ||
    /\.local$/i.test(window.location.hostname || "");
  var pvEyeSvg =
    '<svg class="pv-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>' +
    '<circle cx="12" cy="12" r="3"></circle>' +
    "</svg>";

  function normalizePvKey(raw) {
    var s = String(raw || "")
      .replace(/^.*\//, "")
      .replace(/\.html?$/i, "")
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (!s) return "";
    if (s.length < 3) s = "note-" + s;
    return s.slice(0, 64);
  }

  function getNotePvKey(note) {
    if (!note) return "";
    return normalizePvKey(note.pvKey || note.file || note.href || note.title);
  }

  function formatPv(val) {
    return typeof val === "number" && isFinite(val) && val >= 0
      ? Math.floor(val).toLocaleString("en-US")
      : "—";
  }

  function readCachedPv(key) {
    if (!key) return null;
    try {
      var raw = sessionStorage.getItem("pv:" + key);
      if (raw === null) return null;
      var num = Number(raw);
      return isFinite(num) && num >= 0 ? Math.floor(num) : null;
    } catch (e) {
      return null;
    }
  }

  function writeCachedPv(key, val) {
    if (!key || typeof val !== "number" || !isFinite(val) || val < 0) return;
    try {
      sessionStorage.setItem("pv:" + key, String(Math.floor(val)));
    } catch (e) {}
  }

  function fetchJsonWithTimeout(url, options) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl
      ? setTimeout(function () {
          ctrl.abort();
        }, pvCfg.timeoutMs)
      : null;
    var opts = Object.assign({ cache: "no-store" }, options || {});
    if (ctrl) opts.signal = ctrl.signal;
    return fetch(url, opts)
      .then(function (res) {
        if (timer) clearTimeout(timer);
        if (res.status === 404) return { __notFound: true };
        if (!res.ok) return null;
        return res.json().catch(function () {
          return null;
        });
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        return null;
      });
  }

  function getNotePv(key) {
    if (!key || isFile) return Promise.resolve(null);
    var url =
      pvCfg.provider === "custom"
        ? pvCfg.baseUrl + "/get?key=" + encodeURIComponent(key)
        : pvCfg.baseUrl + "/get/" + encodeURIComponent(pvCfg.namespace) + "/" + encodeURIComponent(key);
    return fetchJsonWithTimeout(url).then(function (data) {
      if (!data) return null;
      if (data.__notFound) {
        writeCachedPv(key, 0);
        return 0;
      }
      var num = Number(data.value);
      if (!isFinite(num) || num < 0) return null;
      num = Math.floor(num);
      writeCachedPv(key, num);
      return num;
    });
  }

  function hitNotePv(key) {
    if (!key || isFile) return Promise.resolve(null);
    if (isLocalHost) return getNotePv(key);
    var url =
      pvCfg.provider === "custom"
        ? pvCfg.baseUrl + "/hit?key=" + encodeURIComponent(key)
        : pvCfg.baseUrl + "/hit/" + encodeURIComponent(pvCfg.namespace) + "/" + encodeURIComponent(key);
    return fetchJsonWithTimeout(url).then(function (data) {
      if (!data || data.__notFound) return null;
      var num = Number(data.value);
      if (!isFinite(num) || num < 0) return null;
      num = Math.floor(num);
      writeCachedPv(key, num);
      return num;
    });
  }

  function getBatchNotePv(keys) {
    var uniq = [];
    var seen = {};
    keys.forEach(function (k) {
      if (k && !seen[k]) {
        seen[k] = true;
        uniq.push(k);
      }
    });
    if (!uniq.length || isFile) return Promise.resolve({});
    if (pvCfg.provider === "custom") {
      var batchUrl = pvCfg.baseUrl + "/batch?keys=" + encodeURIComponent(uniq.join(","));
      return fetchJsonWithTimeout(batchUrl).then(function (data) {
        if (data && data.values && typeof data.values === "object") {
          var out = {};
          uniq.forEach(function (k) {
            var num = Number(data.values[k]);
            if (isFinite(num) && num >= 0) {
              out[k] = Math.floor(num);
              writeCachedPv(k, out[k]);
            }
          });
          return out;
        }
        return {};
      });
    }
    var map = {};
    return Promise.all(
      uniq.map(function (k) {
        return getNotePv(k).then(function (v) {
          if (v !== null) map[k] = v;
        });
      })
    ).then(function () {
      return map;
    });
  }

  // Render notes list on /notes/ with time & PV sorting ("desc" / "asc")
  var notesListEl = document.getElementById("notes-list");
  var sortTimeBtn = document.getElementById("notes-sort-time");
  var sortPvBtn = document.getElementById("notes-sort-pv");
  var notes = Array.isArray(window.NOTES) ? window.NOTES : [];
  var pvCounts = {};

  function parseCreatedAt(val) {
    if (!val) return 0;
    var iso = String(val).trim().replace(" ", "T");
    var ts = Date.parse(iso);
    return isNaN(ts) ? 0 : ts;
  }

  function formatDate(val) {
    if (!val) return "";
    var m = String(val).trim().match(/^\d{4}-\d{2}-\d{2}/);
    return m ? m[0] : String(val).trim();
  }

  function renderNotesList(sortBy, order) {
    if (!notesListEl) return;
    var sorted = notes
      .map(function (note, idx) {
        var key = getNotePvKey(note);
        var pv = Object.prototype.hasOwnProperty.call(pvCounts, key) ? pvCounts[key] : null;
        return {
          note: note,
          key: key,
          pv: pv,
          idx: idx,
          ts: parseCreatedAt(note.createdAt || note.date),
        };
      })
      .sort(function (a, b) {
        if (sortBy === "pv") {
          var aHas = typeof a.pv === "number";
          var bHas = typeof b.pv === "number";
          if (aHas !== bHas) return aHas ? -1 : 1;
          if (aHas && bHas && a.pv !== b.pv) {
            return order === "asc" ? a.pv - b.pv : b.pv - a.pv;
          }
          // Tie-break equal/unloaded PV by newest createdAt
          if (a.ts !== b.ts) return b.ts - a.ts;
          return a.idx - b.idx;
        }
        if (a.ts === b.ts) return order === "asc" ? b.idx - a.idx : a.idx - b.idx;
        return order === "asc" ? a.ts - b.ts : b.ts - a.ts;
      });

    notesListEl.innerHTML = "";
    sorted.forEach(function (entry) {
      var note = entry.note;
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = note.href || pageUrl(note.file);

      var titleSpan = document.createElement("span");
      titleSpan.className = "note-row-title";
      if (note.titleHtml) {
        titleSpan.innerHTML = note.titleHtml;
      } else {
        titleSpan.textContent = note.title;
      }
      a.appendChild(titleSpan);

      var metaSpan = document.createElement("span");
      metaSpan.className = "note-row-meta";

      var pvSpan = document.createElement("span");
      pvSpan.className = "note-row-pv";
      pvSpan.dataset.pvKey = entry.key;
      var pvText = formatPv(entry.pv);
      pvSpan.title = isFile ? "本地 file:// 无法请求线上 PV" : "浏览量（PV）：" + pvText;
      pvSpan.innerHTML = pvEyeSvg + '<span class="note-row-pv-num">' + pvText + "</span>";
      metaSpan.appendChild(pvSpan);

      var rawDate = note.createdAt || note.date || "";
      if (rawDate) {
        var timeEl = document.createElement("time");
        timeEl.className = "note-row-date";
        timeEl.dateTime = rawDate;
        timeEl.title = "创建时间：" + rawDate;
        timeEl.textContent = formatDate(rawDate);
        metaSpan.appendChild(timeEl);
      }

      a.appendChild(metaSpan);
      li.appendChild(a);
      notesListEl.appendChild(li);
    });
  }

  if (notesListEl) {
    var sortBy = "time";
    var sortOrder = "desc";

    // Seed with cached sessionStorage PV counts for instant render without layout jump
    var pvKeys = notes
      .map(function (n) {
        var k = getNotePvKey(n);
        var cached = readCachedPv(k);
        if (cached !== null) pvCounts[k] = cached;
        return k;
      })
      .filter(Boolean);

    var updateSortUi = function () {
      if (sortTimeBtn) {
        var timeActive = sortBy === "time";
        sortTimeBtn.classList.toggle("active", timeActive);
        sortTimeBtn.setAttribute("aria-pressed", timeActive ? "true" : "false");
        sortTimeBtn.dataset.order = timeActive ? sortOrder : "desc";
        var tLabel = timeActive
          ? sortOrder === "desc"
            ? "当前按创建时间倒序，点击切换顺序"
            : "当前按创建时间顺序，点击切换倒序"
          : "按创建时间排序";
        sortTimeBtn.title = tLabel;
        sortTimeBtn.setAttribute("aria-label", tLabel);
      }
      if (sortPvBtn) {
        var pvActive = sortBy === "pv";
        sortPvBtn.classList.toggle("active", pvActive);
        sortPvBtn.setAttribute("aria-pressed", pvActive ? "true" : "false");
        sortPvBtn.dataset.order = pvActive ? sortOrder : "desc";
        var pLabel = pvActive
          ? sortOrder === "desc"
            ? "当前按热度从高到低，点击切换从低到高"
            : "当前按热度从低到高，点击切换从高到低"
          : "按热度排序";
        sortPvBtn.title = pLabel;
        sortPvBtn.setAttribute("aria-label", pLabel);
      }
    };

    var onSelectSort = function (field) {
      if (sortBy === field) {
        sortOrder = sortOrder === "desc" ? "asc" : "desc";
      } else {
        sortBy = field;
        sortOrder = "desc";
      }
      updateSortUi();
      renderNotesList(sortBy, sortOrder);
    };

    renderNotesList(sortBy, sortOrder);
    updateSortUi();

    if (sortTimeBtn) {
      sortTimeBtn.addEventListener("click", function () {
        onSelectSort("time");
      });
    }
    if (sortPvBtn) {
      sortPvBtn.addEventListener("click", function () {
        onSelectSort("pv");
      });
    }

    // Fetch live read-only PV for every note without incrementing
    getBatchNotePv(pvKeys).then(function (freshMap) {
      var changed = false;
      Object.keys(freshMap).forEach(function (k) {
        if (pvCounts[k] !== freshMap[k]) {
          pvCounts[k] = freshMap[k];
          changed = true;
        }
      });
      if (!changed) return;
      if (sortBy === "pv") {
        renderNotesList(sortBy, sortOrder);
      } else {
        notesListEl.querySelectorAll(".note-row-pv").forEach(function (el) {
          var k = el.dataset.pvKey;
          if (!k || !Object.prototype.hasOwnProperty.call(pvCounts, k)) return;
          var text = formatPv(pvCounts[k]);
          var numEl = el.querySelector(".note-row-pv-num");
          if (numEl) numEl.textContent = text;
          el.title = "浏览量（PV）：" + text;
        });
      }
    });
  }

  // Search modal (works on both http:// and file://; full-text fetches HTML over http://)
  var backdrop = document.createElement("div");
  backdrop.id = "search-backdrop";
  backdrop.className = "search-backdrop";
  backdrop.hidden = true;
  backdrop.innerHTML =
    '<div class="search-dialog" role="dialog" aria-modal="true" aria-label="Search">' +
    '<div class="search-input-wrap">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="11" cy="11" r="7"></circle>' +
    '<line x1="20" y1="20" x2="16.65" y2="16.65"></line>' +
    "</svg>" +
    '<input id="search-input" type="search" placeholder="Search notes or pages..." autocomplete="off">' +
    "</div>" +
    '<div id="search-results" class="search-results" role="listbox"></div>' +
    "</div>";
  body.appendChild(backdrop);

  var searchBtn = document.getElementById("search-toggle");
  var input = document.getElementById("search-input");
  var resultsEl = document.getElementById("search-results");
  var selectedIdx = 0;
  var currentItems = [];
  var fullTextLoaded = false;

  var searchItems = notes
    .map(function (n) {
      return {
        title: n.title,
        url: n.href || pageUrl(n.file),
        section: "Notes",
        body: n.keywords || "",
        fetchable: !n.href && !isFile,
      };
    })
    .concat([
      {
        title: "about",
        url: pageUrl("about"),
        section: "Page",
        body: "Jiachang Gao 高家昌 BUPT Beijing University of Posts and Telecommunications Education",
        fetchable: false,
      },
      {
        title: "notes",
        url: pageUrl("notes"),
        section: "Page",
        body: "paper reading notes 论文笔记",
        fetchable: false,
      },
    ]);

  function hydrateFullText() {
    if (fullTextLoaded || isFile) return;
    fullTextLoaded = true;
    searchItems.forEach(function (item) {
      if (!item.fetchable) return;
      fetch(item.url)
        .then(function (res) {
          return res.ok ? res.text() : "";
        })
        .then(function (html) {
          if (!html) return;
          var doc = new DOMParser().parseFromString(html, "text/html");
          doc.querySelectorAll("script, style, noscript").forEach(function (el) {
            el.remove();
          });
          var target = doc.querySelector("article.prose") || doc.querySelector("main") || doc.body;
          var text = (target ? target.textContent : "").replace(/\s+/g, " ").trim();
          if (text) {
            item.body = (item.body ? item.body + " " : "") + text;
            if (!backdrop.hidden && input.value.trim()) {
              renderResults(input.value);
            }
          }
        })
        .catch(function () {});
    });
  }

  function updateSelection(next) {
    var nodes = resultsEl.querySelectorAll(".search-item");
    if (!nodes.length) return;
    selectedIdx = (next + nodes.length) % nodes.length;
    nodes.forEach(function (node, i) {
      node.classList.toggle("selected", i === selectedIdx);
    });
    nodes[selectedIdx].scrollIntoView({ block: "nearest" });
  }

  function renderResults(query) {
    var q = (query || "").trim().toLowerCase();
    var matched = searchItems.filter(function (item) {
      if (!q) return true;
      return (
        item.title.toLowerCase().indexOf(q) !== -1 ||
        item.body.toLowerCase().indexOf(q) !== -1
      );
    });

    currentItems = matched;
    selectedIdx = 0;
    resultsEl.innerHTML = "";

    if (!matched.length) {
      var empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = "No matching results";
      resultsEl.appendChild(empty);
      return;
    }

    matched.forEach(function (item, idx) {
      var a = document.createElement("a");
      a.className = "search-item" + (idx === 0 ? " selected" : "");
      a.href = item.url;
      a.setAttribute("role", "option");

      var t = document.createElement("span");
      t.className = "search-item-title";
      t.textContent = item.title;
      a.appendChild(t);

      var m = document.createElement("span");
      m.className = "search-item-meta";
      if (q && item.body) {
        var pos = item.body.toLowerCase().indexOf(q);
        if (pos !== -1) {
          var start = Math.max(0, pos - 24);
          var snippet = item.body.slice(start, start + 90).trim();
          m.textContent = (start > 0 ? "..." : "") + snippet + (start + 90 < item.body.length ? "..." : "");
        } else {
          m.textContent = item.section;
        }
      } else {
        m.textContent = item.section;
      }
      a.appendChild(m);

      a.addEventListener("mouseenter", function () {
        updateSelection(idx);
      });
      resultsEl.appendChild(a);
    });
  }

  function openSearch() {
    backdrop.hidden = false;
    input.value = "";
    renderResults("");
    input.focus();
    hydrateFullText();
  }

  function closeSearch() {
    backdrop.hidden = true;
  }

  if (searchBtn) searchBtn.addEventListener("click", openSearch);
  backdrop.addEventListener("click", function (e) {
    if (e.target === backdrop) closeSearch();
  });
  input.addEventListener("input", function () {
    renderResults(input.value);
  });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      updateSelection(selectedIdx + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      updateSelection(selectedIdx - 1);
    } else if (e.key === "Enter" && currentItems[selectedIdx]) {
      e.preventDefault();
      window.location.href = currentItems[selectedIdx].url;
    } else if (e.key === "Escape") {
      closeSearch();
    }
  });
  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (backdrop.hidden) openSearch();
      else closeSearch();
    } else if (e.key === "Escape") {
      if (!backdrop.hidden) closeSearch();
      if (zoomOverlay && !zoomOverlay.hidden) zoomOverlay.hidden = true;
    }
  });

  // Note page enhancements (only activate when content exists)
  var zoomOverlay = null;
  if (isNotePage) {
    // Reading progress bar
    var progress = document.getElementById("reading-progress");
    if (progress) {
      var updateProgress = function () {
        var h = document.documentElement.scrollHeight - window.innerHeight;
        var pct = h > 0 ? Math.min(100, Math.max(0, (window.scrollY / h) * 100)) : 0;
        progress.style.width = pct + "%";
      };
      window.addEventListener("scroll", updateProgress, { passive: true });
      window.addEventListener("resize", updateProgress, { passive: true });
      updateProgress();
    }

    // Detail-page PV display & hit (auto-injected below .note-title; excluded from 3:4 screenshot export)
    var noteTitleEl = document.querySelector(".note-title") || document.querySelector("main h1");
    var pageFile = (window.location.pathname || "").replace(/^.*\//, "");
    var pageBase = pageFile.replace(/\.html?$/i, "").toLowerCase();
    var matchedNote = null;
    for (var ni = 0; ni < notes.length; ni++) {
      if (notes[ni].file && notes[ni].file.replace(/\.html?$/i, "").toLowerCase() === pageBase) {
        matchedNote = notes[ni];
        break;
      }
    }
    var detailPvKey = matchedNote ? getNotePvKey(matchedNote) : normalizePvKey(body.dataset.pvKey || pageFile);
    if (noteTitleEl && detailPvKey) {
      var pvBar = document.createElement("div");
      pvBar.className = "note-pv-bar shot-ignore";
      var pvItem = document.createElement("span");
      pvItem.className = "note-pv-item";
      var initialPv = readCachedPv(detailPvKey);
      pvItem.title = isFile
        ? "本地 file:// 无法请求线上 PV"
        : isLocalHost
          ? "浏览量（本地预览只读，不计入 PV）"
          : "浏览量（PV）";
      pvItem.innerHTML =
        pvEyeSvg +
        '<span id="note-pv-count">' +
        formatPv(initialPv) +
        "</span>";
      pvBar.appendChild(pvItem);
      noteTitleEl.insertAdjacentElement("afterend", pvBar);

      hitNotePv(detailPvKey).then(function (val) {
        if (val === null) return;
        var countEl = document.getElementById("note-pv-count");
        if (countEl) countEl.textContent = formatPv(val);
      });
    }

    var prose = document.querySelector("article.prose");
    if (prose) {
      // Auto sidebar TOC when >= 2 h2/h3 headings exist
      var headings = Array.prototype.slice.call(prose.querySelectorAll("h2, h3"));
      var shell = document.querySelector(".note-shell");
      if (shell && headings.length >= 2) {
        var usedIds = {};
        var tocNav = document.createElement("aside");
        tocNav.className = "note-toc";
        tocNav.setAttribute("aria-label", "Table of contents");
        var ul = document.createElement("ul");
        var links = [];

        headings.forEach(function (h, idx) {
          if (!h.id) {
            var slug = "sec-" + (idx + 1);
            while (usedIds[slug]) slug += "x";
            h.id = slug;
          }
          usedIds[h.id] = true;

          var li = document.createElement("li");
          li.className = h.tagName === "H3" ? "depth-3" : "depth-2";
          var a = document.createElement("a");
          a.href = "#" + h.id;
          a.textContent = h.dataset.tocText || h.textContent.trim();
          li.appendChild(a);
          ul.appendChild(li);
          links.push({ id: h.id, el: h, link: a });
        });

        tocNav.appendChild(ul);
        shell.classList.remove("page-container");
        shell.classList.add("has-toc");
        shell.insertBefore(tocNav, shell.firstChild);

        var onScrollToc = function () {
          var current = links[0];
          var offset = 110;
          for (var i = 0; i < links.length; i++) {
            if (links[i].el.getBoundingClientRect().top <= offset) {
              current = links[i];
            } else {
              break;
            }
          }
          links.forEach(function (item) {
            item.link.classList.toggle("active", item === current);
          });
        };
        window.addEventListener("scroll", onScrollToc, { passive: true });
        onScrollToc();
      }

      // Copy button for <pre> blocks
      prose.querySelectorAll("pre").forEach(function (pre) {
        var wrap = document.createElement("div");
        wrap.className = "code-wrap";
        pre.parentNode.insertBefore(wrap, pre);
        wrap.appendChild(pre);

        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "copy-code-btn";
        btn.textContent = "Copy";
        btn.addEventListener("click", function () {
          var text = pre.innerText || pre.textContent || "";
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
              btn.textContent = "Copied";
              setTimeout(function () {
                btn.textContent = "Copy";
              }, 1400);
            });
          }
        });
        wrap.appendChild(btn);
      });

      // Click-to-zoom for images inside .prose
      var imgs = prose.querySelectorAll("img");
      if (imgs.length) {
        zoomOverlay = document.createElement("div");
        zoomOverlay.className = "zoom-overlay";
        zoomOverlay.hidden = true;
        var zoomedImg = document.createElement("img");
        zoomedImg.alt = "";
        zoomOverlay.appendChild(zoomedImg);
        zoomOverlay.addEventListener("click", function () {
          zoomOverlay.hidden = true;
        });
        body.appendChild(zoomOverlay);

        imgs.forEach(function (img) {
          img.addEventListener("click", function () {
            zoomedImg.src = img.currentSrc || img.src;
            zoomedImg.alt = img.alt || "";
            zoomOverlay.hidden = false;
          });
        });
      }

      // Local self-hosted KaTeX auto-render ($...$, $$...$$, \(...\), \[...\])
      var mathOpts = {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
          { left: "\\[", right: "\\]", display: true },
        ],
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code", "option"],
        throwOnError: false,
        strict: false,
      };
      var runKatex = function () {
        if (typeof window.renderMathInElement === "function") {
          window.renderMathInElement(prose, mathOpts);
        }
      };
      if (typeof window.renderMathInElement === "function") {
        runKatex();
        window.__katexReady = Promise.resolve();
      } else if (/\$\$|\$[^$\n]+\$|\\\(|\\\[/.test(prose.textContent || "")) {
        var katexBase = relRoot + "assets/katex/";
        if (!document.querySelector('link[href*="katex.min.css"]')) {
          var cssLink = document.createElement("link");
          cssLink.rel = "stylesheet";
          cssLink.href = katexBase + "katex.min.css";
          document.head.appendChild(cssLink);
        }
        var loadScript = function (src) {
          return new Promise(function (resolve, reject) {
            var s = document.createElement("script");
            s.src = src;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
          });
        };
        window.__katexReady = (
          typeof window.katex === "object"
            ? loadScript(katexBase + "auto-render.min.js")
            : loadScript(katexBase + "katex.min.js").then(function () {
                return loadScript(katexBase + "auto-render.min.js");
              })
        )
          .then(runKatex)
          .catch(function () {});
      } else {
        window.__katexReady = Promise.resolve();
      }
    }
  }
})();
