// Shared ruler: the 16px grid, and the "pins" (sections held on screen while you scroll).
// While a section is pinned, the dot grid pauses too, so pinned content stays on the dots.
export const U = 16;
export const state = { y: 0, jump: false, zones: [], lulls: [], originDocY: 0, hallCover: false, beats: {}, ripple: null, cover: null };   // cover: an opaque box over the dots (console.js), {x, y, w, h, r}   // y: the clock, the scroll position every scene draws from   // beats: the story's moments (scroll Y), per section; ripple(x, y): a wave through the dots
export const pins = [];
export function registerPin(el){ const p = { el, top: 0, len: 0 }; pins.push(p); return p; }
export function measurePins(){
  for (const p of pins){ p.top = docTop(p.el); p.len = Math.max(0, p.el.offsetHeight - innerHeight); }
}
/* where an element sits on the page: measured against the stage (<main id="top">), whatever the clock has slid it to */
let stageEl = null;
export function docTop(el){ stageEl = stageEl || document.getElementById('top'); return el.getBoundingClientRect().top - stageEl.getBoundingClientRect().top; }
export function effScroll(y = state.y){
  let e = y;
  for (const p of pins) e -= Math.min(Math.max(y - p.top, 0), p.len);
  return e;
}
