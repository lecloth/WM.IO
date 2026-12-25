// The opening's pictures: the studio's mark, broken into nine pieces for the visitor to put back together, then the bakery
// story of "How we work": a croissant, the seven steps, and the question it ends on. One set of the field's own dots
// draws all ten, there is no copy: each dot leaves its place in the grid empty (picked where the field is quiet, behind
// the words and the pictures) and goes home when the story is over. Where a picture needs fewer dots, several share one
// spot and part again after. main.js moves and paints them with the same push, ripples and pink as every other dot; this
// file only says where each one belongs right now. The words, and what the pointer touches, are in steps.js.
import { docTop, state } from './grid.js';
import { tick, buzz } from './haptics.js';

const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, t) => a + (b - a) * t, io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const back = u => 1 + 2.1 * Math.pow(u - 1, 3) + 1.1 * Math.pow(u - 1, 2);               // a piece runs a touch past its spot, then sits
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const U = 16, ARRIVE = 1300, SNAP = 420, SWEEP = 900, AWAY = .5;                       // ms, ms, ms, screens of scroll until every dot is home
const BW = 560, BH = 524, CY = 232, LEFT = 8, RIGHT = 550, SPAN = 400;                   // a picture's own units; the mark's middle, its edges, the height its pieces need
const LAST = 9;                                                                          // scene 0 the mark, 1 the croissant, 2 to 8 the seven steps, 9 the question

/* ---------- the ten pictures: lists of [x, y, radius, kind, late]. kind: 0 a dot, 1 an empty ring, 2 a dim dot ---------- */
/* her numbers: sold every half hour that first Saturday (140, gone at 10:04), who asked after that (52), and four weeks later (191 sold, 5 left) */
export const SOLD = [10, 18, 26, 32, 30, 22, 2], ASKED = [0, 0, 0, 0, 0, 0, 14, 13, 10, 8, 7], LATER = [10, 18, 26, 32, 30, 22, 16, 13, 10, 8, 6];
const cell = (c, r, t = 0, late = 0) => [8 + U * c, 88 + U * r, 5.5, t, late];           // on the site's own 16px grid
const bar = (i, n, from = 0, t = 0) => Array.from({ length: n }, (_, j) => cell(3 * i + (from + j) % 2, 21 - ((from + j) >> 1), t));
const box = (w, h, open) => { const a = []; for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) if ((!i || !j || i === w - 1 || j === h - 1) && !(open && (!i || i === w - 1) && (!j || j === h - 1))) a.push([i, j]); return a; };
const fine = (a, x, y, r, t) => a.map(([i, j]) => [x + 10 * i, y + 10 * j, r, t, 0]);
/* draw something the normal way, then read it back as dots; its brighter parts get bigger dots */
function read(p, small, big, draw){
  const c = document.createElement('canvas'); c.width = BW; c.height = BH; const g = c.getContext('2d', { willReadFrequently: true }); draw(g);
  const d = g.getImageData(0, 0, BW, BH).data, o = [];
  for (let y = p / 2; y < BH; y += p) for (let x = p / 2; x < BW; x += p){ const i = (Math.round(y) * BW + Math.round(x)) * 4; if (d[i + 3] > 140) o.push([x, y, mix(small, big, d[i] / 255), d[i + 2] > d[i] + 60 ? 2 : 0, 0]); }
  return o;
}
const FONT = "'Inter Tight', system-ui, sans-serif";
const MARK = 'M0 0 C9.105 0 15.895 65 25 65 C34.105 65 40.895 0 50 0 C59.105 0 65.895 65 75 65 C84.105 65 90.895 0 100 0 L100 65 C109.105 65 115.895 0 125 0 C134.105 0 140.895 65 150 65 C159.105 65 165.895 0 175 0 C184.105 0 190.895 65 200 65 M235 9.75V65';   // the header's path
const mark = g => { g.translate(18, 170); g.scale(1.76, 1.9); g.lineWidth = 11.5; g.strokeStyle = g.fillStyle = '#fff'; g.stroke(new Path2D(MARK));
  g.beginPath(); g.ellipse(271.55, 37.4, 23.8, 27.6, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(217.5, 60, 8, 0, 7); g.fill(); };
const croissant = g => { for (const [a, w, h] of [[-101, 24, 20], [101, 24, 20], [-80, 40, 37], [80, 40, 37], [-54, 56, 58], [54, 56, 58], [-27, 64, 76], [27, 64, 76], [0, 70, 86]]){
  const r = a * Math.PI / 180; g.save(); g.translate(280 + Math.sin(r) * 222, 372 - Math.cos(r) * 176); g.rotate(r * 1.04); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7);
  g.globalCompositeOperation = 'destination-out'; g.lineWidth = 20; g.stroke(); g.globalCompositeOperation = 'source-over';
  const s = g.createLinearGradient(0, -h, 0, h); s.addColorStop(0, '#fff'); s.addColorStop(.45, '#bbb'); s.addColorStop(1, '#111'); g.fillStyle = s; g.fill(); g.restore(); } };
const number = g => { g.fillStyle = '#fff'; g.font = `500 262px ${FONT}`; g.textAlign = 'center'; if ('letterSpacing' in g) g.letterSpacing = '-10px'; g.fillText('196', 'letterSpacing' in g ? 274 : 280, 352); };
const question = g => { g.fillStyle = '#fff'; g.font = `500 520px ${FONT}`; g.textAlign = 'center'; g.fillText('?', 280, 450); };
const buttons = g => { const Y = 272.6, plus = (x, a, b) => { g.globalCompositeOperation = 'destination-out'; g.fillRect(x - a, Y - b, 2 * a, 2 * b); g.fillRect(x - b, Y - a, 2 * b, 2 * a); g.globalCompositeOperation = 'source-over'; };
  g.fillStyle = '#5a5aff'; g.beginPath(); g.arc(110.2, Y, 61, 0, 7); g.fill(); plus(110.2, 30, 7); g.fillStyle = '#fff'; g.beginPath(); g.arc(400.2, Y, 126.5, 0, 7); g.fill(); plus(400.2, 62, 14); };                              // both centred on a dot, so they're round on every side
/* step 2: a phone with a stock list, a bigger oven (both dim), and the one that stayed */
function ideas(){ const F = { 1: ['010', '110', '010', '010', '111'], 9: ['111', '101', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'] };
  return [...fine(box(13, 19, 1), 10, 124, 3, 2), ...fine([3, 6, 9, 12, 15].flatMap(j => [3, 5, 6, 7, 8, 9].map(i => [i, j])), 10, 124, 3, 2), ...fine([[5, 17], [6, 17], [7, 17]], 10, 124, 3, 2),
    ...fine(box(16, 19, 1), 198, 124, 3, 2), ...fine([[3, 2], [6, 2], [9, 2], [12, 2]], 198, 124, 4, 2), ...fine(Array.from({ length: 16 }, (_, i) => [i, 4]), 198, 124, 3, 2), ...fine([4, 5, 6, 7, 8, 9, 10, 11].map(i => [i, 6]), 198, 124, 3, 2), ...fine(box(10, 8, 1).map(([i, j]) => [i + 3, j + 8]), 198, 124, 3, 2),
    ...fine(box(17, 13, 1), 392, 154, 3.4, 0), ...fine(['1', '9', '6'].flatMap((d, n) => F[d].flatMap((r, j) => [...r].map((v, i) => v === '1' ? [3 + n * 4 + i, 4 + j] : 0).filter(Boolean))), 392, 154, 4.3, 0)]; }
/* step 4: sales by the minute above the line, saved below it. The wifi goes for 11 minutes, 23 are sold, and all 23 land at once when it's back */
function wifi(){ const before = [1, 2, 2, 1, 3, 2, 1, 2], off = [2, 3, 1, 2, 3, 2, 1, 3, 2, 2, 2], after = [0, 0, 0, 2, 1, 3, 2, 2, 1, 2, 3, 1, 2, 1, 2, 1], o = [];
  [...before, ...off, ...after].forEach((n, m) => { for (let j = 0; j < n; j++){ o.push(cell(m, 7 - j)); if (m < 8 || m > 18) o.push(cell(m, 8 + j)); } });
  for (let j = 0; j < 23; j++) o.push(cell(19 + j % 3, 8 + (j / 3 | 0), 0, 1)); return o; }
function screens(){ const o = []; for (let n = 0; n < 11; n++){ const x = n < 6 ? n * 6 : (n - 6) * 6 + 3, y = n < 6 ? 4 : 12; o.push(...box(5, 5).map(([i, j]) => cell(x + i, y + j, n === 1 || n === 3 || n === 8 ? 0 : 1))); } return o; }
const pictures = q => [read(9 * q, 2.8 * q, 2.8 * q, mark), read(10 * q, 1.7 * q, 4.1 * q, croissant),
  [...SOLD.flatMap((n, i) => bar(i, n)), ...ASKED.flatMap((n, i) => n ? bar(i, n, SOLD[i] || 0, 1) : [])], ideas(),
  [...read(11.2, 3, 4.2, number), ...box(49, 34, 1).map(([i, j]) => [5.6 + 11.2 * i, 61.6 + 11.2 * j, 3.2, 0, 0])], wifi(), read(11.6, 3, 4.6, buttons), screens(),
  [...LATER.flatMap((n, i) => bar(i, n)), ...bar(11, 5, 0, 2)], read(13, 4, 4.9, question)];

/* ---------- the nine pieces: where each sits in the mark, and how far it has fallen out of place (x, y, turn) ---------- */
const PIECES = [[42, -8, -52, -.42], [106, -26, 74, .34], [168, 14, -88, .5], [214, -20, 66, -.6], [262, 24, -70, .44], [318, 6, 96, -.32], [374, 30, -58, -.5], [428, -4, 70, .62], [500, 14, -62, .4]]
  .map(([x, dx, dy, a], i) => ({ x, dx, dy, a, ph: i * 1.9, at: 0, fix: 0 }));             // at: when it was mended
const left = () => PIECES.reduce((s, p) => s + (p.at ? 0 : 1), 0);

let slot = null, note = null, start = 0, whole = 0, key = '', density = 0, PLAN = [], WINK = [], amp = null, jit = null, leave = null;
// which places in the grid are empty: away[page row - m0][column], for the set of places in play (the hero's, then the story's)
export const op = { n: 0, k: 1, sets: [], set: null, on: false, tap: null };             // tap: a press since the last frame [x, y]

export function initOpening(){ slot = document.getElementById('heroMark'); note = document.getElementById('heroNote'); if (slot) say(); }
function say(){ if (!note) return; const n = left();
  note.textContent = n === 9 ? (coarse ? 'Our logo’s broken. Tap the pieces.' : 'Our logo’s broken. Run your cursor over it.') : n ? `${n} ${n > 1 ? 'pieces' : 'piece'} left` : 'There. Much better.'; }

/* which dot draws what, all the way through: always matched left to right, so the paths stay short and calm */
function plan(q){
  const F = pictures(q), n = op.n = Math.max(...F.map(f => f.length)); density = q;
  let s = 20261224; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  amp = Float32Array.from({ length: n }, () => rnd() * 2 - 1); jit = Float32Array.from({ length: n }, rnd);
  let was = Float64Array.from({ length: n }, (_, i) => i);
  const order = v => Array.from(v.keys()).sort((a, b) => v[a] - v[b]), spread = (from, to) => { const o = order(from), t = [...to].sort((a, b) => a[0] - b[0] || b[1] - a[1]), p = new Array(n); o.forEach((d, j) => { p[d] = t[Math.floor(j * t.length / n)]; }); return p; };
  PLAN = F.map(f => { const p = spread(was, f); was = Float64Array.from(p, (c, i) => c[0] + c[1] * 1e-3 + i * 1e-6); return p; });
  WINK = spread(was, F[1]);
  const xs = PLAN[LAST].map(c => c[0]), x0 = Math.min(...xs), xw = Math.max(...xs) - x0; leave = Float32Array.from(xs, (x, i) => (x - x0) / xw * .7 + jit[i] * .3);   // the question peels off left to right, the last dot home exactly on time
  for (const a of ['tx', 'ty', 'x', 'y', 'e', 'r', 'ring', 'dim', 'flash', 'dx', 'dy', 'vx', 'vy', 'hh', 'px', 'py']) op[a] = new Float32Array(n);
  op.pc = new Uint8Array(n); op.was = new Uint8Array(n);
  PLAN[0].forEach((c, i) => { let b = 0; PIECES.forEach((p, j) => { if (Math.abs(p.x - c[0]) < Math.abs(PIECES[b].x - c[0])) b = j; }); op.pc[i] = b; });
}
const delay = (i, n) => { const c = PLAN[n + 1][i]; return c[4] ? .62 : Math.min(.62, c[0] / BW * .48 + jit[i] * .12); };

/* place the pictures and pick the empty places. W, H, cols: the field; ox0, originDocY: where its grid is anchored */
export function layoutOpening(W, H, cols, originX, originDocY){
  if (!slot || !start) return;
  const r = slot.getBoundingClientRect(), wide = matchMedia('(min-width:1024px)').matches || matchMedia('(min-width:640px) and (max-height:560px)').matches, room = wide ? r.height : r.height - 24;   // phones: the note sits right under the pieces
  const k = Math.min(r.width / (RIGHT - LEFT + (wide ? 0 : 56)), room / SPAN), A = state.art, q = A && A.k < .8 ? 1.3 : 1;
  const X = wide ? r.right - RIGHT * k : r.left + r.width / 2 - (LEFT + RIGHT) / 2 * k, Y = docTop(slot) + room / 2 - CY * k;
  if (note) note.style.left = (X + (LEFT + RIGHT) / 2 * k - r.left) + 'px';
  op.X = X; op.Y = Y; op.k = k;
  const ox = ((originX % U) + U) % U, now = [W, H, cols, ox, originDocY, Math.round(X), Math.round(Y), k.toFixed(3), A ? [A.x, A.y, A.k.toFixed(3), A.top, A.len].map(Math.round) : ''].join();
  if (now === key) return; key = now;
  if (density !== q) plan(q); op.was.fill(0); for (const a of ['dx', 'dy', 'vx', 'vy']) op[a].fill(0); op.px.fill(NaN);
  const rect = (el, dy) => { const b = el.getBoundingClientRect(), t = docTop(el) - dy; return [b.left - 20, t - 20, b.right + 20, t + b.height + 20]; };
  // the hero's places while the mark is up, then the story's. es: how far the grid has scrolled there; pic: the picture they leave for, or come back from
  const make = (es, boxes, pic, px, py, pk) => {
    const m0 = Math.ceil((es - originDocY) / U), mn = Math.ceil(H / U) + 1, set = { m0, mn, cols, away: new Uint8Array(mn * cols), hi: new Int32Array(op.n), hm: new Int32Array(op.n) }, quiet = [], other = [];
    for (let m = 0; m < mn; m++) for (let i = 0; i < cols; i++){ const x = ox + (i - 1) * U, y = originDocY + (m0 + m) * U - es; if (x < 4 || x > W - 4 || y < 4 || y > H - 4) continue;
      (boxes.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]) ? quiet : other).push([i, m, x, y]); }
    let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, mixUp = a => { for (let i = a.length - 1; i > 0; i--){ const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const homes = mixUp(quiet).concat(mixUp(other)).slice(0, op.n), cx = px + BW / 2 * pk, cy = py + CY * pk, ang = (x, y) => Math.atan2(y - cy, x - cx);
    homes.sort((a, b) => ang(a[2], a[3]) - ang(b[2], b[3]));                               // paired by angle round the picture's middle, so the paths don't cross
    Array.from({ length: op.n }, (_, d) => d).sort((a, b) => ang(px + PLAN[pic][a][0] * pk, py + PLAN[pic][a][1] * pk) - ang(px + PLAN[pic][b][0] * pk, py + PLAN[pic][b][1] * pk))
      .forEach((d, j) => { const h = homes[j % homes.length]; set.hi[d] = h[0]; set.hm[d] = h[1]; });
    return set; };
  const hero = [...document.querySelectorAll('.hero [data-quiet]')].map(el => rect(el, 0));
  op.sets = [make(0, hero, 0, X, Y, k)];
  if (A) op.sets.push(make(A.top, [...document.querySelectorAll('.story [data-quiet]')].map(el => rect(el, A.top + Math.min(A.len, Math.max(0, state.y - A.top)))), LAST, A.x, A.y, A.k));
  op.set = null;
}
/* the mark builds itself once the words are set (at once if the page opens further down) */
export function startOpening(y, H){ start = reduce || y > H * .3 ? -1e9 : performance.now(); }

/* where every dot is this frame. y: the clock, es: how far the grid has scrolled. False when they are all home (nothing to do) */
export function openingFrame(now, y, es, ox, originDocY, H, ptr){
  if (!op.n || !start || !op.sets.length) return false;
  const A = state.art, st = state.story, end = A ? A.top + A.len : 0, gone = clamp((y - end) / (H * AWAY)); if (gone >= 1 && !op.on) return false;
  // the scene: 0 to 1 while the hero scrolls away and the story comes in, then the story's own steps
  const T = !A ? 0 : y < A.top ? clamp((y - A.top * .06) / (A.top * .9)) : 1 + st.t, b = Math.min(LAST - 1, Math.floor(T)), f = T - b, si = T < .5 ? 0 : 1, set = op.sets[si] || op.sets[0];
  if (op.set !== set){ if (op.set){ op.set.away.fill(0); op.was.fill(2); } op.set = set; }     // hero places close, story places open (out of sight, and faint anyway); 2: nothing to hand over
  const arrive = clamp((now - start) / ARRIVE), pin = A ? Math.min(A.len, Math.max(0, y - A.top)) : 0;
  if (T < .2 && arrive >= 1 && left()){ if (op.tap) touch(op.tap[0], op.tap[1], now, true); else if (ptr.on) touch(ptr.x, ptr.y, now, false); }
  op.tap = null;
  if (b === 0) for (const p of PIECES){ const u = !p.at ? 0 : reduce ? 1 : clamp((now - p.at) / SNAP); p.fix = u <= 0 ? 0 : u >= 1 ? 1 : back(u); p.hot = p.at && u < 1 ? 1 : 0; place(p, now); }
  const sweep = b === 0 && whole && now - whole < SWEEP + 300 ? (now - whole) / SWEEP * 1.25 - .1 : -9;   // whole again: one touch of pink runs through it
  const wm = state.wink && !reduce ? now - state.wink : 9e9, wink = (wm < 520 ? wm / 520 : wm < 1500 ? 1 : wm < 2150 ? 1 - (wm - 1500) / 650 : 0) * (b === LAST - 1 ? clamp((f - .86) / .14) : 0);   // the end: the question thinks of a croissant, for a second
  const hov = state.hov == null ? -1 : state.hov, pu = state.press ? (now - state.press) / 700 : 2;
  const k0 = op.k, X0 = op.X, Y0 = op.Y - y, k = A ? A.k : 1, X = A ? A.x : 0, Y = A ? A.top + A.y - y + pin : 0, P = PLAN[b], Q = PLAN[b + 1]; let on = false;
  op.pk = b === 0 ? mix(k0, k, io(f)) : k; op.b = b; op.f = f; op.PX = X; op.PY = Y;
  for (let d = 0; d < op.n; d++){
    const e = op.e[d] = b === 0 && f < 1 && si === 0 ? io(clamp((arrive - (P[d][0] / BW * .7 + jit[d] * .3) * .4) / .6)) : 1 - io(clamp((gone - leave[d] * .45) / .55));
    set.away[set.hm[d] * set.cols + set.hi[d]] = e > 0 ? 1 : 0; if (e <= 0) continue; on = true;
    const a = P[d], c = Q[d], u = clamp((f - delay(d, b)) / .38), g = io(u); let x0, y0;
    if (b === 0){ const p = PIECES[op.pc[d]], lx = a[0] - p.x, ly = a[1] - CY; x0 = X0 + (p.x + p.ox + lx * p.cs - ly * p.sn) * k0; y0 = Y0 + (CY + p.oy + lx * p.sn + ly * p.cs) * k0; }
    else { x0 = X + a[0] * k; y0 = Y + a[1] * k; }
    const x1 = X + c[0] * k, y1 = Y + c[1] * k, wx = x1 - x0, wy = y1 - y0, L = Math.hypot(wx, wy) || 1, bow = Math.sin(Math.PI * g) * amp[d] * Math.min(46, L * .22);
    let x = x0 + wx * g - wy / L * bow, y2 = y0 + wy * g + wx / L * bow, r = mix(a[2] * (b === 0 ? k0 : k), c[2] * k, g);
    if (wink > 0){ const w = WINK[d], n = io(clamp(wink * 1.25 - jit[d] * .25)); x = mix(x, X + w[0] * k, n); y2 = mix(y2, Y + w[1] * k, n); r = mix(r, w[2] * k, n); }
    op.ring[d] = mix(a[3] === 1 ? 1 : 0, c[3] === 1 ? 1 : 0, g); op.dim[d] = mix(a[3] === 2 ? 1 : 0, c[3] === 2 ? 1 : 0, g); op.r[d] = r;
    op.tx[d] = x; op.ty[d] = y2;
    const hx = ox + (set.hi[d] - 1) * U, hy = originDocY + (set.m0 + set.hm[d]) * U - es;
    if (e < 1){ const vx = x - hx, vy = y2 - hy, l = Math.hypot(vx, vy) || 1, q = Math.sin(Math.PI * e) * amp[d] * 40; x = hx + vx * e - vy / l * q; y2 = hy + vy * e + vx / l * q; }
    op.x[d] = x; op.y[d] = y2;
    let hot = b === 0 && f < .1 ? (PIECES[op.pc[d]].hot ? 1 : clamp(1 - Math.abs(a[0] / BW - sweep) / .16)) : 0;
    if (hov >= 0 && (((f > .9 ? c : a)[0] - 8) / 48 + .01 | 0) === hov) hot = 1;
    if (pu < 1){ const w = Math.abs(Math.hypot(x - X - 400 * k, y2 - Y - 272.6 * k) - pu * 280 * k); if (w < 38 * k) hot = Math.max(hot, (1 - w / (38 * k)) * (1 - pu)); }
    op.flash[d] = hot;
  }
  const was = op.on; op.on = on; return on || was;                                       // one more frame after the last one lands, to hand the dots back
}
function place(p, now){ const w = 1 - p.fix, a = p.a * w; p.cs = Math.cos(a); p.sn = Math.sin(a); p.ox = p.dx * w; p.oy = p.dy * w + (reduce ? 0 : Math.sin(now / 900 + p.ph) * 5 * w); }

/* four weeks later: the people who left with nothing are still there as faint empty rings, until a dot fills each one */
export function emptyRings(ctx){
  if (op.b !== LAST - 2 || op.f <= 0 || op.f >= 1) return; const k = op.pk, Q = PLAN[LAST - 1]; let last = null; ctx.lineWidth = 1.4 * k; ctx.strokeStyle = '#8EA6A3';
  for (let d = 0; d < op.n; d++){ const c = Q[d]; if (c === last || c[3] === 2 || c[0] < 290 || (c[0] < 312 && c[1] > 420)) continue; last = c; const u = clamp((op.f - delay(d, LAST - 2)) / .38);
    ctx.globalAlpha = clamp(op.f / .2) * (1 - u * u) * .5; ctx.beginPath(); ctx.arc(op.PX + c[0] * k, op.PY + c[1] * k, 4.9 * k, 0, 6.283); ctx.stroke(); }
  ctx.globalAlpha = 1;
}

/* a piece is mended when the pointer (or a finger) runs over any of its dots. The whole way since the last frame counts,
   so a quick swipe doesn't jump over one */
let lx = NaN, ly = NaN;
function touch(x1, y1, now, tap){
  const far = tap || !(Math.hypot(x1 - lx, y1 - ly) < 400), x0 = far ? x1 : lx, y0 = far ? y1 : ly, R = coarse ? 30 : 14; lx = x1; ly = y1;
  const vx = x1 - x0, vy = y1 - y0, vv = vx * vx + vy * vy || 1; let hit = false;
  for (let d = 0; d < op.n; d++){ const p = PIECES[op.pc[d]]; if (p.at) continue; const x = op.tx[d], y = op.ty[d], t = clamp(((x - x0) * vx + (y - y0) * vy) / vv), qx = x - x0 - vx * t, qy = y - y0 - vy * t;
    if (qx * qx + qy * qy < R * R){ p.at = now; hit = true; } }
  if (!hit) return; say();
  if (left()) tick(22); else { whole = now + SNAP * .7; buzz([20, 60, 45]); }
}
