export function initTheme(button) {
  let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  try { theme = localStorage.getItem('pdf-editor-ai-tools-theme') || theme; } catch {}
  const apply = () => { document.documentElement.dataset.theme = theme; };
  apply();
  button.onclick = () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    apply();
    try { localStorage.setItem('pdf-editor-ai-tools-theme', theme); } catch {}
  };
}
