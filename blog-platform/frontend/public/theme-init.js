// Applies the saved colour theme before first paint to avoid a flash.
// Kept as a file (not inline) so the Content-Security-Policy can forbid inline scripts.
try {
  var t = localStorage.getItem('ww-theme');
  if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.dataset.theme = 'dark';
  }
} catch (e) {
  /* storage unavailable */
}
