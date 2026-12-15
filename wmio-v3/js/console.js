// Block 6: the console builds itself while the lines talk to the visitor.
// purpose → imagine (three rough layouts, two fade) → sketch (the real construction lines of this exact form)
// → build (glass fills the boxes on those lines) → refine (it turns to face you, glass becomes polished black,
// one light sweep) → "This one's ours." (the lines go, the form is live).
// The background dots get a job in each phase: see state.cs, read by main.js.
import { registerPin, measurePins, state } from './grid.js';
import { tick } from './haptics.js';

const K = 1.4, CW = 300 * K, CH = 380 * K;                  // the form is designed at 300 x 380, built at 1.4x
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
const NS = 'http://www.w3.org/2000/svg';

export function initConsole(){
  const sec = document.getElementById('console'); if (!sec) return;
  const pin = registerPin(sec); measurePins();
  const plane = sec.querySelector('.cs-plane'), stage = sec.querySelector('.cs-stage');
  const gh = sec.querySelector('.cs-ghosts'), cons = sec.querySelector('.cs-lines');
  const card = sec.querySelector('.cs-card'), glass = sec.querySelector('.cs-glass'), black = sec.querySelector('.cs-black');
  const ui = sec.querySelector('.cs-ui'), shine = sec.querySelector('.cs-shine'), lines = [...sec.querySelectorAll('.cs-l')];

  const el = (t, a, par) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); par.appendChild(e); return e; };
  // imagine: three rough layouts (hand-drawn wobble); two fade, the first is kept
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  const wob = (x, y, w, h, j) => { const r = () => rnd() * j; x *= K; y *= K; w *= K; h *= K;
    return `M${x + r()} ${y + r()} L${x + w + r()} ${y + r()} L${x + w + r()} ${y + h + r()} L${x + r()} ${y + h + r()} Z`; };
  const G = [[[24, 30, 200, 14], [24, 60, 252, 90], [24, 170, 120, 110], [156, 170, 120, 110], [24, 300, 252, 40]],
             [[24, 30, 150, 14], [24, 60, 252, 40], [24, 110, 252, 40], [24, 160, 252, 40], [24, 250, 120, 40]],
             [[24, 30, 252, 14], [24, 80, 252, 72], [24, 162, 252, 74], [24, 240, 252, 34], [24, 281, 252, 34], [24, 326, 252, 37]]]
    .map(lay => { const g = el('g', {}, gh); lay.forEach(r => el('path', { d: wob(...r, 7) }, g)); return g; });
  // sketch: the exact construction of the form below: 6 columns, 24px margins (pink), baselines, then every box
  const C = [];
  const line = (x1, y1, x2, y2, c, w, da) => { const p = el('line', { x1: x1 * K, y1: y1 * K, x2: x2 * K, y2: y2 * K, stroke: c, 'stroke-width': w, 'stroke-dasharray': da || '' }, cons); C.push({ p, L: Math.hypot(x2 - x1, y2 - y1) * K }); };
  const rect = (x, y, w, h, r) => { const p = el('rect', { x: x * K, y: y * K, width: w * K, height: h * K, rx: r * K, stroke: '#E6ECE9', 'stroke-width': 1.2 }, cons); C.push({ p, L: 2 * (w + h) * K }); };
  const txt = (x, y, t) => { const e = el('text', { x: x * K, y: y * K, fill: '#8EA6A3', 'font-size': 11, 'font-family': 'JetBrains Mono, monospace' }, cons); e.textContent = t; C.push({ p: e, t: true }); };
  for (let i = 0; i <= 6; i++) line(24 + i * 42, -30, 24 + i * 42, 410, 'rgba(142,166,163,.4)', .8, '3 4');
  [22, 42, 80, 152, 162, 236, 240, 274, 281, 315, 326, 363].forEach(y => line(-30, y, 330, y, 'rgba(142,166,163,.3)', .8));
  line(0, -30, 0, 410, '#ECB6C6', .9); line(300, -30, 300, 410, '#ECB6C6', .9);
  txt(4, -14, '24'); txt(278, -14, '24'); txt(306, 120, '8');
  rect(0, 0, 300, 380, 20); rect(24, 80, 252, 72, 10); rect(24, 162, 252, 74, 8); rect(24, 240, 252, 34, 10); rect(24, 281, 252, 34, 10); rect(24, 326, 252, 37, 10);
  C.forEach(c => { if (!c.t){ c.p.style.strokeDasharray = c.L; c.p.style.strokeDashoffset = c.L; } else c.p.style.opacity = 0; });

  /* the form itself */
  const form = sec.querySelector('.cs-form');
  form.querySelectorAll('.cs-ck').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); tick(8); }));
  form.addEventListener('submit', e => { e.preventDefault();
    const story = form.querySelector('textarea').value.trim(), who = form.querySelector('.cs-who').value.trim();
    const msg = form.querySelector('.cs-msg');
    if (!story){ msg.textContent = 'Tell us a little first.'; form.querySelector('textarea').focus(); tick(20); return; }
    if (!who){ msg.textContent = 'Add your WhatsApp or email so we can answer.'; form.querySelector('.cs-who').focus(); tick(20); return; }
    msg.textContent = ''; tick(14);
    sec.dispatchEvent(new CustomEvent('console:send', { bubbles: true }));   // the next block takes it from here
  });
  form.querySelectorAll('textarea, input').forEach(i => i.addEventListener('input', () => { form.querySelector('.cs-msg').textContent = ''; }));

  let W = 0, H = 0, active = false, lastLine = -1;
  new IntersectionObserver(e => { active = e[0].isIntersecting; if (!active) state.cs = null; }).observe(sec);

  function frame(){
    requestAnimationFrame(frame);
    if (!active) return;
    W = innerWidth; H = innerHeight;
    const mob = W < 720;
    const k = mob ? Math.min(1, (W - 32) / CW, (H - 230) / CH) : Math.min(1.1, (H - 150) / CH, (W * 0.5) / CW);
    stage.style.setProperty('--k', k.toFixed(4));
    const p = clamp((scrollY - pin.top) / Math.max(1, pin.len));
    const im = seg(p, .1, .26), keep = seg(p, .2, .3), sk = seg(p, .3, .5), bu = seg(p, .5, .64), ta = seg(p, .64, .78), tu = seg(p, .62, .76), sh = seg(p, .76, .86), off = seg(p, .7, .82);
    G.forEach((g, i) => { g.style.opacity = im * (i === 2 ? 1 : 1 - keep) * (1 - seg(p, .38, .48)); });
    C.forEach((c, i) => { const t = clamp(sk * 1.6 - i / C.length * 0.6);
      if (c.t) c.p.style.opacity = t * (1 - off); else { c.p.style.strokeDashoffset = c.L * (1 - t); c.p.style.opacity = 1 - off; } });
    card.style.opacity = bu; glass.style.opacity = 1 - ta; black.style.opacity = ta; ui.style.opacity = seg(p, .56, .66);
    shine.style.left = (-60 + 190 * sh) + '%';
    plane.style.transform = `translate(-50%,-50%) scale(${k}) rotateX(${52 * (1 - tu)}deg) rotateZ(${-30 * (1 - tu)}deg) scale(${0.86 + 0.14 * tu})`;
    const idx = p < .1 ? 0 : p < .3 ? 1 : p < .5 ? 2 : p < .64 ? 3 : p < .86 ? 4 : 5;
    if (idx !== lastLine){ lines.forEach((l, i) => l.classList.toggle('on', i === idx)); if (lastLine >= 0) tick(idx === 5 ? 14 : 6); lastLine = idx; }
    const live = p > .86; form.classList.toggle('live', live);
    // what the background dots need: the card's box on screen and the phase of the build
    const r = card.getBoundingClientRect(), cols = [];
    for (let i = 0; i <= 6; i++) cols.push(r.left + (r.width * (24 + i * 42) / 300));
    state.cs = { im: im * (1 - sk), sk: sk * (1 - off), bu: bu * (1 - ta * 0.5), pol: ta, rect: [r.left, r.top, r.right, r.bottom], cols,
      rows: [80, 152, 162, 236, 240, 274, 281, 315, 326, 363].map(y => r.top + r.height * y / 380) };
  }
  requestAnimationFrame(frame);
}
