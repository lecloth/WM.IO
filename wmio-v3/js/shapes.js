// Dots-form-a-shape engine. A "form" section is pinned; while you scroll through it,
// some of the background dots leave the grid and travel to points of a shape.
// Reusable: any section can hand in its own shape (block 3 = the corridor triangle).
import { registerPin } from './grid.js';
import { tick } from './haptics.js';

export const form = { pin: null, shape: null, key: '', mv: null, tx: null, ty: null, del: null, fl: null, apex: [0, 0], done: false };

/* block 3 shape: the hallway's floor lines seen from the entrance, denser toward the far point */
function corridor(W, H){
  const ax = W / 2, ay = H * 0.32, by = H * 0.92, hw = Math.min(W * 0.46, H * 0.8);
  const L = [ax - hw, by], R = [ax + hw, by], pts = [];
  const side = (b) => { const len = Math.hypot(b[0] - ax, b[1] - ay), n = Math.round(len / 8);
    for (let i = 1; i <= n; i++){ const t = Math.pow(i / n, 1.7); pts.push([ax + (b[0] - ax) * t, ay + (b[1] - ay) * t]); } };
  side(L); side(R);
  const nb = Math.round(hw * 2 / 12); for (let i = 1; i < nb; i++) pts.push([L[0] + (R[0] - L[0]) * i / nb, by]);
  return { pts, apex: [ax, ay] };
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
  const key = W + 'x' + H; if (form.key === key) return;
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
