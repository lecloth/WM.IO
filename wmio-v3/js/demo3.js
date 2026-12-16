// Hallway frame 3: drag across a generic AI-made page and it turns into a clean, fast one.
import { tick } from './haptics.js';

export function initDemo3(){
  const el = document.querySelector('.pop.d3'); if (!el) return;
  const $ = s => el.querySelector(s), sl = $('.sl'), good = $('.good'), hd = $('.sl-h');
  let lastStep = -1;
  function set(f){
    f = Math.max(0, Math.min(1, f)); const p = (1 - f) * 100;
    good.style.clipPath = `inset(0 0 0 ${p}%)`; hd.style.left = p + '%';
    const L = (a, b) => a + (b - a) * f;
    $('.m1').textContent = L(6.8, 0.9).toFixed(1) + ' s'; $('.m2').textContent = Math.round(L(41, 98));
    $('.m3').textContent = Math.round(L(52, 100)) + '%';
    $('.m4').textContent = f < .25 ? 'a robot' : f < .6 ? 'half a robot' : f < .9 ? 'almost you' : 'you';
    const step = Math.round(f * 10); if (step !== lastStep){ if (lastStep >= 0) tick(5); lastStep = step; }
  }
  let drag = false;
  const pos = e => { const r = sl.getBoundingClientRect(); return 1 - (e.clientX - r.left) / r.width; };
  sl.addEventListener('pointerdown', e => { drag = true; sl.setPointerCapture(e.pointerId); set(pos(e)); });
  // with a mouse the split follows the cursor (once the frame is out in front of you); on touch, drag it
  sl.addEventListener('pointermove', e => { if (drag || (e.pointerType === 'mouse' && el.classList.contains('on'))) set(pos(e)); });
  sl.addEventListener('pointerup', () => { drag = false; });
  sl.addEventListener('pointercancel', () => { drag = false; });
  el.reset = () => { lastStep = -1; set(0.5); };
  el.reset();
}
