// The opening's pictures: the studio's mark, broken into nine pieces for the visitor to put back together, Grace Hopper's
// clock, which runs backwards and is right, a knot you see from every side, then "How we work" as a story of two bakeries: a croissant, the seven steps, and
// the question it ends on. One set of the field's own dots draws all twelve, there is no copy: each dot leaves its place in the grid empty (picked where the field is quiet, behind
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
const LAST = 11;                                                                         // scene 0 the mark, 1 the clock, 2 the knot, 3 the croissant, 4 to 10 the seven steps, 11 the question
const MENU = 8;                                                                          // the scene with the menu you can press

/* ---------- the twelve pictures: lists of [x, y, radius, kind, late, ...]. kind: 0 a dot, 1 an empty ring, 2 a dim dot ----------
   Some dots also move while their picture stands still. The sixth number says how: 1 to 3 a hand of the clock (hour, minute, second; then how
   far along it, and how far beside it), 4 one of the menu's five (then where it goes when you press), 5 the rest of the menu, 6 on its way along a route (then where on it, and which), 7 a dot of the knot, 8 one of the clock's sixty marks (then which) */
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
const question = g => { g.fillStyle = '#fff'; g.font = `500 520px ${FONT}`; g.textAlign = 'center'; g.fillText('?', 280, 450); };
/* the clock: the hours go round the other way (their numbers are in steps.js), and so do the hands */
export const CLOCK = { x: 280, y: 236, r: 190 };
function clock(){ const o = [], { x, y, r } = CLOCK;
  for (let i = 0; i < 60; i++){ const a = i * Math.PI / 30, h = i % 5 === 0; o.push([x + Math.sin(a) * r, y - Math.cos(a) * r, h ? 5.6 : 2.6, h ? 0 : 2, 0, 8, i]); }
  for (let l = 14; l <= 98; l += 12) for (const w of [-5.6, 5.6]) o.push([x, y, 5, 0, 0, 1, l, w]);
  for (let l = 14; l <= 146; l += 11) o.push([x, y, 4.6, 0, 0, 2, l, 0]);
  for (let l = -38; l <= 164; l += 9.2) o.push([x, y, 2.9, 0, 0, 3, l, 0]);
  o.push([x, y, 7.5, 0, 0]); return o; }
/* a bakery. lit: its lights are on, and its sign hangs straight */
const BUN = [[5, 21], [5, 20], [6, 20], [6, 19], [7, 19], [7, 18], [8, 18], [8, 19], [9, 17], [10, 17], [11, 17], [9, 18], [10, 18], [11, 18], [12, 18], [12, 19], [13, 18], [13, 19], [14, 19], [14, 20], [15, 20], [15, 21]], INBUN = new Set(BUN.map(String));
function shop(x0, lit, y0 = 76, from = 0){                                                // from: the row its front starts at (7: only the awning and what's under it, for the ground floor of an office)
  const P = 8, W = 29, o = [], put = (i, j, r, t) => o.push([x0 + 4 + i * P, y0 + (j - from) * P, r, t, 0]), dim = (i, j) => put(i, j, 2.2, 2), on = (i, j) => put(i, j, lit ? 2.9 : 2.2, lit ? 0 : 2);
  for (let i = 0; i < W; i++){ if (!from) dim(i, 0); dim(i, 29); } for (let j = Math.max(1, from); j < 29; j++){ dim(0, j); dim(W - 1, j); }
  for (let j = 8; j < 13; j++) for (let i = 1; i < W - 1; i++){ const s = Math.floor((i - 1) / 3) % 2; if (s ? j === 8 : 1) on(i, j); }                  // the awning
  for (let i = 3; i < 18; i++){ dim(i, 15); dim(i, 24); } for (let j = 16; j < 24; j++){ dim(3, j); dim(17, j); }                                         // the window
  for (let i = 20; i < 27; i++) dim(i, 15); for (let j = 16; j < 29; j++){ dim(20, j); dim(26, j); }                                                       // the door
  for (const [i, j] of BUN) on(i, j);
  if (!from) for (let n = 0; n < 10; n++) lit ? put(5 + 2 * n, 4, 3.4, 0) : put(4 + 1.7 * n, 3 + .24 * n, 2.4, 2);                                                // the sign
  if (lit){ for (let j = 16; j < 24; j++) for (let i = 4; i < 17; i++) if (!INBUN.has(i + ',' + j)) put(i, j, 1.35, 2); for (let j = 16; j < 29; j++) for (let i = 21; i < 26; i++) put(i, j, 1.35, 2); }
  return o; }
/* customers: one dot each. A crowd at the door, or a queue along the pavement */
const crowd = (cx, n) => { let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, a = []; for (let r = 0; r < 7; r++) for (let i = -8; i <= 8; i++){ const x = cx + i * U, y = 344 + r * U; if (x < 8 || x > 552 || (cx < 280 ? x > 264 : x < 296)) continue; a.push([Math.hypot((x - cx - 64) / 22, r * .95) + rnd() * 4.2, x, y]); }
  return a.sort((p, q) => p[0] - q[0]).slice(0, n).map(([, x, y]) => [x, y, 5.5, 0, 0]); };
const queue = () => { const o = []; for (let r = 0; r < 4; r++){ for (let i = 0; i < 15; i++) o.push([(r % 2 ? 312 : 536) + (r % 2 ? 1 : -1) * i * U, 344 + r * 32, 5.5, 0, 0]); if (r < 3) o.push([r % 2 ? 536 : 312, 360 + r * 32, 5.5, 0, 0]); } return o; };
/* what she sells: a dot is one sold, a ring is one nobody bought */
const stack = (x, sold, left) => Array.from({ length: sold + left }, (_, n) => [x + (n % 6) * 20, 392 - ((n / 6) | 0) * 20, 6.4, n < sold ? 0 : 1, 0]);
/* one order, three jobs done. And the office above the shop, who come down once they know */
const smooth = t => t * t * (3 - 2 * t), JOB = [96, 214, 332], DOWN = [[404, 96], [430, 128], [440, 190], [440, 300], [432, 372], [410, 424], [380, 436]];
function route(k, t){ if (k < 3) return [196 + t * 128, 252 + (JOB[k] + 38.5 - 252) * smooth(t)]; const s = t * (DOWN.length - 1), i = Math.min(DOWN.length - 2, s | 0), u = s - i, a = DOWN[Math.max(0, i - 1)], b = DOWN[i], c = DOWN[i + 1], d = DOWN[Math.min(DOWN.length - 1, i + 2)];
  return [0, 1].map(n => .5 * (2 * b[n] + (c[n] - a[n]) * u + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * u * u + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * u * u * u)); }
const going = (k, n, r) => Array.from({ length: n }, (_, i) => [...route(k, (i + .5) / n), r, 0, 0, 6, (i + .5) / n, k]);
function jobs(){ const o = [], sq = (x, y, w, h, r, t) => box(w, h, 1).forEach(([i, j]) => o.push([x + i * 11, y + j * 11, r, t, 0]));
  sq(24, 120, 15, 25, 3, 2); for (const [j, w] of [[4, 7], [6, 9], [8, 5]]) for (let i = 0; i <= w; i++) o.push([57 + i * 11, 120 + j * 11, 3, 2, 0]); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) o.push([57 + i * 11, 318 + j * 11, 3.8, 0, 0]);
  JOB.forEach((y, k) => { sq(338, y, 20, 8, 3.2, 0); for (const [i, j] of [[0, 2], [1, 3], [2, 4], [3, 3], [4, 2], [5, 1], [6, 0]]) o.push([360 + i * 9, y + 18 + j * 9, 3.8, 0, 0]); o.push(...going(k, 13, 3.2)); }); return o; }
function office(){ const X = 164, o = shop(X, true, 268, 7), LIT = ['0,1', '1,3', '1,0', '2,2', '2,4', '3,0', '3,1', '3,3'];
  for (let j = 0; j < 26; j++) o.push([X + 4, 60 + j * 8, 2.2, 2, 0], [X + 228, 60 + j * 8, 2.2, 2, 0]); for (let i = 1; i < 28; i++) o.push([X + 4 + i * 8, 60, 2.2, 2, 0]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++){ const x = X + 18 + c * 41, y = 76 + r * 48; for (const [i, j] of box(5, 5)) o.push([x + i * 8, y + j * 8, 1.9, 2, 0]); const on = LIT.includes(r + ',' + c); o.push([x + 16, y + 16, on ? 5.5 : 4, on ? 0 : 2, 0]); }
  return o.concat(going(3, 12, 5.5)); }
/* a problem: a knot, turning, so you get to see it from every side. Each dot knows its place on the rope and which way it faces */
const KN = 110, KR = 10, FAT = 25, ROPE = [], HEART = new Float32Array(KN * 3);
for (let i = 0; i < KN; i++){ const at = t => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -1.75 * Math.sin(3 * t)], T = i / KN * 2 * Math.PI, p = at(T), q = at(T + .01), len = v => Math.hypot(...v), nrm = v => { const l = len(v); return v.map(n => n / l); }, X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const tg = nrm(q.map((v, n) => v - p[n])), side = nrm(X(tg, nrm([p[0], p[1], .4]))), up = X(side, tg);
  for (let j = 0; j < KR; j++){ const a = (j + (i % 2) / 2) / KR * 2 * Math.PI, n = side.map((v, m) => v * Math.cos(a) + up[m] * Math.sin(a)); ROPE.push([p.map((v, m) => v * 61 + n[m] * FAT), n, i, p.map(v => v * 61)]); } }
const knot = () => ROPE.map(() => [280, 250, 1, 0, 0, 7]);
/* a menu with forty things on it, and the five that people order. Press it: the rest falls off, and the five close ranks */
function menu(){ const o = [], FIVE = [6, 13, 19, 28, 34]; for (let n = 0; n < 40; n++){ const x = 14 + (n % 4) * 142, y = 92 + ((n / 4) | 0) * 38, w = 5 + (n * 7) % 4, k = FIVE.indexOf(n);
    for (const i of [...Array(w).keys(), 10]) o.push(k < 0 ? [x + i * 10.4, y, 3, 2, 0, 5] : [x + i * 10.4, y, 4.6, 0, 0, 4, 160 + i * 24, 152 + k * 52]); } return o; }
const pictures = q => [read(9 * q, 2.8 * q, 2.8 * q, mark), clock(), knot(), read(10 * q, 1.7 * q, 4.1 * q, croissant),
  [...shop(0, true), ...shop(320, false), ...crowd(116, 58), ...crowd(436, 1)], [...stack(30, 78, 0), ...stack(230, 48, 6), ...stack(430, 18, 18)],
  [...shop(0, false), ...shop(320, true), ...crowd(116, 1), ...crowd(436, 18)], jobs(), menu(), office(), [...shop(0, true), ...shop(320, true), ...crowd(116, 24), ...queue()], read(13, 4, 4.9, question)];
/* the dots that move by themselves are told where they are at every frame */
let HANDS = [], GOING = [], KNOT = [], lookX = 0, lookY = 0, toX = 0, toY = 0;
if (!reduce) addEventListener('pointermove', e => { toX = e.clientX / innerWidth - .5; toY = e.clientY / innerHeight - .5; }, { passive: true });      // the knot also turns a little with the pointer
function turn(now){ lookX += (toX - lookX) * .06; lookY += (toY - lookY) * .06; const a = (reduce ? .6 : now / 2600) + lookX * 1.6, b = .42 + (reduce ? 0 : Math.sin(now / 3900) * .3) + lookY * .9, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  for (let i = 0; i < KN; i++){ const p = ROPE[i * KR][3], z0 = p[2] * ca - p[0] * sa; HEART[i * 3] = p[0] * ca + p[2] * sa; HEART[i * 3 + 1] = p[1] * cb - z0 * sb; HEART[i * 3 + 2] = p[1] * sb + z0 * cb; }
  for (let i = 0; i < KNOT.length; i++){ const c = KNOT[i], [p, n] = ROPE[i], x = p[0] * ca + p[2] * sa, z0 = p[2] * ca - p[0] * sa, y = p[1] * cb - z0 * sb, z = p[1] * sb + z0 * cb, nz = n[1] * sb + (n[2] * ca - n[0] * sa) * cb, near = clamp((z + 200) / 400);
    c[0] = 280 + x * (.9 + near * .2); c[1] = 250 + y * (.9 + near * .2); let r = nz > 0 ? .7 + (1.1 + 3.5 * nz) * (.28 + .72 * near) : 0;
    if (r) for (let j = 0; j < KN; j += 2){ const zz = HEART[j * 3 + 2]; if (zz > z + FAT * .8){ const dx = HEART[j * 3] - x, dy = HEART[j * 3 + 1] - y; if (dx * dx + dy * dy < FAT * FAT * 1.25){ r = 0; break; } } }      // the rope in front hides the one behind it
    c[2] += (r - c[2]) * .25; } }
/* red: the second hand, and a tail on the marks it has just gone past */
let secs = 0; const redOf = c => c[5] === 3 ? 1 : c[5] === 8 ? clamp(1 - (c[6] + secs) % 60 / 9) * .9 : 0;
function wind(now){ const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60, tock = reduce ? Math.floor(s) : s; secs = tock;      // the second hand glides, so you see which way it's going
  const A = [0, h / 12, m / 60, tock / 60].map(v => -v * 2 * Math.PI);                    // minus: that's the whole trick
  for (const c of HANDS){ const a = A[c[5]], sn = Math.sin(a), cs = Math.cos(a); c[0] = CLOCK.x + sn * c[6] + cs * c[7]; c[1] = CLOCK.y - cs * c[6] + sn * c[7]; } }
function walk(now){ if (reduce) return; for (const c of GOING){ const p = route(c[7], (c[6] + now / (c[7] < 3 ? 2600 : 9000)) % 1); c[0] = p[0]; c[1] = p[1]; } }

/* ---------- the nine pieces: where each sits in the mark, and how far it has fallen out of place (x, y, turn) ---------- */
const PIECES = [[42, -8, -52, -.42], [106, -26, 74, .34], [168, 14, -88, .5], [214, -20, 66, -.6], [262, 24, -70, .44], [318, 6, 96, -.32], [374, 30, -58, -.5], [428, -4, 70, .62], [500, 14, -62, .4]]
  .map(([x, dx, dy, a], i) => ({ x, dx, dy, a, ph: i * 1.9, at: 0, fix: 0 }));             // at: when it was mended
const left = () => PIECES.reduce((s, p) => s + (p.at ? 0 : 1), 0);

let slot = null, note = null, start = 0, whole = 0, key = '', density = 0, PLAN = [], TWIN = [], WINK = [], amp = null, jit = null, leave = null;
// which places in the grid are empty: away[page row - m0][column], for the set of places in play (the hero's, then the story's)
export const op = { n: 0, k: 1, sets: [], set: null, on: false, tap: null };             // tap: a press since the last frame [x, y]

export function initOpening(){ slot = document.getElementById('heroMark'); note = document.getElementById('heroNote'); if (slot) say(); }
function say(){ if (!note) return; const n = left();
  note.textContent = n === 9 ? (coarse ? 'Our logo’s broken. Tap the pieces.' : 'Our logo’s broken. Run your cursor over it.') : n ? `${n} ${n > 1 ? 'pieces' : 'piece'} left` : 'There. Much better.'; }

/* which dot draws what, all the way through: always matched left to right, so the paths stay short and calm */
function plan(q){
  const F = pictures(q), n = op.n = Math.max(...F.map(f => f.length)); density = q;
  HANDS = F[1].filter(c => c[5] < 4); GOING = F.flat().filter(c => c[5] === 6); KNOT = F[2]; wind(performance.now()); turn(performance.now());
  let s = 20261224; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  amp = Float32Array.from({ length: n }, () => rnd() * 2 - 1); jit = Float32Array.from({ length: n }, rnd);
  let was = Float64Array.from({ length: n }, (_, i) => i);
  const order = v => Array.from(v.keys()).sort((a, b) => v[a] - v[b]), spread = (from, to) => { const o = order(from), t = [...to].sort((a, b) => a[0] - b[0] || b[1] - a[1]), p = new Array(n); o.forEach((d, j) => { p[d] = t[Math.floor(j * t.length / n)]; }); return p; };
  PLAN = F.map(f => { const p = spread(was, f); was = Float64Array.from(p, (c, i) => c[0] + c[1] * 1e-3 + i * 1e-6); return p; });
  WINK = spread(was, F[3]);
  TWIN = PLAN.map(p => { const seen = new Set(); return Uint8Array.from(p, c => seen.has(c) ? 1 : (seen.add(c), 0)); });      // a picture with few dots has several of them on one spot: standing still, only the first is painted, so its edge stays soft
  const xs = PLAN[LAST].map(c => c[0]), x0 = Math.min(...xs), xw = Math.max(...xs) - x0; leave = Float32Array.from(xs, (x, i) => (x - x0) / xw * .7 + jit[i] * .3);   // the question peels off left to right, the last dot home exactly on time
  for (const a of ['tx', 'ty', 'x', 'y', 'e', 'r', 'ring', 'dim', 'flash', 'red', 'dx', 'dy', 'vx', 'vy', 'hh', 'px', 'py']) op[a] = new Float32Array(n);
  op.pc = new Uint8Array(n); op.twin = new Uint8Array(n); op.was = new Uint8Array(n);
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
/* ring: the dots of the clock that has just wound back (index.html). The logo is made of those: they leave it still turning */
let from = null; const FLY = 1500;
export function holdOpening(){ start = Infinity; }
export function startOpening(y, H, ring){ start = reduce || y > H * .3 ? -1e9 : performance.now(); if (start < 0 || !ring || performance.now() - ring.at > 300) return;
  const n = ring.dots.length; from = { at: start, n, x: ring.x, y: ring.y, y0: y, d: Array.from({ length: op.n }, (_, d) => { const [x, y, r, red] = ring.dots[d * 7 % n]; return [Math.hypot(x, y), Math.atan2(y, x), r, red]; }) }; }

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
  const hov = state.hov == null ? -1 : state.hov, pu = state.press ? (now - state.press) / 700 : 2, cut = state.press ? reduce ? 1 : clamp((now - state.press) / 1100) : 0;
  const k0 = op.k, X0 = op.X, Y0 = op.Y - y, k = A ? A.k : 1, X = A ? A.x : 0, Y = A ? A.top + A.y - y + pin : 0, P = PLAN[b], Q = PLAN[b + 1]; let on = false; if (b < 2) wind(now); else walk(now); if (b === 1 || b === 2) turn(now);
  if (from && (now - from.at > FLY || b > 0)) from = null; op.ring0 = !!from; const fly = from ? (now - from.at) / FLY : 0;
  op.pk = b === 0 ? mix(k0, k, io(f)) : k; op.b = b; op.f = f; op.PX = X; op.PY = Y;
  for (let d = 0; d < op.n; d++){
    const e = op.e[d] = from ? Math.max(1e-4, io(clamp((fly - jit[d] * .3) / .7))) : b === 0 && f < 1 && si === 0 ? io(clamp((arrive - (P[d][0] / BW * .7 + jit[d] * .3) * .4) / .6)) : 1 - io(clamp((gone - leave[d] * .45) / .55));
    set.away[set.hm[d] * set.cols + set.hi[d]] = e > 0 ? 1 : 0; if (e <= 0) continue; on = true;
    const a = P[d], c = Q[d], u = clamp((f - delay(d, b)) / .38), g = io(u); let x0, y0;
    if (b === 0){ const p = PIECES[op.pc[d]], lx = a[0] - p.x, ly = a[1] - CY; x0 = X0 + (p.x + p.ox + lx * p.cs - ly * p.sn) * k0; y0 = Y0 + (CY + p.oy + lx * p.sn + ly * p.cs) * k0; }
    else { x0 = X + a[0] * k; y0 = Y + a[1] * k; }
    const x1 = X + c[0] * k, y1 = Y + c[1] * k, wx = x1 - x0, wy = y1 - y0, L = Math.hypot(wx, wy) || 1, bow = Math.sin(Math.PI * g) * amp[d] * Math.min(46, L * .22);
    let x = x0 + wx * g - wy / L * bow, y2 = y0 + wy * g + wx / L * bow, r = mix(a[2] * (b === 0 ? k0 : k), c[2] * k, g);
    if (wink > 0){ const w = WINK[d], n = io(clamp(wink * 1.25 - jit[d] * .25)); x = mix(x, X + w[0] * k, n); y2 = mix(y2, Y + w[1] * k, n); r = mix(r, w[2] * k, n); }
    if (cut > 0 && (b === MENU || b === MENU - 1)){ const m = b === MENU ? a : c, w = b === MENU ? 1 - g : g;             // the menu was pressed
      if (m[5] === 4){ const n = io(clamp(cut * 1.5 - .5)) * w; x = mix(x, X + m[6] * k, n); y2 = mix(y2, Y + m[7] * k, n); r = mix(r, 6.4 * k, n); }
      else if (m[5] === 5){ const n = clamp(cut * 1.7 - jit[d] * .7); y2 += n * n * 170 * k * w; r *= 1 - n * n * w; } }
    op.ring[d] = mix(a[3] === 1 ? 1 : 0, c[3] === 1 ? 1 : 0, g); op.dim[d] = mix(a[3] === 2 ? 1 : 0, c[3] === 2 ? 1 : 0, g); op.r[d] = r;
    const red = op.red[d] = b < 2 ? mix(redOf(a), redOf(c), g) : 0; if (red > 0 && op.dim[d] > 0) op.r[d] += red * 1.6 * k * op.dim[d];
    op.twin[d] = e === 1 && wink <= 0 && (cut <= 0 || cut >= 1) ? g <= 0 ? TWIN[b][d] : g >= 1 ? TWIN[b + 1][d] : 0 : 0; op.tx[d] = x; op.ty[d] = y2;
    const hx = ox + (set.hi[d] - 1) * U, hy = originDocY + (set.m0 + set.hm[d]) * U - es;
    if (from){ const [R, a0, r0, red] = from.d[d], a = a0 - fly * fly * 2.4, sx = from.x + Math.cos(a) * R, sy = from.y + Math.sin(a) * R + from.y0 - y, vx = x - sx, vy = y2 - sy, l = Math.hypot(vx, vy) || 1, q = Math.sin(Math.PI * e) * amp[d] * 46;
      x = sx + vx * e - vy / l * q; y2 = sy + vy * e + vx / l * q; op.r[d] = mix(r0, r, e); op.red[d] = red * (1 - e); op.twin[d] = e < .001 && d >= from.n ? 1 : 0; }
    else if (e < 1){ const vx = x - hx, vy = y2 - hy, l = Math.hypot(vx, vy) || 1, q = Math.sin(Math.PI * e) * amp[d] * 40; x = hx + vx * e - vy / l * q; y2 = hy + vy * e + vx / l * q; }
    op.x[d] = x; op.y[d] = y2;
    let hot = b === 0 && f < .1 ? (PIECES[op.pc[d]].hot ? 1 : clamp(1 - Math.abs(a[0] / BW - sweep) / .16)) : 0;
    if (hov >= 0 && ((f > .9 ? c : a)[0] / 187 | 0) === hov) hot = 1;
    if (pu < 1){ const w = Math.abs(Math.hypot(x - X - 280 * k, y2 - Y - 260 * k) - pu * 380 * k); if (w < 38 * k) hot = Math.max(hot, (1 - w / (38 * k)) * (1 - pu)); }
    op.flash[d] = hot;
  }
  const was = op.on; op.on = on; return on || was;                                       // one more frame after the last one lands, to hand the dots back
}
function place(p, now){ const w = 1 - p.fix, a = p.a * w; p.cs = Math.cos(a); p.sn = Math.sin(a); p.ox = p.dx * w; p.oy = p.dy * w + (reduce ? 0 : Math.sin(now / 900 + p.ph) * 5 * w); }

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
