/* Project, chart, writing and About pages: section navigation, active section, close button. */
(function () {
  const body = document.querySelector(".detail-body");
  if (!body) return;

  // Build the list of sections: the top of the page, then each main headline (## in Markdown).
  // Sub-headings (###) are left out.
  const first = { id: "overview", label: body.dataset.firstSection || "Overview" };
  const sections = [first, ...[...body.querySelectorAll(".prose h2")].map((h) => ({ id: h.id, label: h.textContent }))];

  const rail = document.querySelector("[data-section-rail]");
  const tabs = document.querySelector("[data-section-tabs]");
  const link = (s) => `<a href="#${s.id}">${s.label}</a>`;
  if (rail) rail.innerHTML = sections.map((s) => `<li>${link(s)}</li>`).join("");
  if (tabs) tabs.innerHTML = sections.map(link).join("");
  const links = [...document.querySelectorAll("[data-section-rail] a, [data-section-tabs] a")];

  // Highlight the section being read.
  const targets = sections.map((s) => document.getElementById(s.id)).filter(Boolean);
  // The page scrolls inside its rounded sheet, not the browser window.
  const scroller = document.querySelector("[data-detail-scroll]");
  let current = "";
  const update = () => {
    const top = scroller.getBoundingClientRect().top;
    let id = targets[0] && targets[0].id;
    targets.forEach((t) => { if (t.getBoundingClientRect().top - top <= 140) id = t.id; });
    if (scroller.clientHeight + scroller.scrollTop >= scroller.scrollHeight - 4) id = targets[targets.length - 1].id;
    if (id === current) return;
    current = id;
    links.forEach((a) => {
      const on = a.getAttribute("href") === "#" + id;
      if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      if (on && a.parentElement === tabs) a.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  };
  scroller.addEventListener("scroll", update, { passive: true });
  update();
  // Arrow keys, Page Down and the space bar scroll the sheet straight away.
  if (!location.hash) scroller.focus({ preventScroll: true });

  // Close: leave in one step, back to the page the visitor opened this from, however many
  // sections or "next" pages they went through. `depth` is how many history steps away that
  // page is; 0 means they arrived from outside the site, so Close follows its link to the list page.
  const close = document.querySelector("[data-close]");
  const isDetail = (path) => /^(?:\/[^/]+)?\/((projects|dataviz|writings)\/[^/]+)/.test(path);
  const plainClick = (e) => !e.defaultPrevented && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
  const saveDepth = () => history.replaceState({ ...history.state, depth }, "");
  let passed = 0;
  try { passed = Number(sessionStorage.getItem("detailDepth")) || 0; sessionStorage.removeItem("detailDepth"); } catch (e) {}
  const from = document.referrer ? new URL(document.referrer) : null;
  let depth = 0;
  if (history.state && history.state.depth !== undefined) depth = history.state.depth; // reload, or browser back/forward
  else if (from && from.origin === location.origin) depth = isDetail(from.pathname) ? passed : 1;
  saveDepth();

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || a === close || a.target === "_blank" || !plainClick(e)) return;
    if (a.getAttribute("href").startsWith("#")) {
      // Section links move within the page without adding a history step.
      e.preventDefault();
      location.replace(a.getAttribute("href"));
      saveDepth();
    } else if (a.origin === location.origin && isDetail(a.pathname)) {
      try { sessionStorage.setItem("detailDepth", depth ? depth + 1 : 0); } catch (err) {}
    }
  });
  if (close) close.addEventListener("click", (e) => {
    if (!plainClick(e) || !depth || history.length <= depth) return;
    e.preventDefault();
    history.go(-depth);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]") && close) close.click();
  });
})();
