import { tick } from './haptics.js';
import { initBar } from './bar.js';
import { initPace } from './pace.js';
import { state, effScroll, measurePins, docTop } from './grid.js';
import { initSteps, layoutSteps } from './steps.js';
import { initHall } from './hall.js';
import { initConsole } from './console.js';
import { onFrame, startClock, initStage } from './clock.js';
import { form, initForm, formProgress, assign } from './shapes.js';
import { op, initOpening, layoutOpening, startOpening, openingFrame, emptyRings } from './opening.js';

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
const rippled = new Set();   // the big reveals ripple once per visit: ear candy, not a drum
state.ripple = (x, y, id) => { if (reduce || (id && rippled.has(id))) return; if (id) rippled.add(id); if (rips.length < 6) rips.push({ x, y, r: 0 }); };
let csKey = '', csTg = null, csLast = -1;                      // block 6: which dot draws which point of each console drawing
let lastLockTick = 0;
let heroVisible = true, lastAct = performance.now();
const t0 = performance.now();

function measure(){
  const r = wrap.getBoundingClientRect();
  const pad = parseFloat(getComputedStyle(wrap).paddingLeft) || 0;
  originX = r.left + pad;
  originDocY = docTop(wrap.querySelector('h1'));
  state.originDocY = originDocY; state.originX = originX;
  measurePins();
  layoutSteps();
  layoutOpening(W, H, cols, originX, originDocY);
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
initOpening();
let rt; const later = () => { clearTimeout(rt); rt = setTimeout(resize, 100); }; addEventListener('resize', later);
resize();
// the page's scrollbar shows up after the first measure (and takes its width from the canvas) without a resize event:
// without this the browser squeezes the whole dot picture to fit
new ResizeObserver(() => { if (cv.clientWidth && cv.clientWidth !== W) later(); }).observe(cv);

new IntersectionObserver(e => { heroVisible = e[0].isIntersecting; }).observe(hero);

const qr = [];                                   // the quiet boxes on screen, refilled every frame
function quietRects(){
  qr.length = 0;
  for (const el of quietEls){ const c = el.getBoundingClientRect();
    if (c.bottom < -24 || c.top > H + 24 || c.width === 0) continue;
    qr.push(c.left - 24, c.top - 24, c.right + 24, c.bottom + 24); }
  return qr;
}
function inQuiet(q, x, y){ for (let n = 0; n < q.length; n += 4) if (x > q[n] && x < q[n+2] && y > q[n+1] && y < q[n+3]) return true; return false; }

/* pointer + touch */
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; lastAct = performance.now(); }, { passive: true });
addEventListener('pointerdown', e => {
  ptr.x = e.clientX; ptr.y = e.clientY; ptr.on = true; lastAct = performance.now(); op.tap = [e.clientX, e.clientY];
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
/* A frame allocates nothing: each group of dots that is filled together (the field's six brightness buckets, the quiet
   dots, the console's three kinds, the carried letters, the shape's six buckets) is a list of (x, y, radius) in a buffer
   kept between frames, drawn as one path on the canvas itself (cheaper than a Path2D, the same shapes), in the same
   order and colours as always. */
let cap = 0, PB, FB, CB, QB, KB, TB, HB, PA = null, PBk = null;
const pN = new Int32Array(BUCKETS), fN = new Int32Array(BUCKETS), cN = new Int32Array(3);
function buffers(n){ if (n <= cap) return; cap = n;
  PB = new Float64Array(BUCKETS * n * 3); FB = new Float64Array(BUCKETS * n * 3); CB = new Float64Array(3 * n * 3);
  QB = new Float64Array(n * 3); KB = new Float64Array(n * 3); TB = new Float64Array(n * 4); HB = new Float64Array(n * 5); }
function fillDots(buf, off, count){
  if (!count) return;
  ctx.beginPath();
  for (let i = off, e = off + count * 3; i < e; i += 3){ const x = buf[i], y = buf[i + 1], r = buf[i + 2]; ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.283); }
  ctx.fill();
}
// the shape's bucket colours and the streaks' colour never change: written once
const FSTY = Array.from({ length: BUCKETS }, (_, b) => { const f = b / (BUCKETS - 1), c = BASE.map((v, i) => Math.round(v + (INK[i] - v) * f));
  return `rgba(${c[0]},${c[1]},${c[2]},${((0.45 + 0.55 * f) * 1).toFixed(3)})`; });
const TSTY = `rgba(${INK[0]},${INK[1]},${INK[2]},${(0.22 * 1).toFixed(3)})`;
const BC = [0, 0, 0];
/* the opening's dots on their way between the grid and the mark: from the quiet field's ink to the letters' ink */
const OL = 10, OC = Array.from({ length: OL }, (_, b) => { const f = b / (OL - 1); return [...BASE.map((v, i) => Math.round(v + (INK[i] - v) * f)), 0.08 + 0.92 * Math.pow(f, 0.8)]; });
const OSTY = OC.map(c => `rgba(${c[0]},${c[1]},${c[2]},${c[3].toFixed(3)})`), oN = new Int32Array(OL); let OB = null;
function frame(now){
  if (document.hidden || state.hallCover) return;
  const t = (now - t0) / 1000;
  const ox = ((originX % U) + U) % U;
  const es = effScroll();
  const oy = (((originDocY - es) % U) + U) % U;

  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
  ptr.a += ((ptr.on ? 1 : 0) - ptr.a) * 0.08;

  if (!reduce && heroVisible && state.y < H * 0.3 && now - lastAct > 6000 && rips.length === 0){
    rips.push({ x: W * (0.55 + Math.random() * 0.35), y: H * (0.15 + Math.random() * 0.4), r: 0 });
    lastAct = now;
  }
  const RM = Math.max(W, H) * 1.1;
  for (let i = rips.length - 1; i >= 0; i--){ rips[i].r += 6; if (rips[i].r > RM) rips.splice(i, 1); }

  const q = quietRects();
  const br = reduce ? 1 : 0.88 + 0.12 * Math.sin(t * 0.9);
  const n = cols * rows; buffers(n);
  const S3 = cap * 3;
  pN.fill(0); fN.fill(0); cN.fill(0);
  let qN = 0, kN = 0, tN = 0, hN = 0;
  /* the hallway exit: the live dots sit exactly on the rendered dots seen through the opening (big, close), take over
     as the render fades, then settle back into the 16px field while some of them pull together into "Your turn." */
  const ex = state.exit; let bA = 0, xg = null, i0 = 0, j0 = 0;
  if (ex && state.y >= ex.start - 2){
    const s = Math.min(1, Math.max(0, (state.y - ex.end) / (H * 0.55)));
    bA = 1 - (s < 0.5 ? 2 * s * s : 1 - Math.pow(-2 * s + 2, 2) / 2);
    if (bA > 0.001){ xg = ex.geo(); i0 = Math.round((W / 2 - ox) / U) + 1; j0 = Math.round((H / 2 - oy) / U) + 1; } else bA = 0;
  }
  const R = 110 * (1 + 0.8 * bA), R2 = R * R;
  for (let i = 0; i < 3; i++) BC[i] = xg ? Math.round(BASE[i] + (xg.col[i] - BASE[i]) * bA) : BASE[i];
  let locks = 0;

  /* block 3: dots gathering into a shape */
  const fp = formProgress(H);
  let fd = 1, z = 1; const fon = fp > 0;
  if (fp > 0){ assign(W, H, cols, rows, ox, oy, U);
    fd = form.id === 'turn' ? 1 - 0.55 * Math.min(1, Math.max(0, (fp - 0.15) * 1.6)) * (1 - bA) : 1 - 0.85 * Math.min(1, fp * 1.6);   // the wall keeps its brightness through the hand-over
  }
  const turn = form.id === 'turn';
  const AX = form.apex[0], AY = form.apex[1];
  /* block 6: the dots draw the console. console.js hands over the point sets (speech bubbles, three layouts, the design,
     the crowded outlines), a projective map onto the tilted plane, and how far each move has got (st[0..4]):
     home → bubbles → layouts → sketch → outlines → home. The same dot keeps its place in every drawing. */
  const cs = state.cs, csDim = cs ? 1 - 0.6 * cs.pol : 1;
  let csS = -1, csT = 0, csA = null, csB = null, csOn = false;
  if (cs && cs.sets){
    const key = W + 'x' + H + ':' + cols + ':' + cs.ver;
    if (csKey !== key){ csKey = key;                                 // which dot draws which point, kept for every drawing
      const idx = []; for (let k = 0; k < cols * rows; k++){ const x = ox + ((k % cols) - 1) * U, y = oy + (((k / cols) | 0) - 1) * U;
        if (x > 0 && x < W && y > 0 && y < H) idx.push(k); }
      let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
      for (let i = idx.length - 1; i > 0; i--){ const j = (r() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
      csTg = cs.sets.map(set => { const tg = new Int32Array(cols * rows).fill(-1), m = Math.min(set.length, idx.length);
        for (let j = 0; j < m; j++) tg[idx[j]] = Math.floor(j * set.length / m); return tg; }); }
    for (let n = 4; n >= 0; n--) if (cs.st[n] > 0){ csS = n; csT = cs.st[n]; break; }
    // where each point of drawing kf is on screen right now (into a buffer kept between frames)
    const proj = (kf, o) => { const set = cs.sets[kf], M = cs.M, wob = kf === 1 ? 1.6 * cs.wob : 0;
      if (!o || o.length < set.length * 2) o = new Float32Array(set.length * 2);
      for (let j = 0; j < set.length; j++){ const pj = set[j], px = pj[0], py = pj[1];
        if (kf === 0){ o[j * 2] = cs.cx + px * cs.kk; o[j * 2 + 1] = cs.cy + py * cs.kk + Math.sin(t * 1.4 + j * 0.3) * 1.2; continue; }
        const zz = M[6] * px + M[7] * py + M[8];
        o[j * 2] = (M[0] * px + M[1] * py + M[2]) / zz + (wob ? Math.sin(t * 1.3 + j * 0.7) * wob : 0);
        o[j * 2 + 1] = (M[3] * px + M[4] * py + M[5]) / zz + (wob ? Math.cos(t * 1.1 + j * 0.9) * wob : 0); }
      return o; };
    if (csS >= 0){ if (csS > 0) csA = PA = proj(csS - 1, PA); if (csS < 4) csB = PBk = proj(csS, PBk); }
    // the form is built: the dots that drew it blast outward with a ripple through the whole field, then settle home
    if (csS === 4 && csLast === 3 && !reduce){ state.ripple(cs.cx, cs.cy, 'form'); tick(14); }
    csLast = csS;
    csOn = true;
    if (csS >= 0 && csS < 4) fd *= 0.6;                           // the field steps back while the dots draw
  }
  if (cs) fd *= csDim;
  const sets1 = csOn ? cs.sets[1] : null, sets2 = csOn ? cs.sets[2] : null;
  const nR = rips.length;                         // after formProgress and the console: either may have just started a ripple
  /* the console's grown sheet is opaque: the dots it hides (well inside it, clear of its rounded corners; no dot is drawn
     wider than 4px) still move, but aren't drawn */
  const cov = state.cover; let cx0 = 0, cx1 = -1, cy0 = 0, cy1 = -1, cr = 0;
  if (cov){ cx0 = cov.x + 6; cx1 = cov.x + cov.w - 6; cy0 = cov.y + 6; cy1 = cov.y + cov.h - 6; cr = cov.r; }

  /* the opening: which places in the grid are empty right now (row 0 on screen is page row rw0) */
  const opn = openingFrame(now, state.y, es, ox, originDocY, H, ptr), rw0 = Math.round((oy - U + es - originDocY) / U), os = op.set;
  if (opn) handOver(rw0, ox, oy, fon && form.id === 'gather' ? fp : 0);

  for (let j = 0; j < rows; j++){
    const by = oy + (j - 1) * U, gy = by + es, om = opn ? rw0 + j - os.m0 : -1, gap = om >= 0 && om < os.mn ? om * cols : -1;
    for (let i = 0; i < cols; i++){
      const k = j * cols + i;
      if (gap >= 0 && os.away[gap + i]) continue;            // this dot is away, drawing the opening
      let bx = ox + (i - 1) * U, by2 = by, e = -1;
      if (xg){ const a = i - i0, c = j - j0, h = xg.h, zz = h[6] * a + h[7] * c + h[8];
        bx += (xg.ox + (h[0] * a + h[1] * c + h[2]) / zz * xg.iw - bx) * bA;
        by2 += (xg.oy + (h[3] * a + h[4] * c + h[5]) / zz * xg.ih - by2) * bA; }
      if (fon && form.mv[k]){
        const u = turn && form.rel ? Math.min(1, Math.max(0, fp * 1.4 - (((k * 2654435761) % 1000) / 1000) * 0.4))   // going home: all together
          : Math.min(1, Math.max(0, (fp - form.del[k]) / 0.5));
        // the turn line springs: each dot runs a touch past its spot and lands; the triangle's dots leave at once and glide in
        e = turn ? 1 + 2.5 * Math.pow(u - 1, 3) + 1.5 * Math.pow(u - 1, 2) : 1 - Math.pow(1 - u, 3);
        const TX = AX + (form.tx[k] - AX) * z, TY = AY + (form.ty[k] - AY) * z;
        bx += (TX - bx) * e; by2 += (TY - by2) * e;
        if (turn && form.lk){ if (u >= 1){ if (!form.lk[k]){ form.lk[k] = 1; locks++; if (!reduce && ((k * 2654435761) % 100) < 5) pulses.push({ x: TX, y: TY, a: 1 }); } } else form.lk[k] = 0; }
      }
      let csW = 0, csK = 1;
      if (csS >= 0){
        const ta = csS > 0 ? csTg[csS - 1][k] : -1, tb = csS < 4 ? csTg[csS][k] : -1;
        if (ta >= 0 || tb >= 0){
          const d = ((k * 2654435761) % 1000) / 1000, u = Math.min(1, Math.max(0, ((csS === 0 ? cs.pop[cs.sets[0][tb][2]] : csT) - d * 0.35) / 0.65)),        // the talk comes a bubble at a time
                e2 = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2,
                kp = Math.min(1, Math.max(0, (cs.keep - d * 0.3) / 0.7));
          // a point of drawing kf, or home; the two imagined layouts that lose dissolve back home
          let a0 = bx, a1 = by2, a2 = 0, b0 = bx, b1 = by2, b2 = 0;
          if (ta >= 0){ a0 = csA[ta * 2]; a1 = csA[ta * 2 + 1]; a2 = 1;
            if (csS - 1 === 1 && sets1[ta][2] !== 2){ a0 += (bx - a0) * kp; a1 += (by2 - a1) * kp; a2 = 1 - kp; } }
          if (tb >= 0){ b0 = csB[tb * 2]; b1 = csB[tb * 2 + 1]; b2 = 1;
            if (csS === 1 && sets1[tb][2] !== 2){ b0 += (bx - b0) * kp; b1 += (by2 - b1) * kp; b2 = 1 - kp; } }
          bx = a0 + (b0 - a0) * e2; by2 = a1 + (b1 - a1) * e2; csW = a2 + (b2 - a2) * e2;
          if (csS === 4){ const ux = a0 - cs.cx, uy = a1 - cs.cy, L = Math.hypot(ux, uy) || 1, amp = Math.sin(Math.PI * e2) * (70 + 170 * d);
            bx += ux / L * amp; by2 += uy / L * amp; }
          csK = (tb >= 0 ? csS : csS - 1) === 2 ? sets2[tb >= 0 ? tb : ta][2] : 1;
        }
      }
      let x = bx + dx[k], y = by2 + dy[k];
      if (e >= 0 && form.px){   // a dot on its way leaves a short streak behind it, longer the faster you scroll
        const qx = form.px[k], qy = form.py[k];
        if (!reduce && e > 0.02 && e < 0.98 && qx === qx){ const tx = qx - x, ty = qy - y, L = Math.hypot(tx, ty);
          if (L > 0.6){ const m = Math.min(L * 3, 40) / L, o = tN * 4; TB[o] = x; TB[o + 1] = y; TB[o + 2] = x + tx * m; TB[o + 3] = y + ty * m; tN++; } }
        form.px[k] = x; form.py[k] = y; }
      let fx = -dx[k] * 0.06, fy = -dy[k] * 0.06, heat = 0;
      if (ptr.a > 0.01){
        const ddx = x - ptr.x, ddy = y - ptr.y, d2 = ddx * ddx + ddy * ddy;
        if (d2 < R2){ const d = Math.sqrt(d2) || 1, s = 1 - d / R;
          fx += ddx / d * s * s * 5 * ptr.a; fy += ddy / d * s * s * 5 * ptr.a; heat = s * ptr.a; }
      }
      for (let ri = 0; ri < nR; ri++){
        const rp = rips[ri], qx = bx - rp.x, qy = by2 - rp.y;
        // far from the ring (with a pixel to spare): nothing to do, without the square root
        const q2 = qx * qx + qy * qy, hi = rp.r + 31, lo = rp.r - 31;
        if (q2 > hi * hi || (lo > 0 && q2 < lo * lo)) continue;
        const dd = Math.hypot(qx, qy) || 1, w = Math.abs(dd - rp.r);
        if (w < 30){ const s = (1 - w / 30) * (1 - rp.r / RM); fx += qx / dd * s * 6; fy += qy / dd * s * 6; if (s > heat) heat = s; }
      }
      if (!reduce){ vx[k] = (vx[k] + fx) * 0.78; vy[k] = (vy[k] + fy) * 0.78; dx[k] += vx[k]; dy[k] += vy[k]; }
      hh[k] += (heat - hh[k]) * 0.15;
      if (x > cx0 && x < cx1 && y > cy0 && y < cy1 && ((x > cx0 + cr && x < cx1 - cr) || (y > cy0 + cr && y < cy1 - cr))) continue;
      if (csW > 0.4){ const rr = csS >= 3 && csK === 1 ? 1.7 : csK === 0 ? 1.3 : 1.6, o = csK * S3 + cN[csK] * 3; CB[o] = x; CB[o + 1] = y; CB[o + 2] = rr; cN[csK]++; continue; }

      const wv = reduce ? 0.5 : 0.5 + 0.5 * Math.sin(bx * 0.011 + gy * 0.017 - t * 1.1) * Math.sin(gy * 0.009 + t * 0.55);
      if (e >= 0 && turn && form.carry && form.carry[k] && !form.rel){ const o = kN * 3; KB[o] = x; KB[o + 1] = y; KB[o + 2] = 1.6; kN++; continue; }   // the wall's own dots, exactly as they landed
      if (e >= 0 && !(xg && e < 0.5)){          // at the hallway exit a dot only turns into a letter dot half-way there
        const tw = reduce ? 0 : 0.14 * Math.sin(form.fl[k] + t * 7) * (e > 0 && e < 1 ? 1 : 0.4);
        let b = Math.min(BUCKETS - 1, Math.max(0, Math.floor(e * (0.88 + tw) * BUCKETS)));
        if (form.dim && form.dim[k]) b = Math.min(b, 2);          // the opening's grid stays a quieter teal, as in the render
        let rad = 0.8 + (b / (BUCKETS - 1)) * 0.7;
        if (xg && e < 1){ const m = Math.max(0, e); rad = rad * m + xg.r * bA * (1 - m); }
        const o = b * S3 + fN[b] * 3; FB[o] = x; FB[o + 1] = y; FB[o + 2] = rad; fN[b]++; continue;
      }
      const inQ = q.length > 0 && inQuiet(q, x, y);
      const h = hh[k];
      if (h > 0.02){ const o = hN * 5; HB[o] = x; HB[o + 1] = y; HB[o + 2] = wv; HB[o + 3] = h; HB[o + 4] = inQ ? 1 : 0; hN++; continue; }
      if (inQ){ const o = qN * 3; QB[o] = x; QB[o + 1] = y; QB[o + 2] = 0.7; qN++; continue; }
      const b = Math.min(BUCKETS - 1, Math.floor(wv * BUCKETS));
      let rad = 0.6 + (b / (BUCKETS - 1)) * 0.9;
      if (xg) rad = rad * (1 - bA) + xg.r * (0.9 + 0.1 * b / (BUCKETS - 1)) * bA;
      const o = b * S3 + pN[b] * 3; PB[o] = x; PB[o + 1] = y; PB[o + 2] = rad; pN[b]++;
    }
  }
  for (let b = 0; b < BUCKETS; b++){
    if (!pN[b]) continue;
    const al = (0.14 + (b / (BUCKETS - 1)) * 0.4) * br * (1 - bA) + (0.88 + 0.12 * b / (BUCKETS - 1)) * bA;
    ctx.fillStyle = `rgba(${BC[0]},${BC[1]},${BC[2]},${(al * fd).toFixed(3)})`;
    fillDots(PB, b * S3, pN[b]);
  }
  if (qN){ ctx.fillStyle = `rgba(${BASE[0]},${BASE[1]},${BASE[2]},${(0.08 * fd).toFixed(3)})`; fillDots(QB, 0, qN); }
  if (csOn){ const f = 1 - cs.pol;                         // faint construction rows, the boxes (fading as they fuse into lines), pink margins
    if (cN[0]){ ctx.fillStyle = `rgba(150,176,173,${(0.75 * f).toFixed(3)})`; fillDots(CB, 0, cN[0]); }
    if (cN[1]){ ctx.fillStyle = `rgba(240,245,243,${((csS === 4 ? 1 : 1 - 0.55 * cs.fuse) * Math.max(f, csS === 4 ? 0.85 : 0)).toFixed(3)})`; fillDots(CB, S3, cN[1]); }
    if (cN[2]){ ctx.fillStyle = `rgba(236,182,198,${(0.85 * f).toFixed(3)})`; fillDots(CB, 2 * S3, cN[2]); } }
  if (kN){ ctx.fillStyle = 'rgba(236,240,238,0.95)'; fillDots(KB, 0, kN); }
  if (fon){ ctx.strokeStyle = TSTY; ctx.lineWidth = 1; ctx.lineCap = 'round';
    if (tN){ ctx.beginPath(); for (let i = 0, e = tN * 4; i < e; i += 4){ ctx.moveTo(TB[i], TB[i + 1]); ctx.lineTo(TB[i + 2], TB[i + 3]); } ctx.stroke(); }
    for (let b = 0; b < BUCKETS; b++) if (fN[b]){ ctx.fillStyle = FSTY[b]; fillDots(FB, b * S3, fN[b]); }
  }
  for (let o = 0, e = hN * 5; o < e; o += 5){
    const x = HB[o], y = HB[o + 1], wv = HB[o + 2], h = HB[o + 3], inQ = HB[o + 4];
    let a = (0.14 + wv * 0.4) * br + h * 0.6; if (inQ) a *= 0.3 + h * 0.4;
    if (bA) a = a * (1 - bA) + (0.85 + h * 0.15) * bA;
    ctx.fillStyle = `rgba(${Math.round(BC[0] + (TOUCH[0] - BC[0]) * h)},${Math.round(BC[1] + (TOUCH[1] - BC[1]) * h)},${Math.round(BC[2] + (TOUCH[2] - BC[2]) * h)},${Math.min(a * (bA ? fd : 1), 1).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, (0.6 + wv * 0.9) * (1 - bA) + (xg ? xg.r * bA : 0) + h * 2.2 * (1 + bA), 0, 6.283); ctx.fill();
  }
  if (opn) openingDots(nR, RM, R, R2);
  /* "Your turn." landing: a few dots ring pink as they lock in; on Android, light ticks while it fills */
  if (locks && now - lastLockTick > 110){ lastLockTick = now; tick(4); }
  for (let n = pulses.length - 1; n >= 0; n--){ const p = pulses[n]; p.a -= 0.035; if (p.a <= 0){ pulses.splice(n, 1); continue; }
    ctx.strokeStyle = `rgba(${TOUCH[0]},${TOUCH[1]},${TOUCH[2]},${(p.a * 0.8).toFixed(3)})`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(p.x + 0.0, p.y, (1 - p.a) * 11 + 2, 0, 6.283); ctx.stroke(); }
}
/* the dots that draw the opening (opening.js says where they belong): the same push, ripples and pink as the rest of the field */
const DIM = [96, 126, 124], OD = 4, DSTY = Array.from({ length: OD }, (_, b) => `rgb(${INK.map((v, i) => Math.round(v + (DIM[i] - v) * (b + 1) / OD)).join()})`), dN = new Int32Array(OD); let RB = null, DB = null;
/* a dot leaves the grid, or comes home: it's the same dot, so it keeps its place, its speed and its warmth. If the grid's
   dot is already on its way to the hallway drawing (fp), the difference becomes its offset and springs away */
function handOver(rw0, ox, oy, fp){
  const set = op.set;
  for (let d = 0; d < op.n; d++){
    const out = op.e[d] > 0, was = op.was[d]; if (out ? was === 1 : !was) continue;
    op.was[d] = out ? 1 : 0; if (!out) op.px[d] = NaN; if (was === 2) continue;
    const j = set.m0 + set.hm[d] - rw0, i = set.hi[d], k = j * cols + i; if (j < 0 || j >= rows) continue;
    let sx = 0, sy = 0;
    if (fp > 0 && form.mv[k]){ const s = 1 - Math.pow(1 - Math.min(1, Math.max(0, (fp - form.del[k]) / 0.5)), 3); sx = (form.tx[k] - ox - (i - 1) * U) * s; sy = (form.ty[k] - oy - (j - 1) * U) * s; if (form.px) form.px[k] = NaN; }
    if (out){ op.dx[d] = dx[k] + sx; op.dy[d] = dy[k] + sy; op.vx[d] = vx[k]; op.vy[d] = vy[k]; op.hh[d] = hh[k]; }
    else { dx[k] = op.dx[d] - sx; dy[k] = op.dy[d] - sy; vx[k] = op.vx[d]; vy[k] = op.vy[d]; hh[k] = op.hh[d]; }
  }
}
function openingDots(nR, RM, R, R2){
  const n = op.n; if (!OB || OB.length < OL * n * 3){ OB = new Float64Array(OL * n * 3); RB = new Float64Array(n * 3); DB = new Float64Array(OD * n * 3); }
  oN.fill(0); dN.fill(0); let tN = 0, rN = 0; const push = state.hov >= 0 ? 0 : 2;
  for (let d = 0; d < n; d++){
    const e = op.e[d]; if (e <= 0) continue;
    const bx = op.x[d], by = op.y[d], x = bx + op.dx[d], y = by + op.dy[d];
    let fx = -op.dx[d] * 0.06, fy = -op.dy[d] * 0.06, heat = op.flash[d];
    if (ptr.a > 0.01 && push){ const ddx = x - ptr.x, ddy = y - ptr.y, d2 = ddx * ddx + ddy * ddy;
      if (d2 < R2){ const q = Math.sqrt(d2) || 1, s = 1 - q / R; fx += ddx / q * s * s * push * ptr.a; fy += ddy / q * s * s * push * ptr.a; heat = Math.max(heat, s * ptr.a); } }
    for (let ri = 0; ri < nR; ri++){ const rp = rips[ri], qx = bx - rp.x, qy = by - rp.y, dd = Math.hypot(qx, qy) || 1, w = Math.abs(dd - rp.r);
      if (w < 30){ const s = (1 - w / 30) * (1 - rp.r / RM); fx += qx / dd * s * 3; fy += qy / dd * s * 3; if (s > heat) heat = s; } }
    if (!reduce){ op.vx[d] = (op.vx[d] + fx) * 0.78; op.vy[d] = (op.vy[d] + fy) * 0.78; op.dx[d] += op.vx[d]; op.dy[d] += op.vy[d]; }
    op.hh[d] += (heat - op.hh[d]) * 0.15;
    const ox0 = op.px[d], oy0 = op.py[d]; op.px[d] = x; op.py[d] = y;
    if (!reduce && e > 0.02 && e < 0.98 && ox0 === ox0){ const tx = ox0 - x, ty = oy0 - y, L = Math.hypot(tx, ty); if (L > 0.6){ const m = Math.min(L * 3, 40) / L, o = tN++ * 4; TB[o] = x; TB[o + 1] = y; TB[o + 2] = x + tx * m; TB[o + 3] = y + ty * m; } }
    const h = op.hh[d], g = op.ring[d], q = op.dim[d], b = Math.min(OL - 1, Math.floor(e * OL)), r = 0.9 + (op.r[d] - 0.9) * e;
    if (g > 0.02){                                        // an empty ring, or a dot turning into one
      if (g > 0.98 && h <= 0.02){ const o = rN++ * 3; RB[o] = x; RB[o + 1] = y; RB[o + 2] = r - 0.6 * op.pk; continue; }
      if (g < 0.98){ ctx.globalAlpha = 1 - g; ctx.fillStyle = OSTY[b]; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); }
      ctx.globalAlpha = g * e; ctx.lineWidth = 1.4 * op.pk; ctx.strokeStyle = h > 0.02 ? `rgb(${Math.round(142 + 94 * h)},${Math.round(166 + 16 * h)},${Math.round(163 + 35 * h)})` : '#8EA6A3'; ctx.beginPath(); ctx.arc(x, y, r - 0.6 * op.pk, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1; continue; }
    if (h > 0.02){ const c = OC[b], z = q * (1 - h), m = i => Math.round((c[i] + (TOUCH[i] - c[i]) * h) * (1 - z) + DIM[i] * z); ctx.fillStyle = `rgba(${m(0)},${m(1)},${m(2)},${Math.min(1, c[3] + h * 0.6).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, r + h * 0.7, 0, 6.283); ctx.fill(); continue; }
    if (q > 0.05){ const l = Math.min(OD - 1, Math.floor(q * OD)), o = (l * n + dN[l]++) * 3; DB[o] = x; DB[o + 1] = y; DB[o + 2] = r; continue; }
    const o = (b * n + oN[b]++) * 3; OB[o] = x; OB[o + 1] = y; OB[o + 2] = r;
  }
  if (tN){ ctx.strokeStyle = TSTY; ctx.lineWidth = 1; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0, z = tN * 4; i < z; i += 4){ ctx.moveTo(TB[i], TB[i + 1]); ctx.lineTo(TB[i + 2], TB[i + 3]); } ctx.stroke(); }
  emptyRings(ctx);
  for (let l = 0; l < OD; l++) if (dN[l]){ ctx.fillStyle = DSTY[l]; fillDots(DB, l * n * 3, dN[l]); }
  if (rN){ ctx.strokeStyle = '#8EA6A3'; ctx.lineWidth = 1.4 * op.pk; ctx.beginPath(); for (let i = 0, z = rN * 3; i < z; i += 3){ ctx.moveTo(RB[i] + RB[i + 2], RB[i + 1]); ctx.arc(RB[i], RB[i + 1], RB[i + 2], 0, 6.283); } ctx.stroke(); }
  for (let b = 0; b < OL; b++) if (oN[b]){ ctx.fillStyle = OSTY[b]; fillDots(OB, b * n * 3, oN[b]); }
}
onFrame(frame, 40);
initStage();
initBar();
initPace();
initSteps();
initHall();
initConsole();
// the words have to be set before anything is measured or read back as dots
(document.fonts ? Promise.all([document.fonts.load("500 72px 'Inter Tight'", 'MORE?'), document.fonts.ready]) : Promise.resolve()).then(() => { startOpening(scrollY, H); resize(); });
startClock();
