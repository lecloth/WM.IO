// Carbon / Paper surface theme switch in the title block ("Mode: Carbon / Paper").
// Defaults to Carbon (dark) when no explicit localStorage override exists.
// Tokens swap in CSS; canvases redraw on engine.on('theme').
import { sound } from './sound.js';

export function initTheme(engine) {
  const html = document.documentElement;
  const btn = document.querySelector('.tb__theme');
  const label = btn?.querySelector('.tb__theme-v');
  const sr = btn?.querySelector('.tb__theme-sr');
  const syncMeta = (dark) => {
    const col = dark ? '#0A0B0D' : '#F4F4F1';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', col));
  };
  const apply = (dark, announce) => {
    if (dark) html.dataset.theme = 'dark'; else delete html.dataset.theme;
    if (btn) btn.setAttribute('aria-pressed', String(dark));
    if (sr) sr.textContent = dark ? ', switch to paper light mode' : ', switch to carbon dark mode';
    if (label) label.textContent = dark ? 'Carbon' : 'Paper';
    syncMeta(dark);
    if (announce) engine.emit('theme', dark ? 'dark' : 'light');
  };
  let stored = null;
  try { stored = localStorage.getItem('wm:theme'); } catch (e) {}
  const initialDark = stored ? stored === 'dark' : true;
  apply(initialDark, false);
  btn?.addEventListener('click', () => {
    sound.click();
    const dark = html.dataset.theme !== 'dark';
    try { localStorage.setItem('wm:theme', dark ? 'dark' : 'light'); } catch (e) {}
    apply(dark, true);
  });
  engine.theme = () => (html.dataset.theme === 'dark' ? 'dark' : 'light');
}
