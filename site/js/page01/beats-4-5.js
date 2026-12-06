// The security page's beats 4 and 5 and the join into page 4 (6 Dec, technical run piece 4: dive.js split, its last
// part), moved out of dive.js as they were: beat 4's and 5's words (their own alias of security-words.js), and two
// builders that createDive (dive.js) calls where their code used to stand, so everything is built in the same order:
// joinSetup (the join's scene and its blue quad, page 4's X-ray copy's holder, xBox) and beats4to5 (beat 4, the three
// views, with buildB4; beat 5, "Locked.", with the join's camera move). As in hall.js and beats-1-3.js, they share
// the dive's state through ctx (dive-state.js): mutable values are always read and written as ctx.NAME, fixed
// references (the stage's, and the earlier builders') are taken from ctx at the top of each builder.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { FACE } from '../page03/lock3d.js';
import { SECURITY_WORDS } from './security-words.js';
import { clamp, span, ease, lerp, HALL, B4, B5 } from './dive-shared.js';

// the security page's words (28 Nov): every one is a placeholder (flagged Draft), all in one list (security-words.js)
const SW = SECURITY_WORDS;
// beat 4 (28 Nov): the five spots, each on its part (the model has no springs: the fifth, "springs", points at the cap
// that holds them), the thief's weak spot and our fix (the words); one caption per look
const SPOT_PARTS = ['key', 'pin3', 'plug', 'housing', 'cap'];
export const SPOTS4 = SW.spots.map((s, i) => ({ ...s, part: SPOT_PARTS[i] }));
export const LOOKS4 = SW.looks;
/** a look's caption: the Draft flag (it also flags the look's labels on screen), the eyebrow, the line */
export const lookHTML = (k) => `<div class="dive__look" data-look="${k}"><p class="dive__look-f ph mono gt gt-h" data-draft-flag>Draft</p><p class="dive__look-e mono gt gt-h" data-draft>${LOOKS4[k].e}</p><p class="dive__look-l display gt" data-draft>${LOOKS4[k].l}</p></div>`;
/** a spot's label: its number and part, then the weak spot (X-ray) or the fix (matte); plain type, no box */
export const spotHTML = (k, i, style = '') => { const s = SPOTS4[i]; return `<div class="dive__spot" data-look="${k}" data-i="${i}"${style ? ` style="${style}"` : ''}><p class="dive__spot-n mono gt gt-h" data-draft>${String(i + 1).padStart(2, '0')} · ${s.name}</p><p class="dive__spot-t mono gt gt-h" data-draft>${k === 'x' ? s.weak : s.fix}</p></div>`; };
/** beat 5's last word (28 Nov): "Locked." in the site's serif, centred, its Draft flag over it */
export const lockedHTML = () => `<div class="dive__locked"><p class="dive__locked-f ph mono gt gt-h">Draft</p><p class="dive__locked-l display gt" data-draft>${SW.locked}</p></div>`;
const b4HTML = () => `<div class="dive__b4">${['x', 'm', 'b'].map(lookHTML).join('')}${['x', 'm'].map((k) => SPOTS4.map((_, i) => spotHTML(k, i)).join('')).join('')}${lockedHTML()}</div>`;

export { b4HTML };

/** the join into page 4: its scene, the blue ground's quad, the holder of page 4's X-ray copy (filled by the lock's
 *  loading), and that copy's box on screen (createDive, after the static hairlines) */
export function joinSetup(ctx) {
  const { xCam, v4 } = ctx;
  // the join into page 4 (beat 5's end): the blue ground, then page 4's first frame (the lock's hairlines, a second copy,
  // no depth test, built exactly as page04/turn.js builds its lock), seen through page 4's own lens so the seam is exact
  const xScene = new THREE.Scene(), xHolder = new THREE.Group(); xHolder.matrixAutoUpdate = false; xScene.add(xHolder);
  const xQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Vector3(23 / 255, 63 / 255, 115 / 255) }, uA: { value: 0 } },   // #173F73 as it is (sRGB, straight to the canvas)
    transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ gl_FragColor = vec4(uC, uA); }' }));
  xQuad.frustumCulled = false; const xQuadScene = new THREE.Scene(); xQuadScene.add(xQuad);
  /** page 4's lock (the join's X-ray copy) on the screen, through page 4's camera */
  function xBox() {
    const bx = new THREE.Box3().setFromObject(ctx.xLock.root), xs = [], ys = [];
    if (bx.isEmpty()) return null;
    for (let i = 0; i < 8; i++) { v4.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).project(xCam); xs.push((v4.x + 1) / 2 * ctx.W); ys.push((1 - v4.y) / 2 * ctx.H); }
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  return { xScene, xHolder, xQuad, xQuadScene, xBox };
}

/** beat 4 (the three views) and beat 5 ("Locked.", the key coming out, the join's camera move) (createDive, after
 *  beats 1 to 3) */
export function beats4to5(ctx) {
  const { top, LOOK, renderer, dpr, camera, xCam, lmat, segGeo, V3, lockScene, lock, MAT_OF, b1, setLock, room, A_FRAME, b3, prepB3, aFrame, restoreParts, beat3 } = ctx;
  // ---------- the security page, beat 4 (28 Nov, Part 5 "The security page, as demoed"): three ways to see one lock ----------
  // The reference: tools/reference/security-demo-27nov.html place4(), render4() and pass() (Wajih approved them), in the
  // lab's own looks (site/dev/lab/opt-a.js): A3 X-ray (its see-through shader, white hairlines), A1 matte (clay, ink
  // hairlines, its light), A2 the real metals (the room light, a warm key light, the soft contact shadow), all three on the
  // hall's dark ground (#0A0A0B; Wajih: no blueprint blue, no white paper here). Each look is a scene of its own that
  // shares the real lock's geometry: every part's solid, and its hairlines from lock-parts.bin drawn as the site draws them
  // (LineSegments2, as lock3d.js and page 1's X-ray), each frame placed exactly where the real part stands. Only the looks
  // on screen are drawn: one, or two during a wipe, each in its own scissor. Each look takes over with a wipe: a hairline
  // sweeping left to right, the new look revealed behind it.
  // The spots: a dot on its part and a leader to its label at the side, which stops half a cell short of the words
  // (TYPE_RULES). Two calls of mine (STATE.md): (1) the labels stand in columns beside the lock (on portrait screens one
  // column, at the right), so a leader never crosses a word; the lock is fitted into the room the caption and the columns
  // leave (the lab's A views fit the object into the band their text leaves, opt-a.js safeBand), easing there from beat
  // 3's frame over B4.frame on the same A line (lens, yaw and pitch unchanged: a dolly and a sideways slide); on a phone
  // that is about half the width. (2) Each look's labels are set once on the grid at its hold's middle; the leaders follow
  // the parts as the lock turns.
  const b4 = { ready: false, key: '', noCap: false, mirrors: [], scenes: null, looks: {}, lines: [], frame: null };
  const b4v = { cW: V3(), dir: V3(), r: V3(), u: V3(), v: V3(), box: new THREE.Box3(), bb: new THREE.Box3() };
  const b4El = top.querySelector('.dive__b4');
  const lookEls = Object.fromEntries(['x', 'm', 'b'].map((k) => [k, b4El.querySelector(`.dive__look[data-look="${k}"]`)]));
  const spotEls = Object.fromEntries(['x', 'm'].map((k) => [k, [...b4El.querySelectorAll(`.dive__spot[data-look="${k}"]`)]]));
  /** once the lock is in: the three looks' scenes (sharing the real parts' geometry), the contact shadow, the overlay */
  function buildB4() {
    if (!b3.ready) prepB3();
    const sX = new THREE.Scene(), sM = new THREE.Scene(), sB = new THREE.Scene();
    // A1 matte's light (opt-a.js): a white sky over a warm grey ground, a key light from the upper left
    sM.add(new THREE.HemisphereLight(0xffffff, 0xb9b6ae, 2.0)); { const k = new THREE.DirectionalLight(0xffffff, 1.4); k.position.set(-0.6, 1, 1.4); sM.add(k); }
    // A2 the real metals' (opt-a.js): the room light (RoomEnvironment) and a warm key light
    sB.environment = ctx.roomEnv; { const k = new THREE.DirectionalLight(0xfff4e0, 1.2); k.position.set(-1, 1.6, 1.2); sB.add(k); }
    const xMat = new THREE.ShaderMaterial({   // opt-a.js xrayMat, unchanged (one shared by every part)
      uniforms: { glow: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform float glow; varying vec3 vN; varying vec3 vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float a = .05 + pow(f, 2.2) * .55 + glow * .25; gl_FragColor = vec4(vec3(.93,.95,.97) * a, a); }',
    });
    const mMat = new THREE.MeshStandardMaterial({ color: 0xEAE8E3, roughness: 0.95, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });   // opt-a.js matte clay
    const AM = { brass: { color: 0xC59A4E, metalness: 1, roughness: 0.34 }, steel: { color: 0xB8BBBF, metalness: 1, roughness: 0.3 }, dark: { color: 0x4E5256, metalness: 0.9, roughness: 0.42 } };   // opt-a.js MATS
    const bMats = Object.fromEntries(Object.entries(AM).map(([k, v]) => [k, new THREE.MeshStandardMaterial({ ...v, envMapIntensity: 1.0 })]));
    const res = (m) => { m.resolution.set(Math.round(ctx.W * dpr), Math.round(ctx.H * dpr)); return m; };
    // the hairlines (the lab's: white at 0.7 in the X-ray, ink in matte), one device-pixel-true width as every line on the site
    const xLine = res(lmat({ color: 0xECF1F6, opacity: 0.7, depthWrite: false })), mLine = res(lmat({ color: 0x121212, opacity: 1 }));
    let segs = 0, tris = 0;
    ctx.doorLock.solids.forEach((m) => {
      const name = m.userData.part, pe = ctx.lockParts.by[name].edges, eg = segGeo(pe);   // (one hairline geometry, shared by the X-ray and matte)
      segs += pe.length / 6; tris += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3;
      const mk = (sc, mat, lm) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; sc.add(g); const me = new THREE.Mesh(m.geometry, mat); me.renderOrder = 1; g.add(me);
        if (lm) { const l = new LineSegments2(eg, lm); l.renderOrder = 2; g.add(l); } return g; };
      b4.mirrors.push({ m, g: [mk(sX, xMat, xLine), mk(sM, mMat, mLine), mk(sB, bMats[MAT_OF(name)], null)] });
    });
    // A2's soft contact shadow under the lock (opt-a.js; the demo's darker one, on the dark ground)
    { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
      const rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, 'rgba(0,0,0,.5)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
      const shG = new THREE.Group(); shG.matrixAutoUpdate = false; sB.add(shG);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.6 * b1.U, 1.4 * b1.U), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }));
      const lb = b3.lockBox; sh.rotation.x = -Math.PI / 2; sh.position.set((lb.min.x + lb.max.x) / 2, lb.min.y - 0.02 * b1.U, (lb.min.z + lb.max.z) / 2); shG.add(sh);
      b4.shadow = shG; }
    // the overlay, in CSS px (y down): the leaders and their dots, the wipe's hairline
    const ov = new THREE.Scene(), ovCam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10);
    const leadMat = res(lmat({ color: 0xEDEEF0, opacity: 0.85, depthTest: false, depthWrite: false })), wipeMat = res(lmat({ color: 0xEDEEF0, opacity: 1, depthTest: false, depthWrite: false }));
    const lead = new LineSegments2(segGeo(new Array(6 * SPOTS4.length).fill(0)), leadMat); lead.frustumCulled = false; lead.renderOrder = 0; ov.add(lead);
    const wipe = new LineSegments2(segGeo([0, 0, 0, 0, -1, 0]), wipeMat); wipe.frustumCulled = false; wipe.renderOrder = 0; ov.add(wipe);
    const dotG = new THREE.CircleGeometry(1, 24);
    const ringM = new THREE.MeshBasicMaterial({ color: 0x0A0A0B, toneMapped: false, depthTest: false, depthWrite: false }), dotM = new THREE.MeshBasicMaterial({ color: 0xEDEEF0, toneMapped: false, depthTest: false, depthWrite: false });
    const dots = SPOTS4.map(() => { const g = new THREE.Group(), r = new THREE.Mesh(dotG, ringM), d = new THREE.Mesh(dotG, dotM); r.scale.setScalar(3.75); d.scale.setScalar(2.5); r.renderOrder = 1; d.renderOrder = 2; g.add(r, d); g.visible = false; ov.add(g); return g; });
    // the spots on their parts (the demo's places, in the part's own space: lock3d's axes are the lab's)
    b4.spots = SPOTS4.map((s) => {
      const m = ctx.doorLock.solids.find((x) => x.userData.part === s.part); m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, C = bb.getCenter(V3());
      const local = s.part === 'key' ? V3(C.x, C.y, bb.max.z * 0.85 + bb.min.z * 0.15) : s.part === 'housing' ? V3(bb.max.x, C.y - (bb.max.y - bb.min.y) * 0.25, C.z) : C;
      return { ...s, m, local };
    });
    b4.scenes = { x: sX, m: sM, b: sB }; b4.ov = { scene: ov, cam: ovCam, lead, wipe, dots, buf: new Float32Array(6 * SPOTS4.length) };
    b4.cam = new THREE.PerspectiveCamera(A_FRAME.fov, 1, 1, 1e6);
    b4.segs = segs; b4.tris = tris; b4.ready = true;
  }
  /** a camera on the A line at this yaw, d world units from the lock's middle, slid sideways (ox, oy px on the screen) */
  function aim4(cam, yaw, d, ox = 0, oy = 0) {
    const cp = Math.cos(A_FRAME.pitch); b4v.dir.set(Math.sin(yaw) * cp, Math.sin(A_FRAME.pitch), Math.cos(yaw) * cp);
    cam.position.copy(b4v.cW).addScaledVector(b4v.dir, d); cam.up.set(0, 1, 0); cam.lookAt(b4v.cW); cam.updateMatrixWorld();
    if (ox || oy) {
      const k = 2 * d * Math.tan(cam.fov * Math.PI / 360) / ctx.H;   // world units per px at the lock's middle
      b4v.r.setFromMatrixColumn(cam.matrixWorld, 0); b4v.u.setFromMatrixColumn(cam.matrixWorld, 1);
      cam.position.addScaledVector(b4v.r, -ox * k).addScaledVector(b4v.u, oy * k); cam.updateMatrixWorld();
    }
  }
  /** the lock's box (world, its 15 parts as oneBox() sees them) on the screen through cam: { l, r, t, b } px */
  function box4(cam) {
    const bx = b4v.box, xs = [], ys = [];
    for (let i = 0; i < 8; i++) { b4v.v.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).project(cam); xs.push((b4v.v.x + 1) / 2 * ctx.W); ys.push((1 - b4v.v.y) / 2 * ctx.H); }
    return { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
  }
  /** the camera at this yaw and distance, slid by k of the way to centre the lock's box in beat 4's room for it */
  function frame4(cam, yaw, d, k = 1) {
    aim4(cam, yaw, d);
    if (k <= 0) return;
    const bx = box4(cam), R = b4.frame.rect;
    aim4(cam, yaw, d, k * ((R.l + R.r) / 2 - (bx.l + bx.r) / 2), k * ((R.t + R.b) / 2 - (bx.t + bx.b) / 2));
  }
  const yaw4 = (p) => lerp(B4.yaw[0], B4.yaw[1], ease(p));
  /** beat 4's layout, per screen: the captions (placed as the room's headline), the room left for the lock and its
   *  distance, and each look's labels on the grid (in their column, by their parts' heights) with their leaders' ends */
  function layout4() {
    const key = `${ctx.W}x${ctx.H}:${ctx.lastStrip}:${ctx.lastTb}:${ctx.gu}:${b4.noCap ? 1 : 0}`;
    if (b4.key === key) return; b4.key = key;
    const u = ctx.gu, desktop = ctx.W >= 1024, N = Math.round(ctx.W / u), side = desktop ? 5 : 1, rT = Math.ceil((ctx.lastStrip + u) / u - 1e-6);
    // the captions: as the room's headline (the same column and row under the strip), as wide as their words need
    // (capD: the lowest the captions' descenders reach: their boxes stop at the baseline, the "j" of "just" hangs under)
    let capB = 0, capD = 0; const capBs = {}, capDs = {};
    if (!b4.noCap) ['x', 'm', 'b'].forEach((k) => {
      const el = lookEls[k], line = el.querySelector('.dive__look-l'), maxC = desktop ? N - 10 : N - 2, t0 = (rT + (desktop ? 3 : 1)) * u;
      el.style.left = `${side * u}px`; el.style.top = `${t0}px`;
      el.classList.remove('is-wrap'); el.style.width = 'max-content';
      const need = Math.ceil((line.getBoundingClientRect().width + 1) / u), wrap = need > maxC;
      el.classList.toggle('is-wrap', wrap); el.style.width = `${Math.min(maxC, wrap ? maxC : need) * u}px`;
      capBs[k] = t0 + el.offsetHeight; capB = Math.max(capB, capBs[k]);
      { const rg = document.createRange(); rg.selectNodeContents(line); const rs = [...rg.getClientRects()], er = el.getBoundingClientRect();
        capDs[k] = rs.length ? t0 + Math.max(...rs.map((r) => r.bottom)) - er.top : capBs[k]; capD = Math.max(capD, capDs[k]); }
    });
    // the room for the lock and its labels: a cell under the captions (their descenders hang under the box) to a cell
    // over the title block
    // 28 Nov: and at least half a cell under their descenders (TYPE_RULES' clearance), still on a whole line: at 1280 x 720
    // a baseline on a grid line left the "j" 10.3 px from the lock, where 10.75 is needed
    const aT = Math.max(Math.ceil(capB / u - 1e-6) + 1, Math.ceil((capD + u / 2) / u - 1e-6)) * u, aB = Math.floor((ctx.lastTb - u) / u + 1e-6) * u, aL = side * u, aR = Math.floor((ctx.W - side * u) / u + 1e-6) * u;
    const two = ctx.W >= ctx.H, all = [...spotEls.x, ...spotEls.m];
    all.forEach((el) => { el.classList.toggle('is-one', two); el.classList.remove('is-l'); el.style.width = 'max-content'; el.style.left = '0px'; el.style.top = '0px'; });
    // the columns' width (whole cells): on wide screens each label on one line; on portrait screens the narrowest width
    // at which no label leaves a word alone on a line (TYPE_RULES rule 5)
    const lone = (p) => { const t = p.firstChild; if (!t) return false; const s = t.textContent, rg = document.createRange(), tops = new Map(); let i = 0;
      for (const w of s.split(' ')) { rg.setStart(t, i); rg.setEnd(t, i + w.length); const r = rg.getClientRects()[0]; if (r) { const y = Math.round(r.top); tops.set(y, (tops.get(y) || 0) + 1); } i += w.length + 1; }
      return tops.size > 1 && [...tops.values()].some((c) => c === 1); };
    let colW;
    if (two) colW = Math.ceil((Math.max(...all.map((el) => el.getBoundingClientRect().width)) + 1) / u);
    else {
      const tw = (p) => { const rg = document.createRange(); rg.selectNodeContents(p); return rg.getBoundingClientRect().width; };   // (the words' width, not the block's)
      const nameW = Math.ceil((Math.max(...all.map((el) => tw(el.querySelector('.dive__spot-n')))) + 1) / u);
      for (colW = Math.max(6, nameW); colW < N - 6; colW++) { all.forEach((el) => { el.style.width = `${colW * u}px`; }); if (!all.some((el) => lone(el.querySelector('.dive__spot-t')))) break; }
    }
    all.forEach((el) => { el.style.width = `${colW * u}px`; });
    const colX = Math.floor((aR - colW * u) / u + 1e-6) * u;
    const rect = two ? { l: aL + (colW + 2) * u, r: aR - (colW + 2) * u, t: aT, b: aB } : { l: aL, r: colX - u, t: aT, b: aB };
    // the lock's box (world) as it stands, every part home, the key in and turned
    b4v.box.makeEmpty(); ctx.doorLock.solids.forEach((m) => { if (m.parent) b4v.box.union(b4v.bb.setFromObject(m)); });
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, d0 = aFrame().dA * mmW, cam = b4.cam;
    cam.fov = A_FRAME.fov; cam.aspect = ctx.W / ctx.H; cam.near = 0.01 * d0; cam.far = 1e3 * d0; cam.updateProjectionMatrix();
    // the distance at which the lock's box fits that room at every yaw of the beat (it turns), never nearer than beat 3's
    const fits = (yaw, d) => { aim4(cam, yaw, d); const b = box4(cam); return b.r - b.l <= rect.r - rect.l && b.b - b.t <= rect.b - rect.t; };
    let d4 = d0;
    for (let j = 0; j <= 4; j++) {
      const yaw = lerp(B4.yaw[0], B4.yaw[1], j / 4); if (fits(yaw, d4)) continue;
      let lo = d4, hi = d4; while (!fits(yaw, hi) && hi < d0 * 50) hi *= 1.25;
      for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (fits(yaw, m)) hi = m; else lo = m; }
      d4 = hi;
    }
    // brass has no labels: the frame it eases back to is beat 3's (the whole lock centred on the screen's middle, a cell
    // clear of the strip and the title block), at the brass's own yaw, if its caption stays a cell clear of it
    let dEnd = null;
    { const vy = Math.min(ctx.H / 2 - ctx.lastStrip - u, ctx.lastTb - u - ctx.H / 2), vx = ctx.W / 2 - u;
      const fitsC = (yaw, d) => { aim4(cam, yaw, d); const b = box4(cam); return b.l >= ctx.W / 2 - vx && b.r <= ctx.W / 2 + vx && b.t >= ctx.H / 2 - vy && b.b <= ctx.H / 2 + vy; };
      let de = d0;
      for (const yaw of [yaw4(B4.back[0]), yaw4(B4.back[1]), B4.yaw[1]]) { if (fitsC(yaw, de)) continue; let lo = de, hi = de; while (!fitsC(yaw, hi) && hi < d0 * 50) hi *= 1.25; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (fitsC(yaw, m)) hi = m; else lo = m; } de = hi; }
      aim4(cam, B4.yaw[1], de); const b = box4(cam);
      if (b4.noCap || (b.t >= (capBs.b || 0) + u - 0.5 && b.t >= (capDs.b || 0) + u / 2)) dEnd = de; }
    b4.frame = { rect, d0, d4, dEnd, colW, colX, two, area: { t: aT, b: aB, l: aL, r: aR } };
    // each look's labels, set once at its hold's middle: in the column on their parts' side, in their parts' order
    // down the screen, each at its part's height where it can be (its top on a half line), a cell apart
    const h2 = (y) => Math.round(y / (u / 2)) * (u / 2);
    for (const lk of ['x', 'm']) {
      const hold = lk === 'x' ? [B4.wipes[0][1], B4.wipes[1][0]] : [B4.wipes[1][1], B4.wipes[2][0]];
      const bx = { l: Infinity, r: -Infinity }; let anchors = null;
      [hold[0], (hold[0] + hold[1]) / 2, hold[1]].forEach((p, j) => {
        frame4(cam, yaw4(p), d4, 1); const b = box4(cam); bx.l = Math.min(bx.l, b.l); bx.r = Math.max(bx.r, b.r);
        if (j === 1) anchors = b4.spots.map((s) => { b4v.v.copy(s.local).applyMatrix4(s.m.matrixWorld).project(cam); return [(b4v.v.x + 1) / 2 * ctx.W, (1 - b4v.v.y) / 2 * ctx.H]; });
      });
      const cx = (bx.l + bx.r) / 2, xL = Math.ceil((bx.r + 1.5 * u) / u - 1e-6) * u, xR = Math.floor((bx.l - 1.5 * u) / u + 1e-6) * u;
      const items = spotEls[lk].map((el, i) => {
        const right = !two || anchors[i][0] >= cx;
        el.classList.toggle('is-l', !right);
        const x = right ? (two ? xL : colX) : xR - colW * u;
        el.style.left = `${x}px`;
        const r0 = el.getBoundingClientRect(), rn = el.querySelector('.dive__spot-n').getBoundingClientRect();
        return { i, el, right, x, w: colW * u, h: r0.height, mid: (rn.top + rn.bottom) / 2 - r0.top, ay: anchors[i][1], top: 0 };
      });
      [true, false].forEach((sd) => {
        const col = items.filter((it) => it.right === sd).sort((a, b) => a.ay - b.ay); if (!col.length) return;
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
  /** beat 4 at p (0..1): the one lock (every part home, the key in and turned), the camera (beat 3's frame easing to beat
   *  4's, the lock turning), the looks and the wipe, the captions, the spots and their leaders. cap false: the look's
   *  caption is left to beat 5 (which shows its last frame and fades the brass caption itself) */
  function beat4(p, cap = true) {
    if (!b4.ready) buildB4();
    b4.on = true;
    const W1 = B4.wipes[0][1];
    // the first wipe uncovers the X-ray over beat 3's last frame: its look (light, fog, materials) exactly as it ended
    if (p < W1) beat3(1);
    else { restoreParts(); if (b1.keyH && !b1.keyH.parent) ctx.doorLock.body.add(b1.keyH); if (b1.keyH) b1.keyH.visible = true; setLock(0, 1); if (room.O) room.O.visible = false; }
    lock.updateMatrixWorld(true);
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, U = b1.U * mmW;
    b4v.cW.copy(room.c).applyMatrix4(ctx.doorLock.body.matrixWorld);
    layout4();
    const F = b4.frame, yaw = yaw4(p), kIn = ease(span(p, ...B4.frame)), kOut = F.dEnd ? ease(span(p, ...B4.back)) : 0, k = kIn * (1 - kOut);
    const d = F.d0 * Math.pow(F.d4 / F.d0, kIn) * (kOut ? Math.pow(F.dEnd / (F.d0 * Math.pow(F.d4 / F.d0, kIn)), kOut) : 1);   // (each move on a log scale)
    camera.fov = A_FRAME.fov; camera.near = 0.03 * d; camera.far = 2 * d + 4 * b3.lockR * mmW; camera.updateProjectionMatrix();
    frame4(camera, yaw, d, k);
    if (p < W1) { const dC = camera.position.distanceTo(b4v.cW) + b3.lockR * mmW; lockScene.fog.near = dC; lockScene.fog.far = dC + 6 * U; }   // (beat 3's fog round the lock, from where the camera now is)
    mirror4();
    // the wipes: [from, to, share swept]
    const seq = [['dark', 'x'], ['x', 'm'], ['m', 'b']];
    let from = 'x', to = null, w = 0;
    for (let i = 0; i < 3; i++) { const [s0, s1] = B4.wipes[i]; if (p < s0) { from = seq[i][0]; break; } if (p < s1) { [from, to] = seq[i]; w = ease(span(p, s0, s1)); break; } from = seq[i][1]; }
    const settled = to ? null : from;
    if (cap) ['x', 'm', 'b'].forEach((lk) => lookEls[lk].classList.toggle('on', settled === lk));
    // the spots: one by one while their look holds; the leaders and dots follow the parts as the lock turns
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
      const tb = ctx.lastTbR, foot = tb && wx >= tb.l - 1 && wx <= tb.r + 1 ? tb.t : ctx.H;   // (it stops at the title block: none of it shows under its foot)
      const ib = ov.wipe.geometry.attributes.instanceStart.data; ib.array.set([wx, -ctx.lastStrip, 0, wx, -foot, 0]); ib.needsUpdate = true;
      lines.push({ x1: wx, y1: ctx.lastStrip, x2: wx, y2: foot, tag: 'b4:wipe' });
    }
    b4.lines = lines;
    const step = to ? `${from}>${to}` : settled === 'x' ? 'xray' : settled === 'm' ? 'matte' : 'brass';
    return { beat: 4, p: +p.toFixed(4), step, from, to, w: +w.toFixed(3), wx, settled, labels: n, hall: false, head: false, yaw: +yaw.toFixed(4), frameK: +k.toFixed(3),
      d: +(d / F.d0).toFixed(3), d4: +(F.d4 / F.d0).toFixed(3), dEnd: F.dEnd ? +(F.dEnd / F.d0).toFixed(3) : null, cols: F.two ? 2 : 1, colW: F.colW, segs: b4.segs, tris: b4.tris };
  }
  /** the three looks' copies of the real lock follow its parts (the plug's turn, the key, the pins), and hide what it
   *  hides (beat 5's key once it is out of the frame); the brass look's contact shadow follows its body */
  function mirror4() {
    b4.mirrors.forEach(({ m, g }) => { const vis = m.parent ? m.parent.visible !== false : false; for (const gg of g) { gg.matrix.copy(m.matrixWorld); gg.matrixWorldNeedsUpdate = true; gg.visible = vis; } });
    b4.shadow.matrix.copy(ctx.doorLock.body.matrixWorld); b4.shadow.matrixWorldNeedsUpdate = true;
  }
  /** beat 4's picture: the look the wipe leaves, then the one it uncovers to the left of the hairline, each in its own
   *  scissor on the dark ground (only the looks on screen are drawn), then the leaders, the dots and the hairline */
  function render4(bt) {
    const pass = (key, x0, x1) => {
      renderer.setScissor(x0, 0, Math.max(0, x1 - x0), ctx.H);
      renderer.setClearColor(0x0A0A0B, 1);
      renderer.toneMapping = key === 'x' || key === 'm' ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = key === 'b' ? 1.05 : key === 'dark' ? LOOK.exposure : 1;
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
  /** out of beat 4 (scrolling back into beat 3, or before): its words off */
  function leave4() {
    if (!b4.on) return; b4.on = false;
    Object.values(lookEls).forEach((el) => el.classList.remove('on')); [...spotEls.x, ...spotEls.m].forEach((el) => el.classList.remove('on'));
  }

  // ---------- the security page, beat 5 (28 Nov): "Locked." ----------
  // Straight on from beat 4's last frame (the brass look, the key in, the plug turned, the camera on the A line at beat 4's
  // end frame), no cut, drawn by render4 as the brass look alone: the brass caption goes; the key turns back (the plug, the
  // key and the key pins from 90 degrees to 0, as setLock turns them); the key comes out the way it went in, along the
  // keyway, the real key's profile under the pins, so each pin rides down its cut and drops to its rest (PIN_REST, beat 1's)
  // as the key's tip passes; the key goes on until its whole box is off the screen and only then is it hidden (no pop);
  // then "Locked." (the site's serif, centred, a flagged draft). The lock turns on a little (the A frame's yaw -0.42 ->
  // -0.3, the demo's). Then the join (JOIN.move): the camera eases from the A frame onto page 4's exact first frame (the
  // lock face on, centred, page 4's lens and distance: lock3d.js page4Distance), and render() dissolves the picture into
  // page 4's X-ray on the blue ground (JOIN.fade). The reference: tools/reference/security-demo-27nov.html place5().
  const lockedEl = b4El.querySelector('.dive__locked');
  const b5 = { key: '', d0: 1, d5: 1, k: 0, offOut: 170, small: false, hidKey: false };
  const b5v = { tA: V3(), tB: V3(), dA: V3(), dB: V3(), uB: V3(), t: V3(), dir: V3(), q: new THREE.Quaternion(), q0: new THREE.Quaternion(), box: new THREE.Box3() };
  const yaw5 = (p) => lerp(B5.yaw[0], B5.yaw[1], ease(p));
  /** the camera's distance at p: beat 4's end distance, eased back (log scale) to d5 by the time "Locked." comes in, if
   *  the word needs the room (else d5 = d0 and nothing moves but the turn) */
  const dist5 = (p) => b5.d0 * Math.pow(b5.d5 / b5.d0, ease(span(p, 0, B5.locked)));
  /** beat 5's layout, per screen (after beat 4's): where "Locked." stands and its size, the camera's distance, how far
   *  the key must come out to be clear of the screen */
  function layout5() {
    const key = `${b4.key}`; if (b5.key === key) return; b5.key = key;
    const F = b4.frame, u = ctx.gu, desktop = ctx.W >= 1024, N = Math.round(ctx.W / u), rT = Math.ceil((ctx.lastStrip + u) / u - 1e-6), cam = b4.cam;
    b5.d0 = F.dEnd || F.d4; b5.k = F.dEnd ? 0 : 1;   // where beat 4 ended: the centred frame, or (if its caption wouldn't clear it) the labelled one
    // "Locked.": on the captions' row, centred across the whole width (its box N cells wide from the screen's left edge,
    // so its middle is on a half line); the headline's size where the lock stays a cell under it, else the captions'
    const t0 = (rT + (desktop ? 3 : 1)) * u;
    const vy = Math.min(ctx.H / 2 - ctx.lastStrip - u, ctx.lastTb - u - ctx.H / 2), vx = ctx.W / 2 - u;
    const fits = (d, wordB) => [0, 0.25, 0.5, 0.75, 1].every((t) => {
      frame4(cam, yaw5(t), d, b5.k); const b = box4(cam);
      const inRoom = b5.k ? b.l >= F.rect.l && b.r <= F.rect.r && b.t >= F.rect.t && b.b <= F.rect.b : b.l >= ctx.W / 2 - vx && b.r <= ctx.W / 2 + vx && b.t >= ctx.H / 2 - vy && b.b <= ctx.H / 2 + vy;
      return inRoom && b.t >= wordB + u - 0.5;
    });
    let wordB = 0; b5.small = false; b5.d5 = b5.d0;
    if (!b4.noCap) {
      lockedEl.style.left = '0px'; lockedEl.style.top = `${t0}px`; lockedEl.style.width = `${N * u}px`;
      lockedEl.classList.remove('is-small'); wordB = t0 + lockedEl.offsetHeight;
      if (!fits(b5.d0, wordB)) {
        b5.small = true; lockedEl.classList.add('is-small'); wordB = t0 + lockedEl.offsetHeight;
        if (!fits(b5.d0, wordB)) { let lo = b5.d0, hi = b5.d0; while (!fits(hi, wordB) && hi < b5.d0 * 50) hi *= 1.25; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (fits(m, wordB)) hi = m; else lo = m; } b5.d5 = hi; }
      }
    } else if (!fits(b5.d0, 0)) { let lo = b5.d0, hi = b5.d0; while (!fits(hi, 0) && hi < b5.d0 * 50) hi *= 1.25; for (let i = 0; i < 32; i++) { const m = (lo + hi) / 2; if (fits(m, 0)) hi = m; else lo = m; } b5.d5 = hi; }
    // the key's way out: as far along the keyway as puts its whole box off the screen at the moment it stops (the end of
    // B5.out), and never nearer the camera than its near plane allows
    { const pe = B5.out[1]; frame4(cam, yaw5(pe), dist5(pe), b5.k); cam.near = 0.03 * dist5(pe); cam.updateProjectionMatrix();
      const kh = b1.keyH, z0 = kh.position.z, r0 = kh.rotation.z, bx = b5v.box, v = b4v.v; let off = 40; kh.rotation.z = 0;   // (the plug turned back: the key square)
      const clear = () => { kh.position.z = off; kh.updateMatrixWorld(true); bx.setFromObject(kh); const xs = [], ys = [];
        for (let i = 0; i < 8; i++) { v.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).applyMatrix4(cam.matrixWorldInverse);
          if (-v.z < 2 * cam.near) return 'near'; v.applyMatrix4(cam.projectionMatrix); xs.push((v.x + 1) / 2 * ctx.W); ys.push((1 - v.y) / 2 * ctx.H); }
        return Math.max(...xs) < -2 || Math.min(...xs) > ctx.W + 2 || Math.max(...ys) < -2 || Math.min(...ys) > ctx.H + 2 ? 'out' : 'in'; };
      let r = clear(); while (r === 'in' && off < 3000) { off += 2; r = clear(); }
      b5.offOut = off; b5.exit = r; kh.position.z = z0; kh.rotation.z = r0; kh.updateMatrixWorld(true); }
    cam.near = 0.01 * F.d0; cam.updateProjectionMatrix();
    b5.onLayout?.();
  }
  /** the share of B5.out at which the key's tip is off mm out (for the tests' stops); null before beat 5 is laid out */
  function b5Share(off) {
    if (!b5.key) return null;
    const k = clamp(off / b5.offOut); let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ease(m) < k) lo = m; else hi = m; }
    return hi;
  }
  /** the join's camera at j (0..1): from where beat 5 left it (the A frame) onto page 4's first frame: the line of sight
   *  swings round (a slerp) from the A line onto the face's axis, the point looked at moves from the lock's middle to the
   *  face's middle, the lens eases from 28 degrees to page 4's, and the lock's size on screen eases evenly (log scale) */
  function join5(j, dA) {
    const e = ease(j), v = b5v;
    camera.getWorldDirection(v.dA); v.tA.copy(camera.position).addScaledVector(v.dA, dA); v.dA.negate();   // (the A frame: towards the camera)
    const R = ctx.doorLock.root; R.updateMatrixWorld(true);
    v.tB.set(0, 0, 0).applyMatrix4(R.matrixWorld); v.dB.set(0, 0, ctx.D4).applyMatrix4(R.matrixWorld).sub(v.tB);
    const dB = v.dB.length(); v.dB.divideScalar(dB); v.uB.setFromMatrixColumn(R.matrixWorld, 1).normalize();
    const tanA = Math.tan(A_FRAME.fov * Math.PI / 360), tanB = Math.tan(xCam.fov * Math.PI / 360);
    const tan = tanA * Math.pow(tanB / tanA, e), s = (1 / (dA * tanA)) * Math.pow((dA * tanA) / (dB * tanB), e), d = 1 / (s * tan);
    v.q.setFromUnitVectors(v.dA, v.dB); v.q0.identity().slerp(v.q, e); v.dir.copy(v.dA).applyQuaternion(v.q0);
    v.t.lerpVectors(v.tA, v.tB, e);
    camera.fov = 2 * Math.atan(tan) * 180 / Math.PI; camera.near = 0.03 * d; camera.far = 2 * d + 4 * b3.lockR * (HALL.door.lock.face * ctx.K / FACE.h); camera.updateProjectionMatrix();
    camera.position.copy(v.t).addScaledVector(v.dir, d); camera.up.set(0, 1, 0).lerp(v.uB, e).normalize(); camera.lookAt(v.t); camera.updateMatrixWorld();
    return d;
  }
  /** beat 5 at p (0..1), then the join's move at j (0..1) */
  function beat5(p, j = 0) {
    beat4(1, false);   // beat 4's last frame: the brass look, every part home, the key in and turned; its caption is beat 5's
    layout5();
    const turn = 1 - ease(span(p, ...B5.turn)), kOut = ease(span(p, ...B5.out)), off = b5.offOut * kOut;
    setLock(off, turn);
    const gone = p >= B5.out[1];   // the key is clear of the screen: only now is it hidden
    b1.keyH.visible = !gone; b5.hidKey = gone;
    lock.updateMatrixWorld(true);
    const yaw = yaw5(p), d = dist5(p), mmW = HALL.door.lock.face * ctx.K / FACE.h;
    camera.fov = A_FRAME.fov; camera.near = 0.03 * d; camera.far = 2 * d + 4 * b3.lockR * mmW; camera.updateProjectionMatrix();
    frame4(camera, yaw, d, b5.k);
    if (j > 0) join5(j, d);
    mirror4();
    // the words: the brass caption goes (the site's timed fade), "Locked." comes once the key is out and stays until the
    // camera starts to move into page 4
    lookEls.b.classList.toggle('on', p < B5.cap && j <= 0);
    lockedEl.classList.toggle('on', p >= B5.locked && j <= 0);
    const step = j > 0 ? 'join' : p < B5.cap ? 'brass' : p < B5.turn[1] ? 'turning back' : p < B5.out[0] ? 'shut' : !gone ? 'coming out' : p < B5.locked ? 'out' : 'locked';
    return { beat: 5, p: +p.toFixed(4), step, from: 'b', to: null, w: 0, wx: 0, settled: 'b', hall: false, head: false, turn: +turn.toFixed(4), off: +off.toFixed(2), offOut: b5.offOut, exit: b5.exit,
      key: !gone, keyOut: +kOut.toFixed(3), locked: p >= B5.locked && j <= 0, small: b5.small, yaw: +yaw.toFixed(4), d: +(d / b4.frame.d0).toFixed(3), d5: +(b5.d5 / b4.frame.d0).toFixed(3), k: b5.k, join: +j.toFixed(4),
      lifts: b1.pins.map((h) => +h.position.length().toFixed(2)) };
  }
  /** out of beat 5 (scrolling back into beat 4, or before): its word off, the key shown again */
  function leave5() {
    lockedEl.classList.remove('on');
    if (b5.hidKey) { b5.hidKey = false; if (b1.keyH) b1.keyH.visible = true; }
  }
  return { b4, buildB4, beat4, render4, leave4, b5, b5Share, beat5, leave5 };
}
