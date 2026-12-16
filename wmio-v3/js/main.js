import { tick } from './haptics.js';
import { initBar } from './bar.js';
import { state, effScroll, measurePins } from './grid.js';
import { initSteps } from './steps.js';
import { initHall } from './hall.js';
import { initConsole } from './console.js';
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
const rips = [], pulses = [];
let lastLockTick = 0;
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
  W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;   // the canvas box (no scrollbar), so it lines up with the page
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
  if (document.hidden || state.hallCover) return;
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
  /* the hallway exit: the live dots sit exactly on the rendered dots seen through the opening (big, close), take over
     as the render fades, then settle back into the 16px field while some of them pull together into "Your turn." */
  const ex = state.exit; let bA = 0, xg = null, i0 = 0, j0 = 0;
  if (ex && scrollY >= ex.start - 2){
    const s = Math.min(1, Math.max(0, (scrollY - ex.end) / (H * 0.55)));
    bA = 1 - (s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2);
    if (bA > 0.001){ xg = ex.geo(); i0 = Math.round((W / 2 - ox) / U) + 1; j0 = Math.round((H / 2 - oy) / U) + 1; } else bA = 0;
  }
  const R = 110 * (1 + 0.8 * bA), R2 = R * R;
  const BC = xg ? BASE.map((v, i) => Math.round(v + (xg.col[i] - v) * bA)) : BASE;
  let locks = 0;

  /* block 3: dots gathering into a shape */
  const fp = formProgress(H);
  let fd = 1, z = 1, zf = 1; const fpaths = fp > 0 ? Array.from({ length: BUCKETS }, () => new Path2D()) : null, trail = fp > 0 ? new Path2D() : null;
  if (fp > 0){ assign(W, H, cols, rows, ox, oy, U);
    fd = form.id === 'turn' ? 1 - 0.55 * Math.min(1, Math.max(0, (fp - 0.15) * 1.6)) : 1 - 0.85 * Math.min(1, fp * 1.6);
  }
  const turn = form.id === 'turn';
  const [AX, AY] = form.apex;
  /* block 6: while the console builds, the dots work: drift (imagine), snap to its columns and baselines (sketch),
     get pulled into its edges and dissolve (build), then calm down around the finished form (refine) */
  const cs = state.cs, csDim = cs ? 1 - 0.6 * cs.pol : 1, lit = cs ? new Path2D() : null;
  if (cs) fd *= csDim;

  for (let j = 0; j < rows; j++){
    const by = oy + (j - 1) * U, gy = by + es;
    for (let i = 0; i < cols; i++){
      const k = j * cols + i;
      let bx = ox + (i - 1) * U, by2 = by, e = -1;
      if (xg){ const a = i - i0, c = j - j0, h = xg.h, zz = h[6] * a + h[7] * c + h[8];
        bx += (xg.ox + (h[0] * a + h[1] * c + h[2]) / zz * xg.iw - bx) * bA;
        by2 += (xg.oy + (h[3] * a + h[4] * c + h[5]) / zz * xg.ih - by2) * bA; }
      if (fpaths && form.mv[k]){
        const u = Math.min(1, Math.max(0, (fp - form.del[k]) / 0.5));
        // the turn line springs: each dot runs a touch past its spot and lands; the triangle's dots leave at once and glide in
        e = turn ? 1 + 2.5 * Math.pow(u - 1, 3) + 1.5 * Math.pow(u - 1, 2) : 1 - Math.pow(1 - u, 3);
        const TX = AX + (form.tx[k] - AX) * z, TY = AY + (form.ty[k] - AY) * z;
        bx += (TX - bx) * e; by2 += (TY - by2) * e;
        if (turn && form.lk){ if (u >= 1){ if (!form.lk[k]){ form.lk[k] = 1; locks++; if (!reduce && ((k * 2654435761) % 100) < 5) pulses.push({ x: TX, y: TY, a: 1 }); } } else form.lk[k] = 0; }
      }
      let x = bx + dx[k], y = by2 + dy[k];
      if (e >= 0 && form.px){   // a dot on its way leaves a short streak behind it, longer the faster you scroll
        const qx = form.px[k], qy = form.py[k];
        if (!reduce && e > 0.02 && e < 0.98 && qx === qx){ const tx = qx - x, ty = qy - y, L = Math.hypot(tx, ty);
          if (L > 0.6){ const m = Math.min(L * 3, 40) / L; trail.moveTo(x, y); trail.lineTo(x + tx * m, y + ty * m); } }
        form.px[k] = x; form.py[k] = y; }
      if (cs){
        if (cs.im > 0.01){ x += Math.sin(t * 0.9 + k * 0.37) * 4 * cs.im; y += Math.cos(t * 0.7 + k * 0.61) * 4 * cs.im; }
        let on = 0;
        if (cs.sk > 0.01){
          let bd = 1e9, cx = 0; for (const c of cs.cols){ const d = Math.abs(x - c); if (d < bd){ bd = d; cx = c; } }
          if (bd < 8){ x += (cx - x) * cs.sk; on = cs.sk; }
          else if (x > cs.rect[0] - 80 && x < cs.rect[2] + 80){ let rd = 1e9, ry = 0; for (const r of cs.rows){ const d = Math.abs(y - r); if (d < rd){ rd = d; ry = r; } }
            if (rd < 8){ y += (ry - y) * cs.sk; on = cs.sk * 0.7; } }
        }
        if (cs.bu > 0.01){ const [l, tp, r, b] = cs.rect, px = Math.max(l, Math.min(r, x)), py = Math.max(tp, Math.min(b, y)), dd = Math.hypot(x - px, y - py);
          if (dd < 90){ const s2 = cs.bu * (1 - dd / 90); x += (px - x) * s2; y += (py - y) * s2; if (s2 > ((k * 2654435761) % 1000) / 1000 * 0.9) continue; } }
        if (on > 0.05){ lit.moveTo(x + 1.1, y); lit.arc(x, y, 1.1, 0, 6.283); continue; }
      }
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
      if (e >= 0 && !(xg && e < 0.5)){          // at the hallway exit a dot only turns into a letter dot half-way there
        const tw = reduce ? 0 : 0.14 * Math.sin(form.fl[k] + t * 7) * (e > 0 && e < 1 ? 1 : 0.4);
        let b = Math.min(BUCKETS - 1, Math.max(0, Math.floor(e * (0.88 + tw) * BUCKETS)));
        if (form.dim && form.dim[k]) b = Math.min(b, 2);          // the opening's grid stays a quieter teal, as in the render
        let rad = 0.8 + (b / (BUCKETS - 1)) * 0.7;
        if (xg && e < 1){ const m = Math.max(0, e); rad = rad * m + xg.r * bA * (1 - m); }
        fpaths[b].moveTo(x + rad, y); fpaths[b].arc(x, y, rad, 0, 6.283); continue;
      }
      const inQ = q.length > 0 && inQuiet(q, x, y);
      const h = hh[k];
      if (h > 0.02){ hot.push(x, y, wv, h, inQ ? 1 : 0); continue; }
      if (inQ){ quiet.moveTo(x + 0.7, y); quiet.arc(x, y, 0.7, 0, 6.283); continue; }
      const b = Math.min(BUCKETS - 1, Math.floor(wv * BUCKETS));
      let rad = 0.6 + (b / (BUCKETS - 1)) * 0.9;
      if (xg) rad = rad * (1 - bA) + xg.r * (0.9 + 0.1 * b / (BUCKETS - 1)) * bA;
      paths[b].moveTo(x + rad, y); paths[b].arc(x, y, rad, 0, 6.283);
    }
  }
  for (let b = 0; b < BUCKETS; b++){
    const al = (0.14 + (b / (BUCKETS - 1)) * 0.4) * br * (1 - bA) + (0.88 + 0.12 * b / (BUCKETS - 1)) * bA;
    ctx.fillStyle = `rgba(${BC[0]},${BC[1]},${BC[2]},${(al * fd).toFixed(3)})`;
    ctx.fill(paths[b]);
  }
  ctx.fillStyle = `rgba(${BASE[0]},${BASE[1]},${BASE[2]},${(0.08 * fd).toFixed(3)})`; ctx.fill(quiet);
  if (lit){ ctx.fillStyle = `rgba(230,236,233,${(0.62 * Math.max(cs.sk, 0.2)).toFixed(3)})`; ctx.fill(lit); }
  if (trail){ ctx.strokeStyle = `rgba(${INK[0]},${INK[1]},${INK[2]},${(0.22 * zf).toFixed(3)})`; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.stroke(trail); }
  if (fpaths){
    for (let b = 0; b < BUCKETS; b++){ const f = b / (BUCKETS - 1), c = BASE.map((v, i) => Math.round(v + (INK[i] - v) * f));
      ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${((0.45 + 0.55 * f) * zf).toFixed(3)})`; ctx.fill(fpaths[b]); }
  }
  for (let n = 0; n < hot.length; n += 5){
    const x = hot[n], y = hot[n + 1], wv = hot[n + 2], h = hot[n + 3], inQ = hot[n + 4];
    let a = (0.14 + wv * 0.4) * br + h * 0.6; if (inQ) a *= 0.3 + h * 0.4;
    if (bA) a = a * (1 - bA) + (0.85 + h * 0.15) * bA;
    const c = BC.map((v, i) => Math.round(v + (TOUCH[i] - v) * h));
    ctx.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${Math.min(a * (bA ? fd : 1), 1).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, (0.6 + wv * 0.9) * (1 - bA) + (xg ? xg.r * bA : 0) + h * 2.2 * (1 + bA), 0, 6.283); ctx.fill();
  }
  /* "Your turn." landing: a few dots ring pink as they lock in; on Android, light ticks while it fills */
  if (locks && now - lastLockTick > 110){ lastLockTick = now; tick(4); }
  for (let n = pulses.length - 1; n >= 0; n--){ const p = pulses[n]; p.a -= 0.035; if (p.a <= 0){ pulses.splice(n, 1); continue; }
    ctx.strokeStyle = `rgba(${TOUCH[0]},${TOUCH[1]},${TOUCH[2]},${(p.a * 0.8).toFixed(3)})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x + 0.0, p.y, (1 - p.a) * 11 + 2, 0, 6.283); ctx.stroke(); }
}
requestAnimationFrame(frame);
initBar();
initSteps();
initHall();
initConsole();
