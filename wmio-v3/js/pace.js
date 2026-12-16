// Pacing: every story beat gets seen. On a mouse wheel or trackpad, scrolling is smoothed and capped inside the story
// sections, and it slows down as it passes a beat (a screen popping out, the phones, "Your turn.", each console stage),
// so a hard flick can't skip what's being built. Outside the story, and with reduced motion, scrolling is left alone.
// On touch screens we never hijack the finger: the page settles gently onto the nearest beat when a fling ends.
import { state, pins } from './grid.js';
import { onFrame } from './clock.js';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export function beats(){ const out = []; for (const k in state.beats){ try { out.push(...state.beats[k]()); } catch (e) {} } return out.sort((a, b) => a - b); }

export function initPace(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  const H = () => innerHeight, max = () => document.documentElement.scrollHeight - innerHeight;
  const inStory = y => pins.some(p => y > p.top - H() * 0.5 && y < p.top + p.len + H() * 0.2);
  let target = scrollY, cur = scrollY, raf = 0, mine = false, B = [], bAt = 0;
  // a scroll we didn't cause (scrollbar drag, keys, a link): follow it
  addEventListener('scroll', () => { if (mine){ mine = false; return; } if (!raf){ target = cur = scrollY; } }, { passive: true });
  const scrollable = (el, dy) => { if (!(el instanceof Element)) return false; for (; el && el !== document.body; el = el.parentElement){ const s = getComputedStyle(el);
      if (/(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1){
        if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true; } } return false; };
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    if (scrollable(e.target, e.deltaY)) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? H() : 1);
    if (!inStory(scrollY) && !inStory(target + dy)) return;            // plain page: native scrolling
    e.preventDefault();
    if (!raf){ target = cur = scrollY; }
    // a flick can queue at most ~1.2 screens ahead, so letting go stops you near where you were looking
    target = clamp(target + dy, Math.max(0, cur - H() * 1.2), Math.min(max(), cur + H() * 1.2));
    raf = 1;                                                           // the clock moves the page first thing next frame
  }, { passive: false });
  onFrame(step, 0);
  function step(now){
    if (!raf) return;
    if (now - bAt > 1500){ B = beats(); bAt = now; }
    const h = H(); let d = target - cur;
    // the speed limit: ~1.3 screens a second in the story, slower within 0.4 screens of a beat (a soft detent)
    let near = 1; for (const b of B){ const k = Math.abs(cur - b) / (h * 0.4); if (k < near) near = k; }
    const vmax = h * 0.022 * (0.3 + 0.7 * near);
    const v = clamp(d * 0.14, -vmax, vmax);
    cur += Math.abs(d) < 0.5 ? d : v;
    mine = true; scrollTo(0, cur);
    raf = Math.abs(target - cur) > 0.5 ? 1 : 0;
  }

  // touch: after a fling ends, settle onto a beat if one is close
  if (matchMedia('(pointer: coarse)').matches){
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
