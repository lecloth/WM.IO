// Block 4: the street. A rendered walk, moved by the scroll. You walk up to each of the three signs, step back and turn to it; the sign you're
// heading for is the one that's lit. The signs never leave their walls: what's printed on them is part of the street until you stand in front,
// and from there it's a live web layer in the exact same spot. Then the phones, and a way out through the city into the live dot field.
import { registerPin, measurePins, state } from './grid.js';
import { tick, buzz } from './haptics.js';
import { onFrame } from './clock.js';
import { initDemo1 } from './demo1.js';
import { initDemo2 } from './demo2.js';
import { initDemo3 } from './demo3.js';
import { getTurnPlan } from './shapes.js';
import { initWalk, board, rigAt, seen } from './walk.js';
import { wait, work } from './wind.js';

const BUILD = 130;          // scroll units the street takes to put itself together
const SLIM = { dir: 'assets/street-phone/', w: 1280, upTo: 0.7 };   // the strips for upright phones (tools/street/phone.py cuts them), and up to which width / height a screen counts as one
const HOLD = 4;             // and those where you simply stand at a sign
const LEGS = [84, 112, 112, 72];   // to the first sign, to the second, to the third, to the phones
const CLUB = [58, 88];      // between the second and the third you stop once more, at midnight_club: the way there, and on to the sign
const WALK = 0.31;          // how fast the clock may run on the way: turning round takes its time
const FIN = 330, GLIDE = 95; // scroll units for the phones, and for the way out of the city. The phones' timeline, in those units:
// the city's dots draw their outlines · rise 19 · front with the lift's two apps live 36 · turn to three-quarter, tilt 72 · drift across the
// back while the camera closes in 114 → 150 · they come round again with the ad and its orders live 194 · at 268 they melt back into the dots, which fly home to their windows
// painted on the two shutters you pass: middle of the shutter, its width, height and side of the street, and how it's written (on a square of S)
const lines = (g, S, rows, x, y, size, lead) => { g.font = `500 ${size * S}px 'Inter Tight', sans-serif`; if ('letterSpacing' in g) g.letterSpacing = -0.045 * size * S + 'px'; rows.forEach((r, i) => g.fillText(r, x * S, (y + i * lead) * S)); };
const MURALS = [
  { at: [2.51, 3.8, 1.3], size: [2.6, 2.6, 1], draw(g, S){ lines(g, S, ['We', 'designed', 'this', 'street', 'too.'], .05, .2, .19, .165); } },
  { at: [-2.51, 9.9, 1.3], size: [2.6, 2.6, -1], draw(g, S){ lines(g, S, ['No parking.', 'Keep', 'scrolling.'], .06, .27, .185, .17); } }];
const FT = Object.fromEntries(Object.entries({ rise: 19, front: 36, turn: 72, drift: 114, end: 150, face: 194, gone: 268 }).map(([k, v]) => [k, v / FIN]));
const sm = t => t * t * (3 - 2 * t);
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

export async function initHall(){ const done = wait('street'); try { await street(); } finally { done(); } }
async function street(){
  const sec = document.getElementById('hall'); if (!sec) return;
  const cv = document.getElementById('hallCv');
  const pinEl = sec.querySelector('.hall-pin');
  const cards = [...sec.querySelectorAll('.pop')];
  initDemo1(); initDemo2(); initDemo3();
  // the 3D finale loads on its own: if it ever fails (a missing file, no WebGL), the rest of the site still runs
  let fin = null, finAsked = false;
  const bringPhones = async () => { if (finAsked) return; finAsked = true; try { const m = await import('./finale.js'); fin = m.initFinale(pinEl, FT); await fin.ready; } catch (e) { console.warn('finale off:', e.message); } };
  // held upright, a phone sees only the middle of each picture: it gets just that strip. Nothing heavy comes down before you start scrolling, and most of it only once you're well into the bakery's story
  const slim = () => innerWidth / innerHeight < SLIM.upTo, small = slim(); if (!small) bringPhones().then(wait('phones'));
  // the rendered street (tools/street makes it): its pictures, its shape, and what's printed on the signs
  const tries = ['assets/street/'];
  let base = null, data = null;
  for (const t of tries){ try { const r = await fetch(t + 'screens.json'); if (!r.ok) continue; const d = await r.json(); if (!d.have || !d.have.length) continue; base = t; data = d; break; } catch (e) {} }
  if (!data) return;
  const EXT = data.ext || 'jpg', BAKED = !!data.baked;          // baked: the render already draws the screens in their frames
  const IA = data.w / data.h;                                     // the render's aspect
  state.hallGeo = data.end && data.strips ? { strips: data.strips, end: data.end, aspect: IA, draw: data.draw || null, wall: data.wall || null } : null;
  const N = data.frames, have = data.have;
  const imgs = new Map();
  let need = true;
  const load = f => { if (imgs.has(f)) return; const im = new Image(); im.decoding = 'async';
    im.onload = () => { need = true; }; im.src = base + 'f' + String(f).padStart(4, '0') + '.' + EXT; imgs.set(f, im); };
  // drawn on the graphics card, between the frames (walk.js); where that isn't possible, the frames themselves, as before
  const walk = await initWalk(cv, { ...data, base, ext: EXT, murals: MURALS, slim: small ? SLIM : null, wait: small }), ctx = walk ? null : cv.getContext('2d');
  if (walk && !small) work(() => walk.prime(true));
  const drawn = () => { state.readyForm && state.readyForm(); return true; }; work(drawn, () => setTimeout(drawn, 600));
  if (!walk) have.forEach(load); else if (small){ const go = () => { if (scrollY > 8) walk.start(); if (scrollY > sec.offsetTop * 0.4){ walk.more(); removeEventListener('scroll', go); } }; addEventListener('scroll', go, { passive: true }); go(); }

  const path = data.path, N1 = data.assemble || 1, NA = N1, popAt = data.stops, finAt = data.phones, camY = f => rigAt(path, f).p[1];
  // the last frames are still (the camera has stepped out and stopped): that's where the render hands over to the live dots
  let stopF = N; while (stopF > 1 && camY(stopF - 1) >= camY(N) - 1e-4) stopF--;

  /* timeline: it builds, you walk to each sign and stand there, then the phones, then out */
  const segs = []; let f0 = 1;
  // a leg of the walk moves at an even pace for the eye, whether it's turning or walking: S is how much you've seen go by up to each frame
  const leg = (to, len, more) => { const S = [0]; for (let f = f0; f < to; f++){ const a = path[f - 1], b = path[f]; S.push(S[S.length - 1] + Math.hypot((b[3] - a[3]) / 40, Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.7)); }
    segs.push({ leg: [f0, to], S, len, ...more }); f0 = to; };
  segs.push({ walk: [1, NA], len: BUILD, m: [1, 0] }); f0 = NA;
  popAt.forEach((f, i) => { const via = data.club > f0 && data.club < f;                 // no sign there, just a cat who'd rather you didn't
    if (via){ leg(data.club, CLUB[0], { to: -1, from: i - 1, club: 1 }); segs.push({ f: data.club, hold: -1, len: HOLD }); }
    leg(f, via ? CLUB[1] : LEGS[i], { to: i, from: via ? -1 : i - 1, club: via ? -1 : 0 }); segs.push({ f, hold: i, len: HOLD }); });
  leg(finAt, LEGS[3], { to: -1, from: popAt.length - 1 }); segs.push({ f: finAt, fin: true, len: FIN });
  // after the phones: a slow glide out of the city, then the still frames where the render hands over to the page's own dots
  segs.push({ walk: [finAt, stopF], len: GLIDE, m: [0, 1] }, { walk: [stopF, N], len: N - stopF, m: [1, 1] });
  const lenOf = g => g.len;
  const along = (g, u) => { const t = Math.min(1, u / g.len), t2 = t * t, t3 = t2 * t, [a, b] = g.walk, [m0, m1] = g.m;      // a smooth curve from a to b that leaves at pace m0 and arrives at m1
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * g.len * m0 + (3 * t2 - 2 * t3) * b + (t3 - t2) * g.len * m1; };
  const gait = t => 0.7 * t + 0.3 * sm(t);                                         // sets off gently, arrives gently (the clock slows down round the stops as well)
  const stride = (g, e) => { const { S } = g, d = e * S[S.length - 1]; let a = 0, b = S.length - 1; while (b - a > 1){ const m = (a + b) >> 1; if (S[m] <= d) a = m; else b = m; } return g.leg[0] + a + (S[b] > S[a] ? (d - S[a]) / (S[b] - S[a]) : 0); };
  const units = segs.reduce((s, g) => s + lenOf(g), 0);
  /* the phones' dot outlines start building while you still walk towards the wall (never in front of a still screen):
     from APP units before the finale to 16% into it; the wall's dots grow with the wall as the camera closes in */
  let finU = 0; for (const g of segs){ if (g.fin) break; finU += lenOf(g); }
  const APP = LEGS[3] * 0.42;                                    // by then you're looking at the city again
  /* the city's windows are dots on a grid: where dot (i, k) is on screen right now, and how big; and which ones are out flying */
  const GD = data.grid; let here = rigAt(path, 1);
  state.wallAt = (i, k, y = here) => { const { iw, ih, ox, oy } = fit(), q = seen(i * GD.step, data.far, k * GD.step, y); return [ox + (0.5 + 0.5 * q[0] / (q[2] * data.tan[0])) * iw, oy + (0.5 - 0.5 * q[1] / (q[2] * data.tan[1])) * ih, 0.022 / (q[2] * data.tan[0]) / 2 * iw]; };
  const gone = new Uint8Array(GD.nx * GD.nz); state.gone = { out(i, k){ gone[(k - GD.k0) * GD.nx + i - GD.i0] = 255; } };
  sec.style.height = `calc(100svh + ${Math.round(units * 1.6)}svh)`;
  const pin = registerPin(sec); measurePins();
  // the phones get more screen time: the clock runs at half speed from their approach to the end of the finale
  state.zones.push({ id: 'phones', get from(){ return pin.top + (finU - APP) / units * pin.len; }, get to(){ return pin.top + pin.len; }, k: 0.5 });
  state.beats.city = () => [pin.top + (finU + FIN + 2) / units * pin.len];                      // every dot is back in its window: the city, lit, before you leave it
  // the story's beats here: each screen fully out, the phones in their outlines, and the line written on the wall
  const uAt = u => pin.top + u / units * pin.len;
  state.zones.push({ id: 'walk', get from(){ return uAt(BUILD + 20); }, get to(){ return uAt(finU - APP); }, k: WALK });
  if (NA > 1){ state.beats.built = () => [pin.top + (BUILD - 12) / units * pin.len];          // the street, finished: a stop of its own (its last pieces are down a little before the end)
    state.lulls.push({ get from(){ return pin.top + (BUILD - 12) / units * pin.len + 2; }, get to(){ return pin.top + BUILD / units * pin.len; } });
    state.zones.push({ id: 'build', get from(){ return pin.top; }, get to(){ return pin.top + BUILD / units * pin.len; }, k: 0.45 }); }
  state.beats.hall = () => { const out = []; let u = 0;
    for (const g of segs){ const len = lenOf(g); if (g.hold !== undefined) out.push(u + len * 0.5); if (g.fin) out.push(u + len * (FT.front + FT.turn) / 2, u + len * (FT.drift + FT.end) / 2, u + len * (FT.face + FT.gone) / 2); u += len; }   // the phones: the lift, their backs, the ad
    return out.map(x => pin.top + x / units * pin.len); };

  let W = 0, H = 0, DPR = 1;
  function size(){ DPR = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); need = true; if (walk && walk.slim && !slim()) walk.through(null); }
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
    const p = clamp((state.y - pin.top) / Math.max(1, pin.len)); let u = p * units;
    for (const g of segs){ const len = lenOf(g);
      if (u <= len || g === segs[segs.length - 1]){
        if (g.walk) return { f: along(g, u), pop: -1, near: [0, 0, 0], past: -1, fq: -1 };
        if (g.fin) return { f: g.f, pop: -1, near: [0, 0, 0], past: -1, fq: u / len };
        if (g.leg){ const e = gait(u / len), near = [0, 0, 0]; if (g.to >= 0) near[g.to] = sm(clamp((e - 0.42) / 0.58)); if (g.from >= 0) near[g.from] = 1 - sm(clamp(e / 0.5));
          return { f: stride(g, e), pop: -1, near, past: g.from, fq: -1, club: g.club > 0 ? sm(clamp((e - 0.42) / 0.58)) : g.club < 0 ? 1 - sm(clamp(e / 0.5)) : 0 }; }
        return { f: g.f, pop: g.hold, near: [0, 1, 2].map(i => i === g.hold ? 1 : 0), past: -1, fq: -1, club: g.hold < 0 ? 1 : 0 }; }
      u -= len; }
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  // the signs keep the shape they have in the street. How big a sign gets in front of you depends on the screen: you step closer until it fills the right part of it
  const upright = () => W / H < 1.08;                                                // phones and upright tablets: the sign is wider than the screen, so its words are laid out for a tall one
  const stepIn = i => { const { iw, ih } = fit(), g = rigAt(path, popAt[i]), b = data.boards[i], d = seen(b[0], b[1], b[2], g)[2], q = board(b, g, data.tan), wd = Math.hypot(q[1][0] - q[0][0], 0) * iw, ht = (q[3][1] - q[0][1] + q[2][1] - q[1][1]) / 2 * ih;
    const want = upright() ? (H - 132) / ht : Math.min(W * 0.64 / wd, Math.max(H - 220, H * 0.7) / ht); return [Math.max(-0.5, Math.min(0, d * (1 - 1 / want))), Math.max(1, want)]; };      // bigger: by zooming, so you stay right where the picture was taken and it stays perfectly clean. Smaller: a step back
  function quad(i, eye){                                         // a sign's corners on the screen, in px: top left, top right, bottom right, bottom left
    const { iw, ih, ox, oy } = fit(); return board(data.boards[i], eye, data.tan).map(([x, y, z]) => [ox + x * iw, oy + y * ih, z]);
  }
  /* the street leans a little with your pointer, once it's built: that's what makes it a place and not a film. In front of a sign it's hardly there */
  const lean = [0, 0, 0], still = matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches; let mx = 0, my = 0, lx = 0, ly = 0;
  if (!still) addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  function leanTo(w, u){
    if (still || !walk) return; lx += (mx - lx) * 0.06; ly += (my - ly) * 0.06; if (Math.abs(mx - lx) + Math.abs(my - ly) < 0.002){ lx = mx; ly = my; }
    const k = clamp((w.f - NA + 6) / 12) * clamp((finU - APP - u) / 14) * (1 - 0.72 * Math.max(...w.near, w.club || 0));
    lean[0] = lx * 0.016 * k; lean[1] = -ly * 0.007 * k; lean[2] = lx * 0.1 * k * (1 - Math.max(...w.near, w.club || 0)); }      // at a stop you only turn your head: shifted aside, the picture would have to be patched
  function adj(m){ return [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]]; }
  function mul(a, b){ const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){ let s = 0; for (let k = 0; k < 3; k++) s += a[3*i+k] * b[3*k+j]; c[3*i+j] = s; } return c; }
  function basis(p){ const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
    const v = adj(m); const x = [v[0]*p[3][0]+v[1]*p[3][1]+v[2], v[3]*p[3][0]+v[4]*p[3][1]+v[5], v[6]*p[3][0]+v[7]*p[3][1]+v[8]];
    return mul(m, [x[0], 0, 0, 0, x[1], 0, 0, 0, x[2]]); }
  function warp(el, w, h, d){ let t = mul(basis(d), adj(basis([[0, 0], [w, 0], [w, h], [0, h]]))); t = t.map(x => x / t[8]);
    el.style.transform = `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`; }

  /* the way out writes the next line: as you glide out of the city its windows go dark one by one, and each one's dot flies
     to "Say hi." The ones about to slip past the edge of the screen go first; most of those still in view at the end stay, and
     become the page's own dots. The layer fades with the render, and the live dots underneath have the same line written */
  const tb = document.createElement('canvas'); tb.className = 'burst'; tb.setAttribute('aria-hidden', 'true'); pinEl.appendChild(tb);
  const tctx = tb.getContext('2d'); let tPairs = null, tKey = '', tShown = false, tDone = false;
  const tStart = finU + FIN + 6, tEnd = units - (N - stopF) - 1;                         // written before the render starts fading
  function buildTurn(){
    if (!state.exit) return null; const y0 = rigAt(path, finAt), y1 = rigAt(path, N), ca = Math.floor(W / 32) - 1, cb = Math.floor(H / 32) - 1, on = ([x, y], m) => x > m && x < W - m && y > m && y < H - m, out = [], mid = [];
    for (let i = GD.i0; i < GD.i0 + GD.nx; i++) for (let k = GD.k0; k < GD.k0 + GD.nz; k++){ const a = i, b = GD.mid - k, p = state.wallAt(i, k, y0); if (Math.abs(a) > ca || Math.abs(b) > cb || !on(p, 8) || k < 0) continue;
      (on(state.wallAt(i, k, y1), -20) ? mid : out).push({ i, k, a, b, p }); }
    const mix = l => { for (let i = l.length - 1; i > 0; i--){ const j = (Math.random() * (i + 1)) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
    for (const w of out){ const q = state.wallAt(w.i, w.k, y1); w.far = Math.max(Math.abs(q[0] / W - 0.5), Math.abs(q[1] / H - 0.5)) + Math.random() * 0.7; }
    const pick = out.sort((a, b) => b.far - a.far).slice(0, Math.min(620, Math.round(out.length * 0.72))).concat(mix(mid).slice(0, Math.round(mid.length * 0.2))), inMid = new Set(mid);      // the further out, the likelier to go: no edge to where they left from
    // these exact points become the live dots' carried letters (the plan is shared with shapes.js)
    const plan = getTurnPlan(W, H, pick.length), m = plan.carryN, tg = plan.pts.slice(0, m).map((p, j) => ({ p, j })), from = pick.slice(0, m);
    const cx = tg.reduce((s, t) => s + t.p[0], 0) / m, cy = tg.reduce((s, t) => s + t.p[1], 0) / m, ang = p => Math.atan2(p[1] - cy, p[0] - cx);
    from.sort((a, b) => ang(a.p) - ang(b.p)); tg.sort((a, b) => ang(a.p) - ang(b.p));
    plan.src = []; from.forEach((w, i) => { plan.src[tg[i].j] = [w.a, w.b]; });     // which window writes which point
    return from.map((w, i) => ({ i: w.i, k: w.k, b: tg[i].p, dl: inMid.has(w) ? 0.2 + Math.random() * 0.25 : Math.random() * 0.24, cv: (Math.random() - 0.5) * 60 }));
  }
  function drawTurn(u, f, op){
    const t = clamp((u - tStart) / Math.max(1, tEnd - tStart));
    if (t <= 0 || op <= 0.01){ if (tShown){ tctx.clearRect(0, 0, tb.width, tb.height); tShown = false; } return; }
    const D = Math.min(devicePixelRatio || 1, 2), key = W + 'x' + H;
    if (tKey !== key || !tPairs){ tKey = key; tPairs = buildTurn(); if (!tPairs) return; tb.width = Math.round(W * D); tb.height = Math.round(H * D); }
    tctx.setTransform(D, 0, 0, D, 0, 0); tctx.clearRect(0, 0, W, H); tShown = true;
    if (t >= 1 && !tDone){ tDone = true; tick(10); } else if (t < 0.9) tDone = false;
    for (const p of tPairs){ const k = clamp((t - p.dl) / 0.55); if (k <= 0) continue; const e = ease(k); state.gone.out(p.i, p.k);
      const [ax, ay, r0] = state.wallAt(p.i, p.k), nx = p.b[0] - ax, ny = p.b[1] - ay, L = Math.hypot(nx, ny) || 1, arc = Math.sin(Math.PI * e) * p.cv;
      const x = ax + nx * e - ny / L * arc, y = ay + ny * e + nx / L * arc, r = (r0 * (1 - e) + 1.6 * e) * (1 + Math.sin(Math.PI * e) * 0.8);
      tctx.fillStyle = `rgba(${e > 0.98 ? '236,240,238' : '200,218,218'},${(0.95 * op).toFixed(3)})`;
      tctx.beginPath(); tctx.arc(x, y, r, 0, 6.283); tctx.fill(); }
  }

  /* The cats. Each does one thing: once when you get there, and again when you touch them. Nothing says so, and their names are only on the
     signs next to them; the buttons are just where they sit. Tap one and it also makes its own face, and on a phone you feel it: Farhood purrs, Hassan bats three times, Zitouni is two blinks, Bayouthi is one short no */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, env = (t, all, a, z) => sm(clamp(Math.min(t / a, (all - t) / z)));
  const swing = (a, d) => Math.round((d / a.swing + 1) / 2 * (a.n - 1));
  const DO = {
    farhood: { say: 'Farhood, the cat from midnight_club. Say hi', face: '(=^.^=)/', feel: [12, 24, 12, 24, 12, 24, 12, 24, 12, 24, 12, 24, 12], wait: 0.5, all: 1.9, at: (t, a) => swing(a, a.swing * env(t, 1.9, 0.28, 0.42) * Math.sin(2 * Math.PI * 1.7 * t)) },                    // waves, three times and a bit
    hassan: { say: 'Hassan, a cat on top of the sign', face: '(=o.o=)!', feel: [18, 210, 14, 230, 10], wait: 2.4, all: 2.1, at: (t, a) => swing(a, a.swing * env(t, 2.1, 0.4, 0.6) * Math.sin(2 * Math.PI * 1.15 * t)) },                               // bats at nothing
    zitouni: { say: 'Zitouni, a cat in the dark', face: '(=-.-=)', feel: [8, 120, 8], wait: 1.8, all: 0.62, again: () => 4 + 4 * Math.random(), at: (t, a) => { const c = t < 0.2 ? t / 0.2 : t < 0.3 ? 1 : (0.62 - t) / 0.32; return Math.round((a.n - 1) * sm(clamp(c))); } },      // blinks. That's all you see of him
    bayouthi: { say: 'Bayouthi, a cat at his own table', face: '(=¬_¬=)', feel: [34], wait: 1.6, all: 3.4, at: (t, a) => Math.round((a.n - 1) * env(t, 3.4, 0.75, 0.95)) } };      // looks at you, then away. You're not on the list
  const cats = walk ? (data.acts || []).map((a, i) => { const d = DO[a.name], el = document.createElement('button'), c = { a, i, d, el, t: -1, wait: 0, been: false };
    el.type = 'button'; el.className = 'cat'; el.setAttribute('aria-label', d.say); el.style.visibility = 'hidden'; pinEl.appendChild(el);
    const face = document.createElement('span'); face.setAttribute('aria-hidden', 'true'); face.textContent = d.face; el.appendChild(face); el.addEventListener('click', () => { face.className = ''; void face.offsetWidth; face.className = 'hi'; buzz(d.feel); });
    const go = () => { if (c.t < 0 && walk.ready(i)){ c.t = 0; c.wait = 0; } }; el.addEventListener('click', go); el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') go(); }); return c; }) : [];
  let catT = 0;
  function greet(w, now){
    const dt = Math.min(0.05, (now - catT) / 1000); catT = now;
    for (const c of cats){ const { a, d, el, i } = c, away = Math.abs(w.f - a.at); if (away > 40){ if (c.been || c.t >= 0 || c.wait > 0){ c.been = false; c.t = -1; c.wait = 0; walk.play(i, a.swing ? (a.n - 1) / 2 : 0); } el.style.visibility = 'hidden'; continue; }
      const ready = walk.ready(i); let shown = false;                                                              // the pictures come in on the way there
      if (away < 0.5 && (!upright() || a.at === data.club)){      // held upright, a phone shows only the sign; at the club there's none, so Bayouthi is there for you
         const q = board([a.cat[0], a.cat[1], a.cat[2], a.wide[1], a.wide[2], a.cat[0] < 0 ? -1 : 1], here, data.tan);
        if (q){ const { iw, ih, ox, oy } = fit(), X = q.map(p => ox + p[0] * iw), Y = q.map(p => oy + p[1] * ih), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); shown = Math.min(W, x1) - Math.max(0, x0) > (x1 - x0) * 0.4 && y0 < H - 40 && y1 > 60;
          if (shown) el.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${(x1 - x0).toFixed(1)}px;height:${(y1 - y0).toFixed(1)}px`; el.classList.toggle('low', y0 < 120); } }
      if (!shown) el.style.visibility = 'hidden';
      if (shown && ready && !c.been){ c.been = true; if (!calm) c.wait = d.wait; }
      if (c.wait > 0 && c.t < 0 && (c.wait -= dt) <= 0) c.t = 0;
      if (c.t < 0) continue;
      c.t += dt; if (!shown || away > 0.02 || c.t >= d.all){ c.t = -1; c.wait = shown && d.again && !calm ? d.again() : 0; walk.play(i, a.swing ? (a.n - 1) / 2 : 0); if (!shown) c.been = false; } else walk.play(i, d.at(c.t, a)); } }

  let lastPop = -1, active = false, foot = null, walked = 0, left = false;
  /* the street gets itself ready while you read (walk.js, prime). Making room for a picture can cost a frame or two, so it only happens while nothing moves: no scrolling, no pointer */
  let primed = false, moved = 0, wasY = -1, last = 0; addEventListener('pointermove', () => { moved = performance.now(); }, { passive: true });
  const quietly = () => { if (primed || !walk) return; const t = performance.now(); if (state.y !== wasY){ wasY = state.y; moved = t; } if (t < 1800 || t - moved < 300 || t - last < 120) return; last = t; primed = walk.prime(); };
  new IntersectionObserver(e => { active = e[0].isIntersecting; if (!active) fin && fin.update(0, W, H, true); }).observe(sec);

  function frame(){
    if (!active){ state.hallCover = false; quietly(); return; }
    const w = where(); if (!w) return;
    // the render fades in over the dot triangle at the start, and out into the live dots at the very end
    const fadeIn = clamp((state.y - pin.top) / (H * 0.3)),     // starts as the pin starts, so the render lands exactly on the dot drawing
          fadeOut = clamp((N - w.f) / Math.max(1, N - stopF));
    if (small && state.y > pin.top - H) bringPhones();
    const due = fadeIn * fadeOut, op = walk && !walk.shown ? 0 : due; cv.style.opacity = op; state.hallCover = op >= 1;      // on a slow line the dots stay until there's a picture to take over
    const uNow = clamp((state.y - pin.top) / Math.max(1, pin.len)) * units; leanTo(w, uNow);
    const tall = upright(), [closer, zoom] = w.near.reduce((s, n, i) => { if (n <= 0) return s; const [c, z] = stepIn(i); return [s[0] + n * c, s[1] * z ** n]; }, [0, 1]); const nr = Math.max(...w.near), dip = tall ? 26 : 20 + Math.min(H * (0.012 * w.near[0] + 0.032 * w.near[2]), Math.max(0, (fit().ih - H) / 2));      // in front of a sign you look up a touch: the menu needs the top of the screen, and so do two of the cats (as long as the picture goes on up there). At the club a phone held upright looks a little to the right: that's where Bayouthi sits
    here = rigAt(path, w.f, [lean[0] + (tall ? Math.min(0.13, Math.max(0, 0.373 - W * data.tan[0] / fit().iw)) * (w.club || 0) : 0), lean[1] + nr * dip * 2 * data.tan[1] / zoom / fit().ih, lean[2]], closer, zoom); gone.fill(0);
    if (!walk) { const fi = nearest(w.f);
      if (fi !== null && (need || fi !== frame.last)){ const im = imgs.get(fi), { iw, ih, ox, oy } = fit();
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.drawImage(im, ox, oy, iw, ih); frame.last = fi; need = false; } }
    const finBlur = w.fq >= 0 ? 0.55 * clamp(w.fq / (FT.rise + 0.025)) * (1 - clamp((w.fq - (FT.gone - 0.01)) / (1.01 - FT.gone))) : 0;
    const blur = finBlur;
    const bg = blur > 0.01 && op >= 1 ? '#0A1B1E' : ''; if (bg !== frame.bg){ frame.bg = bg; pinEl.style.background = bg; }      // a blurred picture is see-through at its edges: nothing may show behind it
    cv.style.filter = blur > 0.01 ? `blur(${(blur * 14).toFixed(1)}px) brightness(${(1 - blur * 0.35).toFixed(3)})` : 'none';
    const cur = w.pop >= 0 ? w.pop : w.fq >= 0 ? 'fin' : -1;
    // footsteps: a light one every pace, while you walk
    if (w.f > NA && w.fq < 0){ if (foot) walked += Math.hypot(here.p[0] - foot[0], here.p[1] - foot[1]); foot = [here.p[0], here.p[1]]; if (walked > 0.8){ walked %= 0.8; left = !left; tick(left ? 7 : 5); } } else foot = null;
    if (cur !== lastPop){ if (cur === 'fin'){ tick(12); fin && fin.reset(); } else if (cur >= 0) tick(12); lastPop = cur; }
    const eIn = clamp((uNow - (finU - APP)) / (APP + FT.rise * FIN));
    if (fin) fin.update(Math.max(0, w.fq), W, H, w.fq < 0, eIn);
    drawTurn(uNow, w.f, op);
    greet(w, performance.now());
    if (walk && due > 0){ const g = fit(); walk.draw(w.f, here, W, H, g.iw, g.ih, gone, tall ? clamp(Math.max(...w.near) * 2.5) : 0); }          // last: it needs to know which windows are dark

    /* the signs' live layers: each fades in over its own print, in the same spot, as you come to a stop; it stays while you walk off, until it's out of sight */
    cards.forEach((c, i) => {
      const n = w.near[i], op1 = w.past === i && !tall ? 1 : clamp((n - (tall ? 0.72 : 0.62)) / 0.22);
      let q = op1 > 0 ? quad(i, here) : null;
      if (q && (q.some(v => v[2] < 0.3) || Math.max(q[1][0], q[2][0]) < 0 || Math.min(q[0][0], q[3][0]) > W)) q = null;
      if (!q){ if (c.up){ c.up = false; c.style.visibility = 'hidden'; c.classList.remove('on'); if (c.reset) c.reset(); } return; }
      if (!c.up || c.isTall !== tall){ c.up = true; c.isTall = tall; c.classList.toggle('tall', tall); if (c.reset) c.reset(); c.style.visibility = 'visible'; }
      if (tall){ const top = Math.max(q[0][1], q[1][1], 64) + 10, bot = Math.min(q[2][1], q[3][1], H) - 10, k = Math.min((W - 24) / 400, (bot - top) / 720), x = (W - 400 * k) / 2, y = (top + bot - 720 * k) / 2; c.style.transform = `translate(${x}px,${y}px) scale(${k})`; }
      else warp(c, 960, 600, q);
      c.style.opacity = op1.toFixed(3); const on = n > 0.96; if (on !== c.classList.contains('on')){ c.classList.toggle('on', on); if (on && c.arrive) c.arrive(); }
    });
  }
  onFrame(frame, 20);
}
