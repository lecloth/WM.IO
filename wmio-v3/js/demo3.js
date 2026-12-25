// The third sign, on the office block: drag across a generic AI-made page and it turns into a clean, fast one.
import { tick } from './haptics.js';

export function initDemo3(){
  const el = document.querySelector('.pop.d3'); if (!el) return;
  const $ = s => el.querySelector(s), sl = $('.sl'), good = $('.good'), hd = $('.sl-h');
  let at = 0.5, to = 0.5, lastStep = -1, raf = 0, shown = 0;
  function set(f){
    at = f; const p = (1 - f) * 100, L = (a, b) => a + (b - a) * f;
    good.style.clipPath = `inset(0 0 0 ${p}%)`; good.style.setProperty('--f', f.toFixed(3)); hd.style.left = p + '%';
    $('.m1').textContent = L(6.8, 0.9).toFixed(1) + ' s'; $('.m2').textContent = Math.round(L(41, 98));
    $('.m4').textContent = f < .25 ? 'a robot' : f < .6 ? 'half a robot' : f < .9 ? 'almost you' : 'you';
    const step = Math.round(f * 10); if (step !== lastStep){ if (lastStep >= 0) tick(5); lastStep = step; }
  }
  // the split glides to where you point, it never jumps
  const glide = () => { const d = to - at; if (Math.abs(d) < 0.0008){ set(to); raf = 0; return; } set(at + d * 0.2); raf = requestAnimationFrame(glide); };
  const move = f => { clearTimeout(shown); to = Math.max(0, Math.min(1, f)); if (!raf) raf = requestAnimationFrame(glide); };
  // where the pointer is on the sign, which hangs at a slight angle: offsetX is measured on the sign itself, not on the screen
  const pos = e => 1 - e.offsetX / sl.clientWidth;
  let drag = false;
  sl.addEventListener('pointerdown', e => { drag = true; sl.classList.add('drag'); try { sl.setPointerCapture(e.pointerId); } catch (x) {} move(pos(e)); });
  // with a mouse the split follows the cursor (once you're standing in front of it); on touch, drag it
  sl.addEventListener('pointermove', e => { if (drag || (e.pointerType === 'mouse' && el.classList.contains('on'))) move(pos(e)); });
  const up = () => { drag = false; sl.classList.remove('drag'); }; sl.addEventListener('pointerup', up); sl.addEventListener('pointercancel', up);
  // as you stop in front of it, it moves once by itself: it's a thing you can drag
  el.arrive = () => { if (at !== 0.5 || raf) return; const go = (f, ms) => { shown = setTimeout(() => { to = f; if (!raf) raf = requestAnimationFrame(glide); if (f < 0.5) go(0.56, 620); }, ms); }; go(0.36, 700); };
  el.reset = () => { clearTimeout(shown); cancelAnimationFrame(raf); raf = 0; lastStep = -1; to = 0.5; set(0.5); };
  el.reset();
}
