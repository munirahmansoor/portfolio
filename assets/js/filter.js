/* Filter projects by type: the project list in the stack view, and the Projects page. Without JavaScript every project is shown. */
(function () {
  const bar = document.querySelector("[data-filter]");
  const cards = [...document.querySelectorAll("[data-filter-list] [data-type]")];
  const status = document.querySelector("[data-filter-status]");
  if (!bar) return;
  bar.hidden = false;
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const v = b.dataset.filterValue;
    bar.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    b.scrollIntoView({ block: "nearest", inline: "nearest" }); // on phones the row scrolls sideways
    let n = 0;
    cards.forEach((c) => { const on = !v || c.dataset.type === v; c.hidden = !on; n += on; });
    status.textContent = v ? `Showing ${n} ${v.toLowerCase()} project${n === 1 ? "" : "s"}` : "";
  });
})();
