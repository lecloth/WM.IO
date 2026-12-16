// Block 4: the hallway. A rendered walk scrubbed by scroll; the screens in the frames are
// live web layers pinned onto the render, and each one comes to you while the hall blurs.
// Wide screens get the 16:9 walk (assets/hall/), tall phones their own portrait walk (assets/hall-p/).
// It ends with the phone finale and a step through the opening, back into the live dot field.
import { registerPin, measurePins, state } from './grid.js';
import { tick } from './haptics.js';
import { initDemo1 } from './demo1.js';
import { initDemo2 } from './demo2.js';
import { initDemo3 } from './demo3.js';

const HOLD = 70;            // scroll units each screen holds you for (the walk is 1 unit per frame)
const FIN = 120;            // scroll units for the phone finale
const L = 26;               // hall length in the render (metres): the finale happens about 6 m before the opening
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

export async function initHall(){
  const sec = document.getElementById('hall'); if (!sec) return;
  const cv = document.getElementById('hallCv'), ctx = cv.getContext('2d');
  const pinEl = sec.querySelector('.hall-pin');
  const cards = [...sec.querySelectorAll('.pop')];
  initDemo1(); initDemo2(); initDemo3();
  // the 3D finale loads on its own: if it ever fails (a missing file, no WebGL), the rest of the site still runs
  let fin = null;
  try { const m = await import('./finale.js'); fin = m.initFinale(pinEl); } catch (e) { console.warn('finale off:', e.message); }
  const tall = innerHeight > innerWidth;
  // the full-quality render (assets/walk*) when it exists, else the preview (assets/hall*); portrait first on tall screens
  const tries = tall ? ['assets/walk-p/', 'assets/hall-p/', 'assets/walk/', sec.dataset.src] : ['assets/walk/', sec.dataset.src];
  let base = null, data = null;
  for (const t of tries){ try { const r = await fetch(t + 'screens.json'); if (!r.ok) continue; const d = await r.json(); if (!d.have || !d.have.length) continue; base = t; data = d; break; } catch (e) {} }
  if (!data) return;
  const EXT = data.ext || 'jpg', BAKED = !!data.baked;          // baked: the render already draws the screens in their frames
  const IA = data.w / data.h;                                     // the render's aspect
  state.hallGeo = data.end && data.strips ? { strips: data.strips, end: data.end, aspect: IA, draw: data.draw || null } : null;
  const N = data.frames, have = data.have;
  const imgs = new Map();
  let need = true;
  const load = f => { if (imgs.has(f)) return; const im = new Image(); im.decoding = 'async';
    im.onload = () => { need = true; }; im.src = base + 'f' + String(f).padStart(4, '0') + '.' + EXT; imgs.set(f, im); };
  have.forEach(load);

  /* the frame where each screen comes to you: the last moment it is fully in view */
  const popAt = data.screens.map(fr => {
    let best = 1;
    fr.forEach((q, k) => { const xs = [q[0], q[3], q[6], q[9]], ys = [q[1], q[4], q[7], q[10]];
      if (Math.min(q[2], q[5], q[8], q[11]) > 0 && Math.min(...xs) > 0.015 && Math.max(...xs) < 0.985 && Math.min(...ys) > 0.02 && Math.max(...ys) < 0.98) best = k + 1; });
    return best;
  });
  /* where the camera is at frame f (the same walk as the render script), to place the finale */
  const sm = t => t * t * (3 - 2 * t);
  const camY = f => { const t = (f - 1) / (N - 1); return -1.2 + (L + 2.7) * sm(clamp((t - 0.18) / 0.74)); };
  let finAt = N; for (let f = 1; f <= N; f++) if (camY(f) >= L - 6){ finAt = f; break; }
  // the last frames are still (the camera has stepped out and stopped): that's where the render hands over to the live dots
  let stopF = N; while (stopF > 1 && camY(stopF - 1) >= camY(N) - 1e-4) stopF--;

  /* timeline: walk frames, with a hold at each screen and at the finale */
  const stops = popAt.map((f, i) => ({ f, hold: i })); stops.push({ f: finAt, fin: true }); stops.sort((a, b) => a.f - b.f);
  const segs = []; let f0 = 1;
  stops.forEach(s => { segs.push({ walk: [f0, s.f] }); segs.push(s); f0 = s.f; });
  // after the phones: a quick dash out through the opening (sp: scroll per frame), then the still frames where the render hands over
  if (f0 < stopF) segs.push({ walk: [f0, stopF], sp: 0.3 });
  segs.push({ walk: [Math.max(f0, stopF), N] });
  const lenOf = g => g.walk ? (g.walk[1] - g.walk[0]) * (g.sp || 1) : g.fin ? FIN : HOLD;
  const units = segs.reduce((s, g) => s + lenOf(g), 0);
  sec.style.height = `calc(100svh + ${Math.round(units * 1.6)}svh)`;
  const pin = registerPin(sec); measurePins();

  let W = 0, H = 0, DPR = 1;
  function size(){ DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); need = true; }
  addEventListener('resize', size); size();

  const fit = () => { const s = Math.max(W / IA, H); return { s, iw: IA * s, ih: s, ox: (W - IA * s) / 2, oy: (H - s) / 2 }; };
  /* the dot field seen through the opening, published for main.js: the live dots take the exact spots of the
     rendered ones (a fitted plane-to-screen mapping, field.H: grid step (i, j) from the centre dot -> render 0..1) */
  if (data.field){ const F = data.field;
    state.exit = {
      get start(){ return pin.top + (units - (N - stopF)) / units * pin.len; },   // scroll where the hand-over starts
      get end(){ return pin.top + pin.len; },                                      // the render is gone
      geo(){ const g = fit(); return { h: F.H, iw: g.iw, ih: g.ih, ox: g.ox, oy: g.oy, r: F.r * g.iw, col: F.col }; }
    }; }
  const nearest = f => { let b = null, d = 1e9; for (const h of have){ const dd = Math.abs(h - f); const im = imgs.get(h);
    if (dd < d && im.complete && im.naturalWidth) { d = dd; b = h; } } return b; };

  function where(){
    const p = clamp((scrollY - pin.top) / Math.max(1, pin.len)); let u = p * units;
    for (const g of segs){ const len = lenOf(g);
      if (u <= len || g === segs[segs.length - 1]){
        if (g.walk) return { f: g.walk[0] + Math.min(u, len) / (g.sp || 1), pop: -1, pp: 0, fq: -1 };
        if (g.fin) return { f: g.f, pop: -1, pp: 0, fq: u / len };
        const t = u / HOLD, pp = t < .3 ? ease(t / .3) : t > .7 ? 1 - ease((t - .7) / .3) : 1;
        return { f: g.f, pop: g.hold, pp, fq: -1 }; }
      u -= len; }
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  function quad(i, f){                                           // screen corners at (fractional) frame f, in px
    const a = data.screens[i][Math.max(0, Math.floor(f) - 1)], b = data.screens[i][Math.min(N - 1, Math.ceil(f) - 1)], t = f % 1;
    const { iw, ih, ox, oy } = fit(); const o = [];
    for (const k of [9, 6, 3, 0]) o.push([ox + lerp(a[k], b[k], t) * iw, oy + lerp(a[k + 1], b[k + 1], t) * ih, Math.min(a[k + 2], b[k + 2])]);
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
  new IntersectionObserver(e => { active = e[0].isIntersecting; if (!active) fin && fin.update(0, W, H, true); }).observe(sec);

  function frame(){
    requestAnimationFrame(frame);
    if (!active){ state.hallCover = false; return; }
    const w = where(); if (!w) return;
    // the render fades in over the dot triangle at the start, and out into the live dots at the very end
    const fadeIn = clamp((scrollY - pin.top) / (H * 0.3)),     // starts as the pin starts, so the render lands exactly on the dot drawing
          fadeOut = clamp((N - w.f) / Math.max(1, N - stopF));
    const op = fadeIn * fadeOut; cv.style.opacity = op; state.hallCover = op >= 1;
    const fi = nearest(w.f);
    if (fi !== null && (need || fi !== frame.last)){ const im = imgs.get(fi), { iw, ih, ox, oy } = fit();
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(im, ox, oy, iw, ih); frame.last = fi; need = false; }
    const finBlur = w.fq >= 0 ? 0.55 * clamp(w.fq / 0.2) * (1 - clamp((w.fq - 0.85) / 0.15)) : 0;
    const blur = Math.max(w.pop >= 0 ? w.pp : 0, finBlur);
    cv.style.filter = blur > 0.01 ? `blur(${(blur * 14).toFixed(1)}px) brightness(${(1 - blur * 0.35).toFixed(3)})` : 'none';
    const cur = w.pop >= 0 ? w.pop : w.fq >= 0 ? 'fin' : -1;
    if (cur !== lastPop){
      if (cur === 'fin'){ tick(12); fin && fin.reset(); }
      else if (cur >= 0){ tick(12); const c = cards[cur]; if (c.reset) c.reset(); }
      lastPop = cur; }
    if (fin) fin.update(Math.max(0, w.fq), W, H, w.fq < 0);

    const mob = W < 720, bw = mob ? 400 : 960, bh = mob ? 720 : 600;
    const tw = mob ? W - 24 : Math.min(W * 0.62, 960, (H - 140) * 1.6), th = mob ? Math.min(H - 104, tw * 1.8) : tw / 1.6;
    const cy = mob ? 64 + (H - 64) / 2 : H / 2;
    const T = [[(W - tw) / 2, cy - th / 2], [(W + tw) / 2, cy - th / 2], [(W + tw) / 2, cy + th / 2], [(W - tw) / 2, cy + th / 2]];
    const built = clamp((w.f - 30) / 25);                         // screens light up once the hall around them is built
    cards.forEach((c, i) => {
      const q = quad(i, w.f), pp = i === w.pop ? ease(w.pp) : 0;
      const behind = q.some(v => v[2] <= 0.05);
      if ((behind || BAKED) && pp === 0){ c.style.visibility = 'hidden'; return; }   // in the wall, the render shows it
      c.style.visibility = 'visible';
      const d = q.map((v, k) => [lerp(v[0], T[k][0], pp), lerp(v[1], T[k][1], pp)]);
      c.classList.toggle('tall', mob); warp(c, bw, bh, d);
      c.style.opacity = BAKED ? '1' : (built * (0.75 + 0.25 * pp)).toFixed(3);
      c.classList.toggle('on', pp > 0.6);
      c.style.zIndex = pp > 0 ? 3 : 2;
    });
  }
  requestAnimationFrame(frame);
}
