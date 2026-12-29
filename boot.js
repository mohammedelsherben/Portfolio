// Runs before first paint: saved theme, and the language choice saved by the old site.
(function () {
  var root = document.documentElement;
  root.classList.add("js", "at-top");
  try {
    if (localStorage.getItem("theme") === "dark") root.dataset.theme = "dark";
    var old = localStorage.getItem("lang");
    if (old) {
      localStorage.removeItem("lang");
      document.cookie = "lang=" + (old === "en" ? "en" : "ar") + ";path=/;max-age=31536000;samesite=lax";
      if (old === "en" && location.pathname === "/") location.replace("/en/" + location.hash);
    }
    // Reading an inner page keeps its language for this visit, so the home link does not switch it.
    if (location.pathname !== "/" && !/(^|; )lang=/.test(document.cookie)) {
      document.cookie = "lang=" + (root.lang === "en" ? "en" : "ar") + ";path=/;samesite=lax";
    }
  } catch (e) {}
})();
