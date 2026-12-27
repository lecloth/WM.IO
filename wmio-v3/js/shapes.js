// Dots-form-a-shape engine. A "form" section is pinned; while you scroll through it,
// some of the background dots leave the grid and travel to points of a shape.
// Reusable: any section can hand in its own shape (block 3 = the corridor triangle).
import { registerPin } from './grid.js';
import { tick, buzz } from './haptics.js';
import { state } from './grid.js';

// Every form is a pinned section with its own shape; `form` always points at the one in play (a live binding).
const forms = [];
export let form = { mv: null, apex: [0, 0] };
/* block 3 shape: the hallway's two floor light lines and its far opening, placed exactly where the first
   rendered frame of block 4 draws them. The render is cover-fitted to the screen; hall.js publishes its
   geometry in state.hallGeo once loaded (wide or portrait walk), with the wide walk's numbers as the fallback. */
function corridor(W, H){
  const G = state.hallGeo;
  /* the full drawing: every dot of the render's first frame (floor lines, ceiling edges, the three frames, the opening's grid),
     extracted from the frame itself, [x, y, bright] in 0..1 of the render */
  if (G && G.draw){
    const s = Math.max(W / G.aspect, H), iw = G.aspect * s, ox = (W - iw) / 2, oy = (H - s) / 2, pts = [];
    for (const [x, y, b] of G.draw){ const px = ox + x * iw, py = oy + y * s; if (px > -4 && px < W + 4 && py > -4 && py < H + 4) pts.push([px, py, b]); }
    for (let i = pts.length - 1; i > 0; i--){ const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }   // if a small screen has fewer dots than the drawing, drop evenly
    const e = G.end.map(([x, y]) => [ox + x * iw, oy + y * s]);
    return { pts, apex: [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[3][1]) / 2], up: true };
  }
  const g = G || { aspect: 16 / 9, strips: [[-5.73028, 7.76953], [6.73028, 7.76953], [0.44164, 0.52709], [0.55836, 0.52709]],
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

/* block 5 shape: the line "Say hi.", written in dots, left-aligned on the content edge */
const LINE = ['Say hi.'];
function turnLine(W, H){
  const o = document.createElement('canvas'); o.width = W; o.height = H; const c = o.getContext('2d', { willReadFrequently: true });      // read back at once: it stays off the graphics card
  const wrap = document.querySelector('.wrap'), r = wrap.getBoundingClientRect(), left = r.left + (parseFloat(getComputedStyle(wrap).paddingLeft) || 0);
  const L = LINE, font = () => { c.font = `500 ${fs}px "Inter Tight", system-ui, sans-serif`; };
  let fs = W < 720 ? Math.min(W * 0.28, 120, H * 0.3) : Math.min(W * 0.17, 250, H * 0.32); font();
  while (Math.max(...L.map(t => c.measureText(t).width)) > W - left * 2 && fs > 24){ fs -= 4; font(); }
  c.fillStyle = '#fff'; c.textBaseline = 'middle'; L.forEach((t, i) => c.fillText(t, left - fs * 0.04, H * 0.5 + (i - (L.length - 1) / 2) * fs * 1.04));
  const d = c.getImageData(0, 0, W, H).data, st = fs > 150 ? 6 : fs > 120 ? 5 : fs > 64 ? 4 : 3, pts = [];
  for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) if (d[(y * W + x) * 4 + 3] > 140) pts.push([x, y]);
  for (let i = pts.length - 1; i > 0; i--){ const j = (Math.random() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
  return { pts, apex: [W / 2, H / 2] };
}

/* "Say hi." is written by ONE set of dots: the hallway's wall dots write a rough first pass during the dash out
   (hall.js asks for carryN of the points), those exact dots become live dots at the hand-over, and only after the
   render is gone do more dots fly in from the field to refine the letters. Both sides read the same plan. */
let turnPlan = null;
export function getTurnPlan(W, H, carryN){
  const key = W + 'x' + H;
  if (!turnPlan || turnPlan.key !== key) turnPlan = { key, pts: turnLine(W, H).pts, carryN: 0 };
  if (carryN != null) turnPlan.carryN = Math.min(carryN, turnPlan.pts.length);
  return turnPlan;
}
function turnShape(W, H){ const p = getTurnPlan(W, H);
  return { pts: p.pts.map((q, i) => [q[0], q[1], undefined, i < p.carryN ? 1 : 0]), apex: [W / 2, H / 2], late: p.carryN > 0 }; }

export function initForm(){
  const g = document.getElementById('gather');
  if (g){ const pin = registerPin(g);
    state.beats.gather = () => [pin.top + pin.len - innerHeight * 0.25];
    state.lulls.push({ get from(){ return pin.top - innerHeight * 0.66; }, get to(){ return pin.top - innerHeight * 0.32; } });      // the story has left, the street isn't there yet
    forms.push({ id: 'gather', pin, shape: corridor, done: false,
      // starts just after the story lets go, while its question mark is still peeling off (main.js hands each dot over
      // where it is), so the screen is never empty; whole 0.3 screens before its pin ends;
      // switched off once the hallway has fully taken over
      prog: H => state.y > pin.top + pin.len + H ? 0 : (state.y - (pin.top - H * 0.88)) / (pin.len + H * 0.58) }); }
  const t = document.getElementById('turn');
  if (t){ const pin = registerPin(t);
    // in play from the moment the render starts fading (the carried dots sit on their letters), refined once it's gone,
    // held, then the dots go home as the console arrives (rel)
    const tf = { id: 'turn', pin, shape: turnShape, done: false, rel: false };
    tf.prog = H => { const end = pin.top + pin.len; tf.rel = state.y > end; if (tf.rel) return 1 - (state.y - end) / (H * 0.7);
      const S = state.exit ? state.exit.start : pin.top - H * 0.3; return (state.y - S) / ((pin.top - S) + H * 0.8); };
    forms.push(tf);
    state.beats.turn = () => [pin.top + innerHeight * 0.7];
    state.lulls.push({ get from(){ return pin.top - innerHeight * 0.24; }, get to(){ return pin.top + innerHeight * 0.16; } });      // the city has gone, the words aren't there yet
    // "Say hi." keeps the phones' cadence: half speed straight on from the end of the phones' zone until it lets go
    state.zones.push({ id: 'turn', get from(){ const ph = state.zones.find(z => z.id === 'phones'); return ph ? ph.to : pin.top - innerHeight; },
      get to(){ return pin.top + pin.len + innerHeight * 0.7; }, k: 0.5 }); }
}

/* 0 → 1 for the form in play; 0 when none is */
export function formProgress(H){
  for (const f of forms){
    const v = Math.min(1, Math.max(0, f.prog(H)));
    if (v > 0){
      if (form !== f) form = f;
      if (v > 0.72 && !f.done){ f.done = true; f.id === 'turn' ? buzz([10, 40, 18]) : tick(10); const ap = f.apex || [innerWidth / 2, innerHeight / 2]; state.ripple && state.ripple(f.id === 'turn' ? innerWidth * 0.3 : ap[0], f.id === 'turn' ? innerHeight * 0.5 : ap[1], f.id); } else if (v < 0.6) f.done = false;
      return v; }
  }
  return 0;
}

/* the same, ahead of time: so the frame the drawing starts in has nothing left to work out */
export function readyForm(id, ...a){ const f = forms.find(f => f.id === id), was = form; if (!f) return; form = f; assign(...a); form = was; }
/* pair grid dots with shape points; sorted by angle round the centre so paths don't cross */
export function assign(W, H, cols, rows, ox, oy, U){
  const key = form.id + W + 'x' + H + (state.hallGeo ? 'g' : '') + (form.id === 'turn' && turnPlan ? ':' + turnPlan.carryN : ''); if (form.key === key) return;
  form.key = key;
  const { pts, apex, up, late } = form.shape(W, H); form.apex = apex;
  const n = cols * rows; form.mv = new Int8Array(n); form.tx = new Float32Array(n); form.ty = new Float32Array(n);
  form.del = new Float32Array(n); form.fl = new Float32Array(n); form.lk = new Uint8Array(n); form.dim = new Uint8Array(n); form.carry = new Uint8Array(n); form.px = new Float32Array(n).fill(NaN); form.py = new Float32Array(n).fill(NaN);
  let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  /* the carried letters of "Say hi." go to the very dots that sat on the wall where the hallway's dots lifted off
     (plan.src: their place on the wall, counted from the dot nearest the screen's centre, as main.js counts them) */
  const taken = new Uint8Array(n); let rest = pts;
  if (late && turnPlan && turnPlan.src){
    const i0 = Math.round((W / 2 - ox) / U) + 1, j0 = Math.round((H / 2 - oy) / U) + 1; rest = [];
    pts.forEach((t, j) => { const sb = t[3] ? turnPlan.src[j] : null, k = sb ? (j0 + sb[1]) * cols + (i0 + sb[0]) : -1;
      if (sb && sb[0] + i0 >= 0 && sb[0] + i0 < cols && sb[1] + j0 >= 0 && sb[1] + j0 < rows && !taken[k]){
        taken[k] = 1; form.mv[k] = 1; form.tx[k] = t[0]; form.ty[k] = t[1]; form.fl[k] = r() * 6.283; form.carry[k] = 1; form.del[k] = -1; }
      else if (!t[3]) rest.push(t); }); }
  const idx = []; for (let k = 0; k < n; k++){ const j = (k / cols) | 0, i = k % cols, x = ox + (i - 1) * U, y = oy + (j - 1) * U;
    if (x > 0 && x < W && y > 0 && y < H && !taken[k]) idx.push(k); }
  for (let i = idx.length - 1; i > 0; i--){ const j = (r() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const cx = W / 2, cy = H / 2, m = Math.min(rest.length, idx.length);
  const pos = k => [ox + ((k % cols) - 1) * U, oy + (((k / cols) | 0) - 1) * U];
  const round = (a, at) => a.slice(0, m).map(v => { const p = at(v); return [Math.atan2(p[1] - cy, p[0] - cx), v]; }).sort((p, q) => p[0] - q[0]).map(p => p[1]);      // each angle worked out once, not at every comparison
  const mv = round(idx, pos), tg = round(rest, p => p);
  // up: built from the ground up (floor first, ceiling last, the opening's grid fills in at the end)
  mv.forEach((k, i) => { const t = tg[i]; form.mv[k] = 1; form.tx[k] = t[0]; form.ty[k] = t[1]; form.fl[k] = r() * 6.283;
    form.dim[k] = t[2] === 0 ? 1 : 0; form.carry[k] = t[3] ? 1 : 0;
    form.del[k] = up ? Math.min(0.42, (1 - t[1] / H) * 0.34 + (t[2] === 0 ? 0.06 : 0) + r() * 0.05)
      : late ? (t[3] ? -1 : 0.28 + r() * 0.2)            // carried dots are already on their letters; the rest refine after the render
      : r() * 0.42; });
}
