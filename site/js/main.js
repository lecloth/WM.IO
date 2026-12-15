// Take 2 entry point: 01 Enter + 02 Hallway + 03 The lock (one section), 04 The build (Page 5 slot), 05 Final room.
// Take 1's sheets (site/js/sheets/*, sheet01..08/*, opening.js's loop, products, settings) stay on disk for reuse.
import { engine, initScroll } from './engine/core.js';
import { initCursor, hearPointer } from './engine/cursor.js';
import { initTheme } from './engine/theme.js';
import { initSound, sound } from './engine/sound.js';
import { haptics } from './engine/haptics.js';
import { playHyperdrive } from './engine/hyperdrive.js';
import { runEnter } from './enter.js';
import { layoutStrip } from './engine/strip.js';
import { initPage01 } from './page01/page.js';
import { initPages23 } from './page02/page.js';
import { initTrips } from './page05/trips.js';

window.__wm.done('app');
Promise.all(['400 1em Switzer', '500 1em Switzer', '600 1em Switzer', '400 1em "IBM Plex Mono"', '500 1em "IBM Plex Mono"'].map((f) => document.fonts.load(f)).concat(document.fonts?.ready || []))
  .catch(() => {}).then(() => window.__wm.done('fonts'));

const { ScrollTrigger } = engine;
if (!engine.reduced) scrollTo(0, 0);
initScroll();
engine.lockScroll(!engine.reduced);
initTheme(engine);
initSound(engine);

// 10 Dec (the start-up split): page 1's start-up pauses twice so the browser can draw a frame (full motion; page.js,
// engine/quiet.js breathe); everything below still runs after it, in the same order. An event can now be delivered in a
// pause: the pointer is heard from here on (engine/cursor.js; the phone's tilt, live.js, listens from before page 1's
// first pause). The document's DOMContentLoaded comes in the first pause, before any ScrollTrigger exists: noted here,
// answered at the end of this file.
hearPointer();
let domReady = false;
document.addEventListener('DOMContentLoaded', () => { domReady = true; }, { once: true });
let p1 = null, p23 = null;
try { p1 = await initPage01(engine); } catch (e) { console.error('[page 01]', e); }
try { p23 = initPages23(engine); } catch (e) { console.error('[pages 02-03]', e); }
try { initTrips(engine); } catch (e) { console.error('[page 05]', e); }

// ---------- timeline strip + title block: one segment per real section (01-05) ----------
const segs = [...document.querySelectorAll('.strip__seg')];
const cutLi = document.querySelector('.strip__cut'), cutA = cutLi?.querySelector('a');
const pages = [...document.querySelectorAll('#sheets [data-sheet]')];
const segOf = (el) => +el.dataset.sheet - 1;
const firstOf = (k) => pages.find((el) => segOf(el) === k);
const tb = { sheet: document.querySelector('.tb__sheet'), title: document.querySelector('.tb__title'),
  start: document.querySelector('.tb__start') };
const roomEl = document.getElementById('page-07');
let active = -1, inDirect = false, roomTop = Infinity, vhTrack = innerHeight || 900;
function setActive(i) {
  if (i === active || !pages[i]) return; active = i;
  const el = pages[i];
  if (tb.sheet) tb.sheet.textContent = el.dataset.sheet;
  if (tb.title) tb.title.textContent = el.dataset.title;
  segs.forEach((s, k) => s.classList.toggle('is-active', k === segOf(el)));
}
setActive(0);
// the strip's five segments on whole columns of the grid (the head script's unit); "Take a shortcut →" takes the last
// columns (seven on phones, nine on desktop); on arrival WM.IO's mark holds the first ones (engine/strip.js, enter.js)
const stripCols = () => layoutStrip();
stripCols(); document.addEventListener('wm:grid', stripCols); addEventListener('resize', stripCols);
// the page under the screen's top is the active one (a page counts from the moment it lands). Each segment fills from
// its page's landing to the next page's (a page lands at its first element).
let tops = [], segTops = [], docMaxScroll = 1, lastTrackY = -1;
const lastSegP = segs.map(() => '');
const docTop = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
const measureTops = () => {
  tops = pages.map(docTop);
  segTops = segs.map((_, k) => { const el = firstOf(k); return el ? docTop(el) : Infinity; });
  roomTop = roomEl ? docTop(roomEl) : Infinity;
  vhTrack = innerHeight || 900;
  docMaxScroll = Math.max(1, document.documentElement.scrollHeight - vhTrack);
  lastTrackY = -1;
};
function track() {
  if (!tops.length) measureTops();
  const y = scrollY + 1;
  if (y === lastTrackY) return;
  lastTrackY = y;
  let i = 0; for (let k = 0; k < tops.length; k++) if (tops[k] <= y) i = k;
  if (scrollY >= docMaxScroll - 2) i = tops.length - 1;
  setActive(i);
  // Retract desktop .titleblock smoothly as soon as #page-07 rises into the bottom viewport band (zero DOM layout read)
  const nextDirect = roomTop < Infinity && (scrollY + vhTrack > roomTop + 40);
  if (nextDirect !== inDirect) {
    inDirect = nextDirect;
    document.documentElement.classList.toggle('in-direct', inDirect);
  }
  segs.forEach((sg, k) => {
    const a = segTops[k], b = k + 1 < segTops.length ? segTops[k + 1] : docMaxScroll;
    const raw = (k === segs.length - 1 && scrollY >= docMaxScroll - 2) ? 1 : (y - a) / Math.max(1, b - a);
    const p = Math.max(0, Math.min(1, raw)).toFixed(4);
    if (p !== lastSegP[k]) { lastSegP[k] = p; sg.style.setProperty('--p', p); }
  });
}
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: track, onRefresh: () => { measureTops(); track(); } });
addEventListener('scroll', track, { passive: true });
// a page's link (#page-01, #page-02, #page-03, #page-05, #page-07) lands directly on its real section or marker
const landOf = (hash) => {
  if (!hash) return null;
  if (hash === '#page-03') return document.getElementById('page-03-door');
  return document.querySelector(hash);
};
const go = (hash) => {
  const el = landOf(hash);
  if (!el) return;
  const y = docTop(el);
  if (engine.reduced) { scrollTo(0, y); ScrollTrigger.update(); track(); }
  else engine.scrollTo(y, { duration: 1.2, onComplete: () => { ScrollTrigger.update(); track(); } });
};

// ---------- "Cutting to the chase." Architectural Sheet-Stack Bypass ----------
// Triggered identically by BOTH #strip "Take a shortcut →" AND .titleblock "START →".
let bypassBusy = false;
let pingTimer = 0;

function pingFirstScopeTile(room) {
  const firstRow = room.querySelector('.p2-row');
  const tile = firstRow?.querySelector('.p2-tile');
  const input = firstRow?.querySelector('input');
  if (tile) {
    tile.classList.remove('is-ping');
    void tile.offsetWidth;
    tile.classList.add('is-ping');
    clearTimeout(pingTimer);
    pingTimer = setTimeout(() => tile.classList.remove('is-ping'), 720);
  }
  if (input) input.focus({ preventScroll: true });
  else room.querySelector('#p2-h')?.focus({ preventScroll: true });
}

function silentJumpToDirect(room) {
  measureTops();
  const maxY = Math.max(0, document.documentElement.scrollHeight - (innerHeight || 900));
  const y = Math.max(0, Math.min(maxY, docTop(room)));
  if (engine.lenis) {
    engine.lenis.resize?.();
    engine.lenis.scrollTo(y, { immediate: true, force: true });
  } else {
    window.scrollTo({ top: y, behavior: 'instant' });
  }
  // Ensure #page-07 heading is visible immediately upon shutter split
  room.querySelectorAll('.rv').forEach((el) => el.classList.add('on'));
  // Sync ScrollTrigger, #strip (05 DIRECT), and .titleblock (in-direct retraction)
  ScrollTrigger.update();
  lastTrackY = -1;
  track();
  // Explicitly guarantee 05 DIRECT & in-direct state even on edge viewport heights
  if (pages.length) setActive(pages.length - 1);
  if (!inDirect) {
    inDirect = true;
    document.documentElement.classList.add('in-direct');
  }
}

function cutToChase() {
  if (document.documentElement.dataset.phase !== 'ready') return;
  if (bypassBusy || window.__hyper?.playing?.()) return;
  const room = document.getElementById('page-07');
  if (!room) return;

  // Already inside #page-07 (in-direct): do NOT re-fire shutter warp — align & focus first scope tile
  measureTops();
  const alreadyInDirect = inDirect || document.documentElement.classList.contains('in-direct');
  if (alreadyInDirect) {
    haptics.unlock();
    haptics.tap(10);
    sound.click();
    const maxY = Math.max(0, document.documentElement.scrollHeight - (innerHeight || 900));
    const y = Math.max(0, Math.min(maxY, docTop(room)));
    if (Math.abs(scrollY - y) > 2) {
      if (engine.reduced) {
        window.scrollTo(0, y);
        ScrollTrigger.update();
        track();
      } else {
        engine.scrollTo(y, { duration: 0.45, onComplete: () => { ScrollTrigger.update(); track(); } });
      }
    }
    pingFirstScopeTile(room);
    return;
  }

  bypassBusy = true;
  playHyperdrive({
    engine,
    reduced: engine.reduced,
    jump: () => silentJumpToDirect(room),
    onDone: () => {
      bypassBusy = false;
      room.querySelector('#p2-h')?.focus({ preventScroll: true });
    },
  });
}
cutA?.addEventListener('click', (e) => { e.preventDefault(); cutToChase(); });
tb.start?.addEventListener('click', (e) => { e.preventDefault(); cutToChase(); });
segs.forEach((seg) => seg.querySelector('a').addEventListener('click', (e) => {
  e.preventDefault();
  if (document.documentElement.dataset.phase !== 'ready') return;
  const href = seg.querySelector('a').getAttribute('href');
  if (href === '#page-07') cutToChase(); else go(href);
}));

// ---------- for the tools: every stop on the whole page, as scroll positions (CSS px) ----------
window.__t2stops = () => {
  const out = [];
  const p1 = window.__p1;
  if (p1 && !engine.reduced) Object.entries(p1.stops).forEach(([name, p]) => out.push({ name, y: Math.round(p1.yAt(p)) }));
  else if (document.getElementById('page-01')) out.push({ name: 'P1', y: 0 });
  if (engine.reduced) { const h = document.querySelector('.p1-hall'); if (h) out.push({ name: 'HALL', y: docTop(h) }); }
  if (window.__p5 && !engine.reduced) Object.entries(window.__p5.stops || {}).forEach(([name, t]) => out.push({ name: `P5_${name.toUpperCase()}`, y: Math.round(window.__p5.yAt(t)) }));
  const p5 = document.getElementById('page-05'); if (p5) out.push({ name: 'P05', y: docTop(p5) });
  const room = document.getElementById('page-07'), slipEl = document.getElementById('slip-when');
  if (room) { const y = docTop(room); out.push({ name: 'ROOM', y }); const rows = room.querySelector('.p2-rows'); if (rows) out.push({ name: 'ROWS', y: docTop(rows) - Math.round(innerHeight * 0.3) }); }
  if (slipEl) { out.push({ name: 'SLIP', y: docTop(slipEl) - Math.round(innerHeight * 0.2) }); const s = document.querySelector('#slip .slip__send'); if (s) out.push({ name: 'SEND', y: docTop(s) - Math.round(innerHeight * 0.5) }); }
  const max = document.documentElement.scrollHeight - innerHeight;
  return out.map((s) => ({ ...s, y: Math.max(0, Math.min(max, s.y)) }));
};
window.__cutToChase = cutToChase;

initCursor(engine);

runEnter(engine, () => {
  engine.lockScroll(false);
  engine.emit('opening:done');
  ScrollTrigger.refresh();
  const jump = window.__wm.jumpTo;
  if (jump && landOf(jump)) { window.__wm.jumpTo = ''; go(jump); }
});

window.__t2 = { engine, p1, p23 };

// 10 Dec (the start-up split): ScrollTrigger measures every trigger again at DOMContentLoaded. When that event has
// already passed (it came during a pause, before the triggers were made), the same measuring is asked for here, in a
// task of its own right after start-up, where the event's ran before
if (domReady) setTimeout(() => ScrollTrigger.refresh(), 0);
