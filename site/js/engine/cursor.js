// The cursor: a small hairline cross at the pointer (Part 5 "Fixes after pages 2-3": no full-screen lines, no X/Y
// readout). Desktop + fine pointer only. It follows the pointer exactly (no lag); over something clickable it grows a
// little; over a text field it steps aside for the native text cursor.
// Written new for this site (no code carried from the santalarch clone); see ENGINE_REUSE.md.

// 10 Dec (the start-up split): start-up pauses twice now (page01/page.js), and a pointer move that arrives meanwhile is
// delivered in a pause, before initCursor has run (while start-up was one task such a move waited for its end, and found
// the listener below). So main.js starts hearing before page 1: the last move is remembered, and whether the pointer
// left after it (a mouse's or a pen's, as below); initCursor, where it always ran, takes it as if it had just arrived.
// Nothing is shown before then.
let heard = null, left = false;
const note = (e) => { if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return; heard = e; left = false; }, gone = () => { left = true; };
export function hearPointer() { addEventListener('pointermove', note, { passive: true }); document.addEventListener('pointerleave', gone); }

export function initCursor(engine) {
  removeEventListener('pointermove', note); document.removeEventListener('pointerleave', gone);
  const first = heard, firstLeft = left; heard = null;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const el = document.getElementById('xhair');
  if (!el || !fine || !engine.isDesktop()) return;
  document.documentElement.classList.add('has-xhair');
  let raf = 0, x = -40, y = -40;
  const paint = () => { raf = 0; el.style.setProperty('--x', `${x}px`); el.style.setProperty('--y', `${y}px`); };
  const move = (e) => {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    x = e.clientX; y = e.clientY;
    el.classList.add('is-on');
    const t = e.target.closest?.('a, button, input, textarea, select, label, [data-hot]');
    el.classList.toggle('is-text', !!t && t.matches('input[type="text"], textarea'));
    el.style.setProperty('--s', t ? 1.6 : 1);
    if (!raf) raf = requestAnimationFrame(paint);
  };
  addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerleave', () => el.classList.remove('is-on'));
  if (first) { move(first); if (firstLeft) el.classList.remove('is-on'); }   // (a move heard during start-up, hearPointer)
}
