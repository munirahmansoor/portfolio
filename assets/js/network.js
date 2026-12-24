/* Home page: the hand-drawn network of projects, charts and writings, the Network/Stack
   switch, and the chart preview in the stack view.

   Data comes from the Markdown files (see #network-data). Each item can set
   `network: { x, y, tablet_x, tablet_y }` in its front matter to place it by hand;
   items without coordinates are placed automatically around their group. */
(function () {
  const here = document.currentScript.src; // paths start from this file, so they work in a sub-folder too
  const asset = (path) => new URL(path, here).pathname;
  const section = document.querySelector("[data-network]");
  const stack = document.querySelector("[data-stack]");
  const toggle = document.querySelector("[data-view-toggle]");
  const body = document.body;

  /* ---------- Stack view: chart preview follows hover / focus ---------- */
  const dv = document.querySelector("[data-dv]");
  if (dv) {
    const imgs = [...dv.querySelectorAll("[data-dv-img]")];
    const stageLink = dv.querySelector(".dv-stage");
    const items = [...dv.querySelectorAll("[data-dv-item]")];
    const show = (i) => {
      imgs.forEach((im, j) => im.classList.toggle("is-off", j !== i));
      items.forEach((a, j) => a.dataset.on = String(j === i));
      stageLink.href = items[i].href;
    };
    items.forEach((a, i) => { a.addEventListener("mouseenter", () => show(i)); a.addEventListener("focus", () => show(i)); });
    show(0);
  }

  if (!section) return;
  const data = JSON.parse(document.getElementById("network-data").textContent);
  const LAYOUT = JSON.parse(document.getElementById("network-layout").textContent);
  const stage = section.querySelector("[data-stage]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const touch = () => matchMedia("(hover: none)").matches;

  /* ---------- View switch (remembered between visits) ---------- */
  let view = "network";
  try { view = localStorage.getItem("homeView") || "network"; } catch (e) {}
  // Links from other pages ask for a view with /?view=network or /?view=stack.
  const asked = new URLSearchParams(location.search).get("view");
  if (asked === "network" || asked === "stack") {
    view = asked;
    try { localStorage.setItem("homeView", view); } catch (e) {}
    history.replaceState(history.state, "", location.pathname + location.hash);
  }
  const wideEnough = () => innerWidth >= 744;
  const applyView = () => {
    const net = wideEnough() && view === "network";
    toggle.hidden = !wideEnough();
    section.hidden = !net;
    stack.hidden = net;
    body.classList.toggle("is-network", net);
    body.classList.toggle("is-stack", !net);
    toggle.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    if (net) layout();
  };
  toggle.addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    view = b.dataset.view;
    try { localStorage.setItem("homeView", view); } catch (e) {}
    applyView();
    // The bar is always on screen, so if the visitor is far down the page, show the new view from its top.
    const shown = section.hidden ? stack : section;
    if (shown.getBoundingClientRect().top < 0) shown.scrollIntoView();
  });

  /* ---------- Hand-drawn shapes (seeded, so every visit looks the same) ---------- */
  const RNG = (q) => () => (q = (q * 16807) % 2147483647) / 2147483647;
  const rough = (pts, sd, amt) => {
    const r = RNG(sd), out = [];
    pts.forEach(([x1, y1], i) => {
      const [x2, y2] = pts[(i + 1) % pts.length], l = Math.hypot(x2 - x1, y2 - y1) || 1, m = Math.max(1, Math.round(l / 1.5));
      for (let t = 0; t < m; t++) {
        const f = t / m, j = (r() - 0.5) * amt;
        out.push((x1 + (x2 - x1) * f - (y2 - y1) / l * j).toFixed(2) + " " + (y1 + (y2 - y1) * f + (x2 - x1) / l * j).toFixed(2));
      }
    });
    return "M" + out.join("L") + "Z";
  };
  const blob = (sd) => { const r = RNG(sd); return rough(Array.from({ length: 36 }, (_, j) => { const a = j * 10 * Math.PI / 180, d = 12.9 + (r() - 0.5) * 1.6; return [14 + d * Math.cos(a), 14 + d * Math.sin(a)]; }), sd + 5, 2.2); };
  const star = (sd, n = 12, inner = 9.3, outer = 13.6, jit = 1.8, amt = 1.7) => { const r = RNG(sd); return rough(Array.from({ length: n * 2 }, (_, j) => { const d = (j % 2 ? inner : outer) + (r() - 0.5) * jit, a = (j * 180 / n - 90 + (r() - 0.5) * 6) * Math.PI / 180; return [14 + d * Math.cos(a), 14 + d * Math.sin(a)]; }), sd + 3, amt); };
  const wob = (pts, sd) => { const r = RNG(sd); return rough(pts.map(([x, y]) => [x + (r() - 0.5) * 1.2, y + (r() - 0.5) * 1.2]), sd + 7, 2.1); };
  const SQUARE = [[2.5, 2.5], [25.5, 2.5], [25.5, 25.5], [2.5, 25.5]], TRI = [[14, 1.5], [27, 25.5], [1, 25.5]];
  const HUB_SHAPE = [star(21), wob(SQUARE, 31), wob(TRI, 41)];
  // Items use the same shape as their group (star, square or triangle), each drawn slightly differently.
  const itemShape = (g, i) => (g === 0 ? star(101 + i * 7) : wob(g === 1 ? SQUARE : TRI, 201 + i * 7));
  const svgShape = (d, size = 28) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 28 28"><path d="${d}" fill="currentColor"/></svg>`;
  const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- Model ---------- */
  const GROUPS = [{ key: "projects", name: "Projects", g: 0 }, { key: "dataviz", name: "Dataviz archive", g: 1 }, { key: "writings", name: "Writings", g: 2 }];
  const TYPES = Object.keys(LAYOUT.desktop.types).map((name, i) => ({ name, i }));
  const open = new Set(["g0", "g1", "g2", ...TYPES.map((t) => "t" + t.i)]);
  const items = data.map((d, i) => ({ ...d, i, kind: d.g === 0 ? TYPES.findIndex((t) => t.name === d.type) : -1, r: 22 }));
  let over = "", T = 0;

  /* ---------- DOM (built once, then repositioned) ---------- */
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const lineEls = [];
  const addLine = (dotted) => { const l = el("div", "net-line mv " + (dotted ? "rd" : "rl")); l.setAttribute("aria-hidden", "true"); stage.appendChild(l); lineEls.push(l); return l; };
  GROUPS.forEach((G) => { G.line = addLine(false); });
  TYPES.forEach((t) => { t.line = addLine(true); });
  items.forEach((it) => { it.line = addLine(true); });

  const me = el("a", "net-me", `<img class="me-face" src="${asset("../img/logo/me.webp")}" alt="" width="53" height="50">` + `<img class="logo-light" src="${asset("../img/logo/munirah.svg")}" alt="About Munirah" width="88" height="29"><img class="logo-dark" src="${asset("../img/logo/munirah-dark.svg")}" alt="About Munirah" width="88" height="29">`);
  me.href = asset("../../about/");
  me.dataset.aboutOpen = ""; // opens the About pop-up (site.js)
  me.style.color = "var(--ac)";
  stage.appendChild(me);

  // The portrait looks towards the mouse: it turns to face left or right, and tilts up or down (up to 40°).
  const face = me.querySelector(".me-face");
  let lookAt = null;
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || section.hidden) return;
    if (!lookAt) requestAnimationFrame(() => {
      const r = face.getBoundingClientRect(), dx = lookAt[0] - (r.left + r.width / 2), dy = lookAt[1] - (r.top + r.height / 2);
      lookAt = null;
      if (Math.hypot(dx, dy) < 20) return; // still when the mouse is on the portrait itself
      const right = dx > 0, tilt = Math.max(-40, Math.min(40, Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI));
      face.style.transform = `rotate(${(right ? tilt : -tilt).toFixed(1)}deg) scaleX(${right ? -1 : 1})`;
    });
    lookAt = [e.clientX, e.clientY];
  }, { passive: true });

  const makeNode = (it) => {
    const a = el("a", "net-node mv", `<span class="icon">${svgShape(itemShape(it.g, it.i))}</span><span class="lbl"><span>${esc(it.label)}</span></span>`);
    a.href = it.url;
    const groupWord = GROUPS[it.g].name;
    a.setAttribute("aria-label", (it.label !== it.title ? it.label + ": " + it.title : it.title) + ", " + (it.g === 0 ? it.type : groupWord));
    a.style.width = a.style.height = it.r * 2 + "px";
    it.el = a;
    return a;
  };
  const makeHub = (cls, d, name, key) => {
    const b = el("button", "net-hub mv " + cls, svgShape(d) + `<span class="lbl">${esc(name)}</span>`);
    b.type = "button";
    b.dataset.key = key;
    return b;
  };
  // DOM order = keyboard order: each group, then its types and items.
  GROUPS.forEach((G) => {
    G.el = makeHub("", HUB_SHAPE[G.g], G.name, "g" + G.g);
    stage.appendChild(G.el);
    if (G.g === 0) {
      TYPES.forEach((t) => {
        t.el = makeHub("is-type", star(51 + t.i * 10), t.name, "t" + t.i);
        stage.appendChild(t.el);
        items.filter((it) => it.kind === t.i).forEach((it) => stage.appendChild(makeNode(it)));
      });
      items.filter((it) => it.g === 0 && it.kind < 0).forEach((it) => stage.appendChild(makeNode(it)));
    } else items.filter((it) => it.g === G.g).forEach((it) => stage.appendChild(makeNode(it)));
  });
  const card = el("div", "net-card");
  card.hidden = true;
  stage.appendChild(card);

  // A short instruction beside one node. It shows on every page load and goes once a node is hovered, focused or clicked.
  // Each layout has its own node, picked for the empty space at its top right.
  const HINT_AT = { desktop: "asian-names", tablet: "mapping-stories-of-home" };
  const hint = el("p", "net-hint mv", `<svg aria-hidden="true" width="40" height="30" viewBox="0 0 40 30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 28C6 14 18 3 38 2"/></svg><span>${touch() ? "Tap" : "Click"} on any node to<br>view project in detail.</span>`);
  stage.prepend(hint);

  /* ---------- Layout ---------- */
  let L, k, W, H, base = {};
  const placeAuto = (list, hub, away, radius) => {
    // Spread items without coordinates on an arc facing away from the hub's own parent.
    const a0 = Math.atan2(hub[1] - away[1], hub[0] - away[0]);
    const n = list.length, span = Math.min(Math.PI * 1.4, 0.7 * n);
    list.forEach((it, j) => {
      const a = a0 + (n === 1 ? 0 : -span / 2 + span * j / (n - 1));
      it.auto = [hub[0] + Math.cos(a) * radius, hub[1] + Math.sin(a) * radius];
    });
  };
  function layout() {
    const tablet = innerWidth < 1140;
    L = tablet ? LAYOUT.tablet : LAYOUT.desktop;
    W = stage.clientWidth || section.clientWidth;
    k = W / L.width;
    H = L.height;
    stage.style.height = H + "px";
    base.me = L.me;
    GROUPS.forEach((G) => { G.pos = L.groups[G.key]; });
    TYPES.forEach((t) => { t.pos = L.types[t.name]; });
    const keyX = tablet ? "tablet_x" : "x", keyY = tablet ? "tablet_y" : "y";
    const parentPos = (it) => (it.kind >= 0 ? TYPES[it.kind].pos : GROUPS[it.g].pos);
    const grand = (it) => (it.kind >= 0 ? GROUPS[0].pos : L.me);
    const buckets = new Map();
    items.forEach((it) => {
      it.auto = null;
      if (it.pos && it.pos[keyX] != null) it.home = [it.pos[keyX], it.pos[keyY]];
      else { const key = it.kind + ":" + it.g; if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(it); it.home = null; }
    });
    buckets.forEach((list) => placeAuto(list, parentPos(list[0]), grand(list[0]), 130));
    // Nudge automatic items away from everything else so circles don't overlap.
    const free = items.filter((it) => it.auto);
    for (let pass = 0; pass < 40 && free.length; pass++) {
      free.forEach((it) => {
        items.forEach((o) => {
          if (o === it) return;
          const p = o.home || o.auto, dx = it.auto[0] - p[0], dy = it.auto[1] - p[1], d = Math.hypot(dx, dy) || 1, min = 104;
          if (d < min) { it.auto[0] += dx / d * (min - d) / 2; it.auto[1] += dy / d * (min - d) / 2; }
        });
        it.auto[0] = Math.max(it.r, Math.min(L.width - it.r, it.auto[0]));
        it.auto[1] = Math.max(it.r, Math.min(H - it.r - 36, it.auto[1]));
      });
    }
    items.forEach((it) => { it.home = it.home || it.auto; });
    render();
  }

  /* ---------- Drawing ---------- */
  const px = (v) => v.toFixed(1) + "px";
  const dz = (i, a) => [a * Math.sin(T * 0.00055 * (1 + (i % 3) * 0.2) + i * 1.7), a * Math.cos(T * 0.00045 * (1 + (i % 4) * 0.15) + i * 2.3)];
  const drift = (p, i, a) => { const [dx, dy] = dz(i, a); return [p[0] * k + dx, p[1] + dy]; };
  const toward = (x, y, hx, hy, d) => { const a = Math.atan2(y - hy, x - hx); return [hx + Math.cos(a) * d, hy + Math.sin(a) * d]; };
  const setLine = (l, x1, y1, x2, y2, hot, o) => {
    // Line thickness: dotted 4px, 5px when highlighted; solid 4px, 6px. The line is drawn at the
    // highlighted thickness and scaled down, so the change animates on the GPU.
    const h = l.classList.contains("rd") ? 5 : 6, k = hot ? 1 : 4 / h;
    l.style.left = px(x1); l.style.top = px(y1); l.style.width = px(Math.hypot(x2 - x1, y2 - y1));
    l.style.height = h + "px"; l.style.marginTop = -h / 2 + "px";
    // Stay close to the previous angle, so a line crossing 180° doesn't spin all the way round.
    let a = Math.atan2(y2 - y1, x2 - x1);
    if (l.angle != null) a += Math.round((l.angle - a) / (2 * Math.PI)) * 2 * Math.PI;
    l.angle = a;
    l.style.transform = "rotate(" + a.toFixed(4) + "rad) scaleY(" + k.toFixed(3) + ")";
    l.style.opacity = o; l.classList.toggle("is-hot", hot);
  };
  const place = (e, x, y) => { e.style.left = px(x); e.style.top = px(y); };

  function render() {
    if (!L) return;
    const hit = items.find((it) => it.id === over);
    const hotType = hit && hit.kind >= 0 ? hit.kind : (/^t\d$/.test(over) ? +over[1] : -1);
    const hotGroup = hit ? hit.g : hotType >= 0 ? 0 : (/^g\d$/.test(over) ? +over[1] : -1);
    const M = drift(L.me, 40, 4);
    place(me, M[0], M[1]);
    GROUPS.forEach((G) => {
      const [x, y] = (G.xy = drift(G.pos, G.g, 10));
      place(G.el, x, y);
      setLine(G.line, M[0], M[1], x, y, hotGroup === G.g, 1);
      G.el.setAttribute("aria-expanded", String(open.has("g" + G.g)));
      G.el.setAttribute("aria-label", G.name + ", " + items.filter((it) => it.g === G.g).length + " items");
    });
    const projectsOpen = open.has("g0");
    TYPES.forEach((t) => {
      const P = GROUPS[0].xy, [tx, ty] = drift(t.pos, t.i + 3, 8);
      const [x, y] = projectsOpen ? [tx, ty] : toward(tx, ty, P[0], P[1], 30);
      t.xy = [x, y];
      place(t.el, x, y);
      t.el.classList.toggle("is-hidden", !projectsOpen);
      t.el.tabIndex = projectsOpen ? 0 : -1;
      t.el.setAttribute("aria-hidden", String(!projectsOpen));
      t.el.setAttribute("aria-expanded", String(open.has("t" + t.i)));
      t.el.setAttribute("aria-label", t.name + ", project type, " + items.filter((it) => it.kind === t.i).length + " projects");
      setLine(t.line, P[0], P[1], x, y, hotType === t.i || over === "g0", projectsOpen ? (hit && hotType !== t.i ? 0.5 : 1) : 0);
    });
    items.forEach((it) => {
      const parent = it.kind >= 0 ? TYPES[it.kind] : GROUPS[it.g];
      const live = it.g > 0 || projectsOpen;
      const shown = live && (it.kind >= 0 ? open.has("t" + it.kind) : open.has("g" + it.g));
      const [hx, hy] = parent.xy;
      const [nx, ny] = drift(it.home, it.i + 10, 7);
      const [x, y] = shown ? [nx, ny] : toward(nx, ny, hx, hy, live ? (it.kind >= 0 ? 44 : 76) : 0);
      it.xy = [x, y];
      place(it.el, x, y);
      const hot = over === it.id;
      it.el.classList.toggle("is-hot", hot);
      it.el.classList.toggle("is-dim", !!hit && !hot);
      it.el.classList.toggle("is-hidden", !shown);
      it.el.querySelector(".icon").style.transform = shown ? "" : "scale(.5)";
      it.el.style.opacity = live ? 1 : 0;
      it.el.tabIndex = shown ? 0 : -1;
      it.el.setAttribute("aria-hidden", String(!shown));
      setLine(it.line, hx, hy, x, y, hot || over === (it.kind >= 0 ? "t" + it.kind : "g" + it.g), live ? (hit && !hot ? 0.5 : 1) : 0);
    });
    const at = items.find((it) => it.id === (L === LAYOUT.tablet ? HINT_AT.tablet : HINT_AT.desktop)) || items[0];
    if (at) place(hint, at.xy[0], at.xy[1]);
  }

  /* ---------- Preview card ---------- */
  const CTA = ["Open project", "Open chart", "Read article"];
  function showCard(key, anchor) {
    over = key;
    let html = "", x, y, r, h;
    if (key === "me") {
      html = `<p class="hello">This is a network diagram showing clusters of selected works I have been a part of, most of them done collaboratively within a team. Click on each node to learn more.</p>`;
      [x, y] = [parseFloat(me.style.left), parseFloat(me.style.top)]; r = 22;
    } else if (/^[gt]\d+$/.test(key)) { // a group ("g0") or project type ("t0"), never a piece whose file name starts with g or t
      const isType = key[0] === "t", n = +key.slice(1);
      const list = items.filter((it) => (isType ? it.kind === n : it.g === n));
      const pics = list.slice(0, list.length === 3 ? 3 : 4);
      const three = pics.length === 3;
      const name = isType ? TYPES[n].name : GROUPS[n].name;
      html = `<div class="pics" style="grid-template-columns:repeat(${three ? 3 : 2},minmax(0,1fr))">${pics.map((p) => `<img src="${esc(p.cover)}" alt="" style="height:${three ? 165 : 81}px">`).join("")}</div>
        <span class="title">${esc(name)}</span><span class="sub"><span>${isType ? "Projects" : list.length + " items"}</span></span>`;
      const src = isType ? TYPES[n] : GROUPS[n];
      [x, y] = src.xy; r = 22; h = 260;
    } else {
      const it = items.find((i) => i.id === key);
      html = `<img src="${esc(it.cover)}" alt="" style="height:165px;width:100%;object-fit:cover;border-radius:6px">
        <span class="title">${esc(it.g === 1 ? it.short : it.title)}</span>
        <span class="sub"><span>${esc(GROUPS[it.g].name)}</span><span aria-hidden="true">•</span><span>${esc(it.sub || "")}</span></span>
        ${touch() ? `<a class="cta" href="${esc(it.url)}">${CTA[it.g]}</a>` : ""}`;
      [x, y] = it.xy; r = it.r; h = touch() ? 324 : 268;
    }
    card.innerHTML = html;
    card.hidden = false;
    h = h || card.offsetHeight; // the text-only card is as tall as its text
    card.style.left = px(x < W / 2 ? x + r + 16 : x - r - 16 - 280);
    card.style.top = px(Math.max(12, Math.min(H - h - 12, y - h / 2)));
    render();
  }
  let hideTimer;
  const hideCard = () => { over = ""; previewed = ""; card.hidden = true; render(); };
  const hideSoon = () => { clearTimeout(hideTimer); if (!touch()) hideTimer = setTimeout(hideCard, 180); };
  const keep = () => clearTimeout(hideTimer);

  const keyOf = (e) => (e === me ? "me" : e.dataset.key || items.find((it) => it.el === e)?.id);
  [me, ...GROUPS.map((G) => G.el), ...TYPES.map((t) => t.el), ...items.map((it) => it.el)].forEach((e) => {
    e.addEventListener("mouseenter", () => { if (!touch()) { keep(); showCard(keyOf(e)); } });
    e.addEventListener("mouseleave", hideSoon);
    e.addEventListener("focus", () => { keep(); showCard(keyOf(e)); });
    e.addEventListener("blur", hideSoon);
  });
  card.addEventListener("mouseenter", keep);
  card.addEventListener("mouseleave", hideSoon);
  stage.addEventListener("keydown", (e) => { if (e.key === "Escape" && over) { e.stopPropagation(); hideCard(); } });
  stage.addEventListener("click", (e) => { if (e.target === stage && touch()) hideCard(); });

  // Touch: the first tap on a piece shows its preview, the card's button opens it.
  let previewed = "";
  items.forEach((it) => it.el.addEventListener("click", (e) => { if (touch() && previewed !== it.id) { e.preventDefault(); previewed = it.id; showCard(it.id); } }));

  // Groups open and close.
  const flip = (key) => {
    if (open.has(key)) { open.delete(key); if (key === "g0") TYPES.forEach((t) => open.delete("t" + t.i)); }
    else { open.add(key); if (key === "g0") TYPES.forEach((t) => open.add("t" + t.i)); }
    hideCard();
  };
  [...GROUPS.map((G) => G.el), ...TYPES.map((t) => t.el)].forEach((b) => b.addEventListener("click", () => flip(b.dataset.key)));

  /* ---------- Gentle drift: stops while a preview is open, and with reduced motion ---------- */
  let last = 0;
  const step = (now) => {
    requestAnimationFrame(step);
    if (reduce.matches || over || document.hidden || section.hidden || now - last < 40) return;
    last = now; T += 40; render();
  };
  requestAnimationFrame(step);

  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(applyView, 100); });
  applyView();
})();
