/* Shared behaviour for every page: colour theme, dialogs, touch detection. */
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
})();
