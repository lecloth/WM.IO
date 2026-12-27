// The chase (story clock, 1c). The page's real scroll position is where the visitor wants to be; the clock (state.y,
// what every scene draws from) follows it at a capped speed inside the story, whatever moved the scroll: wheel,
// trackpad, keys, the scrollbar or a finger. A scene can be passed quickly, but never skipped. Outside the story the
// clock simply is the scroll. Speeds are per second, so they're the same on 60 Hz and 120 Hz screens:
//  - in the story: up to SPEED screens a second, slowing to SLOW of that within DETENT of a screen of a beat
//  - zones (state.zones) slow it further where there's something to look at (the phones), easing in and out
//  - a big jump (more than FF_AT screens: End, Home, a long scrollbar drag) fast-forwards at one fixed speed, about
//    CATCH seconds for the whole way, and every scene still plays on the way
//  - one push, one stop: going down, any push of the wheel, the trackpad or the keys, and any swipe, plays the scene all the way
//    to the next beat, at its own pace. However hard you scroll it stops there, and however little, nothing is left half way.
//    While you keep on spinning, each beat holds for REST ms before it lets go; after a pause it lets go at once
//  - lulls (state.lulls): the few places where nothing happens on screen go by quickly
//  - going back up is free and quicker (you've seen it), and it also comes to rest on a stop
//  - on touch screens a swipe down is ours from the first move (the browser never scrolls it, so there's no momentum to fight
//    with, on iPhones above all). A swipe up, sideways, with two fingers or in the form is the browser's
//  - nav links (state.jump) and the browser restoring a reload land at once
// With reduced motion there is no chase: the clock is the scroll.
import { state, pins } from './grid.js';

const SPEED = 2.4, SLOW = 0.3, DETENT = 0.4, CATCH = 2, FF_AT = 6, QUEUE = 1.2, EASE = 0.06, EASE_TOUCH = 0.035;
const REST = 700, CALM = 250, NEAR = 0.02, FLOW = 0.05, ARRIVED = 0.06, LULL = 2, UP = 1.3, HURRY = 1.5;   // FLOW: how far a push has to get (in screens) for the scene to play on. ARRIVED: this close to a stop, the next push is already for the next one. HURRY: swiping again while it plays
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function beats(){ const out = []; for (const k in state.beats){ try { out.push(...state.beats[k]()); } catch (e) {} } return out.sort((a, b) => a - b); }

const H = () => innerHeight, maxY = () => document.documentElement.scrollHeight - innerHeight;
const inStory = y => pins.some(p => y < p.top + p.len + H() * 0.2);              // from the top of the page to the end of the last held scene
let reduce = false, acted = false, last = 0, B = [], bAt = -1e9, coarse = false, ff = 0;
let at = null, came = 0, open = null, hurry = 1;                                    // the beat we're on, when we got there, the beat that has let go
const known = now => { if (now - bAt > 1500){ B = beats(); bAt = now; } return B; };
const after = v => { const b = B.find(b => b > v + H() * NEAR); return b === undefined ? Infinity : b; };
const standing = y => { const h = H(); return B.find(b => b - y < h * ARRIVED && y - b < h * NEAR); };      // the stop we're on, or as good as on
const next = y => { const s = standing(y); return after(s === undefined ? y : s); };
let lim = Infinity;                                                                // touch: the stop this swipe may reach

const before = y => B.filter(b => b <= y + H() * 0.1).pop() ?? 0;      // the stop to rest on, going back

/* turning the phone on its side, or a narrower window, makes every scene a different height. You stay at the same moment of the story: as far between the same two beats */
let keep = null, wide = innerWidth;
const marks = b => [0, ...b, maxY()];
addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; const now = performance.now(); if (keep){ keep.until = now + 450; keep.left = 12; return; } if (!B.length || state.y < 1) return;
  const m = marks(B), y = state.y; let i = 0; while (i < B.length && m[i + 1] <= y + 1) i++; const end = i === B.length ? Math.max(m[i + 1], y) : m[i + 1]; keep = { i, k: end > m[i] ? clamp((y - m[i]) / (end - m[i]), 0, 1) : 0, n: B.length, until: now + 450, left: 12 }; });
function held(now){ const b = beats(); if (b.length !== keep.n){ keep = null; return null; } const m = marks(b), y = m[keep.i] + (m[keep.i + 1] - m[keep.i]) * keep.k;
  if (Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); if (--keep.left <= 0 && now > keep.until) keep = null; bAt = -1e9; lim = Infinity; last = now; return y; }

/* one step of the clock towards the scroll position (called first in every frame by clock.js) */
export function nextY(y, target, now){
  const h = keep ? held(now) : null; y = h === null ? chase(y, target, now) : h;
  const all = known(now), b = y < H() * NEAR ? 0 : all.find(b => Math.abs(b - y) < H() * NEAR);     // the top of the page counts as a beat to leave from
  if (b === undefined) at = open = null; else if (at === null || Math.abs(at - b) > 1){ at = b; came = now; open = null; hurry = 1; }
  return y;
}
function chase(y, target, now){
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now;   // a long gap (tab back) never jumps
  if (reduce || !acted || state.jump){ state.jump = false; lim = Infinity; return target; }
  target = Math.min(target, lim);
  const d = target - y;
  if (Math.abs(d) < 0.5 || (!inStory(y) && !inStory(target))){ ff = 0; return target; }
  const h = H();
  let near = 1; for (const b of known(now)){ const k = b > y ? (b - y) / (h * DETENT) : Math.max(0.5, (y - b) / (h * DETENT)); if (k < near) near = k; }      // it lands gently and leaves briskly
  let zone = 1, own = false;                                                       // own: the form being drawn and built keeps its own time, however much of a hurry you're in
  for (const z of state.zones){ const out = y < z.from ? z.from - y : y > z.to ? y - z.to : 0;
    const k = z.k + (1 - z.k) * clamp(out / (h * 0.3), 0, 1); if (k < zone) zone = k; if (z.id === 'form' && out <= 0) own = true; }
  const ad = Math.abs(d);
  if (ad > h * FF_AT) ff = Math.max(ff, ad / CATCH); else if (ad < h * 0.5) ff = 0;          // a big jump: one fixed fast-forward speed
  const quick = d > 0 && state.lulls.some(l => y >= l.from && y < l.to), pace = d < 0 ? UP * (0.3 + 0.7 * clamp(-d / (h * 0.35), 0, 1)) : quick ? LULL : (SLOW + (1 - SLOW) * near) * zone * (own ? 1 : hurry);
  const v = Math.max(h * SPEED * pace, ff);
  const ease = 1 - Math.exp(-dt / (coarse ? EASE_TOUCH : EASE));
  return y + clamp(d * ease, -v * dt, v * dt);
}

export function initPace(){
  reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  coarse = matchMedia('(pointer: coarse)').matches;
  // until the visitor does something, any scroll is the browser's own (restoring a reload): land on it at once
  const act = () => { acted = true; };
  for (const ev of ['wheel', 'keydown', 'touchstart', 'pointerdown']) addEventListener(ev, act, { passive: true, capture: true });
  addEventListener('load', () => setTimeout(act, 300));
  if (reduce) return;

  // wheel and trackpad: a flick may run at most QUEUE screens ahead of what's on screen (the clock catches up)
  const scrollable = (el, dy) => { if (!(el instanceof Element)) return false; for (; el && el !== document.body; el = el.parentElement){ const s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1){
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true; } } return false; };
  let lastT = 0, lastD = 0, low = 0, lowT = 0, fresh = true, rest = 0;
  const playOn = () => { const y = state.y, b = next(y), from = B.filter(b => b <= y + H() * NEAR).pop() ?? 0; if (Number.isFinite(b) && scrollY > y - 1 && scrollY < b && Math.max(y, scrollY) - from > H() * FLOW) scrollTo(0, b); };
  const playBack = () => { const b = before(scrollY); if (Math.abs(b - scrollY) > 1) scrollTo(0, b); };
  const queue = (e, dy, press) => {
    const y = state.y, t = scrollY + dy, now = performance.now(), d = Math.abs(dy), h = H();
    if (!inStory(y) && !inStory(t)) return;                                   // plain page: the browser scrolls
    e.preventDefault(); clearTimeout(rest);
    if (dy <= 0){ fresh = true; lastT = now; rest = setTimeout(playBack, 200); return scrollTo(0, Math.max(0, Math.min(scrollY, y) + dy, y - h * QUEUE)); }      // back up: from what's on screen, not from where the page was still heading
    rest = setTimeout(playOn, 150); const calm = now - lastT > CALM; if (calm && scrollY > y + h * ARRIVED) hurry = HURRY;
    // a new push, or the tail of the last one? A glide only ever gets weaker; a new push comes after a gap, or stronger;
    // a mouse wheel clicks evenly, and a finger that keeps dragging keeps its strength
    if (now - lastT > 140 || d < low){ low = d; lowT = now; }
    if (press || now - lastT > 140 || d > low * 1.5 + 4 || (d >= 40 && d === lastD) || (d >= 4 && now - lowT > 180)) fresh = true;
    lastT = now; lastD = d;
    known(now); const on = standing(y); let stop = press ? after(Math.min(Math.max(y, scrollY), after(y))) : after(y);   // a key press can wait one stop ahead, no more
    if (on !== undefined && !press && open !== on){                           // standing on a beat: has it let go yet?
      if (fresh && (calm || (at === on && now - came > REST))) open = on; else stop = on; }
    if (on !== undefined && (press || open === on)) stop = Math.max(stop, after(on));
    if (t >= stop){ if (fresh){ low = d; lowT = now; } fresh = false; }                      // caught: whatever is left of this push stays here
    scrollTo(0, Math.min(t, stop, maxY(), press ? Infinity : y + h * 3));
  };
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (scrollable(e.target, e.deltaY)) return;
    queue(e, e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? H() : 1));
  }, { passive: false });
  // the keys that scroll a page (not while typing, and not Space on a button): same queue as the wheel. End and Home
  // stay a deliberate jump (they fast-forward)
  const KEYS = { ' ': 0.875, PageDown: 0.875, PageUp: -0.875, ArrowDown: 40, ArrowUp: -40 };
  addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !(e.key in KEYS)) return;
    const el = e.target; if (el instanceof Element && el.closest('input,textarea,select,button,[contenteditable],[role=radio],[role=listbox]')) return;
    if (scrollable(el, KEYS[e.key])) return;
    const k = KEYS[e.key] * (e.key === ' ' && e.shiftKey ? -1 : 1);
    queue(e, Math.abs(k) < 1 ? k * H() : k, Math.abs(k) < 1 && !e.repeat);      // Space and Page Down: one press, one stop
  });

  // touch: a swipe down plays to the next stop, and your finger starts it. The browser keeps every other gesture; if it
  // won't let go of one (its own momentum is still running), the clock stops at the next beat and the scroll is brought back to it
  if (coarse){
    let x0 = 0, y0 = 0, from = 0, mine = null, idle = 0, touching = false, s0 = 0, t0 = 0;      // mine: null while we can't tell yet
    const line = () => { if (scrollY > lim) scrollTo(0, lim); };                  // the scroll, back in line with what's on screen
    const settle = () => { if (touching) return; line(); if (!inStory(scrollY)) return;
      if (scrollY > s0 + 4){ const n = Math.min(lim, after(scrollY - innerHeight * NEAR - 1)); if (Number.isFinite(n) && scrollY < n - 1) scrollTo(0, n); return; }      // the browser had this one: the scene still plays on
      if (scrollY < s0 - 4){ const b = before(scrollY); if (Math.abs(b - scrollY) > 1) scrollTo(0, b); } };
    addEventListener('touchstart', e => { touching = true; mine = null; if (e.touches.length > 1 || !inStory(state.y)){ mine = false; return; }
      line(); known(performance.now()); const p = e.touches[0]; x0 = p.clientX; y0 = p.clientY; from = state.y; t0 = performance.now(); s0 = scrollY;
      const a = document.activeElement; if (!Number.isFinite(next(from)) || (a && a.matches('input,textarea,select')) || (e.target instanceof Element && e.target.closest('.sl,input,textarea,select'))) mine = false;
      lim = next(from); }, { passive: true });
    addEventListener('touchmove', e => {
      if (mine === false) return; const p = e.touches[0], dx = p.clientX - x0, d = y0 - p.clientY;
      if (e.touches.length > 1 || !e.cancelable){ mine = false; return; }
      if (mine === null){ if (Math.hypot(dx, d) < 7){ if (d > 0 && d > Math.abs(dx)) e.preventDefault(); return; } if (d <= Math.abs(dx)){ mine = false; if (-d > Math.abs(dx) && scrollY > state.y + 4){ scrollTo(0, state.y); s0 = scrollY; } return; } mine = true; hurry = scrollY > from + innerHeight * ARRIVED ? HURRY : 1; }
      e.preventDefault(); const go = clamp(from + innerHeight * 0.08 + d * 1.4, from, lim); if (go > scrollY || d < 0) scrollTo(0, go); }, { passive: false });
    const lift = e => { touching = e.touches.length > 0; if (touching || mine !== true) return; mine = null;
      const d = y0 - (e.changedTouches[0] ? e.changedTouches[0].clientY : y0), on = B.some(b => Math.abs(b - from) < innerHeight * NEAR) || from < 1;
      scrollTo(0, d > 14 || !on ? lim : from); };                                 // changed your mind: back to where you were
    addEventListener('touchend', lift, { passive: true }); addEventListener('touchcancel', lift, { passive: true });
    addEventListener('scroll', () => { if (mine === true) return; clearTimeout(idle); idle = setTimeout(settle, 160); }, { passive: true });
  }
}
