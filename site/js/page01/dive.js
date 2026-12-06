// Page 2's dive: the hallway (hall.js) and, straight on from it, the security page's beats (this file). 6 Dec, technical
// run piece 2 (dive.js split): the hallway's own parts moved to hall.js, the pieces both use to dive-shared.js, the
// shared mutable state to dive-state.js (one object, ctx); this file stays the public face (it re-exports every name
// it exported before) and holds the beats, the door's lock, the join, layout and the conductor (render).
// - The security page's beat 1 (27 Nov, Part 5 "The security page, as demoed"; BEAT1): the walk carries on straight into
//   the lock and down its keyway past the pins, out the back of the plug into the dark (see beat1() below). It replaces
//   the blue-screen X-ray hand-over.
// - Beat 2, the room of locks (28 Nov; BEAT2, see beat2() below): from beat 1's dark end the camera backs up the keyway
//   (the key fully in now) and out through the keyhole, facing the lock the whole time, and pulls back; from there it
//   is the style lab's B3 exactly (opt-b.js "tesseract", its p 0.30 to 0.84): 74 instanced copies appear nearest first,
//   the room turns on two axes, the camera circles, the centre key turns and the unlock wave runs out from the centre.
// - Beat 3, fly home, chaos, one lock (28 Nov; BEAT3, see beat3() below): straight on from beat 2's end, the room turns
//   back square while the camera pulls back along the lab's A frame's line to see all of it; every copy flies home on an
//   arc, nearest first, full size, one full turn, and lands square on the real lock; the real lock bursts into its 15
//   parts as the first copies land, each copy into its big parts as it lands, the pieces drift off into the dark (the
//   fog takes them); the real lock's parts come home one by one in the manifest's order while the camera pushes in to
//   the A frame: one lock, centred, the key in it.
// - Beat 4, three ways to see one lock (28 Nov; BEAT4, see beat4() below): straight on from beat 3's last frame, the lab's
//   A3 X-ray (the thief's view), A1 matte (ours) and A2 real metals (yours), all on the hall's dark ground, each taking
//   over with a hairline wipe; five numbered spots with leaders to their labels while the X-ray and matte hold.
// - Beat 5, "Locked." (28 Nov; BEAT5, see beat5() below): straight on from beat 4's end, in brass: the caption goes, the
//   key turns back (the plug 90 -> 0 degrees) and comes out the way it went in, each pin riding down its cut to its rest;
//   the key leaves the frame, then "Locked."; the lock turns a little more on the A frame. Then the join into page 4
//   (JOIN): the camera eases onto page 4's exact first frame (the lock face on, page 4's lens) and the picture dissolves
//   into page 4's X-ray on the blue ground; page 4 (site/js/page04/) takes over on that very frame.
// Every word on the security page comes from security-words.js (all placeholders, one list).
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FRAMES, PHONE_PAIR } from './corridor-drawings.js';
import { LOOKS, HALL as LOOK_ID } from './hall-looks.js';
import { grid } from '../engine/grid.js';
import { studio } from '../phones/studio.js';
import { loadLockParts, endFaceHeight, FACE, page4Distance } from '../page03/lock3d.js';
import { SECURITY_WORDS } from './security-words.js';
import { clamp, span, ease, ease2, easeSine, lerp, lensP, hallP, HALL, DIVE, WAY_IN, OPEN_AT, DRESS, LIGHTS, FRAMES_IN, WALK, BEAT1, B1, BEAT2, B2, BEAT3, B3, BEAT4, B4, BEAT5, B5, JOIN, SHOW, STOPS } from './dive-shared.js';
import { createState } from './dive-state.js';
import { DIMS, OPEN_LEN, HOLD_LEN, FOLD_LEN, inkBox, quadMatrix, labelHTML, bandHTML, openingHTML, hallSurfaces, hallEdges, hallFrames } from './hall.js';
export { LENS, lensP, HALL_LENS, hallP, HALL, DIVE, WAY_IN, OPEN_AT, DRESS, LIGHTS, FRAMES_IN, WALK, DOOR, BEAT1, B1, BEAT2, B2, BEAT3, B3, BEAT4, B4, BEAT5, B5, JOIN, SHOW, STOPS } from './dive-shared.js';
export { labelHTML, bandHTML, captionHTML, openingHTML } from './hall.js';

// ---------- the security page's beat 1 (27 Nov): the lab's own pieces ----------
// lock3d's lock space -> the lock's model millimetres (the STL files, the lab and the reference demo: x across, y out of
// the face, z up; lock3d's lock space is (-x, z, y) of them)
const LOCK_TO_MODEL = new THREE.Matrix4().set(-1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1);
/** the key's top edge along its length (model mm), sampled from the real key mesh (site/dev/lab/opt-b.js keyProfile, unchanged) */
function keyProfile(geo, inv) {
  const pos = geo.attributes.position, idx = geo.index, bins = new Map(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const put = (p) => { if (Math.abs(p.x + 1) > 3.2) return; const b = Math.round(p.y * 4); bins.set(b, Math.max(bins.get(b) ?? -1e9, p.z)); };
  const n = idx ? idx.count : pos.count, q = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    for (let j = 0; j < 3; j++) v[j].fromBufferAttribute(pos, idx ? idx.getX(i + j) : i + j).applyMatrix4(inv);
    for (let j = 0; j < 3; j++) for (let t = 0; t <= 8; t++) put(q.lerpVectors(v[j], v[(j + 1) % 3], t / 8));
  }
  return (y) => { const b = Math.round(y * 4); let z = -1e9; for (let d = -1; d <= 1; d++) z = Math.max(z, bins.get(b + d) ?? -1e9); return z; };
}
const PIN_Y = [-9.7, -22.7, -35.7, -48.7, -61.7];       // the five pin stacks along the key (model y: manifest.json pins.y)
const PIN_BOTTOM = [1.8, 0.4, -1.0, -2.4, -3.8];        // each key pin's foot as modelled (model z: opt-b.js)
// 27 Nov (Wajih: the pins ride the key). Measured on the model: every key pin's top is at 13.8 mm, the shear line at 16
// (manifest pins.shear), so the right key lifts each stack PIN_LIFT = 2.2 mm (manifest pins.lift) from its modelled
// place; the model's key sits that much under the pins' feet (its profile at each pin = PIN_BOTTOM). So a pin's foot on
// the key is at the key's profile + PIN_LIFT, and fully in, every pin lands on the shear line. With no key under it, its
// spring pushes it down into the keyway until its foot is at PIN_REST (model z, the same for all five: the key pins'
// lengths differ, their tips rest level; above the key's tip, -5.8 with the lift, so the tip's ramp picks them up, and
// 5 mm over the camera's path at -9); each driver rides on its pin.
const PIN_LIFT = 2.2, PIN_REST = -4.0, PIN_TOP = 8.0;

// the security page's words (28 Nov): every one is a placeholder (flagged Draft), all in one list (security-words.js)
const SW = SECURITY_WORDS;
/** beat 2's headline (28 Nov): the style lab's B3 placeholder, flagged Draft, on a dark frosted backing over the room */
export const roomHeadHTML = () => `<div class="dive__head"><p class="dive__head-f ph mono gt gt-h">Draft</p><p class="dive__head-e mono gt gt-h" data-draft>${SW.room.eyebrow}</p><p class="dive__head-l display gt" data-draft>${SW.room.line}</p></div>`;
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

/** root: the paper behind the hallway; top: the hallway in WebGL, the opening line, the plaques' words, the caption band. */
export function createDive(root, top, { base = '' } = {}) {
  const LOOK = LOOKS[LOOK_ID];
  root.innerHTML = `<div class="dive__win"></div>`;
  top.innerHTML = `<canvas class="dive__gl"></canvas>${openingHTML()}${roomHeadHTML()}${b4HTML()}<div class="dive__labs">${FRAMES.map(labelHTML).join('')}</div>` +
    `<div class="dive__bands">${FRAMES.map(bandHTML).join('')}</div>`;
  root.dataset.look = top.dataset.look = LOOK.id;
  const canvas = top.querySelector('.dive__gl');
  const headEl = top.querySelector('.dive__head');
  const openEl = top.querySelector('.dive__open'), labEls = [...top.querySelectorAll('.dive__lab')], bandsEl = top.querySelector('.dive__bands'), bandEls = [...top.querySelectorAll('.dive__band')];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(devicePixelRatio || 1, 2);
  const ANISO = renderer.capabilities.getMaxAnisotropy();
  renderer.setPixelRatio(dpr);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = LOOK.exposure;   // only the brass lock is tone mapped
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 1, 1e5);
  camera.rotation.order = 'YXZ';
  const xCam = new THREE.PerspectiveCamera(50, 1, 0.3, 1e4);   // the join's camera: page 4's lens and first frame (page04/turn.js), in lock mm
  const phoneScene = new THREE.Scene();   // frame 5's real phones (their own pass: physical materials, the studio light)
  // lit by the frame's own spotlight, from above and a little in front: a bright top edge, darker towards the foot; the
  // studio's soft boxes only as a fill (pass 3)
  { const key = new THREE.DirectionalLight(0xffffff, 3.2); key.position.set(0, 1, 0.28); phoneScene.add(key); phoneScene.add(key.target);
    phoneScene.environmentIntensity = 0.38; }
  const lineMats = [];
  const lmat = (o) => { const m = new LineMaterial({ linewidth: Math.max(1, Math.round(dpr)), worldUnits: false, transparent: true, toneMapped: false, ...o }); lineMats.push(m); return m; };
  const segGeo = (arr) => { const g = new LineSegmentsGeometry(); g.setPositions(arr.length ? arr : [0, 0, 0, 0, 0, 0]); return g; };
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

  // the dive's shared state (dive-state.js), one object read and written as ctx.NAME here and in hall.js; with it the
  // stage's fixed pieces hall.js's builders take, and the functions they call back at call time (load: after it)
  const ctx = createState();
  Object.assign(ctx, { base, LOOK, canvas, renderer, dpr, ANISO, scene, camera, phoneScene, lmat, segGeo, V3, layout, render });

  const { PT, shared, S, leaf, makeGrid, placeSurfaces, stripMat, stripCol, cutStrip, cut2D, strip, fixtures } = Object.assign(ctx, hallSurfaces(ctx));   // the hallway's surfaces, strip and fixtures (hall.js)

  // ---------- the door's lock (pass 2): the real Cutaway Lock in polished brass, on the leaf's right edge strip at
  // handle height, its face to you (lock3d.js; hall units, the holder scaled by K). The studio light is its only light ----------
  // 27 Nov (beat 1): the lock lives in its own scene (lockScene), drawn right after the hall with the hall's depth kept, so
  // beat 1's fog and lights touch only the lock (the hall's materials never compile for them)
  const lockScene = new THREE.Scene();
  const lock = new THREE.Group(); lockScene.add(lock);
  lock.renderOrder = 1;
  const brass = new THREE.MeshStandardMaterial({ color: new THREE.Color('#D8B26A'), metalness: 1, roughness: 0.26, envMapIntensity: 0.75, transparent: true, opacity: 0 });
  brass.envMapRotation.set(0, 1.5 * Math.PI, 0);   // turned so the face catches the studio's soft boxes (straight on, it reflects their dark side)
  let doorLock = null;
  // beat 1's looks: the door's polished brass on the studio light (every part, as the door has always shown it), blending
  // into lab B1's inside look (opt-b.js: darker brass, steel, dark drivers, the room light, fog, a headlamp and a rim)
  const LOOK_DOOR = { color: new THREE.Color('#D8B26A'), metal: 1, rough: 0.26 };
  const LOOK_IN = {
    brass: { color: new THREE.Color(0xB88F48), metal: 1, rough: 0.42 },
    steel: { color: new THREE.Color(0xB8BBBF), metal: 1, rough: 0.28 },
    dark: { color: new THREE.Color(0x5A5E62), metal: 0.9, rough: 0.38 },
  };
  const mats = { brass, steel: brass.clone(), dark: brass.clone() };
  const MAT_OF = (n) => (n === 'clip' || n === 'key' ? 'steel' : n.startsWith('drv') ? 'dark' : 'brass');   // as the lab's manifest
  lockScene.fog = new THREE.Fog(0x0A0A0B, 1e12, 2e12);   // (off until beat 1 reaches the keyhole)
  const lamp = new THREE.PointLight(0xfff1dc, 0, 0, 1); lockScene.add(lamp);            // a headlamp: we carry the light in
  const rim = new THREE.DirectionalLight(0xffe7c2, 0); rim.position.set(-1, 1.5, 0.6); lockScene.add(rim);
  // beat 2 (28 Nov): lab B3's sky light (opt-b.js: a hemisphere light over the whole room); always in the scene, at 0 until
  // beat 2, so the lock's shaders never change their light count (no recompile on the way in)
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x0a0a0a, 0); lockScene.add(hemi);
  let studioEnv = null, roomEnv = null;
  const ENV_ROOM = 2.6;   // the room light's intensity that matches the studio light's at the swap (measured on the laptop: 79 vs 75-79 grey)
  const b1 = { U: 55, profile: null, keyH: null, pins: [], drivers: [], look: -1 };   // U: mm per unit of the lab's world

  const { edgeMat, edges, v4, proj, P3, knockout } = Object.assign(ctx, hallEdges(ctx));   // the static hairlines, the projection, the knockout (hall.js)

  // the join into page 4 (beat 5's end): the blue ground, then page 4's first frame (the lock's hairlines, a second copy,
  // no depth test, built exactly as page04/turn.js builds its lock), seen through page 4's own lens so the seam is exact
  const xScene = new THREE.Scene(), xHolder = new THREE.Group(); xHolder.matrixAutoUpdate = false; xScene.add(xHolder);
  const xQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uC: { value: new THREE.Vector3(23 / 255, 63 / 255, 115 / 255) }, uA: { value: 0 } },   // #173F73 as it is (sRGB, straight to the canvas)
    transparent: true, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ gl_FragColor = vec4(uC, uA); }' }));
  xQuad.frustumCulled = false; const xQuadScene = new THREE.Scene(); xQuadScene.add(xQuad);
  let xLock = null, lockParts = null;
  const door = { lockState: 'idle' };
  /** the real "Cutaway Lock" (lock3d.js): in brass on the door, and in X-ray for the join into page 4 */
  let lockP = null;
  function loadLock(b = base) { return lockP || (lockP = loadLock_(b)); }
  async function loadLock_(b) {
    if (door.lockState !== 'idle') return; door.lockState = 'loading';
    try {
      lockParts = await loadLockParts(b);
      if (!lockParts) { door.lockState = 'missing'; return; }
      xLock = lockParts.build({ inside: true });
      xLock.solids.forEach((m) => { m.visible = false; });
      xLock.lineMats.forEach((m) => { m.resolution.set(Math.round(ctx.W * dpr), Math.round(ctx.H * dpr)); m.linewidth = Math.max(1, Math.round(dpr)); m.depthTest = false; lineMats.push(m); });
      xLock.xray(1); xLock.setKey(0); xLock.setFaceHeight(FACE.h); xHolder.add(xLock.root);   // (lock mm, as page 4's)
      // 27 Nov (beat 1): the whole real lock, its key pins and drivers solid (the camera rides under them); the key is
      // unseen (you are the key): only its profile is used, to lift the pins
      doorLock = lockParts.build({ inside: true, solidInside: true });
      doorLock.root.traverse((o) => { if (o.isLineSegments2) o.visible = false; });
      doorLock.solids.forEach((m) => { m.geometry = toCreasedNormals(m.geometry, Math.PI / 5); m.material = mats[MAT_OF(m.userData.part)]; m.renderOrder = 1; });
      doorLock.setFaceHeight(HALL.door.lock.face);
      b1.keyH = doorLock.groups.key; b1.keyH.removeFromParent();
      b1.pins = doorLock.groups.pins; b1.drivers = doorLock.groups.drivers;
      const kp = lockParts.by.key, kg = new THREE.BufferGeometry();
      kg.setAttribute('position', new THREE.BufferAttribute(kp.pos, 3)); kg.setIndex(new THREE.BufferAttribute(kp.idx, 1));
      b1.profile = keyProfile(kg, LOCK_TO_MODEL);
      // the lab's world unit (its kit scales the whole lock to 2 units across its largest side): the demo's fog, near
      // plane and headlamp are given in it
      { const bx = new THREE.Box3(), v = new THREE.Vector3(); lockParts.parts.forEach((pt) => { for (let i = 0; i < pt.pos.length; i += 3) bx.expandByPoint(v.fromArray(pt.pos, i)); });
        const sz = bx.getSize(v); b1.U = Math.max(sz.x, sz.y, sz.z) / 2; bx.getCenter(room.c); }
      lock.add(doorLock.root);
      buildRoom();
      setLock(260);
      try { room.O.visible = true; renderer.compile(scene, camera); renderer.compile(lockScene, camera); room.O.visible = false; } catch (e) {}
      // beat 4's three looks and its overlay (28 Nov): built and compiled now, each under the tone mapping it is drawn with,
      // so the first wipe never waits on a shader
      try { if (!b4.ready) buildB4(); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.compile(b4.scenes.x, camera); renderer.compile(b4.scenes.m, camera); renderer.compile(b4.ov.scene, b4.ov.cam);
        renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.compile(b4.scenes.b, camera); renderer.toneMapping = tm; } catch (e) { console.warn('[dive] beat 4', e); }
      door.lockState = 'ready';
      // beat 5 laid out now (how far the key must come out, where "Locked." stands), so the tests' stops are right from
      // the start: one frame of it drawn, then back to where the visitor is, in the same task (only the second is shown)
      { const q0 = ctx.lastQ; try { render(lerp(BEAT5[0], BEAT5[1], 0.5)); } catch (e) { console.warn('[dive] beat 5', e); } ctx.lastQ = q0; }
      render(ctx.lastQ, true);
    } catch (e) { console.warn('[dive] lock', e); door.lockState = 'missing'; }
  }

  // ---------- the security page, beat 1 (27 Nov, Part 5 "The security page, as demoed"): the steady push ----------
  // From where the walk ends (standing at the shut door) the walk carries on straight into the door's brass lock, no cut:
  // its distance to the lock's face falls evenly on a log scale (the lock grows on screen at a steady rate, so the walk
  // slows gently) until the face fills 92% of the room between the strip and the title block (lock3d.js endFaceHeight).
  // The camera settles onto the keyway's mouth (lab B1's [-1, 6, -9] mm) and goes in, down the keyway past the five
  // pins to y = -70 mm, then out the back of the plug into the dark. You are the key: the real key rides 3 mm behind the
  // camera, unseen, and its profile lifts each pin as it passes (opt-b.js keyProfile and setLock). The look blends from
  // the door's polished brass on the studio light to lab B1's inside (its darker brass, steel and dark drivers, the room
  // light, the fog, a headlamp and a rim) as the camera enters; the hall stops drawing once inside. The reference:
  // tools/reference/security-demo-27nov.html place1(), whose numbers are the lock's model mm and the lab's world units.
  const b1v = { F: V3(), start: V3(), dir: V3(), look: V3(), Z: V3(0, 0, 1) };
  /** the lock's model mm -> world (lock3d's lock space is (-x, z, y) of it; the holder carries it onto the door) */
  const MM = (x, y, z, out = V3()) => out.set(-x, z, y).applyMatrix4(doorLock.body.matrixWorld);
  /** the key in the lock (27 Nov: opt-b.js setLock, its pins riding the key; the plug's turn is beat 5's): off = mm the
   *  key's tip sits out of the lock. Each key pin's foot: on the real key's profile + PIN_LIFT where the key is under it
   *  (never lower than its rest), else at rest, PIN_REST; its driver rides on it. Positions are offsets from the
   *  modelled place (model z = lock y); pages 3 and 4 build their own lock and never call this. */
  function setLock(off, turn = 0) {
    // 28 Nov (beat 2): turn 0..1 = the plug 0..90 degrees, as opt-b.js setLock (about the plug's axis, model +y = lock +z,
    // by -turn x 90 degrees); the plug, the key and the key pins turn together, the drivers stay in the housing
    const th = -turn * Math.PI / 2, ct = Math.cos(th), sn = Math.sin(th);
    if (b1.keyH) { b1.keyH.position.set(0, 0, off); b1.keyH.rotation.z = th; }   // along the keyway (model y = lock z)
    if (doorLock) doorLock.groups.plug.rotation.z = th;
    b1.pins.forEach((h, i) => {
      const yk = PIN_Y[i] - off, under = yk >= -80 && off <= 200;
      const foot = under ? clamp(b1.profile(yk) + PIN_LIFT, PIN_REST, PIN_TOP) : PIN_REST;
      const lift = foot - PIN_BOTTOM[i];
      h.position.set(-lift * sn, lift * ct, 0); h.rotation.z = th; b1.drivers[i].position.y = lift;   // up (model z = lock y)
    });
    b1.off = off; b1.turn = turn;
  }
  /** the materials for a share of the way inside (0: the door's polished brass on the studio light .. 1: lab B1) */
  function lockLook(inside) {
    if (inside === b1.look) return; b1.look = inside;
    for (const k of ['brass', 'steel', 'dark']) {
      const m = mats[k], a = LOOK_IN[k];
      m.color.copy(LOOK_DOOR.color).lerp(a.color, inside); m.metalness = lerp(LOOK_DOOR.metal, a.metal, inside); m.roughness = lerp(LOOK_DOOR.rough, a.rough, inside);
      const env = inside > 0.5 && roomEnv ? roomEnv : studioEnv; if (env && m.envMap !== env) m.envMap = env;
    }
    lamp.intensity = 0; rim.intensity = 0.9 * inside;
  }
  /** before beat 1 (and scrolling back out of it): the door's lock at rest, the hall's own lens */
  function restLock() {
    lockLook(0); if (b1.off !== 260 || b1.turn) setLock(260);   // (no key: every pin at rest)
    leaveRoom();
    lamp.intensity = 0; lockScene.fog.near = 1e12; lockScene.fog.far = 2e12;
    if (camera.near !== ctx.lens0.near || camera.far !== ctx.lens0.far || camera.fov !== ctx.lens0.fov) { camera.near = ctx.lens0.near; camera.far = ctx.lens0.far; camera.fov = ctx.lens0.fov; camera.updateProjectionMatrix(); }
    return null;
  }
  /** does the lock's face cover the whole screen? Its solid part (lock space: x -9.5 .. 21, clear of the notch on its
   *  left; y -21 .. 54, under the slots in its top; the face's plane z = 0) seen through the camera */
  const fcV = V3();
  function faceCovers() {
    const xs = [], ys = [];
    for (const [x, y] of [[-9.5, -21], [21, -21], [21, 54], [-9.5, 54]]) {
      fcV.set(x, y, 0).applyMatrix4(doorLock.body.matrixWorld).applyMatrix4(camera.matrixWorldInverse); if (fcV.z > -camera.near) return false;
      fcV.applyMatrix4(camera.projectionMatrix); xs.push((fcV.x + 1) / 2 * ctx.W); ys.push((1 - fcV.y) / 2 * ctx.H);
    }
    // corners in order: bottom left, bottom right, top right, top left (screen y down)
    return Math.max(xs[0], xs[3]) <= 0 && Math.min(xs[1], xs[2]) >= ctx.W && Math.max(ys[2], ys[3]) <= 0 && Math.min(ys[0], ys[1]) >= ctx.H;
  }
  /** beat 1 at p (0..1): places the camera, lifts the pins, sets the look, the fog and the lens */
  function beat1(p) {
    leaveRoom(); if (camera.fov !== ctx.lens0.fov) camera.fov = ctx.lens0.fov;   // (scrolling back out of beat 2)
    lock.updateMatrixWorld(true);
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, U = b1.U * mmW;   // world units per mm, per unit of the lab's world
    const { fill: P1, mouth: P2, pins: P3 } = B1;
    const F = MM(0, 0, 20, b1v.F), start = b1v.start.copy(camera.position);   // the face's middle; where the walk ended
    // the face 92% of the screen's height at the fill (the brief and the demo; lock3d.js endFaceHeight's 0.92 is of the room
    // between the strip and the title block, which on a phone is about half the screen: the camera goes on in regardless)
    const dFill = HALL.door.lock.face * ctx.K * ctx.P / (0.92 * ctx.H), dFillMM = dFill / mmW;
    let off = 260, inside = 0, step;
    if (p < P1) {
      // the push: the distance falls evenly on a log scale; the line of approach swings onto the face's axis and the eye
      // turns from straight ahead (as the walk left it) to the face's middle
      const t = p / P1, d0 = start.distanceTo(F), d = d0 * Math.pow(dFill / d0, t), k = ease(span(t, 0.05, 0.85));
      b1v.dir.copy(start).sub(F).normalize().lerp(b1v.Z, k).normalize();
      camera.position.copy(F).addScaledVector(b1v.dir, d);
      b1v.look.set(start.x, start.y, F.z).lerp(F, k);
      step = t < 0.04 ? 'door' : t < 0.9 ? 'push' : 'fill';
    } else if (p < P2) {
      // onto the keyway's mouth
      const t = span(p, P1, P2), e = ease(t);
      MM(lerp(0, -1, e), dFillMM * Math.pow(6 / dFillMM, t), lerp(20, -9, e), camera.position);
      MM(lerp(0, -1, e), lerp(0, -60, e), lerp(20, -6, e), b1v.look);
      inside = span(t, 0.3, 1); step = 'keyhole';
    } else if (p < P3) {
      // down the keyway, past the pins; the key's tip 3 mm behind the camera
      const t = span(p, P2, P3), y = lerp(6, -70, ease(t));
      MM(-1, y, -9, camera.position); MM(-1, y - 60, -5 + 4 * Math.sin(Math.PI * t), b1v.look);
      off = clamp(y + 3 + 80, 0, 260); inside = 1; step = 'pins';
    } else {
      // out the back of the plug, into the dark
      const t = span(p, P3, 1), y = lerp(-70, -86, ease(t));
      MM(-1, y, -9, camera.position); MM(-1, y - 60, -5, b1v.look);
      off = clamp(y + 3 + 80, 0, 260); inside = 1; step = 'dark';
    }
    camera.up.set(0, 1, 0); camera.lookAt(b1v.look); camera.updateMatrixWorld();
    setLock(off);
    lockLook(inside);
    // the light. The demo swapped the studio light for the room light in one step at half way in (the face's brightness
    // jumped in one frame): here the studio light dims to ENV_LOW, the swap happens there, and the room light comes up.
    // Past the last pin every light fades to dark by the plug's back, so the keyway's walls go dark before they pass.
    const exitK = span(p, P3, 0.965), lit = Math.pow(1 - exitK, 1.5), ENV_LOW = 0.04;
    const envI = inside <= 0.5 ? lerp(0.75, ENV_LOW, span(inside, 0.15, 0.5)) : lerp(ENV_LOW * ENV_ROOM, 0.55, span(inside, 0.5, 0.85));
    for (const k of ['brass', 'steel', 'dark']) mats[k].envMapIntensity = envI * lit;
    rim.intensity = 0.9 * inside * lit;
    lamp.intensity = 0.1 * inside * U * lit; lamp.distance = 2.0 * U; lamp.position.copy(camera.position);   // (decay 1: scaled by the unit)
    // (the demo closed the fog from 3.2 to 0.5 over P3 + 0.03 .. 1, its near edge at a fifth of that; the keyway's walls,
    // 3-4 mm from the camera, stayed inside the near edge, bright, and vanished in a couple of frames as the camera left
    // the plug. Here, past the last pin, the fog closes evenly on a log scale to 0.06 units by the plug's back (about
    // 0.965) with its near edge at a twentieth, so the walls fade evenly into the dark before they pass)
    const fogFar = p < P2 ? lerp(2e4, 3.2, span(p, P1 + 0.06, P2) ** 0.35) : 3.2 * Math.pow(0.06 / 3.2, exitK);
    lockScene.fog.near = Math.min(0.6, fogFar * lerp(0.2, 0.05, exitK)) * U; lockScene.fog.far = fogFar * U;
    // the lens: a near plane close enough for the keyway (the lab's 0.0015 units inside), the far one only as far as is seen
    // the hall stops drawing once the lock's face covers the whole screen (from then on only the keyway shows past it, and
    // through it the lock's own dark inside, not the door's leaf, whose plane cuts through the lock's body)
    const hall = p < P2 && !faceCovers(), nearMin = 0.0015 * U;
    camera.near = hall ? clamp(0.05 * camera.position.distanceTo(F), nearMin, ctx.lens0.near) : nearMin;
    camera.far = hall ? Math.min(ctx.lens0.far, Math.max(camera.near * 20, camera.position.z + ctx.L + 2 * ctx.K)) : Math.max(camera.near * 20, Math.min(2 * fogFar * U, camera.position.distanceTo(F) + 4 * U));   // (the whole lock is about 2 units)
    camera.updateProjectionMatrix();
    // for the checks: the lock is a shape on the screen while its face still fits the room between the strip and the
    // title block (endFaceHeight); past that it is the space the camera moves into, as the hall's walls are
    const facePx = HALL.door.lock.face * ctx.K * ctx.P / Math.max(1e-6, camera.position.distanceTo(F));
    return { p: +p.toFixed(4), step, inside, hall, object: p < P1 && facePx <= ctx.faceH + 0.5, facePx: +facePx.toFixed(1), off: +off.toFixed(2), lifts: b1.pins.map((h) => +h.position.y.toFixed(2)), face: +(facePx / ctx.H).toFixed(3) };
  }

  // ---------- the security page, beat 2 (28 Nov, Part 5 "The security page, as demoed"): the room of locks ----------
  // The style lab's B3 (site/dev/lab/opt-b.js "tesseract", setRoom) carried over exactly. The lab's world is the lock's
  // model turned to (-x, z, y), centred on the whole lock's box and scaled to 2 units across: the same axes as lock3d's
  // lock space, so the room lives in the door lock's own body (mm) with B3's numbers unchanged: the room's origin at
  // the lock's box centre (room.c), its copies 190 mm apart (0.92 of that up), turned by B3's "fold" about that centre;
  // each copy scaled about that centre and its plug and key turned about the plug's axis, as the lab composes them.
  // 74 copies (5 x 3 x 5, the centre is the real lock), four instanced meshes (housing, plug, cap, key) sharing the door
  // lock's own geometry, on B3's two cheap materials (Lambert brass and steel): 4 draw calls, no per-copy material.
  const room = { O: null, inst: [], cells: [], step: 190, c: V3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), qc: V3(), p: V3(), s: V3(1, 1, 1), cam: V3(), e: new THREE.Euler(), tris: 0 };
  function buildRoom() {
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) for (let k = -2; k <= 2; k++) if (i || j || k) room.cells.push([i, j, k]);
    room.O = new THREE.Group(); room.O.position.copy(room.c); room.O.visible = false; doorLock.body.add(room.O);
    const cheap = { brass: new THREE.MeshLambertMaterial({ color: 0xA88445 }), steel: new THREE.MeshLambertMaterial({ color: 0x9A9DA1 }) };
    room.inst = ['housing', 'plug', 'cap', 'key'].map((id) => {
      const src = doorLock.solids.find((m) => m.userData.part === id);
      const im = new THREE.InstancedMesh(src.geometry, cheap[MAT_OF(id)] || cheap.steel, room.cells.length);
      im.frustumCulled = false; room.O.add(im);
      // (28 Nov, beat 3: each piece darkens into the dark as it drifts away from the lock; white, so no change, until then.
      // Set here, before the first compile, so the shader never changes mid-scroll)
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room.cells.length * 3).fill(1), 3);
      room.tris += (src.geometry.index ? src.geometry.index.count : src.geometry.attributes.position.count) / 3 * room.cells.length;
      return { id, im };
    });
    // the real key's own steel (beat 2 fades it in as the camera leaves it; the clip keeps the shared steel)
    room.keyMat = mats.steel.clone();
    b1.keyH.traverse((o) => { if (o.isMesh) o.material = room.keyMat; });
  }
  /** opt-b.js setRoom (show: the copies appear, nearest first; wave: they unlock from the centre out; fold: the whole
   *  room turns about two axes; collapse: beat 3's, 0 here) */
  function setRoom(show, wave, fold, collapse = 0) {
    if (!room.O) return;
    room.O.visible = show > 0.001;
    if (!room.O.visible) return;
    const { cells, step, m, q, qc, p, s, inst, c } = room;
    room.O.quaternion.setFromEuler(room.e.set(fold * 0.9, fold * 1.4, fold * 0.35));
    room.O.updateMatrixWorld(true);
    if (room.dark) { room.dark = false; inst.forEach(({ im }) => { im.instanceColor.array.fill(1); im.instanceColor.needsUpdate = true; }); }   // (back from beat 3: every copy lit)
    const camLocal = room.O.worldToLocal(room.cam.copy(camera.position));
    cells.forEach(([i, j, k], n) => {
      const d = Math.hypot(i, j, k), k1 = clamp(show * 4 - d * 0.55);     // nearer copies appear first
      p.set(i * step, j * step * 0.92, k * step).multiplyScalar(1 - collapse);
      const near = clamp((camLocal.distanceTo(p) - step * 0.45) / (step * 0.35));   // a copy never closes in on the camera
      const sc = k1 * (1 - collapse) * near;
      const turn = clamp(wave * 3.2 - d * 0.42);                            // copies unlock in a wave from the centre
      inst.forEach(({ id, im }) => {
        s.set(sc, sc, sc);
        if (id === 'plug' || id === 'key') {
          q.setFromAxisAngle(b2v.AX, -ease(turn) * Math.PI / 2);
          m.compose(qc.copy(c).applyQuaternion(q).multiplyScalar(1 - sc).add(p).sub(c), q, s);   // p - c + (1 - s) q c
        } else m.compose(qc.copy(c).multiplyScalar(-sc).add(p), q.identity(), s);              // p - s c
        im.setMatrixAt(n, m);
      });
    });
    inst.forEach(({ im }) => { im.instanceMatrix.needsUpdate = true; });
  }
  /** out of beat 2: the room hidden, the key out of the lock again (unseen in beat 1: you are the key), no sky light */
  function leaveRoom() {
    restoreParts();
    if (room.O && room.O.visible) room.O.visible = false;
    if (b1.keyH && b1.keyH.parent) b1.keyH.removeFromParent();
    hemi.intensity = 0; lockScene.environmentIntensity = 0;
    Object.values(mats).forEach((m) => { m.envMapRotation.y = 1.5 * Math.PI; });   // (the door's turned light, as beat 1 has it)
  }
  const b2v = { AX: V3(0, 0, 1), F: V3(), L: V3() };
  /** lab B3's fold (the room's two-axis turn) at its p: beat 2 turns the room by it; beat 3 unwinds it from beat 2's
   *  last frame (foldAt(B2.b), this same expression) back to square */
  const foldAt = (pB) => ease(span(pB, 0.32, 0.9)) * 0.35;
  /** beat 2's last camera pose (B3's p 0.84), in the lock's model mm: the end of its 1.1 rad circle round the room */
  const B2_END = (() => { const o = 1.1, f = [-150, 300, 150]; return { pos: [f[0] * Math.cos(o) - f[1] * Math.sin(o), f[0] * Math.sin(o) + f[1] * Math.cos(o), f[2]], look: [0, -36, 50] }; })();
  /** the lab's keys (lab3d.js keys): eased between [p, value] pairs */
  const keysAt = (p, k) => {
    if (p <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (p <= k[i][0]) { const t = ease(span(p, k[i - 1][0], k[i][0])), a = k[i - 1][1], b = k[i][1]; return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], t)) : lerp(a, b, t); }
    return k[k.length - 1][1];
  };
  /** beat 2 at p (0..1): the camera, the key and the plug, the room, the light, the fog and the lens. The reference:
   *  tools/reference/security-demo-27nov.html place2() (lab B3's numbers in the lock's model mm and the lab's units) */
  function beat2(p) {
    restoreParts();   // (scrolling back out of beat 3: every real part in its own place)
    lock.updateMatrixWorld(true);
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, U = b1.U * mmW;   // world units per mm, per unit of the lab's world
    const F = MM(0, 0, 20, b2v.F);
    if (b1.keyH && !b1.keyH.parent) doorLock.body.add(b1.keyH);    // the key is in now: you were the key
    let pos, look, pB = B2.a, lit = 1, fogFar, fogNear, step, turn = 0;
    if (p < B2.back) {
      // back up the keyway from beat 1's dark end to B3's place in it, still facing down it; the lights come back up and
      // the fog opens as beat 1 closed them (the same curves, reversed), so the seam has no jump
      const t = p / B2.back, e = ease(t);
      pos = [-1, lerp(-86, -30, e), -9]; look = [-1, lerp(-146, -80, e), lerp(-5, -4, e)];
      lit = Math.pow(t, 1.5);
      fogFar = 0.06 * Math.pow(3.2 / 0.06, t); fogNear = Math.min(0.6, fogFar * lerp(0.05, 0.2, t));
      setRoom(0, 0, 0);
      step = 'back';
    } else {
      // lab B3, its p 0.30 .. 0.84 (opt-b.js "tesseract": the camera keys, the key's turn, the room, the fog)
      pB = lerp(B2.a, B2.b, (p - B2.back) / (1 - B2.back));
      const orbit = ease(span(pB, 0.54, 0.84)) * 1.1;                     // the room turns around you
      const far = [-150, 300, 150], ca = Math.cos(orbit), sa = Math.sin(orbit);
      const farR = [far[0] * ca - far[1] * sa, far[0] * sa + far[1] * ca, far[2]];
      pos = keysAt(pB, [[0.26, [-1, -30, -9]], [0.32, [-1, -30, -9]], [0.46, far], [0.54, far], [0.84, farR]]);
      // out through the keyhole: B3's keys run in a straight line from the keyway to `far`, which meets the face's plane
      // about 15 mm off the keyway (through the solid housing: flicker.py saw the metal's inside and a 43-grey-level
      // frame). The same keys, times and ends; between them the camera leaves along the keyway's own line, through the
      // key it was (the key's bow stands 37.5 mm out of the face, a plate 6.6 mm thick round the keyway's line), and only
      // moves aside once it is clear of the bow (45 mm out: 0.384 of the way in time), eased over the rest of the way in
      // time (a share that followed the distance out stacked two speed peaks: 6 x the speed and 7.5 degrees of turn a step)
      if (pB > 0.32 && pB < 0.46) { const s = ease(span(span(pB, 0.32, 0.46), 0.384, 1)); pos[0] = lerp(-1, far[0], s); pos[2] = lerp(-9, far[2], s); }
      look = keysAt(pB, [[0.26, [-1, -80, -4]], [0.32, [-1, -80, -4]], [0.46, [0, -36, 60]], [0.54, [0, -36, 60]], [0.84, [0, -36, 50]]]);
      turn = ease(span(pB, 0.56, 0.66));
      fogFar = lerp(3.2, 14, span(pB, 0.3, 0.46)); fogNear = 0.6;
      step = pB < 0.32 ? 'keyway' : pB < 0.46 ? 'out' : pB < 0.54 ? 'hold' : pB < 0.66 ? 'turn' : 'wave';
    }
    MM(...pos, camera.position); MM(...look, b2v.L); camera.up.set(0, 1, 0); camera.lookAt(b2v.L);
    // the lens: from the site's (as beat 1 left it) to B3's (62 degrees, x 0.85 wide, x 1.12 portrait) as the camera
    // pulls back; the near plane follows the camera out of the keyway (the lab's 0.0015 units inside); the far plane as
    // far as the fog lets anything show
    const b3F = 62 * (ctx.W < ctx.H ? 1.12 : 0.85), outK = pB < 0.46 ? span(pos[1], 6, 66) : 1, nearMin = 0.0015 * U;   // (out of the face; once pulled back it stays out as it circles)
    camera.fov = lerp(ctx.lens0.fov, b3F, ease(span(pB, 0.3, 0.46)));
    camera.near = lerp(nearMin, Math.max(nearMin, 0.03 * camera.position.distanceTo(F)), outK);
    camera.far = Math.max(camera.near * 20, 2 * fogFar * U);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    setLock(0, turn);
    lockLook(1);
    // the key: unseen while the camera is in it (you were the key: as in beat 1), then it fades in as the camera pulls
    // away from it (45 .. 110 mm out of the face), so the camera never crosses its surface in view
    const keyA = pB < 0.46 ? span(pos[1], 45, 110) : 1, km = room.keyMat;
    b1.keyH.visible = keyA > 0.002;
    km.color.copy(mats.steel.color); km.metalness = mats.steel.metalness; km.roughness = mats.steel.roughness; km.envMap = mats.steel.envMap; km.opacity = keyA;
    // the door's light is turned (envMapRotation 1.5 pi, so its face caught the studio's soft boxes); lab B3's isn't: the
    // turn unwinds (a quarter turn on) while the camera pulls back and everything moves anyway
    const envRot = Math.PI * lerp(1.5, 2, ease(span(pB, 0.32, 0.46)));
    for (const m of [mats.brass, mats.steel, mats.dark, room.keyMat]) { m.envMapIntensity = 0.55 * lit; m.envMapRotation.y = envRot; }
    rim.intensity = 0.9 * lit; hemi.intensity = 0.5 * lit; lockScene.environmentIntensity = 0.55 * lit;   // (lab B3: scene.environmentIntensity 0.55)
    lamp.intensity = 0.1 * U * lit; lamp.distance = 2.0 * U; lamp.position.copy(camera.position);
    lockScene.fog.near = fogNear * U; lockScene.fog.far = fogFar * U;
    if (p >= B2.back) setRoom(span(pB, 0.3, 0.46), span(pB, 0.56, 0.82), foldAt(pB));
    const head = pB >= B2.head[0] && pB < B2.head[1];
    return { beat: 2, p: +p.toFixed(4), b3: +pB.toFixed(4), step, hall: false, head, turn: +turn.toFixed(3), fov: +camera.fov.toFixed(2), copies: room.O && room.O.visible ? room.cells.length : 0, tris: room.tris, fold: p >= B2.back ? +foldAt(pB).toFixed(6) : 0 };
  }

  // ---------- the security page, beat 3 (28 Nov, Part 5 "The security page, as demoed"): fly home, chaos, one lock ----------
  // The reference: tools/reference/security-demo-27nov.html place3() and setChaos() (Wajih approved them), in the door
  // lock's own body (mm; the lab's world is the same axes, centred on room.c) and the lab's units (b1.U). Everything is a
  // function of the scroll alone (seeded randomness, no time, no state carried between frames): scrolling back plays it in
  // reverse exactly. The copies stay instanced (room.inst: housing, plug, cap, key); the real lock is its 15 solids.
  // Two changes from the demo, both approved (28 Nov): the room unwinds from beat 2's real last fold (foldAt(B2.b)), and
  // the key seats exactly at the end. Two calls of mine (STATE.md): the pull-back goes as far as shows the whole room
  // (the demo's 3.4 x the A distance cut the room off at every edge), and the fog is set round the lock (the demo's,
  // 14 lab units, left the finished lock nearly black at the A distance on a phone).
  const A_FRAME = { fov: 28, yaw: -0.62, pitch: 0.34 };   // the lab's A views (opt-a.js): their lens and their last angle
  const MAN_ORDER = (n) => (n === 'housing' ? 0 : n === 'plug' ? 1 : n === 'clip' ? 2 : n.startsWith('pin') ? 3 : n.startsWith('drv') ? 4 : n === 'cap' ? 5 : 6);
  const DEMO_IDX = (n) => (n === 'housing' ? 0 : n === 'cap' ? 1 : n === 'clip' ? 2 : n === 'plug' ? 3 : n === 'key' ? 4 : n.startsWith('pin') ? 4 + +n.slice(3) : 9 + +n.slice(3));   // the demo's realParts order (its seeds)
  /** the demo's seeded generator (mulberry32) and a direction from it, unchanged */
  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const randDir = (r) => { const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z); return V3(s * Math.cos(a), z, s * Math.sin(a)); };
  const b3 = { ready: false, key: '' };
  const M4 = () => new THREE.Matrix4();
  const b3m = { m: M4(), m2: M4(), m3: M4(), G: M4(), Gi: M4(), F: M4(), Fi: M4(), B: M4(), negC: M4(), q: new THREE.Quaternion(), qT: new THREE.Quaternion(), rq: new THREE.Quaternion(), one: V3(1, 1, 1), s: V3(), p: V3(), v: V3(), w: V3(), Y: V3(0, 1, 0), Z: V3(0, 0, 1), cam: V3(), cW: V3(), wide: V3(), aPos: V3(), bPos: V3(), bLook: V3(), look: V3(), e: new THREE.Euler() };
  /** once the lock is in: the copies' order and debris, the real parts' scramble, the lock's and the room's boxes */
  function prepB3() {
    const step = room.step, c = room.c;
    b3.dists = room.cells.map(([i, j, k]) => Math.hypot(i, j, k)); b3.dMin = Math.min(...b3.dists); b3.dMax = Math.max(...b3.dists);
    // each big part of each copy: a direction, a spin axis, a spin and a speed (the demo's seeds: 1000 + n x 7 + part)
    b3.debris = room.cells.map((_, n) => room.inst.map((__, k) => { const r = rng(1000 + n * 7 + k); return { dir: randDir(r), axis: randDir(r), spin: 1.5 + r() * 2.5, speed: 0.8 + r() * 0.6 }; }));
    b3.instC = room.inst.map(({ im }) => { im.geometry.computeBoundingBox(); return im.geometry.boundingBox.getCenter(V3()); });
    b3.negC = M4().makeTranslation(-c.x, -c.y, -c.z);
    b3m.qT.setFromAxisAngle(b3m.Z, -Math.PI / 2);   // the plug and the key, turned (beat 2 unlocked every copy)
    // the real lock's 15 parts: where each waits in the chaos (the demo's seeds: 77 + n x 13 in its order), its turn there
    b3.parts = doorLock.solids.map((m) => {
      const name = m.userData.part, r = rng(77 + DEMO_IDX(name) * 13);
      const off = randDir(r).multiplyScalar(1.3 + r() * 1.6), axis = randDir(r), ang = 2 + r() * 2.5;
      m.geometry.computeBoundingBox();
      const turned = name === 'plug' || name === 'key' || name.startsWith('pin');   // in the demo these ride the plug's turned frame
      return { m, name, order: MAN_ORDER(name), off, axis, ang, gc: m.geometry.boundingBox.getCenter(V3()), turned, out: false };
    });
    b3.lockBox = new THREE.Box3(); doorLock.solids.forEach((m) => b3.lockBox.union(m.geometry.boundingBox));
    const k = V3(2 * step, 0.92 * step, 2 * step);
    b3.roomBox = new THREE.Box3(b3.lockBox.min.clone().sub(k), b3.lockBox.max.clone().add(k));
    b3.roomR = b3.roomBox.getBoundingSphere(new THREE.Sphere()).radius;
    b3.lockR = b3.lockBox.getBoundingSphere(new THREE.Sphere()).radius;
    b3.cam = new THREE.PerspectiveCamera(A_FRAME.fov, 1, 1, 1e6);
    b3.ready = true;
  }
  /** the A frame (body mm): its line out of the lock's box centre, the distance at which the whole lock fits the room
   *  between the strip and the title block (a cell clear of each, centred on the screen's middle), and the distance on
   *  the same line at which the whole room of locks fits (squared up); cached per screen */
  function aFrame() {
    const key = `${ctx.W}x${ctx.H}:${ctx.lastStrip}:${ctx.lastTb}:${ctx.gu}`;
    if (b3.key === key) return b3.A;
    const c = room.c, { yaw, pitch } = A_FRAME;
    const dir = V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const vy = Math.max(0.2, Math.min(ctx.H / 2 - ctx.lastStrip - ctx.gu, ctx.lastTb - ctx.gu - ctx.H / 2) / (ctx.H / 2)), vx = (ctx.W / 2 - ctx.gu) / (ctx.W / 2);
    const cam = b3.cam; cam.aspect = ctx.W / ctx.H; cam.fov = A_FRAME.fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
    const corners = (bx) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => V3(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z));
    const fits = (pts, d) => {
      cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c); cam.updateMatrixWorld();
      return pts.every((p) => { const v = p.clone().applyMatrix4(cam.matrixWorldInverse); if (-v.z < 1) return false; v.applyMatrix4(cam.projectionMatrix); return Math.abs(v.x) <= vx && Math.abs(v.y) <= vy; });
    };
    const fit = (pts, lo) => { let hi = lo; while (!fits(pts, hi) && hi < lo * 1e3) hi *= 1.5; lo = hi / 1.5; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (fits(pts, m)) hi = m; else lo = m; } return hi; };
    const dA = fit(corners(b3.lockBox), b3.lockR);
    const dRoom = fit(corners(b3.roomBox), dA);
    b3.key = key; b3.A = { dir, dA, dWide: Math.max(3.4 * dA, dRoom), dRoom };
    return b3.A;
  }
  /** every real part back in its own place (its holder's transform alone) */
  function restoreParts() {
    if (!b3.ready) return;
    b3.parts.forEach((pt) => { if (!pt.out) return; pt.out = false; pt.m.matrixAutoUpdate = true; pt.m.matrix.identity(); pt.m.matrixWorldNeedsUpdate = true; });
  }
  /** beat 3 at p (0..1): the camera and its lens, the room squaring up, the copies flying home and bursting, the real
   *  lock bursting and coming home, the light (beat 2's, as it ended) and the fog */
  function beat3(p) {
    if (!b3.ready) prepB3();
    lock.updateMatrixWorld(true);
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, U = b1.U * mmW, body = doorLock.body, c = room.c, step = room.step;
    if (b1.keyH && !b1.keyH.parent) body.add(b1.keyH);
    const t1 = ease(span(p, 0, B3.square)), t3 = ease(span(p, B3.push, 1));
    // the camera: from beat 2's last pose, back along the A frame's line to see the whole room (the lens easing to 28
    // degrees, the eye onto the lock's middle), held while the copies fly home, then straight in to the A frame
    const A = aFrame();
    MM(...B2_END.pos, b3m.bPos); MM(...B2_END.look, b3m.bLook);
    b3m.cW.copy(c).applyMatrix4(body.matrixWorld);
    // (the demo lerps in straight lines; on a portrait screen the whole room needs about 10 x the A distance, and a straight
    // lerp over 0.2 of the beat whips past at 0.5 hall units and 13 degrees a scroll step. Here the same ends and times,
    // the distance from the lock's middle on a log scale (the room shrinks on screen at an even rate, as beat 1's push
    // grows the lock) and the line of sight swinging round onto the A frame's line; the push in is the same log scale,
    // straight down the A line)
    const d0 = b3m.bPos.distanceTo(b3m.cW), dW = A.dWide * mmW, dAw = A.dA * mmW;
    b3m.wide.copy(b3m.bPos).sub(b3m.cW).divideScalar(d0);   // the line of sight swings round at an even rate (a slerp: the two lines are about 110 degrees apart)
    b3m.rq.setFromUnitVectors(b3m.wide, A.dir); b3m.q.identity().slerp(b3m.rq, t1); b3m.wide.applyQuaternion(b3m.q);
    const dist = t3 > 0 ? dW * Math.pow(dAw / dW, t3) : d0 * Math.pow(dW / d0, t1);
    camera.position.copy(b3m.cW).addScaledVector(b3m.wide, dist);
    b3m.look.copy(b3m.bLook).lerp(b3m.cW, t1);
    camera.up.set(0, 1, 0); camera.lookAt(b3m.look);
    const b3F = 62 * (ctx.W < ctx.H ? 1.12 : 0.85);
    camera.fov = lerp(b3F, A_FRAME.fov, t1);
    // the fog (beat 2 ends at near 0.6, far 14 lab units): it opens round the room as the camera pulls back (the room's
    // near side clear, its far side falling into the dark), then closes in round the lock (clear to just past the lock,
    // dark 6 lab units beyond it), so the drifting pieces go into the dark and the finished lock stands clear
    const dCam = camera.position.distanceTo(b3m.cW), Rr = b3.roomR * mmW, Rl = b3.lockR * mmW;
    const nOpen = Math.max(0.6 * U, dCam - Rr), fOpen = Math.max(14 * U, dCam + 1.2 * Rr), nEnd = dCam + Rl, fEnd = nEnd + 6 * U;
    let fogNear, fogFar;
    if (p < B3.fog[0]) { fogNear = lerp(0.6 * U, nOpen, t1); fogFar = lerp(14 * U, fOpen, t1); }
    else { const k = ease(span(p, ...B3.fog)); fogNear = lerp(nOpen, nEnd, k); fogFar = lerp(fOpen, fEnd, k); }
    lockScene.fog.near = fogNear; lockScene.fog.far = fogFar;
    const F = MM(0, 0, 20, b2v.F), nearMin = 0.0015 * U;
    camera.near = Math.max(nearMin, 0.03 * camera.position.distanceTo(F));
    camera.far = Math.max(camera.near * 20, 2 * fogFar);
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    // the light: beat 2's, as it ended
    setLock(0, 1);
    lockLook(1);
    const km = room.keyMat; b1.keyH.visible = true;
    km.color.copy(mats.steel.color); km.metalness = mats.steel.metalness; km.roughness = mats.steel.roughness; km.envMap = mats.steel.envMap; km.opacity = 1;
    for (const m of [mats.brass, mats.steel, mats.dark, km]) { m.envMapIntensity = 0.55; m.envMapRotation.y = 2 * Math.PI; }
    rim.intensity = 0.9; hemi.intensity = 0.5; lockScene.environmentIntensity = 0.55;
    lamp.intensity = 0.1 * U; lamp.distance = 2.0 * U; lamp.position.copy(camera.position);
    // the room squares up: beat 2's last fold unwinds
    const fold = foldAt(B2.b) * (1 - t1);
    room.O.visible = true;
    room.O.quaternion.setFromEuler(b3m.e.set(fold * 0.9, fold * 1.4, fold * 0.35));
    room.O.updateMatrixWorld(true);
    const camLocal = room.O.worldToLocal(b3m.cam.copy(camera.position));
    // the copies (setChaos): each flies home on an arc, nearest first, full size, one full turn (alternate ways), and
    // lands square on the real lock; then its big parts burst off along their own directions, tumbling, into the dark.
    // A copy (or a piece) never closes in on the camera: B3's rule, it is scaled to nothing within reach of the lens
    const { m, m2, m3, q, qT, rq, s, p: pp, v, Y } = b3m;
    // the dark round the lock (28 Nov, my call): the camera's fog alone left the debris between the camera and the lock
    // bright as the camera pushed in through it (flicker.py: 48 grey levels a frame). So from the chaos's height (B3.fog)
    // a piece darkens into the dark as it drifts past a radius round the lock that closes from the whole room to just past
    // the lock (a 4 lab unit band); fully dark, it is no longer drawn. A function of the scroll alone, like the rest
    const kD = ease(span(p, ...B3.fog)), Rfar = lerp(1.2 * b3.roomR, b3.lockR + 4 * b1.U, kD), Rband = 4 * b1.U;
    let landed = 0, darkAny = false, shown = 0;
    const shade = (im, n, g) => { const a = im.instanceColor.array; a[3 * n] = a[3 * n + 1] = a[3 * n + 2] = g; if (g < 1) darkAny = true; };
    room.cells.forEach(([i, j, k], n) => {
      const arrive = B3.fly[0] + (b3.dists[n] - b3.dMin) / (b3.dMax - b3.dMin) * B3.fly[1] + B3.fly[2];
      const e = ease(span(p, arrive - B3.fly[2], arrive));
      if (e < 1) {
        pp.set(i * step, j * step * 0.92, k * step).multiplyScalar(1 - e).addScaledVector(Y, Math.sin(Math.PI * e) * step * 0.55 * (j >= 0 ? 1 : -1));
        q.setFromAxisAngle(Y, 2 * Math.PI * e * (n % 2 ? 1 : -1));
        const sc = clamp((camLocal.distanceTo(pp) - step * 0.45) / (step * 0.35));
        room.inst.forEach(({ id, im }) => {
          if (id === 'plug' || id === 'key') {   // p + q (s qT x + (1 - s) qT c - c): beat 2's composition, carried
            v.copy(c).applyQuaternion(qT).multiplyScalar(1 - sc).sub(c);
            m.compose(pp, q, b3m.one).multiply(m2.makeTranslation(v.x, v.y, v.z)).multiply(m3.compose(b3m.w.set(0, 0, 0), qT, s.set(sc, sc, sc)));
          } else m.compose(pp, q, s.set(sc, sc, sc)).multiply(b3.negC);   // p + q s (x - c)
          im.setMatrixAt(n, m); shade(im, n, 1); if (sc > 0) shown++;
        });
      } else {
        landed++;
        const t = p - arrive, b = 1 - Math.pow(1 - clamp(t / 0.25), 3);
        room.inst.forEach(({ id, im }, k2) => {
          const d = b3.debris[n][k2], r = (2.2 * b + 26 * t) * d.speed * step / 3.23, pc = b3.instC[k2];
          v.copy(d.dir).multiplyScalar(r);
          const g = 1 - easeSine(span(r, Rfar - Rband, Rfar));   // into the dark round the lock
          const sc = g < 0.01 ? 0 : clamp((camLocal.distanceTo(v) - step * 0.3) / (step * 0.3));
          shade(im, n, g); if (sc > 0) shown++;
          rq.setFromAxisAngle(d.axis, d.spin * t * 6);
          // dir r + (pc - c) + R s (x - pc), the plug and the key turned first (the demo's PLUG_L)
          m.compose(v.add(pc).sub(c), rq, s.set(sc, sc, sc)).multiply(m2.makeTranslation(-pc.x, -pc.y, -pc.z));
          if (id === 'plug' || id === 'key') m.multiply(m3.makeRotationFromQuaternion(qT));
          im.setMatrixAt(n, m);
        });
      }
    });
    room.inst.forEach(({ im }) => { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; });
    room.dark = darkAny;
    room.O.visible = shown > 0;   // (every piece gone into the dark: the room's million triangles stop drawing, S23)
    // the one real lock: out into the chaos as the first copies land, then home part by part in the manifest's order
    // (housing, plug, clip, key pins, drivers, cap, key), each to exactly its place (the key pins keep their lift on the
    // shear line, the plug its turn)
    const out = ease(span(p, ...B3.burst)), bStep = (1 - B3.dur - B3.build) / 6;
    let home = 0;
    b3.parts.forEach((pt) => {
      const t0 = B3.build + pt.order * bStep, back = ease(span(p, t0, t0 + B3.dur)), kk = out * (1 - back);
      if (kk <= 1e-4) { home++; if (pt.out) { pt.out = false; pt.m.matrixAutoUpdate = true; pt.m.matrix.identity(); pt.m.matrixWorldNeedsUpdate = true; } return; }
      const { G, Gi, F: Fr, Fi, B } = b3m, grp = pt.m.parent;
      grp.updateMatrix(); G.copy(grp.matrix); Gi.copy(G).invert();
      if (pt.turned) { Fr.makeRotationFromQuaternion(qT); Fi.copy(Fr).invert(); } else { Fr.identity(); Fi.identity(); }
      rq.setFromAxisAngle(pt.axis, pt.ang * kk + (p - B3.burst[0]) * 1.2 * kk);
      // B: out along its own direction (lab units -> mm), turning about its own middle, in the frame it rides in
      B.compose(v.copy(pt.off).multiplyScalar(kk * b1.U).add(pt.gc), rq, b3m.one).multiply(m2.makeTranslation(-pt.gc.x, -pt.gc.y, -pt.gc.z));
      pt.m.matrixAutoUpdate = false; pt.out = true;
      pt.m.matrix.copy(Gi).multiply(Fr).multiply(B).multiply(Fi).multiply(G); pt.m.matrixWorldNeedsUpdate = true;
    });
    const step3 = p < B3.square ? 'square' : p < B3.burst[0] ? 'fly' : p < B3.build ? 'chaos' : home < b3.parts.length ? 'build' : 'one';
    return { beat: 3, p: +p.toFixed(4), step: step3, hall: false, head: false, fold: +fold.toFixed(6), fov: +camera.fov.toFixed(2), landed, home, object: home === b3.parts.length && p >= 0.999, roomDrawn: shown > 0,
      dA: +(A.dA / FACE.h).toFixed(3), dWide: +(A.dWide / A.dA).toFixed(2), fog: [+(fogNear / U).toFixed(2), +(fogFar / U).toFixed(2)] };
  }
  /** the one real lock's box on the screen (its 15 parts, not the room) */
  function oneBox(noKey = false) {
    const bx = new THREE.Box3(); doorLock.solids.forEach((m) => { if (m.parent && m.parent.visible !== false && !(noKey && m.parent === b1.keyH)) bx.expandByObject(m); });
    if (bx.isEmpty()) return null;
    const cs = []; for (const x of [bx.min.x, bx.max.x]) for (const y of [bx.min.y, bx.max.y]) for (const z of [bx.min.z, bx.max.z]) cs.push(proj(x, y, z));
    if (cs.some((cc) => cc[2] < camera.near)) return null;
    const xs = cs.map((cc) => cc[0]), ys = cs.map((cc) => cc[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  /** for the scrub test: one number from every copy's instance matrices and every real part's place (the same scroll
   *  position must give the same number whichever way it was reached) */
  function chaosSum() {
    let sum = 0, w = 1;
    room.inst.forEach(({ im }) => { const a = im.instanceMatrix.array; for (let i = 0; i < a.length; i++) { sum += a[i] * w; w = w * 1.000003 + 1e-6; } });
    doorLock.solids.forEach((mm) => { mm.updateMatrixWorld(); mm.matrixWorld.elements.forEach((x) => { sum += x * w; w = w * 1.000003 + 1e-6; }); });
    return sum;
  }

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
    sB.environment = roomEnv; { const k = new THREE.DirectionalLight(0xfff4e0, 1.2); k.position.set(-1, 1.6, 1.2); sB.add(k); }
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
    doorLock.solids.forEach((m) => {
      const name = m.userData.part, pe = lockParts.by[name].edges, eg = segGeo(pe);   // (one hairline geometry, shared by the X-ray and matte)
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
      const m = doorLock.solids.find((x) => x.userData.part === s.part); m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox, C = bb.getCenter(V3());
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
    b4v.box.makeEmpty(); doorLock.solids.forEach((m) => { if (m.parent) b4v.box.union(b4v.bb.setFromObject(m)); });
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
    else { restoreParts(); if (b1.keyH && !b1.keyH.parent) doorLock.body.add(b1.keyH); if (b1.keyH) b1.keyH.visible = true; setLock(0, 1); if (room.O) room.O.visible = false; }
    lock.updateMatrixWorld(true);
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, U = b1.U * mmW;
    b4v.cW.copy(room.c).applyMatrix4(doorLock.body.matrixWorld);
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
    b4.shadow.matrix.copy(doorLock.body.matrixWorld); b4.shadow.matrixWorldNeedsUpdate = true;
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
    const R = doorLock.root; R.updateMatrixWorld(true);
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

  const { blobMap, shadowMap, spotMap, mouldMap, frames, U, V, buildFrame, f5, phones, loadPhones, placePhones, showAt, phoneFrame, phoneOffset, frameStill, rebuildLabels, measure, cBlue, cPlaque, theme, qAtD, camZ, stateAt, pose, phonesBox, visiblePoly, readability } = Object.assign(ctx, hallFrames(ctx));   // the frames, the phones, the labels, the theme (hall.js)

  const load = (b = base) => ctx.loaded || (ctx.loaded = (async () => {
    try { await Promise.all([document.fonts.load('500 56px "DM Mono"'), document.fonts.load('420 56px Newsreader')]); } catch (e) {}
    rebuildLabels();
    ctx.envP = studio(renderer, b).then((e) => { if (e) { studioEnv = e; Object.values(mats).forEach((m) => { m.envMap = e; m.needsUpdate = true; }); phoneScene.environment = e; } }).catch(() => {});
    { const pm = new THREE.PMREMGenerator(renderer); roomEnv = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }   // lab B1's inside light
    // 28 Nov (beat 2): lab B3 lights its Lambert copies with the scene's environment (this three.js applies
    // scene.environment to Lambert materials, at environmentIntensity): the room light, 0 outside beat 2. Only materials
    // without an envMap of their own take it (the copies; the door lock's all carry theirs), so the door and beat 1 keep
    // their look and no shader changes on the way in
    lockScene.environment = roomEnv; lockScene.environmentIntensity = 0;
    await ctx.envP;
    frames.forEach((f) => f.labels.forEach((m) => renderer.initTexture(m.material.map)));
    [...Object.values(PT), spotMap, mouldMap, blobMap, shadowMap].forEach((t) => { try { renderer.initTexture(t); } catch (e) {} });
    loadLock(b);
    return true;
  })());
  ctx.load = load;   // (hall.js: frame 5's still)

  // ---------- layout ----------
  /** opts: u (the cell), strip (its height), noTitleblock */
  function layout(w, h, opts = {}) {
    ctx.W = w; ctx.H = h;
    const u = opts.u || grid.u; ctx.gu = u;
    ctx.portrait = ctx.H > ctx.W;
    ctx.P = hallP(ctx.W, ctx.H);
    renderer.setPixelRatio(dpr); renderer.setSize(ctx.W, ctx.H, false);
    // the canvas exactly as large as its drawing buffer in device pixels (a resampled buffer shimmers)
    canvas.style.width = `${(Math.round(ctx.W * dpr) / dpr).toFixed(4)}px`; canvas.style.height = `${(Math.round(ctx.H * dpr) / dpr).toFixed(4)}px`;
    lineMats.forEach((m) => { m.resolution.set(Math.round(ctx.W * dpr), Math.round(ctx.H * dpr)); m.linewidth = Math.max(1, Math.round(dpr)); });
    ctx.P4l = lensP(ctx.W, ctx.H);   // page 4's lens (the site's)
    const desktop = ctx.W >= 1024, N = Math.round(ctx.W / u);
    const strip_ = opts.strip ?? (document.getElementById('strip')?.offsetHeight || 2 * u);
    const tb = document.querySelector('.titleblock'), tbr = !opts.noTitleblock && tb?.getClientRects().length ? tb.getBoundingClientRect() : null;
    const tbTop = tbr && tbr.height ? Math.min(ctx.H, tbr.top) : Math.floor(ctx.H / u) * u;
    // the opening line: its box as wide as its words need (whole cells), so its backing always holds them (round 8b fix)
    const rT = Math.ceil((strip_ + u) / u - 1e-6);
    openEl.style.left = `${(desktop ? 5 : 1) * u}px`; openEl.style.top = `${(rT + (desktop ? 3 : 1)) * u}px`;
    { const maxC = desktop ? N - 10 : N - 2, lead = openEl.querySelector('.dive__open-l');
      openEl.classList.remove('is-wrap'); openEl.style.width = 'max-content';
      const need = Math.ceil((lead.getBoundingClientRect().width + 1) / u);
      const wrap = need > maxC; openEl.classList.toggle('is-wrap', wrap);
      openEl.style.width = `${Math.max(desktop ? 20 : 0, Math.min(maxC, wrap ? maxC : need)) * u}px`; }
    // beat 2's headline (28 Nov): placed as the opening line (the same column and row under the strip), as wide as its
    // words need in whole cells, balanced over more lines where the screen is narrower
    headEl.style.left = `${(desktop ? 5 : 1) * u}px`; headEl.style.top = `${(rT + (desktop ? 3 : 1)) * u}px`;
    { const maxC = desktop ? N - 10 : N - 2, line = headEl.querySelector('.dive__head-l');
      headEl.classList.remove('is-wrap'); headEl.style.width = 'max-content';
      const need = Math.ceil((line.getBoundingClientRect().width + 1) / u);
      const wrap = need > maxC; headEl.classList.toggle('is-wrap', wrap);
      headEl.style.width = `${Math.min(maxC, wrap ? maxC : need) * u}px`; }
    // the caption band: at the bottom of the screen; beside the title block where there is room for it (wide screens),
    // else over it, a cell clear; as tall as the longest line needs (whole cells). compact (Part 5 "The name's size:
    // option B": the taller title block leaves short phones too little room for a frame and its plaque): no padding
    // under the band's words (they keep half a cell from its edge), and the frames' block half a cell from the strip
    // and the band instead of a cell. Used only when the portrait solve below finds no frame size that fits.
    let compact = false;
    const placeBand = () => {
      bandsEl.classList.toggle('is-compact', compact);
      const tbL = tbr ? tbr.left : ctx.W, tbB = tbr ? tbr.bottom : Math.floor((ctx.H - u) / u) * u;
      const side = desktop ? 5 : 1, besideW = Math.floor((tbL - u) / u) - side;
      const beside = !!tbr && besideW >= 24;
      const l0 = side * u, r0 = beside ? (side + besideW) * u : (N - side) * u;
      bandsEl.style.left = `${l0}px`; bandsEl.style.width = `${r0 - l0}px`;
      let bh = 0; bandEls.forEach((el) => { el.style.height = ''; el.style.width = `${r0 - l0}px`; bh = Math.max(bh, el.offsetHeight); });
      const rows = Math.ceil(bh / u - 1e-3), bottom = beside ? tbB : (tbr ? tbTop - u : tbB);
      bandsEl.style.top = `${bottom - rows * u}px`; bandsEl.style.height = `${rows * u}px`;
      bandEls.forEach((el) => { el.style.height = `${rows * u}px`; });
      ctx.bandR = { l: l0, r: r0, t: bottom - rows * u, b: bottom };
    };
    placeBand();
    // a cell under the strip, a cell over the band and the title block (compact: half a cell)
    let topLim = (rT) * u, botLim = Math.min(ctx.bandR.t, tbTop) - u;

    // the pre-ducked camera (pass 3). Each frame is read closest (Dc: fully open, square to you, d hall units from its
    // hinge's plane) with the frame, half a cell, and its plaque centred between the strip and the band. Everything on
    // screen here depends only on d and on a, how far the eye is under the frames' middles (hall units), so this is
    // solved before the hall's scale K: a is chosen once for the whole walk (from the reference frame), then each
    // frame's d centres its own block (its plaque may be one or two lines). Portrait: the widest frame n cells wide
    // (two thirds of the width, fewer if a block won't fit). Wide screens: the frame's wall edge 1.5 cells inside the
    // screen, the frame at most 0.6 of the screen's height.
    let mid = (topLim + botLim) / 2;
    const gap = 0.5 * u, PAD = 0.75 * u;
    const plateAt = (i, d) => { const el = labEls[i], wpx = DIMS[i].ow * ctx.P / d; el.style.width = `${Math.max(2 * u, wpx - 2 * PAD)}px`; const wh = el.offsetHeight; return { wpx, wh, hpx: wh + 2 * PAD }; };
    const frameH = (i, d) => DIMS[i].oh * 1.03 * ctx.P / d;   // (its front face is a little nearer than its hinge)
    // every frame is read at the same distance d, so each lands on the same place on the screen; the eye (a under the
    // frames' middles) centres a block whose plaque is midway between the shortest and the tallest (a one-line and a
    // two-line title differ by 1.5 cells, so every block is within 0.4 cell of the middle)
    const ref = DIMS.reduce((b, x, i) => (x.ow > DIMS[b].ow ? i : b), 0), hallX = HALL.w / 2;
    let n = 0, a = 0, ds = [];
    const solve = (d) => {
      const ps = DIMS.map((_, i) => plateAt(i, d).hpx), pm = (Math.min(...ps) + Math.max(...ps)) / 2, Hf = DIMS[ref].oh * ctx.P / d, Hf3 = Hf * 1.03;
      // the block's middle (from the frame's middle): its front face's top to the plaque's foot
      const ycOff = (-Hf3 / 2 + Hf / 2 + gap + pm) / 2;
      a = clamp((ctx.H / 2 - (mid - ycOff)) * d / ctx.P, HALL.hang - 2.2, HALL.hang - 0.7);
      ds = DIMS.map(() => d);
      const yc = ctx.H / 2 - a * ctx.P / d;
      return DIMS.every((dm, i) => yc - dm.oh * 1.03 * ctx.P / d / 2 >= topLim - 0.5 && yc + dm.oh * ctx.P / d / 2 + gap + ps[i] <= botLim + 0.5) && (ctx.portrait || hallX * ctx.P / d <= ctx.W / 2 - 1.5 * u + 0.5);
    };
    const solvePortrait = () => { for (n = Math.round(N * 2 / 3); n >= 6; n--) if (solve(DIMS[ref].ow * ctx.P / (n * u))) return true; return false; };
    if (ctx.portrait) {
      if (!solvePortrait()) {
        compact = true; placeBand();
        topLim = (rT - 0.5) * u; botLim = Math.min(ctx.bandR.t, tbTop) - 0.5 * u; mid = (topLim + botLim) / 2;
        if (!solvePortrait()) solve(DIMS[ref].ow * ctx.P / (6 * u));
      }
    }
    else { let dRef = Math.max(hallX * ctx.P / Math.max(1, ctx.W / 2 - 1.5 * u), DIMS[ref].oh * ctx.P / (0.6 * ctx.H)); for (let k = 0; k < 300 && !solve(dRef); k++) dRef *= 1.02; }
    ctx.E = HALL.hang - a;
    // the hall's mouth covers the screen with the eye at E: one hall unit is K px there (the shape never changes)
    ctx.K = Math.max(ctx.W / HALL.w, ctx.H / (2 * Math.min(ctx.E, HALL.h - ctx.E))); ctx.X = HALL.w / 2 * ctx.K; ctx.FY = -ctx.E * ctx.K; ctx.CY = (HALL.h - ctx.E) * ctx.K; ctx.L = HALL.len * ctx.K;
    camera.fov = 2 * Math.atan(ctx.H / 2 / ctx.P) * 180 / Math.PI; camera.aspect = ctx.W / ctx.H; camera.near = 0.05 * ctx.K; camera.far = ctx.L + ctx.P + 2 * ctx.K; camera.updateProjectionMatrix();
    ctx.lens0 = { near: camera.near, far: camera.far, fov: camera.fov };
    xCam.fov = 2 * Math.atan(ctx.H / 2 / ctx.P4l) * 180 / Math.PI; xCam.aspect = ctx.W / ctx.H; xCam.updateProjectionMatrix();
    ctx.D4 = page4Distance(ctx.H, ctx.P4l); xCam.position.set(0, 0, ctx.D4); xCam.updateMatrixWorld();   // page 4's first frame: the face on, centred (lock mm)
    ctx.limits = { top: topLim, bottom: botLim, mid };
    makeGrid(); placeSurfaces();
    const yc = (HALL.hang - ctx.E) * ctx.K;
    ctx.lay = frames.map((f, i) => {
      const el = labEls[i], dm = f.dims;
      const Ws = dm.ow * ctx.K, Hs = dm.oh * ctx.K; f.k = dm.sw * ctx.K / f.MW;
      const hd = HALL.at[i] * ctx.K - Ws / 2;   // the hinge's depth from the mouth (its near edge)
      const Dc = ds[i] * ctx.K, pa = plateAt(i, ds[i]);
      const cx = ctx.portrait ? (f.left ? -1 : 1) * (ctx.X - Ws / 2) : 0;
      el.style.width = `${Math.max(2 * u, pa.wpx - 2 * PAD)}px`;
      const Dg = Math.max(0.35 * ctx.K, Dc - FOLD_LEN * ctx.K);
      const kMax = f.k * ctx.P / Math.max(Dg, 0.7 * Dc), kMid = f.k * ctx.P / Dc;
      const c = u * Dc / ctx.P / f.k;   // one cell in the frame's units, read closest
      return { Ws, Hs, hd, zc: HALL.at[i] * ctx.K, Dc, Dread: Dc + HOLD_LEN * ctx.K, Dopen: Dc + (HOLD_LEN + OPEN_LEN) * ctx.K, Dg, kMax, kMid, n, cx, c,
        rows: pa.wh / u, pad: 0.75 * c, plateGap: 0.5 * c, plateH: pa.hpx * Dc / ctx.P / f.k, label: { width: pa.wpx - 2 * PAD, height: pa.wh } };
    });
    frames.forEach((f, i) => {
      const l = ctx.lay[i];
      if (f === f5) {
        // how far frame 5's phones lift towards you: as far as keeps them (with a margin for the near edge of a phone
        // turned side on) half a cell inside the frame's top edge, so never over the plaque or the band either
        const rg = f.d.region, dm = DIMS[i], s_ = ctx.K / f.k, OY = f.MH / 2 + (HALL.frame.gap + HALL.frame.mould) * s_, OX = f.MW / 2 + (HALL.frame.gap + HALL.frame.mould) * s_;
        const near = (PHONE_PAIR.phones[0].w * rg.M / 2) / (l.Dc / f.k);   // a side-on phone's near edge, as a share of the distance
        const k1 = (rg.h / 2) * (1 + near) / (OY - 0.5 * l.c), k2 = (rg.w / 2) / (OX - 0.25 * l.c);
        phones.liftF = clamp(1 - k1, 0, 0.35);
        // as they lift they also spread apart so their outer edges pass over the frame's sides (by 0.6 cell): out of it
        const grow = 1 / (1 - phones.liftF); phones.spread = Math.max(0, (OX + 0.6 * l.c) / grow - rg.w / 2); void k2;
      }
      f.pivot.position.set((f.left ? -1 : 1) * ctx.X, yc, -l.hd);
      f.panel.position.set((f.left ? 1 : -1) * l.Ws / 2, 0, 1.5); f.panel.scale.setScalar(f.k); f.pivot.rotation.set(0, (f.left ? 1 : -1) * Math.PI / 2, 0);
      buildFrame(f, l);
      // the plaque's words box and its plate, in the frame's own plane
      const c = l.c, pt = -f.OY - l.plateGap, z = f.FD * 0.5 + 0.2;
      const x0 = -f.OX + l.pad, x1 = f.OX - l.pad, yT = pt - l.pad, yB = yT - l.rows * c;
      l.labLocal = [[x0, yT], [x1, yT], [x1, yB], [x0, yB]].map(([x, y]) => V3(x, y, z));
      l.backLocal = [[-f.OX, pt], [f.OX, pt], [f.OX, pt - l.plateH], [-f.OX, pt - l.plateH]].map(([x, y]) => V3(x, y, z));
      // its soft shadow on the wall where it hangs; its fixture over its open place
      f.wshadow.position.set((f.left ? -1 : 1) * (ctx.X - 0.6), yc - 0.03 * ctx.K, -(l.hd + l.Ws / 2)); f.wshadow.rotation.set(0, (f.left ? 1 : -1) * Math.PI / 2, 0);
      f.wsBase = { w: l.Ws * 1.18, h: l.Hs * 1.14 };
      const g = fixtures[i]; g.userData.x = (f.left ? -1 : 1) * (ctx.X - l.Ws / 2); g.userData.z = -(l.hd - 0.3 * ctx.K);
    });
    // the walk: from the mouth (the camera P in front of it) to standing in front of the shut door: the door's top under
    // the strip and its foot over the title block (or at least on the screen), never stopping before the last frame
    // has folded back
    ctx.lastStrip = strip_; ctx.lastTb = tbTop; ctx.lastTbR = tbr ? { l: tbr.left, r: tbr.right, t: tbr.top, b: tbr.bottom } : null;
    b4.key = '';   // (beat 4 lays its words out again: the screen, the chrome or the fonts may have changed)
    const dr = HALL.door;
    const Dtop = (dr.h - ctx.E) * ctx.K * ctx.P / Math.max(1, ctx.H / 2 - strip_ - u), Dwide = (dr.w / 2 + dr.arch) * ctx.K * ctx.P / Math.max(1, ctx.W / 2 - u);
    const DfootTb = ctx.E * ctx.K * ctx.P / Math.max(1, tbTop - u - ctx.H / 2), DfootScr = ctx.E * ctx.K * ctx.P / (ctx.H / 2);
    const l5 = ctx.lay[ctx.lay.length - 1], Dcap = ctx.L - (l5.hd - l5.Dg) - 0.1 * ctx.K;
    const want = Math.max(Dtop, Dwide, DfootTb), fall = Math.max(Dtop, Dwide, DfootScr);
    ctx.Dend = Math.min(Dcap, want <= Dcap ? want : fall);
    ctx.z0 = ctx.P; ctx.zEnd = -(ctx.L - ctx.Dend);
    // beat 1's face fill (lock3d.js endFaceHeight)
    ctx.faceH = Math.max(1, endFaceHeight(ctx.H, { strip: strip_, tbTop, u }));
    // beat 1's push at walking speed (27 Nov, Wajih): the push's distance falls as d0 (dFill / d0)^t, so its speed at
    // the start is d0 ln(d0 / dFill) per push length; the walk covers (z0 - zEnd) in its screens. The push takes the
    // screens of scroll that make the two speeds equal (page.js maps them onto the beat's nominal push)
    { const F = V3(HALL.door.lock.x * ctx.K, ctx.FY + HALL.door.lock.y * ctx.K, -ctx.L + 1.5), d0 = F.distanceTo(V3(0, 0, ctx.zEnd));
      const dFill = HALL.door.lock.face * ctx.K * ctx.P / (0.92 * ctx.H), vWalk = (ctx.z0 - ctx.zEnd) / ((WALK[1] - WALK[0]) * DIVE);
      ctx.pushLen = d0 * Math.log(d0 / dFill) / vWalk; }
    // the tests' stops: each frame fully open, then at its closest
    STOPS.length = 0; ctx.lay.forEach((l) => STOPS.push([qAtD(l, l.Dread), qAtD(l, l.Dc)]));
    lock.scale.setScalar(ctx.K);
    rebuildLabels();
    placePhones();
    ctx.depthNow = -1; sizeHall(Math.max(0.0001, ease(span(ctx.lastQ, ...WAY_IN))), true);
    theme();
  }

  /** the hall's surfaces and hairlines for a depth (the way in draws it into depth from the screen) */
  function sizeHall(t, force = false) {
    const depth = Math.max(0.5, ctx.L * t); if (!force && Math.abs(depth - ctx.depthNow) < 0.01) return; ctx.depthNow = depth;
    const hh = ctx.CY - ctx.FY, ym = (ctx.CY + ctx.FY) / 2;
    S.l.scale.set(depth, hh, 1); S.l.position.set(-ctx.X, ym, -depth / 2); S.l.rotation.set(0, Math.PI / 2, 0);
    S.r.scale.set(depth, hh, 1); S.r.position.set(ctx.X, ym, -depth / 2); S.r.rotation.set(0, -Math.PI / 2, 0);
    S.f.scale.set(2 * ctx.X, depth, 1); S.f.position.set(0, ctx.FY, -depth / 2); S.f.rotation.set(-Math.PI / 2, 0, 0);
    S.c.scale.set(2 * ctx.X, depth, 1); S.c.position.set(0, ctx.CY, -depth / 2); S.c.rotation.set(Math.PI / 2, 0, 0);
    S.e.scale.set(2 * ctx.X, hh, 1); S.e.position.set(0, ym, -depth);
    const dr = HALL.door, dw = dr.w / 2 * ctx.K, a = dr.arch * ctx.K, dh = ctx.FY + dr.h * ctx.K;
    leaf.scale.set(dr.w * ctx.K, dr.h * ctx.K, 1); leaf.position.set(0, ctx.FY + dr.h * ctx.K / 2, -depth + 1);
    lock.position.set(dr.lock.x * ctx.K, ctx.FY + dr.lock.y * ctx.K, -depth + 1.5);
    strip.scale.set(HALL.strip * ctx.K, Math.max(1, depth - 0.6 * ctx.K), 1); strip.position.set(0, ctx.CY - 0.004 * ctx.K, -depth / 2);
    fixtures.forEach((g) => { g.scale.setScalar(ctx.K); g.position.set(g.userData.x ?? 0, ctx.CY, g.userData.z ?? -g.userData.zc * ctx.K); });
    // the hairlines: the four long edges, the end wall's outline, the skirting, the door (its opening and architrave),
    // the leaf's two panels
    const z1 = -depth, E = [];
    const cs = [[-ctx.X, ctx.FY], [ctx.X, ctx.FY], [ctx.X, ctx.CY], [-ctx.X, ctx.CY]];
    cs.forEach(([x, y]) => E.push([x, y, 0, x, y, z1]));
    cs.forEach(([x, y], c) => { const [nx, ny] = cs[(c + 1) % 4]; E.push([x, y, z1, nx, ny, z1]); });
    const sk = ctx.FY + HALL.skirting * ctx.K;
    E.push([-ctx.X, sk, 0, -ctx.X, sk, z1], [ctx.X, sk, 0, ctx.X, sk, z1], [-ctx.X, sk, z1, -dw - a, sk, z1], [dw + a, sk, z1, ctx.X, sk, z1]);
    const zd = z1 + 2, rectU = (xa, xb, y1, z) => [[xa, ctx.FY, z, xa, y1, z], [xa, y1, z, xb, y1, z], [xb, y1, z, xb, ctx.FY, z]];
    E.push(...rectU(-dw, dw, dh, zd), ...rectU(-dw - a, dw + a, dh + a, zd));
    const rr = (xa, ya, xb, yb, z) => E.push([xa, ya, z, xb, ya, z], [xb, ya, z, xb, yb, z], [xb, yb, z, xa, yb, z], [xa, yb, z, xa, ya, z]);
    dr.panels.forEach(([p0, p1]) => rr(-dw + dr.stile[0] * ctx.K, ctx.FY + p0 * ctx.K, dw - dr.stile[1] * ctx.K, ctx.FY + p1 * ctx.K, zd));
    ctx.staticBase = E; ctx.knockKey = '';
  }

  /** q: 0..1 over the dive. Returns what page 1 needs and what the checks measure */
  let out = null, labQuads = [], stillMode = false, look = { dress: 0, lights: 0 }, bandOn = -1, bandOp = 0;
  const cA = new THREE.Color(), cB = new THREE.Color();
  function render(q, again = false, show) {
    if (!ctx.lay) return null;
    ctx.lastQ = q; if (!again) { ctx.lastScrollRender = performance.now(); ctx.showE = show === undefined ? null : show; }
    const st = stillMode;
    const T = st ? 1 : ease(span(q, ...WAY_IN));
    const dress = st ? 1 : ease2(span(q, ...DRESS)), lights = st ? 1 : ease2(span(q, ...LIGHTS)), fin = st ? 1 : ease2(span(q, ...FRAMES_IN));
    look = { dress, lights, frames: fin };
    sizeHall(Math.max(0.0001, T));
    canvas.style.opacity = st ? '1' : String(clamp(span(q, ...WAY_IN) / 0.18));
    shared.uDress.value = dress; shared.uLights.value = lights;
    // the hairlines: ink in the sketch, faint and light once dressed
    edgeMat.color.copy(cA.set(ctx.ink)).lerp(cB.set(LOOK.edges.dressedColor), dress);
    edgeMat.opacity = lerp(LOOK.edges.sketch, LOOK.edges.dressed, dress) * clamp(T / 0.3 + 0.0001);
    // the strip, the fixtures and the lock
    strip.visible = lights > 0.004 && T >= 1; stripCol(lights); stripMat.uniforms.uA.value = clamp(lights * 3);
    fixtures.forEach((g) => { const { fixMat, lensMat } = g.userData; g.visible = lights > 0.004 && T >= 1;
      fixMat.opacity = clamp(lights * 3); lensMat.opacity = fixMat.opacity; lensMat.color.copy(cA.set(LOOK.lens[0])).lerp(cB.set(LOOK.lens[1]), lights); });
    lock.visible = dress > 0.004 && !!doorLock; Object.values(mats).forEach((m) => { m.opacity = dress; m.envMapIntensity = lerp(0.25, 0.75, lights); });
    // the camera: along the hall as you walk; towards the open frame (a slide, never a turn)
    const t = camZ(q);
    let sx = 0, sw = 0;
    const states = frames.map((f, i) => { const l = ctx.lay[i], D = t + l.hd, s = st ? { swing: 1, op: 1, drawn: 1, lab: 0 } : stateAt(l, D); if (!st && s.swing > 0) { sx += s.swing * l.cx; sw += s.swing; } return { D, s }; });
    if (sw > 1) sx /= sw;
    camera.position.set(sx, 0, st ? ctx.z0 : t); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld();   // the eye's height never changes
    // the security page's beat 1 (27 Nov): from the walk's end the camera carries on into the lock
    const bp = !st && doorLock ? span(q, ...BEAT1) : 0;
    // and beat 2 (28 Nov): straight on from beat 1's dark end, in the same scene and through the same camera
    const b2p = !st && doorLock ? span(q, ...BEAT2) : 0;
    // and beat 3 (28 Nov): fly home, chaos, one lock, straight on from beat 2's last frame
    const b3p = !st && doorLock ? span(q, ...BEAT3) : 0;
    // and beat 4 (28 Nov): three ways to see one lock, straight on from beat 3's last frame
    const b4p = !st && doorLock ? span(q, ...BEAT4) : 0;
    // and beat 5 (28 Nov): "Locked.", straight on from beat 4's last frame; then the join's move onto page 4's first frame
    const b5p = !st && doorLock ? span(q, ...BEAT5) : 0, jp = !st && doorLock ? span(q, ...JOIN.move) : 0;
    if (b4p <= 0) leave4();
    if (b5p <= 0) leave5();
    const bt = b5p > 0 ? beat5(b5p, jp) : b4p > 0 ? beat4(b4p) : b3p > 0 ? beat3(b3p) : b2p > 0 ? beat2(b2p) : bp > 0 ? beat1(bp) : restLock();
    const headOn = !!(bt && bt.head);
    headEl.classList.toggle('on', headOn);
    const info = [], rects = [];
    labQuads = [];
    let bandI = -1, bandA = 0;
    frames.forEach((f, i) => {
      const l = ctx.lay[i], { D, s } = states[i];
      pose(f, s);
      const op = T >= 1 ? fin : 0;
      f.pivot.visible = op > 0.002;
      f.mats.forEach((m) => { m.opacity = m.userData.base * op; });
      // the light falls on the art: the sheet brightens as it comes out into its spotlight
      const lit = lights * (0.7 + 0.3 * s.swing);
      f.sheetMat.color.copy(cBlue).multiplyScalar(0.55 + 0.45 * lit);
      f.plateMat.color.copy(cPlaque).multiplyScalar(lights * (0.5 + 0.5 * s.swing));   // dim on the wall, lit as it comes out into the light (open: exactly #EDEEF0, as its CSS plate)
      f.wshadow.visible = f.pivot.visible && dress > 0.01; f.wsMat.opacity = 0.6 * op * (1 - 0.8 * s.swing);
      { const k = 1 - 0.7 * s.swing, wb = f.wsBase.w * k; f.wshadow.scale.set(wb, f.wsBase.h, 1); f.wshadow.position.z = -(l.hd + wb / 2 - 0.04 * l.Ws); }
      // frame 5's scribble draws in its held show (the scroll drives it), not as it opens; it un-draws as it folds
      const drawnK = f === f5 && !st && !ctx.forced ? Math.min(s.drawn, span(showAt(l, D), ...SHOW.draw)) : s.drawn;
      const n = Math.round(drawnK * f.d.segs.length); f.drawing.geometry.instanceCount = n; f.drawing.visible = n > 0 && f.pivot.visible;
      if (f === f5) phoneFrame(f, l, D, op, st);
      f.drawMat.opacity = op * (1 - f.real); if (f.real > 0.99) f.drawing.visible = false;   // (the blue sheet stays behind the phones)
      f.fills.forEach((o) => { o.visible = f.pivot.visible && n > 0 && n >= Math.min(o.userData.at, f.d.segs.length); });
      f.fills.forEach((o) => { o.material.opacity *= 1 - f.real; });
      const dimsOn = f.pivot.visible && f.d.dims && n >= Math.min(f.dimAt, f.d.segs.length);
      f.dims_.visible = !!dimsOn; f.dimMat.opacity = op * 0.62;
      f.labels.forEach((m) => { m.visible = f.pivot.visible && n >= Math.min(m.userData.at, f.d.segs.length) && n > 0; m.material.opacity = op * (m.userData.alpha ?? 1); });
      if (dimsOn) measure(f);
      // the plaque's words, carried by the frame's own perspective
      const el = labEls[i], lop = f.pivot.visible ? op * s.lab : 0;
      el.style.setProperty('--op', lop.toFixed(3));
      el.classList.toggle('on', lop > 0.01);
      if (lop > bandA) { bandA = lop; bandI = i; }
      if (lop > 0.01) {
        const pts = l.labLocal.map((p) => p.clone().applyMatrix4(f.panel.matrixWorld)).map((p) => proj(p.x, p.y, p.z));
        if (pts.every((p) => p[2] > camera.near)) {
          const q4 = pts.map((p) => [p[0], p[1]]), lb = l.label;
          const m = quadMatrix(lb.width, lb.height, q4);
          if (m) el.style.transform = m;
          el.dataset.rest = '0';
          const back = l.backLocal.map((p) => p.clone().applyMatrix4(f.panel.matrixWorld)).map((p) => proj(p.x, p.y, p.z)).map((p) => [p[0], p[1]]);
          const xs = q4.map((p) => p[0]), ys = q4.map((p) => p[1]);
          const r = { l: Math.min(...xs), r: Math.max(...xs), t: Math.min(...ys), b: Math.max(...ys) };
          labQuads.push({ i, quad: q4, back, rect: r, op: lop });
          const c = ctx.gu / 2 + 2; rects.push({ l: r.l - ctx.gu - c, r: r.r + ctx.gu + c, t: r.t - ctx.gu - c, b: r.b + ctx.gu + c });   // its plate, and half a cell past it
        } else el.classList.remove('on');
      }
      if (f.pivot.visible) {
        const quad = visiblePoly(f);
        if (!quad) { info.push({ i, swing: s.swing, op, drawn: drawnK, lab: s.lab, quad: null, D, ratio: f.d.w / f.d.h, share: 0, widthShare: 0 }); return; }
        info.push({ i, swing: s.swing, op, drawn: drawnK, lab: s.lab, quad, D, ratio: f.d.w / f.d.h, share: Math.max(...quad.map((p) => p[1])) - Math.min(...quad.map((p) => p[1])), widthShare: (Math.max(...quad.map((p) => p[0])) - Math.min(...quad.map((p) => p[0]))) / ctx.W });
      } else info.push({ i, swing: 0, op: 0, drawn: drawnK, lab: 0, quad: null, D, ratio: f.d.w / f.d.h, share: 0, widthShare: 0 });
    });
    // the caption band: the open frame's title and story line
    bandEls.forEach((el, i) => { const a = i === bandI ? bandA : 0; el.style.setProperty('--op', a.toFixed(3)); el.classList.toggle('on', a > 0.01); });
    bandOn = bandI; bandOp = bandA;
    const bandShown = bandA > 0.01 && !st;
    bandsEl.classList.toggle('on', bandShown);
    if (bandShown) rects.push({ l: ctx.bandR.l - ctx.gu, r: ctx.bandR.r + ctx.gu, t: ctx.bandR.t - ctx.gu, b: ctx.bandR.b + ctx.gu });
    // whatever is farther than a plaque and behind its words (another frame, a fixture) steps back while they are up
    const under = (b, own = -1) => { let h = 0; if (!b) return 0; labQuads.forEach((lq) => { if (lq.i === own) return; const r = lq.rect, c = ctx.gu * 1.5; if (r.l - c < b.x + b.w && r.r + c > b.x && r.t - c < b.y + b.h && r.b + c > b.y) h = Math.max(h, lq.op); }); return h; };
    frames.forEach((f, i) => {
      f.hide = 0; const q4 = info[i].quad; if (!q4 || !labQuads.length) return;
      const xs = q4.map((p) => p[0]), ys = q4.map((p) => p[1]);
      const h = under({ x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }, i);
      if (h <= 0) return; f.hide = h; info[i].hide = h; const k = 1 - h;
      f.mats.forEach((m) => { m.opacity *= k; }); [f.drawMat, f.dimMat].forEach((m) => { m.opacity *= k; }); f.labels.forEach((m) => { m.material.opacity *= k; });
      f.wsMat.opacity *= k;
      if (f === f5 && phones.root.visible) phones.mats.forEach((m) => { m.opacity *= k; });
      if (h > 0.98) { f.pivot.visible = false; f.wshadow.visible = false; if (f === f5) phones.root.visible = false; }
    });
    fixtures.forEach((g) => { if (!g.visible) return; const h = under(screenBox(g)); if (h > 0) { g.userData.fixMat.opacity *= 1 - h; g.userData.lensMat.opacity *= 1 - h; if (h > 0.98) g.visible = false; } g.userData.hide = h; });
    // the lock steps back wherever a plaque's words would come within a cell of it (TYPE_RULES: no shape under a word)
    let lockHidden = 0;
    if (lock.visible) {
      const lb = screenBox(lock);
      if (lb) labQuads.forEach((lq) => { const r = lq.rect, c = ctx.gu; if (r.l - c < lb.x + lb.w && r.r + c > lb.x && r.t - c < lb.y + lb.h && r.b + c > lb.y) lockHidden = Math.max(lockHidden, lq.op); });
      if (lockHidden > 0) Object.values(mats).forEach((m) => { m.opacity = dress * (1 - lockHidden); });
    }
    door.lockHidden = lockHidden;
    const openOn = !st && q >= OPEN_AT[0] && q <= OPEN_AT[1] && T >= 1;
    openEl.classList.toggle('on', openOn);
    if (openOn) { const c = ctx.gu / 2 + 2, r = openEl.getBoundingClientRect(); rects.push({ l: r.left - ctx.gu - c, r: r.right + ctx.gu + c, t: r.top - ctx.gu - c - ctx.gu / 2, b: r.bottom + ctx.gu + c + ctx.gu / 2 }); }   // its backing, half a cell clear (it settles from below)
    knockout(rects); cutStrip(rects);
    renderer.autoClear = true;
    if (bt && bt.beat >= 4) render4(bt);   // beats 4 and 5: the looks on screen, each in its own scissor, then the leaders and the wipe
    else {
      if (!bt || bt.hall) renderer.render(scene, camera);
      else { renderer.setClearColor(0x0A0A0B, 1); renderer.clear(); renderer.setClearColor(0x000000, 0); }   // inside the lock: the hall stops drawing; the dark ground
      // the lock, over the hall's depth; once the camera is on the lock's axis (0.85 of the push: the face hides the housing's
      // sides) over the hall whatever its depth, so the keyway shows the lock's own inside and never the door's leaf, whose
      // plane cuts through the lock's body (on a wide screen the face never covers the whole width, so the hall still draws)
      if (lock.visible) { renderer.autoClear = false; if (bt && (bt.beat >= 2 || bt.p >= 0.85 * B1.fill)) renderer.clearDepth(); renderer.render(lockScene, camera); renderer.autoClear = true; }
    }
    const warmDraw = phones.warmNow && !phones.root.visible && f5;
    if (warmDraw) { phones.root.visible = true; phones.mats.forEach((m) => { m.opacity = 0.002; }); }
    if (phones.root.visible) {
      f5.panel.updateMatrixWorld(true); phoneOffset(); phones.root.matrix.makeTranslation(phones.off.x, phones.off.y, phones.off.z).multiply(f5.panel.matrixWorld); phones.root.matrixWorldNeedsUpdate = true;
      renderer.autoClear = false; renderer.render(phoneScene, camera); renderer.autoClear = true;
    }
    if (warmDraw) phones.root.visible = false;
    // the join's dissolve: page 4's first frame (the blue ground, the lock in X-ray) over the brass lock, which the camera
    // has just brought onto that same frame
    const xt = xLock && !st ? ease2(span(q, ...JOIN.fade)) : 0;
    if (xt > 0.001) {
      xQuad.material.uniforms.uA.value = xt; xLock.setOpacity(xt);
      renderer.autoClear = false; renderer.render(xQuadScene, xCam); renderer.render(xScene, xCam); renderer.autoClear = true;
    }
    const lockBox = lock.visible ? screenBox(lock) : null;
    const o = { info, q, show: ctx.showE, t, cam: [camera.position.x / ctx.K, camera.position.y / ctx.K], eye: ctx.E, phones: { state: phones.state, mix: phones.mix, real: f5 ? f5.real : 0, yaw: phones.yaw, yaws: phones.yaws, lift: phones.lift, visible: phones.root.visible }, open: T >= 1, tr: T, dress, lights, frames: fin, walked: span(q, ...WALK),
      door: { lock: door.lockState, box: lockBox, distance: (camera.position.z + ctx.L) / ctx.K }, beat1: bt && !bt.beat ? bt : null, beat2: bt && bt.beat === 2 ? bt : null, beat3: bt && bt.beat === 3 ? bt : null, beat4: bt && bt.beat === 4 ? bt : null, beat5: bt && bt.beat === 5 ? bt : null, head: headOn, xray: xt, labels: labQuads, band: bandShown ? { i: bandI, op: bandA, rect: ctx.bandR } : null };
    if (!again) out = o; else if (out) Object.assign(out, o);
    if (again) onAgain?.(out);
    return out;
  }
  let onAgain = null;
  /** page 4's lock (the join's X-ray copy) on the screen, through page 4's camera */
  function xBox() {
    const bx = new THREE.Box3().setFromObject(xLock.root), xs = [], ys = [];
    if (bx.isEmpty()) return null;
    for (let i = 0; i < 8; i++) { v4.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).project(xCam); xs.push((v4.x + 1) / 2 * ctx.W); ys.push((1 - v4.y) / 2 * ctx.H); }
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  function screenBox(obj) {
    const bx = new THREE.Box3().setFromObject(obj), cs = [];
    if (bx.isEmpty()) return null;
    for (const x of [bx.min.x, bx.max.x]) for (const y of [bx.min.y, bx.max.y]) for (const z of [bx.min.z, bx.max.z]) cs.push(proj(x, y, z));
    if (cs.some((c) => c[2] < camera.near)) return null;
    const xs = cs.map((c) => c[0]), ys = cs.map((c) => c[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }

  /** for the type check (TYPE_RULES.md): every drawn line, shape and in-drawing word on screen now, in CSS px. Each
   *  frame's outline and each shown plaque's plate count as drawn lines; the ceiling's strip as a line, the fixtures and
   *  the lock as shapes; a drawing's own words are checked against its own lines in its own plane (inPlane()). The
   *  caption band is opaque: what lies under it is hidden. */
  function drawn() {
    const D = { lines: [], shapes: [], texts: [], fails: [] };
    if (!ctx.lay || !out) return D;
    // the join's dissolve, past half way: page 4's first frame (the lock in X-ray, seen through page 4's camera)
    if (out.xray > 0.5) { if (xLock) { const b = xBox(); if (b) D.shapes.push({ ...b, tag: 'lock:xray' }); } return D; }
    // beat 1: inside the lock the hall isn't drawn; from the moment its face fills the room the camera goes in and the
    // lock is the space (as the hall's walls are), no longer a shape on the screen
    if (out.beat1 && !out.beat1.hall) return D;
    // beat 2: the room of locks is the space the camera stands in (as the hall's walls are); its headline stands on its
    // own dark backing (DOM, checked as text in its box)
    if (out.beat2) return D;
    // beat 3: the room, the flight and the chaos are the space the camera stands in (as beat 2's room); the one lock is a
    // shape on the screen once every part is home (the end, and its hold)
    if (out.beat3) { if (out.beat3.object) { const b = oneBox(); if (b) D.shapes.push({ ...b, tag: 'lock:one' }); } return D; }
    // beat 4: the one lock is a shape in every look (the X-ray's see-through one too); the leaders and the wipe's hairline
    // are drawn lines (the hairline under the strip and over the title block, which covers it)
    if (out.beat4) { const b = oneBox(); if (b) D.shapes.push({ ...b, tag: 'lock:b4' }); b4.lines.forEach((l) => D.lines.push({ ...l })); return D; }
    // beat 5: the lock is a shape (the key out of it once it starts to leave); the key on its way out is a shape of its
    // own while it is wholly between the strip and the title block, and past that it is passing by (as beat 1's face)
    if (out.beat5) {
      const keyIn = out.beat5.keyOut <= 0, b = oneBox(!keyIn); if (b) D.shapes.push({ ...b, tag: 'lock:b5' });
      if (!keyIn && out.beat5.key) { const k = screenBox(b1.keyH); if (k && k.y >= ctx.lastStrip && k.y + k.h <= ctx.lastTb && k.x >= 0 && k.x + k.w <= ctx.W) D.shapes.push({ ...k, tag: 'lock:b5key' }); }
      return D;
    }
    const lockShape = !out.beat1 || out.beat1.object;
    const segIn = (A, B) => A[2] > camera.near && B[2] > camera.near;
    const outer = (f) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => P3(f, sx * f.OX, sy * f.OY, f.FD));
    const occ = [];
    frames.forEach((f) => { if (!f.pivot.visible || f.sheetMat.opacity < 0.9 || f.hide > 0.1) return; f.pivot.updateMatrixWorld(true);
      const q = outer(f); if (q.every((p) => p[2] > camera.near)) occ.push(q.map((p) => [p[0], p[1]])); });
    const inQuad = (q, x, y) => { let pos = 0, neg = 0; for (let i = 0; i < 4; i++) { const p = q[i], n = q[(i + 1) % 4], c = (n[0] - p[0]) * (y - p[1]) - (n[1] - p[1]) * (x - p[0]); if (c > 0) pos++; else if (c < 0) neg++; } return !(pos && neg); };
    const visible = (A, B, tag) => {
      const ts = [0, 1], dx = B[0] - A[0], dy = B[1] - A[1];
      for (const q of occ) for (let i = 0; i < 4; i++) { const p = q[i], n = q[(i + 1) % 4], ex = n[0] - p[0], ey = n[1] - p[1], den = dx * ey - dy * ex;
        if (Math.abs(den) < 1e-9) continue; const t = ((p[0] - A[0]) * ey - (p[1] - A[1]) * ex) / den, s = ((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / den;
        if (t > 0 && t < 1 && s >= 0 && s <= 1) ts.push(t); }
      ts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < ts.length; i++) { const a = ts[i], b = ts[i + 1]; if (b - a < 1e-5) continue; const m = (a + b) / 2, x = A[0] + dx * m, y = A[1] + dy * m;
        if (!occ.some((q) => inQuad(q, x, y))) D.lines.push({ x1: A[0] + dx * a, y1: A[1] + dy * a, x2: A[0] + dx * b, y2: A[1] + dy * b, tag }); }
    };
    const pos = edges.userData.pos || [];
    for (let k = 0; k < pos.length; k += 6) { const A = proj(pos[k], pos[k + 1], pos[k + 2]), B = proj(pos[k + 3], pos[k + 4], pos[k + 5]); if (segIn(A, B) && edgeMat.opacity > 0.02) visible(A, B, 'hall:edge'); }
    if (strip.visible && stripMat.uniforms.uA.value > 0.05) {
      const zA = -0.3 * ctx.K, zB = -(ctx.depthNow - 0.3 * ctx.K), y = ctx.CY - 0.004 * ctx.K, cz = Math.min(zA, camera.position.z - camera.near * 1.5);
      if (cz > zB) { const A = proj(0, y, cz), B = proj(0, y, zB); if (segIn(A, B)) cut2D(A, B).forEach(([a, b]) => visible(a, b, 'hall:strip')); }
    }
    // the fixtures (a fixture behind an open frame is hidden by it)
    fixtures.forEach((g, i) => { if (!g.visible || g.userData.hide > 0.5) return; const b = screenBox(g); if (!b || b.x >= ctx.W || b.x + b.w <= 0 || b.y >= ctx.H || b.y + b.h <= 0) return;
      if (occ.some((q) => [[b.x, b.y], [b.x + b.w, b.y], [b.x + b.w, b.y + b.h], [b.x, b.y + b.h]].every(([x, y]) => inQuad(q, x, y)))) return;
      D.shapes.push({ ...b, tag: `hall:fixture${i + 1}` }); });
    if (lockShape && lock.visible && (1 - (door.lockHidden || 0)) * look.dress > 0.05) { const b = screenBox(lock); if (b) D.shapes.push({ ...b, tag: 'door:lock' }); }
    // the plaques' plates (shown with their words): their four sides
    labQuads.forEach((lq) => { if (lq.op < 0.05) return; const b = lq.back; for (let k = 0; k < 4; k++) { const A = b[k], B = b[(k + 1) % 4]; D.lines.push({ x1: A[0], y1: A[1], x2: B[0], y2: B[1], tag: `hall${lq.i + 1}lab:backing` }); } });
    // the frames nearer than each drawing (its hinge's distance), for occlusion
    const frameQ = frames.map((f) => (f.pivot.visible && f.sheetMat.opacity > 0.9 && !(f.hide > 0.1) ? outer(f) : null));
    const dist = frames.map((f, i) => camera.position.z + ctx.lay[i].hd);
    frames.forEach((f, i) => {
      if (!f.pivot.visible || f.hide > 0.5) return;
      const g = `hall${i + 1}`;
      const nearer = frameQ.filter((q, j) => q && j !== i && dist[j] < dist[i] && q.every((p) => p[2] > camera.near)).map((q) => q.map((p) => [p[0], p[1]]));
      const hidden = (x, y) => nearer.some((q) => inQuad(q, x, y));
      const L0 = D.lines.length, S0 = D.shapes.length, T0 = D.texts.length;
      const c = outer(f);
      if (c.some((p) => p[2] < camera.near)) return;
      const xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
      D.shapes.push({ x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys), quad: c.map((p) => [p[0], p[1]]), tag: `${g}:sheet` });
      for (let k = 0; k < 4; k++) { const A = c[k], B = c[(k + 1) % 4]; D.lines.push({ x1: A[0], y1: A[1], x2: B[0], y2: B[1], tag: `${g}:frame` }); }
      const n = f.real >= 0.5 ? 0 : f.drawing.geometry.instanceCount;
      if (f.real >= 0.5) { const b = phonesBox(); if (b) D.shapes.push({ ...b, tag: `${g}:phones` }); }
      for (let k = 0; k < n; k++) { const [a, b, cc, e] = f.d.segs[k], A = P3(f, U(f, a), V(f, b)), B = P3(f, U(f, cc), V(f, e)); D.lines.push({ x1: A[0], y1: A[1], x2: B[0], y2: B[1], tag: `${g}:seg` }); }
      if (f.dims_.visible) for (let k = 0; k < f.dimSegs.length; k += 6) { const s3 = f.dimSegs, A = P3(f, s3[k], s3[k + 1]), B = P3(f, s3[k + 3], s3[k + 4]); D.lines.push({ x1: A[0], y1: A[1], x2: B[0], y2: B[1], tag: `${g}:dim` }); }
      f.fills.forEach((o) => { if (!o.visible || f.real >= 0.5) return; const fc = o.userData, A = P3(f, U(f, fc.cx - fc.r), V(f, fc.cy - fc.r)), B = P3(f, U(f, fc.cx + fc.r), V(f, fc.cy + fc.r));
        D.shapes.push({ x: Math.min(A[0], B[0]), y: Math.min(A[1], B[1]), w: Math.abs(B[0] - A[0]), h: Math.abs(B[1] - A[1]), tag: `${g}:fill` }); });
      f.labels.forEach((m, k) => {
        if (!m.visible || m.material.opacity < 0.05) return;
        const l = m.userData.l, b = inkBox(l);
        const quad = [[b.x0, b.t], [b.x1, b.t], [b.x1, b.b], [b.x0, b.b]].map(([x, y]) => P3(f, U(f, x), V(f, y)).slice(0, 2)), xs2 = quad.map((p) => p[0]), ys2 = quad.map((p) => p[1]);
        const sz = Math.abs(P3(f, U(f, b.x0), V(f, l.y))[1] - P3(f, U(f, b.x0), V(f, l.y - l.size))[1]);
        D.texts.push({ x: Math.min(...xs2), y: Math.min(...ys2), w: Math.max(...xs2) - Math.min(...xs2), h: Math.max(...ys2) - Math.min(...ys2), quad, t: l.t, tag: `${g}:t${k}`, size: l.size, screenSize: sz / ctx.gu });
      });
      if (nearer.length) {
        // its lines: only the stretches outside every nearer (opaque) frame
        const ls = D.lines.splice(L0);
        ls.forEach((l) => {
          const ts = [0, 1], dx = l.x2 - l.x1, dy = l.y2 - l.y1;
          for (const q of nearer) for (let k2 = 0; k2 < 4; k2++) { const p = q[k2], n2 = q[(k2 + 1) % 4], ex = n2[0] - p[0], ey = n2[1] - p[1], den = dx * ey - dy * ex;
            if (Math.abs(den) < 1e-9) continue; const t = ((p[0] - l.x1) * ey - (p[1] - l.y1) * ex) / den, u2 = ((p[0] - l.x1) * dy - (p[1] - l.y1) * dx) / den; if (t > 0 && t < 1 && u2 >= 0 && u2 <= 1) ts.push(t); }
          ts.sort((a2, b2) => a2 - b2);
          for (let k2 = 0; k2 + 1 < ts.length; k2++) { const a2 = ts[k2], b2 = ts[k2 + 1]; if (b2 - a2 < 1e-5) continue; const m = (a2 + b2) / 2;
            if (!hidden(l.x1 + dx * m, l.y1 + dy * m)) D.lines.push({ ...l, x1: l.x1 + dx * a2, y1: l.y1 + dy * a2, x2: l.x1 + dx * b2, y2: l.y1 + dy * b2 }); }
        });
        const ss = D.shapes.splice(S0); ss.forEach((sh) => { const q = sh.quad || [[sh.x, sh.y], [sh.x + sh.w, sh.y], [sh.x + sh.w, sh.y + sh.h], [sh.x, sh.y + sh.h]]; if (!q.some((p) => hidden(p[0], p[1])) && !nearer.some((nq) => nq.some((p) => inQuad(q, p[0], p[1])))) D.shapes.push(sh); });
        const ts = D.texts.splice(T0); ts.forEach((t2) => { if (!hidden(t2.x + t2.w / 2, t2.y + t2.h / 2)) D.texts.push(t2); });
      }
    });
    // the caption band is opaque: lines under it are cut, shapes and words under it hidden
    if (out.band) {
      const r = ctx.bandR, inR = (x, y) => x > r.l && x < r.r && y > r.t && y < r.b;
      const ls = D.lines; D.lines = [];
      ls.forEach((l) => cut2D([l.x1, l.y1, 0], [l.x2, l.y2, 0], [r]).forEach(([a, b]) => D.lines.push({ ...l, x1: a[0], y1: a[1], x2: b[0], y2: b[1] })));
      D.shapes = D.shapes.filter((s) => s.x + s.w <= r.l || s.x >= r.r || s.y + s.h <= r.t || s.y >= r.b);
      D.texts = D.texts.filter((t2) => !inR(t2.x + t2.w / 2, t2.y + t2.h / 2));
    }
    return D;
  }

  /** draw every frame once, whole, so its buffers and textures reach the GPU now and not mid-walk */
  function warm(q = 0.5) {
    render(q);
    frames.forEach((f) => { f.pivot.visible = true; f.drawing.visible = true; f.drawing.geometry.instanceCount = f.d.segs.length; f.labels.forEach((m) => { m.visible = true; }); f.fills.forEach((o) => { o.visible = true; }); f.wshadow.visible = true; });
    strip.visible = true; lock.visible = !!doorLock; fixtures.forEach((g) => { g.visible = true; });
    try { renderer.compile(scene, camera); renderer.compile(lockScene, camera); } catch (e) {}
    renderer.render(scene, camera);
    if (doorLock) render(lerp(BEAT1[0], BEAT1[1], 0.75));   // beat 1 inside the keyway, once (its lights, fog and room light reach the GPU now)
    if (doorLock) render(lerp(BEAT2[0], BEAT2[1], 0.8));    // beat 2 mid-wave, once (the room's copies and the key reach the GPU now)
    if (doorLock) { render(lerp(BEAT4[0], BEAT4[1], 0.4)); render(lerp(BEAT4[0], BEAT4[1], 0.76)); }   // beat 4 mid-wipe, X-ray to matte and matte to brass (its looks' buffers reach the GPU now)
    if (doorLock) render(lerp(JOIN.fade[0], JOIN.fade[1], 0.5));   // the join's dissolve, once (page 4's X-ray lock and the blue reach the GPU now)
    render(q);
  }
  /** reduced motion: one still picture of the dressed hall, lit, every frame open, seen from its mouth (a JPEG) */
  async function still(w, h, opts = {}) {
    await load();
    layout(w, h, { strip: 0, noTitleblock: true, ...opts });
    stillMode = true; render(WALK[0]); const url = canvas.toDataURL('image/jpeg', 0.9); stillMode = false;
    return url;
  }
  /** reduced motion (beat 1): the lock's face filling the room, still (a JPEG); null without the lock */
  async function faceStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!doorLock) return null;
    layout(w, h, { strip: 0, noTitleblock: true, ...opts });
    render(lerp(BEAT1[0], BEAT1[1], B1.fill)); const url = canvas.toDataURL('image/jpeg', 0.9);
    return url;
  }
  /** reduced motion (beat 2): the room of locks while the camera holds after the pull-back, every copy in (the headline's
   *  moment: B3's p 0.50), a JPEG; null without the lock */
  async function roomStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!doorLock) return null;
    layout(w, h, { strip: 0, noTitleblock: true, ...opts });
    render(lerp(BEAT2[0], BEAT2[1], B2.back + (1 - B2.back) * (0.5 - B2.a) / (B2.b - B2.a))); const url = canvas.toDataURL('image/jpeg', 0.9);
    return url;
  }
  /** reduced motion (beat 3): the one lock, centred, the key in it (beat 3's last frame), a JPEG; null without the lock */
  async function oneStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!doorLock) return null;
    layout(w, h, { strip: 0, noTitleblock: true, ...opts });
    render(BEAT3[1]); const url = canvas.toDataURL('image/jpeg', 0.9);
    return url;
  }
  /** reduced motion (beat 4): a look's still (x, m or b) at its hold, every label in, as a JPEG, with its labels' places
   *  and widths in the picture (CSS px) so the page sets the words over it as real text; null without the lock */
  async function lookStill(k, w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!doorLock) return null;
    const hid = top.hidden, vis = top.style.visibility, disp = top.style.display;
    top.hidden = false; top.style.display = 'block'; top.style.visibility = 'hidden';   // (laid out to be measured, never painted: restored before this task ends; reduced motion hides it)
    try {
      b4.noCap = true;
      layout(w, h, { strip: 0, noTitleblock: true, ...opts });
      render(lerp(BEAT4[0], BEAT4[1], B4.still[k])); const url = canvas.toDataURL('image/jpeg', 0.9);
      const labels = k === 'b' ? [] : b4.looks[k].items.map((it) => ({ i: it.i, x: it.x, top: it.top, w: it.w, left: !it.right }));
      return { url, labels };
    } finally {
      b4.noCap = false; b4.key = ''; leave4(); top.hidden = hid; top.style.visibility = vis; top.style.display = disp;
    }
  }
  /** reduced motion (beat 5): the shut lock in brass, the key out of it (beat 5's last frame), a JPEG; null without the
   *  lock. "Locked." is set over it in the flow by the page (real text) */
  async function lockedStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!doorLock) return null;
    const hid = top.hidden, vis = top.style.visibility, disp = top.style.display;
    top.hidden = false; top.style.display = 'block'; top.style.visibility = 'hidden';   // (laid out to be measured, never painted, as lookStill)
    try {
      b4.noCap = true;
      layout(w, h, { strip: 0, noTitleblock: true, ...opts });
      render(BEAT5[1]); return canvas.toDataURL('image/jpeg', 0.9);
    } finally {
      b4.noCap = false; b4.key = ''; leave5(); leave4(); top.hidden = hid; top.style.visibility = vis; top.style.display = disp;
    }
  }
  function reset() {}
  return { layout, render, load, warm, still, faceStill, roomStill, oneStill, lookStill, lockedStill, reset, beat4: () => (out ? out.beat4 : null), beat5: () => (out ? out.beat5 : null), b5: () => ({ ...b5, onLayout: undefined }), b5Share, onB5: (fn) => { b5.onLayout = fn; }, b4frame: () => (b4.frame ? { ...b4.frame } : null), beat3: () => (out ? out.beat3 : null), chaosSum: () => (b3.ready ? chaosSum() : null), foldNow: () => (room.O ? new THREE.Euler().setFromQuaternion(room.O.quaternion).x / 0.9 : null), theme, loadPhones, loadLock, drawn, readability, look: LOOK.id, stops: STOPS,
    closeAt: () => (ctx.lay ? ctx.lay.map((l) => qAtD(l, l.Dc) * DIVE) : null), openAt: () => (ctx.lay ? ctx.lay.map((l) => qAtD(l, l.Dread) * DIVE) : null),
    phones: () => phones.state, frames: () => frames, lay: () => ctx.lay, P: () => ctx.P, L: () => ctx.L, K: () => ctx.K, hall: () => ({ W: ctx.W, H: ctx.H, P: ctx.P, K: ctx.K, X: ctx.X, L: ctx.L, z0: ctx.z0, zEnd: ctx.zEnd, Dend: ctx.Dend / ctx.K, portrait: ctx.portrait, band: ctx.bandR, eye: ctx.E, limits: ctx.limits }),
    band: () => ({ i: bandOn, op: bandOp, rect: ctx.bandR }),
    brass: () => brass, doorLock: () => doorLock, yaw: () => phones.yaw, yaws: () => phones.yaws.slice(), seqAt: (e) => { ctx.seqHold = e; render(ctx.lastQ, true); }, seq: () => ({ e: ctx.seqHold !== null ? ctx.seqHold : ctx.showE, lift: phones.lift, liftF: phones.liftF, real: f5 ? f5.real : 0 }), show: SHOW, frameStill,
    door: () => ({ lockState: door.lockState, Dend: ctx.Dend, zEnd: ctx.zEnd }), pushLen: () => ctx.pushLen, beat1: () => (out ? out.beat1 : null), beat2: () => (out ? out.beat2 : null), room: () => ({ copies: room.cells.length, tris: room.tris, visible: !!(room.O && room.O.visible) }), lockScene: () => lockScene, p4Frame: () => ({ P: ctx.P4l, D: ctx.D4 }), camera: () => camera, renderer: () => renderer, lockParts: () => lockParts, onBeat: (fn) => { onAgain = fn; } };
}
