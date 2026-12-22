/* Shared behaviour for every page: colour theme, dialogs, the About pop-up and its tabs, touch detection. */
(function () {
  const root = document.documentElement;

  // Touch devices get tap-first previews on the home network.
  if (matchMedia("(hover: none)").matches) root.classList.add("touch");

  // Theme toggle: remembers the visitor's choice, otherwise follows their system setting.
  const labelFor = (t) => (t === "dark" ? "Switch to light mode" : "Switch to dark mode");
  const setTheme = (t) => {
    root.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch (e) {}
    document.querySelectorAll("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-label", labelFor(t)));
  };
  document.querySelectorAll("[data-theme-toggle]").forEach((b) => {
    b.setAttribute("aria-label", labelFor(root.dataset.theme));
    b.addEventListener("click", () => setTheme(root.dataset.theme === "dark" ? "light" : "dark"));
  });

  // Dialogs use the native <dialog> element: it traps focus, closes on Esc and returns focus by itself.
  document.querySelectorAll("[data-dialog-open]").forEach((b) => {
    const d = document.getElementById(b.dataset.dialogOpen);
    if (d) b.addEventListener("click", () => d.showModal());
  });
  document.querySelectorAll("dialog").forEach((d) => {
    d.querySelectorAll("[data-dialog-close]").forEach((b) => b.addEventListener("click", () => d.close()));
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); // click on the backdrop
  });

  // About: on pages with the pop-up, About links open it instead of leaving the page.
  const book = document.getElementById("about-book");
  const plainClick = (e) => e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
  document.addEventListener("click", (e) => {
    const open = e.target.closest("[data-about-open]");
    if (open && book && plainClick(e)) { e.preventDefault(); showTab(book, 0); book.showModal(); book.querySelector(".book-intro").scrollTop = 0; }
    const back = e.target.closest("[data-about-close]");
    if (back && book && book.open && plainClick(e)) { e.preventDefault(); book.close(); }
  });
  // On the /about/ page itself, Esc goes back home.
  if (document.body.classList.contains("about-page")) addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector("dialog[open]")) document.querySelector("[data-about-close]").click();
  });

  // Awards / Talks tabs. Without JavaScript both lists show, one after the other.
  function showTab(scope, i) {
    const tabs = [...scope.querySelectorAll('[role="tab"]')];
    tabs.forEach((t, k) => {
      t.setAttribute("aria-selected", k === i);
      t.tabIndex = k === i ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = k !== i;
    });
    return tabs[i];
  }
  document.querySelectorAll("[data-book-tabs]").forEach((scope) => {
    const tabs = [...scope.querySelectorAll('[role="tab"]')];
    showTab(scope, 0);
    tabs.forEach((t, k) => {
      t.addEventListener("click", () => showTab(scope, k));
      t.addEventListener("keydown", (e) => {
        const to = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        showTab(scope, (to + tabs.length) % tabs.length).focus();
      });
    });
  });
})();
