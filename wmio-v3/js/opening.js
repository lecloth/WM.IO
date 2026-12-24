// The opening: the studio's mark, broken into nine pieces, for the visitor to put back together. It is drawn by the
// field's own dots, there is no copy: each one leaves its place in the grid empty (picked where the field is quiet, behind
// the words and the mark), flies to the mark, and goes home as the page is scrolled away. main.js moves and paints them
// with the same physics and inks as every other dot; this file only says where each one belongs right now.
import { docTop } from './grid.js';
import { tick, buzz } from './haptics.js';

const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, mix = (a, b, t) => a + (b - a) * t, io = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const back = u => 1 + 2.1 * Math.pow(u - 1, 3) + 1.1 * Math.pow(u - 1, 2);               // a piece runs a touch past its spot, then sits
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches;
const U = 16, ARRIVE = 1300, SNAP = 420, SWEEP = 900, AWAY = 0.6;                      // ms, ms, ms, screens of scroll until every dot is home
const BW = 560, CY = 232, LEFT = 8, RIGHT = 550, SPAN = 400;                             // the drawing's own units: width, the mark's middle, its edges, the height its pieces need

/* the mark (the same path as the header's), a little heavier, read back as dots */
const PATH = 'M0 0 C9.105 0 15.895 65 25 65 C34.105 65 40.895 0 50 0 C59.105 0 65.895 65 75 65 C84.105 65 90.895 0 100 0 L100 65 C109.105 65 115.895 0 125 0 C134.105 0 140.895 65 150 65 C159.105 65 165.895 0 175 0 C184.105 0 190.895 65 200 65 M235 9.75V65';
function markDots(){
  const c = document.createElement('canvas'); c.width = BW; c.height = 400; const g = c.getContext('2d', { willReadFrequently: true });
  g.translate(18, 170); g.scale(1.76, 1.9); g.lineWidth = 11.5; g.strokeStyle = g.fillStyle = '#fff'; g.stroke(new Path2D(PATH));
  g.beginPath(); g.ellipse(271.55, 37.4, 23.8, 27.6, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(217.5, 60, 8, 0, 7); g.fill();
  const d = g.getImageData(0, 0, BW, 400).data, out = [], P = 9;
  for (let y = P / 2; y < 400; y += P) for (let x = P / 2; x < BW; x += P) if (d[((y | 0) * BW + (x | 0)) * 4 + 3] > 140) out.push([x, y]);
  return out;
}
/* the nine pieces: where each one sits in the mark, and how far it has fallen out of place (x, y, turn) */
const PIECES = [[42, -8, -52, -.42], [106, -26, 74, .34], [168, 14, -88, .5], [214, -20, 66, -.6], [262, 24, -70, .44], [318, 6, 96, -.32], [374, 30, -58, -.5], [428, -4, 70, .62], [500, 14, -62, .4]]
  .map(([x, dx, dy, a], i) => ({ x, dx, dy, a, ph: i * 1.9, at: 0, fix: 0 }));             // at: when it was mended

let slot = null, note = null, dots = null, start = 0, whole = 0, key = '';
export const op = { n: 0, k: 1, away: null, m0: 0, mn: 0, cols: 0, on: false, tap: null };   // away: which places in the grid are empty, by page row and column; tap: a press since the last frame [x, y]

export function initOpening(){
  slot = document.getElementById('heroMark'); note = document.getElementById('heroNote'); if (!slot) return;
  dots = markDots(); const n = op.n = dots.length;
  for (const a of ['tx', 'ty', 'bx', 'by', 'e', 'flash', 'del', 'arc', 'dx', 'dy', 'vx', 'vy', 'hh', 'px', 'py']) op[a] = new Float32Array(n);
  for (const a of ['hi', 'hm']) op[a] = new Int32Array(n); op.pc = new Uint8Array(n); op.was = new Uint8Array(n);
  dots.forEach((d, i) => { let b = 0; PIECES.forEach((p, j) => { if (Math.abs(p.x - d[0]) < Math.abs(PIECES[b].x - d[0])) b = j; }); op.pc[i] = b; });
  say();
}
const left = () => PIECES.reduce((s, p) => s + (p.at ? 0 : 1), 0);
function say(){ if (!note) return; const n = left();
  note.textContent = n === 9 ? (coarse ? 'This one’s broken. Tap the pieces.' : 'This one’s broken. Run your cursor over it.') : n ? `${n} ${n > 1 ? 'pieces' : 'piece'} left` : 'There. Much better.'; }

/* place the mark in its slot and pick the dots that draw it. quiet: the boxes the field goes quiet behind, on the page */
export function layoutOpening(W, H, cols, rows, originX, originDocY){
  if (!op.n) return;
  const r = slot.getBoundingClientRect(), top = docTop(slot), wide = r.width > 0 && matchMedia('(min-width:1024px)').matches;
  const room = wide ? r.height : r.height - 24;                                          // phones: the note sits right under the pieces
  const k = op.k = Math.min(r.width / (RIGHT - LEFT + (wide ? 0 : 56)), room / SPAN), X = wide ? r.right - RIGHT * k : r.left + r.width / 2 - (LEFT + RIGHT) / 2 * k, Y = top + room / 2 - CY * k;
  op.X = X; op.Y = Y;
  if (note){ note.style.left = (X + (LEFT + RIGHT) / 2 * k - r.left) + 'px'; }
  const ox = ((originX % U) + U) % U, m0 = Math.ceil(-originDocY / U), mn = Math.ceil(H / U) + 1, now = [W, H, cols, ox, m0, Math.round(X), Math.round(Y), k.toFixed(3)].join();
  if (now === key) return; key = now;
  op.cols = cols; op.m0 = m0; op.mn = mn; op.away = new Uint8Array(mn * cols); op.was.fill(0); op.dx.fill(0); op.dy.fill(0); op.vx.fill(0); op.vy.fill(0); op.px.fill(NaN);
  const boxes = [...document.querySelectorAll('.hero [data-quiet]')].map(el => { const b = el.getBoundingClientRect(), t = docTop(el); return [b.left - 20, t - 20, b.right + 20, t + b.height + 20]; });
  const quiet = [], other = [];
  for (let m = 0; m < mn; m++) for (let i = 0; i < cols; i++){ const x = ox + (i - 1) * U, y = originDocY + (m0 + m) * U; if (x < 4 || x > W - 4 || y < 4 || y > H - 4) continue;
    (boxes.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]) ? quiet : other).push([i, m, x, y]); }
  let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, mixUp = a => { for (let i = a.length - 1; i > 0; i--){ const j = (rnd() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const homes = mixUp(quiet).concat(mixUp(other)).slice(0, op.n), cx = X + BW / 2 * k, cy = Y + CY * k;
  // paired by angle round the mark's middle, so the paths don't cross
  const ang = (x, y) => Math.atan2(y - cy, x - cx), order = dots.map((d, i) => i).sort((a, b) => ang(X + dots[a][0] * k, Y + dots[a][1] * k) - ang(X + dots[b][0] * k, Y + dots[b][1] * k));
  homes.sort((a, b) => ang(a[2], a[3]) - ang(b[2], b[3]));
  op.live = Math.min(op.n, homes.length);
  order.forEach((d, j) => { const h = homes[Math.min(j, homes.length - 1)]; op.hi[d] = h[0]; op.hm[d] = h[1]; op.del[d] = dots[d][0] / BW * .7 + rnd() * .3; op.arc[d] = (rnd() * 2 - 1) * 40; });
}
/* the mark builds itself once the words are set (and not at all if the page opens further down) */
export function startOpening(y, H){ start = reduce || y > H * AWAY ? -1e9 : performance.now(); }

/* where every dot is this frame. y: the clock. Returns false when they are all home (nothing to do) */
export function openingFrame(now, y, ox, originDocY, H, ptr){
  if (!op.n || !start || !op.away) return false;
  const gone = clamp(y / (H * AWAY)); if (gone >= 1 && !op.on) return false;
  const arrive = clamp((now - start) / ARRIVE), k = op.k, X = op.X, Y = op.Y - y;
  if (arrive >= 1 && gone < .25 && left()){ if (op.tap) touch(op.tap[0], op.tap[1], now, true); else if (ptr.on) touch(ptr.x, ptr.y, now, false); }
  op.tap = null;
  for (const p of PIECES){ const u = !p.at ? 0 : reduce ? 1 : clamp((now - p.at) / SNAP); p.fix = u <= 0 ? 0 : u >= 1 ? 1 : back(u); p.hot = p.at && u < 1 ? 1 : 0; place(p, now); }
  const sweep = whole && now - whole < SWEEP + 300 ? (now - whole) / SWEEP * 1.25 - .1 : -9;   // whole again: one touch of pink runs through it
  let on = false;
  for (let d = 0; d < op.n; d++){
    const a = io(clamp((arrive - op.del[d] * .4) / .6)), l = io(clamp((gone - op.del[d] * .45) / .55)), e = op.e[d] = a * (1 - l), p = PIECES[op.pc[d]], c = dots[d];
    op.away[op.hm[d] * op.cols + op.hi[d]] = e > 0 ? 1 : 0; if (e <= 0) continue; on = true;
    const lx = c[0] - p.x, ly = c[1] - CY, tx = X + (p.x + p.ox + lx * p.cs - ly * p.sn) * k, ty = Y + (CY + p.oy + lx * p.sn + ly * p.cs) * k;
    const hx = ox + (op.hi[d] - 1) * U, hy = originDocY + (op.m0 + op.hm[d]) * U - y, vx = tx - hx, vy = ty - hy, L = Math.hypot(vx, vy) || 1, bow = Math.sin(Math.PI * e) * op.arc[d];
    op.tx[d] = tx; op.ty[d] = ty; op.bx[d] = hx + vx * e - vy / L * bow; op.by[d] = hy + vy * e + vx / L * bow;
    op.flash[d] = p.hot ? 1 : clamp(1 - Math.abs(c[0] / BW - sweep) / .16);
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
