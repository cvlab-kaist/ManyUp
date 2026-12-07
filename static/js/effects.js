/* effects layer: reads the page only through its DOM (class names) */
(function () {
  "use strict";
  var calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var motion = !calm && "IntersectionObserver" in window;
  if (motion) document.documentElement.classList.add("fx-on");
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mk = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

  /* ---------- 1. training cards ---------- */
  function step(el, k, d, t) { if (!el) return; el.classList.add("fx-k"); el.style.setProperty("--fxk", k); el.style.setProperty("--fxd", d + "s"); if (t) el.style.setProperty("--fxt", t + "s"); }
  if (motion) $$(".tcard").forEach(function (card) {
    var corr = card.querySelector(".corr"); if (!corr) return;
    var tiles = $$(".tile", corr), mids = $$(".mid", corr), labs = $$(".cl", corr);
    if (tiles.length < 4 || mids.length < 2) return;
    if (corr.classList.contains("cz")) {                    // local crop: box, zoom beam, crop, the VFM mark, the target coming into focus, then ManyUp's features and the loss
      var link = corr.querySelector(".cz-link"), box = corr.querySelector(".cbox"), crop = corr.querySelector(".cz-crop");
      step(box, "fxFocus", .3, .6); step(link, "fxBeam", .95, .6); step(mids[0], "fxFade", .95); step(crop, "fxWipe", 1.4, .6);
      step(corr.querySelector(".fx-vfm"), "fxPop", 2.0); step(tiles[3], "fxSharpen", 2.3, .9);
      step(labs[1], "fxUp", 3.1); step(tiles[2], "fxUp", 3.1); step(mids[1], "fxUp", 3.6);
      var span = function () {                                // where the beam starts and ends, as a share of the figure's width
        if (!link || !box || !crop) return;
        var c = corr.getBoundingClientRect(), b = box.getBoundingClientRect(), t = crop.getBoundingClientRect(); if (!c.width) return;
        link.style.setProperty("--x0", ((b.right - c.left) / c.width * 100).toFixed(2) + "%");
        link.style.setProperty("--x1", ((t.left - c.left) / c.width * 100 + 1.5).toFixed(2) + "%");
      };
      if ("ResizeObserver" in window) new ResizeObserver(span).observe(corr); addEventListener("load", span); span();
    } else {                                                  // correspondence: point in view 1, link, point in view 2, the two features, the loss pulling them together
      var m = tiles.map(function (t) { return t.querySelector(".mk"); });
      step(m[0], "fxPop", .3); step(mids[0], "fxWipe", .8, .6); step(m[1], "fxPop", 1.4);
      step(labs[1], "fxUp", 1.9); step(tiles[2], "fxUp", 1.9); step(tiles[3], "fxUp", 1.9);
      step(m[2], "fxPop", 2.4); step(m[3], "fxPop", 2.4); step(mids[1], "fxUp", 2.9);
    }
    card.classList.add("fx-arm");
    new IntersectionObserver(function (es) { es.forEach(function (e) {      // plays at 35 % in view, rewinds only once fully off screen
      if (e.intersectionRatio >= .35) card.classList.add("fx-play"); else if (!e.isIntersecting) card.classList.remove("fx-play");
    }); }, { threshold: [0, .35] }).observe(card);
  });

  /* ---------- 4a. headline chips count up ---------- */
  function countChip(el) {
    if (el.dataset.fx) return; var mt = /^\+(\d+(?:\.\d+)?)(.*)$/.exec(el.textContent); if (!mt) return; el.dataset.fx = "1";
    var v = +mt[1], dp = (mt[1].split(".")[1] || "").length, rest = mt[2], full = el.textContent;
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return; io.disconnect();
      var t0 = performance.now(), D = 900;
      (function f(now) { var u = Math.min(1, Math.max(0, (now - t0) / D)), e = 1 - Math.pow(1 - u, 3); el.textContent = u < 1 ? "+" + (v * e).toFixed(dp) + rest : full; if (u < 1) requestAnimationFrame(f); })(t0);
    }, { threshold: .6 });
    io.observe(el);
  }

  /* ---------- 2. downstream pane: the headline chips count up when a task is shown ---------- */
  var pane = document.getElementById("rpane");
  if (pane && motion) {
    var scan = function () { $$(".dp-d", pane).forEach(countChip); };
    new MutationObserver(scan).observe(pane, { childList: true });
    scan();
  }

  /* ---------- 4b. tables of the fold: the rows come in one after another when it opens ---------- */
  function prepTables(d) { $$("tbody tr", d).forEach(function (tr, r) { tr.style.setProperty("--fxr", r); }); }      // the order in which the rows come in
  document.addEventListener("toggle", function (e) {
    var d = e.target; if (!d || !d.matches || !d.matches("details.allnum")) return;
    if (!d.open) { d.classList.remove("fx-open"); return; }
    if (!d.dataset.fx) { d.dataset.fx = "1"; prepTables(d); }
    d.classList.remove("fx-open"); void d.offsetWidth; d.classList.add("fx-open");
  }, true);
  /* ---------- 4c. motivation figure: loupes between the two views, a 3D-aware column (MVFM), scenes that advance on their own ---------- */
  (function () {
    var card = document.querySelector("#motivation .ex-card"), old = document.getElementById("exgrid"), bar = document.getElementById("ex-scenes");
    if (!card || !old || !bar) return;
    var btns = $$(".scene", bar);
    var SC = [
      { id: "mg_aloe_s060", v: [1, 3], m: "manyup_qknn", xy: [[231, 142], [43, 125]] },
      { id: "mg_plant_s025", v: [1, 3], m: "manyup_qknn", xy: [[78, 105], [179, 191]] },
      { id: "hs_ai_015_010_s036", v: [1, 3], m: "manyup_gt_qknn", xy: [[112, 157], [44, 151]] }
    ];
    if (btns.length !== SC.length) return;
    /* sg: sign between the two loupes (0 different, 1 the same, 2 roughly the same); tags: [label, 0 bad / 1 good / 2 in between] */
    var COLS = [
      { t: "Input views", f: "rgb.jpg" },
      { k: "lr", t: "Low-resolution", t2: "VFM", f: "lr.png", px: 1, sg: 0, tags: [["Coarse", 0], ["Inconsistent", 0]] },
      { k: "anyup", t: "Per-view upsampler", s: "(AnyUp)", f: "anyup.jpg", sg: 0, tags: [["Sharp", 1], ["Inconsistent", 0]] },
      { k: "mvfm", t: "3D-aware fine-tuning", s: "(MVFM)", f: "mvfm.jpg", sg: 2, tags: [["Coarse", 0], ["Consistent", 1]] },
      { k: "ours", t: "ManyUp", s: "(ours)", f: "{m}.jpg", ours: 1, sg: 1, tags: [["Sharp", 1], ["Consistent", 1]] }
    ];
    var KIND = ["bad", "ok", "mid"], SIGN = ["≠", "=", "≈"], NS = "http://www.w3.org/2000/svg", CROP = 26;
    var ICON = ['<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3l-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
                '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.4 6.5l2.4 2.4 4.8-5.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>',
                '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.8 6.6c1.4-2.2 2.8-2.2 4.2 0s2.8 2.2 4.2 0" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'];
    var sv = function (t, a) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); return e; };
    var src = function (sc, r, c) { return "viewer/upmv/" + sc.id + "_v" + sc.v[r] + "_" + c.f.replace("{m}", sc.m); };
    var place = function (e, c, r, rs) { e.style.gridColumn = String(c); e.style.gridRow = rs ? r + " / " + rs : String(r); return e; };
    var g = mk("div", "fx-mf"), W = null, cells = [], cur = 0, tok = 0, played = -1, vis = !motion, hover = false, auto = false;
    var scroller = old.parentNode; scroller.insertBefore(g, old.nextSibling); card.classList.add("fx-mfon");
    function build(sc) {
      g.replaceChildren(); cells = [];
      g.appendChild(place(mk("div", "mf-tint"), COLS.length + 1, 1, 6));
      COLS.forEach(function (c, i) { var h = mk("div", "ch" + (c.ours ? " ours" : ""), c.t); if (c.t2) { h.appendChild(mk("br")); h.appendChild(document.createTextNode(c.t2)); } if (c.s) h.appendChild(mk("small", null, c.s)); g.appendChild(place(h, i + 2, 1)); });
      g.appendChild(place(mk("div", "rl", "View A"), 1, 2)); g.appendChild(place(mk("div", "mf-hl", "At the point"), 1, 3)); g.appendChild(place(mk("div", "rl", "View B"), 1, 4));
      COLS.forEach(function (c, i) {
        var o = { i: i, tiles: [], rings: [], lps: [] }, h = mk("div", "mf-hinge"); h.style.setProperty("--i", i); o.h = h;
        [0, 1].forEach(function (r) {
          var t = mk("div", "tile"), im = mk("img", c.px ? "px" : ""), p = sc.xy[r], rg = mk("span", "mf-ring");
          im.src = src(sc, r, c); im.alt = c.t + (c.t2 ? " " + c.t2 : "") + (c.s ? " " + c.s : "") + ", view " + "AB"[r]; im.decoding = "async";
          rg.style.left = (p[0] + .5) / 2.56 + "%"; rg.style.top = (p[1] + .5) / 2.56 + "%"; t.appendChild(im); t.appendChild(rg); o.tiles.push(t); o.rings.push(rg); g.appendChild(place(t, i + 2, r ? 4 : 2));
          if (r) h.appendChild(mk("span", "mf-sgn " + (c.k ? KIND[c.sg] : "mute"), c.k ? SIGN[c.sg] : "="));
          var lp = mk("div", "mf-lp" + (c.px ? " px" : "")); lp.style.backgroundImage = 'url("' + src(sc, r, c) + '")'; lp._xy = p; h.appendChild(lp); o.lps.push(lp);
        });
        g.appendChild(place(h, i + 2, 3));
        var f = mk("div", "mf-foot" + (c.ours ? " mf-ours" : "")); f.style.setProperty("--i", i);
        if (c.k) { var w = mk("div", "mf-tags"); c.tags.forEach(function (tg) { var s = mk("span", "mf-tg " + KIND[tg[1]]); s.innerHTML = ICON[tg[1]]; s.appendChild(document.createTextNode(tg[0])); w.appendChild(s); }); f.appendChild(w); }
        else { var sm = mk("div", "mf-same"); sm.appendChild(mk("i")); sm.appendChild(document.createTextNode("Same 3D point")); f.appendChild(sm); }
        g.appendChild(place(f, i + 2, 5)); cells.push(o);
      });
      W = sv("svg", { "class": "mf-wires" }); g.appendChild(W);
    }
    /* positions from layout offsets, so a loupe that is mid-way through its entrance does not move the wire */
    function layout(anim) {
      if (!W) return; W.replaceChildren();
      cells.forEach(function (o) {
        o.lps.forEach(function (lp, r) {
          var L = lp.clientWidth, s = L / CROP, x = lp._xy[0] + .5, y = lp._xy[1] + .5, cx = Math.min(256 - CROP / 2, Math.max(CROP / 2, x)), cy = Math.min(256 - CROP / 2, Math.max(CROP / 2, y));
          lp.style.backgroundSize = 256 * s + "px " + 256 * s + "px"; lp.style.backgroundPosition = -(cx * s - L / 2) + "px " + -(cy * s - L / 2) + "px";
          lp.style.setProperty("--px", ((x - cx) * s + L / 2) + "px"); lp.style.setProperty("--py", ((y - cy) * s + L / 2) + "px");
          var t = o.tiles[r], ax = t.offsetLeft + t.offsetWidth * x / 256, ay = t.offsetTop + t.offsetHeight * y / 256;
          var bx = o.h.offsetLeft + lp.offsetLeft + lp.offsetWidth / 2, by = o.h.offsetTop + lp.offsetTop + (r ? lp.offsetHeight + 2 : -2), my = (ay + by) / 2;
          var d = "M" + ax + " " + ay + " C" + ax + " " + my + " " + bx + " " + my + " " + bx + " " + by;
          W.appendChild(sv("path", { d: d, stroke: "#FFFFFF", "stroke-width": 4 })); var p = sv("path", { d: d, stroke: "rgba(15,16,30,.82)", "stroke-width": 1.5 }); W.appendChild(p);
          if (anim && motion) { var n = p.getTotalLength(); p.style.strokeDasharray = n + " " + n; p.style.strokeDashoffset = n; p.getBoundingClientRect(); p.style.transition = "stroke-dashoffset .6s ease-out " + o.i * 110 + "ms"; p.style.strokeDashoffset = "0"; }
        });
      });
    }
    function play() { played = tok; g.classList.remove("mf-play"); void g.offsetWidth; g.classList.add("mf-play"); layout(true); }
    function sync() { bar.classList.toggle("fx-auto", auto); bar.classList.toggle("fx-paused", hover || !vis); }
    function show(i) {
      cur = i; tok++; g.classList.remove("mf-play"); build(SC[i]);
      btns.forEach(function (b, k) { b.setAttribute("aria-pressed", String(k === i)); b.classList.remove("fx-run"); if (k === i) { void b.offsetWidth; b.classList.add("fx-run"); } });
      requestAnimationFrame(function () { layout(false); if (motion && vis) play(); });
    }
    /* the bar under the current scene is the timer: 5 s per scene. It is held while the mouse is on the figure or the figure is off screen, and starts again from zero
       on the scene then shown when the mouse leaves or the figure comes back; picking a scene shows it and the cycle goes on from there */
    function restart() { var b = btns[cur]; b.classList.remove("fx-run"); void b.offsetWidth; b.classList.add("fx-run"); }
    btns.forEach(function (b, i) { b.onclick = function () { show(i); }; if (b.lastChild && b.lastChild.nodeType === 3) b.removeChild(b.lastChild); });      // thumbnails only, no text under them
    bar.addEventListener("animationend", function (e) { if (auto && e.animationName === "mfProg") show((cur + 1) % SC.length); });
    card.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hover = true; sync(); } });
    card.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse" && hover) { hover = false; restart(); sync(); } });
    if (motion) new IntersectionObserver(function (es) { var was = vis; vis = es[es.length - 1].isIntersecting; if (vis && !was) restart(); sync(); if (vis && played !== tok) play(); }, { threshold: .25 }).observe(g);
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { layout(false); }, 80); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(false); });
    SC.forEach(function (sc) { COLS.forEach(function (c) { [0, 1].forEach(function (r) { new Image().src = src(sc, r, c); }); }); });
    auto = motion; sync(); show(0);
  })();

  /* ---------- 4d. motivation cards: name the synergy above the two cards and put a two-way sign between them ---------- */
  (function () {
    var box = document.querySelector("#motivation .insight"); if (!box || box.children.length !== 2) return;
    var line = mk("p", "fx-syn"); line.innerHTML = 'Spatial upsampling and cross-view aggregation are <mark class="hl">synergistic</mark> and should be solved together.';
    box.parentNode.insertBefore(line, box); box.classList.add("fx-pair");
    var sw = mk("span", "fx-swap"); sw.setAttribute("aria-hidden", "true");
    sw.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8.5h13M14.5 5l3.5 3.5-3.5 3.5M19 15.5H6M9.5 12L6 15.5 9.5 19"/></svg>';
    box.appendChild(sw);
    /* side by side: the middle of the row; stacked: the middle of the gap between the two cards */
    function put() { var a = box.children[0], b = box.children[1]; sw.style.top = b.offsetTop > a.offsetTop + 4 ? (a.offsetTop + a.offsetHeight + b.offsetTop) / 2 + "px" : "50%"; }
    put(); window.addEventListener("resize", put); if (document.fonts && document.fonts.ready) document.fonts.ready.then(put);
    if (motion) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { sw.classList.add("fx-in"); o.disconnect(); } }, { threshold: .6 }).observe(box);
  })();

  /* ---------- 0. section map: an "Overview" entry for the top of the page. The page's own map starts at Motivation and keeps it lit above that section; here every entry follows the reading line (37.5 % of the window height, the middle of the page's own band) ---------- */
  (function () {
    var hero = document.querySelector(".hero"), navs = $$(".toc, .topnav"); if (!hero || !navs.length) return;
    navs.forEach(function (nv) { if (nv.querySelector('a[href="#top"], a[href="#overview"]')) return; var a = mk("a", null, "Overview"); a.href = "#top"; a.setAttribute("aria-current", "false"); nv.insertBefore(a, nv.firstChild); });
    var links = $$(".toc a, .topnav a"), ids = [], cur = null, tick = 0, home = document.querySelector('.toc a[href="#overview"]') ? "#overview" : "#top";      // where the top of the page belongs
    links.forEach(function (a) { var h = a.getAttribute("href"); if (h !== "#top" && ids.indexOf(h) < 0 && document.querySelector(h)) ids.push(h); });
    var mark = function () { tick = 0; var line = innerHeight * .375, at = home; ids.forEach(function (h) { if (document.querySelector(h).getBoundingClientRect().top <= line) at = h; });
      if (at === cur && links.every(function (a) { return a.getAttribute("aria-current") === String(a.getAttribute("href") === at); })) return; cur = at;
      links.forEach(function (a) { a.setAttribute("aria-current", String(a.getAttribute("href") === at)); });
      var toc = document.querySelector(".toc"), before = true; if (toc) $$("a", toc).forEach(function (a) { var on = a.getAttribute("href") === at; if (on) { before = false; toc.style.setProperty("--fx-prog", Math.max(0, a.offsetTop + a.offsetHeight / 2 - 20) + "px"); } a.classList.toggle("fx-past", before); }); };
    var ask = function () { if (!tick) tick = requestAnimationFrame(mark); };
    addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); addEventListener("load", ask); mark(); setTimeout(mark, 400);
  })();

  /* ---------- 1c. architecture figure follows the viewer's step (rectangles in % of the image; step 4 marks the output only) ---------- */
  (function () {
    var arch = document.getElementById("mp-arch"), steps = document.getElementById("mr-steps"); if (!arch || !steps || !arch.querySelector("img")) return;
    var R = [[[72.75, 23.9, 14.1, 6.9], [88.3, 20.7, 9.4, 17]], [[72.75, 40.1, 5, 6.9], [88.3, 39.1, 9.4, 16.9]], [[77.55, 52.7, 6.1, 9.4], [88.3, 57.3, 9.4, 17.4]], [[74, 78.6, 17, 6.3]]];
    var els = R.map(function (rs) { return rs.map(function (r) { var e = mk("i", "fx-hl"); e.style.left = r[0] + "%"; e.style.top = r[1] + "%"; e.style.width = r[2] + "%"; e.style.height = r[3] + "%"; arch.appendChild(e); return e; }); });
    var sync = function () { var bs = steps.children, k = -1, i; for (i = 0; i < bs.length; i++) if (bs[i].classList.contains("on")) k = i; els.forEach(function (g, q) { g.forEach(function (e) { e.classList.toggle("on", q === k); }); }); };
    if ("MutationObserver" in window) new MutationObserver(sync).observe(steps, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] }); sync();
  })();

  /* ---------- 3b. split view of the first feature block: pictures that fade between scenes, the divider back at the centre after a scene change.
     No sweep when the block first appears and no slide-in. The divider is set through the page's own pointer handler (a synthetic mouse move), so the page code stays as it is ---------- */
  (function () {
    var cmp = document.getElementById("cmp"), grid = cmp && cmp.closest(".cmp-grid"); if (!cmp || !grid || !("PointerEvent" in window)) return;
    var inside = false;
    var send = function (type, p) { var r = cmp.getBoundingClientRect(); cmp.dispatchEvent(new PointerEvent(type, { clientX: r.left + r.width * p / 100, clientY: r.top + r.height / 2, pointerType: "mouse", bubbles: true })); };
    send("pointerdown", 50); send("pointerup", 50);            // counts as "touched" for the page's own hint (50 -> 30 -> 70 -> 50), so that does not play either
    cmp.addEventListener("pointerenter", function (e) { if (e.isTrusted) inside = true; }); cmp.addEventListener("pointerleave", function (e) { if (e.isTrusted) inside = false; });      // the divider stays where the mouse left it
    var imgs = $$("img", grid), turn = 0;
    $$("#up-scenes, #up-base").forEach(function (bar) { bar.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest("button")) return;
      var mine = ++turn, scene = bar.id === "up-scenes", ch = imgs.filter(function (im) { return !(im.complete && im.naturalWidth) || im.dataset.fxSrc !== im.getAttribute("src"); });
      imgs.forEach(function (im) { im.dataset.fxSrc = im.getAttribute("src"); }); if (!ch.length) return;
      ch.forEach(function (im) { im.classList.add("fx-out"); }); if (scene && !inside) send("pointermove", 50);
      var ready = Promise.all(ch.map(function (im) { return im.decode ? im.decode().catch(function () {}) : new Promise(function (ok) { im.addEventListener("load", ok, { once: true }); im.addEventListener("error", ok, { once: true }); }); }));
      Promise.all([Promise.race([ready, new Promise(function (ok) { setTimeout(ok, 1800); })]), new Promise(function (ok) { setTimeout(ok, 260); })]).then(function () {
        if (mine !== turn) return; ch.forEach(function (im) { im.classList.remove("fx-out"); }); }); }); });
    imgs.forEach(function (im) { im.dataset.fxSrc = im.getAttribute("src"); });
    // the scene buttons are thumbnails of the input view. The scenes do not advance on their own: the block stays on a scene until the reader picks another
    var sbar = document.getElementById("up-scenes"), sb = sbar ? $$(".scene", sbar) : [];
    sb.forEach(function (x) { if (x.dataset.id) x.style.backgroundImage = "url(viewer/up2d/" + x.dataset.id + "_rgb.jpg)"; });
  })();

  /* ---------- 3c. "Consistency across views": scene thumbnails as in the block above (no advancing on their own either), a fade between scenes, four rows (Image, Low-res, the chosen baseline, ManyUp),
     a band behind the ManyUp row. The page's own mvShow() still builds the whole grid; this only dresses what it built ---------- */
  (function () {
    var grid = document.getElementById("mvgrid"), sbar = document.getElementById("mv-scenes"); if (!grid || !sbar) return;
    var bbar = document.getElementById("mv-base"), bb = bbar ? $$("button", bbar) : [], BASES = bb.map(function (x) { return x.dataset.k; }), base = "AnyUp";
    var sb = $$(".scene", sbar), FIRST = { hs_ai_035_001_s001: 2 };       // the first view a scene has, for its thumbnail
    sb.forEach(function (x) { if (x.dataset.id) x.style.backgroundImage = "url(viewer/upmv/" + x.dataset.id + "_v" + (FIRST[x.dataset.id] || 1) + "_rgb.jpg)"; });
    // after the page built the grid: mark the baseline rows (only the chosen one is shown), pin the ManyUp row to the fifth line and put a band behind it
    var dress = function () {
      var heads = grid.querySelectorAll(".ch").length, cols = heads + 1;      // a row = its label + the views + the patches
      grid.style.setProperty("--fx-cols", heads);
      var lab = grid.querySelector(".rl.ours"); if (!lab || grid.querySelector(".fx-band")) return;
      var kids = Array.prototype.slice.call(grid.children);
      for (var r = 1; (r + 1) * cols <= kids.length; r++) {
        var row = kids.slice(r * cols, (r + 1) * cols), name = (row[0].textContent || "").trim(); if (BASES.indexOf(name) < 0) continue;
        row.forEach(function (e) { e.classList.add("fx-brow"); e.dataset.fxRow = name; $$("img", e).forEach(function (im) { im.loading = "eager"; }); });      // loaded while hidden, so a change of baseline has its pictures ready
      }
      var band = mk("div", "fx-band"), line = BASES.length ? 5 : Math.round(kids.indexOf(lab) / cols) + 1;
      band.style.gridRow = line; band.style.gridColumn = "1 / -1"; grid.insertBefore(band, lab);
      kids.slice(kids.indexOf(lab)).forEach(function (e, c) { e.style.gridRow = line; e.style.gridColumn = c + 1; });
    };
    var press = function (k) { bb.forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.k === k)); }); };
    if (BASES.length) { grid.dataset.fxBase = base; press(base); }
    dress();
    var bturn = 0;
    bb.forEach(function (x) { x.addEventListener("click", function () {
      var k = x.dataset.k; if (k === base) return; base = k; press(k);
      if (calm) { grid.dataset.fxBase = k; return; }
      var mine = ++bturn; grid.classList.add("fx-bout");
      setTimeout(function () { if (mine !== bturn) return; grid.dataset.fxBase = k; void grid.offsetWidth; grid.classList.remove("fx-bout"); }, 180);
    }); });
    var turn = 0;
    sb.forEach(function (x) { var show = x.onclick; if (!show) return;
      x.onclick = function (e) {
        if (x.getAttribute("aria-pressed") === "true") return;
        var mine = ++turn; sb.forEach(function (y) { y.setAttribute("aria-pressed", String(y === x)); });
        if (calm) { show.call(x, e); dress(); return; }
        grid.classList.add("fx-out");
        setTimeout(function () { if (mine !== turn) return; show.call(x, e); dress();
          var ready = Promise.all($$("img", grid).map(function (im) { return im.decode ? im.decode().catch(function () {}) : Promise.resolve(); }));
          Promise.race([ready, new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () { if (mine === turn) grid.classList.remove("fx-out"); }); }, 220);
      }; });
  })();

  /* ---------- 3d. "3D feature lifting": the encoder shown next to ManyUp, every scene as a number, a stepper under the views, the viewer's tool buttons in the capsule slot.
     The viewer is driven through window.__v3api (added to its script by the build); it starts late, so a scene asked for before that is shown once it is up ---------- */
  (function () {
    var pair = document.getElementById("v3-pair"), all = document.getElementById("v3-all"), slot = document.getElementById("v3-toolslot"); if (!pair || !all) return;
    var bb = $$("#v3-base button"), nb = $$("button", all), ids = nb.map(function (x) { return x.dataset.id; }), cur = ids[0], want = null;
    var api = function () { return window.__v3api; };
    var adopt = function () {
      var t = document.querySelector("#v3-stage .tools"); if (t && slot && t.parentNode !== slot) slot.appendChild(t);
      if (want && api()) { var w = want; want = null; api().show(w); }
    };
    if ("MutationObserver" in window) new MutationObserver(adopt).observe(pair, { childList: true });
    adopt();
    bb.forEach(function (x) { x.addEventListener("click", function () {
      pair.dataset.fxBase = x.dataset.k; bb.forEach(function (y) { y.setAttribute("aria-pressed", String(y === x)); });
      if (api()) api().layout(); else window.dispatchEvent(new Event("resize"));      // the panels changed places: the viewer measures them again
    }); });
    var go = function (id) { cur = id; nb.forEach(function (x) { x.setAttribute("aria-pressed", String(x.dataset.id === id)); }); tell(); if (api()) api().show(id); else want = id; };
    nb.forEach(function (x) { x.addEventListener("click", function () { if (x.dataset.id !== cur) go(x.dataset.id); }); });
    var step = function (d) { go(ids[(ids.indexOf(cur) + d + ids.length) % ids.length]); };      // Indoor 1 ... 6, Outdoor 1 ... 6, Object 1 ... 8, and round again
    var prev = document.getElementById("v3-prev"), next = document.getElementById("v3-next"), cnt = document.getElementById("v3-cnt");
    // the label between the arrows names the scene by its group and its number there ("Indoor 1 of 6", "Object 8 of 8"): eight of the twenty are objects, not scenes
    var label = function (x) { var g = x.closest(".fx-sg"), mine = $$(".fx-nums button", g); return g.querySelector(".fx-micro").textContent.trim() + " " + (mine.indexOf(x) + 1) + " of " + mine.length; };
    var tell = function () { var x = nb[ids.indexOf(cur)]; if (cnt && x) cnt.textContent = label(x); };
    var fit = function () { if (!cnt) return; var p = document.createElement("span"), w = 0; p.className = "fx-cnt"; p.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap"; document.body.appendChild(p);
      nb.forEach(function (x) { p.textContent = label(x); w = Math.max(w, p.getBoundingClientRect().width); }); p.remove(); if (w) cnt.style.minWidth = Math.ceil(w) + "px"; };
    tell(); fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    if (prev) prev.addEventListener("click", function () { step(-1); }); if (next) next.addEventListener("click", function () { step(1); });
  })();

  /* ---------- 4e. motivation card: the arrow at each side of the scene chips steps through the scenes (as picking the neighbouring scene does: the cycle goes
     on). Even edges: the figure's left edge is the row labels' text ("View A", right-aligned in its column), its right edge the ManyUp tint. The card title
     starts where "View A" starts, the scene chooser ends where the tint ends, and the figure gets the labels' inset on the right too, so it sits evenly in the
     card. Measured, since the labels follow the font size; the figure's wires are redrawn after a change. Phones (the figure scrolls) keep the plain
     layout ---------- */
  (function () {
    var wrap = document.getElementById("mt-wrap"), card = wrap && wrap.querySelector(".ex-card"), bar = document.getElementById("ex-scenes");
    if (!card || !bar) return;
    var step = function (d) { var c = $$(".scene", bar), i = 0; if (c.length < 2) return; c.forEach(function (b, k) { if (b.getAttribute("aria-pressed") === "true") i = k; }); c[(i + d + c.length) % c.length].click(); };
    var prev = document.getElementById("mt-prev"), next = document.getElementById("mt-next");
    if (prev) prev.addEventListener("click", function () { step(-1); });
    if (next) next.addEventListener("click", function () { step(1); });
    function even() {
      var g = card.querySelector(".fx-mf"), head = card.querySelector(".ex-head"); if (!g || !head) return;
      var on = window.innerWidth > 620, inset = 0;
      if (on) {
        var L = Infinity;
        $$(".rl", g).forEach(function (e) { var r = document.createRange(); r.selectNodeContents(e); L = Math.min(L, r.getBoundingClientRect().left); });
        if (isFinite(L)) inset = Math.max(0, Math.round(L - g.getBoundingClientRect().left));
      }
      head.style.paddingLeft = on ? inset + "px" : ""; head.style.paddingRight = on ? inset + "px" : "";
      var want = on ? inset + 6 + "px" : "";      // the labels' inset, plus the 6 px the ManyUp tint reaches into the figure's padding
      if (g.style.paddingRight !== want) { g.style.paddingRight = want; window.dispatchEvent(new Event("resize")); }
    }
    window.addEventListener("resize", even);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(even);
    even();
  })();

  /* ---------- 4f. fine details and consistency: the header line of the scene thumbnails ("Scene 2 of 6" and two arrows). An arrow is the same as picking the
     neighbouring thumbnail, so the block's own pacing goes on from there ---------- */
  ["up", "mv"].forEach(function (id) {
    var bar = document.getElementById(id + "-scenes"), cnt = document.getElementById(id + "-cnt"), prev = document.getElementById(id + "-prev"), next = document.getElementById(id + "-next");
    if (!bar || !cnt) return;
    var chips = function () { return $$(".scene", bar); };
    var cur = function () { var c = chips(), k; for (k = 0; k < c.length; k++) if (c[k].getAttribute("aria-pressed") === "true") return k; return 0; };
    var count = function () { var n = chips().length; if (n) cnt.textContent = "Scene " + (cur() + 1) + " of " + n; };
    var go = function (d) { var c = chips(); if (c.length) c[(cur() + d + c.length) % c.length].click(); };
    if (prev) prev.addEventListener("click", function () { go(-1); });
    if (next) next.addEventListener("click", function () { go(1); });
    if ("MutationObserver" in window) new MutationObserver(count).observe(bar, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
    count();
  });

  /* ---------- 4g. qualitative results: every example view gets a stepper under its results ("Scene 1 of 4", "Globe \u00b7 1 of 6", "Kettle \u00b7 1 of 3");
     the names leave the chips (they stay as tooltip and accessible name). An arrow is the same as picking the neighbouring chip ---------- */
  (function () {
    var qpane = document.getElementById("qpane"); if (!qpane) return;
    var PREV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6l-6 6 6 6"/></svg>', NEXT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 6l6 6-6 6"/></svg>';
    var button = function (d) { var b = mk("button", "mt-fb"); b.type = "button"; b.setAttribute("aria-label", d < 0 ? "Previous example" : "Next example"); b.innerHTML = d < 0 ? PREV : NEXT; return b; };
    var dress = function () {
      var qv = qpane.querySelector(".qview"); if (!qv || qv._fxStep) return; qv._fxStep = true;
      var sc = qv.querySelector(".ex-top .scenes"), chips = sc ? $$(".scene", sc) : [], n = chips.length; if (n < 2) return;
      var names = chips.map(function (c) { var t = ""; Array.prototype.slice.call(c.childNodes).forEach(function (x) { if (x.nodeType === 3 && x.textContent.trim()) { t = x.textContent.trim(); c.removeChild(x); } }); if (t) { c.setAttribute("aria-label", t); c.title = t; } return t; });
      var scenes = /^Scene \d+$/.test(names[0]);
      var label = function (k) { return scenes ? "Scene " + (k + 1) + " of " + n : names[k] + " \u00b7 " + (k + 1) + " of " + n; };
      var cur = function () { for (var k = 0; k < n; k++) if (chips[k].getAttribute("aria-pressed") === "true") return k; return 0; };
      var step = mk("div", "fx-qstep"), p = button(-1), q = button(1), cnt = mk("span", "fx-cnt"); cnt.setAttribute("aria-live", "polite");
      step.append(p, cnt, q); qv.appendChild(step);
      p.addEventListener("click", function () { chips[(cur() - 1 + n) % n].click(); }); q.addEventListener("click", function () { chips[(cur() + 1) % n].click(); });
      // the results keep the tallest height they have had at this width, so the arrows under them stay put while stepping (captions may take one line or two)
      var body = qv.querySelector(".qgrid"), tallest = 0, atW = 0;
      var hold = function () { if (!body) return; var w = Math.round(qv.getBoundingClientRect().width); if (w !== atW) { atW = w; tallest = 0; body.style.minHeight = ""; }
        var h = body.getBoundingClientRect().height; if (h > tallest) { tallest = h; body.style.minHeight = Math.ceil(h) + "px"; } };
      window.addEventListener("resize", function () { if (qv.isConnected) hold(); });
      var tell = function () { cnt.textContent = label(cur()); hold(); };
      if ("MutationObserver" in window) new MutationObserver(tell).observe(sc, { subtree: true, attributes: true, attributeFilter: ["aria-pressed"] });
      tell();
      var fit = function () { var probe = mk("span", "fx-cnt"), w = 0; probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap"; qv.appendChild(probe);
        for (var k = 0; k < n; k++) { probe.textContent = label(k); w = Math.max(w, probe.getBoundingClientRect().width); } probe.remove(); if (w) cnt.style.minWidth = Math.ceil(w) + "px"; };
      fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    };
    if ("MutationObserver" in window) new MutationObserver(dress).observe(qpane, { childList: true });
    dress();
  })();

  /* ---------- 5. hero stage: a drawn illustration of the method (no result data), in loose dots; two scenes to compare ---------- */
  (function () {
    var hero = document.querySelector(".hero"), btns = hero && hero.querySelector(".wrap .btns");
    if (!btns || typeof window.__loadThree !== "function") return;
    var st = mk("figure", "fx-stage"), gl = mk("div", "fx-gl"), ov = mk("canvas", "fx-ov"), hint = mk("span", "fx-hint"), cap = mk("figcaption", "fx-cap"), dots = mk("span", "fx-dots"), lab = mk("span");
    hint.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="3"/></svg>drag to rotate';
    cap.appendChild(dots); cap.appendChild(lab);
    st.setAttribute("aria-label", "Illustration of the method: cameras appear around a scene, their pixels are lifted into 3D, coarse view-dependent features arrive, and ManyUp turns them into a dense, consistent feature field; the field is then used for open-vocabulary segmentation, part segmentation, and a gripper that grasps a teddy bear by the arm and lifts it");
    [gl, hint, cap].forEach(function (e) { st.appendChild(e); });
    btns.parentNode.insertBefore(st, btns.nextSibling);
    var go = function () { window.__loadThree().then(boot).catch(function () { st.remove(); }); };
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 1200 }); else setTimeout(go, 300);

    function maker(sp, seed, fine) { fine = fine || 1;                                  // dots scattered on simple solids; every solid is one object with one colour per stage (a colour, or a function of the position)
      var P = [], VV = [], C = [], I = [], inst = -1, G = { x: 0, y: 0, r: 0, s: 1, z: 0, k: 1 }, cols = [], SP0 = sp;
      var rnd = function () { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9E3779B9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; }, jit = function (s) { return (rnd() - .5) * sp * (s || 1.1); };
      var put = function (lx, ly, z, sh) {
        if (rnd() < .1) return;                                   // gaps let the page show through: with uneven dot sizes and tones that gives the stippled look
        var cr = Math.cos(G.r), sr = Math.sin(G.r), x = G.x + G.s * (lx * cr - ly * sr + jit(.5)), y = G.y + G.s * (lx * sr + ly * cr + jit(.5)), zz = G.z + G.s * (z + jit(.4)), w = 8 * Math.sin(x * 1.3 + y * .7) + 6 * Math.sin(zz * 2.3 + x * .6);
        P.push(x, y, zz); I.push(inst); VV.push((.55 + 1.3 * rnd() * rnd()) * G.k, sh * (.82 + .32 * rnd()), rnd() < .09 ? .45 + .45 * rnd() : 0);
        cols.forEach(function (c, s) { var q = typeof c === "function" ? c(x, y, zz) : c; (C[s] = C[s] || []).push(q[0] + w, q[1] - w * .5, q[2] + w * .3); });
      };
      var M = { rnd: rnd, jit: jit, sp: sp, put: put, id: function () { return inst; },
        obj: function (c, x, y, r, o) { o = o || {}; inst++; cols = c; G = { x: x || 0, y: y || 0, r: r || 0, s: o.s || 1, z: o.z || 0, k: o.k || 1 }; sp = (o.sp ? o.sp / fine : SP0) / G.s; M.sp = sp; },
        box: function (cx, cy, cz, sx, sy, sz) { var a, b;
          for (a = -sx / 2; a <= sx / 2 + 1e-6; a += sp) for (b = -sy / 2; b <= sy / 2 + 1e-6; b += sp) put(cx + a + jit(), cy + b + jit(), cz + sz / 2, 1);
          for (a = -sx / 2; a <= sx / 2 + 1e-6; a += sp) for (b = -sz / 2; b <= sz / 2 + 1e-6; b += sp) { put(cx + a + jit(), cy - sy / 2, cz + b + jit(), .88); put(cx + a + jit(), cy + sy / 2, cz + b + jit(), .78); }
          for (a = -sy / 2; a <= sy / 2 + 1e-6; a += sp) for (b = -sz / 2; b <= sz / 2 + 1e-6; b += sp) { put(cx + sx / 2, cy + a + jit(), cz + b + jit(), .83); put(cx - sx / 2, cy + a + jit(), cz + b + jit(), .76); } },
        cyl: function (cx, cy, z0, z1, r0, r1, capTop) { var z, r, m, k, a, rr;
          for (z = z0; z <= z1 + 1e-6; z += sp) { r = r0 + (r1 - r0) * (z - z0) / (z1 - z0); m = Math.max(6, Math.round(6.283 * r / sp)); for (k = 0; k < m; k++) { a = k / m * 6.283 + z * 7; put(cx + r * Math.cos(a), cy + r * Math.sin(a), z, .8 + .18 * Math.cos(a + .9)); } }
          if (capTop) for (rr = 0; rr <= r1; rr += sp) { m = Math.max(1, Math.round(6.283 * rr / sp)); for (k = 0; k < m; k++) { a = k / m * 6.283; put(cx + rr * Math.cos(a), cy + rr * Math.sin(a), z1, 1); } } },
        ell: function (cx, cy, cz, rx, ry, rz) { var av = (rx + ry + rz) / 3, m = Math.round(12.57 * av * av / (sp * sp)), k, t, ph, s;
          for (k = 0; k < m; k++) { t = 1 - 2 * (k + .5) / m; s = Math.sqrt(1 - t * t); ph = k * 2.39996; put(cx + rx * s * Math.cos(ph) + jit(), cy + ry * s * Math.sin(ph) + jit(), cz + rz * t + jit(), .8 + .2 * t); } },
        disc: function (r0, r1, z, count) { var a, b, rr, an; for (a = -r0; a <= r0; a += sp * 1.1) for (b = -r0; b <= r0; b += sp * 1.1) if (a * a + b * b <= r0 * r0) put(a + jit(), b + jit(), z, 1);
          for (a = 0; a < count; a++) { rr = r0 * .9 + (r1 - r0 * .9) * Math.pow(rnd(), 1.5); an = rnd() * 6.283; put(rr * Math.cos(an), rr * Math.sin(an), z, .97); } },   // thins out into loose dots towards the edge
        out: function () { return { n: I.length, pos: new Float32Array(P), v: new Float32Array(VV), ins: new Uint8Array(I), sets: C.map(function (a) { return new Uint8ClampedArray(a); }) }; } };
      return M;
    }
    function ring(K, rad, h, a0, span, c, look) { var o = [], k, a; for (k = 0; k < K; k++) { a = a0 + (K > 1 ? k / (span < 6.2 ? K - 1 : K) : 0) * span; o.push({ A: [c[0] + rad * Math.cos(a), c[1] + rad * Math.sin(a), c[2] + h], T: [c[0] + look * rad * Math.cos(a), c[1] + look * rad * Math.sin(a), c[2]] }); } return o; }

    function pill(o, x, y, text, col, al) { if (al <= 0) return; o.font = "600 15px " + (getComputedStyle(document.body).fontFamily || "sans-serif"); var w = o.measureText(text).width + 24;
      o.globalAlpha = al; o.fillStyle = "rgba(255,255,255,.94)"; o.strokeStyle = "rgba(205,207,228,.9)"; o.lineWidth = 1; o.beginPath(); if (o.roundRect) o.roundRect(x - w / 2, y - 14, w, 28, 14); else o.rect(x - w / 2, y - 14, w, 28); o.fill(); o.stroke();
      o.fillStyle = col; o.textAlign = "center"; o.textBaseline = "middle"; o.fillText(text, x, y + .5); o.globalAlpha = 1; }
    function fade(ts, d) { return Math.max(0, Math.min(1, ts / .5, (d - ts) / .4)); }

    function sceneHero() {                                      // one room with the teaser's teddy bear on the table. colours per object: [natural, ManyUp tone, open-vocabulary class, part, grasp]
      var m, a, b, grey = [224, 225, 234], gh = [170, 177, 214], BX = -.35, BY = .25, BR = .5, BO = { s: .84, z: .43, sp: .03, k: .6 };
      var tone = function (bb, am) { return function (x, y, z) { var w = Math.sin(2.4 * z + 1.3 * x), w2 = Math.sin(2.1 * y - 1.7 * z + 1); return [bb[0] + am * w, bb[1] + am * .8 * w2, bb[2] + am * .6 * w]; }; };   // one tone per object, drifting gently over it
      var thing = function (nat, feat, ov) { return [nat, tone(feat, 10), ov, grey, grey]; }, bear = function (part, grasp) { return [[198, 148, 100], tone([150, 124, 240], 14), [242, 150, 66], part, grasp || gh]; };
      var bw = function (lx, ly, lz) { var cr = Math.cos(BR), sr = Math.sin(BR); return [BX + BO.s * (lx * cr - ly * sr), BY + BO.s * (lx * sr + ly * cr), BO.z + BO.s * lz]; };
      var B0, GP = bw(.36, -.08, .62), sm = function (x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
      var pose = function (s, ts) { if (s !== 5) return null; var u = sm((ts - 2.3) / 1.15), w = Math.max(0, ts - 2.5), k = Math.max(0, Math.min(1, (ts - .35) / 1.15));
        return { z: .37 * u, th: .26 * sm((ts - 2.3) / .8) + .07 * Math.sin(5.6 * w) * Math.exp(-1.3 * w) * u, sh: u, gz: 1.15 * Math.pow(1 - k, 3), op: 1 - sm((ts - 1.6) / .45), al: Math.min(1, ts / .45) }; };   // last stage: the gripper comes down, closes on the arm and lifts the bear, which tips and sways a little about the grasp point
      var build = function () {                                     // the whole scene; laid down twice below
      m.obj(thing([222, 208, 188], [230, 232, 248], [232, 232, 238])); for (a = -2.5; a <= 2.5; a += m.sp * 1.1) for (b = -2.5; b <= 2.5; b += m.sp * 1.1) { var qx = Math.max(0, Math.abs(a) - 2), qy = Math.max(0, Math.abs(b) - 2); if (qx * qx + qy * qy <= .25) m.put(a + m.jit(), b + m.jit(), 0, 1); }
      for (a = 0; a < 5200; a++) { var rr = 2.3 + 2.6 * Math.pow(m.rnd(), 1.5), an = m.rnd() * 6.283; m.put(rr * Math.cos(an), rr * Math.sin(an), 0, .97); }                                                       // the floor thins out into loose dots
      m.obj(thing([196, 206, 216], [176, 228, 214], [140, 204, 212]), -.2, .1); for (a = -1.55; a <= 1.55; a += m.sp) for (b = -1.05; b <= 1.05; b += m.sp) if (a * a / 2.4 + b * b / 1.1 <= 1) m.put(a + m.jit(), b + m.jit(), .014, 1);   // rug
      m.obj(thing([236, 233, 228], [202, 218, 250], [226, 228, 240])); for (a = -2.5; a <= 2.5; a += m.sp) for (b = 0; b <= 1.5; b += m.sp) if (m.rnd() > (b - .9) * 1.1) m.put(a + m.jit(), 2.5, b + m.jit(), .93);                       // back wall
      m.obj(thing([228, 226, 224], [210, 214, 248], [226, 228, 240])); for (a = -.7; a <= 2.5; a += m.sp) for (b = 0; b <= 1.5; b += m.sp) if (m.rnd() > (b - .9) * 1.1) m.put(-2.5, a + m.jit(), b + m.jit(), .86);                       // side wall
      m.obj(thing([146, 158, 178], [128, 170, 240], [84, 124, 228]), -.55, 1.8); m.box(0, 0, .2, 2.3, .9, .4); m.box(0, .34, .66, 2.3, .22, .56); m.box(-1.04, 0, .5, .22, .9, .32); m.box(1.04, 0, .5, .22, .9, .32);                     // sofa
      m.obj(thing([228, 196, 164], [240, 188, 226], [226, 132, 206]), -.55, 1.8); m.box(-.5, .14, .56, .72, .2, .36); m.box(.42, .14, .56, .72, .2, .36);                                                                           // cushions
      m.obj(thing([244, 242, 238], [240, 232, 216], [206, 196, 164]), BX, BY, .12); m.box(0, 0, .4, 1.45, .95, .06); [[-.64, -.4], [.64, -.4], [-.64, .4], [.64, .4]].forEach(function (q) { m.box(q[0], q[1], .19, .07, .07, .37); });      // table
      m.obj(thing([190, 124, 122], [244, 170, 190], [232, 96, 118]), 1.5, .35, 2.05); m.box(0, 0, .19, .8, .8, .38); m.box(0, .34, .62, .8, .16, .5); m.box(-.36, 0, .47, .13, .8, .2); m.box(.36, 0, .47, .13, .8, .2);                     // armchair
      m.obj(thing([96, 98, 110], [170, 176, 214], [124, 130, 156]), 1.95, 2.05); m.cyl(0, 0, 0, .03, .2, .2, true); m.cyl(0, 0, .03, 1.42, .028, .028);                                                                              // lamp stand
      m.obj(thing([246, 236, 204], [252, 226, 150], [246, 206, 80]), 1.95, 2.05); m.cyl(0, 0, 1.4, 1.74, .27, .19, true);                                                                                                         // lamp shade
      m.obj(thing([186, 124, 96], [232, 178, 146], [206, 126, 84]), -1.95, -.15); m.cyl(0, 0, 0, .38, .19, .24, true);                                                                                                           // pot
      m.obj(thing([104, 152, 108], [146, 216, 172], [70, 186, 120]), -1.95, -.15); for (a = 0; a < 9; a++) m.ell(.2 * Math.cos(a * .9), .2 * Math.sin(a * .9), .6 + .09 * a, .17, .17, .25);                                         // leaves
      m.obj(thing([206, 170, 126], [246, 172, 158], [238, 142, 120])); m.box(.95, 2.47, 1.02, .9, .04, .56);                                                                                                                    // picture
      B0 = m.id() + 1;
      m.obj(bear([178, 182, 200]), BX, BY, BR, BO); m.ell(0, 0, .44, .31, .27, .35);                                                                                                                                           // the bear, sitting on the table: body
      m.obj(bear([178, 136, 234]), BX, BY, BR, BO); m.ell(0, -.02, .93, .27, .25, .24); m.ell(0, -.23, .88, .11, .09, .09);                                                                                                     // head and snout
      m.obj(bear([246, 166, 98]), BX, BY, BR, BO); m.ell(-.2, 0, 1.15, .09, .05, .09); m.ell(.2, 0, 1.15, .09, .05, .09);                                                                                                       // ears
      m.obj(bear([98, 152, 240]), BX, BY, BR, BO); m.ell(-.36, -.08, .54, .11, .12, .21);                                                                                                                                      // left arm
      m.obj(bear([98, 152, 240], [246, 122, 92]), BX, BY, BR, BO); m.ell(.36, -.08, .54, .11, .12, .21);                                                                                                                       // right arm: the part to grasp
      m.obj(bear([94, 200, 152]), BX, BY, BR, BO); m.ell(-.2, -.3, .14, .13, .21, .13); m.ell(.2, -.3, .14, .13, .21, .13);                                                                                                     // legs
      };
      var cat = function (A, B) { var o = new A.constructor(A.length + B.length); o.set(A); o.set(B, A.length); return o; };
      m = maker(.056, 5); build(); var g0 = m.out(); m = maker(.056 / 1.45, 11, 1.45); build(); var g1 = m.out(); for (a = 0; a < g1.n; a++) g1.v[3 * a] *= .85;      // the coat used up to the VFM stage, and a second, finer one that joins it from the ManyUp stage on
      var gj = { n: g0.n + g1.n, pos: cat(g0.pos, g1.pos), v: cat(g0.v, g1.v), ins: cat(g0.ins, g1.ins), sets: g0.sets.map(function (s, q) { return cat(s, g1.sets[q]); }), lv: new Uint8Array(g0.n + g1.n).fill(1, g0.n) };
      return { g: gj, R: 3.3, c: [0, 0, .7], az: -1.02, el: .5, dz: .74, dot: .08, bs: .25, ps: .11, calm: { 0: 1, 1: 1, 2: 1, 3: 1 }, noise: 1.15, hue: 0, gap: .42, cams: ring(5, 3.05, 1.4, -.22, 4.68, [0, 0, .35], .4), focus: { from: 4, c: bw(0, 0, .7), dz: .4 }, grip: { p: GP, a: [Math.cos(BR + .78), Math.sin(BR + .78), 0] }, lift: { from: B0, piv: GP, ax: [Math.sin(BR), -Math.cos(BR), 0], sh: [bw(0, -.1, 0)[0], bw(0, -.1, 0)[1], BO.z, .4], at: pose },
        labels: ["Multi-view images", "VFM features: low resolution, multi-view inconsistent", "ManyUp features: fine-grained, multi-view consistent", "Open-vocabulary segmentation", "Part segmentation", "Part-aware grasping & robot manipulation"], tints: [null, "#A9473B", "#2C5FA5"], durs: [0, 2.8, 3.2, 2.8, 2.8, 4.9],
        extra: function (s, ts, d, P, o) {
          if (s === 3) [[bw(0, 0, 1.42), "teddy bear", "#B8611F"], [[-.55, 2.1, 1.12], "sofa", "#3F63C8"], [[1.5, .35, 1.02], "armchair", "#C2405A"], [[-1.95, -.15, 1.66], "plant", "#2E9462"], [[1.95, 2.05, 1.92], "lamp", "#A8821C"], [[.3, -.3, .36], "table", "#B27A22"]].forEach(function (q) { var p = P(q[0]); pill(o, p[0], p[1], q[1], q[2], fade(ts, d)); });
          if (s === 4) [[bw(0, -.02, 1.3), "head", "#7B4FD6", 0, -14], [bw(-.52, -.08, .62), "arm", "#3D74D8", -34, 0], [bw(-.3, -.5, .2), "leg", "#2E9C72", -12, 26], [bw(.32, 0, 1.24), "ear", "#D9762A", 40, -6]].forEach(function (q) { var p = P(q[0]); pill(o, p[0] + q[3], p[1] + q[4], q[1], q[2], fade(ts, d)); });
          if (s === 5) { var L = pose(5, ts), p = P([GP[0], GP[1], GP[2] + L.z]), cl = 1 - L.op, lf = Math.max(0, Math.min(1, (ts - 2.3) / .4)), nar = o.canvas.clientWidth < 520, lx = p[0] + (nar ? 62 : 104);   // short tags on a narrow stage, so they stay inside it
            pill(o, lx, p[1] + 12, nar ? "grasp" : "grasp the arm", "#C2523A", L.al * cl * (1 - lf)); pill(o, lx, p[1] + 12, nar ? "lift" : "lift it by the arm", "#C2523A", L.al * lf); }
        } };
    }

    function boot() {
      var THREE = window.THREE, renderer; if (!THREE) { st.remove(); return; }
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { st.remove(); return; }
      var pr = Math.min(2, window.devicePixelRatio || 1); renderer.setPixelRatio(pr); renderer.setClearColor(0x000000, 0); gl.appendChild(renderer.domElement); gl.appendChild(ov);
      var octx = ov.getContext("2d"), FOV = 30, cam = new THREE.PerspectiveCamera(FOV, 2, .01, 1000), scene = new THREE.Scene(), V = new THREE.Vector3(), C3 = new THREE.Vector3(); cam.up.set(0, 0, 1);
      var U = { uT: { value: 0 }, uS: { value: 99 }, uSize: { value: 1 }, uPM: { value: 0 }, uCM: { value: 0 }, uTile: { value: 3 }, uDn: { value: 0 }, uLf: { value: new THREE.Vector3() }, uPiv: { value: new THREE.Vector3() }, uAx: { value: new THREE.Vector3(1, 0, 0) }, uSh: { value: new THREE.Vector4(0, 0, 0, 1) } }, mat = new THREE.ShaderMaterial({ uniforms: U,
        vertexShader: "attribute vec3 cA; attribute vec3 cB; attribute vec3 aCam; attribute vec3 aV; attribute vec2 aL; attribute vec3 cC; attribute float aB; attribute float aLv; uniform float uDn; uniform vec3 uLf; uniform vec3 uPiv; uniform vec3 uAx; uniform vec4 uSh; uniform float uT; uniform float uS; uniform float uSize; uniform float uPM; uniform float uCM; uniform float uTile; varying vec3 vC; varying float vP;\nvoid main() {\n  float l = clamp((uT - aL.x) / 0.55, 0.0, 1.0); float le = 1.0 - pow(1.0 - l, 3.0);\n  float b = clamp((uS - aL.y) / 0.5, 0.0, 1.0); float be = b * b * (3.0 - 2.0 * b); float pop = 4.0 * b * (1.0 - b);\n  float pt = uPM < 0.5 ? 0.0 : (uPM < 1.5 ? be : 1.0 - be);\n  float cl = uCM < 0.5 ? 0.0 : (uCM < 1.5 ? be : 1.0);\n  vec3 p = position; if (aB > 0.5) { vec3 v = p - uPiv; float ct = cos(uLf.y); float sn = sin(uLf.y); p = uPiv + v * ct + cross(uAx, v) * sn + uAx * dot(uAx, v) * (1.0 - ct); p.z += uLf.x; }\n  float sd = uLf.z * (1.0 - aB) * (1.0 - smoothstep(0.45, 1.0, length(position.xy - uSh.xy) / uSh.w)) * (1.0 - smoothstep(0.02, 0.05, abs(position.z - uSh.z)));\n  vec4 mv = modelViewMatrix * vec4(mix(aCam, p, le), 1.0); gl_Position = projectionMatrix * mv;\n  float fk = smoothstep(0.3, 0.7, 0.5 + 0.5 * sin(uT * 3.4 + aV.x * 40.0)); vec3 col = mix(uPM > 1.5 ? mix(cA, cC, fk) : cA, uPM > 0.5 && uPM < 1.5 ? mix(cB, cC, fk) : cB, be) * mix(aV.y, 1.0, max(pt * 0.75, cl * 0.5)); vC = mix(col, vec3(1.0), aV.z * (1.0 - max(pt, cl))) + pop * 0.1 * (1.0 - pt); vC *= 1.0 - 0.3 * sd; vP = pt;\n  float dn = aLv < 0.5 ? 1.0 : (uDn < 0.5 ? 0.0 : (uDn < 1.5 ? be : 1.0));\n  gl_PointSize = max(1.5, uSize * mix(aV.x * mix(1.0, 0.72, cl), aV.x * 1.3, pt) * dn * (0.5 + 0.5 * le) * (1.0 + 0.4 * pop * (1.0 - pt)) / max(-mv.z, 1e-6));\n  if (l <= 0.0 || dn < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);\n}",
        fragmentShader: "varying vec3 vC; varying float vP;\nvoid main() { vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard; gl_FragColor = vec4(min(vC, vec3(1.0)), 1.0); }" });
      var hemi = new THREE.HemisphereLight(0xffffff, 0x8f95d6, .64), sun = new THREE.DirectionalLight(0xffffff, .5); hemi.position.set(0, 0, 1); sun.position.set(.5, -.9, 1.4); scene.add(hemi); scene.add(sun);
      var GR = null;
      function grip(gd) {                                          // a simple parallel gripper on a jointed arm, built in the scene so it turns with the view and sits in front of and behind the dots
        var G = new THREE.Group(), H = new THREE.Group(), mats = [], lines = new THREE.LineBasicMaterial({ color: 0x2E3270, transparent: true }), Y = new THREE.Vector3(0, 1, 0);
        var M = function (c) { var m = new THREE.MeshLambertMaterial({ color: c, transparent: true }); mats.push(m); return m; };
        var mPalm = M(0x5E64CE), mFin = M(0x8A90E8), mPad = M(0xF6F6FD), mJoint = M(0x8F95E0), mLink = M(0xE6E8F8);
        var box = function (w, d, h, mat, x, z, par) { var g = new THREE.BoxGeometry(w, d, h), m = new THREE.Mesh(g, mat); m.position.set(x, 0, z); m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), lines)); par.add(m); return m; };
        var rod = function (p, q, r, mat) { var d = new THREE.Vector3().subVectors(q, p), len = d.length(), g = THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(r, len, 6, 18) : new THREE.CylinderGeometry(r, r, len, 18), m = new THREE.Mesh(g, mat);
          m.position.copy(p).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(Y, d.normalize()); G.add(m); return m; };
        var ball = function (p, r, mat) { var m = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 16), mat); m.position.copy(p); G.add(m); return m; };
        H.rotation.z = Math.atan2(gd.a[1], gd.a[0]); G.add(H);                                   // the hand's x axis is the direction the fingers open in
        box(.46, .15, .12, mPalm, 0, .2, H); box(.24, .12, .06, mPalm, 0, .29, H);
        var fing = [-1, 1].map(function (sd) { var fg = new THREE.Group(); H.add(fg); box(.05, .095, .24, mFin, 0, .02, fg); box(.012, .075, .1, mPad, -sd * .03, -.04, fg); return fg; });
        var ca = Math.cos(D.def.az), sa = Math.sin(D.def.az), R = new THREE.Vector3(-sa, ca, 0), B = new THREE.Vector3(-ca, -sa, 0), Zu = new THREE.Vector3(0, 0, 1);   // screen-right and away-from-viewer at the starting viewpoint
        var J0 = new THREE.Vector3(0, 0, .32), J1 = new THREE.Vector3(0, 0, .45), J2 = J1.clone().addScaledVector(R, .58).addScaledVector(B, .1).addScaledVector(Zu, .4), J3 = J2.clone().addScaledVector(R, 2.2).addScaledVector(B, 1.1).addScaledVector(Zu, 1.0);
        rod(J0, J1, .066, mJoint); ball(J1, .09, mJoint); rod(J1, J2, .06, mLink); ball(J2, .096, mJoint); rod(J2, J3, .066, mLink);
        G.visible = false; scene.add(G); return { g: G, f: fing, mats: mats, lines: lines };
      }
      var clamp = function (q) { return q < 0 ? 0 : q > 1 ? 1 : q; }, norm = function (q) { var l = Math.hypot(q[0], q[1], q[2]) || 1; return [q[0] / l, q[1] / l, q[2] / l]; };
      var D = null, Z = null, lastF = 0, hold = null, homing = false, pts = null, W = 0, H = 0, yaw = 0, pitch = 0, drag = null, T0 = 0, vis = true, raf = 0, cur = -2, GX = 4, GY = 3, IW = 240, IH = 180;      // a camera shows a 4 x 3 feature image; before that, its own sharp picture of the scene (240 x 180)
      var FT = (/[?&]fxT=([\d.]+)/.exec(location.search) || [])[1];           // ?fxT=7.5 holds the loop at that second (for previews)
      var size = function () { W = gl.clientWidth; H = gl.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); ov.width = Math.round(W * pr); ov.height = Math.round(H * pr); cam.aspect = W / H; cam.updateProjectionMatrix(); if (D) U.uSize.value = D.dot * H * pr / (2 * Math.tan(FOV * Math.PI / 360)); };
      if ("ResizeObserver" in window) new ResizeObserver(size).observe(gl);

      function show(def) {
        if (pts) { scene.remove(pts); pts.geometry.dispose(); }
        var g = def.g, n = g.n, pos = g.pos, i, j, k, seed = 9, rnd = function () { seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9E3779B9 | 0; return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296; };
        var rx = -Math.sin(def.az), ry = Math.cos(def.az), cams = def.cams;
        cams.forEach(function (c) { c.f = norm([c.T[0] - c.A[0], c.T[1] - c.A[1], c.T[2] - c.A[2]]); c.r = norm([c.f[1], -c.f[0], 0]); c.u = [c.r[1] * c.f[2] - c.r[2] * c.f[1], c.r[2] * c.f[0] - c.r[0] * c.f[2], c.r[0] * c.f[1] - c.r[1] * c.f[0]];
          c.sx = (c.A[0] - def.c[0]) * rx + (c.A[1] - def.c[1]) * ry; c.mx = .2; c.my = .15; c.bin = new Float32Array(GX * GY * 4); });
        cams.sort(function (p, q) { return p.sx - q.sx; }); cams.forEach(function (c, q) { c.t = .4 + (def.gap || .45) * q; c.q = q; });
        var own = new Uint8Array(n), aCam = new Float32Array(n * 3), aL = new Float32Array(n * 2), feat = g.sets[1], co = new Uint8ClampedArray(n * 3), co2 = new Uint8ClampedArray(n * 3), blocks = {};
        var uvz = function (idx, c) { var qx = pos[3 * idx] - c.A[0], qy = pos[3 * idx + 1] - c.A[1], qz = pos[3 * idx + 2] - c.A[2], z = qx * c.f[0] + qy * c.f[1] + qz * c.f[2]; return z > 0 ? [(qx * c.r[0] + qy * c.r[1] + qz * c.r[2]) / z, (qx * c.u[0] + qy * c.u[1] + qz * c.u[2]) / z] : null; };
        var block = function (kc, idx) {                             // per-view feature: one colour per coarse patch of that camera's image
          var w = def.ps ? uvz(idx, cams[kc]) : null, key = w ? kc + "," + Math.floor(w[0] / def.ps + (rnd() - .5) * .36) + "," + Math.floor(w[1] / def.ps + (rnd() - .5) * .36)
            : kc + "," + Math.floor((pos[3 * idx] + kc * def.bs * .37) / def.bs) + "," + Math.floor((pos[3 * idx + 1] + kc * def.bs * .61) / def.bs) + "," + Math.floor(pos[3 * idx + 2] / def.bs), bl; key += "," + g.ins[idx]; bl = blocks[key];        // one colour per patch and object, so an object is never painted over by its neighbour's colour
          if (!bl) { if (def.wild) { var h = rnd() * 6, m = Math.floor(h), f = h - m, v = 250, lo = 70, dn = v - (v - lo) * f, up = lo + (v - lo) * f; bl = m === 0 ? [v, up, lo] : m === 1 ? [dn, v, lo] : m === 2 ? [lo, v, up] : m === 3 ? [lo, dn, v] : m === 4 ? [up, lo, v] : [v, lo, dn]; }
            else { var th = (kc - (cams.length - 1) / 2) * (def.hue || 0) + (rnd() - .5) * (def.noise || 0), ca = Math.cos(th), sa = Math.sin(th), k1 = (1 - ca) / 3, s3 = .57735 * sa, lt = (def.calm && def.calm[g.ins[idx]] ? .97 : .86) + .2 * rnd(), r0 = feat[3 * idx], g0 = feat[3 * idx + 1], b0 = feat[3 * idx + 2];   // every view turns the hues its own way
              bl = [r0 * (ca + k1) + g0 * (k1 - s3) + b0 * (k1 + s3), r0 * (k1 + s3) + g0 * (ca + k1) + b0 * (k1 - s3), r0 * (k1 - s3) + g0 * (k1 + s3) + b0 * (ca + k1)].map(function (v) { return v * lt; }); var gm = (bl[0] + bl[1] + bl[2]) / 3; bl = bl.map(function (v) { return gm + (v - gm) * 1.25; }); }        // as strong as the ManyUp colours, a little more saturated
            bl.s = [0, 0, 0, 0]; blocks[key] = bl; }
          return bl; };
        for (i = 0; i < n; i++) { var best = 0, bd = Infinity; for (k = 0; k < cams.length; k++) { var dd = Math.pow(pos[3 * i] - cams[k].A[0], 2) + Math.pow(pos[3 * i + 1] - cams[k].A[1], 2); if (dd < bd) { bd = dd; best = k; } } own[i] = best; var sb = best, sd = Infinity; for (k = 0; k < cams.length; k++) if (k !== best) { var d2 = Math.pow(pos[3 * i] - cams[k].A[0], 2) + Math.pow(pos[3 * i + 1] - cams[k].A[1], 2); if (d2 < sd) { sd = d2; sb = k; } }
          var c = cams[best], q0 = rnd(), far = clamp(Math.hypot(pos[3 * i] - c.T[0], pos[3 * i + 1] - c.T[1], pos[3 * i + 2] - c.T[2]) / (def.R * .8));
          aCam[3 * i] = c.A[0]; aCam[3 * i + 1] = c.A[1]; aCam[3 * i + 2] = c.A[2]; aL[2 * i] = c.t + .15 + .55 * far + .1 * q0;
          aL[2 * i + 1] = .6 * clamp(((pos[3 * i] - def.c[0]) * rx + (pos[3 * i + 1] - def.c[1]) * ry) / (def.R * 1.6) + .5) + .18 * q0;             // every later change sweeps from screen-left to screen-right
          var bl = block(def.wild ? Math.floor(rnd() * cams.length) : best, i);       // its own camera's colour, or (wild) any one camera's, so neighbouring dots on one surface disagree
          for (j = 0; j < 3; j++) co[3 * i + j] = bl[j]; var b2 = bl; for (j = 0; j < 3; j++) co2[3 * i + j] = b2[j]; }
        for (i = 0; i < n; i += 3) { var c0 = cams[own[i]], w0 = uvz(i, c0); if (w0) { c0.mx = Math.max(c0.mx, Math.abs(w0[0])); c0.my = Math.max(c0.my, Math.abs(w0[1])); } }
        cams.forEach(function (c) { c.mx = Math.min(.7, c.mx); c.my = Math.min(.54, c.my); });
        var img0 = g.sets[0];                                         // the picture each camera takes (stage 0): the scene's dots in their own colours, splatted with a depth test into a small sharp image. The input images are the high-resolution side of the story; only the features are coarse.
        cams.forEach(function (c) {
          var cv = document.createElement("canvas"); cv.width = IW; cv.height = IH; var cx2 = cv.getContext("2d"), im = cx2.createImageData(IW, IH), dd = im.data, zb = new Float32Array(IW * IH), kx = IW * .5 / c.mx, ky = IH * .5 / c.my, rr = def.dot * .6, e, px, qx, qy, qz, z, sx, sy, rd, x0, x1, y0, y1, x, y;
          for (e = 0; e < IW * IH; e++) { zb[e] = Infinity; dd[4 * e] = 247; dd[4 * e + 1] = 247; dd[4 * e + 2] = 252; dd[4 * e + 3] = 255; }
          for (px = 0; px < n; px++) {
            qx = pos[3 * px] - c.A[0]; qy = pos[3 * px + 1] - c.A[1]; qz = pos[3 * px + 2] - c.A[2]; z = qx * c.f[0] + qy * c.f[1] + qz * c.f[2]; if (z < .05) continue;
            sx = (qx * c.r[0] + qy * c.r[1] + qz * c.r[2]) / z * kx + IW * .5; sy = IH * .5 - (qx * c.u[0] + qy * c.u[1] + qz * c.u[2]) / z * ky; rd = Math.max(1.2, Math.min(5, rr / z * kx));
            x0 = Math.max(0, Math.floor(sx - rd)); x1 = Math.min(IW - 1, Math.ceil(sx + rd)); y0 = Math.max(0, Math.floor(sy - rd)); y1 = Math.min(IH - 1, Math.ceil(sy + rd));
            for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { if ((x - sx) * (x - sx) + (y - sy) * (y - sy) > rd * rd) continue; e = y * IW + x; if (z < zb[e]) { zb[e] = z; dd[4 * e] = img0[3 * px]; dd[4 * e + 1] = img0[3 * px + 1]; dd[4 * e + 2] = img0[3 * px + 2]; } } }
          cx2.putImageData(im, 0, 0); c.pic = cv;
        });
        for (i = 0; i < n; i += 3) { var c1 = cams[own[i]], w1 = uvz(i, c1); if (!w1) continue; var bx = Math.floor((w1[0] / c1.mx * .5 + .5) * GX), by = Math.floor((.5 - w1[1] / c1.my * .5) * GY); if (bx < 0 || by < 0 || bx >= GX || by >= GY) continue;
          var o = (by * GX + bx) * 4, mb = block(own[i], i); for (j = 0; j < 3; j++) c1.bin[o + j] += mb[j]; c1.bin[o + 3]++; }
        var stages = [g.sets[0], co].concat(g.sets.slice(1)), T = [0, .4 + (def.gap || .45) * cams.length + .9];
        for (i = 2; i < stages.length; i++) T[i] = T[i - 1] + def.durs[i - 1];
        var geo = new THREE.BufferGeometry(), bA = new THREE.BufferAttribute(new Uint8ClampedArray(stages[0]), 3, true), bB = new THREE.BufferAttribute(new Uint8ClampedArray(stages[0]), 3, true);
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("cA", bA); geo.setAttribute("cB", bB); geo.setAttribute("aCam", new THREE.BufferAttribute(aCam, 3));
        geo.setAttribute("aV", new THREE.BufferAttribute(g.v, 3)); geo.setAttribute("aL", new THREE.BufferAttribute(aL, 2)); geo.setAttribute("cC", new THREE.BufferAttribute(co2, 3, true));
        var aB = new Float32Array(n), lf = def.lift; if (lf) { for (i = 0; i < n; i++) aB[i] = g.ins[i] >= lf.from ? 1 : 0; U.uPiv.value.set(lf.piv[0], lf.piv[1], lf.piv[2]); U.uAx.value.set(lf.ax[0], lf.ax[1], lf.ax[2]); U.uSh.value.set(lf.sh[0], lf.sh[1], lf.sh[2], lf.sh[3]); } geo.setAttribute("aB", new THREE.BufferAttribute(aB, 1)); geo.setAttribute("aLv", new THREE.BufferAttribute(new Float32Array(g.lv || n), 1));
        pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
        D = { def: def, cams: cams, stages: stages, T: T, LOOP: T[T.length - 1] + def.durs[def.durs.length - 1] + .7, bA: bA, bB: bB, dist: def.R / Math.sin(FOV * Math.PI / 360) * def.dz, dot: def.dot, FD: def.R * .2 };
        Z = { x: def.c[0], y: def.c[1], z: def.c[2], d: def.dz }; dots.innerHTML = ""; def.labels.forEach(function (name, q) { var e = mk("i"), jump = function () { if (calm) hold = D.T[q] + ((q + 1 < D.T.length ? D.T[q + 1] : D.LOOP - .7) - D.T[q]) * .92; else T0 = performance.now() - (D.T[q] + .02) * 1000; if (!q) homing = true; kick(); };      // a dot jumps to its stage
          e.title = name; e.tabIndex = 0; e.setAttribute("role", "button"); e.setAttribute("aria-label", "Go to: " + name); e.onclick = jump; e.onkeydown = function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); jump(); } }; dots.appendChild(e); }); cur = -2; yaw = 0; pitch = 0; T0 = performance.now(); size();
      }
      var P = function (p) { V.set(p[0], p[1], p[2]).project(cam); return [(V.x * .5 + .5) * W, (.5 - V.y * .5) * H, V.z]; };
      var path = function (ps, close) { octx.beginPath(); ps.forEach(function (p, q) { if (q) octx.lineTo(p[0], p[1]); else octx.moveTo(p[0], p[1]); }); if (close) octx.closePath(); };
      function overlay(t, s) {                                     // the cameras, drawn flat on top so they stay readable: faces, the camera's picture (later its 4 x 3 feature image), outline, a dashed line to what they look at; then the scene's own labels
        octx.setTransform(pr, 0, 0, pr, 0, 0); octx.clearRect(0, 0, W, H); octx.lineJoin = octx.lineCap = "round";
        var list = []; D.cams.forEach(function (c) { var al = clamp((t - c.t) / .35), ap = P(c.A); if (al > 0 && ap[2] < 1) list.push({ c: c, a: al, ap: ap }); });
        list.sort(function (p, q) { return q.ap[2] - p.ap[2]; });
        list.forEach(function (o) {
          var c = o.c, sc = D.FD * (.5 + .5 * (1 - Math.pow(1 - o.a, 3))), ap = o.ap, tp = P(c.T), seen = clamp((t - D.T[1] - .5 * c.q / D.cams.length) / .4);
          var cor = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(function (mm) { return P([0, 1, 2].map(function (q) { return c.A[q] + sc * (c.f[q] + mm[0] * c.mx * c.r[q] + mm[1] * c.my * c.u[q]); })); });
          octx.globalAlpha = o.a * (t > c.t && t < c.t + 1.3 ? .75 : .2); octx.setLineDash([3, 4]); octx.strokeStyle = "#6168D0"; octx.lineWidth = 1.2; path([ap, tp]); octx.stroke(); octx.setLineDash([]);
          octx.globalAlpha = o.a * .13; octx.fillStyle = "#8F95EA"; for (var q = 0; q < 4; q++) { path([ap, cor[q], cor[(q + 1) % 4]], true); octx.fill(); }
          var at = function (aa, bb) { var top = [cor[0][0] + (cor[1][0] - cor[0][0]) * aa, cor[0][1] + (cor[1][1] - cor[0][1]) * aa], bot = [cor[3][0] + (cor[2][0] - cor[3][0]) * aa, cor[3][1] + (cor[2][1] - cor[3][1]) * aa]; return [top[0] + (bot[0] - top[0]) * bb, top[1] + (bot[1] - top[1]) * bb]; };
          if (seen < 1 && c.pic) { octx.globalAlpha = o.a * .98; octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = "high";                // its picture of the scene, mapped onto the image plane as two triangles (top-left one first over the whole plane, so no seam shows)
            var tex = function (p0, p1, p2, clipTo, flip) { var w = IW, h = IH, ta, tb, tc, td, te, tf;
              if (!flip) { ta = (p1[0] - p0[0]) / w; tb = (p1[1] - p0[1]) / w; tc = (p2[0] - p0[0]) / h; td = (p2[1] - p0[1]) / h; te = p0[0]; tf = p0[1]; }
              else { ta = (p0[0] - p1[0]) / w; tb = (p0[1] - p1[1]) / w; tc = (p0[0] - p2[0]) / h; td = (p0[1] - p2[1]) / h; te = p0[0] - ta * w - tc * h; tf = p0[1] - tb * w - td * h; }
              octx.save(); path(clipTo, true); octx.clip(); octx.transform(ta, tb, tc, td, te, tf); octx.drawImage(c.pic, 0, 0); octx.restore(); };
            tex(cor[0], cor[1], cor[3], cor, false); tex(cor[2], cor[3], cor[1], [cor[2], cor[3], cor[1]], true); }
          if (seen > 0) { octx.globalAlpha = o.a * .95 * seen;                               // then the coarse feature image that the VFM makes of it
            for (var gy = 0; gy < GY; gy++) for (var gx = 0; gx < GX; gx++) { var ee = (gy * GX + gx) * 4, cnt = c.bin[ee + 3], colr = [0, 1, 2].map(function (q) { return Math.round(cnt ? c.bin[ee + q] / cnt : 238); });
              octx.fillStyle = "rgb(" + colr.join(",") + ")"; path([at(gx / GX, gy / GY), at((gx + 1) / GX, gy / GY), at((gx + 1) / GX, (gy + 1) / GY), at(gx / GX, (gy + 1) / GY)], true); octx.fill(); } }
          var wire = function () { octx.beginPath(); cor.forEach(function (p) { octx.moveTo(ap[0], ap[1]); octx.lineTo(p[0], p[1]); }); cor.forEach(function (p, q) { if (q) octx.lineTo(p[0], p[1]); else octx.moveTo(p[0], p[1]); }); octx.closePath(); octx.stroke(); };
          octx.globalAlpha = o.a * .9; octx.strokeStyle = "#FFFFFF"; octx.lineWidth = 3.2; wire(); octx.globalAlpha = o.a; octx.strokeStyle = "#5A60C8"; octx.lineWidth = 1.3; wire();
          octx.fillStyle = "#4C52BF"; octx.beginPath(); octx.arc(ap[0], ap[1], 2.6, 0, 7); octx.fill();
        });
        octx.globalAlpha = 1; if (D.def.extra && s >= 0) D.def.extra(s, t - D.T[s], (s + 1 < D.T.length ? D.T[s + 1] : D.LOOP - .7) - D.T[s], P, octx);
      }
      function frame(now) {
        raf = 0; if (!vis || document.hidden || !D) return;
        var t = FT != null ? +FT : hold != null ? hold : calm ? D.LOOP - 1.2 : ((now - T0) / 1000) % D.LOOP, s = 0, i; for (i = 0; i < D.T.length; i++) if (t >= D.T[i]) s = i;
        if (s !== cur) { cur = s; D.bA.array.set(D.stages[Math.max(0, s - 1)]); D.bB.array.set(D.stages[s]); D.bA.needsUpdate = D.bB.needsUpdate = true; lab.textContent = D.def.labels[s]; lab.style.color = (D.def.tints && D.def.tints[s]) || "";
          Array.prototype.forEach.call(dots.children, function (e, q) { e.classList.toggle("on", q === s); }); }
        st.classList.toggle("fx-dim", FT == null && !calm && t > D.LOOP - .7);
        if ((homing || (FT == null && !calm && t > D.LOOP - .7)) && !drag) { yaw *= .82; pitch *= .82; if (Math.abs(yaw) + Math.abs(pitch) < .002) { yaw = pitch = 0; homing = false; } }      // back to the starting viewpoint while the loop fades out, or after a jump to the first stage
        var az = D.def.az + yaw + (calm ? 0 : .2 * Math.sin(now / 5200)), el = Math.max(.12, Math.min(1.35, D.def.el + pitch + (calm ? 0 : .035 * Math.sin(now / 7000))));
        var fo = D.def.focus && s >= D.def.focus.from && t < D.LOOP - .7 ? D.def.focus : null, tc = fo ? fo.c : D.def.c, kz = FT != null || calm ? 1 : 1 - Math.exp(-Math.min(.1, (now - lastF) / 1000) * 2.2), dist; lastF = now;
        Z.x += (tc[0] - Z.x) * kz; Z.y += (tc[1] - Z.y) * kz; Z.z += (tc[2] - Z.z) * kz; Z.d += ((fo ? fo.dz : D.def.dz) - Z.d) * kz; C3.set(Z.x, Z.y, Z.z); dist = D.def.R / Math.sin(FOV * Math.PI / 360) * Z.d;      // drifts towards the focus object for the last stages
        cam.position.set(C3.x + dist * Math.cos(el) * Math.cos(az), C3.y + dist * Math.cos(el) * Math.sin(az), C3.z + dist * Math.sin(el)); cam.lookAt(C3); cam.updateMatrixWorld();
        var ps = D.def.lift ? D.def.lift.at(s, t - D.T[s]) : null; U.uLf.value.set(ps ? ps.z : 0, ps ? ps.th : 0, ps ? ps.sh : 0);
        if (D.def.grip) { if (!GR) GR = grip(D.def.grip); GR.g.visible = !!ps; if (ps) { var gp = D.def.grip.p, go = .108 + .075 * ps.op; GR.g.position.set(gp[0], gp[1], gp[2] + ps.z + ps.gz); GR.f[0].position.x = -go; GR.f[1].position.x = go; GR.mats.forEach(function (m) { m.opacity = ps.al; }); GR.lines.opacity = .38 * ps.al; } }
        U.uT.value = t; U.uS.value = s ? t - D.T[s] : 99; U.uPM.value = s === 1 ? 1 : s === 2 ? 2 : 0; U.uCM.value = s < 2 ? 0 : s === 2 ? 1 : 2; U.uTile.value = D.def.bs * .97 / D.def.dot; U.uDn.value = s < 2 ? 0 : s === 2 ? 1 : 2;      // stage 1 = patches forming, stage 2 = patches breaking up into fine dots
        renderer.render(scene, cam); overlay(t, s);
        raf = requestAnimationFrame(frame);
      }
      var kick = function () { if (!raf) raf = requestAnimationFrame(frame); };
      gl.addEventListener("pointerdown", function (e) { homing = false; drag = { x: e.clientX, y: e.clientY, yaw: yaw, pitch: pitch }; gl.classList.add("drag"); try { gl.setPointerCapture(e.pointerId); } catch (_) {} });
      gl.addEventListener("pointermove", function (e) { if (drag) { yaw = drag.yaw - (e.clientX - drag.x) * .008; pitch = Math.max(-.3, Math.min(.7, drag.pitch + (e.clientY - drag.y) * .006)); } });
      var up = function () { drag = null; gl.classList.remove("drag"); }; gl.addEventListener("pointerup", up); gl.addEventListener("pointercancel", up);
      if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { es.forEach(function (en) { vis = en.isIntersecting; }); kick(); }).observe(st);
      document.addEventListener("visibilitychange", kick);
      show(sceneHero()); kick(); st.classList.add("ready");
    }
  })();
})();
