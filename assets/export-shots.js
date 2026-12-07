(function () {
  var CARD_WIDTH = 640; // Rendered at scale 2 => 1280px wide crisp PNG
  var SCALE = 2;
  var PAD_X = 36;
  var PAD_TOP = 24;
  var PAD_BOTTOM = 26;
  var PAD_Y = PAD_TOP + PAD_BOTTOM;
  var INNER_WIDTH = CARD_WIDTH - PAD_X * 2;
  var TARGET_H = Math.round((CARD_WIDTH * 4) / 3); // 853px (~3:4)
  var MIN_SOFT_H = Math.round(TARGET_H * 0.78); // 665px
  var MAX_SOFT_H = Math.round(TARGET_H * 1.25); // 1066px
  var MAX_HARD_H = Math.round(TARGET_H * 1.55); // 1322px (single taller block still allowed)

  var exporting = false;
  var toastEl = null;
  var toastTimer = null;

  function showToast(msg, durationMs, isError) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "shot-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastEl.textContent = msg;
    toastEl.classList.toggle("is-error", !!isError);
    toastEl.classList.add("is-visible");
    if (durationMs && durationMs > 0) {
      toastTimer = setTimeout(function () {
        if (toastEl) toastEl.classList.remove("is-visible");
      }, durationMs);
    }
  }

  function nextFrame() {
    return new Promise(function (resolve) {
      requestAnimationFrame(function () {
        requestAnimationFrame(resolve);
      });
    });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        resolve(String(reader.result || ""));
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = function () {
        reject(new Error("Failed to load " + src));
      };
      document.head.appendChild(s);
    });
  }

  function ensureModernScreenshot(relRoot) {
    if (window.modernScreenshot && typeof window.modernScreenshot.domToBlob === "function") {
      return Promise.resolve(window.modernScreenshot);
    }
    return loadScript(relRoot + "assets/vendor/modern-screenshot.min.js").then(function () {
      if (!window.modernScreenshot || typeof window.modernScreenshot.domToBlob !== "function") {
        throw new Error("modernScreenshot unavailable");
      }
      return window.modernScreenshot;
    });
  }

  function ensureImagesDecoded(container) {
    var imgs = Array.prototype.slice.call(container.querySelectorAll("img"));
    return Promise.all(
      imgs.map(function (img) {
        try {
          if (img.loading === "lazy") img.loading = "eager";
        } catch (e) {}
        var waitLoad;
        if (img.complete && img.naturalWidth > 0) {
          waitLoad = Promise.resolve();
        } else {
          waitLoad = new Promise(function (resolve) {
            var done = function () {
              img.removeEventListener("load", done);
              img.removeEventListener("error", done);
              resolve();
            };
            img.addEventListener("load", done);
            img.addEventListener("error", done);
            setTimeout(done, 8000);
          });
        }
        return waitLoad.then(function () {
          if (typeof img.decode === "function") {
            return img.decode().catch(function () {});
          }
        });
      })
    );
  }

  // Collect only loaded same-origin @font-face rules and inline them once as base64 woff2
  function buildEmbeddedFontCss(fetchAsDataUrl) {
    var loadedKeys = null;
    if (document.fonts && document.fonts.size > 0) {
      loadedKeys = {};
      document.fonts.forEach(function (ff) {
        if (ff.status === "loaded") {
          var fam = String(ff.family || "").replace(/^["']|["']$/g, "");
          var weight = String(ff.weight || "400");
          var style = String(ff.style || "normal");
          loadedKeys[fam + "|" + weight + "|" + style] = true;
          loadedKeys[fam] = true;
        }
      });
    }

    var jobs = [];
    Array.prototype.slice.call(document.styleSheets).forEach(function (sheet) {
      var rules;
      try {
        rules = sheet.cssRules;
      } catch (e) {
        return;
      }
      if (!rules) return;
      var baseHref = sheet.href || window.location.href;
      Array.prototype.slice.call(rules).forEach(function (rule) {
        if (rule.type !== CSSRule.FONT_FACE_RULE) return;
        var cssText = rule.cssText || "";
        var famMatch = cssText.match(/font-family:\s*([^;]+)/i);
        var fam = famMatch ? famMatch[1].trim().replace(/^["']|["']$/g, "") : "";
        var isKatex = fam.indexOf("KaTeX_") === 0;
        if (!isKatex && loadedKeys && fam && !loadedKeys[fam]) return;

        var urls = [];
        cssText.replace(/url\((['"]?)([^)'"]+)\1\)/g, function (_m, _q, u) {
          if (u && u.indexOf("data:") !== 0) urls.push(u);
          return _m;
        });
        if (!urls.length) return;

        jobs.push(
          Promise.all(
            urls.map(function (rawUrl) {
              var absUrl;
              try {
                absUrl = new URL(rawUrl, baseHref).href;
              } catch (e) {
                return Promise.resolve({ raw: rawUrl, data: null });
              }
              return fetchAsDataUrl(absUrl).then(function (dataUrl) {
                if (dataUrl && /\.woff2(?:[?#]|$)/i.test(absUrl) && dataUrl.indexOf("data:font/woff2") !== 0) {
                  dataUrl = dataUrl.replace(/^data:[^;]*;/, "data:font/woff2;");
                }
                return { raw: rawUrl, data: dataUrl || null };
              });
            })
          ).then(function (resolved) {
            var out = cssText;
            var ok = true;
            resolved.forEach(function (item) {
              if (!item.data) {
                ok = false;
                return;
              }
              out = out.split(item.raw).join(item.data);
            });
            return ok ? out : "";
          })
        );
      });
    });

    return Promise.all(jobs).then(function (parts) {
      return parts.filter(Boolean).join("\n");
    });
  }

  function cloneNodeWithCanvas(node) {
    var clone = node.cloneNode(true);
    var srcCanvases = node.querySelectorAll ? node.querySelectorAll("canvas") : [];
    var dstCanvases = clone.querySelectorAll ? clone.querySelectorAll("canvas") : [];
    for (var i = 0; i < srcCanvases.length && i < dstCanvases.length; i++) {
      try {
        var dataUrl = srcCanvases[i].toDataURL("image/png");
        var img = document.createElement("img");
        img.src = dataUrl;
        img.style.width = srcCanvases[i].getBoundingClientRect().width + "px";
        img.style.maxWidth = "100%";
        img.style.height = "auto";
        dstCanvases[i].parentNode.replaceChild(img, dstCanvases[i]);
      } catch (e) {}
    }
    if (clone.querySelectorAll) {
      clone.querySelectorAll(".copy-code-btn, .shot-ignore").forEach(function (el) {
        el.remove();
      });
    }
    return clone;
  }

  function isTransparentWrapper(el) {
    var tag = el.tagName;
    if (tag === "SECTION" || tag === "ARTICLE" || tag === "MAIN") return el.children.length > 1;
    if (tag !== "DIV" || el.children.length < 2) return false;
    if (
      el.classList.contains("motive-box") ||
      el.classList.contains("katex-display") ||
      el.classList.contains("code-wrap") ||
      el.classList.contains("group-card") ||
      el.classList.contains("mermaid") ||
      el.classList.contains("shot-keep")
    ) {
      return false;
    }
    var h = el.getBoundingClientRect().height;
    if (h <= MAX_SOFT_H * 0.85) return false;
    var cs = getComputedStyle(el);
    if (cs.display === "grid" || cs.display === "flex") {
      // Unwrap tall multi-card grids/stacks so individual cards paginate cleanly
      return true;
    }
    var hasBg = cs.backgroundColor && cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent";
    var hasBorder =
      parseFloat(cs.borderTopWidth) > 0 ||
      parseFloat(cs.borderBottomWidth) > 0 ||
      parseFloat(cs.borderLeftWidth) > 0 ||
      parseFloat(cs.borderRightWidth) > 0;
    return !hasBg && !hasBorder;
  }

  function flattenTopBlocks(container) {
    var out = [];
    Array.prototype.slice.call(container.children).forEach(function (el) {
      var tag = el.tagName;
      if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || el.classList.contains("shot-ignore")) {
        return;
      }
      if (el.hidden || getComputedStyle(el).display === "none") return;
      if (isTransparentWrapper(el)) {
        out = out.concat(flattenTopBlocks(el));
      } else {
        out.push(el);
      }
    });
    return out;
  }

  function shrinkWideElements(root) {
    // 1. Scale wide KaTeX display equations proportionally so none clip horizontally
    root.querySelectorAll(".katex-display").forEach(function (el) {
      var inner = el.querySelector(".katex");
      if (!inner) return;
      var w = inner.scrollWidth;
      if (w > INNER_WIDTH - 4) {
        var ratio = Math.max(0.64, (INNER_WIDTH - 6) / w);
        inner.style.fontSize = (ratio * 100).toFixed(1) + "%";
      }
      el.style.overflowX = "visible";
    });

    // 2. Collapse cramped 3+ column CSS grids to a clean single column on 560px content width
    root.querySelectorAll("div").forEach(function (el) {
      var cs = getComputedStyle(el);
      if (cs.display === "grid") {
        var cols = (cs.gridTemplateColumns || "").trim().split(/\s+/).filter(Boolean);
        if (cols.length >= 3) {
          el.style.gridTemplateColumns = "1fr";
        }
      }
    });

    // 3. Scale down wide tables so all columns stay visible without clipping
    root.querySelectorAll("table").forEach(function (tbl) {
      var w = tbl.scrollWidth;
      if (w > INNER_WIDTH) {
        var ratio = Math.max(0.62, INNER_WIDTH / w);
        tbl.style.fontSize = (ratio * 100).toFixed(1) + "%";
        tbl.style.width = "100%";
      }
    });

    // 4. Prevent sub-pixel computed-width wrapping on single-line inline badges/pills
    root.querySelectorAll("span, a").forEach(function (el) {
      if (el.closest(".katex")) return;
      var cs = getComputedStyle(el);
      if (cs.display === "inline-flex" || cs.display === "inline-block") {
        var r = el.getBoundingClientRect();
        if (r.width > 0 && r.width < INNER_WIDTH * 0.88 && r.height <= parseFloat(cs.lineHeight || "24") * 1.45) {
          el.style.whiteSpace = "nowrap";
        }
      }
    });
  }

  function makeAtomicUnits(titleEl, proseEl) {
    var units = [];
    var listGroupCounter = 0;

    if (titleEl && !proseEl.contains(titleEl)) {
      units.push({
        nodes: [cloneNodeWithCanvas(titleEl)],
        isHeading: true,
        isMajorStart: false,
        isMotiveBox: false,
        isDisplayMath: false,
        endsWithColon: false,
        listMeta: null,
      });
    }

    var children = flattenTopBlocks(proseEl);
    var idx = 0;
    while (idx < children.length) {
      var el = children[idx];
      var tag = el.tagName;

      // Bind heading (h2/h3) + immediate subtitle/meta badges together
      if (tag === "H2" || tag === "H3") {
        var groupNodes = [cloneNodeWithCanvas(el)];
        var k = idx + 1;
        while (
          k < children.length &&
          (children[k].classList.contains("paper-fulltitle") ||
            children[k].classList.contains("paper-meta") ||
            children[k].classList.contains("lead-meta"))
        ) {
          groupNodes.push(cloneNodeWithCanvas(children[k]));
          k++;
        }
        units.push({
          nodes: groupNodes,
          isHeading: true,
          isMajorStart: true,
          isMotiveBox: false,
          isDisplayMath: false,
          endsWithColon: false,
          listMeta: null,
        });
        idx = k;
        continue;
      }

      // Split tall UL/OL by whole LI items; keep short lists together
      if ((tag === "UL" || tag === "OL") && el.children.length > 1) {
        var estH = el.getBoundingClientRect().height;
        if (estH > 320) {
          listGroupCounter++;
          var gid = listGroupCounter;
          var baseStart = tag === "OL" ? parseInt(el.getAttribute("start") || "1", 10) || 1 : 1;
          var cls = el.className || "";
          Array.prototype.slice.call(el.children).forEach(function (li, liIdx) {
            var liClone = cloneNodeWithCanvas(li);
            var wrap = document.createElement(tag.toLowerCase());
            if (cls) wrap.className = cls;
            if (tag === "OL") wrap.setAttribute("start", String(baseStart + liIdx));
            wrap.appendChild(liClone.cloneNode(true));
            units.push({
              nodes: [wrap],
              isHeading: false,
              isMajorStart: false,
              isMotiveBox: false,
              isDisplayMath: false,
              endsWithColon: false,
              listMeta: {
                id: gid,
                tag: tag.toLowerCase(),
                className: cls,
                index: baseStart + liIdx,
                liClone: liClone,
              },
            });
          });
          idx++;
          continue;
        }
      }

      var clone = cloneNodeWithCanvas(el);
      var isHeading = /^H[1-6]$/.test(tag);
      var isMotive = el.classList.contains("motive-box");
      var isDisplayMath =
        el.classList.contains("katex-display") ||
        (el.children.length === 1 && el.firstElementChild.classList.contains("katex-display"));
      var trimmedText = (el.textContent || "").trim();
      var endsWithColon = tag === "P" && /[:：]$/.test(trimmedText);

      units.push({
        nodes: [clone],
        isHeading: isHeading,
        isMajorStart: tag === "H1",
        isMotiveBox: isMotive,
        isDisplayMath: isDisplayMath,
        endsWithColon: endsWithColon,
        listMeta: null,
      });
      idx++;
    }

    return units;
  }

  function buildPageFragment(units, startIdx, endIdx) {
    var frag = document.createDocumentFragment();
    var i = startIdx;
    while (i < endIdx) {
      var u = units[i];
      if (u.listMeta) {
        var listEl = document.createElement(u.listMeta.tag);
        if (u.listMeta.className) listEl.className = u.listMeta.className;
        if (u.listMeta.tag === "ol" && u.listMeta.index !== 1) {
          listEl.setAttribute("start", String(u.listMeta.index));
        }
        var gid = u.listMeta.id;
        while (i < endIdx && units[i].listMeta && units[i].listMeta.id === gid) {
          listEl.appendChild(units[i].listMeta.liClone.cloneNode(true));
          i++;
        }
        frag.appendChild(listEl);
      } else {
        u.nodes.forEach(function (n) {
          frag.appendChild(n.cloneNode(true));
        });
        i++;
      }
    }
    return frag;
  }

  function inlineFragmentImages(root, fetchAsDataUrl) {
    var imgs = Array.prototype.slice.call(root.querySelectorAll("img"));
    return Promise.all(
      imgs.map(function (img) {
        img.loading = "eager";
        var src = img.getAttribute("src") || "";
        if (!src || src.indexOf("data:") === 0) return Promise.resolve();
        var abs;
        try {
          abs = new URL(src, window.location.href).href;
        } catch (e) {
          return Promise.resolve();
        }
        return fetchAsDataUrl(abs).then(function (dataUrl) {
          if (dataUrl) img.setAttribute("src", dataUrl);
        });
      })
    );
  }

  function measureUnits(units, measureProse, fetchAsDataUrl) {
    var frag = document.createDocumentFragment();
    var refs = [];
    var i = 0;
    while (i < units.length) {
      var u = units[i];
      if (u.listMeta) {
        var listEl = document.createElement(u.listMeta.tag);
        if (u.listMeta.className) listEl.className = u.listMeta.className;
        if (u.listMeta.tag === "ol" && u.listMeta.index !== 1) {
          listEl.setAttribute("start", String(u.listMeta.index));
        }
        var gid = u.listMeta.id;
        while (i < units.length && units[i].listMeta && units[i].listMeta.id === gid) {
          var liNode = units[i].listMeta.liClone.cloneNode(true);
          listEl.appendChild(liNode);
          refs.push({ first: liNode, last: liNode });
          i++;
        }
        frag.appendChild(listEl);
      } else {
        var mounted = u.nodes.map(function (n) {
          var c = n.cloneNode(true);
          frag.appendChild(c);
          return c;
        });
        refs.push({ first: mounted[0], last: mounted[mounted.length - 1] });
        i++;
      }
    }

    return inlineFragmentImages(frag, fetchAsDataUrl)
      .then(function () {
        measureProse.innerHTML = "";
        measureProse.appendChild(frag);
        return ensureImagesDecoded(measureProse);
      })
      .then(nextFrame)
      .then(function () {
        shrinkWideElements(measureProse);
        var baseTop = measureProse.getBoundingClientRect().top;
        return refs.map(function (r) {
          var t = r.first.getBoundingClientRect().top - baseTop;
          var b = r.last.getBoundingClientRect().bottom - baseTop;
          return { top: t, bottom: b, height: Math.max(0, b - t) };
        });
      });
  }

  // Optimal DP pagination balancing heights close to 3:4 while keeping whole blocks & semantic pairs
  function computePages(units, boxes) {
    var n = units.length;
    if (n === 0) return [];

    var dp = new Array(n + 1);
    var prev = new Array(n + 1);
    for (var k = 0; k <= n; k++) {
      dp[k] = Infinity;
      prev[k] = -1;
    }
    dp[0] = 0;

    for (var i = 0; i < n; i++) {
      if (!isFinite(dp[i])) continue;
      for (var j = i + 1; j <= n; j++) {
        var innerH = boxes[j - 1].bottom - boxes[i].top;
        var cardH = innerH + PAD_Y;
        var isSingle = j === i + 1;

        if (!isSingle && cardH > MAX_HARD_H) break;

        var diff = (cardH - TARGET_H) / TARGET_H;
        var cost = diff * diff * 100;

        if (cardH < MIN_SOFT_H) {
          var under = (MIN_SOFT_H - cardH) / TARGET_H;
          cost += under * under * 380;
        } else if (cardH > MAX_SOFT_H) {
          var over = (cardH - MAX_SOFT_H) / TARGET_H;
          cost += over * over * 340;
        }

        if (j === n && cardH < TARGET_H * 0.55) {
          cost += 160;
        }

        // Semantic break penalties between unit[j-1] and unit[j]
        if (j < n) {
          var lastU = units[j - 1];
          var nextU = units[j];

          if (lastU.isHeading) {
            cost += 12000;
          }
          if (lastU.endsWithColon && (nextU.isDisplayMath || nextU.listMeta)) {
            cost += 220;
          } else if (nextU.isDisplayMath) {
            cost += 120;
          }
          if (lastU.isMotiveBox && nextU.isMotiveBox) {
            cost += 85;
          }
          if (lastU.listMeta && nextU.listMeta && lastU.listMeta.id === nextU.listMeta.id) {
            cost += 28;
          }
          // Gentle preference to start a new major section/paper cleanly at top of a card
          if (nextU.isMajorStart) {
            cost -= 16;
          }
        }

        var total = dp[i] + cost;
        if (total < dp[j]) {
          dp[j] = total;
          prev[j] = i;
        }
      }
    }

    var pages = [];
    var cur = n;
    while (cur > 0) {
      var p = prev[cur];
      if (p < 0) p = cur - 1;
      pages.push([p, cur]);
      cur = p;
    }
    pages.reverse();
    return pages;
  }

  // Zero-dependency standard PKZIP (STORE method 0) archive builder for already-compressed PNGs
  var crcTable = (function () {
    var table = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c >>> 0;
    }
    return table;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) {
      c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildZipBlob(files) {
    var encoder = new TextEncoder();
    var now = new Date();
    var dosTime =
      ((now.getHours() & 0x1f) << 11) |
      ((now.getMinutes() & 0x3f) << 5) |
      ((now.getSeconds() >> 1) & 0x1f);
    var dosDate =
      (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) |
      (((now.getMonth() + 1) & 0x0f) << 5) |
      (now.getDate() & 0x1f);

    var localParts = [];
    var centralParts = [];
    var offset = 0;

    files.forEach(function (f) {
      var nameBytes = encoder.encode(f.name);
      var data = f.bytes;
      var crc = crc32(data);

      var lfh = new ArrayBuffer(30);
      var lv = new DataView(lfh);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true); // STORE (no compression)
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);

      localParts.push(new Uint8Array(lfh), nameBytes, data);

      var cdh = new ArrayBuffer(46);
      var cv = new DataView(cdh);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);

      centralParts.push(new Uint8Array(cdh), nameBytes);
      offset += 30 + nameBytes.length + data.length;
    });

    var centralSize = centralParts.reduce(function (sum, arr) {
      return sum + arr.length;
    }, 0);

    var eocd = new ArrayBuffer(22);
    var ev = new DataView(eocd);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob(localParts.concat(centralParts, [new Uint8Array(eocd)]), {
      type: "application/zip",
    });
  }

  function triggerDownload(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 10000);
  }

  function getNoteSlug() {
    var path = window.location.pathname || "";
    var match = path.match(/([^/]+?)(?:\.html?)?$/i);
    var slug = match ? match[1] : "note";
    if (!slug || slug === "index") slug = "note";
    return slug.replace(/[^a-zA-Z0-9_-]+/g, "-");
  }

  function exportNoteScreenshots(btn) {
    if (exporting) return Promise.resolve();

    if (window.location.protocol === "file:") {
      showToast("本地 file:// 协议受浏览器安全限制，请在线上页面或本地 HTTP 服务中导出截图。", 5000, true);
      return Promise.resolve();
    }

    var proseEl =
      document.querySelector("article.prose") ||
      document.querySelector("main article") ||
      document.querySelector(".prose") ||
      document.querySelector("main");
    if (!proseEl) return Promise.resolve();
    var titleEl = document.querySelector(".note-title") || document.querySelector("main h1");
    var relRoot = document.body.dataset.root || "../";

    exporting = true;
    if (btn) {
      btn.disabled = true;
      btn.classList.add("is-busy");
    }
    showToast("正在准备字体与图片…", 0, false);

    var stage = null;
    var resourceCache = new Map();
    var fetchAsDataUrl = function (url) {
      if (!url || url.indexOf("data:") === 0) return Promise.resolve(url || false);
      if (resourceCache.has(url)) return resourceCache.get(url);
      var isSameOrigin = true;
      try {
        isSameOrigin = new URL(url, window.location.href).origin === window.location.origin;
      } catch (e) {}
      var p = fetch(url, isSameOrigin ? { credentials: "same-origin" } : { mode: "cors" })
        .then(function (res) {
          if (!res.ok) return false;
          return res.blob().then(blobToDataUrl);
        })
        .catch(function () {
          return false;
        });
      resourceCache.set(url, p);
      return p;
    };

    var waitMath = window.__katexReady && typeof window.__katexReady.then === "function"
      ? window.__katexReady.catch(function () {})
      : Promise.resolve();

    return waitMath
      .then(function () {
        return Promise.all([
          ensureModernScreenshot(relRoot),
          ensureImagesDecoded(proseEl),
          document.fonts ? document.fonts.ready : Promise.resolve(),
        ]);
      })
      .then(function (results) {
        var ms = results[0];
        return buildEmbeddedFontCss(fetchAsDataUrl).then(function (fontCss) {
          return { ms: ms, fontCss: fontCss };
        });
      })
      .then(function (ctx) {
        var bgColor = getComputedStyle(document.body).backgroundColor || "#ffffff";

        // Build off-screen card stage inheriting current theme & page styles
        stage = document.createElement("div");
        stage.className = "shot-stage";
        var card = document.createElement("div");
        card.className = "shot-card";
        card.style.width = CARD_WIDTH + "px";
        card.style.padding = PAD_TOP + "px " + PAD_X + "px " + PAD_BOTTOM + "px";
        card.style.backgroundColor = bgColor;

        var cardProse = document.createElement("article");
        cardProse.className = proseEl.className || "prose";
        card.appendChild(cardProse);
        stage.appendChild(card);
        document.body.appendChild(stage);

        var units = makeAtomicUnits(titleEl, proseEl);
        return measureUnits(units, cardProse, fetchAsDataUrl).then(function (boxes) {
          var pages = computePages(units, boxes);
          var total = pages.length;
          var files = [];
          var chain = Promise.resolve();

          pages.forEach(function (range, pageIdx) {
            chain = chain.then(function () {
              var num = pageIdx + 1;
              showToast("正在导出截图 " + num + " / " + total + " …", 0, false);

              var frag = buildPageFragment(units, range[0], range[1]);
              return inlineFragmentImages(frag, fetchAsDataUrl)
                .then(function () {
                  cardProse.innerHTML = "";
                  cardProse.appendChild(frag);
                  shrinkWideElements(cardProse);
                  return ensureImagesDecoded(cardProse);
                })
                .then(nextFrame)
                .then(function () {
                  card.style.minHeight = "";
                  var finalH = Math.ceil(card.getBoundingClientRect().height);

                  return ctx.ms.domToBlob(card, {
                    width: CARD_WIDTH,
                    height: finalH,
                    scale: SCALE,
                    backgroundColor: bgColor,
                    fetchFn: fetchAsDataUrl,
                    font: ctx.fontCss ? { cssText: ctx.fontCss } : { preferredFormat: "woff2" },
                  });
                })
                .then(function (blob) {
                  if (!blob) throw new Error("Empty image on page " + num);
                  return blob.arrayBuffer().then(function (buf) {
                    files.push({
                      name: num + ".png",
                      bytes: new Uint8Array(buf),
                      blob: blob,
                    });
                  });
                });
            });
          });

          return chain.then(function () {
            if (files.length === 1) {
              triggerDownload(files[0].blob, "1.png");
              showToast("已导出 1.png", 2800, false);
            } else {
              var zipName = getNoteSlug() + "-shots.zip";
              var zipBlob = buildZipBlob(files);
              triggerDownload(zipBlob, zipName);
              showToast("已导出 " + files.length + " 张截图（" + zipName + "）", 3600, false);
            }
          });
        });
      })
      .catch(function (err) {
        console.error("[export-shots]", err);
        showToast("导出失败：" + (err && err.message ? err.message : "请重试"), 4500, true);
      })
      .finally(function () {
        if (stage && stage.parentNode) stage.parentNode.removeChild(stage);
        exporting = false;
        if (btn) {
          btn.disabled = false;
          btn.classList.remove("is-busy");
        }
      });
  }

  window.exportNoteScreenshots = exportNoteScreenshots;
})();
