// 3D Lock beats 4 and 5: three cutaway views (X-ray diagnosis, Matte inked cutaway, machined Brushed Brass)
// and Beat 5's smooth key turn, key withdrawal, and crisp hold exiting directly into #page-05.
// Obsolete page-4 blue X-ray dissolve (JOIN.fade / join5) is retired.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { FACE } from '../page03/lock3d.js';
import { SECURITY_WORDS } from './security-words.js';
import { clamp, span, ease, lerp, HALL, B4, B5 } from './dive-shared.js';
import { sound } from '../engine/sound.js';
import { haptics } from '../engine/haptics.js';

const SW = SECURITY_WORDS;
// Beat 4's five numbered operational callouts, ordered top-to-bottom on the real 3D lock parts (01..05)
const SPOT_PARTS = ['key', 'pin3', 'plug', 'housing', 'cap'];
const PIN_Y_B5 = [-9.7, -22.7, -35.7, -48.7, -61.7];
export const SPOTS4 = SW.spots.map((s, i) => ({ ...s, part: SPOT_PARTS[i] }));
export const LOOKS4 = SW.looks;
/** Reduced-motion static architectural caption band for a Beat 4 look (x, m, or b) */
export const lookHTML = (k) => `<div class="dive__band dive__band--static" data-look="${k}"><p class="dive__band-k mono">${LOOKS4[k].e}</p><p class="dive__band-t display">${LOOKS4[k].l}</p><p class="dive__band-s">${LOOKS4[k].s}</p></div>`;
/** Beat 4 spot label: numbered part index + operational diagnosis (X-ray) or re-engineered fix (Matte); plain type, no box */
export const spotHTML = (k, i, style = '') => { const s = SPOTS4[i]; return `<div class="dive__spot" data-look="${k}" data-i="${i}"${style ? ` style="${style}"` : ''}><p class="dive__spot-n mono gt gt-h">${String(i + 1).padStart(2, '0')} · ${s.name}</p><p class="dive__spot-t mono gt gt-h">${k === 'x' ? s.weak : s.fix}</p></div>`; };
/** Reduced-motion static architectural precision caption for Beat 5 */
export const lockedHTML = () => `<div class="dive__band dive__band--static"><p class="dive__band-k mono">${LOOKS4.b.e}</p><p class="dive__band-t display">${LOOKS4.b.l}</p><p class="dive__band-s">${LOOKS4.b.s}</p></div>`;
const b4HTML = () => `<div class="dive__b4">${['x', 'm'].map((k) => SPOTS4.map((_, i) => spotHTML(k, i)).join('')).join('')}</div>`;

export { b4HTML };

/** Retired page-4 blue X-ray join stub (kept for export/ctx compatibility; allocates zero GPU resources) */
export function joinSetup() {
  return { xScene: null, xHolder: null, xQuad: null, xQuadScene: null, xBox: () => null };
}

/** Beat 4 (X-ray diagnosis, Matte inked cutaway, Brushed Brass rebuild) and Beat 5 (smooth key turn & crisp hold) */
export function beats4to5(ctx) {
  const { top, LOOK, renderer, dpr, camera, lmat, segGeo, V3, lockScene, lock, MAT_OF, b1, setLock, room, A_FRAME, b3, prepB3, aFrame, restoreParts, beat3 } = ctx;
  const b4 = { ready: false, key: '', noCap: false, mirrors: [], scenes: null, bMats: null, looks: {}, lines: [], frame: null, lastWipe: '', lastSpotN: 0, lastSpotLk: '' };
  const b4v = { cW: V3(), dir: V3(), r: V3(), u: V3(), v: V3(), box: new THREE.Box3(), bb: new THREE.Box3() };
  const b4El = top.querySelector('.dive__b4');
  const spotEls = Object.fromEntries(['x', 'm'].map((k) => [k, [...b4El.querySelectorAll(`.dive__spot[data-look="${k}"]`)]]));

  /** Build Beat 4's three inspection scenes (sharing the real lock's creased + machined-UV geometry), shadow, and overlay */
  function buildB4() {
    if (!b3.ready) prepB3();
    const sX = new THREE.Scene(), sM = new THREE.Scene(), sB = new THREE.Scene();
    // Matte Inked cutaway lighting (hero moment — kept crisp and faithful)
    sM.add(new THREE.HemisphereLight(0xffffff, 0xb9b6ae, 2.0));
    { const k = new THREE.DirectionalLight(0xffffff, 1.4); k.position.set(-0.6, 1, 1.4); sM.add(k); }
    // Machined Brushed Brass lighting: calibrated against shared studio_small_09_1k.hdr + warm key + subtle Prussian rim
    sB.environment = ctx.studioEnv || ctx.roomEnv;
    sB.environmentRotation.set(0, 0.45 * Math.PI, 0);
    { const key = new THREE.DirectionalLight(0xfff1dc, 1.35); key.position.set(-1.2, 1.8, 1.4); sB.add(key);
      const rim = new THREE.DirectionalLight(0x9ec0eb, 0.45); rim.position.set(1.6, -0.5, -1.2); sB.add(rim); }
    // X-Ray shader (crisp Fresnel cutaway, untouched contrast)
    const xMat = new THREE.ShaderMaterial({
      uniforms: { glow: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float glow; varying vec3 vN; varying vec3 vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float a = .05 + pow(f, 2.2) * .55 + glow * .25; gl_FragColor = vec4(vec3(.93,.95,.97) * a, a); }',
    });
    // Matte Inked clay material (crisp Cool Mineral Paper clay + ink hairlines)
    const mMat = new THREE.MeshStandardMaterial({ color: 0xECEEEB, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    // Machined satin Brushed Brass, Brushed Steel, and Anodized Obsidian (512x512 multi-pass satin lathe roughnessMap;
    // avoids per-pixel dFdx/dFdy bumpMap derivatives during double-pass Beat 4/5 scissor wipes)
    const brushed = ctx.brushedMap;
    const AM = {
      brass: { color: 0xC8A564, metalness: 0.92, roughness: 0.36, roughnessMap: brushed, envMapIntensity: 1.26 },
      steel: { color: 0xC4C8CE, metalness: 0.92, roughness: 0.33, roughnessMap: brushed, envMapIntensity: 1.15 },
      dark: { color: 0x363A40, metalness: 0.85, roughness: 0.43, roughnessMap: brushed, envMapIntensity: 0.98 },
    };
    const bMats = Object.fromEntries(Object.entries(AM).map(([k, v]) => {
      const m = new THREE.MeshStandardMaterial(v);
      m.envMapRotation.set(0, 0.45 * Math.PI, 0);
      return [k, m];
    }));
    const res = (m) => { m.resolution.set(Math.round(ctx.W * dpr), Math.round(ctx.H * dpr)); return m; };
    const xLine = res(lmat({ color: 0xF2F4F8, opacity: 0.72, depthWrite: false })), mLine = res(lmat({ color: 0x0E1014, opacity: 1 }));
    let segs = 0, tris = 0;
    ctx.doorLock.solids.forEach((m) => {
      const name = m.userData.part, pe = ctx.lockParts.by[name].edges, eg = segGeo(pe);
      segs += pe.length / 6; tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
      const mk = (sc, mat, lm) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; sc.add(g); const me = new THREE.Mesh(m.geometry, mat); me.renderOrder = 1; g.add(me);
        if (lm) { const l = new LineSegments2(eg, lm); l.renderOrder = 2; g.add(l); } return g; };
      b4.mirrors.push({ m, g: [mk(sX, xMat, xLine), mk(sM, mMat, mLine), mk(sB, bMats[MAT_OF(name)], null)] });
    });
    // Soft contact shadow under the brass lock on Matte Obsidian
    { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(0,0,0,.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
      const shG = new THREE.Group(); shG.matrixAutoUpdate = false; sB.add(shG);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6 * b1.U, 1.4 * b1.U), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
      const lb = b3.lockBox; sh.rotation.x = -Math.PI / 2; sh.position.set((lb.min.x + lb.max.x) / 2, lb.min.y - 0.02 * b1.U, (lb.min.z + lb.max.z) / 2); shG.add(sh);
      b4.shadow = shG; }
    // Overlay in CSS px (y down): Primary Light hairline leaders, anchor dots, and wipe hairline
    const ov = new THREE.Scene(), ovCam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
    const leadMat = res(lmat({ color: 0xF2F4F8, opacity: 0.85, depthTest: false, depthWrite: false })), wipeMat = res(lmat({ color: 0xF2F4F8, opacity: 1, depthTest: false, depthWrite: false }));
    const lead = new LineSegments2(segGeo(new Array(6 * SPOTS4.length).fill(0)), leadMat); lead.frustumCulled = false; lead.renderOrder = 0; ov.add(lead);
    const wipe = new LineSegments2(segGeo([0, 0, 0, 0, -1, 0]), wipeMat); wipe.frustumCulled = false; wipe.renderOrder = 0; ov.add(wipe);
    const dotG = new THREE.CircleGeometry(1, 24);
    const ringM = new THREE.MeshBasicMaterial({ color: 0x0A0B0D, toneMapped: false, depthTest: false, depthWrite: false }), dotM = new THREE.MeshBasicMaterial({ color: 0xF2F4F8, toneMapped: false, depthTest: false, depthWrite: false });
    const dots = SPOTS4.map(() => { const g = new THREE.Group(), r = new THREE.Mesh(dotG, ringM), d = new THREE.Mesh(dotG, dotM); r.scale.setScalar(3.75); d.scale.setScalar(2.5); r.renderOrder = 1; d.renderOrder = 2; g.add(r, d); g.visible = false; ov.add(g); return g; });
    b4.spots = SPOTS4.map((s) => {
      const m = ctx.doorLock.solids.find((x) => x.userData.part === s.part); m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, C = bb.getCenter(V3());
      const local = s.part === 'key' ? V3(C.x, C.y, bb.max.z * 0.85 + bb.min.z * 0.15) : s.part === 'housing' ? V3(bb.max.x, C.y - (bb.max.y - bb.min.y) * 0.25, C.z) : C;
      return { ...s, m, local };
    });
    b4.scenes = { x: sX, m: sM, b: sB }; b4.bMats = bMats; b4.ov = { scene: ov, cam: ovCam, lead, wipe, dots, buf: new Float32Array(6 * SPOTS4.length) };
    b4.cam = new THREE.PerspectiveCamera(A_FRAME.fov, 1, 1, 1e6);
    b4.segs = segs; b4.tris = tris; b4.ready = true;
  }

  /** Camera on the A line at this yaw, d world units from lock centre, slid sideways (ox, oy px on screen) */
  function aim4(cam, yaw, d, ox = 0, oy = 0, pitchOff = 0) {
    const pitch = A_FRAME.pitch + pitchOff;
    const cp = Math.cos(pitch); b4v.dir.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
    cam.position.copy(b4v.cW).addScaledVector(b4v.dir, d); cam.up.set(0, 1, 0); cam.lookAt(b4v.cW); cam.updateMatrixWorld();
    if (ox || oy) {
      const k = 2 * d * Math.tan(cam.fov * Math.PI / 360) / ctx.H;
      b4v.r.setFromMatrixColumn(cam.matrixWorld, 0); b4v.u.setFromMatrixColumn(cam.matrixWorld, 1);
      cam.position.addScaledVector(b4v.r, -ox * k).addScaledVector(b4v.u, oy * k); cam.updateMatrixWorld();
    }
  }
  /** Lock bounding box (world) projected on screen through cam: { l, r, t, b } px */
  function box4(cam) {
    const bx = b4v.box, xs = [], ys = [];
    for (let i = 0; i < 8; i++) { b4v.v.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).project(cam); xs.push((b4v.v.x + 1) / 2 * ctx.W); ys.push((1 - b4v.v.y) / 2 * ctx.H); }
    return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
  }
  /** Frame the lock smoothly from Beat 3's centred A-frame (kIn=0) -> Beat 4's labelled rect (kIn=1,kOut=0) -> full-width brassRect (kIn=1,kOut=1) */
  function frame4(cam, yaw, d, kIn = 1, kOut = 0, tiltYaw = 0, tiltPitch = 0) {
    aim4(cam, yaw, d);
    if (kIn <= 0) return;
    const bx = box4(cam), R = b4.frame.rect, B = b4.frame.brassRect;
    const tx = lerp((R.l + R.r) / 2, (B.l + B.r) / 2, kOut);
    const ty = lerp((R.t + R.b) / 2, (B.t + B.b) / 2, kOut);
    aim4(cam, yaw + tiltYaw, d, kIn * (tx - (bx.l + bx.r) / 2), kIn * (ty - (bx.t + bx.b) / 2), tiltPitch);
  }
  const yaw4 = (p) => lerp(B4.yaw[0], B4.yaw[1], ease(p));

  /** Beat 4 layout per viewport: safe room strictly between top strip and bottom architectural caption band,
   *  lock camera distances for labelled cutaways (d4) and full-width brass rebuild/Beat 5 (dEnd), and spot columns. */
  function layout4() {
    const bandTop = !b4.noCap && ctx.lockBandR ? ctx.lockBandR.t : ctx.lastTb;
    const key = `${ctx.W}x${ctx.H}:${ctx.lastStrip}:${ctx.lastTb}:${Math.round(bandTop)}:${ctx.gu}:${b4.noCap ? 1 : 0}`;
    if (b4.key === key) return; b4.key = key;
    const u = ctx.gu, desktop = ctx.W >= 1024, N = Math.round(ctx.W / u), side = desktop ? 5 : 1;
    // Safe room: cleanly below top strip and cleanly above the bottom architectural caption band (and 46px mobile footer)
    const aT = Math.ceil((ctx.lastStrip + u) / u - 1e-6) * u;
    const botLim = Math.min(ctx.lastTb, bandTop) - Math.max(14, u);
    const aB = Math.max(aT + 8 * u, Math.floor(botLim / u + 1e-6) * u);
    const aL = side * u, aR = Math.floor((ctx.W - side * u) / u + 1e-6) * u;
    const two = ctx.W >= ctx.H, all = [...spotEls.x, ...spotEls.m];
    all.forEach((el) => { el.classList.toggle('is-one', two); el.classList.remove('is-l'); el.style.width = 'max-content'; el.style.left = '0px'; el.style.top = '0px'; });
    const lone = (p) => { const t = p.firstChild; if (!t) return false; const s = t.textContent, rg = document.createRange(), tops = new Map(); let i = 0;
      for (const w of s.split(' ')) { rg.setStart(t, i); rg.setEnd(t, i + w.length); const r = rg.getClientRects()[0]; if (r) { const y = Math.round(r.top); tops.set(y, (tops.get(y) || 0) + 1); } i += w.length + 1; }
      return tops.size > 1 && [...tops.values()].some((c) => c === 1); };
    let colW;
    if (two) colW = Math.ceil((Math.max(...all.map((el) => el.getBoundingClientRect().width)) + 1) / u);
    else {
      const tw = (p) => { const rg = document.createRange(); rg.selectNodeContents(p); return rg.getBoundingClientRect().width; };
      const nameW = Math.ceil((Math.max(...all.map((el) => tw(el.querySelector('.dive__spot-n')))) + 1) / u);
      for (colW = Math.max(6, nameW); colW < N - 6; colW++) { all.forEach((el) => { el.style.width = `${colW * u}px`; }); if (!all.some((el) => lone(el.querySelector('.dive__spot-t')))) break; }
    }
    all.forEach((el) => { el.style.width = `${colW * u}px`; });
    const colX = Math.floor((aR - colW * u) / u + 1e-6) * u;
    const rect = two ? { l: aL + (colW + 2) * u, r: aR - (colW + 2) * u, t: aT, b: aB } : { l: aL, r: colX - u, t: aT, b: aB };
    const brassRect = { l: aL, r: aR, t: aT, b: aB };
    b4v.box.makeEmpty();
    ctx.doorLock.solids.forEach((m) => {
      if (!m.parent) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      b4v.box.union(b4v.bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    });
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, d0 = aFrame().dA * mmW, cam = b4.cam;
    cam.fov = A_FRAME.fov; cam.aspect = ctx.W / ctx.H; cam.near = 0.01 * d0; cam.far = 1e3 * d0; cam.updateProjectionMatrix();
    const fitsIn = (yaw, d, r) => { aim4(cam, yaw, d); const b = box4(cam); return b.r - b.l <= r.r - r.l && b.b - b.t <= r.b - r.t; };
    const fitYaws = (yaws, r, startD) => {
      let dist = startD;
      for (const yaw of yaws) {
        if (fitsIn(yaw, dist, r)) continue;
        let lo = dist, hi = dist; while (!fitsIn(yaw, hi, r) && hi < d0 * 50) hi *= 1.25;
        for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (fitsIn(yaw, m, r)) hi = m; else lo = m; }
        dist = hi;
      }
      return dist;
    };
    const b4Yaws = [0, 0.25, 0.5, 0.75, 1].map((t) => lerp(B4.yaw[0], B4.yaw[1], t));
    const d4 = fitYaws(b4Yaws, rect, d0);
    // Brass rebuild + Beat 5 full-width hero framing inside brassRect (clear of strip and bottom caption band across all Beat 4b/5 yaws)
    const dEnd = fitYaws([yaw4(B4.back[0]), yaw4(B4.back[1]), B4.yaw[1], B5.yaw[1]], brassRect, d0 * 0.85);
    b4.frame = { rect, brassRect, d0, d4, dEnd, colW, colX, two, area: { t: aT, b: aB, l: aL, r: aR } };
    const h2 = (y) => Math.round(y / (u / 2)) * (u / 2);
    // Compute shared Beat 4 midpoint lock bounds and anchor side assignments ONCE so X-ray and Matte
    // NEVER flip sides mid-transition and callouts 01..05 run strictly top-to-bottom on every viewport.
    const sharedBx = { l: Infinity, r: -Infinity };
    [B4.wipes[0][1], 0.5, B4.wipes[2][0]].forEach((p) => {
      frame4(cam, yaw4(p), d4, 1, 0);
      const b = box4(cam);
      sharedBx.l = Math.min(sharedBx.l, b.l);
      sharedBx.r = Math.max(sharedBx.r, b.r);
    });
    frame4(cam, yaw4(0.5), d4, 1, 0);
    const midAnchors = b4.spots.map((s) => {
      b4v.v.copy(s.local).applyMatrix4(s.m.matrixWorld).project(cam);
      return [(b4v.v.x + 1) / 2 * ctx.W, (1 - b4v.v.y) / 2 * ctx.H];
    });
    const sharedCx = (sharedBx.l + sharedBx.r) / 2;
    const sharedRight = midAnchors.map((a) => !two || a[0] >= sharedCx);
    const xL = Math.ceil((sharedBx.r + 1.5 * u) / u - 1e-6) * u;
    const xR = Math.floor((sharedBx.l - 1.5 * u) / u + 1e-6) * u;

    for (const lk of ['x', 'm']) {
      const items = spotEls[lk].map((el, i) => {
        const right = sharedRight[i];
        el.classList.toggle('is-l', !right);
        const x = right ? (two ? xL : colX) : xR - colW * u;
        el.style.left = `${x}px`;
        const r0 = el.getBoundingClientRect(), rn = el.querySelector('.dive__spot-n').getBoundingClientRect();
        return { i, el, right, x, w: colW * u, h: r0.height, mid: (rn.top + rn.bottom) / 2 - r0.top, ay: midAnchors[i][1], top: 0 };
      });
      [true, false].forEach((sd) => {
        // Strict index order (01 -> 05) guarantees monotonic top-to-bottom numbering on both Desktop & Mobile
        const col = items.filter((it) => it.right === sd).sort((a, b) => a.i - b.i); if (!col.length) return;
        const stack = (gap) => { col.forEach((it, j) => { const want = h2(it.ay - it.mid); it.top = j ? Math.max(want, col[j - 1].top + col[j - 1].h + gap) : Math.max(aT, want); });
          const over = col[col.length - 1].top + col[col.length - 1].h - aB;
          if (over > 0) { for (let j = col.length - 1; j >= 0; j--) { const lim = j === col.length - 1 ? aB - col[j].h : col[j + 1].top - gap - col[j].h; col[j].top = Math.min(col[j].top, Math.floor(lim / (u / 2) + 1e-6) * (u / 2)); } }
          return col[0].top >= aT - 0.5; };
        if (!stack(u)) stack(u / 2);
      });
      items.forEach((it) => { it.el.style.top = `${it.top}px`; it.end = it.right ? [it.x - u / 2 - 2, it.top + it.mid] : [it.x + it.w + u / 2 + 2, it.top + it.mid]; });
      b4.looks[lk] = { items };
    }
    const oc = b4.ov.cam; oc.left = 0; oc.right = ctx.W; oc.top = 0; oc.bottom = -ctx.H; oc.updateProjectionMatrix();
  }

  /** Beat 4 at p (0..1): X-ray diagnosis, Matte inked cutaway, wipe to Brushed Brass */
  function beat4(p) {
    if (!b4.ready) buildB4();
    b4.on = true;
    const W1 = B4.wipes[0][1];
    if (p < W1) beat3(1);
    else { restoreParts(); if (b1.keyH && !b1.keyH.parent) ctx.doorLock.body.add(b1.keyH); if (b1.keyH) b1.keyH.visible = true; setLock(0, 1); if (room.O) room.O.visible = false; }
    lock.updateMatrixWorld(true);
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, U = b1.U * mmW;
    b4v.cW.copy(room.c).applyMatrix4(ctx.doorLock.body.matrixWorld);
    layout4();
    const F = b4.frame, yaw = yaw4(p), kIn = ease(span(p, ...B4.frame)), kOut = ease(span(p, ...B4.back));
    const dIn = F.d0 * Math.pow(F.d4 / F.d0, kIn);
    const d = dIn * Math.pow(F.dEnd / dIn, kOut);
    camera.fov = A_FRAME.fov; camera.near = 0.03 * d; camera.far = 2 * d + 4 * b3.lockR * mmW; camera.updateProjectionMatrix();
    frame4(camera, yaw, d, kIn, kOut);
    if (p < W1) { const dC = camera.position.distanceTo(b4v.cW) + b3.lockR * mmW; lockScene.fog.near = dC; lockScene.fog.far = dC + 6 * U; }
    mirror4();
    const seq = [['dark', 'x'], ['x', 'm'], ['m', 'b']];
    let from = 'x', to = null, w = 0;
    for (let i = 0; i < 3; i++) { const [s0, s1] = B4.wipes[i]; if (p < s0) { from = seq[i][0]; break; } if (p < s1) { [from, to] = seq[i]; w = ease(span(p, s0, s1)); break; } from = seq[i][1]; }
    const settled = to ? null : from;
    const ov = b4.ov, buf = ov.buf; let n = 0; const lines = [];
    ov.dots.forEach((g) => { g.visible = false; });
    for (const lk of ['x', 'm']) {
      const t0 = B4.spots[lk];
      b4.looks[lk].items.forEach((it) => {
        const on = settled === lk && p >= t0 + it.i * B4.spots.step;
        it.el.classList.toggle('on', on);
        if (!on) return;
        const s = b4.spots[it.i]; b4v.v.copy(s.local).applyMatrix4(s.m.matrixWorld).project(camera);
        const ax = (b4v.v.x + 1) / 2 * ctx.W, ay = (1 - b4v.v.y) / 2 * ctx.H, [ex, ey] = it.end;
        buf.set([ax, -ay, 0, ex, -ey, 0], 6 * n); n++;
        ov.dots[it.i].visible = true; ov.dots[it.i].position.set(ax, -ay, 0);
        lines.push({ x1: ax, y1: ay, x2: ex, y2: ey, tag: `b4:leader${it.i + 1}` });
      });
    }
    { const ib = ov.lead.geometry.attributes.instanceStart.data; ib.array.set(buf); ib.needsUpdate = true; ov.lead.geometry.instanceCount = n; ov.lead.visible = n > 0; }
    const wx = Math.round(w * ctx.W), wiping = !!to && w > 0 && w < 1;
    ov.wipe.visible = wiping;
    if (wiping) {
      const tb = ctx.lastTbR, lb = !b4.noCap ? ctx.lockBandR : null;
      let foot = ctx.H;
      if (tb && wx >= tb.l - 1 && wx <= tb.r + 1) foot = Math.min(foot, tb.t);
      if (lb && wx >= lb.l - 1 && wx <= lb.r + 1) foot = Math.min(foot, lb.t);
      const ib = ov.wipe.geometry.attributes.instanceStart.data; ib.array.set([wx, -ctx.lastStrip, 0, wx, -foot, 0]); ib.needsUpdate = true;
      lines.push({ x1: wx, y1: ctx.lastStrip, x2: wx, y2: foot, tag: 'b4:wipe' });
    }
    b4.lines = lines;
    const step = to ? `${from}>${to}` : settled === 'x' ? 'xray' : settled === 'm' ? 'matte' : 'brass';
    // Hook 8: Hairline scissor wipes (dark>x, x>m, m>b) + sequential callout ticks (01..05) + precision figures
    if (to) {
      if (step !== b4.lastWipe) {
        b4.lastWipe = step;
        if (!ctx.silent) { sound.click(false); haptics.tick(12); }
      }
      b4.lastSpotN = 0;
      b4.lastSpotLk = '';
    } else {
      b4.lastWipe = '';
      if (settled === 'x' || settled === 'm') {
        if (settled !== b4.lastSpotLk) { b4.lastSpotLk = settled; b4.lastSpotN = 0; }
        if (n > b4.lastSpotN) { if (!ctx.silent) sound.tick(); }
        b4.lastSpotN = n;
      }
    }
    ctx.setLockFig?.('x', `X-RAY CUTAWAY · 0${settled === 'x' ? n : 5} POINTS`);
    ctx.setLockFig?.('m', `TOLERANCE · ±0.02 MM`);
    if (p < 0.999) ctx.setLockFig?.('b', 'BRUSHED BRASS · PLUG 90.0°');
    return { beat: 4, p: +p.toFixed(4), step, from, to, w: +w.toFixed(3), wx, settled, labels: n, hall: false, head: false, yaw: +yaw.toFixed(4), frameK: +(kIn * (1 - kOut)).toFixed(3),
      d: +(d / F.d0).toFixed(3), d4: +(F.d4 / F.d0).toFixed(3), dEnd: +(F.dEnd / F.d0).toFixed(3), cols: F.two ? 2 : 1, colW: F.colW, segs: b4.segs, tris: b4.tris };
  }

  function mirror4() {
    b4.mirrors.forEach(({ m, g }) => { const vis = m.parent ? m.parent.visible !== false : false; for (const gg of g) { gg.matrix.copy(m.matrixWorld); gg.matrixWorldNeedsUpdate = true; gg.visible = vis; } });
    b4.shadow.matrix.copy(ctx.doorLock.body.matrixWorld); b4.shadow.matrixWorldNeedsUpdate = true;
  }

  /** Render Beat 4 / Beat 5 on Anodized Carbon (#0A0B0D) with clean scissor wipes and calibrated ACESFilmic brass exposure */
  function render4(bt) {
    const pass = (key, x0, x1) => {
      renderer.setScissor(x0, 0, Math.max(0, x1 - x0), ctx.H);
      renderer.setClearColor(0x0A0B0D, 1);
      renderer.toneMapping = key === 'x' || key === 'm' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = key === 'b' ? 1.0 : key === 'dark' ? LOOK.exposure : 1;
      renderer.clear(); renderer.render(key === 'dark' ? lockScene : b4.scenes[key], camera);
    };
    renderer.autoClear = false; renderer.setScissorTest(true);
    pass(bt.from, 0, ctx.W);
    if (bt.to && bt.wx > 0) pass(bt.to, 0, bt.wx);
    renderer.setScissorTest(false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = LOOK.exposure; renderer.setClearColor(0x000000, 0);
    renderer.render(b4.ov.scene, b4.ov.cam);
    renderer.autoClear = true;
  }

  function leave4() {
    if (!b4.on) return; b4.on = false;
    [...spotEls.x, ...spotEls.m].forEach((el) => el.classList.remove('on'));
  }

  // ---------- Beat 5: Final Brushed Brass Rebuild, Smooth Key Turn & Crisp Hold -> Direct Exit to #page-05 ----------
  const b5 = { key: '', d0: 1, d5: 1, k: 1, offOut: 170, small: false, hidKey: false, tiltYaw: 0, tiltPitch: 0, latched: false, pinDrop: 0, held: false };
  const b5v = { box: new THREE.Box3() };
  const yaw5 = (p) => lerp(B5.yaw[0], B5.yaw[1], ease(p));
  const dist5 = () => b5.d0;

  function layout5() {
    const key = `${b4.key}`; if (b5.key === key) return; b5.key = key;
    const F = b4.frame, cam = b4.cam;
    b5.d0 = b5.d5 = F.dEnd;
    b5.k = 1;
    // Key withdrawal distance: slide cleanly along keyway until key bounding box clears the viewport with zero pop
    { const pe = B5.out[1]; frame4(cam, yaw5(pe), dist5(pe), 1, 1); cam.near = 0.03 * dist5(pe); cam.updateProjectionMatrix();
      const kh = b1.keyH, z0 = kh.position.z, r0 = kh.rotation.z, bx = b5v.box, v = b4v.v;
      const keyMesh = ctx.doorLock.solids.find((m) => m.userData.part === 'key');
      if (keyMesh && !keyMesh.geometry.boundingBox) keyMesh.geometry.computeBoundingBox();
      const kb = keyMesh?.geometry.boundingBox;
      let off = 40; kh.rotation.z = 0;
      const clear = () => { kh.position.z = off; kh.updateMatrixWorld(true);
        if (kb) bx.copy(kb).applyMatrix4(keyMesh.matrixWorld); else bx.setFromObject(kh);
        const xs = [], ys = [];
        for (let i = 0; i < 8; i++) { v.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).applyMatrix4(cam.matrixWorldInverse);
          if (-v.z < 2 * cam.near) return 'near'; v.applyMatrix4(cam.projectionMatrix); xs.push((v.x + 1) / 2 * ctx.W); ys.push((1 - v.y) / 2 * ctx.H); }
        return Math.max(...xs) < -2 || Math.min(...xs) > ctx.W + 2 || Math.max(...ys) < -2 || Math.min(...ys) > ctx.H + 2 ? 'out' : 'in'; };
      let r = clear(); while (r === 'in' && off < 3000) { off += 2; r = clear(); }
      b5.offOut = off; b5.exit = r; kh.position.z = z0; kh.rotation.z = r0; kh.updateMatrixWorld(true); }
    cam.near = 0.01 * F.d0; cam.updateProjectionMatrix();
    b5.onLayout?.();
  }

  function b5Share(off) {
    if (!b5.key) return null;
    const k = clamp(off / b5.offOut); let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ease(m) < k) lo = m; else hi = m; }
    return hi;
  }

  /** Beat 5 at p (0..1): brushed brass key turn, smooth withdrawal, crisp hold ("Clicks on the first turn.") */
  function beat5(p) {
    beat4(1);
    layout5();
    const turn = 1 - ease(span(p, ...B5.turn)), kOut = ease(span(p, ...B5.out)), off = b5.offOut * kOut;
    setLock(off, turn);
    const gone = p >= B5.out[1];
    b1.keyH.visible = !gone; b5.hidKey = gone;
    lock.updateMatrixWorld(true);
    const yaw = yaw5(p), d = dist5(p), mmW = HALL.door.lock.face * ctx.K / FACE.h;
    const tYaw = gone ? (b5.tiltYaw || 0) : 0, tPitch = gone ? (b5.tiltPitch || 0) : 0;
    camera.fov = A_FRAME.fov; camera.near = 0.03 * d; camera.far = 2 * d + 4 * b3.lockR * mmW; camera.updateProjectionMatrix();
    frame4(camera, yaw, d, 1, 1, tYaw, tPitch);
    mirror4();
    // Hook 9: Beat 5 brass key turn (90 -> 0 deg) latch, 5 sequential pin drops on withdrawal, and hold tick
    if (p >= B5.turn[1]) {
      if (!b5.latched) { b5.latched = true; if (!ctx.silent) { sound.latch(); haptics.click(); } }
    } else if (p < B5.turn[0]) {
      b5.latched = false;
    }
    if (p < B5.out[0]) {
      b5.pinDrop = 0;
    } else {
      for (let i = 0; i < PIN_Y_B5.length; i++) {
        const bit = 1 << i;
        const dropped = off > PIN_Y_B5[i] + 78;
        if (dropped && !(b5.pinDrop & bit)) { b5.pinDrop |= bit; if (!ctx.silent) sound.tick(); }
        else if (!dropped && (b5.pinDrop & bit)) { b5.pinDrop &= ~bit; }
      }
    }
    if (p >= B5.locked) {
      if (!b5.held) { b5.held = true; if (!ctx.silent) haptics.tick(14); }
      ctx.setLockFig?.('b', 'CLEARANCE 0.02 MM · LOCKED');
    } else {
      b5.held = false;
      ctx.setLockFig?.('b', p >= B5.turn[1] ? 'PLUG 0.0° · LOCKED' : `PLUG ${(turn * 90).toFixed(1)}° · LOCKING`);
    }
    const step = p < B5.turn[1] ? 'turning' : p < B5.out[0] ? 'click' : !gone ? 'withdrawal' : 'hold';
    return { beat: 5, p: +p.toFixed(4), step, from: 'b', to: null, w: 0, wx: 0, settled: 'b', hall: false, head: false, turn: +turn.toFixed(4), off: +off.toFixed(2), offOut: b5.offOut, exit: b5.exit,
      key: !gone, keyOut: +kOut.toFixed(3), locked: p >= B5.locked, small: false, yaw: +yaw.toFixed(4), d: +(d / b4.frame.d0).toFixed(3), d5: +(b5.d5 / b4.frame.d0).toFixed(3), k: 1, join: 0,
      lifts: b1.pins.map((h) => +h.position.length().toFixed(2)) };
  }

  function leave5() {
    if (b5.hidKey) { b5.hidKey = false; if (b1.keyH) b1.keyH.visible = true; }
  }
  return { b4, buildB4, beat4, render4, leave4, b5, b5Share, beat5, leave5 };
}
