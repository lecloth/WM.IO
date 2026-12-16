// Hallway finale: the two phones come out of the opening in real 3D, turn in the light and settle.
// Book on the iPhone (the customer) and a second later the Galaxy (the owner) buzzes with the booking.
// The phone models are local-only for now (licences unverified): if they are missing, the finale is skipped.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { tick, buzz } from './haptics.js';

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

export function initFinale(pin){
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
    phones[i] = { ...sp, pivot, corners, el, w: size.x * s };
  })]).then(async () => {
    ok = phones.filter(Boolean).length === 2;
    if (ok){ try { await renderer.compileAsync(scene, camera); } catch (e) {} }
    return ok;
  });

  /* the apps on the two displays */
  const ios = pin.querySelector('.scr-ios'), and = pin.querySelector('.scr-and');
  let booked = false, swap = 0, swapT = 0, shake = 0;
  const tm = [];
  ios.querySelectorAll('.a-t').forEach(c => c.addEventListener('click', () => {
    if (booked) return; ios.querySelectorAll('.a-t').forEach(x => x.classList.remove('on')); c.classList.add('on');
    ios.querySelector('.a-go').textContent = 'Book ' + c.textContent; ios.querySelector('.a-go').dataset.t = c.textContent; tick(8); }));
  ios.querySelectorAll('.a-sv').forEach(c => c.addEventListener('click', () => {
    if (booked) return; ios.querySelectorAll('.a-sv').forEach(x => x.classList.remove('on')); c.classList.add('on'); tick(8); }));
  ios.querySelector('.a-go').addEventListener('click', () => {
    if (booked) return; booked = true; tick(16);
    const t = ios.querySelector('.a-go').dataset.t || '10:30', sv = ios.querySelector('.a-sv.on b').textContent;
    ios.querySelector('.a-done-t').textContent = `${sv} · Thursday 18 · ${t}`;
    ios.classList.add('done');
    and.querySelector('.n-body').textContent = `${sv}, Thu ${t} · deposit paid`;
    tm.push(setTimeout(() => { if (mob){ swapT = performance.now(); } }, 500));
    tm.push(setTimeout(() => { and.classList.add('ping'); shake = performance.now(); buzz([30, 70, 30]); }, mob ? 1300 : 900));
  });
  function reset(){ tm.forEach(clearTimeout); tm.length = 0; booked = false; swapT = 0; swap = 0; shake = 0;
    ios.classList.remove('done'); and.classList.remove('ping');
    ios.querySelectorAll('.a-t').forEach((x, i) => x.classList.toggle('on', i === 0));
    ios.querySelectorAll('.a-sv').forEach((x, i) => x.classList.toggle('on', i === 0));
    const go = ios.querySelector('.a-go'); go.textContent = 'Book 10:30'; go.dataset.t = '10:30'; }
  reset();

  const ptr = { x: 0, y: 0 };
  addEventListener('pointermove', e => { ptr.x = e.clientX / innerWidth - .5; ptr.y = e.clientY / innerHeight - .5; }, { passive: true });

  function size(w, h){ if (w === W && h === H) return; W = w; H = h; mob = W < 720;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix(); }

  /* the exit: the phones break into dots that stream past you as you dash out of the hall (a 2D layer over everything) */
  const bc = document.createElement('canvas'); bc.className = 'burst'; bc.setAttribute('aria-hidden', 'true'); pin.appendChild(bc);
  const bctx = bc.getContext('2d'); let parts = [], braf = 0, fired = false, lastQ = 0;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function burst(){
    const D = Math.min(devicePixelRatio || 1, 2); bc.width = Math.round(W * D); bc.height = Math.round(H * D); bctx.setTransform(D, 0, 0, D, 0, 0);
    parts = []; const cx = W / 2, cy = H / 2;
    const bil = (q, u, v) => [q[0][0] * (1 - u) * (1 - v) + q[1][0] * u * (1 - v) + q[2][0] * u * v + q[3][0] * (1 - u) * v,
                              q[0][1] * (1 - u) * (1 - v) + q[1][1] * u * (1 - v) + q[2][1] * u * v + q[3][1] * (1 - u) * v];
    phones.forEach((p, i) => { if (!p || !p.q) return;
      const q = p.q, w = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), h = Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]);
      // the same dots as the render: a neat grid, the render's dot size and colour (the iPhone's display stays light)
      const nx = Math.max(6, Math.round(w / 12)), ny = Math.max(12, Math.round(h / 12));
      const col = i === 0 ? [236, 238, 234] : [178, 204, 207];
      const add = (x, y, c, a) => parts.push({ x, y, z: 0.75 + Math.random() * 0.5, r: 1.9, c, a, dl: Math.random() * 90 });
      for (let a = 0; a <= nx; a++) for (let b = 0; b <= ny; b++){ const [x, y] = bil(q, (a + 0.5) / (nx + 1), (b + 0.5) / (ny + 1)); add(x, y, col, 0.95); }
      // the body's edge, a touch outside the display
      const e = q.map(([x, y]) => { const mx = (q[0][0] + q[2][0]) / 2, my = (q[0][1] + q[2][1]) / 2; return [mx + (x - mx) * 1.06, my + (y - my) * 1.04]; });
      for (let k = 0; k < 4; k++){ const A = e[k], B = e[(k + 1) % 4], n = Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 6);
        for (let j = 0; j < n; j++) add(A[0] + (B[0] - A[0]) * j / n, A[1] + (B[1] - A[1]) * j / n, [178, 204, 207], 0.9); }
      p.q = null; });
    const t0 = performance.now();
    cancelAnimationFrame(braf);
    const run = now => {
      const t = now - t0; bctx.clearRect(0, 0, W, H); let live = 0;
      for (const p of parts){ const k = Math.max(0, t - p.dl) / 900; if (k >= 1) continue;
        // you walk through them: each dot comes at you in perspective (out from the middle, growing), each at its own depth
        const S = 1 / Math.max(0.06, 1 - 0.94 * Math.pow(k, 1.6) * p.z);
        const x = cx + (p.x - cx) * S, y = cy + (p.y - cy) * S, r = p.r * S;
        live++; if (x < -r || y < -r || x > W + r || y > H + r) continue;
        const al = p.a * (k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25);
        bctx.fillStyle = `rgba(${p.c[0]},${p.c[1]},${p.c[2]},${al.toFixed(3)})`;
        bctx.beginPath(); bctx.arc(x, y, r, 0, 6.283); bctx.fill(); }
      braf = live ? requestAnimationFrame(run) : 0; if (!live) bctx.clearRect(0, 0, W, H); };
    if (!reduce) braf = requestAnimationFrame(run);
    tick(10);
  }

  const v = new THREE.Vector3();
  /** q: 0 → 1 through the finale hold; off = the finale is not on screen */
  function update(q, w, h, off){
    // left the finale going forward (from its later half) without the exit firing: fire it now
    if (off && ok && lastQ >= 0.5 && !fired){ fired = true; burst(); }
    if (off || !ok){ if (off && lastQ < 0.5) fired = false; lastQ = 0; cv.style.opacity = 0; ios.style.visibility = and.style.visibility = 'hidden'; return; }
    lastQ = q;
    size(w, h);
    const now = performance.now();
    const enter = ease(clamp(q / 0.28)), gone = q >= 0.86;
    if (gone && !fired){ fired = true; burst(); } else if (q < 0.8) fired = false;
    if (gone){ cv.style.opacity = 0; ios.style.visibility = and.style.visibility = 'hidden'; return; }
    const exit = 0;
    if (mob && swapT) swap = ease(clamp((now - swapT) / 700));
    // framing: both phones side by side on wide screens; on phones, one phone at a time
    const t = Math.tan(camera.fov * Math.PI / 360);
    const d = mob ? Math.max(H_MM * 1.22 / 2 / t, 79 * 1.45 / 2 / t / camera.aspect) : Math.max(H_MM * 1.32 / 2 / t, 186 * 1.4 / 2 / t / camera.aspect);
    camera.position.set(0, 0, d); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    cv.style.opacity = (1 - exit).toFixed(3);
    phones.forEach((p, i) => {
      const side = i === 0 ? -1 : 1;
      let x, z;
      if (mob){ const front = i === 0 ? 1 - swap : swap; x = side * (1 - front) * 58; z = -(1 - front) * 120; }
      else { x = side * (p.w / 2 + 14); z = 0; }
      const spin = (1 - enter) * Math.PI * 2.2 * side + ease(clamp((q - 0.7) / 0.16)) * Math.PI * 2 * side;   // ...and one more turn up close before they break into dots
      const bob = Math.sin(now / 1400 + i * 1.7) * 2;
      let sh = 0; if (shake){ const k = (now - shake) / 420; if (k < 1) sh = Math.sin(k * 40) * 0.05 * (1 - k); }
      p.pivot.position.set(x * (0.4 + 0.6 * enter), bob + (1 - enter) * -30 + exit * 90, z + (1 - enter) * -2600 + exit * 500);
      p.pivot.rotation.set(-ptr.y * 0.12 * enter, spin + ptr.x * 0.3 * enter + (i === 1 ? sh : 0), (i === 1 ? sh * 0.6 : 0));
      p.pivot.updateMatrixWorld(true);
      // the live display, pinned onto the 3D screen
      const n = new THREE.Vector3(0, 0, 1).transformDirection(p.pivot.matrixWorld);
      const c = new THREE.Vector3().setFromMatrixPosition(p.pivot.matrixWorld);
      const facing = n.dot(camera.position.clone().sub(c).normalize());
      const back = mob && (i === 0 ? 1 - swap : swap) < 0.5;
      if (!p.corners || facing < 0.15 || back){ p.el.style.visibility = 'hidden'; p.q = null; return; }
      const pts = p.corners.map(k => { v.copy(k).applyMatrix4(p.pivot.matrixWorld).project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; });
      p.el.style.visibility = 'visible'; warp(p.el, SW, SH, pts); p.q = pts;
      p.el.style.opacity = clamp((facing - 0.15) / 0.3).toFixed(3);
      const live = enter > 0.98 && q < 0.7 && (!mob || (i === 0 ? swap < 0.5 : swap > 0.5));
      p.el.style.pointerEvents = live ? 'auto' : 'none';
      p.el.style.zIndex = mob ? (((i === 0 ? 1 - swap : swap) > 0.5) ? 6 : 5) : 5;
    });
    renderer.render(scene, camera);
  }
  return { ready, update, reset };
}
