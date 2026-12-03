(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const mk = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const NS = "http://www.w3.org/2000/svg";
  const sv = (t, a, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; return e; };
  const C = { ours: "#4C52BF", c3g: "#C8692F", iggt: "#0E9A82", ref: "#A3A5B8", grid: "#ECEDF4", axis: "#8C8FA6", muted: "#555A72" };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------------- section map (rail + top bar) ---------------- */
  const links = [...document.querySelectorAll(".toc a, .topnav a")];
  const secs = [...new Set(links.map(a => a.getAttribute("href")))].map(h => document.querySelector(h)).filter(Boolean);
  function markNav(id) { links.forEach(a => a.setAttribute("aria-current", String(a.getAttribute("href") === "#" + id))); }
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) markNav(e.target.id); }), { rootMargin: "-35% 0px -60% 0px" });
    secs.forEach(s => io.observe(s));
  }
  markNav("overview");

  /* ---------------- video chapters ---------------- */
  const CH = [[4, "Motivation"], [35, "Method"], [65, "Geometry-aware attention"], [74, "Results"]];
  const vid = $("vid");
  function seek(t) {
    const go = () => { try { vid.currentTime = t; } catch (e) { /* ignore */ } const p = vid.play(); if (p && p.catch) p.catch(() => {}); };
    if (vid.readyState >= 1) go(); else { vid.preload = "metadata"; vid.addEventListener("loadedmetadata", go, { once: true }); vid.load(); }
  }
  CH.forEach(([t, n]) => {
    const b = mk("button"); b.type = "button";
    b.append(mk("span", null, Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0")), document.createTextNode(n));
    b.onclick = () => seek(t);
    $("chapters").appendChild(b);
  });


  /* ---------------- motivation example: one 3D point in two views ---------------- */
  const EX = [{"id": "mg_aloe_s060", "v": [1, 3], "name": "Aloe", "ds": "Nerfbusters", "m": "manyup_qknn", "xy": [[231, 142], [43, 125]], "sw": {"lr": ["#301BA1", "#29D6B7"], "anyup": ["#24169F", "#29E0B6"], "ours": ["#1479A6", "#147AA7"]}, "d": {"lr": 188.9, "anyup": 203.4, "ours": 1.6}}, {"id": "mg_plant_s025", "v": [1, 3], "name": "House plant", "ds": "Nerfbusters", "m": "manyup_qknn", "xy": [[78, 105], [179, 191]], "sw": {"lr": ["#F871A0", "#C629DF"], "anyup": ["#FF7498", "#D11BE2"], "ours": ["#EE40B8", "#ED3CBA"]}, "d": {"lr": 108.5, "anyup": 124.7, "ours": 4.1}}, {"id": "hs_ai_015_010_s036", "v": [1, 3], "name": "Living room", "ds": "Hypersim", "m": "manyup_gt_qknn", "xy": [[112, 157], [44, 151]], "sw": {"lr": ["#5D7314", "#871D70"], "anyup": ["#82761C", "#780985"], "ours": ["#4F5018", "#4E4E1B"]}, "d": {"lr": 132.7, "anyup": 151.7, "ours": 2.9}}];
  const EX_COLS = [["Input views", "rgb.jpg", "", null], ["Low-res VFM tokens", "lr.png", "px", "lr"], ["Per-view upsampler (AnyUp)", "anyup.jpg", "", "anyup"], ["ManyUp (ours)", "{m}.jpg", "ours", "ours"]];
  const EX_VERDICT = { lr: ["Coarse", "and different in each view", false], anyup: ["Sharp", "but different in each view", false], ours: ["Sharp", "and the same in both views", true] };
  function exShow(i) {
    const it = EX[i], g = $("exgrid"); g.replaceChildren();
    g.appendChild(mk("div"));
    EX_COLS.forEach(([t, , cls]) => g.appendChild(mk("div", "ch" + (cls === "ours" ? " ours" : ""), t)));
    it.v.forEach((v, r) => {
      g.appendChild(mk("div", "rl", "View " + (r ? "B" : "A")));
      EX_COLS.forEach(([t, f, cls]) => {
        const tile = mk("div", "tile" + (cls === "ours" ? " ours" : "")), im = mk("img", cls === "px" ? "px" : "");
        im.src = "viewer/upmv/" + it.id + "_v" + v + "_" + f.replace("{m}", it.m); im.alt = t + ", view " + (r ? "B" : "A"); im.loading = "lazy";
        const xy = it.xy[r], m = mk("span", "mk" + (f === "rgb.jpg" ? "" : " small"));
        m.style.left = ((xy[0] + 0.5) / 2.56) + "%"; m.style.top = ((xy[1] + 0.5) / 2.56) + "%";
        tile.append(im, m); g.appendChild(tile);
      });
    });
    g.appendChild(mk("div", "rl", "At the point"));
    EX_COLS.forEach(([, , cls, key]) => {
      const cell = mk("div", "sw" + (key === "ours" ? " ours" : ""));
      if (!key) { cell.classList.add("mid-cell"); cell.appendChild(mk("div", "vp neutral", "Same 3D point")); g.appendChild(cell); return; }
      const [vq, vc, ok] = EX_VERDICT[key];
      const pair = mk("div", "pair");
      it.sw[key].forEach((c, k) => {
        if (k) pair.appendChild(mk("span", "sign", ok ? "=" : "≠"));
        const sq = mk("i"); sq.style.background = c; sq.title = "View " + (k ? "B" : "A") + ": " + c; pair.appendChild(sq);
      });
      const vp = mk("div", "vp " + (ok ? "ok" : "bad")); vp.append(mk("b", null, vq), document.createTextNode(" " + vc));
      cell.append(pair, vp); g.appendChild(cell);
    });
    document.querySelectorAll("#ex-scenes .scene").forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
  }
  EX.forEach((it, i) => {
    const b = mk("button", "scene"); b.type = "button"; b.setAttribute("aria-label", it.name + " (" + it.ds + ")");
    const im = mk("img"); im.src = "viewer/upmv/thumb_" + it.id + ".jpg"; im.alt = ""; im.loading = "lazy";
    b.append(im, document.createTextNode(it.name)); b.onclick = () => exShow(i); $("ex-scenes").appendChild(b);
  });
  exShow(0);

  /* ---------------- method: architecture figure / geometry-aware attention on a real scene ---------------- */
  /* three.js (about 0.6 MB) is shared with the 3D explorer tab and loaded by whichever opens first */
  window.__loadThree = function () {
    if (window.__threeP) return window.__threeP;
    const add = src => new Promise((ok, bad) => { const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = bad; document.head.appendChild(sc); });
    window.__threeP = (window.THREE && window.THREE.OrbitControls) ? Promise.resolve()
      : add("https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js").then(() => add("https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js"));
    window.__threeP.catch(() => { window.__threeP = null; });
    return window.__threeP;
  };
  (function () {
    const mr = $("mr");
    if (!mr) return;
    let started = false;
    function start() {
      if (started) return; started = true;
      Promise.all([window.__loadThree(), fetch("viewer/attn_real.json").then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })])
        .then(([, D]) => realAttention(D))
        .catch(() => { started = false; $("mr-status").textContent = "The 3D scene could not be loaded. Check the connection and reload the page."; });
    }
    if ("IntersectionObserver" in window) {   // three.js and the scene data load only when the view comes near the screen
      const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); start(); } }, { rootMargin: "400px 0px" });
      io.observe(mr);
    } else start();

    function realAttention(D) {
      const THREE = window.THREE;
      const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
      const bytes = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
      const f32 = b => new Float32Array(bytes(b).buffer), i16 = b => new Int16Array(bytes(b).buffer), u16 = b => new Uint16Array(bytes(b).buffer);
      const N = D.n, CEN = f32(D.cen), RGB = bytes(D.rgb), VALID = bytes(D.valid);
      const q0 = D.queries[0], cur = Object.assign({}, q0, { cand: i16(q0.cand), attn: f32(q0.attn), pix: f32(q0.pix), pixc: bytes(q0.pixc), pixk: bytes(q0.pixk) });
      const T = 26, STEPS = [["1 · 3D k-NN", 0], ["2 · 3D RoPE", 8], ["3 · 3D patch extent", 14], ["4 · Output", 20]], DUR = [8, 6, 6, 6];
      const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      const hex = c => "#" + c.map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
      const UPV = new THREE.Vector3(...D.up), TOPN = cur.top.length;
      const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

      /* time: advances only while playing and on screen */
      let tNow = reduce ? 19.4 : 0, playing = !reduce, onScreen = false, userCam = false;
      const pp = $("mr-pp"); pp.textContent = playing ? "Pause" : "Play";
      pp.onclick = () => { playing = !playing; pp.textContent = playing ? "Pause" : "Play"; };
      const stepBtns = STEPS.map(([n, s], k) => {
        const b = el("button", "mr-step"); b.type = "button"; b.append(el("span", null, n)); const bar = el("span", "bar"); bar.appendChild(el("i")); b.appendChild(bar);
        b.onclick = () => { tNow = playing ? s : s + DUR[k] - 0.6; userCam = false; }; $("mr-steps").appendChild(b); return b;
      });
      D.thumbs.forEach((src, v) => {
        const t = el("div", "mr-thumb" + (v === cur.view ? " q" : "")); const im = el("img"); im.src = src; im.alt = ""; t.append(im, el("b", null, "View " + D.views[v]));
        if (v === cur.view) { const m = el("span", "qm"); m.style.left = ((cur.x + .5) / 2.56) + "%"; m.style.top = ((cur.y + .5) / 2.56) + "%"; t.appendChild(m); }
        $("mr-thumbs").appendChild(t);
      });

      let renderer;
      try { renderer = new THREE.WebGLRenderer({ canvas: $("mr-cv"), antialias: true }); } catch (e) { $("mr-status").textContent = "WebGL is not available in this browser."; return; }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor(0xffffff, 1);
      const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.005, 50);
      camera.up.copy(UPV);
      const cv = $("mr-cv"), controls = new THREE.OrbitControls(camera, cv);
      controls.enableDamping = true; controls.dampingFactor = 0.1; controls.enableZoom = false; controls.enablePan = false;
      controls.addEventListener("start", () => { userCam = true; });

      /* ground-truth mesh, unlit vertex colors; later steps wash it toward white so the attention stands out */
      const M = D.mesh, vq = u16(M.v), nv = vq.length / 3, mpos = new Float32Array(nv * 3), mcol = new Float32Array(nv * 3), mc = bytes(M.c);
      for (let i = 0; i < nv; i++) for (let a = 0; a < 3; a++) { mpos[i * 3 + a] = M.lo[a] + (M.hi[a] - M.lo[a]) * vq[i * 3 + a] / 65535; mcol[i * 3 + a] = mc[i * 3 + a] / 255; }
      const mg = new THREE.BufferGeometry();
      mg.setAttribute("position", new THREE.BufferAttribute(mpos, 3)); mg.setAttribute("col", new THREE.BufferAttribute(mcol, 3));
      mg.setIndex(new THREE.BufferAttribute(M.f32 ? new Uint32Array(bytes(M.f).buffer) : u16(M.f), 1));
      const uWash = { value: 0 };
      scene.add(new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: { uWash }, side: THREE.DoubleSide,
        vertexShader: "attribute vec3 col; varying vec3 vC; void main() { vC = col; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform float uWash; varying vec3 vC; void main() { vec3 g = vec3(dot(vC, vec3(.3, .59, .11))); gl_FragColor = vec4(mix(vC, mix(g, vec3(1.0), .55), uWash), 1.0); }" })));

      /* points: round (pixels) or square (patch centroids), drawn a little toward the camera so they sit on the surface */
      const vs = "attribute vec3 col; attribute float alpha; attribute float psize; uniform float uScale; varying vec3 vCol; varying float vA;" +
        "void main() { vCol = col; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(psize * uScale / -mv.z, 1.0, 64.0); mv.xyz *= 0.985; gl_Position = projectionMatrix * mv; }";
      const fsRound = "varying vec3 vCol; varying float vA; void main() { vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard;" +
        "float edge = smoothstep(0.5, 0.42, r); gl_FragColor = vec4(r > 0.36 ? vCol * 0.6 : vCol, vA * edge); }";
      const fsSquare = "varying vec3 vCol; varying float vA; void main() { vec2 d = abs(gl_PointCoord - 0.5); float m = max(d.x, d.y); vec3 c = m > 0.40 ? vCol * 0.45 : vCol; gl_FragColor = vec4(c, vA); }";
      const uScale = { value: 400 };
      const pointsMat = square => new THREE.ShaderMaterial({ uniforms: { uScale }, vertexShader: vs, fragmentShader: square ? fsSquare : fsRound, transparent: true, depthWrite: false });

      const pg = new THREE.BufferGeometry();
      pg.setAttribute("position", new THREE.BufferAttribute(CEN, 3));
      const pcol = new Float32Array(N * 3), palpha = new Float32Array(N), psz = new Float32Array(N);
      pg.setAttribute("col", new THREE.BufferAttribute(pcol, 3)); pg.setAttribute("alpha", new THREE.BufferAttribute(palpha, 1)); pg.setAttribute("psize", new THREE.BufferAttribute(psz, 1));
      const patchMat = pointsMat(true), patches = new THREE.Points(pg, patchMat); patches.renderOrder = 4; scene.add(patches);

      /* pixels of the top patches (RGB), each patch's pixels drawn 40% closer to its centroid (static: no gathering motion) */
      const nx = cur.pixk.length, xg = new THREE.BufferGeometry();
      const xpos = new Float32Array(nx * 3), xcol = new Float32Array(nx * 3), xalpha = new Float32Array(nx), xsize = new Float32Array(nx).fill(1.0);
      for (let i = 0; i < nx; i++) { const g = cur.cand[cur.top[cur.pixk[i]]] * 3; for (let a = 0; a < 3; a++) { xpos[i * 3 + a] = CEN[g + a] + (cur.pix[i * 3 + a] - CEN[g + a]) * 0.6; xcol[i * 3 + a] = cur.pixc[i * 3 + a] / 255; } }
      xg.setAttribute("position", new THREE.BufferAttribute(xpos, 3)); xg.setAttribute("col", new THREE.BufferAttribute(xcol, 3));
      xg.setAttribute("alpha", new THREE.BufferAttribute(xalpha, 1)); xg.setAttribute("psize", new THREE.BufferAttribute(xsize, 1));
      const xMat = pointsMat(false); xMat.depthTest = false; const xpts = new THREE.Points(xg, xMat); xpts.renderOrder = 3; scene.add(xpts);

      /* k-NN sphere, query marker, rays, ellipsoids */
      const sph = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0x4C52BF, transparent: true, opacity: 0.06, depthWrite: false, depthTest: false }));
      const sphWire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.SphereGeometry(1, 24, 12)), new THREE.LineBasicMaterial({ color: 0x6E72C4, transparent: true, opacity: 0.3, depthTest: false }));
      sph.renderOrder = sphWire.renderOrder = 2; scene.add(sph, sphWire);
      const qMark = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0x4C52BF, depthTest: false }));
      const qRing = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, side: THREE.BackSide, depthTest: false }));
      qRing.renderOrder = 8; qMark.renderOrder = 9; scene.add(qRing, qMark);
      const rayGeo = new THREE.BufferGeometry(), rayPos = new Float32Array(TOPN * 6), rayCol = new Float32Array(TOPN * 6);
      rayGeo.setAttribute("position", new THREE.BufferAttribute(rayPos, 3)); rayGeo.setAttribute("color", new THREE.BufferAttribute(rayCol, 3));
      const rays = new THREE.LineSegments(rayGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthTest: false })); rays.renderOrder = 5; scene.add(rays);
      const ellGeo = new THREE.SphereGeometry(1, 24, 16);
      const ells = Array.from({ length: TOPN }, () => { const m = new THREE.Mesh(ellGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false })); m.matrixAutoUpdate = false; m.renderOrder = 1; scene.add(m); return m; });

      const sel = new Uint8Array(N), wG = new Float32Array(N);
      for (let k = 0; k < cur.cand.length; k++) { sel[cur.cand[k]] = 1; wG[cur.cand[k]] = cur.attn[k]; }
      const wMax = Math.max(...cur.attn), bs = cur.bext_top, blo = Math.min(...bs), bhi = Math.max(...bs), bextN = bs.map(b => (b - blo) / Math.max(1e-6, bhi - blo));
      const p0 = cur.parent * 3, base = new THREE.Vector3(CEN[p0], CEN[p0 + 1], CEN[p0 + 2]), q = new THREE.Vector3(...cur.xyz);
      sph.position.copy(base); sphWire.position.copy(base); qMark.position.copy(q); qRing.position.copy(q);
      cur.top.forEach((k, i) => {
        const g = cur.cand[k], c = [RGB[g * 3] / 255, RGB[g * 3 + 1] / 255, RGB[g * 3 + 2] / 255], e = cur.ell[i];
        ells[i].material.color.setRGB(c[0], c[1], c[2]);
        ells[i].matrix.set(e[0], e[3], e[6], CEN[g * 3], e[1], e[4], e[7], CEN[g * 3 + 1], e[2], e[5], e[8], CEN[g * 3 + 2], 0, 0, 0, 1);
        rayCol.set([c[0] * 0.7, c[1] * 0.7, c[2] * 0.7, c[0] * 0.7, c[1] * 0.7, c[2] * 0.7], i * 6);
      });
      const cam = D.cams[cur.view], C = new THREE.Vector3(...cam.c), FWD = new THREE.Vector3(...cam.fwd), d0 = C.distanceTo(q);
      controls.target.copy(q); camera.position.copy(C); controls.update();

      const CAPS = [
        ["3D k-NN.", "The query pixel keeps only the patches nearest to it in 3D, from all views."],
        ["3D RoPE.", "Queries and keys are rotated by their 3D positions, so attention depends on their relative 3D position."],
        ["3D patch extent.", "Each patch is modeled as a 3D Gaussian; compact patches on the query's surface get a larger bias."],
        ["Output.", "The weighted average of the raw VFM tokens becomes ManyUp's feature at the query pixel <span class=\"sw\" style=\"background:" + hex(cur.out) + "\"></span>."]
      ];
      let lastStep = -1;
      const GREY = [0.80, 0.80, 0.85], tmp = new THREE.Vector3(), qc0 = new THREE.Color(0x4C52BF), qc1 = new THREE.Color(hex(cur.out));
      function frame(t) {
        const step = t < 8 ? 0 : t < 14 ? 1 : t < 20 ? 2 : 3, p = (t - STEPS[step][1]) / DUR[step];
        stepBtns.forEach((b, k) => { b.classList.toggle("on", k === step); b.querySelector("i").style.width = (k < step ? 100 : k > step ? 0 : p * 100) + "%"; });
        if (step !== lastStep) { $("mr-cap").innerHTML = "<b>" + CAPS[step][0] + "</b><p>" + CAPS[step][1] + "</p>"; lastStep = step; }
        // step 1: 0-2 s the scene only, 2-4 s all patch centroids appear, 4-6.5 s the k-NN sphere grows, 6.5-8 s the rest fades out
        const sqIn = step === 0 ? ease((t - 2) / 1.6) : 1, grow = step === 0 ? ease((t - 4) / 2.5) : 1, fade = step === 0 ? ease((t - 6.5) / 1.3) : 1;
        const sphA = step === 0 ? (t < 4 ? 0 : 1) : step === 1 ? 1 - 0.7 * ease(p / 0.4) : 0.3;
        sph.scale.setScalar(Math.max(1e-4, cur.radius * grow)); sphWire.scale.copy(sph.scale);
        sph.material.opacity = 0.06 * sphA; sphWire.material.opacity = 0.3 * sphA;
        uWash.value = step === 0 ? 0.6 * fade : 0.6 + 0.25 * (step === 1 ? ease(p / 0.5) : 1);
        patchMat.depthTest = step === 0 && fade < 0.5;
        const outE = step === 3 ? ease(p / 0.45) : 0, zz = t < 8 ? 0 : t < 14 ? ease((t - 8) / 2.5) : 1, shrink = 1 - 0.4 * zz;
        for (let g = 0; g < N; g++) {
          const ok = VALID[g], c0 = RGB[g * 3] / 255, c1 = RGB[g * 3 + 1] / 255, c2 = RGB[g * 3 + 2] / 255;
          if (sel[g]) {
            const wr = Math.sqrt(wG[g] / wMax);
            pcol[g * 3] = c0; pcol[g * 3 + 1] = c1; pcol[g * 3 + 2] = c2;
            palpha[g] = ok ? sqIn * (0.95 * (1 - outE) + (0.15 + 0.85 * wr) * outE) : 0;
            psz[g] = (2.4 + 1.0 * fade) * shrink * (1 - outE) + (0.8 + 4.2 * wr) * outE;
          } else {
            pcol[g * 3] = c0 + (GREY[0] - c0) * fade; pcol[g * 3 + 1] = c1 + (GREY[1] - c1) * fade; pcol[g * 3 + 2] = c2 + (GREY[2] - c2) * fade;
            palpha[g] = ok ? sqIn * 0.95 * (1 - fade) : 0; psz[g] = 2.4;
          }
        }
        pg.attributes.col.needsUpdate = pg.attributes.alpha.needsUpdate = pg.attributes.psize.needsUpdate = true;
        const hl = step === 0 ? 0 : step === 1 ? ease(p / 0.4) : 1;
        xalpha.fill(hl * (step === 3 ? 1 - 0.6 * outE : 1)); xg.attributes.alpha.needsUpdate = true;
        const draw = step === 0 ? 0 : step === 1 ? ease(p / 0.6) : 1;
        cur.top.forEach((k, i) => { const g = cur.cand[k], e = Math.max(0, Math.min(1, draw * 1.25 - i * 0.03));
          rayPos.set([q.x, q.y, q.z, q.x + (CEN[g * 3] - q.x) * e, q.y + (CEN[g * 3 + 1] - q.y) * e, q.z + (CEN[g * 3 + 2] - q.z) * e], i * 6); });
        rayGeo.attributes.position.needsUpdate = true;
        rays.material.opacity = step <= 1 ? 0.95 : step === 2 ? 0.6 : 0.4;
        const ellE = step === 2 ? ease(p / 0.4) : step === 3 ? 1 - 0.5 * outE : 0;
        ells.forEach((m, i) => { m.material.opacity = ellE * (0.08 + 0.5 * bextN[i]); });
        qMark.material.color.copy(qc0).lerp(qc1, outE);
        const r0 = camera.position.distanceTo(q) * 0.011 * (1 + 0.4 * outE); qMark.scale.setScalar(r0); qRing.scale.setScalar(r0 * 1.45);
      }
      function placeCamera(t) {   // the query view's own camera, then an oblique view of the neighbourhood, then close to the query
        const wide = Math.min(d0, cur.radius * 4.2), close = Math.max(cur.rmax * 2.5, cur.rtop * 4);
        const k = t < 2 ? 0 : ease((t - 2) / 2.2), z = t < 8 ? 0 : t < 14 ? ease((t - 8) / 2.5) : 1;
        const dist = d0 + (wide - d0) * k + (close - wide) * z, a = 0.55 * k + 0.18 * Math.sin((t - 2) / T * Math.PI * 2) * k;
        const dir = C.clone().sub(q).normalize().applyAxisAngle(UPV, a).add(tmp.copy(UPV).multiplyScalar(0.35 * k)).normalize();
        camera.position.copy(q).addScaledVector(dir, dist);
        controls.target.copy(C).addScaledVector(FWD, d0).lerp(q, k);
        camera.up.set(cam.up[0], cam.up[1], cam.up[2]).lerp(UPV, k).normalize();
        const fov = cam.fov + (40 - cam.fov) * k; if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); }
      }
      const stage = $("mr-stage");
      function layout() {
        const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
        renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); uScale.value = h * 0.0026;
      }
      new ResizeObserver(layout).observe(stage);
      if ("IntersectionObserver" in window) new IntersectionObserver(es => es.forEach(e => { onScreen = e.isIntersecting; }), { threshold: 0.15 }).observe(stage);
      else onScreen = true;
      layout(); $("mr-status").hidden = true;
      window.__mrSeek = s => { tNow = s; userCam = false; };            // used by the headless render check
      let last = performance.now();
      (function loop(now) {
        requestAnimationFrame(loop);
        const dt = Math.min(0.1, ((now || performance.now()) - last) / 1000); last = now || performance.now();
        if (mr.hidden || !onScreen) return;                             // nothing runs while the view is hidden or off screen
        if (playing) tNow = (tNow + dt) % T;
        const dragOK = tNow >= 14;                                      // rotating by hand only in steps 3 and 4 (3D patch extent, Output)
        if (dragOK !== controls.enabled) {
          controls.enabled = dragOK; cv.style.cursor = dragOK ? "grab" : "default"; cv.style.touchAction = dragOK ? "none" : "pan-y";
          if (!dragOK) userCam = false;                                 // back in steps 1 and 2 the camera follows the animation again
        }
        if (!userCam) placeCamera(tNow);
        controls.update(); frame(tNow); renderer.render(scene, camera);
      })();
    }
  })();

  /* ---------------- explorer: split comparison ---------------- */
  const UP = [
    { id: "mx_room_s004_v4", t: "Scene 1", ds: "Mip-NeRF 360", m: "manyup" },
    { id: "mg_aloe_s077_v1", t: "Scene 2", ds: "Nerfbusters", m: "manyup" },
    { id: "mg_plant_s007_v3", t: "Scene 3", ds: "Nerfbusters", m: "manyup" },
    { id: "hs_ai_015_010_s061_v4", t: "Scene 4", ds: "Hypersim", m: "manyup_gt" },
    { id: "hs_ai_005_010_s082_v3", t: "Scene 5", ds: "Hypersim", m: "manyup_gt" },
    { id: "mx_room_s058_v4", t: "Scene 6", ds: "Mip-NeRF 360", m: "manyup" }
  ];
  const BASES = [["bilinear", "Bilinear"], ["naf", "NAF"], ["anyup", "AnyUp"]];
  let upCur = UP[0], base = "anyup";
  const cmp = $("cmp");
  function upShow() {
    const b = "viewer/up2d/" + upCur.id + "_";
    $("up-rgb").src = b + "rgb.jpg"; $("up-lr").src = b + "lr.png";
    $("up-base-img").src = b + base + ".jpg"; $("up-ours-img").src = b + upCur.m + ".jpg";
    $("up-base-tag").textContent = BASES.find(x => x[0] === base)[1];
    document.querySelectorAll("#up-scenes .scene").forEach(s => s.setAttribute("aria-pressed", String(s.dataset.id === upCur.id)));
    document.querySelectorAll("#up-base button").forEach(s => s.setAttribute("aria-pressed", String(s.dataset.k === base)));
  }
  UP.forEach(it => {
    const b = mk("button", "scene"); b.type = "button"; b.dataset.id = it.id; b.setAttribute("aria-label", it.t + ", " + it.ds);
    b.append(document.createTextNode(it.t)); b.onclick = () => { upCur = it; upShow(); };
    $("up-scenes").appendChild(b);
  });
  BASES.forEach(([k, n]) => { const b = mk("button", null, n); b.type = "button"; b.dataset.k = k; b.onclick = () => { base = k; upShow(); }; $("up-base").appendChild(b); });
  let pos = 50, shown = 50, raf = 0, dragging = false;              // pos: where the split is going, shown: where it is drawn
  const snap = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function drawPos() {
    shown += (pos - shown) * 0.26; if (snap || Math.abs(pos - shown) < 0.05) shown = pos;
    cmp.style.setProperty("--p", shown + "%"); raf = shown !== pos ? requestAnimationFrame(drawPos) : 0;
  }
  function setPos(p) { pos = Math.max(0, Math.min(100, p)); cmp.setAttribute("aria-valuenow", String(Math.round(pos))); if (!raf) raf = requestAnimationFrame(drawPos); }
  const fromEvent = (e) => { const r = cmp.getBoundingClientRect(); setPos(100 * (e.clientX - r.left) / r.width); };
  cmp.addEventListener("pointerdown", (e) => { dragging = true; try { cmp.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } fromEvent(e); });
  cmp.addEventListener("pointermove", (e) => { if (dragging || e.pointerType === "mouse") fromEvent(e); });
  cmp.addEventListener("pointerup", () => { dragging = false; });
  cmp.addEventListener("pointercancel", () => { dragging = false; });
  cmp.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") { setPos(pos - 5); e.preventDefault(); } if (e.key === "ArrowRight") { setPos(pos + 5); e.preventDefault(); } });
  setPos(50); upShow();
  (function () {                     // a one-time hint: 50 -> 30 -> 70 -> 50 through the eased follow, unless touched first
    if (snap || !("IntersectionObserver" in window)) return;
    let touched = false; const timers = [];
    cmp.addEventListener("pointerdown", () => { touched = true; timers.forEach(clearTimeout); }, { once: true });
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      [[350, 30], [1050, 70], [1750, 50]].forEach(([ms, v]) => timers.push(setTimeout(() => { if (!touched) setPos(v); }, ms)));
    }, { threshold: 0.6 });
    io.observe(cmp);
  })();

  /* ---------------- explorer: multi-view grid ---------------- */
  const MV = [
    { id: "hs_ai_008_005_s039", t: "Scene 1", v: [1, 2, 3, 4], m: "manyup_gt" },
    { id: "mg_aloe_s060", t: "Scene 2", v: [1, 2, 3, 4], m: "manyup" },
    { id: "sn_5f99900f09_s001", t: "Scene 3", v: [1, 2, 3, 4], m: "manyup" },
    { id: "hs_ai_015_010_s036", t: "Scene 4", v: [1, 2, 3, 4], m: "manyup_gt" },
    { id: "hs_ai_035_001_s001", t: "Scene 5", v: [2, 3, 4], m: "manyup_gt" },
    { id: "mg_plant_s025", t: "Scene 6", v: [1, 3, 4], m: "manyup" }
  ];
  const MV_ROWS = [["Image", "rgb.jpg", ""], ["Low-res", "lr.png", "px"], ["Bilinear", "bilinear.jpg", ""], ["NAF", "naf.jpg", ""], ["AnyUp", "anyup.jpg", ""], ["ManyUp", "{m}_qknn.jpg", "ours"]];
  // one matched point per scene (from the supplementary viewer): pixel coords in the 256 px tiles, null = not visible
  const CORR = {"sn_5f99900f09_s001":{"points":[{"xy":{"1":[32,164],"2":null,"3":null,"4":[157,121]}}]},"hs_ai_008_005_s039":{"points":[{"xy":{"1":[171,91],"2":[84,108],"3":[57,54],"4":[206,93]}}]},"hs_ai_015_010_s036":{"points":[{"xy":{"1":[112,157],"2":[101,166],"3":[44,151],"4":[118,135]}}]},"mg_aloe_s060":{"points":[{"xy":{"1":[231,142],"2":[226,116],"3":[43,125],"4":[67,117]}}]},"hs_ai_035_001_s001":{"points":[{"xy":{"2":[230,186],"3":[60,167],"4":[85,212]}}]},"mg_plant_s025":{"points":[{"xy":{"1":[78,105],"3":[179,191],"4":[150,102]}}]}};
  const WIN = 36;                                    // crop window in tile px (background-size 256 / 36 = 711.11 %)
  function mvShow(it) {
    const g = $("mvgrid"); g.replaceChildren();
    const n = it.v.length, rec = CORR[it.id], pt = rec && rec.points[0];
    g.style.gridTemplateColumns = "78px repeat(" + (n + 1) + ", minmax(0, 1fr))";
    g.style.maxWidth = (78 + (n + 1) * 160) + "px";
    g.appendChild(mk("div"));
    it.v.forEach(k => g.appendChild(mk("div", "ch", "View " + k)));
    g.appendChild(mk("div", "ch ours", "Around the point"));
    MV_ROWS.forEach(([lab, f, cls], ri) => {
      const file = f.replace("{m}", it.m);
      g.appendChild(mk("div", "rl" + (cls === "ours" ? " ours" : ""), lab));
      it.v.forEach(k => {
        const t = mk("div", "tile" + (cls === "ours" ? " ours" : "")), im = mk("img", cls === "px" ? "px" : "");
        im.src = "viewer/upmv/" + it.id + "_v" + k + "_" + file; im.alt = lab + ", view " + k; im.loading = "lazy";
        t.appendChild(im);
        const xy = pt && pt.xy[String(k)];
        if (xy) { const m = mk("span", "mk" + (ri ? " small" : "")); m.style.left = ((xy[0] + 0.5) / 2.56) + "%"; m.style.top = ((xy[1] + 0.5) / 2.56) + "%"; t.appendChild(m); }
        g.appendChild(t);
      });
      const cr = mk("div", "crops");
      for (let q = 0; q < 4; q++) {
        const k = it.v[q], xy = k != null && pt && pt.xy[String(k)], c = mk("div", "crop" + (cls === "px" ? " px" : "") + (ri === 0 ? " ring" : ""));
        if (xy) {
          c.style.backgroundImage = 'url("viewer/upmv/' + it.id + "_v" + k + "_" + file + '")';
          c.style.backgroundPosition = ((xy[0] + 0.5 - WIN / 2) / (256 - WIN) * 100) + "% " + ((xy[1] + 0.5 - WIN / 2) / (256 - WIN) * 100) + "%";
          c.title = lab + ", view " + k;
        } else c.classList.add("none");
        cr.appendChild(c);
      }
      g.appendChild(cr);
    });
    document.querySelectorAll("#mv-scenes .scene").forEach(s => s.setAttribute("aria-pressed", String(s.dataset.id === it.id)));
  }
  MV.forEach(it => {
    const b = mk("button", "scene"); b.type = "button"; b.dataset.id = it.id;
    b.append(document.createTextNode(it.t)); b.onclick = () => mvShow(it);
    $("mv-scenes").appendChild(b);
  });
  mvShow(MV[0]);

  /* ---------------- tables ---------------- */
  // rows: [label, values[], kind]; kind "" ranked, "ours", "ref" grey and unranked, "sep" a group label, "gap" a ranked row that starts a new block
  function table(cols, rows, groups, opt) {
    opt = opt || {};
    const t = mk("table"), th = mk("thead");
    if (groups) { const tr = mk("tr", "grp"); groups.forEach(([n, span]) => { const c = mk("th", null, n); if (span > 1) c.colSpan = span; tr.appendChild(c); }); th.appendChild(tr); }
    const tr = mk("tr"); cols.forEach(c => tr.appendChild(mk("th", null, c))); th.appendChild(tr); t.appendChild(th);
    const tb = mk("tbody"), nv = cols.length - 1;
    const blocks = []; let cur = [];
    rows.forEach(r => { if (r[2] === "sep") { if (opt.perBlock && cur.length) { blocks.push(cur); cur = []; } } else cur.push(r); });
    if (cur.length) blocks.push(cur);
    const best = new Map();
    blocks.forEach(bl => { for (let j = 0; j < nv; j++) { let m = -Infinity; bl.forEach(r => { const v = r[1][j]; if (r[2] !== "ref" && typeof v === "number" && v > m) m = v; }); bl.forEach(r => { if (r[2] !== "ref" && r[1][j] === m) { if (!best.has(r)) best.set(r, new Set()); best.get(r).add(j); } }); } });
    rows.forEach(r => {
      const row = mk("tr", r[2] || "");
      if (r[2] === "sep") { const c = mk("td", null, r[0]); c.colSpan = cols.length; row.appendChild(c); tb.appendChild(row); return; }
      row.appendChild(mk("td", null, r[0]));
      r[1].forEach((v, j) => {
        const c = mk("td", null, v == null ? "–" : (typeof v === "number" ? v.toFixed(opt.dp == null ? 2 : opt.dp) : v));
        if (v == null) c.classList.add("na");
        if (best.has(r) && best.get(r).has(j)) c.classList.add("best");
        row.appendChild(c);
      });
      tb.appendChild(row);
    });
    t.appendChild(tb);
    const w = mk("div", "tbl-wrap"); w.appendChild(t); return w;
  }

  /* ---------------- charts (inline SVG drawn at the container's width) ---------------- */
  /* a line chart whose lines rise from the bottom of the plot to their values the first time it is on screen */
  const calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function riseChart(box, o) {
    const all = o.series.flatMap(s => s.values.filter(v => v != null));
    const fixed = Object.assign({}, o, { yMin: Math.min(...all), yMax: Math.max(...all) });       // axes stay put while the lines move
    const base = niceTicks(fixed.yMin, fixed.yMax, 5)[0];
    let k = calm || !("IntersectionObserver" in window) ? 1 : 0;
    const at = f => Object.assign({}, fixed, { series: fixed.series.map(s => Object.assign({}, s, { values: s.values.map(v => v == null ? v : base + (v - base) * f) })) });
    track(box, () => lineChart(box, at(k)));
    if (k === 1) return;
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now(), D = 900;
      (function step(now) {
        const x = Math.min(1, Math.max(0, (now - t0) / D)); k = 1 - Math.pow(1 - x, 3);
        lineChart(box, at(k)); if (x < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: 0.5 });
    io.observe(box);
  }
  function niceTicks(lo, hi, n) {
    const span = hi - lo, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => span / s <= n) || 10 * mag;
    const a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, out = [];
    for (let v = a; v <= b + 1e-9; v += step) out.push(+v.toFixed(6));
    return out;
  }
  function tipShow(box, tip, html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    const bw = box.clientWidth, tw = tip.offsetWidth;
    tip.style.left = Math.min(Math.max(0, x + 14), Math.max(0, bw - tw)) + "px"; tip.style.top = Math.max(0, y - 10) + "px";
  }
  function axisTitles(svg, W, H, m, xt, yt) {
    if (xt) svg.appendChild(sv("text", { x: (m.l + W - m.r) / 2, y: H - 4, "text-anchor": "middle", "font-size": 11, fill: C.muted }, xt));
    if (yt) { const cy = m.t + (H - m.t - m.b) / 2; svg.appendChild(sv("text", { x: 12, y: cy, transform: "rotate(-90 12 " + cy + ")", "text-anchor": "middle", "font-size": 11, fill: C.muted }, yt)); }
  }
  // o = { xs, series: [{name, short, color, dash, values, ours}], yMin, yMax, xTitle, yTitle, xLabel, vFmt, height, labelW, aria }
  function lineChart(box, o) {
    const tip = box.querySelector(".tip") || Object.assign(mk("div", "tip"), { hidden: true });
    const W = Math.max(280, box.clientWidth), H = o.height || 290, narrow = W < 480;
    const m = { l: 50, r: narrow ? 14 : (o.labelW || 100), t: 12, b: 42 };
    const all = o.series.flatMap(s => s.values.filter(v => v != null));
    const yt = niceTicks(o.yMin != null ? o.yMin : Math.min(...all), o.yMax != null ? o.yMax : Math.max(...all), 5);
    const y0 = yt[0], y1 = yt[yt.length - 1], n = o.xs.length;
    const X = i => m.l + (W - m.l - m.r) * (n === 1 ? 0.5 : i / (n - 1)), Y = v => m.t + (H - m.t - m.b) * (1 - (v - y0) / (y1 - y0));
    const svg = sv("svg", { viewBox: "0 0 " + W + " " + H, height: H, role: "img", "aria-label": o.aria || "" });
    yt.forEach(v => { svg.appendChild(sv("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: C.grid, "stroke-width": 1 })); svg.appendChild(sv("text", { x: m.l - 8, y: Y(v) + 4, "text-anchor": "end", "font-size": 11, fill: C.axis }, v)); });
    o.xs.forEach((x, i) => svg.appendChild(sv("text", { x: X(i), y: H - m.b + 18, "text-anchor": "middle", "font-size": 11, fill: C.axis }, x)));
    axisTitles(svg, W, H, m, o.xTitle, o.yTitle);
    const cross = sv("line", { y1: m.t, y2: H - m.b, stroke: C.axis, "stroke-width": 1, "stroke-dasharray": "3 3", opacity: 0 });
    svg.appendChild(cross);
    const ends = [];
    o.series.slice().reverse().forEach(s => {
      const pts = s.values.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
      if (pts.length > 1) svg.appendChild(sv("path", { d: "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L"), fill: "none", stroke: s.color, "stroke-width": s.ours ? 2.6 : 2, "stroke-dasharray": s.dash || "none", "stroke-linejoin": "round", "stroke-linecap": "round" }));
      pts.forEach(p => svg.appendChild(sv("circle", { cx: p[0], cy: p[1], r: s.ours ? 4.6 : 3.8, fill: s.color, stroke: "#FFFFFF", "stroke-width": 2 })));
      const lv = s.values[s.values.length - 1]; if (lv != null) ends.push({ y: Y(lv), s });
    });
    if (!narrow) { // direct labels at the right end, pushed apart so they never overlap
      ends.sort((a, b) => a.y - b.y); for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 15) ends[i].y = ends[i - 1].y + 15;
      const over = ends.length ? ends[ends.length - 1].y - (H - m.b) : 0; if (over > 0) ends.forEach(e => { e.y -= over; });
      ends.forEach(e => svg.appendChild(sv("text", { x: W - m.r + 10, y: e.y + 4, "font-size": 11.5, "font-weight": e.s.ours ? 700 : 500, fill: e.s.ours ? C.ours : C.muted }, e.s.short || e.s.name)));
    }
    const hit = sv("rect", { x: m.l - 12, y: m.t, width: W - m.l - m.r + 24, height: H - m.t - m.b, fill: "transparent" });
    svg.appendChild(hit);
    hit.addEventListener("pointermove", e => {
      const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * (W / r.width);
      let i = 0, d = Infinity; for (let k = 0; k < n; k++) { const dd = Math.abs(X(k) - px); if (dd < d) { d = dd; i = k; } }
      cross.setAttribute("x1", X(i)); cross.setAttribute("x2", X(i)); cross.setAttribute("opacity", 1);
      const rows = o.series.filter(s => s.values[i] != null).sort((a, b) => b.values[i] - a.values[i])
        .map(s => '<div class="r"><span><i style="background:' + s.color + '"></i>' + esc(s.name) + '</span><b>' + (o.vFmt ? o.vFmt(s.values[i]) : s.values[i]) + '</b></div>').join("");
      tipShow(box, tip, '<div class="h">' + esc(o.xLabel ? o.xLabel(o.xs[i]) : o.xs[i]) + '</div>' + rows, X(i) * (r.width / W), e.clientY - r.top);
    });
    hit.addEventListener("pointerleave", () => { cross.setAttribute("opacity", 0); tip.hidden = true; });
    box.replaceChildren(svg, tip);
  }
  function legend(series) {
    const l = mk("div", "legend");
    series.forEach(s => { const sp = mk("span"), g = sv("svg", { viewBox: "0 0 22 8", "aria-hidden": "true" }); g.appendChild(sv("line", { x1: 2, x2: 20, y1: 4, y2: 4, stroke: s.color, "stroke-width": s.ours ? 2.6 : 2, "stroke-dasharray": s.dash || "none", "stroke-linecap": "round" })); sp.append(g, document.createTextNode(s.name)); l.appendChild(sp); });
    return l;
  }
  let charts = [];
  const lastW = new WeakMap();
  const ro = "ResizeObserver" in window ? new ResizeObserver(es => es.forEach(e => {
    const w = Math.round(e.contentRect.width); if (lastW.get(e.target) === w) return; lastW.set(e.target, w);
    const c = charts.find(c => c[0] === e.target); if (c && e.target.isConnected) c[1]();
  })) : null;
  function track(box, draw) { charts.push([box, draw]); draw(); if (ro) ro.observe(box); }

  /* ---------------- results data (paper + supplement) ---------------- */
  const VIEWS = ["2", "4", "8", "12", "16"];
  const OVF = {
    scannet: {
      lseg: [["IGGT", [54.64, 51.65, 46.53, 39.14, 42.31], "ref"], ["LSeg (base encoder)", [53.27, 53.88, 53.88, 53.88, 53.88], ""], ["NeRF-DFF", [53.86, 53.95, 52.40, 52.78, 52.59], ""], ["Feature-3DGS", [40.84, 40.41, 43.77, 46.03, 42.19], ""], ["LSM", [52.13, null, null, null, null], ""], ["C3G", [51.65, 52.10, 52.13, 47.53, 46.14], ""], ["ManyUp (ours)", [54.23, 55.30, 55.51, 55.60, 56.07], "ours"]],
      pclip: [["IGGT", [49.27, 46.98, 42.53, 38.93, 41.47], "ref"], ["PixelCLIP (base encoder)", [39.47, 39.62, 39.62, 39.62, 39.62], ""], ["NeRF-DFF", [41.83, 42.94, 43.19, 43.83, 44.05], ""], ["Feature-3DGS", [25.57, 25.76, 26.06, 26.58, 25.75], ""], ["LSM", [36.92, null, null, null, null], ""], ["C3G", [48.86, 50.60, 50.64, 47.43, 46.73], ""], ["ManyUp (ours)", [48.15, 50.31, 51.21, 51.34, 51.75], "ours"]]
    },
    replica: {
      lseg: [["IGGT", [66.86, 60.42, 48.59, 51.67, 58.49], "ref"], ["LSeg (base encoder)", [62.81, 62.81, 62.81, 62.81, 62.81], ""], ["NeRF-DFF", [59.70, 59.97, 63.17, 60.50, 58.71], ""], ["Feature-3DGS", [59.88, 60.49, 62.16, 62.23, 62.55], ""], ["LSM", [59.31, null, null, null, null], ""], ["C3G", [60.14, 61.38, 60.77, 57.38, 58.19], ""], ["ManyUp (ours)", [65.08, 67.25, 68.22, 67.81, 68.48], "ours"]],
      pclip: [["IGGT", [70.96, 62.21, 50.41, 52.45, 59.80], "ref"], ["PixelCLIP (base encoder)", [59.53, 59.53, 59.53, 59.53, 59.53], ""], ["NeRF-DFF", [62.48, 62.56, 64.50, 61.81, 62.93], ""], ["Feature-3DGS", [53.85, 54.01, 54.40, 54.68, 54.51], ""], ["LSM", [29.36, null, null, null, null], ""], ["C3G", [62.42, 62.67, 61.41, 60.51, 60.40], ""], ["ManyUp (ours)", [67.24, 67.93, 68.47, 69.57, 70.92], "ours"]]
    }
  };
  const LP = [
    ["Sonata", ["–", 27.12, 37.16, 80.28, 33.76, 44.97, 82.22, 78.95, 71.81, 41.32], ""], ["Concerto", ["–", 37.25, 50.75, 82.41, 41.89, 52.89, 85.04, 78.21, 71.12, 39.80], ""], ["Utonia", ["–", 34.10, 45.80, 82.17, 40.03, 50.29, 84.10, 77.95, 73.68, 46.15], ""],
    ["Sonata", ["✓", 28.64, 38.16, 81.60, 35.72, 45.85, 83.37, 81.42, 74.16, 44.17], "gap"], ["Concerto", ["✓", 39.52, 52.33, 83.43, 44.01, 54.21, 86.07, 80.64, 74.20, 42.62], ""], ["Utonia", ["✓", 36.02, 47.37, 83.35, 42.37, 51.92, 85.57, 80.48, 76.27, 49.56], ""],
    ["DINOv3 + Bilinear", ["–", 36.46, 51.35, 79.05, 39.52, 53.10, 78.94, 81.79, 80.16, 55.28], "gap"], ["ManyUp (ours, DINOv3)", ["–", 38.66, 52.25, 80.56, 44.25, 57.10, 81.28, 82.99, 80.69, 56.23], "ours"]
  ];
  const PS = [
    ["DINOv3 ViT-H+/16", [], "sep"],
    ["Bilinear", [65.8, 71.1, 50.0, 52.8, 72.3, 80.2, 52.1], ""], ["Bicubic", [66.2, 71.5, 50.3, 53.0, 73.6, 81.7, 50.4], ""], ["AnyUp", [63.9, 68.8, 50.6, 52.5, 61.7, 66.6, 48.7], ""], ["NAF", [66.3, 70.9, 50.5, 52.9, 73.1, 81.5, 47.9], ""], ["ManyUp (ours)", [71.2, 73.1, 51.9, 53.9, 78.8, 86.1, 53.8], "ours"],
    ["DINOv2 ViT-S/14 (reg)", [], "sep"],
    ["Bilinear", [62.0, 69.6, 51.5, 54.1, 69.9, 74.9, 48.7], ""], ["Bicubic", [60.9, 69.7, 51.3, 54.2, 70.9, 75.4, 47.0], ""], ["AnyUp", [62.3, 68.8, 52.6, 54.0, 62.7, 67.2, 47.9], ""], ["FiT3D + Bilinear", [57.5, 64.5, 48.8, 51.2, 64.0, 70.3, 47.9], ""], ["MVFM + Bilinear", [58.1, 65.2, 46.1, 49.2, 66.2, 71.4, 42.7], ""], ["FiT3D + AnyUp", [58.5, 65.3, 50.6, 51.9, 57.4, 60.6, 48.7], ""], ["MVFM + AnyUp", [59.2, 65.4, 47.6, 49.9, 58.6, 61.8, 47.9], ""], ["ManyUp (ours)", [71.1, 73.4, 53.2, 55.3, 78.2, 84.7, 53.0], "ours"]
  ];
  const PO = [["Adapt3R (CLIP RN50)", ["32×32", 78.0], ""], ["+ Bilinear", ["128×128", 73.0], ""], ["+ AnyUp", ["128×128", 65.0], ""], ["+ ManyUp (ours)", ["128×128", 80.0], "ours"]];

  const R = { tab: "ov", ds: "replica", feat: "pclip", page: 0 };
  const TABS = [["ov", "Open-vocabulary segmentation"], ["lp", "3D semantic segmentation"], ["ps", "Part segmentation"], ["gr", "Part-aware grasping"], ["po", "Policy learning"]];
  const TAB_ICON = {
    ov: '<path d="M4 5h16v11H9l-5 4z"/><path class="fx-t1" d="M8 9.5h8"/><path class="fx-t2" d="M8 12.5h5"/>',
    lp: '<path class="fx-f fx-f1" d="M12 3l8 4.5-8 4.5-8-4.5z"/><path class="fx-f fx-f2" d="M4 7.5l8 4.5v9l-8-4.5z"/><path class="fx-f fx-f3" d="M20 7.5v9L12 21v-9z"/><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
    ps: '<path class="fx-f fx-f1" d="M12 12V3.5A8.5 8.5 0 0 1 18 18z"/><path class="fx-f fx-f2" d="M12 12L18 18A8.5 8.5 0 0 1 3.5 12z"/><path class="fx-f fx-f3" d="M12 12H3.5A8.5 8.5 0 0 1 12 3.5z"/><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5V12l6 6M12 12H3.5"/>',
    gr: '<path class="fx-gl" d="M7 3v5l3 4v3"/><path class="fx-gr" d="M17 3v5l-3 4v3"/><path d="M9 15h6M12 15v6"/>',
    po: '<rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 4.5V8"/><circle class="fx-an" cx="12" cy="4" r="1"/><path d="M9.5 15.5h5"/><g class="fx-eyes"><circle cx="9.5" cy="12.3" r=".6" fill="currentColor"/><circle cx="14.5" cy="12.3" r=".6" fill="currentColor"/></g>'
  };
  TABS.forEach(([k, n]) => {
    const b = mk("button"); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.k = k;
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TAB_ICON[k] + "</svg>";
    const t = mk("span", "mt-txt"); t.append(mk("b", null, n)); b.appendChild(t);
    b.onclick = () => {                                     // a new task starts on its numbers and eases in
      if (R.tab === k) return;
      R.page = 0; R.tab = k; rRender();
      const P = $("rpane");
      if (P.animate && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches))
        P.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2, .7, .3, 1)" });
    };
    $("rtabs").appendChild(b);
  });
  function segCtl(label, key, opts) {
    const w = mk("div", "ctl"); w.appendChild(mk("span", "lbl", label));
    const g = mk("span", "seg"); g.setAttribute("role", "group"); g.setAttribute("aria-label", label);
    opts.forEach(([v, t]) => { const b = mk("button", null, t); b.type = "button"; b.setAttribute("aria-pressed", String(R[key] === v)); b.onclick = () => { R[key] = v; rRender(); }; g.appendChild(b); });
    w.appendChild(g); return w;
  }
  /* ---------------- downstream qualitative viewers (tiles cut from the paper figures, one strip image per example) ---------------- */
  const QD = {"ov":[{"ds":"ScanNet","feat":"PixelCLIP"},{"ds":"ScanNet","feat":"LSeg"},{"ds":"Replica","feat":"PixelCLIP"},{"ds":"Replica","feat":"LSeg"}],"ps":["Globe","Knife","Dispenser","Faucet","Lamp","Scissors"],"lay":{"ov":{"img":[0,0,512,512],"gt":[512,0,512,512],"pclip":[1024,0,512,512],"f3dgs":[1536,0,512,512],"nerfdff":[2048,0,512,512],"c3g":[2560,0,512,512],"lsm":[3072,0,512,512],"ours":[3584,0,512,512],"W":4096,"H":512,"n":4,"pre":"ovh","ext":"png"},"ps":{"anyup":[0,0,360,360],"bicubic":[360,0,360,360],"gt":[720,0,360,360],"naf":[1080,0,360,360],"ours":[1440,0,360,360],"W":1800,"H":360,"n":8,"idx":[1,2,3,4,6,7]}}};
  // a tile from an example's strip img/q/<task><i>.jpg: the element shows exactly that tile's rectangle
  function qsp(task, i, key, cls) { const e = mk("i", "sp" + (cls ? " " + cls : "")); qset(e, task, i, key); return e; }
  function qset(e, task, i, key) {
    const L = QD.lay[task], r = L[key], W = L.W, H = L.H;
    e.style.backgroundImage = "url(img/q/" + (L.pre || task) + (L.idx ? L.idx[i] : i) + "." + (L.ext || "jpg") + ")";
    e.style.backgroundSize = (W / r[2] * 100) + "% " + (H / r[3] * 100) + "%";
    e.style.backgroundPosition = (W === r[2] ? 0 : r[0] / (W - r[2]) * 100) + "% " + (H === r[3] ? 0 : r[1] / (H - r[3]) * 100) + "%";
    e.style.setProperty("--ar", r[2] + " / " + r[3]);
  }
  function qthumb(task, i) {
    const n = QD.lay[task].n, e = mk("i", "sp");
    e.style.backgroundImage = "url(img/q/" + (QD.lay[task].pre || task) + "_thumbs.jpg)"; e.style.backgroundSize = (n * 100) + "% 100%"; e.style.backgroundPosition = ((QD.lay[task].idx ? QD.lay[task].idx[i] : i) / (n - 1) * 100) + "% 0";
    return e;
  }
  const qtile = (task, i, key, tag, white) => { const t = mk("div", "tile" + (white ? " white" : "")); t.appendChild(qsp(task, i, key)); if (tag) t.appendChild(mk("span", "tag l", tag)); return t; };
  function qchips(task, n, label, pick) {
    const g = mk("div", "scenes"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Example");
    const bs = Array.from({ length: n }, (_, i) => { const b = mk("button", "scene"); b.type = "button"; b.append(qthumb(task, i), document.createTextNode(label(i))); b.onclick = () => pick(i); g.appendChild(b); return b; });
    return [g, i => bs.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)))];
  }
  function qseg(opts, pick) {
    const g = mk("span", "seg"); g.setAttribute("role", "group"); g.setAttribute("aria-label", "Baseline");
    const bs = opts.map(([k, n]) => { const b = mk("button", null, n); b.type = "button"; b.dataset.k = k; b.onclick = () => pick(k); g.appendChild(b); return b; });
    return [g, k => bs.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === k)))];
  }
  // every method of the chosen example side by side (references first, ManyUp last and outlined)
  function qgrid(o) {
    const card = mk("div", "card ex-card qview"), top = mk("div", "ex-top"), grid = mk("div", "qgrid" + (o.cls ? " " + o.cls : ""));
    let cur = 0;
    const [chipG, chipSet] = qchips(o.task, o.n, o.label, i => { cur = i; show(); });
    top.appendChild(chipG); card.append(top, grid);
    function show() {
      grid.replaceChildren(...o.cols(cur).map(([key, name, kind]) => {
        const f = mk("figure", "qg" + (kind ? " " + kind : "")), t = mk("div", "tile" + (o.white ? " white" : ""));
        t.appendChild(qsp(o.task, cur, key)); f.append(t, mk("figcaption", null, name)); return f;
      }));
      chipSet(cur);
    }
    show(); return card;
  }
  const QV = {
    ov: () => qgrid({ task: "ov", n: 4, label: i => "Scene " + (i + 1),
      cols: i => [["img", "Image (" + QD.ov[i].ds + ")", "ref"], ["gt", "Ground truth", "ref"], ["pclip", QD.ov[i].feat + " (base encoder)"], ["f3dgs", "Feature-3DGS"],
        ["nerfdff", "NeRF-DFF"], ["c3g", "C3G"], ["lsm", "LSM"], ["ours", "ManyUp (ours)", "ours"]], }),
    ps: () => qgrid({ task: "ps", n: 6, white: true, cls: "c5", label: i => QD.ps[i],
      cols: () => [["gt", "Ground truth", "ref"], ["bicubic", "Bicubic"], ["anyup", "AnyUp"], ["naf", "NAF"], ["ours", "ManyUp (ours)", "ours"]], }),
    gr: () => {
      // three examples, one per object: what each method predicts as the target part, and under it the clip of the first grasp that follows
      const EX = [
        { id: "kettle", obj: "Kettle", part: "handle", m: [["Bilinear", 63.2, "slipped off the handle"], ["AnyUp", 52.8, "slipped off the handle"], ["ManyUp (ours)", 80.5, "lifted by the handle"]] },
        { id: "bucket", obj: "Bucket", part: "handle", m: [["FiT3D + AnyUp", 12.1, "lifted by the body"], ["MVFM + AnyUp", 18.3, "lifted by the body"], ["ManyUp (ours)", 81.7, "lifted by the handle"]] },
        { id: "dispenser", obj: "Dispenser", part: "head", m: [["AnyUp", 72.7, "slipped off the head"], ["FiT3D + Bilinear", 73.6, "slipped off the body"], ["ManyUp (ours)", 80.3, "lifted by the head"]] }
      ];
      const card = mk("div", "card ex-card qview fx-gv"), top = mk("div", "ex-top"), chips = mk("div", "scenes");
      const side = mk("div", "gv-gt"), gtt = mk("div", "gv-gtt"), gtImg = mk("img"), gtNote = mk("span"), legend = mk("div", "gr-legend"), main = mk("div", "gv-main"), heads = mk("div", "gv-heads"), clip = mk("div", "gv-clip"), res = mk("div", "gv-res"), vid = mk("video", "gv-vid");
      chips.setAttribute("role", "group"); chips.setAttribute("aria-label", "Example");
      legend.innerHTML = '<span><i style="background:#D7322B"></i>target</span><span><i style="background:#F2B33D"></i>wrongly labeled as target</span><span><i style="background:#3F72D8"></i>missed target</span><span><i style="background:#C7C7CC"></i>non-target</span>';
      // per method: its name, the part it predicts with the IoU, and (under its panel of the clip) how the grasp ended. The third method is ManyUp, the only one that succeeds
      const hs = [0, 1, 2].map(j => {
        const h = mk("div", "gv-h" + (j === 2 ? " ours ok" : "")), im = mk("img"), t = mk("div"), nm = mk("b", "nm"), l2 = mk("span"), v = mk("b", "iou"), r = mk("span", j === 2 ? "ok" : null);
        l2.append(mk("small", null, "Predicted part"), v); t.append(nm, l2); h.append(im, t); heads.appendChild(h); res.appendChild(r); return [im, v, nm, r];
      });
      vid.muted = true; vid.playsInline = true; vid.setAttribute("muted", ""); vid.setAttribute("playsinline", ""); vid.preload = "metadata"; vid.controls = calm;
      let cur = 0, auto = !calm, seen = false, hold = 0;
      const bar = (p, a) => { chips.style.setProperty("--fxp", p); chips.style.setProperty("--fxa", a); };
      const play = () => { const p = vid.play(); if (p && p.catch) p.catch(() => {}); };
      const bs = EX.map((e, i) => {
        const b = mk("button", "scene"), t = mk("i", "sp"); b.type = "button";
        t.style.backgroundImage = "url(img/q/gv/" + e.id + "_gt.jpg)"; t.style.backgroundSize = "cover";
        b.append(t, document.createTextNode(e.obj)); b.onclick = ev => { if (ev.isTrusted) card._fxTook(); cur = i; show(); }; chips.appendChild(b); return b;
      });
      card._fxOwn = true;                                   // this viewer is paced by its clip; the layer's example timer leaves it alone
      card._fxTook = () => { auto = false; bar(0, 0); };    // the reader chose an example by its chip: stay on it, the clip repeats
      card._fxGo = () => { auto = !calm; };                 // a side arrow: after this clip the examples move on again
      function show() {
        const e = EX[cur]; clearTimeout(hold);
        bs.forEach((b, k) => b.setAttribute("aria-pressed", String(k === cur)));
        gtImg.src = "img/q/gv/" + e.id + "_gt.jpg"; gtImg.alt = e.obj + ": ground-truth target part (" + e.part + ")"; gtNote.textContent = "Target part: " + e.part;
        e.m.forEach(([name, iou, out], j) => { hs[j][0].src = "img/q/gv/" + e.id + "_m" + j + ".jpg"; hs[j][0].alt = name + ": predicted target part"; hs[j][1].textContent = "IoU " + iou.toFixed(1); hs[j][2].textContent = name; hs[j][3].textContent = (j === 2 ? "\u2713 " : "\u2715 ") + out; });
        vid.poster = "video/grasp/" + e.id + ".jpg"; vid.src = "video/grasp/" + e.id + ".mp4";
        vid.setAttribute("aria-label", e.obj + ", first grasp attempt of " + e.m.map(x => x[0]).join(", ") + ", side by side");
        bar(0, auto ? 1 : 0); if (seen && !calm) play();
      }
      vid.addEventListener("ended", () => {                 // the outcome under each panel appears at the end of the clip: the last frame stays a moment before anything moves on
        clearTimeout(hold);
        hold = setTimeout(() => { if (!card.isConnected) return; if (auto) { cur = (cur + 1) % EX.length; show(); } else { vid.currentTime = 0; play(); } }, 1800);
      });
      vid.addEventListener("click", () => { if (!calm) { if (vid.paused) play(); else vid.pause(); } });
      if (!calm) {
        if ("IntersectionObserver" in window) { const io = new IntersectionObserver(es => { if (!card.isConnected) { io.disconnect(); return; } seen = es[es.length - 1].isIntersecting; if (seen) play(); else vid.pause(); }, { threshold: .3 }); io.observe(vid); }
        else seen = true;
        (function tick() {                                    // the line under the current example follows the clip; stops once the viewer is taken off the page
          if (!card.isConnected && tick.on) return; tick.on = true;
          if (auto && vid.duration && !vid.paused) bar((vid.currentTime / vid.duration).toFixed(4), 1);
          requestAnimationFrame(tick);
        })();
      }
      gtt.append(mk("b", null, "Ground truth"), gtNote, mk("span", null, "DINOv2 features")); side.append(gtImg, gtt, legend); clip.appendChild(vid); main.append(heads, clip, res);
      top.append(chips, side); card.append(top, main);
      show(); return card;
    },
  };
  /* local-crop card: dashed zoom lines from the box on the full view to the crop tile */
  (function () {
    const cz = document.querySelector(".cz"); if (!cz) return;
    const svg = cz.querySelector(".cz-link"), box = cz.querySelector(".cbox"), crop = cz.querySelector(".cz-crop");
    const [poly, l1, l2] = svg.children;
    function draw() {
      const c = cz.getBoundingClientRect(), b = box.getBoundingClientRect(), t = crop.getBoundingClientRect();
      if (!c.width) return;
      const P1 = [b.right - c.left, b.top - c.top], P2 = [b.right - c.left, b.bottom - c.top], Q1 = [t.left - c.left, t.top - c.top], Q2 = [t.left - c.left, t.bottom - c.top];
      poly.setAttribute("points", [P1, Q1, Q2, P2].map(p => p.join(",")).join(" "));
      [[l1, P1, Q1], [l2, P2, Q2]].forEach(([l, a, z]) => { l.setAttribute("x1", a[0]); l.setAttribute("y1", a[1]); l.setAttribute("x2", z[0]); l.setAttribute("y2", z[1]); });
    }
    new ResizeObserver(draw).observe(cz); addEventListener("load", draw); draw();
  })();
  /* ---------------- headline dot plots: one metric per panel, ManyUp highlighted, the rest grey; dots slide in on first view ---------------- */
  function dotPanel(title, rows, dp) {
    const cell = mk("div", "dp-cell"), head = mk("div", "dp-h"), box = mk("div", "dp");
    const ours = rows.find(r => r[2] === "ours"), others = rows.filter(r => r[2] !== "ours"), best = Math.max(...others.map(r => r[1]));
    head.appendChild(mk("span", "dp-t", title));
    const d = ours ? ours[1] - best : 0;
    if (d > 0) { const c = mk("span", "dp-d", "+" + d.toFixed(dp) + " vs. next best"); head.appendChild(c); }
    cell.append(head, box);
    const vals = rows.map(r => r[1]), lo = Math.min(...vals), hi = Math.max(...vals), pad = Math.max(hi - lo, 1);
    const ticks = niceTicks(lo - pad * 0.12, hi + pad * 0.06, 4), t0 = ticks[0], t1 = ticks[ticks.length - 1];
    const tf = (t1 - t0) / (ticks.length - 1) < 1 ? 1 : 0;
    let k = calm || !("IntersectionObserver" in window) ? 1 : 0;
    function draw() {
      const W = Math.max(250, box.clientWidth), LW = W < 380 ? 118 : 146, RW = 52, RH = 26, H = rows.length * RH + 22;
      const x0 = LW, x1 = W - RW, X = v => x0 + (x1 - x0) * (v - t0) / (t1 - t0);
      const svg = sv("svg", { viewBox: "0 0 " + W + " " + H, height: H, role: "img", "aria-label": title + ": " + rows.map(r => r[0] + " " + r[1]).join(", ") });
      ticks.forEach(t => {
        svg.appendChild(sv("line", { x1: X(t), x2: X(t), y1: 2, y2: H - 20, stroke: C.grid, "stroke-width": 1 }));
        svg.appendChild(sv("text", { x: X(t), y: H - 5, "text-anchor": "middle", "font-size": 10.5, fill: C.axis }, t.toFixed(tf)));
      });
      rows.forEach((r, i) => {
        const y = i * RH + RH / 2, isO = r[2] === "ours", lab = isO || r[1] === best;
        const g = sv("g", { class: "dp-row" + (lab ? " lab" : "") });
        g.appendChild(sv("rect", { class: "dp-hit", x: 0, y: y - RH / 2, width: W, height: RH, rx: 6 }));
        g.appendChild(sv("text", { x: 2, y: y + 4, "font-size": 12, fill: isO ? C.ours : C.muted, "font-weight": isO ? 700 : 500 }, r[0]));
        g.appendChild(sv("line", { x1: x0, x2: x1, y1: y, y2: y, stroke: "#F1F1F7", "stroke-width": 1 }));
        g.appendChild(sv("circle", { cx: X(t0 + (r[1] - t0) * k), cy: y, r: isO ? 6.5 : 5, fill: isO ? C.ours : C.ref, stroke: "#FFFFFF", "stroke-width": 2 }));
        g.appendChild(sv("text", { class: "dp-v", x: W - 4, y: y + 4, "text-anchor": "end", "font-size": 12, fill: isO ? C.ours : C.muted, "font-weight": isO ? 700 : 500 }, r[1].toFixed(dp)));
        svg.appendChild(g);
      });
      box.replaceChildren(svg);
    }
    track(box, draw);
    if (k < 1) {
      const io = new IntersectionObserver(es => {
        if (!es.some(e => e.isIntersecting)) return;
        io.disconnect();
        const s0 = performance.now(), D = 800;
        (function step(now) { const x = Math.min(1, Math.max(0, (now - s0) / D)); k = 1 - Math.pow(1 - x, 3); draw(); if (x < 1) requestAnimationFrame(step); })(s0);
      }, { threshold: 0.4 });
      io.observe(box);
    }
    return cell;
  }
  function blockTables(cols, rows, groups, opt) {          // one table per backbone, a little apart, the backbone as a label above it
    const w = mk("div", "tblocks"); let cur = null;
    rows.forEach(r => { if (r[2] === "sep") { cur = { name: r[0], rows: [] }; w.__b = (w.__b || []).concat([cur]); } else cur.rows.push(r); });
    (w.__b || []).forEach(b => { const d = mk("div", "tblock"); d.append(mk("div", "tb-name", b.name), table(cols, b.rows, groups, opt)); w.appendChild(d); });
    return w;
  }
  function dotGrid(panels) { const g = mk("div", "dp-grid"); panels.forEach(p => g.appendChild(p)); return g; }
  function fold(...els) {                                   // every number, one click away
    const d = mk("details", "allnum"), sm = mk("summary"); sm.textContent = "Full results"; d.append(sm, ...els); return d;
  }
  const BLOCKS = (() => { const out = []; PS.forEach(r => { if (r[2] === "sep") out.push({ name: r[0].split(" ")[0], rows: [] }); else out[out.length - 1].rows.push(r); }); return out; })();
  function phead(t, sub, desc) {
    const h = mk("div", "rpane-head" + (desc ? " lead-head" : "")); h.append(mk("span", "t", t)); if (sub) h.append(mk("span", "card-sub", sub));
    if (desc) h.append(mk("p", "rp-desc", desc));            // one line under a task title
    return h;
  }
  /* ---------------- fx: metric cards of the numbers pane. One card per metric with a row per method (name | bar | value): ManyUp is the
     one coloured row, every other method shares a quiet colour. A card's scale runs from the multiple of 5 just under its lowest value (at least 1.5 under it) to the multiple
     of 5 above its best one; it is printed under the rows, and the bars are cut flat at the left because they do not start at zero ---------------- */
  const fx1 = v => (Math.round(v * 10) / 10).toFixed(1);
  function barCard(title, unit, groups, wide) {
    const m = mk("div", "fx-m" + (wide ? " fx-wide" : "")), h = mk("div", "fx-mh"), b = mk("b", null, title);
    if (unit) b.appendChild(mk("small", null, unit));
    h.appendChild(b); m.appendChild(h);
    const vals = groups.flatMap(g => g.rows.map(r => r.v)), lo = Math.min(...vals), hi = Math.max(...vals);
    let a = 5 * Math.floor((lo - .01) / 5); if (lo - a < 1.5) a -= 5; a = Math.max(0, a);
    let top = 5 * Math.ceil(hi / 5); if (top - hi < .5) top += 5;
    groups.forEach(g => {
      if (g.name) m.appendChild(mk("div", "fx-mg", g.name));
      const rows = mk("div", "fx-rows");
      g.rows.forEach(r => {
        const el = mk("div", "fx-r" + (r.ours ? " ours" : "")), n = mk("span", "n", r.n), t = mk("span", "fx-tk"), i = mk("i");
        if (r.note) n.appendChild(mk("small", null, r.note));
        i.style.setProperty("--w", ((r.v - a) / (top - a) * 100).toFixed(2) + "%"); t.appendChild(i);
        el.append(n, t, mk("span", "v", fx1(r.v))); rows.appendChild(el);
      });
      m.appendChild(rows);
    });
    const ax = mk("div"), sp = mk("span"); ax.setAttribute("aria-hidden", "true");
    let ticks = []; for (let x = a; x <= top; x += 5) ticks.push(x);
    if (ticks.length > 7) ticks = [a, top];
    ax.className = "fx-ax fx-t" + ticks.length; ticks.forEach(x => sp.appendChild(mk("i", null, String(x)))); ax.appendChild(sp); m.appendChild(ax);
    return m;
  }
  /* open-vocabulary segmentation: a small line chart per dataset and feature (mIoU against the number of input views), drawn at the size it is shown.
     ser = [name, values, class] with ManyUp last; span = one mIoU range for every card, so that a point of mIoU is equally tall in all of them */
  function lineCard(title, ser, span) {
    const m = mk("div", "fx-m fx-ln"), h = mk("div", "fx-mh"), b = mk("b", null, title), box = mk("div", "fx-lbox"), tip = mk("div", "fx-tip");
    h.appendChild(b); tip.hidden = true; m.append(h, box, tip);
    const n = VIEWS.length, u = ser[ser.length - 1][1], lo = 5 * Math.floor(Math.min(...ser.flatMap(x => x[1])) / 5), hi = lo + span, step = 5;
    const gid = "fxlg" + (lineCard.n = (lineCard.n || 0) + 1);
    let G = null;
    function draw() {
      const W = Math.max(150, box.clientWidth), H = 172, PL = 26, PR = 12, PT = 20, PB = 22;
      const X = i => PL + (W - PL - PR) * i / (n - 1), Y = v => PT + (H - PT - PB) * (1 - (v - lo) / (hi - lo));
      const svg = sv("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": title + ", mIoU at " + VIEWS.join(", ") + " input views. " + ser.map(x => x[0] + ": " + x[1].map(fx1).join(", ")).join(". ") });
      const defs = sv("defs"), lg = sv("linearGradient", { id: gid, gradientUnits: "userSpaceOnUse", x1: PL, x2: W - PR, y1: 0, y2: 0 });
      lg.append(sv("stop", { offset: 0, "stop-color": "#A9ADEC" }), sv("stop", { offset: 1, "stop-color": "#4C52BF" })); defs.appendChild(lg); svg.appendChild(defs);
      for (let v = step * Math.ceil(lo / step); v <= hi; v += step) {
        svg.appendChild(sv("path", { d: "M" + PL + " " + Y(v) + "H" + (W - PR), class: "ln-g" }));
        svg.appendChild(sv("text", { x: PL - 6, y: Y(v) + 4, "text-anchor": "end", class: "ln-t" }, v));
      }
      svg.appendChild(sv("text", { x: 0, y: 10, class: "ln-t" }, "mIoU"));
      svg.appendChild(sv("path", { d: "M" + PL + " " + (H - PB) + "H" + (W - PR), class: "ln-x" }));
      VIEWS.forEach((v, i) => svg.appendChild(sv("text", { x: X(i), y: H - 6, "text-anchor": "middle", class: "ln-t" }, v)));
      const hair = sv("path", { d: "M0 " + PT + "V" + (H - PB), class: "ln-h", visibility: "hidden" }); svg.appendChild(hair);
      ser.forEach(x => {
        const p = sv("path", { d: x[1].map((v, i) => (i ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1)).join(""), class: x[2] });
        if (x[2] === "ln-u") p.setAttribute("stroke", "url(#" + gid + ")");
        svg.appendChild(p);
      });
      u.forEach((v, i) => svg.appendChild(sv("circle", { cx: X(i), cy: Y(v), r: i === 0 || i === n - 1 ? 4.2 : 3, class: "ln-d" })));
      svg.appendChild(sv("text", { x: X(0) + 7, y: Y(u[0]) - 9, "text-anchor": "start", class: "ln-v" }, fx1(u[0])));
      svg.appendChild(sv("text", { x: X(n - 1) + 3, y: Y(u[n - 1]) - 9, "text-anchor": "end", class: "ln-v" }, fx1(u[n - 1])));
      G = { X, hair, PL, PT, end: "V" + (H - PB), dx: (W - PL - PR) / (n - 1) };
      box.replaceChildren(svg);
    }
    const move = e => {                                     // the values at the nearest number of views, in a note under the chart
      if (!G) return;
      const r = box.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, Math.round((e.clientX - r.left - G.PL) / G.dx)));
      G.hair.setAttribute("d", "M" + G.X(i) + " " + G.PT + G.end); G.hair.setAttribute("visibility", "visible");
      tip.replaceChildren(mk("b", null, VIEWS[i] + " input views"));
      [3, 1, 0, 2].forEach(j => { const x = ser[j], c = x[2] === "ln-u" ? "o" : null; tip.append(mk("span", c, x[0]), mk("span", c, x[1][i].toFixed(2))); });
      tip.hidden = false;
      const mr = m.getBoundingClientRect();
      tip.style.left = Math.max(6, Math.min(mr.width - tip.offsetWidth - 6, r.left - mr.left + G.X(i) - tip.offsetWidth / 2)) + "px";
      tip.style.top = (r.bottom - mr.top + 2) + "px";
    };
    box.addEventListener("pointermove", move); box.addEventListener("pointerdown", move);
    box.addEventListener("pointerleave", () => { tip.hidden = true; if (G) G.hair.setAttribute("visibility", "hidden"); });
    m._draw = () => track(box, draw);                       // once the card is on the page: draw, and again when its width changes
    return m;
  }
  /* tables of the fold: plain rows with hairlines, ManyUp's row tinted with its name in the accent, best / second best in bold / underlined: per column, within a
     backbone section, among the ranked rows; ties share the mark. This gives the marks of the paper's tables.
     rows = [name, values, kind]; kind words: ours | ref (grey, not ranked) | base (not ranked) | sec (a label row that starts a section) | gap (a rule above the row) */
  function fxTable(cols, rows, groups, dp, title, sub) {
    const w = mk("div", "fx-tbl" + (cols.length <= 3 ? " fx-narrow" : "")), t = mk("table", "fx-t"), th = mk("thead"), tb = mk("tbody"), starts = new Set();
    if (title || sub) { const c = mk("div", "fx-tcap"); if (title) c.appendChild(mk("b", null, title)); if (sub) c.appendChild(mk("span", null, sub)); w.appendChild(c); }
    if (groups) {
      const tr = mk("tr", "fx-tg"); let at = 0;
      groups.forEach(([n, span]) => { const c = mk("th", n ? "g gs" : null, n); c.colSpan = span; if (n) starts.add(at); tr.appendChild(c); at += span; });
      th.appendChild(tr);
    }
    const hr = mk("tr"); cols.forEach((c, j) => hr.appendChild(mk("th", starts.has(j) ? "gs" : null, c))); th.appendChild(hr); t.appendChild(th);
    const kind = r => (r[2] || "").split(" "), marks = new Map(); let blk = [];
    const close = () => {
      for (let j = 0; j < cols.length - 1; j++) {
        const vs = [...new Set(blk.map(r => r[1][j]).filter(v => typeof v === "number"))].sort((a, b) => b - a);
        blk.forEach(r => { const v = r[1][j], c = typeof v !== "number" ? null : v === vs[0] ? "best" : vs.length > 1 && v === vs[1] ? "snd" : null; if (c) marks.set(r, Object.assign(marks.get(r) || {}, { [j]: c })); });
      }
      blk = [];
    };
    rows.forEach(r => { const k = kind(r); if (k.includes("sec")) close(); else if (!k.includes("ref") && !k.includes("base")) blk.push(r); });
    close();
    rows.forEach(r => {
      const k = kind(r), tr = mk("tr", k.filter(Boolean).map(x => "fx-" + x).join(" "));
      if (k.includes("gap") && tb.lastChild) tb.lastChild.classList.add("fx-end");      // the rule between two groups is the bottom line of the row above
      if (k.includes("sec")) { const c = mk("td"); c.appendChild(mk("span", null, r[0])); c.colSpan = cols.length; tr.appendChild(c); tb.appendChild(tr); return; }      // the span stays in view when a wide table is scrolled sideways
      tr.appendChild(mk("td", null, r[0]));
      r[1].forEach((v, j) => {
        const c = mk("td", null, v == null ? "–" : typeof v === "number" ? v.toFixed(dp) : v), m = marks.get(r);
        if (v == null) c.className = "na"; else if (m && m[j]) c.className = m[j];
        if (starts.has(j + 1)) c.classList.add("gs");
        tr.appendChild(c);
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb); w.appendChild(t); return w;
  }
  // the line under the tables shows its own marks: "Bold" is bold, "underline" is underlined; tail = what else a reader needs for this table
  const fxFold = (tail, ...tables) => {
    const b = mk("div", "fx-fb"), p = mk("p", "fx-tnote");
    p.append(mk("b", null, "Bold"), ": best, ", mk("u", null, "underline"), ": second best" + tail);
    b.append(...tables, p); return fold(b);
  };
  function rRender() {
    document.querySelectorAll("#rtabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.k === R.tab)));
    const P = $("rpane"); P.replaceChildren();
    charts = charts.filter(c => c[0].isConnected);
    const HEAD = {                                          // title and one line per task, in the words of Sec. 4 of the paper (main text only)
      ov: ["Multi-view 2D open-vocabulary semantic segmentation", "Upsampled features are evaluated directly in 2D as the number of input views increases."],
      lp: ["Linear probing on 3D semantic and part segmentation", "Lifted 2D features are compared with 3D point cloud encoders in a single pass."],
      ps: ["Training-free 3D part segmentation", "Upsamplers are compared by lifting features from rendered views onto each object's points."],
      gr: ["Part-aware grasping on PartNet-Mobility", "Part labels from a single view are propagated by feature matching, and the predicted target part is grasped."],
      po: ["Multi-camera policy learning on LIBERO-10", "Feature maps from an unseen encoder are upsampled before training a 3D policy."]
    }[R.tab];
    const card = mk("div", "card card-pad fx-num"), grid = mk("div", "fx-mgrid"), after = [];
    const row = (r, j) => ({ n: r[0].replace("ManyUp (ours, DINOv3)", "ManyUp (ours)"), v: r[1][j], ours: r[2] === "ours" });
    card.append(phead(HEAD[0], null, HEAD[1]));
    if (R.tab === "ov") {
      const COMBOS = [["scannet", "lseg"], ["scannet", "pclip"], ["replica", "lseg"], ["replica", "pclip"]];
      const dn = d => d === "replica" ? "Replica" : "ScanNet", fnm = f => f === "lseg" ? "LSeg" : "PixelCLIP";
      const series = (d, f) => {
        const rows = OVF[d][f], pick = n => rows.find(r => r[0].startsWith(n));
        return [[pick(fnm(f)), "ln-b ln-pv"], [pick("C3G"), "ln-b"], [pick("IGGT"), "ln-rf"], [pick("ManyUp"), "ln-u"]].map(([r, c]) => [r[0], r[1], c]);
      };
      const ext = x => { const v = x.flatMap(y => y[1]); return 5 * Math.ceil(Math.max(...v) / 5) - 5 * Math.floor(Math.min(...v) / 5); };
      const span = Math.max(...COMBOS.map(([d, f]) => ext(series(d, f))));
      const lg = legend([{ name: "ManyUp (ours)", color: C.ours, ours: true }, { name: "C3G", color: "#B5C1D9" }, { name: "LSeg / PixelCLIP (base encoder)", color: "#B5C1D9", dash: "1 5" }, { name: "IGGT (reference)", color: "#A9AAB4", dash: "5 4" }]);
      lg.firstChild.classList.add("ours"); card.appendChild(lg);      // ManyUp is named in the accent, as in the rows of the bar cards
      grid.classList.add("fx-four");
      COMBOS.forEach(([d, f]) => { const c = lineCard(dn(d) + " · " + fnm(f), series(d, f), span); grid.appendChild(c); after.push(c._draw); });
      card.appendChild(grid);
      // the numbers of the paper's supplement tables in one table: a label row per dataset, LSeg | PixelCLIP by number of input views; IGGT and the base encoders are not ranked there
      const ovRows = d => OVF[d].lseg.map((r, i) => { const base = /base encoder/.test(r[0]); return [base ? "LSeg / PixelCLIP (base encoder) *" : r[0], r[1].concat(OVF[d].pclip[i][1]), ((base ? "base" : r[2]) + (base || /^(NeRF-DFF|LSM)/.test(r[0]) ? " gap" : "")).trim()]; });
      const ovAll = [["ScanNet", [], "sec"]].concat(ovRows("scannet"), [["Replica", [], "sec"]], ovRows("replica"));
      card.append(fxFold(", for each dataset. Grey and * rows are excluded from the ranking.", fxTable(["Method"].concat(VIEWS, VIEWS), ovAll, [["", 1], ["LSeg", 5], ["PixelCLIP", 5]], 2, null, "mIoU (%) by number of input views")));
      P.appendChild(card);
    } else {
      if (R.tab === "lp") {
        const one = LP.filter(r => r[1][0] === "–");
        [[1, "ScanNet200", "mIoU"], [4, "ScanNet++", "mIoU"], [7, "ShapeNetPart", "ins. mIoU"], [9, "PartNetE", "mIoU"]].forEach(([j, t, u]) => grid.appendChild(barCard(t, u, [{ rows: one.map(r => row(r, j)) }])));
        card.append(grid, fxFold(". TTA: test-time augmentation.", fxTable(["Method", "TTA", "mIoU", "mAcc", "allAcc", "mIoU", "mAcc", "allAcc", "ins. mIoU", "cat. mIoU", "mIoU"], LP, [["", 2], ["ScanNet200", 3], ["ScanNet++", 3], ["ShapeNetPart", 2], ["PartNetE", 1]], 2)));
      } else if (R.tab === "ps") {
        [[0, "ShapeNetPart", "mIoU"], [2, "PartNetE", "mIoU"]].forEach(([j, t, u]) => grid.appendChild(barCard(t, u, BLOCKS.map(b => ({ name: b.name, rows: b.rows.map(r => row(r, j)) })))));
        card.append(grid, fxFold(", for each backbone. +GFA: with geometric feature aggregation.", fxTable(["Method", "mIoU", "+GFA", "mIoU", "+GFA"], PS.map(r => r[2] === "sep" ? [r[0], [], "sec"] : [r[0], r[1].slice(0, 4), r[2]]), [["", 1], ["ShapeNetPart", 2], ["PartNetE", 2]], 1)));
      } else if (R.tab === "gr") {
        [[4, "Target-part IoU", null], [6, "Grasp success", "first attempt, %"]].forEach(([j, t, u]) => grid.appendChild(barCard(t, u, BLOCKS.map(b => ({ name: b.name, rows: b.rows.map(r => row(r, j)) })))));
        card.append(grid, fxFold(", for each backbone.", fxTable(["Method", "16 categories", "5 small-part categories", "First attempt"], PS.map(r => r[2] === "sep" ? [r[0], [], "sec"] : [r[0], r[1].slice(4, 7), r[2]]), [["", 1], ["Target-part IoU", 2], ["Grasp success (%)", 1]], 1)));
      } else {
        grid.classList.add("fx-one");
        grid.appendChild(barCard("Success rate", "%", [{ rows: PO.map(r => Object.assign(row(r, 1), { note: r[1][0] })) }], true));
        card.append(grid, fxFold(".", fxTable(["Method", "Feature map", "Success (%)"], PO, null, 1)));
      }
      if (!calm && "IntersectionObserver" in window) {     // the bars grow once, when the card comes into view
        card.classList.add("fx-wait");
        const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); card.classList.remove("fx-wait"); } }, { threshold: .1 });
        io.observe(card);
      }
      P.appendChild(card);
    }
    after.forEach(d => d());
    if (QV[R.tab] && !$("qpane")) {                     // quantitative | qualitative as a peek carousel: the other page shows at the side, a round arrow at its middle
      const view = mk("div", "rs-view"), track = mk("div", "rs-track"), s1 = mk("div", "rs-slide"), s2 = mk("div", "rs-slide");
      s1.append(...P.childNodes); s2.appendChild(QV[R.tab]()); track.append(s1, s2);
      const gut = (side, label, to) => {
        const g = mk("div", "rs-gut " + side), b = mk("button", "rs-btn"); b.type = "button"; b.setAttribute("aria-label", label);
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (side === "l" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6") + '"/></svg>';
        g.appendChild(b); g.onclick = () => go(to); return g;
      };
      const gR = gut("r", "Show the qualitative results", 1), gL = gut("l", "Back to the quantitative results", 0);
      view.append(track, gL, gR); P.replaceChildren(view);
      let PEEK = 56, GAP = 18;
      function fit() {
        const W = view.clientWidth; if (!W) return;
        PEEK = W < 620 ? 34 : 56; GAP = W < 620 ? 10 : 18;
        const S = W - PEEK - GAP;
        [s1, s2].forEach(x => { x.style.width = S + "px"; }); track.style.gap = GAP + "px";
        track.style.transform = "translateX(" + (R.page ? P_off(S) : 0) + "px)";
        const H = [s1, s2][R.page].offsetHeight; view.style.height = H + "px";
        [gL, gR].forEach(g => { g.style.width = PEEK + "px"; g.firstChild.style.marginTop = Math.max(0, Math.min(H / 2, 280) - 20) + "px"; });
      }
      const P_off = S => -S + PEEK;
      function go(i, now) {
        R.page = Math.max(0, Math.min(1, i));
        view.classList.toggle("now", !!now); view.classList.toggle("p1", R.page === 1);
        s1.inert = R.page !== 0; s2.inert = R.page !== 1;
        s1.classList.toggle("off", R.page !== 0); s2.classList.toggle("off", R.page !== 1);
        fit();
        if (now) requestAnimationFrame(() => view.classList.remove("now"));
      }
      if ("ResizeObserver" in window) { const o = new ResizeObserver(fit); o.observe(view); o.observe(s1); o.observe(s2); }
      go(R.page || 0, true);
    }
  }
  rRender();
  /* fx: the qualitative results as a block of their own under the numbers: the tasks that have examples, with the same order, names and icons as the tabs above */
  (function () {
    const qt = $("qtabs"), qp = $("qpane"); if (!qt || !qp) return;
    const list = TABS.filter(([k]) => QV[k]); let cur = list[0][0];
    const draw = () => { qt.querySelectorAll("button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.k === cur))); qp.replaceChildren(QV[cur]()); };
    list.forEach(([k, n]) => {
      const b = mk("button"); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.k = k;
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + TAB_ICON[k] + "</svg>";
      const t = mk("span", "mt-txt"); t.append(mk("b", null, n)); b.appendChild(t);
      b.onclick = () => {
        if (cur === k) return; cur = k; draw();
        if (qp.animate && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches))
          qp.animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: "cubic-bezier(.2, .7, .3, 1)" });
      };
      qt.appendChild(b);
    });
    draw();
  })();


  /* ---------------- figure cards (explorer tabs and downstream tasks) ---------------- */
  function figCard(src, w, h, cap, tall, noCap) {
    const fig = mk("figure", "card fig-card" + (tall ? " tall" : "")), a = mk("button", "full"); a.type = "button"; a.setAttribute("aria-label", "Enlarge figure");
    const im = mk("img"); im.src = src; im.width = w; im.height = h; im.loading = "lazy"; im.alt = cap.replace(/<[^>]+>/g, "").slice(0, 160);
    a.onclick = () => openLb(src, im.alt); a.appendChild(im);
    if (tall) a.appendChild(mk("span", "more-hint", "Click to see the full figure"));
    fig.appendChild(a);
    if (!noCap) { const fc = mk("figcaption", "cap"); fc.innerHTML = cap; fig.appendChild(fc); }
    return fig;
  }
  const xtabs = [...document.querySelectorAll("#xtabs button")];
  function xShow(k) {
    xtabs.forEach(b => { const on = b.dataset.k === k; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; $("xp-" + b.dataset.k).hidden = !on; });
    if (k === "x3d") document.dispatchEvent(new Event("v3:visible"));
  }
  xtabs.forEach((b, i) => {
    b.onclick = () => xShow(b.dataset.k);
    b.onkeydown = e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const n = xtabs[(i + (e.key === "ArrowRight" ? 1 : xtabs.length - 1)) % xtabs.length]; xShow(n.dataset.k); n.focus(); } };
  });
  xShow("x2d");
  const lb = $("lb"), lbimg = $("lbimg");
  function openLb(src, alt) { lbimg.src = src; lbimg.alt = alt; lb.hidden = false; lb.scrollTop = 0; document.body.style.overflow = "hidden"; $("lbx").focus(); }
  function closeLb() { lb.hidden = true; lbimg.removeAttribute("src"); document.body.style.overflow = ""; }
  $("lbx").onclick = closeLb; lbimg.onclick = closeLb;
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !lb.hidden) closeLb(); });

  /* ---------------- bibtex copy (once the entry is back in the page) ---------------- */
  if ($("copy")) $("copy").addEventListener("click", () => {
    const btn = $("copy"), done = (m) => { btn.textContent = m; setTimeout(() => (btn.textContent = "Copy"), 1600); };
    const pick = () => { const r = document.createRange(); r.selectNodeContents($("bibtext")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
    try { navigator.clipboard.writeText($("bibtext").textContent).then(() => done("Copied"), () => { pick(); done("Press Ctrl+C"); }); }
    catch (e) { pick(); done("Press Ctrl+C"); }
  });
})();
