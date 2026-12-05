// Applied before first paint to avoid a light/dark flash. Kept as an external
// file because the Content-Security-Policy forbids inline scripts.
(function () {
  try {
    var t = localStorage.getItem('theme');
    var dark = t === 'dark' || (t !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  } catch { /* storage blocked: fall back to light */ }
})();
