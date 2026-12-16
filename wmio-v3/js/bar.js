// top bar: a soft petrol backdrop only once content runs under it; on phones it slides away while scrolling down.
// Its links jump straight to their moment in the story: "Take a shortcut" / "Start a project" land on the open form,
// "What we do" on the first hallway screen, "How we work" on the steps.
import { pins, state } from './grid.js';
const pinOf = id => pins.find(p => p.el.id === id);
const JUMP = {
  '#contact': () => { const p = pinOf('console'); return p ? p.top + p.len + 2 : null; },
  '#what': () => { const b = state.beats.hall && state.beats.hall(); return b && b.length ? b[0] : (pinOf('hall') || {}).top; },
  '#how': () => { const p = pinOf('how'); return p ? p.top : null; },
  '#top': () => 0
};
export function initBar() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !JUMP[a.getAttribute('href')]) return;
    const y = JUMP[a.getAttribute('href')](); if (y == null) return;
    e.preventDefault(); state.jump = true; scrollTo({ top: y, behavior: 'instant' });   // a chosen jump lands at once
    if (a.getAttribute('href') === '#contact') setTimeout(() => { const t = document.querySelector('.cf-story'); t && t.focus({ preventScroll: true }); }, 400);
  });
  const bar = document.querySelector('.bar');
  if (!bar) return;
  const phone = matchMedia('(max-width:719px)');
  let last = scrollY, down = 0;
  const run = () => {
    const y = scrollY, dy = y - last; last = y;
    bar.classList.toggle('solid', y > 8);
    if (!phone.matches || y < 80) { bar.classList.remove('away'); down = 0; return; }
    down = dy > 0 ? down + dy : 0;
    if (down > 24) bar.classList.add('away');
    if (dy < -6) bar.classList.remove('away');
  };
  addEventListener('scroll', run, { passive: true }); // cheap: two class toggles
  bar.addEventListener('focusin', () => bar.classList.remove('away'));
  run();
}
