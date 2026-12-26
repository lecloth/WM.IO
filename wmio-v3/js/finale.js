// The phones, at the end of the street: one job seen from both sides. Somebody's stuck in a lift at 2 in the morning; she presses the bell on her
// phone, the technician's phone wakes him up and tells him what to bring, and hers says when he'll be there. Then they turn, show
// their backs, and come round with a second job: an ad we made for the bakery, and the orders it brings. The phones and the light they stand in come from phones.js.
import { work } from './wind.js';
import * as THREE from 'three';
import { realPhones, makePhone, makeLight } from './phones.js';
import { tick, buzz } from './haptics.js';
import { state } from './grid.js';

const SW = 390, SH = 846;                       // the apps are designed at this size (the displays are 1 : 2.17)
const LOOKS = [{ el: ['.scr-a', '.scr-c'], body: 0xF2EEE5, rim: 0xD8D2C4, dot: 0x8F8878, lamp: 0xFF9A14 }, { el: ['.scr-b', '.scr-d'], body: 0x0F3A40, rim: 0x4B7E84, dot: 0x04171A }];
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const mix = (a, b, t) => a + (b - a) * t;
/* what can be wrong, what she's told, and what the technician gets. Only one of them is worth waking him up for */
const JOBS = {
  stuck: { loud: true, n: '6 min', w: 'Sami is on his way.', s: 'Don’t go anywhere.<br><span>(Sorry.)</span>', h: 'The lift is stuck. Somebody’s inside.', p: '14 Harbour Street, 6 minutes away. Bring a door sensor.',
    a: ['Help is 6 minutes away.', 'She didn’t have to call anybody.'], b: ['He’s up.', 'And he knows which part to bring.'] },
  doors: { n: '08:30', w: 'Sami comes in the morning.', s: 'Take the stairs until then.<br><span>They’re good for you.</span>', h: 'Added to your morning.', p: '08:30, 14 Harbour Street. The lift’s doors won’t close.', a: ['It’s in his calendar.', 'She didn’t have to call anybody.'], b: ['Still asleep.', 'It wasn’t worth waking him up.'] },
  noise: { n: 'Thursday', w: 'Sami will come and listen.', s: 'If it starts singing,<br>tell us.', h: 'Added to Thursday.', p: '10:00, 14 Harbour Street. The lift makes a noise.', a: ['It’s in his calendar.', 'She didn’t have to call anybody.'], b: ['Still asleep.', 'It wasn’t worth waking him up.'] } };

/* the ad: you order, then everybody else does */
const ORDERS = [['You', 'A dozen croissants.'], ['The dentist upstairs', 'Two trays. No nuts.'], ['Zitouni', 'One, and some milk.'], ['A wedding', 'All of them.']];

/* projective warp of an element onto 4 screen points (same maths as the hallway screens) */
function adj(m){ return [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]]; }
function mul(a, b){ const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){ let s = 0; for (let k = 0; k < 3; k++) s += a[3*i+k] * b[3*k+j]; c[3*i+j] = s; } return c; }
function basis(p){ const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
  const v = adj(m); const x = [v[0]*p[3][0]+v[1]*p[3][1]+v[2], v[3]*p[3][0]+v[4]*p[3][1]+v[5], v[6]*p[3][0]+v[7]*p[3][1]+v[8]];
  return mul(m, [x[0], 0, 0, 0, x[1], 0, 0, 0, x[2]]); }
function warp(el, w, h, d){ let t = mul(basis(d), adj(basis([[0, 0], [w, 0], [w, h], [0, h]]))); t = t.map(x => x / t[8]);
  el.style.transform = `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`; }

export function initFinale(pin, T){
  const cv = pin.querySelector('#phCv'); if (!cv) return null;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.debug.checkShaderErrors = false;      // asking the card whether each program is fine makes it stop and answer, every time
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 20, 8000); scene.environment = makeLight(renderer);
  let ok = false, W = 0, H = 0, mob = false;
  const mark = document.querySelector('.mark path').getAttribute('d'), v = new THREE.Vector3();
  let phones = [], PW = 78, PH = 163;
  /* the warm-up: draw the phones once, invisibly, while the page is idle, so their first real frame doesn't stall */
  const ready = realPhones().then(real => {
    phones = (real || LOOKS.map(l => makePhone({ ...l, mark }))).map((m, i) => { const pivot = new THREE.Group(), els = LOOKS[i].el.map(q => pin.querySelector(q)); pivot.add(m.obj); scene.add(pivot); els.forEach(el => { el.style.borderRadius = m.r + 'px'; el.classList.toggle('real', !!m.real); }); return { ...m, pivot, els, el: els[act] }; });
    PW = Math.max(...phones.map(p => p.w)); PH = phones[0].h; W = 0; return renderer.compileAsync(scene, camera).catch(() => {}); }).then(() => { ok = true; let mats = null;
    // one material at a time (each has a small program of its own for the card to learn, some 30 ms apiece), then all of it together
    const go = () => { try {
      if (!mats){ mats = new Map(); size(cv.clientWidth || innerWidth, cv.clientHeight || innerHeight); aim(0); scene.traverse(o => { if (o.isMesh){ const m = [].concat(o.material)[0]; mats.set(m, [...(mats.get(m) || []), o]); } }); mats = [...mats.values()]; return false; }
      const some = mats.shift(), cull = []; if (some){ camera.layers.set(1); some.forEach(o => o.layers.enable(1)); }
      scene.traverse(o => { if (o.frustumCulled){ o.frustumCulled = false; cull.push(o); } }); renderer.render(scene, camera); for (const o of cull) o.frustumCulled = true;      // also what's out of sight right now
      if (some){ camera.layers.set(0); some.forEach(o => o.layers.disable(1)); return false; } } catch (e) { camera.layers.set(0); } return true; };
    const rest = () => { const next = () => { if (!go()) calm(next); }, calm = f => 'requestIdleCallback' in window ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 200); calm(next); };
    work(go, rest); });      // behind the opening moment if it's still on, otherwise when the page has nothing better to do

  /* the two apps */
  const A = pin.querySelector('.scr-a'), B = pin.querySelector('.scr-b'), [text, text2] = pin.querySelectorAll('.ph-t'), cap = [...pin.querySelectorAll('.ph-c')], tm = [];
  const say = (i, [t, u]) => { cap[i].innerHTML = `${t}<br><span>${u}</span>`; }, after = (ms, f) => tm.push(setTimeout(f, ms));
  const road = A.querySelector('.u-r'), DOTS = 13; road.innerHTML = '<i></i>'.repeat(DOTS);
  const drive = k => [...road.children].forEach((d, i) => { d.className = i === DOTS - 1 ? '' : i === k ? 'n' : i < k ? 'd' : ''; });
  /* the second job: the ad plays; one press, and the orders come in */
  const C = pin.querySelector('.scr-c'), E = pin.querySelector('.scr-d'), pile = E.querySelector('.o-l'), sum = E.querySelector('.o-n'), unit = E.querySelector('.o-k'); let sold = false, act = 0;
  const order = ([who, what], i) => { const c = document.createElement('p'); c.innerHTML = `<b>${who}</b><span>${what}</span>`; pile.prepend(c); requestAnimationFrame(() => requestAnimationFrame(() => c.classList.add('in')));
    sum.textContent = i + 1; unit.textContent = i ? 'orders' : 'order'; E.classList.add('some'); shake = performance.now(); buzz([30, 50, 30]); };
  C.querySelector('.a-go').addEventListener('click', () => { if (sold) return; sold = true; C.classList.add('sold'); C.querySelector('.a-go').textContent = 'Ordered'; tick(18);
    if (mob) after(500, () => bring(1)); let t = mob ? 1150 : 650; ORDERS.forEach((o, i) => { after(t, () => order(o, i)); t += [1500, 1400, 1900, 0][i]; });
    after(900, () => say(0, ['Ordered.', 'Without getting out of bed.'])); after(t + 500, () => say(1, ['Not quiet any more.', 'Time for that bigger oven.'])); });
  /* which job the phones are on: 0 the lift, 1 the ad. Each one starts fresh when they come round to it */
  function job(n){ if (act === n) return; act = n; reset(); if (n){ say(0, ['The ad we made.', 'Press Order.']); say(1, ['The baker’s phone.', 'Quiet. For now.']); } phones.forEach((p, i) => { p.el.style.visibility = 'hidden'; p.el = p.els[n]; }); }
  let kind = 'stuck', busy = false, shake = 0, front = 0, sw = null, van = 0;                                   // front: which phone is in front, on a small screen (0 hers, 1 his)
  const bring = i => { if (front !== i || sw){ sw = { from: slid(), to: i, t: performance.now() }; front = i; } };
  const slid = () => sw ? mix(sw.from, sw.to, ease(clamp((performance.now() - sw.t) / 650))) : front;
  const pick = k => { kind = k; A.querySelectorAll('.u-o').forEach(o => { const on = o.dataset.k === k; o.classList.toggle('on', on); o.setAttribute('aria-checked', on); }); };
  A.querySelectorAll('.u-o').forEach(o => o.addEventListener('click', () => { if (!busy){ pick(o.dataset.k); tick(8); } }));
  A.querySelector('.u-go').addEventListener('click', () => {
    if (busy) return; busy = true; const j = JOBS[kind]; tick(18); A.classList.add('wait');
    B.querySelector('.v-h').textContent = j.h; B.querySelector('.v-p').textContent = j.p; A.querySelector('.u-n').textContent = j.n; A.querySelector('.u-w').textContent = j.w; A.querySelector('.u-s').innerHTML = j.s; A.querySelector('.u-on').classList.toggle('day', !j.loud); road.style.display = j.loud ? '' : 'none';
    if (mob) after(550, () => bring(1));
    const t0 = mob ? 1250 : 750;
    after(t0, () => { B.classList.remove('dim'); B.classList.toggle('loud', !!j.loud); B.classList.add('ping'); if (j.loud){ shake = performance.now(); buzz([60, 60, 60, 60, 120]); } else tick(6); });
    after(t0 + (j.loud ? 500 : 900), () => say(1, j.b));
    if (j.loud) after(t0 + 1900, () => { B.classList.add('took'); B.querySelector('.v-g').textContent = 'On your way'; tick(14); });
    after(t0 + (j.loud ? 2300 : 1500), () => { A.classList.remove('wait'); A.classList.add('done'); say(0, j.a); drive(0); if (!mob) tick(10); if (j.loud){ van = 0; const go = () => { drive(++van); if (van < 5) after(900, go); }; after(900, go); } });
    if (mob) after(t0 + (j.loud ? 3300 : 2900), () => { bring(0); tick(10); });
  });
  function reset(){ sold = false; sum.textContent = '0'; unit.textContent = 'orders'; pile.innerHTML = ''; C.classList.remove('sold'); E.classList.remove('some'); C.querySelector('.a-go').textContent = 'Order'; tm.forEach(clearTimeout); tm.length = 0; busy = false; shake = 0; front = 0; sw = null; A.classList.remove('wait', 'done'); B.classList.remove('ping', 'loud', 'took'); B.classList.add('dim'); B.querySelector('.v-g').textContent = 'I’m going';
    pick('stuck'); say(0, ['The customer’s phone.', 'Go on, press it.']); say(1, ['The technician’s phone.', 'He’s asleep. For now.']); }
  reset(); const fresh = () => { job(0); reset(); };

  const ptr = { x: 0, y: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; }, { passive: true });

  function size(w, h){ if (w === W && h === H) return; W = w; H = h; mob = W < 720;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix(); measure(); }

  // the phones' dots are drawn on a layer of their own, over everything
  const bc = document.createElement('canvas'); bc.className = 'burst'; bc.setAttribute('aria-hidden', 'true'); pin.appendChild(bc);
  const bctx = bc.getContext('2d');

  /* the entrance: dots lift off the rendered wall (their spots measured from the frame, hallGeo.wall) and fly to the
     phones' outlines (body, display, the bell's button), projected from the phones at their final pose; then the phones fill them */
  let ent = null, entKey = '', entTick = false;
  function rrPts(cx, cy, w, h, r, st, out){                       // a rounded rect, evenly as points (local mm)
    const x = cx - w / 2, y = cy - h / 2, s1 = w - 2 * r, s2 = h - 2 * r, a = Math.PI / 2 * r, per = 2 * (s1 + s2) + 4 * a, n = Math.max(8, Math.round(per / st));
    const segs = [[s1, t => [x + r + t, y]], [a, t => { const q = -Math.PI / 2 + t / r; return [x + w - r + Math.cos(q) * r, y + r + Math.sin(q) * r]; }],
      [s2, t => [x + w, y + r + t]], [a, t => { const q = t / r; return [x + w - r + Math.cos(q) * r, y + h - r + Math.sin(q) * r]; }],
      [s1, t => [x + w - r - t, y + h]], [a, t => { const q = Math.PI / 2 + t / r; return [x + r + Math.cos(q) * r, y + h - r + Math.sin(q) * r]; }],
      [s2, t => [x, y + h - r - t]], [a, t => { const q = Math.PI + t / r; return [x + r + Math.cos(q) * r, y + r + Math.sin(q) * r]; }]];
    for (let i = 0; i < n; i++){ let d = i / n * per; for (let k = 0; k < 8; k++){ const [L, f] = segs[k]; if (d <= L || k === 7){ out.push(f(Math.min(d, L))); break; } d -= L; } } }
  function buildEntrance(){
    const g = state.hallGeo; if (!g || !g.wall) return null;
    const s = Math.max(W / g.aspect, H), iw = g.aspect * s, ox = (W - iw) / 2, oy = (H - s) / 2;
    const wall = g.wall.map(([x, y]) => [ox + x * iw, oy + y * s]);
    const used = new Uint8Array(wall.length), pairs = [];
    phones.forEach((p, i) => { if (mob && i !== 0) return;
      const [x, y, z] = place(i, 0, 0); p.pivot.position.set(x, y, z); p.pivot.rotation.set(0, 0, 0); p.pivot.updateMatrixWorld(true);
      const pr = (x, y, z) => { v.set(x, y, z).applyMatrix4(p.pivot.matrixWorld).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
      const ppm = Math.abs(pr(0, PH / 2, 0)[1] - pr(0, -PH / 2, 0)[1]) / PH, st = 7 / ppm, zf = p.corners[0].z, loc = [], sw = p.corners[1].x - p.corners[0].x, sh = p.corners[0].y - p.corners[3].y, sx = (p.corners[0].x + p.corners[1].x) / 2, sy = (p.corners[0].y + p.corners[3].y) / 2;
      p.real ? rrPts(0, 0, p.w * .97, PH * .985, p.edge * p.w, st, loc) : rrPts(0, 0, p.w, PH, p.edge * p.w, st, loc);      // the body (its edge, without the side buttons)
      rrPts(sx, sy, sw, sh, p.r / SW * sw, st, loc);                                          // the display
      if (i === 0){ const r = 108 / SW * sw, y = sy - sh / 2 + (54 + 108) / SW * sw, n = Math.round(6.283 * r / st); for (let a = 0; a < n; a++) loc.push([sx + Math.cos(a / n * 6.283) * r, y + Math.sin(a / n * 6.283) * r]); }      // the bell's button
      const tg = loc.map(([x, y]) => pr(x, y, zf)), c0 = pr(0, 0, zf);
      // the wall dots nearest this phone lift off; paired by angle round its centre so the paths don't cross
      const near = wall.map((w, k) => [k, (w[0] - c0[0]) ** 2 + (w[1] - c0[1]) ** 2]).filter(([k]) => !used[k]).sort((a, b) => a[1] - b[1]).slice(0, tg.length).map(([k]) => k);
      near.forEach(k => used[k] = 1);
      const ang = ([x, y]) => Math.atan2(y - c0[1], x - c0[0]), by = f => (a, b) => ang(f(a)) - ang(f(b));
      const F = near.sort(by(k => wall[k])), G = tg.map((t, j) => ({ t, l: loc[j] })).slice(0, F.length).sort(by(q => q.t));
      F.forEach((k, j) => pairs.push({ i: g.wall[k][2], k: g.wall[k][3], b: G[j].t, l: G[j].l, z: zf, p, dl: Math.random() * 0.4, cv: (Math.random() - 0.5) * 30 })); });
    return { pairs };
  }
  /* t: 0 → 1, the dots leave their windows and draw the phones. back: 0 → 1, the phones melt into those same dots, wherever
     they've turned to, and each one flies home to its own window. A window whose dot is out is dark (state.gone, walk.js) */
  function drawDots(t, fade, back = 0){
    if (!ent || t <= 0 || back >= 1){ if (bc._ent){ bctx.clearRect(0, 0, W, H); bc._ent = false; } return; }
    const D = Math.min(devicePixelRatio || 1, 2); if (bc.width !== Math.round(W * D)){ bc.width = Math.round(W * D); bc.height = Math.round(H * D); }
    bctx.setTransform(D, 0, 0, D, 0, 0); bctx.clearRect(0, 0, W, H); bc._ent = true;
    if (t >= 1 && !entTick){ entTick = true; tick(10); } else if (t < 0.9) entTick = false;
    for (const p of ent.pairs){ const u = back > 0 ? 1 - clamp((back - 0.14 - p.dl * 0.75) / 0.56) : clamp((t - p.dl) / 0.6); if (u <= 0) continue;
      state.gone.out(p.i, p.k); const al = back > 0 ? ease(clamp(back / 0.14)) : Math.min(1, u * 6) * fade; if (al <= 0) continue;
      let b = p.b; if (back > 0){ v.set(p.l[0], p.l[1], p.z).applyMatrix4(p.p.pivot.matrixWorld).project(camera); b = [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
      const e = ease(u), [ax, ay, r0] = state.wallAt(p.i, p.k), nx = b[0] - ax, ny = b[1] - ay, L = Math.hypot(nx, ny) || 1, arc = Math.sin(Math.PI * e) * p.cv;
      const x = ax + nx * e - ny / L * arc, y = ay + ny * e + nx / L * arc, r = (r0 * (1 - e) + 1.5 * e) * (1 + Math.sin(Math.PI * e) * 0.9);       // they come forward, then settle
      bctx.fillStyle = `rgba(${e > 0.98 ? '236,240,238' : '200,218,218'},${(0.95 * al).toFixed(3)})`; bctx.beginPath(); bctx.arc(x, y, r, 0, 6.283); bctx.fill(); }
  }

  /* framing. Wide: the words on the left, both phones beside them; as they turn, the words leave and the phones take the middle of the screen.
     A small upright screen: the words on top, one phone in front and the other half behind it; turned, they stand side by side */
  const TAN = Math.tan(camera.fov * Math.PI / 360), GAP = 17; let S0 = 1, S1 = 1, X0 = 0, Y0 = 0, S = 1;           // px per mm before and after the turn; how far off the middle they start (px)
  function measure(){
    if (mob){ const top = Math.max(text.offsetTop + Math.max(text.offsetHeight, text2.offsetHeight) + 16, H * 0.2), bot = H - 66; S0 = Math.min((bot - top) / PH, W * 0.68 / PW); S1 = Math.min(W * 0.93 / (1.96 * PW), H * 0.62 / PH); X0 = 0; Y0 = (top + bot) / 2 - H / 2; return; }
    const r = text.getBoundingClientRect(), l = r.right - cv.getBoundingClientRect().left + W * 0.035, pad = Math.max(24, (W - 1280) / 2 + 24), wide = W - pad - l; S0 = Math.min(H * (H < 480 ? 0.7 : 0.735) / PH, wide / (2 * PW + GAP + 6)); S1 = Math.min(H * (H < 480 ? 0.66 : 0.8 * 153 / PH) / PH, W * 0.9 / 190); X0 = l + wide / 2 - W / 2; Y0 = -H * (H < 480 ? 0.0 : 0.012); }
  function aim(turn, close = 0){ S = mix(S0, S1, turn) * (1 + close); const d = H / (2 * TAN * S); camera.position.set(0, 0, d); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); }
  function place(i, turn, sl){                                                                                  // where phone i is: x, y, z in mm (up is +)
    const side = i === 0 ? -1 : 1, off = 1 - turn;
    if (!mob) return [side * (PW / 2 + GAP / 2) + X0 / S * off, mix(-H * (H < 480 ? 0.045 : 0.022) / S, -Y0 / S, off), 0];
    const f = i === 0 ? 1 - sl : sl, half = W / 2 / S0, x = mix(half - PW * 0.36, -half + PW / 2 + 14 / S0, f);      // behind: its right third shows; in front: against the left margin
    return [mix(side * PW * 0.49, x, off), mix(side * -9, -Y0 / S0, off) , mix(i === 0 ? 0 : -26, -(1 - f) * 70, off)]; }
  function ensureEnt(){ const key = W + 'x' + H; if (entKey === key && ent) return; entKey = key; ent = buildEntrance(); }

  const n3 = new THREE.Vector3(), c3 = new THREE.Vector3(), FLOORS = ['3', '4', '5', '6', '7'];
  /** q: 0 → 1 through the finale hold; off = the finale is not on screen */
  function update(q, w, h, off, eIn = 0){
    if (off || !ok){ cv.style.opacity = 0; for (const e of [A, B, C, E]) e.style.visibility = 'hidden'; text.style.opacity = text2.style.opacity = 0; cap.forEach(e => { e.style.opacity = 0; });
      // walking up to the city: the outlines are already building
      if (ok && eIn > 0 && eIn < 1){ size(w, h); aim(0); ensureEnt(); drawDots(eIn, 1); } else drawDots(0, 0);
      return; }
    size(w, h);
    const now = performance.now(), enter = ease(clamp((q - T.rise) / (T.front - T.rise))), back = clamp((q - T.gone) / (1 - T.gone));   // the phones fill their dot outlines; later they melt back into them
    aim(0); ensureEnt();
    const fd = T.rise + (T.front - T.rise) * 0.43;
    cv.style.opacity = (ease(clamp((q - T.rise) / ((T.front - T.rise) * 0.71))) * (1 - ease(clamp((back - 0.06) / 0.3)))).toFixed(3);
    /* the hero three-quarter: they turn to show their backs, tilt so the light catches the cameras, drift across while the camera slowly closes in, and come round again */
    const round = ease(clamp((q - T.end) / (T.face - T.end))), over = ease(clamp((q - T.turn) / (T.drift - T.turn))), turn = over * (1 - round), drift = clamp((q - T.drift) / (T.end - T.drift)), sl = slid(); job(round > 0.02 ? 1 : 0);
    aim(turn, (mob ? 0.05 : 0.1) * ease(clamp((q - T.turn) / (T.end - T.turn))) * (1 - round));
    const words = clamp((q - T.front + 0.03) / 0.03) * clamp((T.turn + 0.03 - q) / 0.03);                          // they step aside as the phones start to turn
    const words2 = clamp((q - T.face + 0.03) / 0.03) * clamp((T.gone + 0.01 - q) / 0.02), told = words + words2; text.style.opacity = words.toFixed(3); text2.style.opacity = words2.toFixed(3); text.style.transform = text2.style.transform = mob ? 'none' : `translateY(-50%)`;
    // our own phones' backs are a lift's display: up it goes again, floor after floor
    const lit = clamp((turn - 0.55) / 0.25), fl = drift * (FLOORS.length - 0.01), u = fl % 1; if (lit > 0 && phones[0].show){ phones[0].show('up', 13 - (now / 95) % 17, lit, 17); phones[1].show(FLOORS[Math.floor(fl)], 13, lit * clamp(Math.min(fl < 1 ? 1 : u, fl > FLOORS.length - 1 ? 1 : 1 - u) * 9)); }
    phones.forEach((p, i) => {
      const side = i === 0 ? -1 : 1, [x, y, z] = place(i, turn, sl), f = mob ? (i === 0 ? 1 - sl : sl) : 1;
      const spin = (over * 2.7 + drift * 0.9 + round * (2 * Math.PI - 3.6)) * side + (mob ? -0.32 * (1 - f) * (1 - turn) : 0), tilt = 0.17 * turn, bob = Math.sin(now / 1400 + i * 1.7) * 1.2;      // in mirror: hers turns left, his right
      if (cap[i]){ v.set(x, y - PH / 2, z).project(camera); const o = told * (mob ? clamp(f * 2 - 1) : 1);
        cap[i].style.opacity = o.toFixed(3); if (o > 0) cap[i].style.transform = `translate(${(mob ? W / 2 : (v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H + (mob ? 9 : H < 480 ? 5 : H * 0.02)).toFixed(1)}px) translateX(-50%)`; }
      let sh = 0; if (shake && i === 1){ const k = (now - shake) / 900; if (k < 1) sh = Math.sin(k * 74) * 0.045 * (1 - k) * (k % 0.33 < 0.22 ? 1 : 0.1); }
      const deep = (1 - enter) * 140, k = 1 + deep / (camera.position.z - z);                // they rise into their outlines from just behind them, straight towards you
      p.pivot.position.set((x + sh * 14) * k, (y + bob * enter) * k, z - deep);
      p.pivot.rotation.set(-ptr.y * 0.12 * enter + tilt, spin + ptr.x * 0.26 * enter, sh);
      p.pivot.updateMatrixWorld(true);
      // the live display, pinned onto the 3D screen
      n3.set(0, 0, 1).transformDirection(p.pivot.matrixWorld); c3.setFromMatrixPosition(p.pivot.matrixWorld);
      const facing = n3.dot(v.copy(camera.position).sub(c3).normalize());
      if (facing < 0.15){ p.el.style.visibility = 'hidden'; return; }
      const pts = p.corners.map(k => { v.copy(k).applyMatrix4(p.pivot.matrixWorld).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; });
      p.el.style.visibility = 'visible'; warp(p.el, SW, SH, pts);
      p.el.style.opacity = ((1 - ease(clamp((back - 0.06) / 0.3))) * clamp((facing - 0.15) / 0.3) * clamp((q - (T.rise + (T.front - T.rise) * 0.29)) / ((T.front - T.rise) * 0.57))).toFixed(3);
      p.el.style.pointerEvents = i === 0 && enter > 0.98 && (q < T.turn || (q > T.face && q < T.gone)) && f > 0.5 ? 'auto' : 'none';
      p.el.style.zIndex = f > 0.5 ? 5 : 4;
    });
    if (back < 0.4) renderer.render(scene, camera);
    drawDots(Math.max(eIn, clamp(q / T.rise)), 1 - ease(clamp((q - fd) / (T.front - fd))), back);
  }
  return { ready, update, reset: fresh };
}
