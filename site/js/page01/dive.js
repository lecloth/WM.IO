// Page 2's dive: the hallway (hall.js) and, straight on from it, the security page's beats (this file). 6 Dec, technical
// run piece 2 (dive.js split): the hallway's own parts moved to hall.js, the pieces both use to dive-shared.js, the
// shared mutable state to dive-state.js (one object, ctx); this file stays the public face (it re-exports every name
// it exported before) and holds the beats, the door's lock, the join, layout and the conductor (render).
// Piece 3: the door's lock (its set-up and loading) and beats 1 to 3 moved to beats-1-3.js, the same way.
// Piece 4: beats 4 and 5 and the join moved to beats-4-5.js (beat 2's headline to beats-1-3.js); this file is now the
// conductor: the stage, ctx, the builder calls, load, layout, sizeHall, render, drawn, warm, the stills and the API.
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
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FRAMES, PHONE_PAIR } from './corridor-drawings.js';
import { LOOKS, HALL as LOOK_ID } from './hall-looks.js';
import { grid } from '../engine/grid.js';
import { sound } from '../engine/sound.js';
import { haptics } from '../engine/haptics.js';
import { studio, studioRestore } from '../phones/studio.js';
import { shadowsIn } from '../phones/shadows.js';
import { guard, swapTexture } from '../engine/glloss.js';
import { endFaceHeight, page4Distance } from '../page03/lock3d.js';
import { clamp, span, ease, ease2, lerp, lensP, hallP, HALL, DIVE, WAY_IN, OPEN_AT, DRESS, LIGHTS, FRAMES_IN, WALK, DOOR, BEAT1, B1, BEAT2, B2, BEAT3, BEAT4, B4, BEAT5, B5, JOIN, SHOW, STOPS } from './dive-shared.js';
import { createState } from './dive-state.js';
import { DIMS, OPEN_LEN, HOLD_LEN, FOLD_LEN, inkBox, quadMatrix, labelHTML, bandHTML, openingHTML, hallSurfaces, hallEdges, hallFrames } from './hall.js';
import { lockSetup, beats1to3, roomHeadHTML, breakdownHTML, lockBandsHTML } from './beats-1-3.js';
import { joinSetup, beats4to5, b4HTML } from './beats-4-5.js';
export { LENS, lensP, HALL_LENS, hallP, HALL, DIVE, WAY_IN, OPEN_AT, DRESS, LIGHTS, FRAMES_IN, WALK, DOOR, BEAT1, B1, BEAT2, B2, BEAT3, B3, BEAT4, B4, BEAT5, B5, JOIN, SHOW, STOPS } from './dive-shared.js';
export { labelHTML, bandHTML, captionHTML, openingHTML } from './hall.js';
export { roomHeadHTML, breakdownHTML, lockBandsHTML } from './beats-1-3.js';
export { SPOTS4, LOOKS4, lookHTML, spotHTML, lockedHTML } from './beats-4-5.js';

/** root: the paper behind the hallway; top: the hallway in WebGL, the opening line, the plaques' words, the caption band. */
export function createDive(root, top, { base = '' } = {}) {
  const LOOK = LOOKS[LOOK_ID];
  root.innerHTML = `<div class="dive__win"></div>`;
  top.innerHTML = `<canvas class="dive__gl"></canvas><div class="dive__atmo" aria-hidden="true"></div><div class="dive__grid" aria-hidden="true"><i class="dive__datum dive__datum--tl"></i><i class="dive__datum dive__datum--tr"></i><i class="dive__datum dive__datum--bl"></i><i class="dive__datum dive__datum--br"></i></div>${openingHTML()}${b4HTML()}` +
    `<div class="dive__bands">${FRAMES.map(bandHTML).join('')}</div>${lockBandsHTML()}`;
  root.dataset.look = top.dataset.look = LOOK.id;
  const canvas = top.querySelector('.dive__gl'), atmoEl = top.querySelector('.dive__atmo'), gridEl = top.querySelector('.dive__grid');
  const openEl = top.querySelector('.dive__open'), bandsEl = top.querySelector('.dive__bands'), bandEls = [...top.querySelectorAll('.dive__band:not(.dive__lband)')];
  const bandFigEls = bandEls.map((el) => el.querySelector('.dive__band-fig'));
  const bandFigTxt = bandEls.map(() => '');
  const frameSwung = FRAMES.map(() => false);
  const lockBandsEl = top.querySelector('.dive__lock-bands'), lockBandEls = Object.fromEntries([...top.querySelectorAll('.dive__lband')].map((el) => [el.dataset.lband, el]));
  const lockFigEls = Object.fromEntries(Object.entries(lockBandEls).map(([k, el]) => [k, el.querySelector('.dive__band-fig')]));
  const lockFigTxt = {};
  const setLockFig = (k, txt) => {
    const el = lockFigEls[k];
    if (!el || lockFigTxt[k] === txt) return;
    lockFigTxt[k] = txt;
    el.textContent = txt;
  };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  const pickDpr = (w = innerWidth, h = innerHeight) => Math.min(devicePixelRatio || 1, Math.min(w, h) < 768 ? 1.5 : 2);
  let dpr = pickDpr();
  const ANISO = Math.min(4, renderer.capabilities.getMaxAnisotropy());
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

  // the dive's shared state (dive-state.js), one object read and written as ctx.NAME here, in hall.js, beats-1-3.js and
  // beats-4-5.js; with it the stage's fixed pieces their builders take, and the functions they call back at call time
  // (load and shot: after it)
  const ctx = createState();
  Object.assign(ctx, { top, base, LOOK, canvas, renderer, dpr, ANISO, scene, camera, xCam, phoneScene, lineMats, lmat, segGeo, V3, layout, render, setLockFig, silent: false });

  const { PT, shared, S, leaf, makeGrid, placeSurfaces, stripMat, stripCol, cutStrip, cut2D, strip, fixtures } = Object.assign(ctx, hallSurfaces(ctx));   // the hallway's surfaces, strip and fixtures (hall.js)

  const { lockScene, lock, brass, mats, MAT_OF, b1 } = Object.assign(ctx, lockSetup(ctx));   // the door's lock: its scene, materials, lights (beats-1-3.js)

  const { edgeMat, edges, v4, proj, P3, knockout } = Object.assign(ctx, hallEdges(ctx));   // the static hairlines, the projection, the knockout (hall.js)

  const { xScene, xQuad, xQuadScene, xBox } = Object.assign(ctx, joinSetup(ctx));   // the join's scene, its quad, page 4's copy's holder, xBox (beats-4-5.js)
  const { door, loadLock, setLock, restLock, beat1, room, beat2, A_FRAME, b3, prepB3, aFrame, restoreParts, beat3, oneBox, chaosSum } = Object.assign(ctx, beats1to3(ctx));   // the lock's loading, beats 1 to 3 (beats-1-3.js)

  const { b4, beat4, render4, leave4, b5, b5Share, beat5, leave5 } = Object.assign(ctx, beats4to5(ctx));   // beats 4 and 5 (beats-4-5.js)

  const { blobMap, shadowMap, spotMap, mouldMap, frames, U, V, buildFrame, f5, phones, loadPhones, placePhones, showAt, phoneFrame, phoneOffset, frameStill, rebuildLabels, measure, cBlue, cPlaque, theme, qAtD, camZ, stateAt, pose, phonesBox, visiblePoly, readability } = Object.assign(ctx, hallFrames(ctx));   // the frames, the phones, the labels, the theme (hall.js)

  const load = (b = base) => ctx.loaded || (ctx.loaded = (async () => {
    try { await Promise.all([document.fonts.load('500 56px "IBM Plex Mono"'), document.fonts.load('400 56px Switzer'), document.fonts.ready]); } catch (e) {}
    rebuildLabels(true);
    ctx.envP = studio(renderer, b).then((e) => { if (e) { ctx.studioEnv = e; Object.values(mats).forEach((m) => { m.envMap = e; m.needsUpdate = true; }); if (b4.scenes?.b) b4.scenes.b.environment = e; phoneScene.environment = e; } }).catch(() => {});
    { const pm = new THREE.PMREMGenerator(renderer); ctx.roomEnv = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }   // lab B1's inside light
    // 28 Nov (beat 2): lab B3 lights its Lambert copies with the scene's environment (this three.js applies
    // scene.environment to Lambert materials, at environmentIntensity): the room light, 0 outside beat 2. Only materials
    // without an envMap of their own take it (the copies; the door lock's all carry theirs), so the door and beat 1 keep
    // their look and no shader changes on the way in
    lockScene.environment = ctx.roomEnv; lockScene.environmentIntensity = 0;
    await ctx.envP;
    await shadowsIn('hallBlob', 'hallFrame');   // 8 Dec: the hall's two baked shadows (phones/shadows.js), in before their upload below and before every still
    frames.forEach((f) => f.labels.forEach((m) => renderer.initTexture(m.material.map)));
    [...Object.values(PT), spotMap, mouldMap, blobMap, shadowMap, ctx.brushedMap, ctx.concreteMap, ctx.floorMap].filter(Boolean).forEach((t) => { try { renderer.initTexture(t); } catch (e) {} });
    loadLock(b);
    return true;
  })());
  ctx.load = load;   // (hall.js: frame 5's still)
  // a lost WebGL context (7 Dec, engine/glloss.js): the studio and room lights made again and swapped in wherever they are
  // held, then the last frame drawn again. A still drawn while the context is lost would come out blank: it waits for the
  // restore and is drawn again (shot; hall.js's frame still too)
  const gl = guard(renderer);
  const roots = () => [scene, lockScene, phoneScene, ...Object.values(b4.scenes || {}), ...Object.values(mats)].filter(Boolean);
  gl.onRestore(() => {
    const se = studioRestore(renderer); if (se && ctx.studioEnv) { swapTexture(roots(), ctx.studioEnv, se); ctx.studioEnv = se; }
    if (ctx.roomEnv) { const pm = new THREE.PMREMGenerator(renderer), nu = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); swapTexture(roots(), ctx.roomEnv, nu); ctx.roomEnv = nu; }
    if (ctx.brushedMap) ctx.brushedMap.needsUpdate = true;
    if (ctx.concreteMap) ctx.concreteMap.needsUpdate = true;
    if (ctx.floorMap) ctx.floorMap.needsUpdate = true;
  });
  // (not while a still waits: the live frame would leave its state in the still, which is drawn again anyway)
  let waiting = 0;
  gl.onRedraw(() => { if (ctx.lay && !waiting) render(ctx.lastQ, true); });
  const shot = (draw) => { if (!gl.lost()) { const r = draw(); if (!gl.lost()) return r; }
    waiting++; return gl.ready().then(() => { waiting--; return shot(draw); }); };
  ctx.shot = shot;

  // ---------- layout ----------
  /** opts: u (the cell), strip (its height), noTitleblock */
  function layout(w, h, opts = {}) {
    ctx.W = w; ctx.H = h;
    dpr = pickDpr(w, h); ctx.dpr = dpr;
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
    // 02.0 · HALLWAY editorial framing: disciplined left architectural column (~38–42% width on desktop anchored to 5rem left rail)
    // so "Most businesses / run blind." stacks in 2 crisp lines staying strictly left of center (leaving ceiling light seam & distant door 100% unobstructed).
    const rT = Math.ceil((strip_ + u) / u - 1e-6);
    const openL = (desktop ? 5 : 1) * u;
    const openT = desktop ? Math.round(Math.max((rT + 4) * u, ctx.H * 0.22) / u) * u : (ctx.H < 700 ? rT * u : (rT + 1) * u);
    openEl.style.left = `${openL}px`; openEl.style.top = `${openT}px`;
    { const colCells = desktop ? Math.min(24, Math.max(20, Math.round(N * 0.37))) : (N - 2);
      const openW = colCells * u;
      openEl.classList.add('is-wrap');
      openEl.style.width = `${openW}px`;
      ctx.openR = { l: openL, r: openL + openW, t: openT, b: openT + (openEl.offsetHeight || 6 * u) }; }
    // Single architectural caption band anchored cleanly below the frame, always clearing the mobile footer
    // bar (or sitting beside the compact desktop title block on the left 5rem rail). Same system shared by the 3D Lock sequence.
    let compact = false;
    const placeBand = () => {
      bandsEl.classList.toggle('is-compact', compact);
      lockBandsEl.classList.toggle('is-compact', compact);
      const tbL = tbr ? tbr.left : ctx.W, tbB = tbr ? tbr.bottom : Math.floor((ctx.H - u) / u) * u;
      const side = desktop ? 5 : 1, besideW = Math.floor((tbL - u) / u) - side;
      const beside = desktop && !!tbr && besideW >= 20;
      const bandCells = beside ? Math.min(besideW, 24) : (N - 2 * side);
      const l0 = side * u, r0 = (side + bandCells) * u;
      bandsEl.style.left = `${l0}px`; bandsEl.style.width = `${r0 - l0}px`;
      let bh = 0; bandEls.forEach((el) => { el.style.height = ''; el.style.width = `${r0 - l0}px`; bh = Math.max(bh, el.offsetHeight); });
      const hPx = Math.ceil(bh);
      const clearance = Math.max(12, Math.round(0.75 * u));
      const bottom = beside ? Math.min(tbB, ctx.H - clearance) : (tbr ? Math.floor(tbTop - clearance) : Math.floor(ctx.H - clearance));
      bandsEl.style.top = `${bottom - hPx}px`; bandsEl.style.height = `${hPx}px`;
      bandEls.forEach((el) => { el.style.height = `${hPx}px`; });
      ctx.bandR = { l: l0, r: r0, t: bottom - hPx, b: bottom };
      // 3D Lock caption bands: identical razor-sharp architectural band beside desktop titleblock or clear above mobile footer bar
      const lockClear = Math.max(12, Math.round(0.75 * u));
      const lockBottom = beside ? Math.min(tbB, ctx.H - lockClear) : (tbr ? Math.floor(tbTop - lockClear) : Math.floor(ctx.H - lockClear));
      lockBandsEl.style.left = `${l0}px`; lockBandsEl.style.width = `${r0 - l0}px`;
      let lbh = 0; Object.values(lockBandEls).forEach((el) => { el.style.height = ''; el.style.width = `${r0 - l0}px`; lbh = Math.max(lbh, el.offsetHeight); });
      const lhPx = Math.ceil(lbh);
      lockBandsEl.style.top = `${lockBottom - lhPx}px`; lockBandsEl.style.height = `${lhPx}px`;
      Object.values(lockBandEls).forEach((el) => { el.style.height = `${lhPx}px`; });
      ctx.lockBandR = { l: l0, r: r0, t: lockBottom - lhPx, b: lockBottom };
    };
    placeBand();
    // Clear the top strip and the single caption band cleanly
    let topLim = Math.max(rT * u, strip_ + Math.max(14, 0.75 * u));
    let botLim = Math.min(ctx.bandR.t, tbTop) - Math.max(14, 0.75 * u);

    // the pre-ducked camera (pass 3). Each frame is read closest (Dc: fully open, square to you, d hall units from its
    // hinge's plane) with the frame, half a cell, and its plaque centred between the strip and the band. Everything on
    // screen here depends only on d and on a, how far the eye is under the frames' middles (hall units), so this is
    // solved before the hall's scale K: a is chosen once for the whole walk (from the reference frame), then each
    // frame's d centres its own block (its plaque may be one or two lines). Portrait: the widest frame n cells wide
    // (two thirds of the width, fewer if a block won't fit). Wide screens: the frame's wall edge 1.5 cells inside the
    // screen, the frame at most 0.6 of the screen's height.
    // Pre-ducked camera: with the floating white museum placard removed, each frame centres cleanly between the top
    // strip and the single architectural caption band, maximizing plate legibility on both mobile and desktop.
    let mid = (topLim + botLim) / 2;
    const ref = DIMS.reduce((b, x, i) => (x.ow > DIMS[b].ow ? i : b), 0), hallX = HALL.w / 2;
    let n = 0, a = 0, ds = [];
    const solve = (d) => {
      const Hf = DIMS[ref].oh * ctx.P / d, Hf3 = Hf * 1.03;
      const ycOff = (-Hf3 / 2 + Hf / 2) / 2;
      a = clamp((ctx.H / 2 - (mid - ycOff)) * d / ctx.P, HALL.hang - 2.2, HALL.hang - 0.7);
      ds = DIMS.map(() => d);
      const yc = ctx.H / 2 - a * ctx.P / d;
      return DIMS.every((dm) => yc - dm.oh * 1.03 * ctx.P / d / 2 >= topLim - 0.5 && yc + dm.oh * ctx.P / d / 2 <= botLim + 0.5) && (ctx.portrait || hallX * ctx.P / d <= ctx.W / 2 - 1.5 * u + 0.5);
    };
    const solvePortrait = () => { for (n = Math.round(N * 0.78); n >= 6; n--) if (solve(DIMS[ref].ow * ctx.P / (n * u))) return true; return false; };
    if (ctx.portrait) {
      if (!solvePortrait()) {
        compact = true; placeBand();
        topLim = strip_ + Math.max(10, 0.5 * u); botLim = Math.min(ctx.bandR.t, tbTop) - Math.max(10, 0.5 * u); mid = (topLim + botLim) / 2;
        if (!solvePortrait()) solve(DIMS[ref].ow * ctx.P / (6 * u));
      }
    }
    else { let dRef = Math.max(hallX * ctx.P / Math.max(1, ctx.W / 2 - 1.5 * u), DIMS[ref].oh * ctx.P / (0.64 * ctx.H)); for (let k = 0; k < 300 && !solve(dRef); k++) dRef *= 1.02; }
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
      const dm = f.dims;
      const Ws = dm.ow * ctx.K, Hs = dm.oh * ctx.K; f.k = dm.sw * ctx.K / f.MW;
      const hd = HALL.at[i] * ctx.K - Ws / 2;   // the hinge's depth from the mouth (its near edge)
      const Dc = ds[i] * ctx.K;
      const cx = ctx.portrait ? (f.left ? -1 : 1) * (ctx.X - Ws / 2) : 0;
      const Dg = Math.max(0.35 * ctx.K, Dc - FOLD_LEN * ctx.K);
      const kMax = f.k * ctx.P / Math.max(Dg, 0.7 * Dc), kMid = f.k * ctx.P / Dc;
      const c = u * Dc / ctx.P / f.k;   // one cell in the frame's units, read closest
      return { Ws, Hs, hd, zc: HALL.at[i] * ctx.K, Dc, Dread: Dc + HOLD_LEN * ctx.K, Dopen: Dc + (HOLD_LEN + OPEN_LEN) * ctx.K, Dg, kMax, kMid, n, cx, c,
        rows: 0, pad: 0, plateGap: 0, plateH: 0, label: { width: 0, height: 0 } };
    });
    frames.forEach((f, i) => {
      const l = ctx.lay[i];
      if (f === f5) {
        const rg = f.d.region, s_ = ctx.K / f.k, OY = f.MH / 2 + (HALL.frame.gap + HALL.frame.mould) * s_, OX = f.MW / 2 + (HALL.frame.gap + HALL.frame.mould) * s_;
        const near = (PHONE_PAIR.phones[0].w * rg.M / 2) / (l.Dc / f.k);
        const k1 = (rg.h / 2) * (1 + near) / (OY - 0.5 * l.c);
        phones.liftF = clamp(1 - k1, 0, 0.35);
        const grow = 1 / (1 - phones.liftF); phones.spread = Math.max(0, (OX + 0.6 * l.c) / grow - rg.w / 2);
      }
      f.pivot.position.set((f.left ? -1 : 1) * ctx.X, yc, -l.hd);
      f.panel.position.set((f.left ? 1 : -1) * l.Ws / 2, 0, 1.5); f.panel.scale.setScalar(f.k); f.pivot.rotation.set(0, (f.left ? 1 : -1) * Math.PI / 2, 0);
      buildFrame(f, l);
      l.labLocal = []; l.backLocal = [];
      // its soft shadow on the wall where it hangs; its fixture over its open place
      f.wshadow.position.set((f.left ? -1 : 1) * (ctx.X - 0.6), yc - 0.03 * ctx.K, -(l.hd + l.Ws / 2)); f.wshadow.rotation.set(0, (f.left ? 1 : -1) * Math.PI / 2, 0);
      f.wsBase = { w: l.Ws * 1.18, h: l.Hs * 1.14 };
      const g = fixtures[i]; g.userData.x = (f.left ? -1 : 1) * (ctx.X - l.Ws / 2); g.userData.z = -(l.hd - 0.3 * ctx.K);
    });
    // the walk: from the mouth (the camera P in front of it) to standing in front of the shut door: the door's top under
    // the strip and its foot over the title block (or at least on the screen), never stopping before the last frame
    // has folded back
    ctx.lastStrip = strip_; ctx.lastTb = tbTop; ctx.lastTbR = tbr ? { l: tbr.left, r: tbr.right, t: tbr.top, b: tbr.bottom } : null;
    b3.key = ''; b4.key = '';   // (re-frame Beat 3/4/5 cleanly when viewport, chrome, caption band, or fonts change)
    const dr = HALL.door;
    const Dtop = (dr.h - ctx.E) * ctx.K * ctx.P / Math.max(1, ctx.H / 2 - strip_ - u), Dwide = (dr.w / 2 + dr.arch) * ctx.K * ctx.P / Math.max(1, ctx.W / 2 - u);
    const DfootTb = ctx.E * ctx.K * ctx.P / Math.max(1, tbTop - u - ctx.H / 2), DfootScr = ctx.E * ctx.K * ctx.P / (ctx.H / 2);
    const l5 = ctx.lay[ctx.lay.length - 1], Dcap = ctx.L - (l5.hd - l5.Dg) - 0.1 * ctx.K;
    const want = Math.max(Dtop, Dwide, DfootTb), fall = Math.max(Dtop, Dwide, DfootScr);
    ctx.Dend = Math.min(Dcap, want <= Dcap ? want : fall);
    ctx.z0 = ctx.P; ctx.zEnd = -(ctx.L - ctx.Dend);
    // beat 1's face fill (lock3d.js endFaceHeight)
    ctx.faceH = Math.max(1, endFaceHeight(ctx.H, { strip: strip_, tbTop, u }));
    // Beat 1 push length: matches approach momentum while capped cleanly so total 3D Lock scroll stays tight (~6.5-7 screens)
    { const F = V3(HALL.door.lock.x * ctx.K, ctx.FY + HALL.door.lock.y * ctx.K, -ctx.L + 1.5), d0 = F.distanceTo(V3(0, 0, ctx.zEnd));
      const dFill = HALL.door.lock.face * ctx.K * ctx.P / (0.92 * ctx.H), vWalk = (ctx.z0 - ctx.zEnd) / ((WALK[1] - WALK[0]) * DIVE);
      const rawPush = d0 * Math.log(d0 / dFill) / vWalk;
      ctx.pushLen = clamp(rawPush * 0.6, 0.35, 0.62); }
    // the tests' stops: each frame fully open, then at its closest
    STOPS.length = 0; ctx.lay.forEach((l) => STOPS.push([qAtD(l, l.Dread), qAtD(l, l.Dc)]));
    lock.scale.setScalar(ctx.K);
    rebuildLabels();
    placePhones();
    ctx.depthNow = -1; sizeHall(Math.max(0.0001, ease(span(ctx.lastQ, ...WAY_IN))), true);
    theme();
  }

  // (8 Dec: skipped only when the depth is unchanged; a change under 0.01 was skipped, and the chase's last step could land within 0.01 of the full depth and leave the hall, the door and the lock short until the next layout or a scroll back up through the way in)
  /** the hall's surfaces and hairlines for a depth (the way in draws it into depth from the screen) */
  function sizeHall(t, force = false) {
    const depth = Math.max(0.5, ctx.L * t); if (!force && depth === ctx.depthNow) return; ctx.depthNow = depth;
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
    const prevSilent = ctx.silent;
    if (st || again || top.style.opacity === '0.01') ctx.silent = true;
    const T = st ? 1 : ease(span(q, ...WAY_IN));
    const dress = st ? 1 : ease2(span(q, ...DRESS)), lights = st ? 1 : ease2(span(q, ...LIGHTS)), fin = st ? 1 : ease2(span(q, ...FRAMES_IN));
    look = { dress, lights, frames: fin };
    sizeHall(Math.max(0.0001, T));
    canvas.style.opacity = st ? '1' : String(clamp(span(q, ...WAY_IN) / 0.18));
    shared.uDress.value = dress;
    // Keep crisp architectural ceiling light seam & subtle warm distant door pull alive as soon as the corridor dresses
    const hallLight = Math.max(lights, dress * 0.46);
    const stripK = Math.max(lights, dress * 0.72);
    shared.uLights.value = hallLight;
    shared.uWarm.value = dress * 0.92;
    // the hairlines: ink in the sketch, faint and light once dressed
    edgeMat.color.copy(cA.set(ctx.ink)).lerp(cB.set(LOOK.edges.dressedColor), dress);
    edgeMat.opacity = lerp(LOOK.edges.sketch, LOOK.edges.dressed, dress) * clamp(T / 0.3 + 0.0001);
    // the ceiling seam, the gallery fixtures, and the distant brushed-brass lock
    strip.visible = stripK > 0.004 && T >= 1; stripCol(stripK); stripMat.uniforms.uA.value = clamp(stripK * 1.45);
    fixtures.forEach((g) => { const { fixMat, lensMat } = g.userData; g.visible = lights > 0.004 && T >= 1;
      fixMat.opacity = clamp(lights * 3); lensMat.opacity = fixMat.opacity; lensMat.color.copy(cA.set(LOOK.lens[0])).lerp(cB.set(LOOK.lens[1]), lights); });
    lock.visible = dress > 0.004 && !!ctx.doorLock; Object.values(mats).forEach((m) => { m.opacity = dress; m.envMapIntensity = lerp(0.58, 1.05, lights); });
    // the camera: along the hall as you walk; towards the open frame (a slide, never a turn)
    const t = camZ(q);
    let sx = 0, sw = 0;
    const states = frames.map((f, i) => { const l = ctx.lay[i], D = t + l.hd, s = st ? { swing: 1, op: 1, drawn: 1, lab: 0 } : stateAt(l, D); if (!st && s.swing > 0) { sx += s.swing * l.cx; sw += s.swing; } return { D, s }; });
    if (sw > 1) sx /= sw;
    camera.position.set(sx, 0, st ? ctx.z0 : t); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld();   // the eye's height never changes
    // the security page's beat 1 (27 Nov): from the walk's end the camera carries on into the lock
    const bp = !st && ctx.doorLock ? span(q, ...BEAT1) : 0;
    // and beat 2 (28 Nov): straight on from beat 1's dark end, in the same scene and through the same camera
    const b2p = !st && ctx.doorLock ? span(q, ...BEAT2) : 0;
    // and beat 3 (28 Nov): fly home, chaos, one lock, straight on from beat 2's last frame
    const b3p = !st && ctx.doorLock ? span(q, ...BEAT3) : 0;
    // and beat 4 (28 Nov): three ways to see one lock, straight on from beat 3's last frame
    const b4p = !st && ctx.doorLock ? span(q, ...BEAT4) : 0;
    // Beat 5: brushed brass key turn, withdrawal, and crisp precision hold exiting directly into #page-05 (JOIN.fade retired)
    const b5p = !st && ctx.doorLock ? span(q, ...BEAT5) : 0;
    if (b4p <= 0) leave4();
    if (b5p <= 0) leave5();
    const bt = b5p > 0 ? beat5(b5p) : b4p > 0 ? beat4(b4p) : b3p > 0 ? beat3(b3p) : b2p > 0 ? beat2(b2p) : bp > 0 ? beat1(bp) : restLock();
    // Subtle continuous outer-edge architectural datum + radial atmospheric vignette (zero backdrop-filter)
    const darkGridOn = !st && dress > 0.45;
    if (gridEl) gridEl.classList.toggle('on', darkGridOn);
    if (atmoEl) atmoEl.classList.toggle('on', darkGridOn);
    // Unified razor-sharp architectural caption band across the DOOR threshold + all 5 3D Lock beats
    let activeLBand = null;
    if (!st && !b4.noCap && ctx.doorLock) {
      if (b5p > 0) activeLBand = 'b';
      else if (b4p > 0) {
        if (b4p >= B4.wipes[2][1] - 0.01) activeLBand = 'b';
        else if (b4p >= B4.wipes[1][1] - 0.01 && b4p < B4.wipes[2][0] + 0.01) activeLBand = 'm';
        else if (b4p >= B4.wipes[0][1] - 0.02 && b4p < B4.wipes[1][0] + 0.01) activeLBand = 'x';
      } else if (b3p > 0) activeLBand = b3p >= 0.10 && b3p <= 0.96 ? 'breakdown' : null;
      else if (b2p > 0) activeLBand = b2p <= 0.94 ? 'entry' : null;
      else if (bp > 0) activeLBand = bp >= 0.08 ? 'entry' : 'door';
      else if (q >= DOOR.walk[0] + 0.03) activeLBand = 'door';
    }
    Object.entries(lockBandEls).forEach(([k, el]) => el.classList.toggle('on', k === activeLBand));
    const headOn = activeLBand === 'entry';
    const info = [], rects = [];
    labQuads = [];
    let bandI = -1, bandA = 0, bandShown = false, lockHidden = 0;
    const drawHall = !bt || bt.hall;
    if (drawHall) {
      frames.forEach((f, i) => {
        const l = ctx.lay[i], { D, s } = states[i];
        pose(f, s);
        const op = T >= 1 ? fin : 0;
        f.pivot.visible = op > 0.002;
        f.mats.forEach((m) => { m.opacity = m.userData.base * op; });
        // the light falls on the art: the sheet brightens as it comes out into its spotlight
        const lit = lights * (0.7 + 0.3 * s.swing);
        f.sheetMat.color.copy(cBlue).multiplyScalar(0.55 + 0.45 * lit);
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
        // Single architectural caption band visibility driven directly by the open frame
        const lop = f.pivot.visible ? op * s.lab : 0;
        if (lop > bandA) { bandA = lop; bandI = i; }
        // Hook 4: edge-triggered 90.0 deg hinge lock tick + live precision swing readout
        if (!ctx.silent && f.pivot.visible && op > 0.5) {
          if (s.swing >= 0.995 && !frameSwung[i]) { frameSwung[i] = true; sound.tick(); haptics.tick(12); }
          else if (s.swing <= 0.01 && frameSwung[i]) { frameSwung[i] = false; sound.tick(); haptics.tick(12); }
        }
        if (bandFigEls[i]) {
          const fTxt = `SWING ${(s.swing * 90).toFixed(1)}°`;
          if (fTxt !== bandFigTxt[i]) { bandFigTxt[i] = fTxt; bandFigEls[i].textContent = fTxt; }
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
      bandShown = bandA > 0.01 && !st;
      bandsEl.classList.toggle('on', bandShown);
      if (bandShown) rects.push({ l: ctx.bandR.l - ctx.gu, r: ctx.bandR.r + ctx.gu, t: ctx.bandR.t - ctx.gu, b: ctx.bandR.b + ctx.gu });
      const openOn = !st && q >= OPEN_AT[0] && q <= OPEN_AT[1] && T >= 1;
      openEl.classList.toggle('on', openOn);
      if (atmoEl) atmoEl.classList.toggle('is-open', openOn);
      if (openOn && ctx.openR) { const c = ctx.gu / 2 + 2, r = ctx.openR; rects.push({ l: r.l - ctx.gu - c, r: r.r + ctx.gu + c, t: r.t - ctx.gu - c - ctx.gu / 2, b: r.b + ctx.gu + c + ctx.gu / 2 }); }
      knockout(rects); cutStrip(rects);
    } else {
      if (bandOn !== -1 || bandOp > 0) {
        bandEls.forEach((el) => { el.style.setProperty('--op', '0'); el.classList.remove('on'); });
        bandsEl.classList.remove('on');
        bandOn = -1; bandOp = 0;
      }
      openEl.classList.remove('on');
      if (atmoEl) atmoEl.classList.remove('is-open');
      if (phones.root.visible) phones.root.visible = false;
    }
    door.lockHidden = lockHidden;
    renderer.autoClear = true;
    if (bt && bt.beat >= 4) render4(bt);   // beats 4 and 5: the looks on screen, each in its own scissor, then the leaders and the wipe
    else {
      if (drawHall) renderer.render(scene, camera);
      else { renderer.setClearColor(0x0B0C0E, 1); renderer.clear(); renderer.setClearColor(0x000000, 0); }   // inside the lock: Matte Obsidian #0B0C0E
      if (lock.visible) { renderer.autoClear = false; if (bt && (bt.beat >= 2 || bt.p >= 0.85 * B1.fill)) renderer.clearDepth(); renderer.render(lockScene, camera); renderer.autoClear = true; }
    }
    const warmDraw = phones.warmNow && !phones.root.visible && f5;
    if (warmDraw) { phones.root.visible = true; phones.mats.forEach((m) => { m.opacity = 0.002; }); }
    if (phones.root.visible) {
      f5.panel.updateMatrixWorld(true); phoneOffset(); phones.root.matrix.makeTranslation(phones.off.x, phones.off.y, phones.off.z).multiply(f5.panel.matrixWorld); phones.root.matrixWorldNeedsUpdate = true;
      renderer.autoClear = false; renderer.render(phoneScene, camera); renderer.autoClear = true;
    }
    if (warmDraw) phones.root.visible = false;
    // Obsolete JOIN.fade dissolve retired: Beat 5 holds cleanly in brushed brass and exits directly into #page-05.
    const xt = 0;
    const doorOut = { lock: door.lockState, get box() { return lock.visible ? screenBox(lock) : null; }, distance: (camera.position.z + ctx.L) / ctx.K };
    const o = { info, q, show: ctx.showE, t, cam: [camera.position.x / ctx.K, camera.position.y / ctx.K], eye: ctx.E, phones: { state: phones.state, mix: phones.mix, real: f5 ? f5.real : 0, yaw: phones.yaw, yaws: phones.yaws, lift: phones.lift, visible: phones.root.visible }, open: T >= 1, tr: T, dress, lights, frames: fin, walked: span(q, ...WALK),
      door: doorOut, beat1: bt && !bt.beat ? bt : null, beat2: bt && bt.beat === 2 ? bt : null, beat3: bt && bt.beat === 3 ? bt : null, beat4: bt && bt.beat === 4 ? bt : null, beat5: bt && bt.beat === 5 ? bt : null, head: headOn, lockBand: activeLBand, xray: xt, labels: labQuads, band: bandShown ? { i: bandI, op: bandA, rect: ctx.bandR } : null };
    if (!again) out = o; else if (out) Object.assign(out, o);
    ctx.silent = prevSilent;
    if (again) onAgain?.(out);
    return out;
  }
  let onAgain = null;
  const sbBox = new THREE.Box3(), sbTmp = new THREE.Box3();
  function screenBox(obj) {
    sbBox.makeEmpty();
    obj.traverseVisible((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      sbTmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      sbBox.union(sbTmp);
    });
    if (sbBox.isEmpty()) return null;
    const cs = [];
    for (const x of [sbBox.min.x, sbBox.max.x]) for (const y of [sbBox.min.y, sbBox.max.y]) for (const z of [sbBox.min.z, sbBox.max.z]) cs.push(proj(x, y, z));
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
    if (out.xray > 0.5) { if (ctx.xLock) { const b = xBox(); if (b) D.shapes.push({ ...b, tag: 'lock:xray' }); } return D; }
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
    strip.visible = true; lock.visible = !!ctx.doorLock; fixtures.forEach((g) => { g.visible = true; });
    try {
      if (renderer.compileAsync) { renderer.compileAsync(scene, camera).catch(() => {}); }
      else renderer.compile(scene, camera);
    } catch (e) {}
    renderer.render(scene, camera);
    render(q);
  }
  /** reduced motion: one still picture of the dressed hall, lit, every frame open, seen from its mouth (a JPEG) */
  async function still(w, h, opts = {}) {
    // 10 Dec: the door's lock too, as the lock's own stills below wait for it. load() starts the lock's load and does
    // not wait for it, so this still was drawn before the lock was on the door. loadLock also ends when the lock's file
    // is refused or missing ('missing' after lock3d.js's tries): the still is then without it, as before. A request
    // that never answers holds this still back, as it holds the lock's own
    await load(); await loadLock();
    return shot(() => {
      layout(w, h, { strip: 0, noTitleblock: true, ...opts });
      stillMode = true; render(WALK[0]); const url = canvas.toDataURL('image/jpeg', 0.9); stillMode = false;
      return url;
    });
  }
  /** reduced motion (beat 1): the lock's face filling the room, still (a JPEG); null without the lock */
  async function faceStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!ctx.doorLock) return null;
    return shot(() => {
      layout(w, h, { strip: 0, noTitleblock: true, ...opts });
      render(lerp(BEAT1[0], BEAT1[1], B1.fill)); return canvas.toDataURL('image/jpeg', 0.9);
    });
  }
  /** reduced motion (beat 2): the room of locks while the camera holds after the pull-back, every copy in (the headline's
   *  moment: B3's p 0.50), a JPEG; null without the lock */
  async function roomStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!ctx.doorLock) return null;
    return shot(() => {
      layout(w, h, { strip: 0, noTitleblock: true, ...opts });
      render(lerp(BEAT2[0], BEAT2[1], B2.back + (1 - B2.back) * (0.5 - B2.a) / (B2.b - B2.a))); return canvas.toDataURL('image/jpeg', 0.9);
    });
  }
  /** reduced motion (beat 3): the one lock, centred, the key in it (beat 3's last frame), a JPEG; null without the lock */
  async function oneStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!ctx.doorLock) return null;
    return shot(() => {
      layout(w, h, { strip: 0, noTitleblock: true, ...opts });
      render(BEAT3[1]); return canvas.toDataURL('image/jpeg', 0.9);
    });
  }
  /** reduced motion (beat 4): a look's still (x, m or b) at its hold, every label in, as a JPEG, with its labels' places
   *  and widths in the picture (CSS px) so the page sets the words over it as real text; null without the lock */
  async function lookStill(k, w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!ctx.doorLock) return null;
    return shot(() => {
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
    });
  }
  /** reduced motion (beat 5): the shut lock in brass, the key out of it (beat 5's last frame), a JPEG; null without the
   *  lock. "Locked." is set over it in the flow by the page (real text) */
  async function lockedStill(w, h, opts = {}) {
    await load(); await loadLock(); await ctx.envP;
    if (!ctx.doorLock) return null;
    return shot(() => {
      const hid = top.hidden, vis = top.style.visibility, disp = top.style.display;
      top.hidden = false; top.style.display = 'block'; top.style.visibility = 'hidden';   // (laid out to be measured, never painted, as lookStill)
      try {
        b4.noCap = true;
        layout(w, h, { strip: 0, noTitleblock: true, ...opts });
        render(BEAT5[1]); return canvas.toDataURL('image/jpeg', 0.9);
      } finally {
        b4.noCap = false; b4.key = ''; leave5(); leave4(); top.hidden = hid; top.style.visibility = vis; top.style.display = disp;
      }
    });
  }
  function setLockTilt(yaw = 0, pitch = 0) {
    if (b5.tiltYaw === yaw && b5.tiltPitch === pitch) return;
    b5.tiltYaw = yaw; b5.tiltPitch = pitch;
    if (ctx.lay && out?.beat5 && out.beat5.p >= B5.out[1]) render(ctx.lastQ, true);
  }
  function reset() {}
  return { layout, render, load, warm, still, faceStill, roomStill, oneStill, lookStill, lockedStill, reset, setLockTilt, beat4: () => (out ? out.beat4 : null), beat5: () => (out ? out.beat5 : null), b5: () => ({ ...b5, onLayout: undefined }), b5Share, onB5: (fn) => { b5.onLayout = fn; }, b4frame: () => (b4.frame ? { ...b4.frame } : null), beat3: () => (out ? out.beat3 : null), chaosSum: () => (b3.ready ? chaosSum() : null), foldNow: () => (room.O ? new THREE.Euler().setFromQuaternion(room.O.quaternion).x / 0.9 : null), theme, loadPhones, loadLock, drawn, readability, look: LOOK.id, stops: STOPS,
    closeAt: () => (ctx.lay ? ctx.lay.map((l) => qAtD(l, l.Dc) * DIVE) : null), openAt: () => (ctx.lay ? ctx.lay.map((l) => qAtD(l, l.Dread) * DIVE) : null),
    phones: () => phones.state, frames: () => frames, lay: () => ctx.lay, P: () => ctx.P, L: () => ctx.L, K: () => ctx.K, hall: () => ({ W: ctx.W, H: ctx.H, P: ctx.P, K: ctx.K, X: ctx.X, L: ctx.L, z0: ctx.z0, zEnd: ctx.zEnd, Dend: ctx.Dend / ctx.K, portrait: ctx.portrait, band: ctx.bandR, eye: ctx.E, limits: ctx.limits }),
    band: () => ({ i: bandOn, op: bandOp, rect: ctx.bandR }),
    brass: () => brass, doorLock: () => ctx.doorLock, yaw: () => phones.yaw, yaws: () => phones.yaws.slice(), seqAt: (e) => { ctx.seqHold = e; render(ctx.lastQ, true); }, seq: () => ({ e: ctx.seqHold !== null ? ctx.seqHold : ctx.showE, lift: phones.lift, liftF: phones.liftF, real: f5 ? f5.real : 0 }), show: SHOW, frameStill,
    door: () => ({ lockState: door.lockState, Dend: ctx.Dend, zEnd: ctx.zEnd }), pushLen: () => ctx.pushLen, beat1: () => (out ? out.beat1 : null), beat2: () => (out ? out.beat2 : null), room: () => ({ copies: room.cells.length, tris: room.tris, visible: !!(room.O && room.O.visible) }), lockScene: () => lockScene, p4Frame: () => ({ P: ctx.P4l, D: ctx.D4 }), camera: () => camera, renderer: () => renderer, lockParts: () => ctx.lockParts, onBeat: (fn) => { onAgain = fn; } };
}
