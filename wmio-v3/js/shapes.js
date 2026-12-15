// Dots-form-a-shape engine. A "form" section is pinned; while you scroll through it,
// some of the background dots leave the grid and travel to points of a shape.
// Reusable: any section can hand in its own shape (block 3 = the corridor triangle).
import { registerPin } from './grid.js';
import { tick } from './haptics.js';
import { state } from './grid.js';

export const form = { pin: null, shape: null, key: '', mv: null, tx: null, ty: null, del: null, fl: null, apex: [0, 0], done: false };

/* block 3 shape: the hallway's two floor light lines and its far opening, placed exactly where the first
   rendered frame of block 4 draws them. The render is cover-fitted to the screen; hall.js publishes its
   geometry in state.hallGeo once loaded (wide or portrait walk), with the wide walk's numbers as the fallback. */
function corridor(W, H){
  const g = state.hallGeo || { aspect: 16 / 9, strips: [[-5.73028, 7.76953], [6.73028, 7.76953], [0.44164, 0.52709], [0.55836, 0.52709]],
    end: [[0.43848, 0.3448], [0.56152, 0.3448], [0.56119, 0.52827], [0.43881, 0.52827]] };
  const s = Math.max(W / g.aspect, H), iw = g.aspect * s, ox = (W - iw) / 2, oy = (H - s) / 2;
  const P = (x, y) => [ox + x * iw, oy + y * s];
  const bottom = (far, near) => { const t = (1 - far[1]) / (near[1] - far[1]); return [far[0] + (near[0] - far[0]) * t, 1]; };
  const fl = P(...g.strips[2]), fr = P(...g.strips[3]), bl = P(...bottom(g.strips[2], g.strips[0])), br = P(...bottom(g.strips[3], g.strips[1]));
  const pts = [];
  const line = (a, b, pw, gap) => { const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
    for (let i = 0; i <= n; i++){ const t = pw ? Math.pow(i / n, pw) : i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } };
  line(fl, bl, 1.5, 8); line(fr, br, 1.5, 8);
  const e = g.end.map(p => P(...p));
  line(e[3], e[0], 0, 6); line(e[0], e[1], 0, 6); line(e[1], e[2], 0, 6);
  return { pts, apex: [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[3][1]) / 2] };
}

export function initForm(){
  const sec = document.getElementById('gather'); if (!sec) return;
  form.pin = registerPin(sec); form.shape = corridor;
}

/* 0 → 1: starts as the section's top passes mid-screen, completes at the end of its pin */
export function formProgress(H){
  const p = form.pin; if (!p) return 0;
  const a = p.top - H * 0.5;
  const v = Math.min(1, Math.max(0, (scrollY - a) / (p.len + H * 0.5)));
  if (v > 0.72 && !form.done){ form.done = true; tick(10); } else if (v < 0.6) form.done = false;
  return v;
}

/* pair grid dots with shape points; sorted by angle round the centre so paths don't cross */
export function assign(W, H, cols, rows, ox, oy, U){
  const key = W + 'x' + H + (state.hallGeo ? 'g' : ''); if (form.key === key) return;
  form.key = key;
  const { pts, apex } = form.shape(W, H); form.apex = apex;
  const n = cols * rows; form.mv = new Int8Array(n); form.tx = new Float32Array(n); form.ty = new Float32Array(n);
  form.del = new Float32Array(n); form.fl = new Float32Array(n);
  let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const idx = []; for (let k = 0; k < n; k++){ const j = (k / cols) | 0, i = k % cols, x = ox + (i - 1) * U, y = oy + (j - 1) * U;
    if (x > 0 && x < W && y > 0 && y < H) idx.push(k); }
  for (let i = idx.length - 1; i > 0; i--){ const j = (r() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const cx = W / 2, cy = H / 2, m = Math.min(pts.length, idx.length);
  const pos = k => [ox + ((k % cols) - 1) * U, oy + (((k / cols) | 0) - 1) * U];
  const mv = idx.slice(0, m).sort((a, b) => { const p = pos(a), q = pos(b); return Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx); });
  const tg = pts.slice(0, m).sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
  mv.forEach((k, i) => { form.mv[k] = 1; form.tx[k] = tg[i][0]; form.ty[k] = tg[i][1]; form.del[k] = r() * 0.42; form.fl[k] = r() * 6.283; });
}
