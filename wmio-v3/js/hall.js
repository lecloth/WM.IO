// Block 4: the hallway. A rendered walk scrubbed by scroll; the screens in the frames are
// live web layers pinned onto the render, and each one comes to you while the hall blurs.
import { registerPin, measurePins, state } from './grid.js';
import { tick } from './haptics.js';
import { initDemo1 } from './demo1.js';
import { initDemo2 } from './demo2.js';
import { initDemo3 } from './demo3.js';

const HOLD = 70;            // scroll units each screen holds you for (the walk is 1 unit per frame)
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

export async function initHall(){
  const sec = document.getElementById('hall'); if (!sec) return;
  const cv = document.getElementById('hallCv'), ctx = cv.getContext('2d');
  const cards = [...sec.querySelectorAll('.pop')];
  initDemo1(); initDemo2(); initDemo3();
  const base = sec.dataset.src;
  const data = await (await fetch(base + 'screens.json')).json();
  const N = data.frames, have = data.have;                       // frame numbers that exist on disk
  const imgs = new Map();
  let need = true;
  const load = f => { if (imgs.has(f)) return; const im = new Image(); im.decoding = 'async';
    im.onload = () => { need = true; }; im.src = base + 'f' + String(f).padStart(4, '0') + '.jpg'; imgs.set(f, im); };
  have.forEach(load);

  /* the frame where each screen comes to you: the last moment it is fully in view */
  const popAt = data.screens.map(fr => {
    let best = 1;
    fr.forEach((q, k) => { const xs = [q[0], q[3], q[6], q[9]], ys = [q[1], q[4], q[7], q[10]];
      if (Math.min(q[2], q[5], q[8], q[11]) > 0 && Math.min(...xs) > 0.015 && Math.max(...xs) < 0.985 && Math.min(...ys) > 0.02 && Math.max(...ys) < 0.98) best = k + 1; });
    return best;
  });
  /* timeline: walk frames, with a hold at each screen */
  const segs = []; let f0 = 1;
  popAt.map((f, i) => [f, i]).sort((a, b) => a[0] - b[0]).forEach(([f, i]) => { segs.push({ walk: [f0, f] }); segs.push({ hold: i, f }); f0 = f; });
  segs.push({ walk: [f0, N] });
  const units = segs.reduce((s, g) => s + (g.walk ? g.walk[1] - g.walk[0] : HOLD), 0);
  sec.style.height = `calc(100svh + ${Math.round(units * 1.6)}svh)`;
  const pin = registerPin(sec); measurePins();

  let W = 0, H = 0, DPR = 1;
  function size(){ DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); need = true; }
  addEventListener('resize', size); size();

  const fit = () => { const s = Math.max(W / 16, H / 9); return { s, ox: (W - 16 * s) / 2, oy: (H - 9 * s) / 2 }; };
  const nearest = f => { let b = null, d = 1e9; for (const h of have){ const dd = Math.abs(h - f); const im = imgs.get(h);
    if (dd < d && im.complete && im.naturalWidth) { d = dd; b = h; } } return b; };

  function where(){
    const p = clamp((scrollY - pin.top) / Math.max(1, pin.len)); let u = p * units;
    for (const g of segs){ const len = g.walk ? g.walk[1] - g.walk[0] : HOLD;
      if (u <= len || g === segs[segs.length - 1]){
        if (g.walk) return { f: g.walk[0] + Math.min(u, len), pop: -1, pp: 0, p };
        const t = u / HOLD, pp = t < .3 ? ease(t / .3) : t > .7 ? 1 - ease((t - .7) / .3) : 1;
        return { f: g.f, pop: g.hold, pp, p }; }
      u -= len; }
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  function quad(i, f){                                           // screen corners at (fractional) frame f, in px
    const a = data.screens[i][Math.max(0, Math.floor(f) - 1)], b = data.screens[i][Math.min(N - 1, Math.ceil(f) - 1)], t = f % 1;
    const { s, ox, oy } = fit(); const o = [];
    for (const k of [9, 6, 3, 0]) o.push([ox + lerp(a[k], b[k], t) * 16 * s, oy + lerp(a[k + 1], b[k + 1], t) * 9 * s, Math.min(a[k + 2], b[k + 2])]);
    return o;                                                    // order: top-left, top-right, bottom-right, bottom-left
  }
  function adj(m){ return [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]]; }
  function mul(a, b){ const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){ let s = 0; for (let k = 0; k < 3; k++) s += a[3*i+k] * b[3*k+j]; c[3*i+j] = s; } return c; }
  function basis(p){ const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
    const v = adj(m); const x = [v[0]*p[3][0]+v[1]*p[3][1]+v[2], v[3]*p[3][0]+v[4]*p[3][1]+v[5], v[6]*p[3][0]+v[7]*p[3][1]+v[8]];
    return mul(m, [x[0], 0, 0, 0, x[1], 0, 0, 0, x[2]]); }
  function warp(el, w, h, d){ let t = mul(basis(d), adj(basis([[0, 0], [w, 0], [w, h], [0, h]]))); t = t.map(x => x / t[8]);
    el.style.transform = `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`; }

  let lastPop = -1, active = false;
  new IntersectionObserver(e => { active = e[0].isIntersecting; }).observe(sec);

  function frame(){
    requestAnimationFrame(frame);
    if (!active){ state.hallCover = false; return; }
    const w = where(); if (!w) return;
    // fade the render in over the dot triangle at the start
    const fadeIn = clamp((scrollY - pin.top + H * 0.15) / (H * 0.3));
    cv.style.opacity = fadeIn; state.hallCover = fadeIn >= 1;
    const fi = nearest(w.f);
    if (fi !== null && (need || fi !== frame.last)){ const im = imgs.get(fi), { s, ox, oy } = fit();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(im, ox, oy, 16 * s, 9 * s); frame.last = fi; need = false; }
    const blur = w.pop >= 0 ? w.pp : 0;
    cv.style.filter = blur > 0.01 ? `blur(${(blur * 14).toFixed(1)}px) brightness(${(1 - blur * 0.35).toFixed(3)})` : 'none';
    if (w.pop !== lastPop){ if (w.pop >= 0){ tick(12); const c = cards[w.pop]; if (c.reset) c.reset(); } lastPop = w.pop; }

    const mob = W < 720, bw = mob ? 400 : 960, bh = mob ? 720 : 600;
    const tw = mob ? W - 24 : Math.min(W * 0.62, 960, (H - 140) * 1.6), th = mob ? Math.min(H - 104, tw * 1.8) : tw / 1.6;
    const cy = mob ? 64 + (H - 64) / 2 : H / 2;
    const T = [[(W - tw) / 2, cy - th / 2], [(W + tw) / 2, cy - th / 2], [(W + tw) / 2, cy + th / 2], [(W - tw) / 2, cy + th / 2]];
    const built = clamp((w.f - 30) / 25);                         // screens light up once the hall around them is built
    cards.forEach((c, i) => {
      const q = quad(i, w.f), pp = i === w.pop ? ease(w.pp) : 0;
      const behind = q.some(v => v[2] <= 0.05);
      if (behind && pp === 0){ c.style.visibility = 'hidden'; return; }
      c.style.visibility = 'visible';
      const d = q.map((v, k) => [lerp(v[0], T[k][0], pp), lerp(v[1], T[k][1], pp)]);
      c.classList.toggle('tall', mob); warp(c, bw, bh, d);
      c.style.opacity = (built * (0.75 + 0.25 * pp)).toFixed(3);
      c.classList.toggle('on', pp > 0.6);
      c.style.zIndex = pp > 0 ? 3 : 2;
    });
  }
  requestAnimationFrame(frame);
}
