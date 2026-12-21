/* Stack view: the project's cover follows the mouse while it is over the project list.
   It is only decoration, so touch screens, keyboards and screen readers go without it. */
(function () {
  const list = document.querySelector("[data-thumb-list]");
  if (!list || !matchMedia("(hover: hover)").matches) return;

  const box = document.createElement("div");
  box.className = "thumb";
  box.setAttribute("aria-hidden", "true");
  const img = document.createElement("img");
  img.alt = "";
  box.appendChild(img);
  document.body.appendChild(box);

  // Fetch the covers the first time the mouse enters the list, so they appear straight away.
  list.addEventListener("mouseenter", () => {
    list.querySelectorAll("[data-thumb]").forEach((a) => { new Image().src = a.dataset.thumb; });
  }, { once: true });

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
  list.addEventListener("mousemove", move);
  list.addEventListener("mouseover", move); // the row under a still mouse changes while scrolling
  list.addEventListener("mouseleave", () => { row = null; box.classList.remove("is-on"); });
})();
