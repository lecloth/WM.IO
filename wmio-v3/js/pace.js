// The chase (story clock, 1c). The page's real scroll position is where the visitor wants to be; the clock (state.y,
// what every scene draws from) follows it at a capped speed inside the story, whatever moved the scroll: wheel,
// trackpad, keys, the scrollbar or a finger. A scene can be passed quickly, but never skipped. Outside the story the
// clock simply is the scroll. Speeds are per second, so they're the same on 60 Hz and 120 Hz screens:
//  - in the story: up to SPEED screens a second, slowing to SLOW of that within DETENT of a screen of a beat
//  - zones (state.zones) slow it further where there's something to look at (the phones), easing in and out
//  - a big jump (more than FF_AT screens: End, Home, a long scrollbar drag) fast-forwards at one fixed speed, about
//    CATCH seconds for the whole way, and every scene still plays on the way
//  - the wheel, the trackpad, Space, PageUp/PageDown and the arrow keys can't queue more than QUEUE screens ahead of
//    what you're looking at (so pressing fast still shows every beat)
//  - nav links (state.jump) and the browser restoring a reload land at once
// With reduced motion there is no chase: the clock is the scroll.
import { state, pins } from './grid.js';

const SPEED = 2.4, SLOW = 0.3, DETENT = 0.4, CATCH = 2, FF_AT = 6, QUEUE = 1.2, EASE = 0.06, EASE_TOUCH = 0.035;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function beats(){ const out = []; for (const k in state.beats){ try { out.push(...state.beats[k]()); } catch (e) {} } return out.sort((a, b) => a - b); }

const H = () => innerHeight, maxY = () => document.documentElement.scrollHeight - innerHeight;
const inStory = y => pins.some(p => y > p.top - H() * 0.5 && y < p.top + p.len + H() * 0.2);
let reduce = false, acted = false, last = 0, B = [], bAt = -1e9, coarse = false, ff = 0;

/* one step of the clock towards the scroll position (called first in every frame by clock.js) */
export function nextY(y, target, now){
  const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60); last = now;   // a long gap (tab back) never jumps
  if (reduce || !acted || state.jump){ state.jump = false; return target; }
  const d = target - y;
  if (Math.abs(d) < 0.5 || (!inStory(y) && !inStory(target))){ ff = 0; return target; }
  if (now - bAt > 1500){ B = beats(); bAt = now; }
  const h = H();
  let near = 1; for (const b of B){ const k = Math.abs(y - b) / (h * DETENT); if (k < near) near = k; }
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
  const queue = (e, dy) => {                                                  // move the scroll, at most QUEUE screens ahead
    const t = scrollY + dy, y = state.y;
    if (!inStory(y) && !inStory(t)) return;                                   // plain page: the browser scrolls
    e.preventDefault();
    scrollTo(0, clamp(t, Math.max(0, y - H() * QUEUE), Math.min(maxY(), y + H() * QUEUE)));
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
    queue(e, Math.abs(k) < 1 ? k * H() : k);
  });

  // touch: after a fling ends, settle onto a beat if one is close
  if (coarse){
    let idle = 0, touching = false;
    addEventListener('touchstart', () => { touching = true; }, { passive: true });
    addEventListener('touchend', () => { touching = false; }, { passive: true });
    addEventListener('scroll', () => { clearTimeout(idle); idle = setTimeout(() => {
      if (touching || !inStory(scrollY)) return;
      const b = beats().reduce((best, y) => Math.abs(y - scrollY) < Math.abs(best - scrollY) ? y : best, Infinity);
      if (Math.abs(b - scrollY) < innerHeight * 0.18) scrollTo({ top: b, behavior: 'smooth' });
    }, 160); }, { passive: true });
  }
}
