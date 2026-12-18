// Set light/dark before the page paints (kept as a file so the security policy can forbid inline scripts).
(function () {
  try {
    var t = localStorage.getItem("rb_theme");
    if (!t) t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
  } catch (e) {
    document.documentElement.dataset.theme = "light";
  }
  // Remember the browser's install offer so the store can show it after sign-in.
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    window.__rbInstallEvent = e;
    window.dispatchEvent(new Event("rb-install-available"));
  });
})();
