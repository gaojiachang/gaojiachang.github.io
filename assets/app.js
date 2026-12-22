(function () {
  var rootEl = document.documentElement;
  var body = document.body;
  var active = body.dataset.active || "";
  var relRoot = body.dataset.root || "./";
  var isFile = window.location.protocol === "file:";
  var isNotePage = body.classList.contains("note-page");
  var isHomePage = body.classList.contains("home-page") || active === "edu" || active === "about";

  function pageUrl(target) {
    if (target === "edu" || target === "about") {
      if (isHomePage) return "#education";
      return isFile ? relRoot + "index.html#education" : "/#education";
    }
    if (target === "notes") {
      if (isHomePage) return "#notes";
      return isFile ? relRoot + "index.html#notes" : "/#notes";
    }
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
  var initialNav = isHomePage
    ? window.location.hash === "#notes"
      ? "notes"
      : "edu"
    : active === "about"
      ? "edu"
      : active;
  var header = document.createElement("header");
  header.className = "site-header";
  header.innerHTML =
    '<nav class="nav-inner" aria-label="Main navigation">' +
    '<a class="nav-link' + (initialNav === "edu" ? " active" : "") + '" data-nav="edu" href="' + pageUrl("edu") + '">edu</a>' +
    '<a class="nav-link' + (initialNav === "notes" ? " active" : "") + '" data-nav="notes" href="' + pageUrl("notes") + '">notes</a>' +
    '<button id="search-toggle" class="icon-btn" type="button" title="Search" aria-label="Search">' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="11" cy="11" r="7"></circle>' +
    '<line x1="20" y1="20" x2="16.65" y2="16.65"></line>' +
    "</svg>" +
    "</button>" +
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

  if (isHomePage) {
    var eduNavLink = header.querySelector('[data-nav="edu"]');
    var notesNavLink = header.querySelector('[data-nav="notes"]');
    var eduAnchor = document.getElementById("education");
    var notesAnchor = document.getElementById("notes");
    if (eduNavLink && notesNavLink) {
      var navClickLockUntil = 0;
      var setHomeNavActive = function (which) {
        eduNavLink.classList.toggle("active", which === "edu");
        notesNavLink.classList.toggle("active", which === "notes");
      };
      var scrollToHomeAnchor = function (el, hash, which) {
        navClickLockUntil = Date.now() + 700;
        setHomeNavActive(which);
        if (el) {
          var absTop = el.getBoundingClientRect().top + window.scrollY;
          var targetTop = absTop < 140 ? 0 : Math.max(0, absTop - 82);
          window.scrollTo({ top: targetTop, behavior: "smooth" });
        }
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, "", hash);
        } else {
          window.location.hash = hash;
        }
      };

      eduNavLink.addEventListener("click", function (e) {
        e.preventDefault();
        scrollToHomeAnchor(eduAnchor, "#education", "edu");
      });
      notesNavLink.addEventListener("click", function (e) {
        e.preventDefault();
        scrollToHomeAnchor(notesAnchor, "#notes", "notes");
      });

      window.addEventListener("hashchange", function () {
        if (window.location.hash === "#notes") setHomeNavActive("notes");
        else if (window.location.hash === "#education" || !window.location.hash) setHomeNavActive("edu");
      });

      window.addEventListener(
        "scroll",
        function () {
          if (Date.now() < navClickLockUntil || !notesAnchor) return;
          var notesTop = notesAnchor.getBoundingClientRect().top;
          var nearBottom =
            window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
          if (notesTop <= 130 || (nearBottom && window.scrollY > 40)) {
            setHomeNavActive("notes");
          } else if (window.scrollY <= 20) {
            setHomeNavActive("edu");
          }
        },
        { passive: true }
      );
    }
  }

  var themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      setTheme(rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark");
    });
  }

  // PV counter client (default: Abacus; override via window.PV_CONFIG for self-hosted Worker + KV)
  var rawPvCfg = window.PV_CONFIG || {};
  var pvCfg = {
    provider: rawPvCfg.provider || "abacus", // "abacus" | "custom"
    baseUrl: String(rawPvCfg.baseUrl || "https://abacus.jasoncameron.dev").replace(/\/+$/, ""),
    namespace: rawPvCfg.namespace || "gaojiachang.github.io",
    timeoutMs: rawPvCfg.timeoutMs || 6000,
    dailyPrefix: rawPvCfg.dailyPrefix || "notes-daily-",
    dailyStartDate: rawPvCfg.dailyStartDate || "",
    dailyConcurrency: rawPvCfg.dailyConcurrency || 5,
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

  function pad2(n) {
    return n < 10 ? "0" + n : String(n);
  }

  // Daily buckets use Beijing time (UTC+8) for consistent date boundaries
  function getBeijingDateStr(offsetDays) {
    var ms = Date.now() + 8 * 3600 * 1000 + (offsetDays || 0) * 86400 * 1000;
    var d = new Date(ms);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  function getDailyPvKey(dateStr) {
    if (!dateStr) return "";
    return normalizePvKey(pvCfg.dailyPrefix + dateStr);
  }

  function readPermDailyPv(dateStr) {
    if (!dateStr) return null;
    try {
      var raw = localStorage.getItem("pv:day:" + pvCfg.namespace + ":" + dateStr);
      if (raw === null) return null;
      var num = Number(raw);
      return isFinite(num) && num >= 0 ? Math.floor(num) : null;
    } catch (e) {
      return null;
    }
  }

  function writePermDailyPv(dateStr, val) {
    if (!dateStr || typeof val !== "number" || !isFinite(val) || val < 0) return;
    try {
      localStorage.setItem("pv:day:" + pvCfg.namespace + ":" + dateStr, String(Math.floor(val)));
    } catch (e) {}
  }

  function runWithConcurrency(items, limit, worker) {
    var max = Math.max(1, Math.min(limit || 5, items.length || 1));
    var cursor = 0;
    var runners = [];
    for (var i = 0; i < max; i++) {
      runners.push(
        (function next() {
          if (cursor >= items.length) return Promise.resolve();
          var item = items[cursor++];
          return Promise.resolve(worker(item)).then(next);
        })()
      );
    }
    return Promise.all(runners);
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
    var totalPvEl = document.getElementById("notes-total-pv");
    var statsToggleBtn = document.getElementById("notes-stats-toggle");
    var statsBodyEl = document.getElementById("notes-stats-body");
    var rangePvEl = document.getElementById("notes-range-pv");
    var chartWrapEl = document.getElementById("notes-chart-wrap");
    var chartSvgEl = document.getElementById("notes-chart-svg");
    var chartStatusEl = document.getElementById("notes-chart-status");
    var chartTooltipEl = document.getElementById("notes-chart-tooltip");
    var rangeBtns = Array.prototype.slice.call(document.querySelectorAll(".notes-range-tabs .range-tab"));

    function updateTotalPvUi() {
      if (!totalPvEl) return;
      var sum = 0;
      var loaded = 0;
      notes.forEach(function (n) {
        var k = getNotePvKey(n);
        if (k && typeof pvCounts[k] === "number" && isFinite(pvCounts[k])) {
          sum += pvCounts[k];
          loaded++;
        }
      });
      var itemEl = totalPvEl.closest ? totalPvEl.closest(".notes-stat-total") : null;
      if (!notes.length) {
        totalPvEl.textContent = "0";
      } else if (loaded > 0) {
        totalPvEl.textContent = formatPv(sum);
        if (itemEl) {
          itemEl.title =
            loaded === notes.length
              ? "全部 " + notes.length + " 篇笔记历史累计浏览量之和：" + formatPv(sum) + "（不受时间范围影响）"
              : "已加载 " + loaded + "/" + notes.length + " 篇笔记历史累计浏览量：" + formatPv(sum);
        }
      } else {
        totalPvEl.textContent = "—";
        if (itemEl) {
          itemEl.title = isFile ? "本地 file:// 无法请求线上 PV" : "全部笔记历史累计浏览量之和（不受时间范围影响）";
        }
      }
    }

    updateTotalPvUi();

    getBatchNotePv(pvKeys).then(function (freshMap) {
      var changed = false;
      Object.keys(freshMap).forEach(function (k) {
        if (pvCounts[k] !== freshMap[k]) {
          pvCounts[k] = freshMap[k];
          changed = true;
        }
      });
      updateTotalPvUi();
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

    // Daily aggregate PV line chart (scheme A: Abacus date-bucketed keys + localStorage cache)
    if (chartWrapEl && chartSvgEl) {
      var SVG_NS = "http://www.w3.org/2000/svg";
      var dailyValues = {};
      var dailyAutoZero = {};
      var dailyFetched = {};
      var dailyPending = {};
      var activeRange = 14;
      var isLoadingDaily = false;
      var activeHoverIdx = -1;
      var lastCoords = [];
      var lastPoints = [];
      var guideLineEl = null;
      var activeDotEl = null;
      var chartPad = { left: 32, right: 14, top: 14, bottom: 24, width: 760, height: 146 };

      try {
        var savedRange = Number(localStorage.getItem("notes:chartRange"));
        if (savedRange === 7 || savedRange === 14 || savedRange === 30) activeRange = savedRange;
      } catch (e) {}

      function getDailyFloorDate(todayStr) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(pvCfg.dailyStartDate) && pvCfg.dailyStartDate <= todayStr) {
          return pvCfg.dailyStartDate;
        }
        var minDate = "";
        notes.forEach(function (n) {
          var d = formatDate(n.createdAt || n.date);
          if (/^\d{4}-\d{2}-\d{2}$/.test(d) && (!minDate || d < minDate)) minDate = d;
        });
        return minDate && minDate <= todayStr ? minDate : "";
      }

      function buildDateRange(days) {
        var list = [];
        for (var i = days - 1; i >= 0; i--) {
          list.push(getBeijingDateStr(-i));
        }
        return list;
      }

      function formatAxisTick(v) {
        if (v >= 1000000) return (v / 1000000).toFixed(v % 1000000 === 0 ? 0 : 1) + "M";
        if (v >= 1000) return (v / 1000).toFixed(v % 1000 === 0 ? 0 : 1) + "k";
        return String(v);
      }

      function niceScaleMax(rawMax) {
        if (!rawMax || rawMax <= 4) return 4;
        if (rawMax <= 8) return 8;
        if (rawMax <= 10) return 10;
        var exp = Math.floor(Math.log(rawMax) / Math.LN10);
        var base = Math.pow(10, exp);
        var mults = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
        for (var i = 0; i < mults.length; i++) {
          var cand = Math.round(mults[i] * base);
          if (cand >= rawMax && cand % 2 === 0) return cand;
        }
        return Math.ceil(rawMax / 2) * 2;
      }

      // Fritsch-Carlson monotone cubic spline (no overshoot / no negative dips on flat zeros)
      function buildMonotonePath(pts) {
        if (!pts.length) return "";
        if (pts.length === 1) return "M " + pts[0].x.toFixed(1) + " " + pts[0].y.toFixed(1);
        if (pts.length === 2) {
          return (
            "M " +
            pts[0].x.toFixed(1) +
            " " +
            pts[0].y.toFixed(1) +
            " L " +
            pts[1].x.toFixed(1) +
            " " +
            pts[1].y.toFixed(1)
          );
        }
        var n = pts.length;
        var dx = [];
        var dy = [];
        var slopes = [];
        for (var i = 0; i < n - 1; i++) {
          dx[i] = pts[i + 1].x - pts[i].x;
          dy[i] = pts[i + 1].y - pts[i].y;
          slopes[i] = dx[i] !== 0 ? dy[i] / dx[i] : 0;
        }
        var tangents = [];
        tangents[0] = slopes[0];
        tangents[n - 1] = slopes[n - 2];
        for (var j = 1; j < n - 1; j++) {
          if (slopes[j - 1] * slopes[j] <= 0) {
            tangents[j] = 0;
          } else {
            var w1 = 2 * dx[j] + dx[j - 1];
            var w2 = dx[j] + 2 * dx[j - 1];
            tangents[j] = (w1 + w2) / (w1 / slopes[j - 1] + w2 / slopes[j]);
          }
        }
        var d = "M " + pts[0].x.toFixed(1) + " " + pts[0].y.toFixed(1);
        for (var k = 0; k < n - 1; k++) {
          var step = dx[k] / 3;
          var cp1x = pts[k].x + step;
          var cp1y = pts[k].y + tangents[k] * step;
          var cp2x = pts[k + 1].x - step;
          var cp2y = pts[k + 1].y - tangents[k + 1] * step;
          d +=
            " C " +
            cp1x.toFixed(1) +
            " " +
            cp1y.toFixed(1) +
            ", " +
            cp2x.toFixed(1) +
            " " +
            cp2y.toFixed(1) +
            ", " +
            pts[k + 1].x.toFixed(1) +
            " " +
            pts[k + 1].y.toFixed(1);
        }
        return d;
      }

      function svgEl(tag, attrs) {
        var el = document.createElementNS(SVG_NS, tag);
        if (attrs) {
          Object.keys(attrs).forEach(function (k) {
            el.setAttribute(k, String(attrs[k]));
          });
        }
        return el;
      }

      function hideTooltip() {
        activeHoverIdx = -1;
        if (guideLineEl) guideLineEl.setAttribute("visibility", "hidden");
        if (activeDotEl) activeDotEl.setAttribute("visibility", "hidden");
        if (chartTooltipEl) chartTooltipEl.hidden = true;
      }

      function showTooltipAt(idx) {
        if (idx < 0 || idx >= lastPoints.length || !lastCoords[idx]) {
          hideTooltip();
          return;
        }
        activeHoverIdx = idx;
        var pt = lastPoints[idx];
        var coord = lastCoords[idx];
        var todayStr = getBeijingDateStr(0);
        if (guideLineEl) {
          guideLineEl.setAttribute("x1", coord.x.toFixed(1));
          guideLineEl.setAttribute("x2", coord.x.toFixed(1));
          guideLineEl.setAttribute("visibility", "visible");
        }
        if (activeDotEl) {
          if (pt.val !== null) {
            activeDotEl.setAttribute("cx", coord.x.toFixed(1));
            activeDotEl.setAttribute("cy", coord.y.toFixed(1));
            activeDotEl.setAttribute("visibility", "visible");
          } else {
            activeDotEl.setAttribute("visibility", "hidden");
          }
        }
        if (chartTooltipEl) {
          var dateLabel = pt.date + (pt.date === todayStr ? " (今日)" : "");
          var valLabel = pt.val !== null ? formatPv(pt.val) + " PV" : "暂无数据";
          chartTooltipEl.innerHTML =
            '<div class="tt-date">' + dateLabel + '</div><div class="tt-val">' + valLabel + "</div>";
          chartTooltipEl.hidden = false;
          var wrapW = chartWrapEl.clientWidth || chartPad.width;
          var ttW = chartTooltipEl.offsetWidth || 96;
          var ttH = chartTooltipEl.offsetHeight || 38;
          var tx = coord.x + 12;
          if (tx + ttW > wrapW - 4) tx = coord.x - ttW - 12;
          if (tx < 4) tx = 4;
          var ty = (pt.val !== null ? coord.y : chartPad.top + 28) - ttH / 2;
          var maxTy = (chartWrapEl.clientHeight || chartPad.height) - chartPad.bottom - ttH - 2;
          if (ty < 4) ty = 4;
          if (ty > maxTy) ty = Math.max(4, maxTy);
          chartTooltipEl.style.transform = "translate(" + Math.round(tx) + "px," + Math.round(ty) + "px)";
        }
      }

      function renderDailyChart() {
        var dates = buildDateRange(activeRange);
        var todayStr = getBeijingDateStr(0);
        var points = dates.map(function (d) {
          var v = Object.prototype.hasOwnProperty.call(dailyValues, d) ? dailyValues[d] : null;
          return { date: d, val: typeof v === "number" && isFinite(v) ? v : null };
        });

        var validCount = 0;
        var fetchedValidCount = 0;
        var queryableCount = 0;
        var rawMax = 0;
        var sumRange = 0;
        points.forEach(function (p) {
          var isAutoZero = !!dailyAutoZero[p.date];
          if (!isAutoZero) queryableCount++;
          if (p.val !== null) {
            validCount++;
            if (!isAutoZero) fetchedValidCount++;
            sumRange += p.val;
            if (p.val > rawMax) rawMax = p.val;
          }
        });

        var yMax = niceScaleMax(rawMax);
        var w = Math.max(260, Math.round(chartWrapEl.clientWidth || 760));
        var h = Math.max(110, Math.round(chartWrapEl.clientHeight || 146));
        var maxTickLen = formatAxisTick(yMax).length;
        var padL = Math.max(32, maxTickLen * 7 + 16);
        var padR = 14;
        var padT = 14;
        var padB = 24;
        var plotW = Math.max(40, w - padL - padR);
        var plotH = Math.max(40, h - padT - padB);
        var baseY = padT + plotH;
        chartPad = { left: padL, right: padR, top: padT, bottom: padB, width: w, height: h };

        chartSvgEl.setAttribute("viewBox", "0 0 " + w + " " + h);
        chartSvgEl.innerHTML = "";

        // Gradient uses currentColor bound to var(--accent) so theme switching stays instant
        var defs = svgEl("defs");
        var grad = svgEl("linearGradient", {
          id: "notes-chart-grad",
          x1: "0",
          y1: "0",
          x2: "0",
          y2: "1",
          style: "color: var(--accent);",
        });
        grad.appendChild(svgEl("stop", { offset: "0%", "stop-color": "currentColor", "stop-opacity": "0.18" }));
        grad.appendChild(svgEl("stop", { offset: "100%", "stop-color": "currentColor", "stop-opacity": "0" }));
        defs.appendChild(grad);
        chartSvgEl.appendChild(defs);

        // Horizontal Y ticks: 0, yMax/2, yMax
        [0, yMax / 2, yMax].forEach(function (tv) {
          var y = baseY - (tv / yMax) * plotH;
          chartSvgEl.appendChild(
            svgEl("line", {
              x1: padL,
              y1: y.toFixed(1),
              x2: (w - padR).toFixed(1),
              y2: y.toFixed(1),
              class: tv === 0 ? "notes-chart-axis" : "notes-chart-grid",
            })
          );
          var lbl = svgEl("text", {
            x: (padL - 10).toFixed(1),
            y: (y + 3.5).toFixed(1),
            "text-anchor": "end",
            class: "notes-chart-tick",
          });
          lbl.textContent = formatAxisTick(tv);
          chartSvgEl.appendChild(lbl);
        });

        var coords = points.map(function (p, i) {
          var ratio = points.length > 1 ? i / (points.length - 1) : 0.5;
          var x = padL + ratio * plotW;
          var y = p.val !== null ? baseY - (p.val / yMax) * plotH : baseY;
          return { x: x, y: y, valid: p.val !== null, val: p.val, date: p.date };
        });

        // X-axis date ticks (evenly spaced, always including first & last without overlap)
        var maxLabels = w < 420 ? 4 : activeRange === 7 ? 7 : 6;
        var tickSet = {};
        if (points.length <= maxLabels) {
          for (var ti = 0; ti < points.length; ti++) tickSet[ti] = true;
        } else {
          tickSet[0] = true;
          tickSet[points.length - 1] = true;
          var intervals = maxLabels - 1;
          for (var s = 1; s < intervals; s++) {
            tickSet[Math.round((s * (points.length - 1)) / intervals)] = true;
          }
        }
        Object.keys(tickSet).forEach(function (key) {
          var i = Number(key);
          var anchor = i === 0 ? "start" : i === points.length - 1 ? "end" : "middle";
          var txt = svgEl("text", {
            x: coords[i].x.toFixed(1),
            y: (h - 6).toFixed(1),
            "text-anchor": anchor,
            class: "notes-chart-tick",
          });
          txt.textContent = points[i].date === todayStr ? "今日" : points[i].date.slice(5);
          chartSvgEl.appendChild(txt);
        });

        // Split valid coordinates into contiguous runs so missing days show dashed gaps
        var runs = [];
        var curRun = [];
        coords.forEach(function (c) {
          if (c.valid) {
            curRun.push(c);
          } else if (curRun.length) {
            runs.push(curRun);
            curRun = [];
          }
        });
        if (curRun.length) runs.push(curRun);

        runs.forEach(function (run, rIdx) {
          if (rIdx > 0) {
            var prev = runs[rIdx - 1][runs[rIdx - 1].length - 1];
            var next = run[0];
            chartSvgEl.appendChild(
              svgEl("line", {
                x1: prev.x.toFixed(1),
                y1: prev.y.toFixed(1),
                x2: next.x.toFixed(1),
                y2: next.y.toFixed(1),
                class: "notes-chart-gap",
              })
            );
          }
          if (run.length >= 2) {
            var lineD = buildMonotonePath(run);
            var areaD =
              lineD +
              " L " +
              run[run.length - 1].x.toFixed(1) +
              " " +
              baseY.toFixed(1) +
              " L " +
              run[0].x.toFixed(1) +
              " " +
              baseY.toFixed(1) +
              " Z";
            chartSvgEl.appendChild(svgEl("path", { d: areaD, fill: "url(#notes-chart-grad)" }));
            chartSvgEl.appendChild(svgEl("path", { d: lineD, class: "notes-chart-line" }));
          }
        });

        // Point markers
        var dotR = activeRange >= 30 ? 2.1 : 2.8;
        coords.forEach(function (c) {
          if (!c.valid) return;
          var isToday = c.date === todayStr;
          if (isToday) {
            chartSvgEl.appendChild(
              svgEl("circle", {
                cx: c.x.toFixed(1),
                cy: c.y.toFixed(1),
                r: "6.5",
                class: "notes-chart-halo",
              })
            );
          }
          if (activeRange <= 14 || isToday || c.val > 0) {
            chartSvgEl.appendChild(
              svgEl("circle", {
                cx: c.x.toFixed(1),
                cy: c.y.toFixed(1),
                r: isToday ? "3.4" : String(dotR),
                class: "notes-chart-dot" + (isToday ? " is-today" : ""),
              })
            );
          }
        });

        // Reusable hover elements (hidden until pointer/keyboard interaction)
        guideLineEl = svgEl("line", {
          x1: "0",
          y1: padT,
          x2: "0",
          y2: baseY,
          class: "notes-chart-guide",
          visibility: "hidden",
        });
        chartSvgEl.appendChild(guideLineEl);
        activeDotEl = svgEl("circle", {
          cx: "0",
          cy: "0",
          r: "4.6",
          class: "notes-chart-active-dot",
          visibility: "hidden",
        });
        chartSvgEl.appendChild(activeDotEl);

        lastCoords = coords;
        lastPoints = points;

        // Status message overlay
        if (chartStatusEl) {
          var statusMsg = "";
          if (isFile) {
            statusMsg = "本地 file:// 预览无法请求线上 PV";
          } else if (isLoadingDaily && queryableCount > 0 && fetchedValidCount === 0) {
            statusMsg = "正在加载单日热度…";
          } else if (!isLoadingDaily && queryableCount > 0 && fetchedValidCount === 0) {
            statusMsg = "PV 服务暂不可用";
          } else if (!isLoadingDaily && rawMax === 0) {
            statusMsg = "单日热度自启用日起按北京时间每日记录";
          }
          chartStatusEl.textContent = statusMsg;
          chartStatusEl.hidden = !statusMsg;
        }

        if (rangePvEl) {
          var hasRealData = !isFile && (queryableCount === 0 || fetchedValidCount > 0);
          rangePvEl.textContent = activeRange + "d PV " + (hasRealData ? formatPv(sumRange) : "—");
        }

        chartWrapEl.setAttribute(
          "aria-label",
          "近 " + activeRange + " 天单日热度折线图，合计 " + (validCount > 0 ? formatPv(sumRange) + " PV" : "暂无数据")
        );

        if (activeHoverIdx >= 0 && activeHoverIdx < points.length) {
          showTooltipAt(activeHoverIdx);
        }
      }

      function updateRangeTabsUi() {
        rangeBtns.forEach(function (btn) {
          var d = Number(btn.dataset.days);
          var isAct = d === activeRange;
          btn.classList.toggle("active", isAct);
          btn.setAttribute("aria-pressed", isAct ? "true" : "false");
        });
      }

      function loadDailyRange(days) {
        activeRange = days;
        updateRangeTabsUi();
        hideTooltip();

        var dates = buildDateRange(days);
        var todayStr = getBeijingDateStr(0);
        var permCutoff = getBeijingDateStr(-2); // Past days >= 2d old are safely immutable
        var floorDate = getDailyFloorDate(todayStr);
        var toFetch = [];

        dates.forEach(function (d) {
          if (isFile) return;
          if (floorDate && d < floorDate) {
            // Strictly before first note published: zero without unnecessary 404 requests
            dailyValues[d] = 0;
            dailyAutoZero[d] = true;
            return;
          }
          delete dailyAutoZero[d];
          if (d <= permCutoff) {
            var perm = readPermDailyPv(d);
            if (perm !== null) {
              dailyValues[d] = perm;
              dailyFetched[d] = true;
              return;
            }
          } else {
            var sess = readCachedPv(getDailyPvKey(d));
            if (sess !== null && !Object.prototype.hasOwnProperty.call(dailyValues, d)) {
              dailyValues[d] = sess;
            }
          }
          if (!dailyFetched[d] && !dailyPending[d]) {
            toFetch.push(d);
          }
        });

        if (!toFetch.length || isFile) {
          isLoadingDaily = false;
          renderDailyChart();
          return;
        }

        isLoadingDaily = true;
        renderDailyChart();
        toFetch.forEach(function (d) {
          dailyPending[d] = true;
        });

        var done;
        if (pvCfg.provider === "custom") {
          var keys = toFetch.map(getDailyPvKey);
          done = getBatchNotePv(keys).then(function (map) {
            toFetch.forEach(function (d) {
              var k = getDailyPvKey(d);
              delete dailyPending[d];
              if (Object.prototype.hasOwnProperty.call(map, k)) {
                dailyValues[d] = map[k];
                dailyFetched[d] = true;
                if (d <= permCutoff) writePermDailyPv(d, map[k]);
              }
            });
          });
        } else {
          // Prioritize today & recent days first inside concurrency pool
          var ordered = toFetch.slice().reverse();
          done = runWithConcurrency(ordered, pvCfg.dailyConcurrency, function (d) {
            return getNotePv(getDailyPvKey(d)).then(function (v) {
              delete dailyPending[d];
              if (v !== null) {
                dailyValues[d] = v;
                dailyFetched[d] = true;
                if (d <= permCutoff) writePermDailyPv(d, v);
              }
            });
          });
        }

        done.then(function () {
          isLoadingDaily = Object.keys(dailyPending).length > 0;
          if (!statsBodyEl || !statsBodyEl.hidden) renderDailyChart();
        });
      }

      function nearestIdxFromClientX(clientX) {
        if (!lastCoords.length) return -1;
        var rect = chartWrapEl.getBoundingClientRect();
        var relX = clientX - rect.left;
        var best = 0;
        var bestDist = Math.abs(lastCoords[0].x - relX);
        for (var i = 1; i < lastCoords.length; i++) {
          var dist = Math.abs(lastCoords[i].x - relX);
          if (dist < bestDist) {
            bestDist = dist;
            best = i;
          }
        }
        return best;
      }

      chartWrapEl.addEventListener("mousemove", function (e) {
        if (isFile || !lastPoints.length) return;
        showTooltipAt(nearestIdxFromClientX(e.clientX));
      });
      chartWrapEl.addEventListener("mouseleave", hideTooltip);
      chartWrapEl.addEventListener(
        "touchstart",
        function (e) {
          if (isFile || !e.touches || !e.touches.length) return;
          showTooltipAt(nearestIdxFromClientX(e.touches[0].clientX));
        },
        { passive: true }
      );
      chartWrapEl.addEventListener(
        "touchmove",
        function (e) {
          if (isFile || !e.touches || !e.touches.length) return;
          showTooltipAt(nearestIdxFromClientX(e.touches[0].clientX));
        },
        { passive: true }
      );
      chartWrapEl.addEventListener("keydown", function (e) {
        if (isFile || !lastPoints.length) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          var prev = activeHoverIdx < 0 ? lastPoints.length - 1 : Math.max(0, activeHoverIdx - 1);
          showTooltipAt(prev);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          var next = activeHoverIdx < 0 ? 0 : Math.min(lastPoints.length - 1, activeHoverIdx + 1);
          showTooltipAt(next);
        } else if (e.key === "Escape") {
          hideTooltip();
        }
      });
      chartWrapEl.addEventListener("blur", hideTooltip);

      rangeBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var d = Number(btn.dataset.days);
          if (d !== 7 && d !== 14 && d !== 30) return;
          try {
            localStorage.setItem("notes:chartRange", String(d));
          } catch (e) {}
          loadDailyRange(d);
        });
      });

      if (typeof ResizeObserver === "function") {
        var ro = new ResizeObserver(function () {
          if (statsBodyEl && statsBodyEl.hidden) return;
          if (chartWrapEl.clientWidth > 0) renderDailyChart();
        });
        ro.observe(chartWrapEl);
      } else {
        var resizeTimer = null;
        window.addEventListener("resize", function () {
          if (statsBodyEl && statsBodyEl.hidden) return;
          clearTimeout(resizeTimer);
          resizeTimer = setTimeout(renderDailyChart, 120);
        });
      }

      // Collapsed by default; lazy-load daily buckets only when expanded
      var isStatsExpanded = false;
      updateRangeTabsUi();

      if (statsToggleBtn && statsBodyEl) {
        statsToggleBtn.addEventListener("click", function () {
          isStatsExpanded = !isStatsExpanded;
          statsToggleBtn.setAttribute("aria-expanded", isStatsExpanded ? "true" : "false");
          statsBodyEl.hidden = !isStatsExpanded;
          if (isStatsExpanded) {
            loadDailyRange(activeRange);
          } else {
            hideTooltip();
          }
        });
      } else {
        loadDailyRange(activeRange);
      }
    }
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
        title: "edu",
        url: pageUrl("edu"),
        section: "Section",
        body: "Jiachang Gao 高家昌 BUPT Beijing University of Posts and Telecommunications Education edu about",
        fetchable: false,
      },
      {
        title: "notes",
        url: pageUrl("notes"),
        section: "Section",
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
      a.addEventListener("click", function () {
        closeSearch();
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
      var targetUrl = currentItems[selectedIdx].url;
      closeSearch();
      window.location.href = targetUrl;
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

    // Detail-page PV display & hit (auto-injected below .note-title)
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
      pvBar.className = "note-pv-bar";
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

      // Record daily aggregate PV bucket (Beijing time UTC+8; skipped on localhost & file://)
      if (!isLocalHost && (matchedNote || !notes.length)) {
        var todayDailyKey = getDailyPvKey(getBeijingDateStr(0));
        if (todayDailyKey) hitNotePv(todayDailyKey);
      }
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

        var contentEl = tocNav.nextElementSibling || prose;
        var tocMql = window.matchMedia("(max-width: 1223px)");
        var wasStacked = tocMql.matches;
        var lastWidth = window.innerWidth;
        var isAdjustingScroll = false;
        var adjustRaf = 0;
        var scrollAnchor = { mode: "top", el: null, top: 0 };
        var ANCHOR_SELECTOR =
          "h1, h2, h3, h4, p, li, figure, .motive-box, .katex-display, pre, blockquote, table";

        var captureScrollAnchor = function () {
          if (isAdjustingScroll || window.innerWidth !== lastWidth) return;
          if (window.scrollY < 24) {
            scrollAnchor = { mode: "top", el: null, top: 0 };
            return;
          }
          var navOffset = 74;
          if (tocMql.matches && contentEl.getBoundingClientRect().top > navOffset) {
            scrollAnchor = { mode: "toc", el: null, top: 0 };
            return;
          }
          var blocks = contentEl.querySelectorAll(ANCHOR_SELECTOR);
          for (var i = 0; i < blocks.length; i++) {
            var rect = blocks[i].getBoundingClientRect();
            if (rect.height > 0 && rect.bottom > navOffset) {
              scrollAnchor = { mode: "el", el: blocks[i], top: rect.top };
              return;
            }
          }
        };

        var instantScrollTo = function (targetY) {
          var root = document.documentElement;
          var prevBehavior = root.style.scrollBehavior;
          isAdjustingScroll = true;
          root.style.scrollBehavior = "auto";
          window.scrollTo(0, Math.max(0, targetY));
          root.style.scrollBehavior = prevBehavior;
          if (adjustRaf) cancelAnimationFrame(adjustRaf);
          adjustRaf = requestAnimationFrame(function () {
            isAdjustingScroll = false;
            adjustRaf = 0;
          });
        };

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
          captureScrollAnchor();
        };

        var syncScrollOnResize = function () {
          var curWidth = window.innerWidth;
          var isStacked = tocMql.matches;
          if (curWidth === lastWidth && isStacked === wasStacked) return;

          if (scrollAnchor.mode === "el" && scrollAnchor.el && scrollAnchor.el.isConnected) {
            var delta = scrollAnchor.el.getBoundingClientRect().top - scrollAnchor.top;
            if (Math.abs(delta) >= 1) {
              instantScrollTo(window.scrollY + delta);
            }
          } else if (scrollAnchor.mode === "toc" && wasStacked && !isStacked) {
            instantScrollTo(0);
            scrollAnchor = { mode: "top", el: null, top: 0 };
          }

          lastWidth = curWidth;
          wasStacked = isStacked;
          onScrollToc();
        };

        window.addEventListener("scroll", onScrollToc, { passive: true });
        window.addEventListener("resize", syncScrollOnResize, { passive: true });
        if (tocMql.addEventListener) {
          tocMql.addEventListener("change", syncScrollOnResize);
        } else if (tocMql.addListener) {
          tocMql.addListener(syncScrollOnResize);
        }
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
