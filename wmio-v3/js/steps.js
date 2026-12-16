import { tick } from './haptics.js';
import { onFrame } from './clock.js';
import { U, state, registerPin, measurePins, effScroll, pins } from './grid.js';

const VERBS = ['understood','imagined','designed','built','tuned','refined','delivered'];
const DEFS = [
  'The real problem behind your request, and what perfect looks like to you.',
  'Every way it could work, feel and look. We kept the best.',
  'Every screen, every flow, every colour, before any code.',
  'Clean, fast code that search engines can find, stress-tested to the limit, so it won’t break on you.',
  'Every vibration, every motion, every word, until it feels right in your customers’ hands.',
  'Until nothing is extra.',
  'Working, robust, yours.'
];

export function initSteps(){
  const sec = document.getElementById('how');
  if (!sec) return;
  const inner = sec.querySelector('.steps-in');
  const drum = document.getElementById('drum');
  const def = document.getElementById('stepDef');
  const idx = document.getElementById('stepIdx');
  const layers = [...sec.querySelectorAll('.card .ly')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('stepList').innerHTML = VERBS.map((v,i) => `<li>We ${v}: ${DEFS[i]}</li>`).join('');

  const N = VERBS.length, STEP = 360 / N;
  const faces = VERBS.map(v => { const f = document.createElement('div'); f.className = 'face'; f.textContent = v; drum.appendChild(f); return f; });
  let LH = 64;
  function placeFaces(){ LH = parseFloat(getComputedStyle(faces[0]).height) || 64; }

  const pin = registerPin(sec);
  state.beats.steps = () => Array.from({ length: VERBS.length }, (_, i) => pin.top + pin.len * i / (VERBS.length - 1));
  function align(){
    measurePins();
    // put the pinned content's top exactly on a dot row
    const effAtPin = effScroll(pin.top);
    const oy = (((state.originDocY - effAtPin) % U) + U) % U;
    inner.style.setProperty('--pin-top', (U * (innerWidth < 720 ? 5 : 8) + oy) + 'px');   // phones: less air on top so the card fits
    placeFaces();
  }
  addEventListener('resize', () => setTimeout(align, 120));
  document.fonts && document.fonts.ready.then(align);
  align();

  let v = 0, vel = 0, cur = -1;
  function setStep(n){
    if (n === cur) return;
    const first = cur === -1; cur = n;
    idx.textContent = String(n + 1).padStart(2, '0') + ' / 07';
    if (first){ def.textContent = DEFS[n]; }
    else { def.classList.add('out'); setTimeout(() => { def.textContent = DEFS[n]; def.classList.remove('out'); }, 160); tick(10);
      }
    layers.forEach((l, j) => l.classList.toggle('on', j === n));
  }
  let active = true;
  new IntersectionObserver(e => { active = e[0].isIntersecting; }).observe(sec);
  function frame(){
    const p = Math.min(1, Math.max(0, (state.y - pin.top) / (pin.len || 1)));
    const s = p * (N - 1);
    const base = Math.floor(s), fr = s - base;
    const snap = Math.min(1, Math.max(0, (fr - 0.5) / 0.4));
    const target = Math.min(N - 1, base + snap * snap * (3 - 2 * snap));
    if (!active){ v = target; vel = 0; setStep(Math.max(0, Math.min(N - 1, Math.round(v)))); return; }   // off screen: stay in step, draw nothing
    if (reduce){ v = Math.round(target); } else { vel += (target - v) * 0.18; vel *= 0.62; v += vel; }
    const R = LH * 1.05;
    faces.forEach((f, k) => {
      let ang = ((k - v) * STEP) % 360; if (ang > 180) ang -= 360; if (ang < -180) ang += 360;
      if (Math.abs(ang) >= 90){ f.style.opacity = 0; return; }
      const rad = ang * Math.PI / 180, c = Math.cos(rad);
      f.style.transform = `translateY(${(Math.sin(rad) * R).toFixed(2)}px) scaleY(${c.toFixed(3)})`;
      f.style.opacity = (0.16 + 0.84 * Math.pow(c, 10)).toFixed(3);
    });
    setStep(Math.max(0, Math.min(N - 1, Math.round(v))));
  }
  onFrame(frame, 10);
}
