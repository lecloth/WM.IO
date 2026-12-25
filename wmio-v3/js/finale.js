// Hallway finale: the two phones come out of the opening in real 3D, turn in the light and settle.
// Book on the iPhone (the customer) and a second later the Galaxy (the owner) buzzes with the booking.
// The phone models are local-only for now (licences unverified): if they are missing, the finale is skipped.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { tick, buzz } from './haptics.js';
import { state } from './grid.js';

const DIR = 'assets/phones-unverified/';
const SPECS = [{ key: 'iphone18', file: 'iphone18.glb', el: '.scr-ios', r: 54 }, { key: 's26', file: 's26.glb', el: '.scr-and', r: 34 }];
const H_MM = 163;
const SW = 390, SH = 846;                       // the apps are designed at this size (the displays are 1 : 2.17)
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;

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
  renderer.setClearColor(0, 0); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(22, 1, 20, 8000);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const phones = []; let ok = false, W = 0, H = 0, mob = false;

  // the phones reflect the hallway itself (rendered light map); the studio light is the fallback
  const env = new HDRLoader().loadAsync('assets/hdri/hall_env.hdr').catch(() => new HDRLoader().loadAsync('assets/hdri/studio_small_09_1k.hdr')).then(t => {
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose();
  }).catch(() => {});
  const ready = Promise.all([env, ...SPECS.map(async (sp, i) => {
    let g; try { g = await loader.loadAsync(DIR + sp.file); } catch (e) { return null; }
    const obj = g.scene; obj.updateMatrixWorld(true);
    let screen = null; obj.traverse(m => { if (m.isMesh && (m.name === 'SCREEN' || m.material?.name === 'SCREEN')) screen = m; });
    const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    const s = H_MM / size.y;
    const holder = new THREE.Group(); obj.position.sub(ctr); holder.add(obj); holder.scale.setScalar(s);
    const pivot = new THREE.Group(); pivot.add(holder); scene.add(pivot); pivot.updateMatrixWorld(true);
    let corners = null;
    if (screen){
      screen.material = new THREE.MeshBasicMaterial({ color: 0x050a0b });
      const b = new THREE.Box3().setFromObject(screen), z = b.max.z + 0.15;
      corners = [[b.min.x, b.max.y], [b.max.x, b.max.y], [b.max.x, b.min.y], [b.min.x, b.min.y]].map(([x, y]) => new THREE.Vector3(x, y, z));
    }
    const el = pin.querySelector(sp.el);
    el.style.borderRadius = sp.r + 'px';
    phones[i] = { ...sp, pivot, corners, el, w: size.x * s, d: size.z * s };
  })]).then(async () => {
    ok = phones.filter(Boolean).length === 2;
    if (ok){ try { await renderer.compileAsync(scene, camera); } catch (e) {} }
    return ok;
  });
  /* the warm-up: draw the phones once, invisibly, while the page is idle, so their first real frame doesn't stall
     (shader programs linked and textures uploaded long before you reach them) */
  ready.then(ok => { if (!ok) return;
    const go = () => { try { size(cv.clientWidth || innerWidth, cv.clientHeight || innerHeight); frameCam(); renderer.render(scene, camera); } catch (e) {} };
    'requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 2500 }) : setTimeout(go, 1200); });

  /* the apps on the two displays */
  const ios = pin.querySelector('.scr-ios'), and = pin.querySelector('.scr-and');
  let booked = false, swap = 0, swapT = 0, shake = 0;
  const tm = [];
  // under each phone, whose it is and what to try; then what just happened
  const cap = [...pin.querySelectorAll('.ph-c')], CAP = [['Your customer’s phone.<br><span>Go on, book a visit.</span>', 'Booked.<br><span>Nobody had to pick up the phone.</span>'], ['Your phone, by the bed.<br><span>Watch it when you book.</span>', 'You slept through it.<br><span>Good. That’s the point.</span>']];
  const say = (i, k) => { if (cap[i]) cap[i].innerHTML = CAP[i][k]; }, sum = (n, t) => { and.querySelector('.l-sum').textContent = `Tomorrow: ${n} bookings, ${t} from tonight`; };
  ios.querySelectorAll('.a-t:not([disabled])').forEach(c => c.addEventListener('click', () => {
    if (booked) return; ios.querySelectorAll('.a-t').forEach(x => x.classList.remove('on')); c.classList.add('on');
    ios.querySelector('.a-go').textContent = 'Book ' + c.textContent; ios.querySelector('.a-go').dataset.t = c.textContent; tick(8); }));
  ios.querySelectorAll('.a-sv').forEach(c => c.addEventListener('click', () => {
    if (booked) return; ios.querySelectorAll('.a-sv').forEach(x => x.classList.remove('on')); c.classList.add('on'); tick(8); }));
  ios.querySelector('.a-go').addEventListener('click', () => {
    if (booked) return; booked = true; tick(16);
    const t = ios.querySelector('.a-go').dataset.t || '10:30', sv = ios.querySelector('.a-sv.on b').textContent;
    ios.querySelector('.a-done-t').textContent = `${sv}, Thursday 18 at ${t}`;
    ios.classList.add('done'); say(0, 1);
    and.querySelector('.n-body').textContent = `${sv}, Thursday ${t}. Deposit paid.`;
    tm.push(setTimeout(() => { if (mob){ swapT = performance.now(); } }, 500));
    tm.push(setTimeout(() => { and.classList.add('ping'); sum(6, 2); say(1, 1); shake = performance.now(); buzz([30, 70, 30]); }, mob ? 1300 : 900));
  });
  function reset(){ tm.forEach(clearTimeout); tm.length = 0; booked = false; swapT = 0; swap = 0; shake = 0;
    ios.classList.remove('done'); and.classList.remove('ping'); say(0, 0); say(1, 0); sum(5, 1);
    ios.querySelectorAll('.a-t').forEach((x, i) => x.classList.toggle('on', i === 0));
    ios.querySelectorAll('.a-sv').forEach((x, i) => x.classList.toggle('on', i === 0));
    const go = ios.querySelector('.a-go'); go.textContent = 'Book 10:30'; go.dataset.t = '10:30'; }
  reset();

  const ptr = { x: 0, y: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; }, { passive: true });

  function size(w, h){ if (w === W && h === H) return; W = w; H = h; mob = W < 720;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix(); }

  // the phones' dots are drawn on a layer of their own, over everything
  const bc = document.createElement('canvas'); bc.className = 'burst'; bc.setAttribute('aria-hidden', 'true'); pin.appendChild(bc);
  const bctx = bc.getContext('2d'); let lastQ = 0;

  /* the entrance: dots lift off the rendered wall (their spots measured from the frame, hallGeo.wall) and fly to the
     phones' outlines (body, display, island), projected from the phones at their final pose; then the phones fill them */
  let ent = null, entKey = '', entTick = false;
  function rrPts(cx, cy, w, h, r, st, out){                       // a rounded rect, evenly as points (local mm)
    const x = cx - w / 2, y = cy - h / 2, s1 = w - 2 * r, s2 = h - 2 * r, a = Math.PI / 2 * r, per = 2 * (s1 + s2) + 4 * a, n = Math.max(8, Math.round(per / st));
    const segs = [[s1, t => [x + r + t, y]], [a, t => { const q = -Math.PI / 2 + t / r; return [x + w - r + Math.cos(q) * r, y + r + Math.sin(q) * r]; }],
      [s2, t => [x + w, y + r + t]], [a, t => { const q = t / r; return [x + w - r + Math.cos(q) * r, y + h - r + Math.sin(q) * r]; }],
      [s1, t => [x + w - r - t, y + h]], [a, t => { const q = Math.PI / 2 + t / r; return [x + r + Math.cos(q) * r, y + h - r + Math.sin(q) * r]; }],
      [s2, t => [x, y + h - r - t]], [a, t => { const q = Math.PI + t / r; return [x + r + Math.cos(q) * r, y + r + Math.sin(q) * r]; }]];
    for (let i = 0; i < n; i++){ let d = i / n * per; for (let k = 0; k < 8; k++){ const [L, f] = segs[k]; if (d <= L || k === 7){ out.push(f(Math.min(d, L))); break; } d -= L; } } }
  function buildEntrance(xs, zs){
    const g = state.hallGeo; if (!g || !g.wall) return null;
    const s = Math.max(W / g.aspect, H), iw = g.aspect * s, ox = (W - iw) / 2, oy = (H - s) / 2;
    const wall = g.wall.map(([x, y]) => [ox + x * iw, oy + y * s]);
    const used = new Uint8Array(wall.length), pairs = [];
    phones.forEach((p, i) => { if (!p || (mob && i !== 0)) return;
      p.pivot.position.set(xs[i], 0, zs[i]); p.pivot.rotation.set(0, 0, 0); p.pivot.updateMatrixWorld(true);
      const pr = (x, y, z) => { v.set(x, y, z).applyMatrix4(p.pivot.matrixWorld).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
      const ppm = Math.abs(pr(0, 81.5, 0)[1] - pr(0, -81.5, 0)[1]) / 163, st = 7 / ppm, zf = p.d * 0.2, loc = [];
      rrPts(0, 0, p.w * 0.97, H_MM * 0.985, (i === 0 ? 0.16 : 0.08) * p.w, st, loc);         // the body (its edge, without the side buttons)
      if (p.corners){ const c = p.corners, sx0 = c[0].x, sx1 = c[1].x, sy0 = c[3].y, sy1 = c[0].y, sw = sx1 - sx0, sh = sy1 - sy0;
        rrPts((sx0 + sx1) / 2, (sy0 + sy1) / 2, sw, sh, p.r / SW * sw, st, loc);              // the display
        if (i === 0) rrPts((sx0 + sx1) / 2, sy1 - 0.035 * sh, 0.3 * sw, 0.036 * sh, 0.018 * sh, st * 0.7, loc);   // the island
        else { const rr = 0.022 * sw; for (let a = 0; a < 8; a++) loc.push([(sx0 + sx1) / 2 + Math.cos(a / 8 * 6.283) * rr, sy1 - 0.03 * sh + Math.sin(a / 8 * 6.283) * rr]); } }
      const tg = loc.map(([x, y]) => pr(x, y, zf)), c0 = pr(0, 0, zf);
      // the wall dots nearest this phone lift off; paired by angle round its centre so the paths don't cross
      const near = wall.map((w, k) => [k, (w[0] - c0[0]) ** 2 + (w[1] - c0[1]) ** 2]).filter(([k]) => !used[k]).sort((a, b) => a[1] - b[1]).slice(0, tg.length).map(([k]) => k);
      near.forEach(k => used[k] = 1);
      const ang = ([x, y]) => Math.atan2(y - c0[1], x - c0[0]), by = f => (a, b) => ang(f(a)) - ang(f(b));
      const A = near.sort(by(k => wall[k])), B = tg.map((t, j) => ({ t, l: loc[j] })).slice(0, A.length).sort(by(q => q.t));
      A.forEach((k, j) => pairs.push({ i: g.wall[k][2], k: g.wall[k][3], b: B[j].t, l: B[j].l, z: zf, p, dl: Math.random() * 0.4, cv: (Math.random() - 0.5) * 30 })); });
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

  // framing: both phones side by side on wide screens; on phones, one phone at a time
  function frameCam(dolly = 0){
    const t = Math.tan(camera.fov * Math.PI / 360);
    const d = mob ? Math.max(H_MM * 1.22 / 2 / t, 79 * 1.45 / 2 / t / camera.aspect) : Math.max(H_MM * 1.32 / 2 / t, 186 * 1.4 / 2 / t / camera.aspect);
    const fit = H_MM / (2 * d * t);                                 // how much of the screen's height the phones take
    const most = Math.max(0, 1 - fit / 0.84);                       // closing in stops once they fill 84% of it (nothing gets cut)
    camera.position.set(0, 0, d * (1 - Math.min(dolly, most))); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); }
  function ensureEnt(){
    const key = W + 'x' + H; if (entKey === key && ent) return; entKey = key;
    const xs = phones.map((p, i) => mob ? 0 : (i === 0 ? -1 : 1) * (p.w / 2 + 14)), zs = phones.map((p, i) => mob && i !== 0 ? -120 : 0);
    ent = buildEntrance(xs, zs); }

  const v = new THREE.Vector3();
  /** q: 0 → 1 through the finale hold; off = the finale is not on screen */
  function update(q, w, h, off, eIn = 0, ws = 1){
    if (off || !ok){ lastQ = 0; cv.style.opacity = 0; ios.style.visibility = and.style.visibility = 'hidden'; cap.forEach(e => { e.style.opacity = 0; });
      // walking up to the city: the outlines are already building
      if (ok && eIn > 0 && eIn < 1){ size(w, h); frameCam(); ensureEnt(); drawDots(eIn, 1); } else drawDots(0, 0);
      return; }
    lastQ = q;
    size(w, h);
    const now = performance.now();
    const enter = ease(clamp((q - T.rise) / (T.front - T.rise))), back = clamp((q - T.gone) / (1 - T.gone));   // the phones fill their dot outlines; later they melt back into them
    if (mob && swapT) swap = ease(clamp((now - swapT) / 700));
    frameCam(); ensureEnt();
    const fd = T.rise + (T.front - T.rise) * 0.43;
    cv.style.opacity = (ease(clamp((q - T.rise) / ((T.front - T.rise) * 0.71))) * (1 - ease(clamp((back - 0.06) / 0.3)))).toFixed(3);
    /* the hero three-quarter: they turn to show their backs at three-quarter, tilt so the light catches the cameras,
       then drift across the back while the camera slowly closes in (a little less on phones, so nothing is cut) */
    const turn = ease(clamp((q - T.turn) / (T.drift - T.turn))), drift = clamp((q - T.drift) / (T.end - T.drift));
    frameCam(0.14 * (mob ? 0.5 : 1) * ease(clamp((q - T.turn) / (T.end - T.turn))));
    phones.forEach((p, i) => {
      const side = i === 0 ? -1 : 1;
      let x, z;
      if (mob){ const front = i === 0 ? 1 - swap : swap; x = side * (1 - front) * 58; z = -(1 - front) * 120; }
      else { x = side * (p.w / 2 + 14); z = 0; }
      const spin = (turn * 2.7 + drift * 0.9) * side, tilt = 0.17 * turn;  // in mirror: the iPhone turns left, the Galaxy right
      const bob = Math.sin(now / 1400 + i * 1.7) * 2;
      if (cap[i]){ v.set(x, -H_MM / 2, 0).project(camera); const o = clamp((q - T.front + 0.02) / 0.02) * clamp((T.turn + 0.03 - q) / 0.03) * (mob ? clamp((i === 0 ? 1 - swap : swap) * 2 - 1) : 1);      // they step aside as the phones start to turn
        cap[i].style.opacity = o.toFixed(3); if (o > 0) cap[i].style.transform = `translate(${((v.x + 1) / 2 * W).toFixed(1)}px,${((1 - v.y) / 2 * H + (mob ? 8 : H < 480 ? 5 : H * 0.02)).toFixed(1)}px) translateX(-50%)`; }
      let sh = 0; if (shake){ const k = (now - shake) / 420; if (k < 1) sh = Math.sin(k * 40) * 0.05 * (1 - k); }
      p.pivot.position.set(x, bob * enter, z + (1 - enter) * -140);          // they rise into their outlines from just behind them
      p.pivot.rotation.set(-ptr.y * 0.12 * enter + tilt, spin + ptr.x * 0.3 * enter + (i === 1 ? sh : 0), (i === 1 ? sh * 0.6 : 0));
      p.pivot.updateMatrixWorld(true);
      // the live display, pinned onto the 3D screen
      const n = new THREE.Vector3(0, 0, 1).transformDirection(p.pivot.matrixWorld);
      const c = new THREE.Vector3().setFromMatrixPosition(p.pivot.matrixWorld);
      const facing = n.dot(camera.position.clone().sub(c).normalize());
      const hid = mob && (i === 0 ? 1 - swap : swap) < 0.5;
      const pts = p.corners ? p.corners.map(k => { v.copy(k).applyMatrix4(p.pivot.matrixWorld).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }) : null;
            if (!pts || facing < 0.15 || hid){ p.el.style.visibility = 'hidden'; p.q = null; return; }
      p.el.style.visibility = 'visible'; warp(p.el, SW, SH, pts); p.q = pts;
      p.el.style.opacity = ((1 - ease(clamp((back - 0.06) / 0.3))) * clamp((facing - 0.15) / 0.3) * clamp((q - (T.rise + (T.front - T.rise) * 0.29)) / ((T.front - T.rise) * 0.57))).toFixed(3);
      const live = enter > 0.98 && q < T.turn && (!mob || (i === 0 ? swap < 0.5 : swap > 0.5));
      p.el.style.pointerEvents = live ? 'auto' : 'none';
      p.el.style.zIndex = mob ? (((i === 0 ? 1 - swap : swap) > 0.5) ? 6 : 5) : 5;
    });
    if (back < 0.4) renderer.render(scene, camera);
    drawDots(Math.max(eIn, clamp(q / T.rise)), 1 - ease(clamp((q - fd) / (T.front - fd))), back);
  }
  return { ready, update, reset };
}
