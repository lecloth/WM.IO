// Shared ruler: the 16px grid, and the "pins" (sections held on screen while you scroll).
// While a section is pinned, the dot grid pauses too, so pinned content stays on the dots.
export const U = 16;
export const state = { originDocY: 0, hallCover: false, beats: {}, ripple: null };   // beats: the story's moments (scroll Y), per section; ripple(x, y): a wave through the dots
export const pins = [];
export function registerPin(el){ const p = { el, top: 0, len: 0 }; pins.push(p); return p; }
export function measurePins(){
  for (const p of pins){ const r = p.el.getBoundingClientRect(); p.top = r.top + scrollY; p.len = Math.max(0, p.el.offsetHeight - innerHeight); }
}
export function effScroll(y = scrollY){
  let e = y;
  for (const p of pins) e -= Math.min(Math.max(y - p.top, 0), p.len);
  return e;
}
