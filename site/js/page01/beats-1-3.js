// The security page's beats 1 to 3 and the door's lock (6 Dec, technical run piece 3: dive.js split), moved out of
// dive.js as they were: the lab's own pieces for beat 1 (the key's profile, the pins), and two builders that createDive
// (dive.js) calls where their code used to stand, so everything is built in the same order: lockSetup (the lock's
// scene, its materials and lights, beat 1's looks) and beats1to3 (the lock's loading, then beat 1 the push, beat 2
// the room of locks, beat 3 fly home). As in hall.js, they share the dive's state through ctx (dive-state.js):
// mutable values are always read and written as ctx.NAME, fixed references are taken from ctx at the top of each
// builder, and calls back into dive.js (render) and into beat 4 (buildB4, b4: beats-4-5.js) go through ctx at call time.
// Piece 4: beat 2's headline (roomHeadHTML) moved here from dive.js, with this file's own alias of the words (SW).
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadLockParts, FACE } from '../page03/lock3d.js';
import { SECURITY_WORDS } from './security-words.js';
import { clamp, span, ease, easeSine, lerp, HALL, B1, B2, B3, BEAT5 } from './dive-shared.js';
import { sound } from '../engine/sound.js';
import { haptics } from '../engine/haptics.js';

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

// Lock copy (First-Principles Problem Solving, single source of truth in security-words.js)
const SW = SECURITY_WORDS;
const bandMarkup = (tag, title, sub, attrs = '') =>
  `<div class="dive__band${attrs ? '' : ' dive__band--static'}"${attrs}><p class="dive__band-k mono">${tag}</p><p class="dive__band-t display">${title}</p><p class="dive__band-s">${sub}</p></div>`;
/** Reduced-motion static architectural caption for Beat 1-2 (Door / Lock Entry) */
export const roomHeadHTML = () => bandMarkup(SW.entry.tag, SW.entry.title, SW.entry.sub);
/** Reduced-motion static architectural caption for Beat 3 (Exploded Components) */
export const breakdownHTML = () => bandMarkup(SW.breakdown.tag, SW.breakdown.title, SW.breakdown.sub);
/** Unified razor-sharp architectural caption bands for the DOOR threshold and all 5 3D Lock beats */
export const lockBandsHTML = () => `<div class="dive__lock-bands">${[
  ['door', SW.door.tag, SW.door.title, SW.door.sub, ' dive__lband--door'],
  ['entry', SW.entry.tag, SW.entry.title, SW.entry.sub, ''],
  ['breakdown', SW.breakdown.tag, SW.breakdown.title, SW.breakdown.sub, ''],
  ['x', SW.looks.x.e, SW.looks.x.l, SW.looks.x.s, ''],
  ['m', SW.looks.m.e, SW.looks.m.l, SW.looks.m.s, ''],
  ['b', SW.looks.b.e, SW.looks.b.l, SW.looks.b.s, ''],
].map(([k, tag, title, sub, extra]) =>
  `<div class="dive__band dive__lband${extra}" data-lband="${k}"><div class="dive__band-top"><p class="dive__band-k mono">${tag}</p><span class="dive__band-fig mono"></span></div><p class="dive__band-t display">${title}</p><p class="dive__band-s">${sub}</p></div>`
).join('')}</div>`;

/** Lightweight procedural 512x512 horological multi-pass satin lathe & directional micro-wear roughnessMap
 *  (generated once in memory, anisotropy <= 4, strictly zero bumpMap derivatives).
 *  Values span [142..252] (~0.56..0.99) so multiplying against roughness ~0.36 yields crisp satin brass
 *  in the 0.20..0.36 range where studio_small_09_1k.hdr specular ribbons catch lock chamfers & bevels. */
let cachedBrushed = null;
export function getBrushedMap(aniso = 4) {
  if (cachedBrushed) return cachedBrushed;
  const N = 512, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(202,202,202)';
  g.fillRect(0, 0, N, N);
  let seed = 0x51A7B3D1;
  const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // Pass 1: Periodic satin lathe harmonic bands across Y (seamless mod 512)
  const TAU = Math.PI * 2;
  for (let y = 0; y < N; y++) {
    const phi = (y / N) * TAU;
    const lathe = Math.sin(phi * 11) * 5.5 + Math.sin(phi * 29 + 1.2) * 3.5 + Math.cos(phi * 64 + 0.4) * 2.5;
    const v = Math.max(150, Math.min(246, Math.round(202 + lathe + (rnd() - 0.5) * 8)));
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(0, y, N, 1);
  }
  // Pass 2: Subtle directional micro-wear & satin burnish modulation (wrapped seamlessly across tile edges)
  for (let i = 0; i < 36; i++) {
    const cx = rnd() * N, cy = rnd() * N, rx = 36 + rnd() * 78, ry = 10 + rnd() * 26;
    const darker = rnd() > 0.48;
    const v = darker ? 152 : 244, a = 0.06 + rnd() * 0.06;
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      const px = cx + ox, py = cy + oy;
      if (px + rx < 0 || px - rx > N || py + ry < 0 || py - ry > N) continue;
      g.save(); g.translate(px, py); g.scale(rx, ry);
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      rg.addColorStop(0, `rgba(${v},${v},${v},${a.toFixed(3)})`);
      rg.addColorStop(1, `rgba(${v},${v},${v},0)`);
      g.fillStyle = rg; g.fillRect(-1, -1, 2, 2); g.restore();
    }
  }
  // Pass 3: Fine tileable directional satin lathe filaments (wrapped seamlessly across X = 0..512)
  for (let i = 0; i < 2800; i++) {
    const x = rnd() * N, y = Math.floor(rnd() * N), len = 36 + rnd() * 240;
    const v = Math.round(146 + rnd() * 104), a = 0.12 + rnd() * 0.26;
    g.fillStyle = `rgba(${v},${v},${v},${a.toFixed(3)})`;
    if (x + len <= N) g.fillRect(x, y, len, 1);
    else { g.fillRect(x, y, N - x, 1); g.fillRect(0, y, x + len - N, 1); }
  }
  // Pass 4: Crisp high-frequency micro-machined bevel glints
  for (let i = 0; i < 1800; i++) {
    const x = rnd() * N, y = Math.floor(rnd() * N), len = 6 + rnd() * 34;
    const v = rnd() > 0.46 ? 250 : 144, a = 0.14 + rnd() * 0.16;
    g.fillStyle = `rgba(${v},${v},${v},${a.toFixed(3)})`;
    if (x + len <= N) g.fillRect(x, y, len, 1);
    else { g.fillRect(x, y, N - x, 1); g.fillRect(0, y, x + len - N, 1); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(4, aniso || 4);
  tex.needsUpdate = true;
  cachedBrushed = tex;
  return tex;
}

/** Triplanar box-projected UVs in lock millimetres (1 grain tile per 48 mm) for non-indexed creased lock meshes,
 *  so directional brushed grain flows distortion-free across faces, chamfers, plug cylinders, and key blades. */
function addMachinedUVs(geo, scale = 1 / 48) {
  const pos = geo.attributes.position, norm = geo.attributes.normal;
  if (!pos || !norm) return geo;
  const count = pos.count, uv = new Float32Array(count * 2);
  for (let i = 0; i < count; i += 3) {
    const nx = Math.abs(norm.getX(i) + norm.getX(i + 1) + norm.getX(i + 2));
    const ny = Math.abs(norm.getY(i) + norm.getY(i + 1) + norm.getY(i + 2));
    const nz = Math.abs(norm.getZ(i) + norm.getZ(i + 1) + norm.getZ(i + 2));
    for (let j = 0; j < 3; j++) {
      const k = i + j, x = pos.getX(k), y = pos.getY(k), z = pos.getZ(k);
      if (nz >= nx && nz >= ny) { uv[k * 2] = x * scale; uv[k * 2 + 1] = y * scale; }
      else if (nx >= ny && nx >= nz) { uv[k * 2] = z * scale; uv[k * 2 + 1] = y * scale; }
      else { uv[k * 2] = x * scale; uv[k * 2 + 1] = z * scale; }
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

/** the door's lock: its own scene, machined brushed brass & steel materials, lights (createDive, after hallway surfaces) */
export function lockSetup(ctx) {
  const lockScene = new THREE.Scene();
  const lock = new THREE.Group(); lockScene.add(lock);
  lock.renderOrder = 1;
  const brushed = getBrushedMap(ctx.ANISO);
  ctx.brushedMap = brushed;
  // Machined satin brushed brass calibrated against studio_small_09_1k.hdr (multi-pass satin lathe roughnessMap, effective 0.20..0.36;
  // roughnessMap-only avoids expensive per-pixel dFdx/dFdy bumpMap derivatives on mobile & iGPU fill-rate).
  const brass = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#CCA969'),
    metalness: 0.92,
    roughness: 0.36,
    roughnessMap: brushed,
    envMapIntensity: 0.95,
    transparent: true,
    opacity: 0,
  });
  brass.envMapRotation.set(0, 1.5 * Math.PI, 0);   // turned so the face catches the studio's soft boxes (straight on, it reflects their dark side)
  // Door brushed brass blending into Beat 1–3 interior satin brass, brushed steel, and anodized obsidian drivers
  const LOOK_DOOR = { color: new THREE.Color('#CCA969'), metal: 0.92, rough: 0.36 };
  const LOOK_IN = {
    brass: { color: new THREE.Color('#BC9856'), metal: 0.90, rough: 0.42 },
    steel: { color: new THREE.Color('#C4C8CE'), metal: 0.92, rough: 0.34 },
    dark: { color: new THREE.Color('#383C42'), metal: 0.85, rough: 0.44 },
  };
  const steel = brass.clone();
  const dark = brass.clone();
  const mats = { brass, steel, dark };
  const MAT_OF = (n) => (n === 'clip' || n === 'key' ? 'steel' : n.startsWith('drv') ? 'dark' : 'brass');   // as the lab's manifest
  lockScene.fog = new THREE.Fog(0x0A0B0D, 1e12, 2e12);   // Anodized Carbon #0A0B0D (off until Beat 1 reaches the keyhole)
  const lamp = new THREE.PointLight(0xfff1dc, 0, 0, 1); lockScene.add(lamp);            // a headlamp: we carry the light in
  const rim = new THREE.DirectionalLight(0xffe7c2, 0); rim.position.set(-1, 1.5, 0.6); lockScene.add(rim);
  // beat 2 (28 Nov): lab B3's sky light (opt-b.js: a hemisphere light over the whole room); always in the scene, at 0 until
  // beat 2, so the lock's shaders never change their light count (no recompile on the way in)
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x0a0b0d, 0); lockScene.add(hemi);
  const ENV_ROOM = 2.6;   // the room light's intensity that matches the studio light's at the swap (measured on the laptop: 79 vs 75-79 grey)
  const b1 = { U: 55, profile: null, keyH: null, pins: [], drivers: [], look: -1, pinHit: 0 };   // U: mm per unit of the lab's world
  return { lockScene, lock, brass, LOOK_DOOR, LOOK_IN, mats, MAT_OF, lamp, rim, hemi, ENV_ROOM, b1 };
}

/** the lock's loading (loadLock), beats 1 to 3 (createDive, after the join's scene) */
export function beats1to3(ctx) {
  const { base, renderer, dpr, scene, camera, lineMats, V3, lockScene, lock, LOOK_DOOR, LOOK_IN, mats, MAT_OF, lamp, rim, hemi, ENV_ROOM, b1, proj, xHolder } = ctx;
  const door = { lockState: 'idle' };
  /** the real "Cutaway Lock" (lock3d.js): in brass on the door, and in X-ray for the join into page 4 */
  let lockP = null;
  function loadLock(b = base) { return lockP || (lockP = loadLock_(b)); }
  async function loadLock_(b) {
    if (door.lockState !== 'idle') return; door.lockState = 'loading';
    try {
      ctx.lockParts = await loadLockParts(b);
      if (!ctx.lockParts) { door.lockState = 'missing'; return; }
      // Beat 1–5 real Cutaway Lock: solid creased meshes with triplanar machined UVs for procedural brushed grain.
      // (Obsolete page-4 blue X-ray copy ctx.xLock retired.)
      ctx.doorLock = ctx.lockParts.build({ inside: true, solidInside: true });
      ctx.doorLock.root.traverse((o) => { if (o.isLineSegments2) o.visible = false; });
      ctx.doorLock.solids.forEach((m) => { m.geometry = addMachinedUVs(toCreasedNormals(m.geometry, Math.PI / 5)); m.material = mats[MAT_OF(m.userData.part)]; m.renderOrder = 1; });
      ctx.doorLock.setFaceHeight(HALL.door.lock.face);
      b1.keyH = ctx.doorLock.groups.key; b1.keyH.removeFromParent();
      b1.pins = ctx.doorLock.groups.pins; b1.drivers = ctx.doorLock.groups.drivers;
      const kp = ctx.lockParts.by.key, kg = new THREE.BufferGeometry();
      kg.setAttribute('position', new THREE.BufferAttribute(kp.pos, 3)); kg.setIndex(new THREE.BufferAttribute(kp.idx, 1));
      b1.profile = keyProfile(kg, LOCK_TO_MODEL);
      // the lab's world unit (its kit scales the whole lock to 2 units across its largest side): the demo's fog, near
      // plane and headlamp are given in it
      { const bx = new THREE.Box3(), v = new THREE.Vector3(); ctx.lockParts.parts.forEach((pt) => { for (let i = 0; i < pt.pos.length; i += 3) bx.expandByPoint(v.fromArray(pt.pos, i)); });
        const sz = bx.getSize(v); b1.U = Math.max(sz.x, sz.y, sz.z) / 2; bx.getCenter(room.c); }
      lock.add(ctx.doorLock.root);
      buildRoom();
      setLock(260);
      await new Promise((r) => setTimeout(r, 0));   // yield after geometry build so main thread stays responsive
      // Async shader compile so startup and hallway entry never freeze on 5+ synchronous compiles.
      // State overrides (room visibility, key attachment, toneMapping) are restored immediately after compileAsync enqueues programs.
      const compileOne = (sc, cam, setup, restore) => {
        try {
          setup?.();
          const p = renderer.compileAsync ? renderer.compileAsync(sc, cam) : Promise.resolve(renderer.compile(sc, cam));
          restore?.();
          return Promise.resolve(p).catch(() => {});
        } catch (e) { restore?.(); return Promise.resolve(); }
      };
      await compileOne(scene, camera);
      await compileOne(lockScene, camera,
        () => { room.O.visible = true; if (b1.keyH && !b1.keyH.parent) ctx.doorLock.body.add(b1.keyH); },
        () => { room.O.visible = false; if (b1.keyH && b1.keyH.parent) b1.keyH.removeFromParent(); });
      // beat 4's three looks and its overlay: built and compiled asynchronously under the tone mapping each draws with
      try {
        if (!ctx.b4.ready) ctx.buildB4();
        const tm = renderer.toneMapping;
        await compileOne(ctx.b4.scenes.x, camera, () => { renderer.toneMapping = THREE.NoToneMapping; }, () => { renderer.toneMapping = tm; });
        await compileOne(ctx.b4.scenes.m, camera, () => { renderer.toneMapping = THREE.NoToneMapping; }, () => { renderer.toneMapping = tm; });
        await compileOne(ctx.b4.ov.scene, ctx.b4.ov.cam,
          () => { renderer.toneMapping = THREE.NoToneMapping; ctx.b4.ov.dots.forEach((d) => { d.visible = true; }); ctx.b4.ov.lead.visible = true; ctx.b4.ov.wipe.visible = true; },
          () => { renderer.toneMapping = tm; ctx.b4.ov.dots.forEach((d) => { d.visible = false; }); ctx.b4.ov.lead.visible = false; ctx.b4.ov.wipe.visible = false; });
        await compileOne(ctx.b4.scenes.b, camera, () => { renderer.toneMapping = THREE.ACESFilmicToneMapping; }, () => { renderer.toneMapping = tm; });
      } catch (e) { console.warn('[dive] beat 4', e); }
      door.lockState = 'ready';
      // beat 5 laid out now (how far the key must come out, where "Locked." stands), so the tests' stops are right from
      // the start: one frame of it drawn, then back to where the visitor is, in the same task (only the second is shown)
      { const q0 = ctx.lastQ, prevS = ctx.silent; ctx.silent = true; try { ctx.render(lerp(BEAT5[0], BEAT5[1], 0.5)); } catch (e) { console.warn('[dive] beat 5', e); } ctx.silent = prevS; ctx.lastQ = q0; }
      ctx.render(ctx.lastQ, true);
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
  const MM = (x, y, z, out = V3()) => out.set(-x, z, y).applyMatrix4(ctx.doorLock.body.matrixWorld);
  /** the key in the lock (27 Nov: opt-b.js setLock, its pins riding the key; the plug's turn is beat 5's): off = mm the
   *  key's tip sits out of the lock. Each key pin's foot: on the real key's profile + PIN_LIFT where the key is under it
   *  (never lower than its rest), else at rest, PIN_REST; its driver rides on it. Positions are offsets from the
   *  modelled place (model z = lock y); pages 3 and 4 build their own lock and never call this. */
  function setLock(off, turn = 0) {
    // 28 Nov (beat 2): turn 0..1 = the plug 0..90 degrees, as opt-b.js setLock (about the plug's axis, model +y = lock +z,
    // by -turn x 90 degrees); the plug, the key and the key pins turn together, the drivers stay in the housing
    const th = -turn * Math.PI / 2, ct = Math.cos(th), sn = Math.sin(th);
    if (b1.keyH) { b1.keyH.position.set(0, 0, off); b1.keyH.rotation.z = th; }   // along the keyway (model y = lock z)
    if (ctx.doorLock) ctx.doorLock.groups.plug.rotation.z = th;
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
      const env = inside > 0.5 && ctx.roomEnv ? ctx.roomEnv : ctx.studioEnv; if (env && m.envMap !== env) m.envMap = env;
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
      fcV.set(x, y, 0).applyMatrix4(ctx.doorLock.body.matrixWorld).applyMatrix4(camera.matrixWorldInverse); if (fcV.z > -camera.near) return false;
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
    // Hook 5: 5-bit pinHit mask firing 5 sequential clicks as each pin hits shear line + live shear readout
    if (p < P2) {
      b1.pinHit = 0;
      ctx.setLockFig?.('entry', 'KEYWAY · APPROACH');
    } else {
      let liftedCount = 0;
      for (let i = 0; i < PIN_Y.length; i++) {
        const bit = 1 << i;
        const hit = off <= PIN_Y[i] + 78;
        if (hit) liftedCount++;
        if (hit && !(b1.pinHit & bit)) { b1.pinHit |= bit; if (!ctx.silent) { sound.tick(); haptics.tick(10); } }
        else if (!hit && (b1.pinHit & bit)) { b1.pinHit &= ~bit; }
      }
      ctx.setLockFig?.('entry', `SHEAR +2.20 MM · PIN 0${liftedCount}/05`);
    }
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
  /** Indexed LOD solid mesh for the 74 instanced room copies (~80% fewer tris, ~96% fewer verts than un-indexed creased
   *  solids; lock-parts.bin's p.lod stores wireframe edge segments, not triangles, and is empty for key). */
  function lodMesh(part, cell = 2.0) {
    const { pos, idx } = part, nV = pos.length / 3;
    const map = new Map(), sum = [], cnt = [], vmap = new Uint32Array(nV);
    for (let i = 0; i < nV; i++) {
      const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
      const k = `${Math.round(x / cell)},${Math.round(y / cell)},${Math.round(z / cell)}`;
      let id = map.get(k);
      if (id === undefined) { id = map.size; map.set(k, id); sum.push(x, y, z); cnt.push(1); }
      else { sum[id * 3] += x; sum[id * 3 + 1] += y; sum[id * 3 + 2] += z; cnt[id]++; }
      vmap[i] = id;
    }
    const np = new Float32Array(cnt.length * 3);
    for (let i = 0; i < cnt.length; i++) { np[i * 3] = sum[i * 3] / cnt[i]; np[i * 3 + 1] = sum[i * 3 + 1] / cnt[i]; np[i * 3 + 2] = sum[i * 3 + 2] / cnt[i]; }
    const outIdx = [];
    for (let i = 0; i < idx.length; i += 3) {
      const a = vmap[idx[i]], b = vmap[idx[i + 1]], c = vmap[idx[i + 2]];
      if (a !== b && b !== c && a !== c) outIdx.push(a, b, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(np, 3));
    g.setIndex(outIdx.length > 65535 ? new THREE.Uint32BufferAttribute(outIdx, 1) : new THREE.Uint16BufferAttribute(outIdx, 1));
    g.computeVertexNormals();
    g.computeBoundingBox();
    return g;
  }
  function buildRoom() {
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) for (let k = -2; k <= 2; k++) if (i || j || k) room.cells.push([i, j, k]);
    room.O = new THREE.Group(); room.O.position.copy(room.c); room.O.visible = false; ctx.doorLock.body.add(room.O);
    const cheap = { brass: new THREE.MeshLambertMaterial({ color: 0xB5945B, flatShading: true }), steel: new THREE.MeshLambertMaterial({ color: 0x9FA3A8, flatShading: true }) };
    room.inst = ['housing', 'plug', 'cap', 'key'].map((id) => {
      const part = ctx.lockParts.by[id];
      const geo = part ? lodMesh(part) : ctx.doorLock.solids.find((m) => m.userData.part === id).geometry;
      const im = new THREE.InstancedMesh(geo, cheap[MAT_OF(id)] || cheap.steel, room.cells.length);
      im.frustumCulled = false; room.O.add(im);
      // (28 Nov, beat 3: each piece darkens into the dark as it drifts away from the lock; white, so no change, until then.
      // Set here, before the first compile, so the shader never changes mid-scroll)
      im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room.cells.length * 3).fill(1), 3);
      room.tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3 * room.cells.length;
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
    if (b1.keyH && !b1.keyH.parent) ctx.doorLock.body.add(b1.keyH);    // the key is in now: you were the key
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
    // Hook 6: Beat 2 plug 90.0 deg unlock latch + live telemetry figure
    if (turn >= 0.99 && !room.b2Latched) {
      room.b2Latched = true;
      if (!ctx.silent) { sound.latch(); haptics.click(); }
    } else if (turn < 0.85 && room.b2Latched) {
      room.b2Latched = false;
    }
    ctx.setLockFig?.('entry', `PLUG ${(turn * 90).toFixed(1)}° · 74 INSTANCES`);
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
    b3.parts = ctx.doorLock.solids.map((m) => {
      const name = m.userData.part, r = rng(77 + DEMO_IDX(name) * 13);
      const off = randDir(r).multiplyScalar(1.3 + r() * 1.6), axis = randDir(r), ang = 2 + r() * 2.5;
      m.geometry.computeBoundingBox();
      const turned = name === 'plug' || name === 'key' || name.startsWith('pin');   // in the demo these ride the plug's turned frame
      return { m, name, order: MAN_ORDER(name), off, axis, ang, gc: m.geometry.boundingBox.getCenter(V3()), turned, out: false };
    });
    b3.lockBox = new THREE.Box3(); ctx.doorLock.solids.forEach((m) => b3.lockBox.union(m.geometry.boundingBox));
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
    const botLim = Math.min(ctx.lastTb, ctx.lockBandR ? ctx.lockBandR.t : ctx.lastTb);
    const key = `${ctx.W}x${ctx.H}:${ctx.lastStrip}:${Math.round(botLim)}:${ctx.gu}`;
    if (b3.key === key) return b3.A;
    const c = room.c, { yaw, pitch } = A_FRAME;
    const dir = V3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    const vy = Math.max(0.2, Math.min(ctx.H / 2 - ctx.lastStrip - ctx.gu, botLim - ctx.gu - ctx.H / 2) / (ctx.H / 2)), vx = (ctx.W / 2 - ctx.gu) / (ctx.W / 2);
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
    const mmW = HALL.door.lock.face * ctx.K / FACE.h, U = b1.U * mmW, body = ctx.doorLock.body, c = room.c, step = room.step;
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
    // Hook 7: Beat 3 reassembly manifest tier snaps (0..6) + 15/15 final latch + live figure
    if (p < B3.build) {
      b3.tierMask = 0;
      b3.allLatched = false;
      ctx.setLockFig?.('breakdown', `PARTS ${home} / ${b3.parts.length} · EXPOSED`);
    } else {
      let mask = b3.tierMask || 0;
      for (let ord = 0; ord <= 6; ord++) {
        const bit = 1 << ord;
        const done = span(p, B3.build + ord * bStep, B3.build + ord * bStep + B3.dur) >= 0.99;
        if (done && !(mask & bit)) { mask |= bit; if (!ctx.silent) { sound.tick(); haptics.tick(10); } }
        else if (!done && (mask & bit)) { mask &= ~bit; }
      }
      b3.tierMask = mask;
      if (home === b3.parts.length && !b3.allLatched) {
        b3.allLatched = true;
        if (!ctx.silent) { sound.latch(); haptics.click(); }
      } else if (home < b3.parts.length) {
        b3.allLatched = false;
      }
      ctx.setLockFig?.('breakdown', `PARTS ${home} / ${b3.parts.length} · ${home === b3.parts.length ? 'SEATED' : 'ASSEMBLY'}`);
    }
    const step3 = p < B3.square ? 'square' : p < B3.burst[0] ? 'fly' : p < B3.build ? 'chaos' : home < b3.parts.length ? 'build' : 'one';
    return { beat: 3, p: +p.toFixed(4), step: step3, hall: false, head: false, fold: +fold.toFixed(6), fov: +camera.fov.toFixed(2), landed, home, object: home === b3.parts.length && p >= 0.999, roomDrawn: shown > 0,
      dA: +(A.dA / FACE.h).toFixed(3), dWide: +(A.dWide / A.dA).toFixed(2), fog: [+(fogNear / U).toFixed(2), +(fogFar / U).toFixed(2)] };
  }
  /** the one real lock's box on the screen (its 15 parts, not the room) */
  function oneBox(noKey = false) {
    const bx = new THREE.Box3(), tmp = new THREE.Box3();
    ctx.doorLock.solids.forEach((m) => {
      if (!m.parent || m.parent.visible === false || (noKey && m.parent === b1.keyH)) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      bx.union(tmp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    });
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
    ctx.doorLock.solids.forEach((mm) => { mm.updateMatrixWorld(); mm.matrixWorld.elements.forEach((x) => { sum += x * w; w = w * 1.000003 + 1e-6; }); });
    return sum;
  }
  return { door, loadLock, setLock, restLock, beat1, room, beat2, A_FRAME, b3, prepB3, aFrame, restoreParts, beat3, oneBox, chaosSum };
}
