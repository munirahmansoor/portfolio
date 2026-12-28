/* Galleries: click (or press Enter on) an image to see it larger, with its caption.
   Previous / next buttons, the arrow keys or a swipe move through the same gallery; Esc, the close
   button or a click on the dark area closes it. It is a native <dialog>, so keyboard focus stays
   inside while it is open and goes back to the image afterwards. Without JavaScript each image is
   simply a link to the full-size file. The links are added by the gallery shortcode (eleventy.config.js). */
(function () {
  const links = [...document.querySelectorAll(".gallery [data-zoom]")];
  // Captions after the first in a gallery are hidden on the page (main.css): keep any links in them out of the
  // Tab order there, since they can't be seen. They work as normal in the larger view.
  document.querySelectorAll(".gallery .media:not(:first-child) figcaption a").forEach((a) => a.setAttribute("tabindex", "-1"));
  if (!links.length || typeof HTMLDialogElement !== "function") return;

  const icon = (d) => `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
  const box = document.createElement("dialog");
  box.className = "lightbox";
  box.setAttribute("aria-label", "Enlarged image");
  box.innerHTML = `
    <button type="button" class="lb-btn lb-x" aria-label="Close" autofocus>${icon("M4 4L16 16M16 4L4 16")}</button>
    <p class="lb-count" aria-live="polite"></p>
    <div class="lb-stage"><figure class="lb-figure"><img alt=""><figcaption></figcaption></figure></div>
    <button type="button" class="lb-btn lb-prev" aria-label="Previous image">${icon("M12.5 4L6.5 10L12.5 16")}</button>
    <button type="button" class="lb-btn lb-next" aria-label="Next image">${icon("M7.5 4L13.5 10L7.5 16")}</button>`;
  document.body.appendChild(box);

  const img = box.querySelector("img"), cap = box.querySelector("figcaption"), count = box.querySelector(".lb-count");
  const prev = box.querySelector(".lb-prev"), next = box.querySelector(".lb-next");
  let set = [], at = 0;

  const show = (n) => {
    at = (n + set.length) % set.length;
    const link = set[at], small = link.querySelector("img"), caption = link.closest("figure")?.querySelector("figcaption");
    img.removeAttribute("width"); img.removeAttribute("height");
    if (small.getAttribute("width")) { img.width = +small.getAttribute("width"); img.height = +small.getAttribute("height"); }
    img.alt = small.alt;
    img.src = link.href;
    cap.innerHTML = caption ? caption.innerHTML : "";
    cap.querySelectorAll("[tabindex]").forEach((a) => a.removeAttribute("tabindex"));
    cap.hidden = !caption;
    count.textContent = set.length > 1 ? `${at + 1} of ${set.length}` : "";
    prev.hidden = next.hidden = set.length < 2;
  };

  links.forEach((link) => link.addEventListener("click", (e) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab etc. still work
    e.preventDefault();
    set = [...link.closest(".gallery").querySelectorAll("[data-zoom]")];
    show(set.indexOf(link));
    box.showModal();
  }));

  prev.addEventListener("click", () => show(at - 1));
  next.addEventListener("click", () => show(at + 1));
  box.querySelector(".lb-x").addEventListener("click", () => box.close());
  // A click on the dark area (not the image, caption or buttons) closes it.
  box.addEventListener("click", (e) => { if (e.target === box || e.target.classList.contains("lb-stage")) box.close(); });
  box.addEventListener("keydown", (e) => {
    if (set.length < 2) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
  });
  // Swipe left or right on a touch screen.
  let x0 = null;
  box.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") x0 = e.clientX; });
  box.addEventListener("pointerup", (e) => {
    if (x0 === null || set.length < 2) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
  });
})();
