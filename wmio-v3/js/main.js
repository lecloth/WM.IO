import { tick } from './haptics.js';
import { state, effScroll, measurePins } from './grid.js';
import { initSteps } from './steps.js';
import { form, initForm, formProgress, assign } from './shapes.js';

/* ---------- the dot field: printed on a 16px grid, scrolls with the page ---------- */
const cv = document.getElementById('field');
const ctx = cv.getContext('2d', { alpha: false });
const U = 16, BG = '#0F2A2E', BASE = [90,128,128], TOUCH = [236,182,198], INK = [230,236,233];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const hero = document.getElementById('hero');
const wrap = hero.querySelector('.wrap');
const quietEls = [...document.querySelectorAll('[data-quiet]')];   // anything the dots go quiet behind

let W = 0, H = 0, DPR = 1, cols = 0, rows = 0;
let dx, dy, vx, vy, hh;                          // per-dot offset, velocity, heat
let originX = 0, originDocY = 0;                 // grid anchored to the content's left edge and the headline's top
const ptr = { x: -1e4, y: -1e4, a: 0, on: false };
const rips = [];
let heroVisible = true, lastAct = performance.now();
const t0 = performance.now();

function measure(){
  const r = wrap.getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(wrap).paddingLeft) || 0;
  originX = r.left + pad;
  originDocY = wrap.querySelector('h1').getBoundingClientRect().top + scrollY;
  state.originDocY = originDocY;
  measurePins();
}
function resize(){
  DPR = Math.min(devicePixelRatio || 1, 2);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  cols = Math.ceil(W / U) + 2; rows = Math.ceil(H / U) + 2;
  const n = cols * rows;
  dx = new Float32Array(n); dy = new Float32Array(n);
  vx = new Float32Array(n); vy = new Float32Array(n); hh = new Float32Array(n);
  measure();
}
initForm();
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 100); });
resize();
document.fonts && document.fonts.ready.then(measure);

new IntersectionObserver(e => { heroVisible = e[0].isIntersecting; }).observe(hero);

function quietRects(){
  const out = [];
  for (const el of quietEls){ const c = el.getBoundingClientRect();
    if (c.bottom < -24 || c.top > H + 24 || c.width === 0) continue;
    out.push(c.left - 24, c.top - 24, c.right + 24, c.bottom + 24); }
  return out;
}
function inQuiet(q, x, y){ for (let n = 0; n < q.length; n += 4) if (x > q[n] && x < q[n+2] && y > q[n+1] && y < q[n+3]) return true; return false; }

/* pointer + touch */
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; lastAct = performance.now(); }, { passive: true });
addEventListener('pointerdown', e => {
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; lastAct = performance.now();
  if (!reduce) rips.push({ x: e.clientX, y: e.clientY, r: 0 });
  if (!e.target.closest('a,button,input,textarea,select,label')) tick(8);
}, { passive: true });
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ptr.on = false; }, { passive: true });
addEventListener('pointercancel', () => { ptr.on = false; }, { passive: true });
document.addEventListener('mouseout', e => { if (!e.relatedTarget) ptr.on = false; });
addEventListener('blur', () => { ptr.on = false; });

/* buttons and links: a firmer tick */
document.querySelectorAll('.btn, .bar a').forEach(a => a.addEventListener('pointerdown', () => tick(12), { passive: true }));

const BUCKETS = 6;
function frame(now){
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const t = (now - t0) / 1000;
  const ox = ((originX % U) + U) % U;
  const es = effScroll();
  const oy = (((originDocY - es) % U) + U) % U;

  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  ptr.a += ((ptr.on ? 1 : 0) - ptr.a) * 0.08;

  if (!reduce && heroVisible && now - lastAct > 6000 && rips.length === 0){
    rips.push({ x: W * (0.55 + Math.random() * 0.35), y: H * (0.15 + Math.random() * 0.4), r: 0 });
    lastAct = now;
  }
  const RM = Math.max(W, H) * 1.1;
  for (let i = rips.length - 1; i >= 0; i--){ rips[i].r += 6; if (rips[i].r > RM) rips.splice(i, 1); }

  const q = quietRects();
  const br = reduce ? 1 : 0.88 + 0.12 * Math.sin(t * 0.9);
  const paths = Array.from({ length: BUCKETS }, () => new Path2D());
  const quiet = new Path2D();
  const hot = [];
  const R = 110, R2 = R * R;

  /* block 3: dots gathering into a shape */
  const fp = formProgress(H);
  let fd = 1, z = 1, zf = 1; const fpaths = fp > 0 ? Array.from({ length: BUCKETS }, () => new Path2D()) : null;
  if (fp > 0){ assign(W, H, cols, rows, ox, oy, U);
    fd = 1 - 0.85 * Math.min(1, fp * 1.6);
    if (fp > 0.78){ const u = (fp - 0.78) / 0.22; z = 1 + u * u * 4; zf = Math.max(0, 1 - (z - 1) / 3.2); } }
  const [AX, AY] = form.apex;

  for (let j = 0; j < rows; j++){
    const by = oy + (j - 1) * U, gy = by + es;
    for (let i = 0; i < cols; i++){
      const k = j * cols + i;
      let bx = ox + (i - 1) * U, by2 = by, e = -1;
      if (fpaths && form.mv[k]){
        const u = Math.min(1, Math.max(0, (fp - form.del[k]) / 0.5)); e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        const TX = AX + (form.tx[k] - AX) * z, TY = AY + (form.ty[k] - AY) * z;
        bx += (TX - bx) * e; by2 += (TY - by2) * e;
      }
      const x = bx + dx[k], y = by2 + dy[k];
      let fx = -dx[k] * 0.06, fy = -dy[k] * 0.06, heat = 0;
      if (ptr.a > 0.01){
        const ddx = x - ptr.x, ddy = y - ptr.y, d2 = ddx * ddx + ddy * ddy;
        if (d2 < R2){ const d = Math.sqrt(d2) || 1, s = 1 - d / R;
          fx += ddx / d * s * s * 5 * ptr.a; fy += ddy / d * s * s * 5 * ptr.a; heat = s * ptr.a; }
      }
      for (const rp of rips){
        const qx = bx - rp.x, qy = by2 - rp.y, dd = Math.hypot(qx, qy) || 1, w = Math.abs(dd - rp.r);
        if (w < 30){ const s = (1 - w / 30) * (1 - rp.r / RM); fx += qx / dd * s * 6; fy += qy / dd * s * 6; if (s > heat) heat = s; }
      }
      if (!reduce){ vx[k] = (vx[k] + fx) * 0.78; vy[k] = (vy[k] + fy) * 0.78; dx[k] += vx[k]; dy[k] += vy[k]; }
      hh[k] += (heat - hh[k]) * 0.15;

      const wv = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(bx * 0.011 + gy * 0.017 - t * 1.1) * Math.sin(gy * 0.009 + t * 0.55);
      if (e >= 0){
        const tw = reduce ? 0 : 0.14 * Math.sin(form.fl[k] + t * 7) * (e > 0 && e < 1 ? 1 : 0.4);
        const b = Math.min(BUCKETS - 1, Math.max(0, Math.floor(e * (0.88 + tw) * BUCKETS)));
        const rad = 0.8 + (b / (BUCKETS - 1)) * 0.7;
        fpaths[b].moveTo(x + rad, y); fpaths[b].arc(x, y, rad, 0, 6.283); continue;
      }
      const inQ = q.length > 0 && inQuiet(q, x, y);
      const h = hh[k];
      if (h > 0.02){ hot.push(x, y, wv, h, inQ ? 1 : 0); continue; }
      if (inQ){ quiet.moveTo(x + 0.7, y); quiet.arc(x, y, 0.7, 0, 6.283); continue; }
      const b = Math.min(BUCKETS - 1, Math.floor(wv * BUCKETS));
      const rad = 0.6 + (b / (BUCKETS - 1)) * 0.9;
      paths[b].moveTo(x + rad, y); paths[b].arc(x, y, rad, 0, 6.283);
    }
  }
  for (let b = 0; b < BUCKETS; b++){
    ctx.fillStyle = `rgba(${BASE[0]},${BASE[1]},${BASE[2]},${((0.14 + (b / (BUCKETS - 1)) * 0.4) * br * fd).toFixed(3)})`;
    ctx.fill(paths[b]);
  }
  ctx.fillStyle = `rgba(${BASE[0]},${BASE[1]},${BASE[2]},${(0.08 * fd).toFixed(3)})`; ctx.fill(quiet);
  if (fpaths){
    for (let b = 0; b < BUCKETS; b++){ const f = b / (BUCKETS - 1), c = BASE.map((v, i) => Math.round(v + (INK[i] - v) * f));
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${((0.45 + 0.55 * f) * zf).toFixed(3)})`; ctx.fill(fpaths[b]); }
    if (fp > 0.6){ const g = Math.min(1, (fp - 0.6) / 0.4), rr = 1.5 + g * 3 + (z - 1) * 4;
      const hg = ctx.createRadialGradient(AX, AY, 0, AX, AY, rr * 8);
      hg.addColorStop(0, `rgba(230,236,233,${(0.22 * g).toFixed(3)})`); hg.addColorStop(1, 'rgba(230,236,233,0)');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(AX, AY, rr * 8, 0, 6.283); ctx.fill();
      ctx.fillStyle = `rgba(230,236,233,${(0.9 * g).toFixed(3)})`; ctx.beginPath(); ctx.arc(AX, AY, rr, 0, 6.283); ctx.fill(); }
  }
  for (let n = 0; n < hot.length; n += 5){
    const x = hot[n], y = hot[n + 1], wv = hot[n + 2], h = hot[n + 3], inQ = hot[n + 4];
    let a = (0.14 + wv * 0.4) * br + h * 0.6; if (inQ) a *= 0.3 + h * 0.4;
    const c = BASE.map((v, i) => Math.round(v + (TOUCH[i] - v) * h));
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${Math.min(a, 1).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, 0.6 + wv * 0.9 + h * 2.2, 0, 6.283); ctx.fill();
  }
}
requestAnimationFrame(frame);
initSteps();
