// top bar: a soft petrol backdrop only once content runs under it; on phones it slides away while scrolling down.
// Its links jump straight to their moment in the story: "Take a shortcut" / "Start a project" land on the form,
// "What we do" on the first hallway screen, "How we work" on the steps.
import { pins, state, measurePins } from './grid.js';
const pinOf = id => pins.find(p => p.el.id === id);
const JUMP = {
  '#contact': () => { const p = pinOf('console'); return p ? p.top + p.len : null; },
  '#what': () => { const b = state.beats.hall && state.beats.hall(); return b && b.length ? b[0] : (pinOf('hall') || {}).top; },
  '#how': () => { const b = state.beats.steps && state.beats.steps(); return b ? b[2] : (pinOf('how') || {}).top; },        // the croissant: after the clock and the page about us
  '#top': () => 0
};
export function initBar() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !JUMP[a.getAttribute('href')]) return;
    const y = JUMP[a.getAttribute('href')](); if (y == null) return;
    e.preventDefault(); state.jump = true; scrollTo({ top: y, behavior: 'instant' });   // a chosen jump lands at once
    if (a.getAttribute('href') === '#contact') setTimeout(() => { const t = document.querySelector('.cs-story'); t && t.focus({ preventScroll: true }); }, 400);
  });
  // arriving on /#contact and the like, from another page or a shared link: straight to that moment, as soon as the street knows how long it is. Unless you've already moved; and a reload or the back button keeps your place
  const how = performance.getEntriesByType('navigation')[0];
  if (JUMP[location.hash] && !(how && how.type !== 'navigate')){ const t0 = performance.now(); let moved = false; for (const ev of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(ev, () => { moved = true; }, { once: true, passive: true });
    const arrive = () => { if (moved) return; const b = state.beats.hall && state.beats.hall(); if (!(b && b.length) && performance.now() - t0 < 6000) return setTimeout(arrive, 80);
      measurePins(); const y = JUMP[location.hash](); if (y != null){ state.jump = true; scrollTo({ top: y, behavior: 'instant' }); } };
    setTimeout(arrive, 200); }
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
