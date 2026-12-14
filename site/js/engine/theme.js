// Light / dark theme switch in the title block ("Theme: Light / Dark").
// Tokens swap in CSS; canvases redraw on engine.on('theme').
import { sound } from './sound.js';

export function initTheme(engine) {
  const html = document.documentElement;
  const btn = document.querySelector('.tb__theme');
  const label = btn?.querySelector('.tb__theme-v');
  const sr = btn?.querySelector('.tb__theme-sr');
  const syncMeta = (dark) => {
    const col = dark ? '#0E0E0E' : '#F2EFE9';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', col));
  };
  const apply = (dark, announce) => {
    if (dark) html.dataset.theme = 'dark'; else delete html.dataset.theme;
    if (btn) btn.setAttribute('aria-pressed', String(dark));
    if (sr) sr.textContent = dark ? ', switch to light' : ', switch to dark';
    if (label) label.textContent = dark ? 'Dark' : 'Light';
    syncMeta(dark);
    if (announce) engine.emit('theme', dark ? 'dark' : 'light');
  };
  apply(html.dataset.theme === 'dark', false);
  btn?.addEventListener('click', () => {
    sound.click();
    const dark = html.dataset.theme !== 'dark';
    try { localStorage.setItem('wm:theme', dark ? 'dark' : 'light'); } catch (e) {}
    apply(dark, true);
  });
  engine.theme = () => (html.dataset.theme === 'dark' ? 'dark' : 'light');
}
