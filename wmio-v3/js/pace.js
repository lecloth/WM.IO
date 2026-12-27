// The chase (story clock, 1c). The page's real scroll position is where the visitor wants to be; the clock (state.y,
// what every scene draws from) follows it at a capped speed inside the story, whatever moved the scroll: wheel,
// trackpad, keys, the scrollbar or a finger. A scene can be passed quickly, but never skipped. Outside the story the
// clock simply is the scroll. Speeds are per second, so they're the same on 60 Hz and 120 Hz screens:
//  - in the story: up to SPEED screens a second, slowing to SLOW of that within DETENT of a screen of a beat
//  - zones (state.zones) slow it further where there's something to look at (the phones), easing in and out
//  - a big jump (more than FF_AT screens: End, Home, a long scrollbar drag) fast-forwards at one fixed speed, about
//    CATCH seconds for the whole way, and every scene still plays on the way
//  - one push, one stop: going down, the wheel, the trackpad and the keys can't carry you past the next beat, however hard
//    you scroll. In a hurry, each beat holds for REST ms before it lets go, less the calmer you scroll, and not at all
//    if on the way there the page spent LAZY ms waiting for you (instead of running after you); the last of a trackpad's glide never counts as a new push. Going back up is free, at most
//    QUEUE screens ahead of what you're looking at. On phones a swipe's momentum may run on underneath, but the clock
//    stops at the next beat and the scroll is then brought back to it: one swipe, one stop
//  - flows (state.flows: the form at the end, being drawn and built): a push plays the scene all the way to the next beat, at
//    its own pace, however short or hard the push was. Nothing is ever left half built
//  - nav links (state.jump) and the browser restoring a reload land at once
// With reduced motion there is no chase: the clock is the scroll.
import { state, pins } from './grid.js';

const SPEED = 2.4, SLOW = 0.3, DETENT = 0.4, CATCH = 2, FF_AT = 6, QUEUE = 1.2, EASE = 0.06, EASE_TOUCH = 0.035;
const REST = 700, LAZY = 1000, NEAR = 0.02, FLOW = 0.12;                           // FLOW: how far into a scene of its own (in screens) a push has to get for it to play on
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function beats(){ const out = []; for (const k in state.beats){ try { out.push(...state.beats[k]()); } catch (e) {} } return out.sort((a, b) => a - b); }

const H = () => innerHeight, maxY = () => document.documentElement.scrollHeight - innerHeight;
const inStory = y => pins.some(p => y < p.top + p.len + H() * 0.2);              // from the top of the page to the end of the last held scene
let reduce = false, acted = false, last = 0, B = [], bAt = -1e9, coarse = false, ff = 0;
let at = null, came = 0, spare = 0, open = null;                                    // the beat we're on, when we got there, how long the page waited for you on the way, the beat that has let go
const known = now => { if (now - bAt > 1500){ B = beats(); bAt = now; } return B; };
const after = v => { const b = B.find(b => b > v + H() * NEAR); return b === undefined ? Infinity : b; };
const flowing = y => state.flows.some(f => y > f.from && y < f.to);
let lim = Infinity;                                                                // touch: the stop this swipe may reach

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
  if (b === undefined){ if (at !== null) spare = 0; at = open = null; } else if (at === null || Math.abs(at - b) > 1){ at = b; came = now; open = null; }
  return y;
}
function chase(y, target, now){
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now;   // a long gap (tab back) never jumps
  if (reduce || !acted || state.jump){ state.jump = false; lim = Infinity; return target; }
  target = Math.min(target, lim);
  const d = target - y; if (Math.abs(d) < H() * 0.06 && !B.some(b => Math.abs(b - target) < 1)) spare += dt * 1000;      // waiting for you, unless you've already asked for the next beat
  if (Math.abs(d) < 0.5 || (!inStory(y) && !inStory(target))){ ff = 0; return target; }
  const h = H();
  let near = 1; for (const b of known(now)){ const k = Math.abs(y - b) / (h * DETENT); if (k < near) near = k; }
  let zone = 1;
  for (const z of state.zones){ const out = y < z.from ? z.from - y : y > z.to ? y - z.to : 0;
    const k = z.k + (1 - z.k) * clamp(out / (h * 0.3), 0, 1); if (k < zone) zone = k; }
  const ad = Math.abs(d);
  if (ad > h * FF_AT) ff = Math.max(ff, ad / CATCH); else if (ad < h * 0.5) ff = 0;          // a big jump: one fixed fast-forward speed
  const v = Math.max(h * SPEED * (SLOW + (1 - SLOW) * near) * zone, ff);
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
  const playOn = () => { const y = state.y, b = after(y), from = B.filter(b => b <= y + H() * NEAR).pop() ?? 0; if (flowing(y) && Number.isFinite(b) && scrollY > y - 1 && scrollY < b && Math.max(y, scrollY) - from > H() * FLOW) scrollTo(0, b); };
  const queue = (e, dy, press) => {
    const y = state.y, t = scrollY + dy, now = performance.now(), d = Math.abs(dy), h = H();
    if (!inStory(y) && !inStory(t)) return;                                   // plain page: the browser scrolls
    e.preventDefault(); clearTimeout(rest);
    if (dy <= 0){ fresh = true; lastT = now; return scrollTo(0, Math.max(0, Math.min(scrollY, y) + dy, y - h * QUEUE)); }      // back up: from what's on screen, not from where the page was still heading
    const flow = flowing(y) || flowing(t); if (flow) rest = setTimeout(playOn, 170);
    // a new push, or the tail of the last one? A glide only ever gets weaker; a new push comes after a gap, or stronger;
    // a mouse wheel clicks evenly, and a finger that keeps dragging keeps its strength
    if (now - lastT > 140 || d < low){ low = d; lowT = now; }
    if (press || now - lastT > 140 || d > low * 1.5 + 4 || (d >= 40 && d === lastD) || (d >= 4 && now - lowT > 180)) fresh = true;
    lastT = now; lastD = d;
    const on = known(now).find(b => Math.abs(b - y) < h * NEAR); let stop = press ? after(Math.min(Math.max(y, scrollY), after(y))) : after(y);   // a key press can wait one stop ahead, no more
    if (on !== undefined && !press && open !== on){                           // standing on a beat: has it let go yet?
      if (at === on && fresh && now - came > REST * (1 - clamp(spare / LAZY, 0, 1))) open = on; else stop = on; }
    if (t >= stop){ if (fresh){ low = d; lowT = now; } fresh = false; }                      // caught: whatever is left of this push stays here
    scrollTo(0, Math.min(t, stop, maxY(), press ? Infinity : y + h * (flow ? 3 : QUEUE)));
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

  // touch: a swipe may reach the next beat, not pass it; after it ends, settle onto a beat if one is close
  if (coarse){
    let idle = 0, touching = false, s0 = 0, held = false;
    const line = () => { if (scrollY > lim) scrollTo(0, lim); };                  // the scroll, back in line with what's on screen
    const settle = () => { if (touching) return; line(); if (!inStory(scrollY)) return;
      if (flowing(state.y) && scrollY > s0 + (held ? -4 : 4)){ const next = Math.min(lim, after(scrollY - innerHeight * NEAR - 1)), from = B.filter(b => b < next - 1).pop() ?? 0;
        if (Number.isFinite(next) && scrollY - from > innerHeight * FLOW){ if (scrollY < next - 1) scrollTo(0, next); return; } }
      const b = beats().reduce((best, y) => Math.abs(y - scrollY) < Math.abs(best - scrollY) ? y : best, Infinity);
      if (Math.abs(b - scrollY) < innerHeight * 0.18) scrollTo({ top: b, behavior: 'smooth' }); };
    const soon = () => { clearTimeout(idle); idle = setTimeout(settle, 160); };
    addEventListener('touchstart', e => { touching = true; held = false; s0 = scrollY; if (e.touches.length > 1 || !inStory(state.y)) return;
      line(); known(performance.now()); const y = state.y; if (flowing(y) && scrollY > y + 4){ scrollTo(0, y); s0 = scrollY; held = true; }      // a scene that's playing: your finger takes hold of it where it is
      lim = after(Math.min(Math.max(y, scrollY), after(y))); }, { passive: true });   // a second quick swipe can wait one stop ahead, no more
    const lift = e => { touching = e.touches.length > 0; if (held && !touching) soon(); }; addEventListener('touchend', lift, { passive: true }); addEventListener('touchcancel', lift, { passive: true });
    addEventListener('scroll', soon, { passive: true });
  }
}
