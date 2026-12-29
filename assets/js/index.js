/* Index view: the tabs (All, Projects, Dataviz archive, Writings) show one section or all of them, and the
   item's cover follows the mouse while it is over a list. Without JavaScript every section shows; the
   cover is only decoration, so touch screens, keyboards and screen readers go without it. */
(function () {
  /* ---------- Tabs ---------- */
  const bar = document.querySelector("[data-index-filter]");
  const status = document.querySelector("[data-index-status]");
  const secs = [...document.querySelectorAll("[data-sec]")];
  const NAMES = { projects: "Projects", dataviz: "Dataviz archive", writings: "Writings" };
  const show = (key) => {
    secs.forEach((s) => { s.hidden = !!key && s.dataset.sec !== key; });
    bar.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.show === key)));
    if (status) status.textContent = key ? `Showing ${NAMES[key]}` : "Showing all";
  };
  if (bar) {
    bar.hidden = false;
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      show(b.dataset.show);
      b.scrollIntoView({ block: "nearest", inline: "nearest" }); // on phones the tabs scroll sideways
      // Remember the choice in the address, so Back and shared links keep it.
      const url = new URL(location.href);
      if (b.dataset.show) url.searchParams.set("show", b.dataset.show); else url.searchParams.delete("show");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    });
    // /?show=dataviz opens on that tab (the Close link on a chart page uses it).
    const asked = new URLSearchParams(location.search).get("show");
    show(NAMES[asked] ? asked : "");
  }

  /* ---------- Cover beside the mouse ---------- */
  const lists = document.querySelectorAll("[data-thumb-list]");
  if (!lists.length || !matchMedia("(hover: hover)").matches) return;
  const box = document.createElement("div");
  box.className = "thumb";
  box.setAttribute("aria-hidden", "true");
  const img = document.createElement("img");
  img.alt = "";
  box.appendChild(img);
  document.body.appendChild(box);

  const GAP = 24, EDGE = 12;
  let row = null;
  const move = (e) => {
    row = e.target.closest("[data-thumb]") || row; // between two rows, keep the last one
    if (!row) return;
    box.classList.add("is-on");
    if (img.getAttribute("src") !== row.dataset.thumb) img.src = row.dataset.thumb;
    const w = box.offsetWidth, h = box.offsetHeight, right = document.documentElement.clientWidth;
    // To the right of the mouse, or to the left when there is no room; always fully on screen.
    const x = e.clientX + GAP + w + EDGE > right ? e.clientX - GAP - w : e.clientX + GAP;
    const y = Math.max(EDGE, Math.min(innerHeight - h - EDGE, e.clientY - h / 2));
    box.style.transform = `translate(${Math.max(EDGE, x)}px, ${y}px)`;
  };
  lists.forEach((list) => {
    // Fetch the covers the first time the mouse enters the list, so they appear straight away.
    list.addEventListener("mouseenter", () => {
      list.querySelectorAll("[data-thumb]").forEach((a) => { new Image().src = a.dataset.thumb; });
    }, { once: true });
    list.addEventListener("mousemove", move);
    list.addEventListener("mouseover", move); // the row under a still mouse changes while scrolling
    list.addEventListener("mouseleave", () => { row = null; box.classList.remove("is-on"); });
  });
})();
