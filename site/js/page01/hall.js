// Page 2: the hallway. Part 5 "Hallway rebuild" (26 Nov): pass 1, the space; "Hallway pass 2" (26 Nov): the frames and
// the phone framing.
// - Fixed proportions on every screen (HALL): about 2.6 wide, 3 high and 19 long, the five frames at about 4, 7, 10,
//   13 and 16 along it, alternating left, right, left, right, left. A screen only changes how much of it the lens shows
//   (one true perspective), never its shape. Pass 2: portrait screens use a narrower lens (HALL_LENS), so the walls and
//   frames fill more of a phone.
// - The sequence as you scroll: the hallway stretches out as a white sketch (the page's grid drawn into depth; a dark
//   sketch in dark mode) -> it dresses up and goes dark -> the spotlights and the ceiling's strip come on -> the frames
//   appear, lit -> you walk, and each frame opens as you reach it. The sketch's grid stays faintly on the dressed walls.
// - The dark hall (hall-looks.js): light and shine are painted into the surfaces once (paintHall), no live lights or
//   shadows. Pass 2's lighting order: the lit art is the brightest thing on screen, then its plaque; the ceiling's strip
//   is a soft line. The only live light is the studio environment, on frame 5's real phones and the door's brass lock.
// - Scrolling is walking: the camera moves along the hall only while you scroll, at one steady pace. Pass 3: the camera
//   is pre-ducked: one fixed eye height for the whole walk (per screen, a little under the frames' middles), chosen so
//   each open frame with its plaque sits centred between the strip and the caption band. It never moves up or down; on
//   portrait screens it slides gently sideways to the open frame (centred, about two thirds of the width) and back.
// - Each frame (pass 2: a real black float frame: a thin black moulding with depth, its top edge catching the light, the
//   blueprint floating inside it with a dark shadow gap all round, a soft shadow on the wall) hangs on its wall by a
//   hinge at its near edge, swings out fully to 90 degrees (square to you) as you reach it, is held open while you come
//   closer, then folds back to the wall as you pass. About a third of the hall's height. Under each, a small light
//   plaque exactly as wide as the frame (the title and the FIG line); the open frame's story line shows in a dark
//   caption band at the bottom of the screen. Pass 3: frame 5's blueprint of the two phones dresses into the real 3D
//   iPhone 18 and Galaxy S26 (local only, realphones.js), which turn slowly in the frame's spotlight.
// - The end: a wall facing you, the door centred in it (about 0.9 x 2.1), two panels, shut. Its lock (pass 2): the real
//   Cutaway Lock in polished brass (the site's one warm tone), on the door's right edge strip at handle height. The walk
//   ends standing in front of the shut door.
// (6 Dec, technical run piece 2: dive.js split) This file holds the hallway's own parts, moved out of dive.js as they
// were: its module-level pieces, and three builders that createDive (dive.js) calls where their code used to stand,
// so everything is built in the same order. They share the dive's state through ctx (dive-state.js): mutable values
// are always read and written as ctx.NAME, fixed references are taken from ctx at the top of each builder, and calls
// back into dive.js (render, layout, load) go through ctx at call time.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { FRAMES, OPENING, dimParts, MOUNT, PHONE_PAIR } from './corridor-drawings.js';
import { clamp, span, ease, ease2, easeSine, lerp, HALL, WALK, SHOW } from './dive-shared.js';
import { shadowTex, shadowsIn } from '../phones/shadows.js';

/** a frame's sizes in hall units: the sheet (blueprint and its blue margin) and the frame round it (outer) */
function frameDims(d) {
  const mg = MOUNT * d.w, MW = d.w + 2 * mg, MH = d.h + 2 * mg, A = MW / MH, e = 2 * (HALL.frame.mould + HALL.frame.gap);
  let oh = HALL.frameH, sh = oh - e, sw = sh * A, ow = sw + e;
  if (ow > HALL.frameMaxW) { ow = HALL.frameMaxW; sw = ow - e; sh = sw / A; oh = sh + e; }
  return { mg, MW, MH, sw, sh, ow, oh };
}
const DIMS = FRAMES.map((F) => frameDims(F.draw));
const SWING = Math.PI / 2;                       // fully open: square to you
const OPEN_LEN = 1.0, HOLD_LEN = 0.8, FOLD_LEN = 1.0;   // hall units walked while a frame swings out, is held open, folds back
const BLUE = '#1E4482', WHITE = '#FFFFFF';
const PLAQUE = '#F2F4F8';                        // retained for export compatibility (floating WebGL plaque disabled)
// offsets off the frame's back, in drawing units: the sheet, its lines, its words (the moulding is deeper: FD)
const ZS = 8, ZL = ZS + 3, ZT = ZS + 4;

// a label inside a drawing (mono, white) as a small texture on a plane, in drawing units (y down), at its baseline.
const mctx = document.createElement('canvas').getContext('2d');
const fontOf = (l, px) => `${l.light ? 400 : 500} ${px}px 'IBM Plex Mono', ui-monospace, monospace`;
// the labels' two fonts: loaded yet?
const LABEL_FONTS = ['500 56px "IBM Plex Mono"', '400 56px "IBM Plex Mono"'];
const labelFontsIn = () => !document.fonts || LABEL_FONTS.every((f) => document.fonts.check(f));
/** a label's ink box in drawing units (x0, x1, top, bottom), measured on the font itself */
function inkBox(l) {
  mctx.font = fontOf(l, 100); if ('letterSpacing' in mctx) mctx.letterSpacing = '6px';
  const m = mctx.measureText(l.t || ' '), k = l.size / 100;
  const w = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * k, adv = m.width * k;
  const x = l.anchor === 'middle' ? l.x - adv / 2 : l.anchor === 'end' ? l.x - adv : l.x;
  return { x0: x - m.actualBoundingBoxLeft * k, x1: x - m.actualBoundingBoxLeft * k + w, t: l.y - m.actualBoundingBoxAscent * k, b: l.y + m.actualBoundingBoxDescent * k, adv };
}
function drawLabel(c, l, fontPx, text) {
  const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  x.font = fontOf(l, fontPx); if ('letterSpacing' in x) x.letterSpacing = `${0.06 * fontPx}px`;
  x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
  const tw = x.measureText(text).width;
  x.fillText(text, l.anchor === 'middle' ? (c.width - tw) / 2 : 4, fontPx * 1.05);
}
function labelMesh(l, fontPx, aniso, reserve = '') {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const t = l.t || ' ';
  x.font = fontOf(l, fontPx); if ('letterSpacing' in x) x.letterSpacing = `${0.06 * fontPx}px`;
  const tw = Math.ceil(Math.max(x.measureText(t).width, reserve ? x.measureText(reserve).width : 0)) + 8;
  c.width = tw; c.height = Math.ceil(fontPx * 1.4);
  drawLabel(c, l, fontPx, t);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = aniso;
  const s = l.size / fontPx, pw = c.width * s, ph = c.height * s;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), mat);
  const ax = l.anchor === 'middle' ? -pw / 2 + 0 : l.anchor === 'end' ? -(pw - 8 * s) : 0;
  const cx = l.anchor === 'middle' ? l.x : l.x + ax + pw / 2 - 4 * s;
  mesh.userData = { cx, cy: l.y - fontPx * 1.05 * s + ph / 2, at: l.at, faint: !!l.faint, l, canvas: c, fontPx, text: t };
  return mesh;
}
function canvasTex(w, h, draw, srgb = false) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** a CSS colour as straight sRGB values (the hall's shaders write them to the canvas as they are) */
const rgb3 = (s) => {
  s = String(s).trim();
  if (s[0] === '#') { const h = s.length === 4 ? [...s.slice(1)].map((c) => c + c).join('') : s.slice(1, 7); return new THREE.Vector3(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255); }
  const m = s.match(/[\d.]+/g); return m ? new THREE.Vector3(m[0] / 255, m[1] / 255, m[2] / 255) : new THREE.Vector3(0.5, 0.5, 0.5);
};

/** CSS matrix3d taking the rect (0,0)-(w,h) onto the quad q (top left, top right, bottom right, bottom left) */
function quadMatrix(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  let a, b, c, d, e, f, g = 0, hh = 0;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) { a = x1 - x0; b = x3 - x0; c = x0; d = y1 - y0; e = y3 - y0; f = y0; }
  else {
    const den = dx1 * dy2 - dx2 * dy1; if (Math.abs(den) < 1e-12) return null;
    g = (dx3 * dy2 - dx2 * dy3) / den; hh = (dx1 * dy3 - dx3 * dy1) / den;
    a = x1 - x0 + g * x1; b = x3 - x0 + hh * x3; c = x0; d = y1 - y0 + g * y1; e = y3 - y0 + hh * y3; f = y0;
  }
  const n = (v) => +v.toFixed(8);
  return `matrix3d(${n(a / w)},${n(d / w)},0,${n(g / w)},${n(b / h)},${n(e / h)},0,${n(hh / h)},0,0,1,0,${n(c)},${n(f)},0,1)`;
}

/** deprecated floating museum placard (kept exported as empty string for compatibility) */
export const labelHTML = () => '';
/** single razor-sharp architectural caption band anchored below the frame (zero border-radius, 1px top hairline) */
export const bandHTML = (f) => `<div class="dive__band"><div class="dive__band-top"><p class="dive__band-k mono">${f.fig}</p><span class="dive__band-fig mono"></span></div><p class="dive__band-t display">${f.caption}</p><p class="dive__band-s">${f.story}</p></div>`;
/** reduced motion: single architectural caption directly below each still plate */
export const captionHTML = (f) => `<div class="dive__band dive__band--static"><p class="dive__band-k mono">${f.fig}</p><p class="dive__band-t display">${f.caption}</p><p class="dive__band-s">${f.story}</p></div>`;
/** corridor opening typography directly over the dark hall (crisp hairline accent, Switzer, no grey box) */
export const openingHTML = () => `<div class="dive__open"><span class="dive__open-rule" aria-hidden="true"></span><p class="dive__open-k mono">${OPENING.eyebrow}</p><p class="dive__open-l display">${OPENING.lead}</p>${OPENING.rest ? `<p class="dive__open-r">${OPENING.rest}</p>` : ''}</div>`;

// ---------- the surfaces' shader: the sketch (the page's paper and grid, exact) dressing into the dark hall (its base
// colour with subtle board-formed architectural concrete/plaster micro-grain, painted light modulated by surface
// roughness sheen, painted shade taken off, and the grid left faintly on it). Straight sRGB out, zero bumpMap derivatives. ----------
const SURF_VS = `
uniform vec3 uO, uAx, uAy, uG0; uniform vec2 uSize; uniform float uCell5, uMatTile;
varying vec2 vUv; varying vec2 vG; varying vec2 vMat;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vec3 d = w.xyz - uO, g = w.xyz - uG0;
  vUv = vec2(dot(d, uAx), dot(d, uAy)) / uSize;
  vG = vec2(dot(g, uAx), dot(g, uAy)) / uCell5;
  vMat = vec2(dot(d, uAx), dot(d, uAy)) / uMatTile;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const SURF_FS = `
uniform sampler2D uLight, uGrid, uRough; uniform vec3 uPaper, uInk, uBase, uLightCol, uWarmCol, uGridCol;
uniform float uDress, uLights, uWarm, uGain, uShade, uGridSk, uGridDr, uGridHalf, uGrain, uSheen;
varying vec2 vUv; varying vec2 vG; varying vec2 vMat;
void main() {
  float g = texture2D(uGrid, vG + uGridHalf).r;
  vec3 sketch = mix(uPaper, uInk, g * uGridSk);
  vec4 t = texture2D(uLight, vUv);
  float dv = 0.627 - texture2D(uRough, vMat).r;
  vec3 baseCol = uBase * (1.0 + dv * uGrain);
  vec3 lit = (baseCol + uLightCol * (t.r * uGain * uLights * (1.0 + dv * uSheen)) + uWarmCol * (t.g * uWarm)) * (1.0 - t.b * uShade);
  lit = mix(lit, uGridCol, g * uGridDr);
  gl_FragColor = vec4(mix(sketch, lit, uDress), 1.0);
}`;

/** Seamless procedural 1024x1024 micro-bead-blasted architectural concrete / anodized acoustic wall paneling
 *  with disciplined vertical & horizontal reveal seams (generated once, anisotropy <= 4, ZERO bumpMap). */
let cachedWallPanel = null;
function getWallPanelMap(aniso = 4) {
  if (cachedWallPanel) return cachedWallPanel;
  const N = 1024, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 0x4C2A91E3;
  const rnd = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Disciplined 2x4 architectural panel grid (512px wide x 256px high per panel) with subtle tonal variance
  const panelShift = [0.011, -0.013, -0.008, 0.014, 0.009, -0.010, 0.012, -0.012];
  const im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) {
    const row = (y >> 8) & 3;
    const ly = y & 255;
    // Crisp horizontal architectural reveal seam (2px recessed shadow groove + 1px bright chamfer catch)
    const hSeam = ly < 2 ? 0.175 : ly === 2 ? -0.055 : ly === 255 ? 0.045 : 0;
    for (let x = 0; x < N; x++) {
      const col = (x >> 9) & 1;
      const lx = x & 511;
      // Crisp vertical architectural reveal seam every 512px
      const vSeam = lx < 2 ? 0.165 : lx === 2 ? -0.048 : lx === 511 ? 0.04 : 0;
      const tone = panelShift[row * 2 + col];
      // Ultra-fine micro-bead-blasted mineral grain (zero blotchy low-frequency clouding)
      const bead = (rnd() - 0.5) * 0.042;
      const v = Math.max(96, Math.min(238, Math.round((0.627 + tone + hSeam + vSeam + bead) * 255)));
      const idx = (y * N + x) * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = v; d[idx + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  // Subtle anodized satin micro-sheen passes horizontally across each panel (seamlessly wrapped)
  for (let i = 0; i < 420; i++) {
    const x = rnd() * N, y = Math.floor(rnd() * N), len = 48 + rnd() * 220;
    const v = rnd() > 0.5 ? 174 : 146, a = 0.024 + rnd() * 0.032;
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
  cachedWallPanel = tex;
  return tex;
}

/** Seamless procedural 1024x1024 smooth dark honed slate / architectural resin floor map
 *  with clean longitudinal architectural expansion seams (generated once, anisotropy <= 4, ZERO bumpMap). */
let cachedFloorSlate = null;
function getFloorSlateMap(aniso = 4) {
  if (cachedFloorSlate) return cachedFloorSlate;
  const N = 1024, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  let seed = 0x7E3B19A5;
  const rnd = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const slabShift = [-0.008, 0.007, 0.006, -0.009];
  const im = g.createImageData(N, N), d = im.data;
  for (let y = 0; y < N; y++) {
    const row = (y >> 9) & 1;
    const ly = y & 511;
    // Subtle transverse slab control joint every 512px
    const tJoint = ly < 2 ? 0.135 : ly === 2 ? -0.042 : 0;
    for (let x = 0; x < N; x++) {
      const col = (x >> 9) & 1;
      const lx = x & 511;
      // Clean longitudinal architectural expansion seam running along corridor depth
      const lSeam = lx < 2 ? 0.185 : lx === 2 ? -0.052 : lx === 511 ? 0.045 : 0;
      const tone = slabShift[row * 2 + col];
      // Ultra-smooth honed slate/resin micro-polish (low noise so ceiling specular stays clean)
      const micro = (rnd() - 0.5) * 0.024;
      const v = Math.max(92, Math.min(234, Math.round((0.595 + tone + lSeam + tJoint + micro) * 255)));
      const idx = (y * N + x) * 4;
      d[idx] = d[idx + 1] = d[idx + 2] = v; d[idx + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  // Subtle longitudinal honed resin sheen bands running cleanly along Z
  for (let i = 0; i < 240; i++) {
    const x = Math.floor(rnd() * N), y = rnd() * N, len = 80 + rnd() * 320;
    const v = rnd() > 0.5 ? 166 : 140, a = 0.02 + rnd() * 0.028;
    g.fillStyle = `rgba(${v},${v},${v},${a.toFixed(3)})`;
    if (y + len <= N) g.fillRect(x, y, 2, len);
    else { g.fillRect(x, y, 2, N - y); g.fillRect(x, 0, 2, y + len - N); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(4, aniso || 4);
  tex.needsUpdate = true;
  cachedFloorSlate = tex;
  return tex;
}

export { DIMS, OPEN_LEN, HOLD_LEN, FOLD_LEN, inkBox, quadMatrix };

/** the painted light, the surfaces (walls, floor, ceiling, the end wall, the door's leaf), the ceiling's strip and the
 *  fixtures (createDive, before the door's lock) */
export function hallSurfaces(ctx) {
  const { LOOK, dpr, ANISO, scene, V3 } = ctx;
  // ---------- the painted light: each surface's light (R) and shade (B), in the hall's own units, painted once ----------
  function paintHall() {
    const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const surf = (wU, hU, wPx, hPx, paintL, paintS, paintW = null) => {
      const lay2 = (paint) => { const c = mk(wPx, hPx), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, wPx, hPx);
        x.setTransform(wPx / wU, 0, 0, -hPx / hU, 0, hPx); x.globalCompositeOperation = 'lighter'; paint(x); return x.getImageData(0, 0, wPx, hPx).data; };
      const a = lay2(paintL), b = lay2(paintS), wD = paintW ? lay2(paintW) : null, out = new ImageData(wPx, hPx);
      for (let i = 0; i < a.length; i += 4) { out.data[i] = a[i]; out.data[i + 1] = wD ? wD[i] : 0; out.data[i + 2] = b[i]; out.data[i + 3] = 255; }
      const c = mk(wPx, hPx); c.getContext('2d').putImageData(out, 0, 0);
      const t = new THREE.CanvasTexture(c); t.anisotropy = ANISO; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
      return t;
    };
    const wc = (a) => `rgba(255,255,255,${clamp(a)})`;
    // a soft round pool at (cx, cy), radii rx, ry, brightness a at its middle
    const blob = (x, cx, cy, rx, ry, a) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, wc(a)); g.addColorStop(0.35, wc(a * 0.72)); g.addColorStop(0.7, wc(a * 0.24)); g.addColorStop(1, wc(0)); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
    const grad = (x, x0, y0, x1, y1, gx0, gy0, gx1, gy1, stops) => { const g = x.createLinearGradient(gx0, gy0, gx1, gy1); stops.forEach(([t, a]) => g.addColorStop(t, wc(a))); x.fillStyle = g; x.fillRect(x0, y0, x1 - x0, y1 - y0); };
    const vgrad = (x, x0, x1, y0, y1, stops) => grad(x, x0, y0, x1, y1, 0, y0, 0, y1, stops);   // changes with height
    const hgrad = (x, x0, x1, y0, y1, stops) => grad(x, x0, y0, x1, y1, x0, 0, x1, 0, stops);   // changes across
    const band = (x, c, half, a, y0, y1) => hgrad(x, c - half, c + half, y0, y1, [[0, 0], [0.25, a * 0.3], [0.5, a], [0.75, a * 0.3], [1, 0]]);
    const { len, w, h, at, skirting: sk, door: d } = HALL;
    // pass 2: the light is over each frame's open place (in front of its hinge, its middle ow / 2 off the wall)
    const openAt = at.map((zc, i) => ({ left: i % 2 === 0, z: zc - DIMS[i].ow / 2, x: DIMS[i].ow / 2 }));
    const own = (left) => at.map((zc, i) => ({ zc, i })).filter(({ i }) => (i % 2 === 0) === left);
    const wall = (left) => surf(len, h, 1024, 192, (x) => {
      vgrad(x, 0, len, 0, h, [[0, 0.015], [0.55, 0.025], [0.92, 0.065], [1, 0.048]]);   // architectural upper grazing from ceiling seam
      own(left).forEach(({ zc, i }) => { blob(x, zc, HALL.hang + 0.05, DIMS[i].ow * 0.85, 0.78, 0.11); blob(x, zc - DIMS[i].ow / 2 - 0.1, 0.25, 0.5, 0.3, 0.055); });
      x.fillStyle = wc(0.085); x.fillRect(0, sk - 0.012, len, 0.012);
    }, (x) => {
      // Foreground/outer entrance walls sink into rich Anodized Carbon (#0A0B0D) + crisp cornice/floor occlusion
      hgrad(x, 0, 4.8, 0, h, [[0, 0.62], [0.55, 0.24], [1, 0]]);
      vgrad(x, 0, len, 0, 0.42, [[0, 0.54], [1, 0]]); vgrad(x, 0, len, h - 0.28, h, [[0, 0], [1, 0.42]]);
      hgrad(x, len - 0.4, len, 0, h, [[0, 0], [1, 0.36]]);
      x.fillStyle = wc(0.32); x.fillRect(0, 0, len, sk);
    });
    const floor = surf(w, len, 256, 1024, (x) => {
      // Refined honed-slate/resin center-axis specular reflection under the ceiling light seam
      band(x, w / 2, 0.64, 0.028, 0, len);
      band(x, w / 2, 0.24, 0.056, 0, len);
      band(x, w / 2, 0.068, 0.088, 0, len);
      openAt.forEach((o) => { const cx = o.left ? o.x : w - o.x; blob(x, cx, o.z - 0.25, 0.55, 0.6, 0.15); });
      blob(x, w / 2, len - 0.55, 0.85, 1.15, 0.095);
    }, (x) => {
      vgrad(x, 0, w, 0, 3.8, [[0, 0.54], [0.6, 0.19], [1, 0]]);
      hgrad(x, 0, 0.52, 0, len, [[0, 0.58], [1, 0]]); hgrad(x, w - 0.52, w, 0, len, [[0, 0], [1, 0.58]]);
      vgrad(x, 0, w, len - 0.24, len, [[0, 0], [1, 0.36]]);
    }, (x) => {
      // Subtle warm threshold bounce leading directly to the distant door
      blob(x, w / 2, len - 0.62, 0.68, 1.45, 0.085);
    });
    const ceiling = surf(w, len, 192, 1024, (x) => {
      band(x, w / 2, 0.45, 0.04, 0, len); band(x, w / 2, 0.09, 0.085, 0, len);   // crisp halo tightly framing the ceiling light seam
      openAt.forEach((o) => { const cx = o.left ? o.x : w - o.x; blob(x, cx, o.z - 0.3, 0.2, 0.2, 0.11); });
    }, (x) => {
      vgrad(x, 0, w, 0, 3.6, [[0, 0.52], [0.6, 0.18], [1, 0]]);
      hgrad(x, 0, 0.45, 0, len, [[0, 0.54], [1, 0]]); hgrad(x, w - 0.45, w, 0, len, [[0, 0], [1, 0.54]]);
      vgrad(x, 0, w, len - 0.22, len, [[0, 0], [1, 0.32]]);
    });
    const dx0 = w / 2 - d.w / 2, dx1 = w / 2 + d.w / 2, a = d.arch;
    const end = surf(w, h, 256, 296, (x) => {
      vgrad(x, 0, w, 0, h, [[0, 0.024], [0.6, 0.056], [1, 0.090]]);
      blob(x, w / 2, 2.45, 1.05, 0.95, 0.105);   // ceiling seam washes down over the distant portal
      // Crisp architectural jamb & architrave catch faces
      x.fillStyle = wc(0.085); x.fillRect(dx0 - a, 0, a, d.h + a); x.fillRect(dx1, 0, a, d.h + a); x.fillRect(dx0, d.h, d.w, a);
      // Bright transom lintel catch lip & inner jamb bevel
      x.fillStyle = wc(0.145); x.fillRect(dx0 - a, d.h + a - 0.014, d.w + 2 * a, 0.014);
      x.fillStyle = wc(0.115); x.fillRect(dx0 - 0.012, 0, 0.012, d.h); x.fillRect(dx1, 0, 0.012, d.h);
      // Precision architectural threshold plinth catch highlight at base of portal
      x.fillStyle = wc(0.13); x.fillRect(dx0 - a, 0.022, d.w + 2 * a, 0.016);
    }, (x) => {
      hgrad(x, 0, 0.42, 0, h, [[0, 0.52], [1, 0]]); hgrad(x, w - 0.42, w, 0, h, [[0, 0], [1, 0.52]]);
      vgrad(x, 0, w, 0, 0.35, [[0, 0.48], [1, 0]]); vgrad(x, 0, w, h - 0.25, h, [[0, 0], [1, 0.38]]);
      x.fillStyle = wc(0.32); x.fillRect(0, 0, dx0 - a, sk); x.fillRect(dx1 + a, 0, w - dx1 - a, sk);
      // Recessed shadow reveal groove outlining the architrave trim against the end wall
      x.fillStyle = wc(0.54);
      x.fillRect(dx0 - a - 0.018, 0, 0.018, d.h + a + 0.018);
      x.fillRect(dx1 + a, 0, 0.018, d.h + a + 0.018);
      x.fillRect(dx0 - a, d.h + a, d.w + 2 * a, 0.018);
      // Crisp floor threshold undercut
      x.fillStyle = wc(0.62); x.fillRect(dx0 - a, 0, d.w + 2 * a, 0.02);
    }, (x) => {
      // Subtle warm architectural pull framing the distant door and right-hand brass lock
      blob(x, w / 2 + 0.14, d.lock.y + 0.25, 0.88, 1.15, 0.12);
      x.fillStyle = wc(0.095); x.fillRect(dx0 - a, d.h, d.w + 2 * a, a);
    });
    const px0 = d.stile[0], px1 = d.w - d.stile[1], bv = 0.024;
    const leaf = surf(d.w, d.h, 256, 512, (x) => {
      vgrad(x, 0, d.w, 0, d.h, [[0, 0.028], [1, 0.088]]);
      blob(x, d.w - d.stile[1] / 2, d.lock.y, 0.24, 0.28, 0.105);
      // Crisp twin recessed architectural panels with machined top/left catch bevels
      d.panels.forEach(([y0, y1]) => {
        x.fillStyle = wc(0.145); x.fillRect(px0, y1 - bv, px1 - px0, bv); x.fillRect(px0, y0, bv, y1 - y0);
        x.fillStyle = wc(0.036); x.fillRect(px0 + bv, y0 + bv, px1 - px0 - 2 * bv, y1 - y0 - 2 * bv);
      });
      // Subtle top door rail specular highlight
      x.fillStyle = wc(0.11); x.fillRect(0.012, d.h - 0.024, d.w - 0.024, 0.012);
    }, (x) => {
      d.panels.forEach(([y0, y1]) => { x.fillStyle = wc(0.62); x.fillRect(px0, y0, px1 - px0, bv); x.fillRect(px1 - bv, y0, bv, y1 - y0); });
      // Deep perimeter door jamb shadow reveal so door leaf separates cleanly like a scale model
      x.fillStyle = wc(0.84); x.fillRect(0, 0, 0.015, d.h); x.fillRect(d.w - 0.015, 0, 0.015, d.h); x.fillRect(0, d.h - 0.015, d.w, 0.015);
      x.fillStyle = wc(0.72); x.fillRect(0, 0, d.w, 0.024);
      vgrad(x, 0, d.w, 0, 0.36, [[0, 0.32], [1, 0]]);
    }, (x) => {
      // Subtle warm brass-handle focal halo on the distant door leaf
      blob(x, d.w - d.stile[1] * 0.55, d.lock.y, 0.34, 0.44, 0.18);
      blob(x, d.w * 0.52, d.h * 0.6, 0.55, 0.9, 0.08);
    });
    return { left: wall(true), right: wall(false), floor, ceiling, end, leaf };
  }
  const PT = paintHall();

  // ---------- the surfaces: walls, floor, ceiling, the end wall and the door's leaf, one shader each ----------
  const gridTex = new THREE.CanvasTexture(document.createElement('canvas'));
  gridTex.wrapS = gridTex.wrapT = THREE.RepeatWrapping; gridTex.minFilter = THREE.LinearMipmapLinearFilter; gridTex.anisotropy = ANISO; gridTex.flipY = false;
  const wallPanelMap = getWallPanelMap(ANISO);
  const floorSlateMap = getFloorSlateMap(ANISO);
  ctx.concreteMap = wallPanelMap;
  ctx.floorMap = floorSlateMap;
  const surfSpec = LOOK.surface || { tile: 2.6, wall: [0.075, 0.24], floor: [0.065, 0.34], ceiling: [0.04, 0.14], end: [0.07, 0.22], door: [0.025, 0.12] };
  const shared = {
    uGrid: { value: gridTex }, uRough: { value: wallPanelMap }, uMatTile: { value: 260 },
    uPaper: { value: V3(0.96, 0.97, 0.98) }, uInk: { value: V3(0.07, 0.07, 0.07) }, uDress: { value: 0 }, uLights: { value: 0 },
    uLightCol: { value: V3(...LOOK.light) }, uWarmCol: { value: V3(0.86, 0.72, 0.50) }, uWarm: { value: 0 },
    uGain: { value: LOOK.gain }, uShade: { value: LOOK.shade }, uG0: { value: V3() }, uCell5: { value: 100 },
    uGridSk: { value: LOOK.grid.sketch }, uGridDr: { value: LOOK.grid.dressed }, uGridCol: { value: rgb3(LOOK.grid.dressedColor) }, uGridHalf: { value: 0 },
  };
  const surfMat = (baseCss, tex, [grain, sheen] = [0.075, 0.24], offset = true, roughMap = wallPanelMap) => new THREE.ShaderMaterial({
    uniforms: { ...shared, uRough: { value: roughMap }, uLight: { value: tex }, uBase: { value: rgb3(baseCss) }, uGrain: { value: grain }, uSheen: { value: sheen }, uO: { value: V3() }, uAx: { value: V3() }, uAy: { value: V3() }, uSize: { value: new THREE.Vector2(1, 1) } },
    vertexShader: SURF_VS, fragmentShader: SURF_FS, side: THREE.DoubleSide, polygonOffset: offset, polygonOffsetFactor: offset ? 1 : 0, polygonOffsetUnits: offset ? 2 : 0,
  });
  const surfMesh = (mat, order = -2) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); m.renderOrder = order; scene.add(m); return m; };
  const S = {
    l: surfMesh(surfMat(LOOK.wall, PT.left, surfSpec.wall, true, wallPanelMap)),
    r: surfMesh(surfMat(LOOK.wall, PT.right, surfSpec.wall, true, wallPanelMap)),
    f: surfMesh(surfMat(LOOK.floor, PT.floor, surfSpec.floor, true, floorSlateMap)),
    c: surfMesh(surfMat(LOOK.ceiling, PT.ceiling, surfSpec.ceiling, true, wallPanelMap)),
    e: surfMesh(surfMat(LOOK.end, PT.end, surfSpec.end, true, wallPanelMap)),
  };
  const leaf = surfMesh(surfMat(LOOK.door, PT.leaf, surfSpec.door, false, wallPanelMap), -1);
  let gridKey = '';
  function makeGrid() {
    const T = Math.max(16, Math.round(5 * ctx.gu * dpr)), key = `${T}`; if (key === gridKey) return; gridKey = key;
    const c = document.createElement('canvas'); c.width = c.height = T; const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, T, T);
    for (let k = 4; k >= 0; k--) { const v = k === 0 ? 255 : 128, p = Math.round(k * T / 5); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, p, T, 1); x.fillRect(p, 0, 1, T); }
    gridTex.image = c; gridTex.needsUpdate = true; shared.uGridHalf.value = 0.5 / T;
  }
  /** each surface's own axes: the painted light's origin and size (hall units in px), the grid's axes */
  function placeSurfaces() {
    shared.uG0.value.set(-ctx.W / 2, ctx.H / 2, 0); shared.uCell5.value = 5 * ctx.gu;
    shared.uMatTile.value = (surfSpec.tile || 2.2) * ctx.K;
    const set = (m, o, ax, ay, sx, sy) => { const u = m.material.uniforms; u.uO.value.copy(o); u.uAx.value.copy(ax); u.uAy.value.copy(ay); u.uSize.value.set(sx, sy); };
    set(S.l, V3(0, ctx.FY, 0), V3(0, 0, -1), V3(0, 1, 0), ctx.L, ctx.CY - ctx.FY); set(S.r, V3(0, ctx.FY, 0), V3(0, 0, -1), V3(0, 1, 0), ctx.L, ctx.CY - ctx.FY);
    set(S.f, V3(-ctx.X, 0, 0), V3(1, 0, 0), V3(0, 0, -1), 2 * ctx.X, ctx.L); set(S.c, V3(-ctx.X, 0, 0), V3(1, 0, 0), V3(0, 0, -1), 2 * ctx.X, ctx.L);
    set(S.e, V3(-ctx.X, ctx.FY, 0), V3(1, 0, 0), V3(0, 1, 0), 2 * ctx.X, ctx.CY - ctx.FY);
    set(leaf, V3(-HALL.door.w / 2 * ctx.K, ctx.FY, 0), V3(1, 0, 0), V3(0, 1, 0), HALL.door.w * ctx.K, HALL.door.h * ctx.K);
  }

  // ---------- the dressing: the ceiling's light strip (a soft line), a small fixture over each frame's open place ----------
  const basic = (css, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(css), transparent: true, depthWrite: true, toneMapped: false, ...o });
  // the strip is cut round every word on screen, like the hairlines (its shader drops the pixels inside the cuts)
  const stripMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { uC: { value: V3() }, uA: { value: 1 }, uCut: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1, -1)) }, uN: { value: 0 } },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uC; uniform float uA; uniform vec4 uCut[8]; uniform int uN;
      void main(){ for (int i = 0; i < 8; i++) { if (i >= uN) break; vec4 r = uCut[i]; if (gl_FragCoord.x > r.x && gl_FragCoord.x < r.z && gl_FragCoord.y > r.y && gl_FragCoord.y < r.w) discard; }
        gl_FragColor = vec4(uC, uA); }` });
  const stripCol = (t) => stripMat.uniforms.uC.value.copy(rgb3(LOOK.strip[0])).lerp(rgb3(LOOK.strip[1]), t);
  let cutRects = [];
  /** the screen rects (CSS px) the strip is cut round, as device-pixel rects for its shader (origin bottom left) */
  function cutStrip(rects) {
    cutRects = rects.slice(0, 8); const u = stripMat.uniforms; u.uN.value = cutRects.length;
    cutRects.forEach((r, i) => u.uCut.value[i].set(r.l * dpr, (ctx.H - r.b) * dpr, r.r * dpr, (ctx.H - r.t) * dpr));
  }
  /** a screen segment's pieces outside the rects (default: the strip's cuts) */
  function cut2D(A, B, rects = cutRects) {
    const dx = B[0] - A[0], dy = B[1] - A[1], cuts = [];
    for (const r of rects) { let t0 = 0, t1 = 1;
      const ok = [[-dx, A[0] - r.l], [dx, r.r - A[0]], [-dy, A[1] - r.t], [dy, r.b - A[1]]].every(([p, q]) => { if (Math.abs(p) < 1e-9) return q >= 0; const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true; });
      if (ok && t1 > t0) cuts.push([t0, t1]); }
    cuts.sort((p, q) => p[0] - q[0]); const keep = []; let at = 0;
    for (const [c0, c1] of cuts) { if (c0 > at) keep.push([at, c0]); at = Math.max(at, c1); }
    if (at < 1) keep.push([at, 1]);
    return keep.map(([a, b]) => [[A[0] + dx * a, A[1] + dy * a, A[2]], [A[0] + dx * b, A[1] + dy * b, B[2]]]);
  }
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), stripMat); strip.rotation.x = Math.PI / 2; strip.renderOrder = 0; scene.add(strip);
  const fixtures = HALL.at.map((zc, i) => {
    const g = new THREE.Group(), r = HALL.fixture.r, hh = HALL.fixture.h, fixMat = basic(LOOK.fixture), lensMat = basic(LOOK.lens[0]);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.15, hh, 20), fixMat); can.position.y = -hh / 2; g.add(can);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 20), lensMat); lens.rotation.x = Math.PI / 2; lens.position.y = -hh - 0.001; g.add(lens);
    g.userData = { zc, i, left: i % 2 === 0, fixMat, lensMat }; scene.add(g); return g;
  });
  return { PT, shared, S, leaf, makeGrid, placeSurfaces, basic, stripMat, stripCol, cutStrip, cut2D, strip, fixtures };
}

/** the static hairlines (createDive, after the door's lock), the projection helpers and the knockout */
export function hallEdges(ctx) {
  const { LOOK, scene, camera, lmat, segGeo } = ctx;
  // the static hairlines: the hall's edges, its skirting, the door and its panels (cut round every word on screen)
  // Fixed-capacity LineSegmentsGeometry allocated once and updated in place (no per-frame dispose/reallocate).
  const MAX_SEGS = 256;
  const edgeMat = lmat({ opacity: LOOK.edges.sketch });
  const edgeGeo = segGeo(new Float32Array(MAX_SEGS * 6));
  edgeGeo.instanceCount = 0;
  const edges = new LineSegments2(edgeGeo, edgeMat);
  edges.frustumCulled = false; edges.visible = false; edges.renderOrder = 1; scene.add(edges);

  const v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  /** a world point's screen position and its depth in front of the camera (negative: behind) */
  const proj = (x, y, z) => { v4.set(x, y, z).applyMatrix4(camera.matrixWorldInverse); const dz = -v4.z; v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * ctx.W, (1 - v3.y) / 2 * ctx.H, dz]; };
  const P3 = (f, x, y, z = ZS) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(f.panel.matrixWorld); return proj(p.x, p.y, p.z); };

  /** the knockout: the static hairlines, cut where they would pass within half a cell of a word on screen */
  function knockout(rects) {
    const k = `${rects.map((r) => `${r.l | 0},${r.t | 0},${r.r | 0},${r.b | 0}`).join(';')}|${camera.position.x.toFixed(2)},${camera.position.y.toFixed(2)},${camera.position.z.toFixed(2)}|${ctx.depthNow.toFixed(2)}`;
    if (k === ctx.knockKey) return; ctx.knockKey = k;
    const ib = edgeGeo.attributes.instanceStart.data, arr = ib.array, cap = arr.length;
    let n = 0;
    const put = (x0, y0, z0, x1, y1, z1) => {
      if (n + 6 > cap) return;
      arr[n] = x0; arr[n + 1] = y0; arr[n + 2] = z0; arr[n + 3] = x1; arr[n + 4] = y1; arr[n + 5] = z1; n += 6;
    };
    const near = camera.near * 1.01;
    for (let si = 0; si < ctx.staticBase.length; si++) {
      let [ax, ay, az, bx, by, bz] = ctx.staticBase[si];
      let A = proj(ax, ay, az), B = proj(bx, by, bz);
      if (A[2] < near && B[2] < near) continue;
      if (A[2] < near || B[2] < near) {   // clip at the near plane
        const t = (near - A[2]) / (B[2] - A[2]), cx = lerp(ax, bx, t), cy = lerp(ay, by, t), cz = lerp(az, bz, t);
        if (A[2] < near) { ax = cx; ay = cy; az = cz; A = proj(ax, ay, az); } else { bx = cx; by = cy; bz = cz; B = proj(bx, by, bz); }
      }
      if (!rects.length) { put(ax, ay, az, bx, by, bz); continue; }
      const cuts = [];
      for (const r of rects) {
        let t0 = 0, t1 = 1; const dx = B[0] - A[0], dy = B[1] - A[1];
        const ok = [[-dx, A[0] - r.l], [dx, r.r - A[0]], [-dy, A[1] - r.t], [dy, r.b - A[1]]].every(([p, q]) => {
          if (Math.abs(p) < 1e-9) return q >= 0;
          const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } return true;
        });
        if (ok && t1 > t0) cuts.push([t0, t1]);
      }
      if (!cuts.length) { put(ax, ay, az, bx, by, bz); continue; }
      cuts.sort((p, q) => p[0] - q[0]);
      const keep = []; let at = 0;
      for (const [c0, c1] of cuts) { if (c0 > at) keep.push([at, c0]); at = Math.max(at, c1); }
      if (at < 1) keep.push([at, 1]);
      const to3 = (sp) => (sp / B[2]) / ((1 - sp) / A[2] + sp / B[2]);
      for (const [s0, s1] of keep) { const t0 = to3(s0), t1 = to3(s1); put(lerp(ax, bx, t0), lerp(ay, by, t0), lerp(az, bz, t0), lerp(ax, bx, t1), lerp(ay, by, t1), lerp(az, bz, t1)); }
    }
    const segs = n / 6;
    ib.needsUpdate = true;
    edgeGeo.instanceCount = segs;
    edges.visible = segs > 0;
    edges.userData.pos = arr.subarray(0, n);
  }
  return { edgeMat, edges, v4, proj, P3, knockout };
}

/** the frames, frame 5's real phones, the drawings' labels, the theme, the walk's helpers, a frame's state, the
 *  phones' and the frames' boxes, readability (createDive, after beat 5) */
export function hallFrames(ctx) {
  const { base, canvas, renderer, dpr, ANISO, scene, camera, phoneScene, lmat, segGeo, shared, basic, proj, P3 } = ctx;
  // ---------- the frames: a blueprint sheet each, in a black float frame, on a hinge, a plaque under it ----------
  // the soft shadows' two alpha maps, blurred rounded rectangles (8 Dec: baked pictures, phones/shadows.js; load() waits
  // for them, and should the hall ever be drawn from the scroll before they are in, it is drawn again, as for the fonts)
  const blobMap = shadowTex('hallBlob'), shadowMap = shadowTex('hallFrame');
  shadowsIn('hallBlob', 'hallFrame').then(() => { if (ctx.lastScrollRender) { try { ctx.render(ctx.lastQ, true); } catch (e) { console.warn('[dive] shadows', e); } } });
  // the spotlight on the art: brightest a little above its middle, falling off to its edges
  const spotMap = canvasTex(128, 128, (x, w, h) => { const g = x.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.42, w * 0.78); g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#e2e2e2'); g.addColorStop(1, '#a8a8a8'); x.fillStyle = g; x.fillRect(0, 0, w, h); }, true);
  // the moulding's face: near-black, a shade lighter at the top, its top edge catching the light
  const mouldMap = canvasTex(64, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#24262B'); g.addColorStop(0.12, '#17191C'); g.addColorStop(1, '#0B0C0E'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const t = x.createLinearGradient(0, 0, 0, 6); t.addColorStop(0, 'rgba(206,211,220,1)'); t.addColorStop(0.45, 'rgba(150,155,164,.85)'); t.addColorStop(1, 'rgba(60,63,70,0)'); x.fillStyle = t; x.fillRect(0, 0, w, 7);
  }, true);
  const frames = FRAMES.map((F, i) => {
    const d = F.draw, dims = DIMS[i];
    const pivot = new THREE.Group(), panel = new THREE.Group(); pivot.add(panel); scene.add(pivot);
    const left = i % 2 === 0;
    const mats = [];
    const own = (m, b = 1) => { m.transparent = true; m.userData.base = b; mats.push(m); return m; };
    const mesh = (geo, m, order, parent = panel) => { const o = new THREE.Mesh(geo, m); o.renderOrder = order; parent.add(o); return o; };
    const backing = mesh(new THREE.PlaneGeometry(1, 1), own(basic('#060708')), 1);
    const shadow = mesh(new THREE.PlaneGeometry(1, 1), own(new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: shadowMap, depthWrite: false, toneMapped: false }), 0.85), 2);
    const sheetMat = own(new THREE.MeshBasicMaterial({ map: spotMap, toneMapped: false }));
    const sheet = mesh(new THREE.PlaneGeometry(1, 1), sheetMat, 3); sheet.position.z = ZS;
    const ringMat = own(new THREE.MeshBasicMaterial({ map: mouldMap, toneMapped: false }));
    const sideMat = own(basic('#141518')), innerMat = own(basic('#0A0B0C'));
    const ring = mesh(new THREE.BufferGeometry(), ringMat, 6);
    const bars = [0, 1, 2, 3].map((k) => mesh(new THREE.BoxGeometry(1, 1, 1), [sideMat, sideMat, k === 1 ? innerMat : sideMat, k === 0 ? innerMat : sideMat, sideMat, sideMat], 5));
    const plateMat = own(basic(PLAQUE), 0);
    const plate = mesh(new THREE.PlaneGeometry(1, 1), plateMat, 3);
    plate.visible = false;
    const drawMat = lmat({ opacity: 1, depthWrite: false });   // (no depth: a faded line must never cut the real phones drawn after it)
    const drawing = new LineSegments2(segGeo([]), drawMat); drawing.geometry.instanceCount = 0; drawing.renderOrder = 4; panel.add(drawing);
    const dimMat = lmat({ opacity: 1, depthWrite: false });
    const dims_ = new LineSegments2(segGeo([]), dimMat); dims_.visible = false; dims_.renderOrder = 4; panel.add(dims_);
    const fills = (d.fills || []).map((c) => { const m = own(new THREE.MeshBasicMaterial({ color: 0xffffff, depthWrite: false, toneMapped: false }), c.alpha); const o = mesh(new THREE.CircleGeometry(c.r, 24), m, 5); o.userData = c; return o; });
    // its soft shadow on the wall: where it hangs, narrowing to the hinge as it opens
    const wsMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: blobMap, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 });
    const wshadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wsMat); wshadow.renderOrder = -1; scene.add(wshadow);
    return { F, d, i, left, dims, MW: dims.MW, MH: dims.MH, mgx: dims.mg, mgy: dims.mg, k: 1, pivot, panel, backing, shadow, sheet, ring, bars, plate, drawing, dims_, dimSegs: [], dimAt: Infinity, labels: [], fills, wshadow, wsMat,
      drawMat, dimMat, mats, sheetMat, plateMat, FD: 1, OX: 1, OY: 1, real: 0, blobs: null };
  });
  const U = (f, u) => -f.MW / 2 + f.mgx + u, V = (f, v) => f.MH / 2 - f.mgy - v;
  /** the frame at its size (drawing units): the drawing's segments, the sheet, the shadow gap, the moulding, the plate */
  function buildFrame(f, l) {
    const s = ctx.K / f.k, g = HALL.frame.gap * s, m = HALL.frame.mould * s, FD = HALL.frame.depth * s;
    const ix = f.MW / 2 + g, iy = f.MH / 2 + g, ox = ix + m, oy = iy + m;
    f.FD = FD; f.OX = ox; f.OY = oy;
    f.sheet.scale.set(f.MW, f.MH, 1);
    f.backing.scale.set(2 * ix, 2 * iy, 1); f.backing.position.z = 0.6;
    f.shadow.scale.set(f.MW + 2.2 * g, f.MH + 2.2 * g, 1); f.shadow.position.set(0, -0.35 * g, 1.2);
    const pos = new Float32Array(f.d.segs.length * 6);
    f.d.segs.forEach(([a, b, c, e], k) => pos.set([U(f, a), V(f, b), ZL, U(f, c), V(f, e), ZL], k * 6));
    const n = f.drawing.geometry.instanceCount; f.drawing.geometry.dispose(); f.drawing.geometry = segGeo(pos); f.drawing.geometry.instanceCount = n;
    f.fills.forEach((o) => { o.position.set(U(f, o.userData.cx), V(f, o.userData.cy), ZL + 0.2); });
    // the moulding: its face (a ring, the top edge lit) and its four bars (their depth)
    const sh = new THREE.Shape(); sh.moveTo(-ox, -oy); sh.lineTo(ox, -oy); sh.lineTo(ox, oy); sh.lineTo(-ox, oy); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-ix, -iy); hole.lineTo(-ix, iy); hole.lineTo(ix, iy); hole.lineTo(ix, -iy); hole.closePath(); sh.holes.push(hole);
    const rg = new THREE.ShapeGeometry(sh), uv = rg.attributes.uv, p = rg.attributes.position;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (p.getX(k) + ox) / (2 * ox), (p.getY(k) + oy) / (2 * oy));
    f.ring.geometry.dispose(); f.ring.geometry = rg; f.ring.position.z = FD;
    const bd = FD - 0.5;
    [[0, oy - m / 2, 2 * ox, m], [0, -oy + m / 2, 2 * ox, m], [-ox + m / 2, 0, m, 2 * iy], [ox - m / 2, 0, m, 2 * iy]].forEach(([x, y, w, h], k) => { f.bars[k].scale.set(w, h, bd); f.bars[k].position.set(x, y, bd / 2); });
    // floating WebGL white museum placard removed (replaced by single architectural caption band below the frame)
    f.plate.visible = false;
  }

  // ---------- frame 5 (pass 3): the real phones, live, on their own blueprint outlines (realphones.js; local only) ----------
  const f5 = frames.find((f) => f.d.region);
  const phones = { state: 'idle', list: [], root: new THREE.Group(), mix: 0, yaw: 0, yaws: [0, 0], lift: 0, liftF: 0.1, mats: [], off: new THREE.Vector3() };
  phones.root.matrixAutoUpdate = false; phones.root.visible = false; phoneScene.add(phones.root);
  if (f5) f5.blobs = PHONE_PAIR.phones.map(() => { const m = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: blobMap, transparent: true, depthWrite: false, toneMapped: false, opacity: 0 }); const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); b.renderOrder = 4; b.visible = false; f5.panel.add(b); return b; });
  let phonesP = null;
  /** the phones load early (page.js: from page 1's X-ray on, in a pause; at once when the hallway starts), parse off the
   *  main thread, upload their textures one per frame and compile, so the walk never stalls on them */
  function loadPhones(b = base) {
    if (phonesP || !f5) return phonesP || Promise.resolve(phones.state);
    phones.state = 'loading';
    phonesP = (async () => {
      try {
        const mark = (n) => { try { performance.mark(`phones:${n}`); } catch (e) {} };
        mark('start');
        const R = await import('../phones/realphones.js'); mark('code');
        R.offThread?.();
        const list = await Promise.all(PHONE_PAIR.phones.map((p) => R.loadPhone(p.key, { base: b })));
        mark('parsed');
        if (list.some((p) => p.missing)) { phones.state = 'missing'; return phones.state; }
        const screens = [R.screenTexture('client'), R.screenTexture('owner')];
        screens.forEach((tex) => { tex.userData.onRedraw = () => { try { renderer.initTexture(tex); } catch (e) {} if (ctx.lastScrollRender) { try { ctx.render(ctx.lastQ, true); } catch (e) {} } }; });
        // the iPhone's back: its logo was flattened into a plain grey panel; it gets a frosted glass back instead (matte
        // glass with a fine grain under a clear coat)
        const grain = canvasTex(256, 256, (x, w, h) => { const im = x.createImageData(w, h); for (let i = 0; i < im.data.length; i += 4) { const v = 120 + Math.random() * 60; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); });
        grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(6, 12);
        const frosted = new THREE.MeshPhysicalMaterial({ name: 'frosted-back', color: new THREE.Color('#CFCDC6'), metalness: 0, roughness: 0.42, roughnessMap: grain,
          clearcoat: 1, clearcoatRoughness: 0.16, ior: 1.5, specularIntensity: 1, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff'), envMapIntensity: 1.2 });
        const glassBacks = [];
        list.forEach((p) => p.obj.traverse((m) => {
          if (!m.isMesh || m.material?.name !== 'COLOUR_Silver_Backpanel') return;
          m.material = frosted;
          if (/logo/i.test(m.name) || /logo/i.test(m.parent?.name || '') || m.name !== 'Back_Panel' && !/back_panel/i.test(m.parent?.name || '')) return;
          // a real glass back: one frosted sheet laid just proud of the whole panel (so the seam where the logo was
          // flattened in never shows); the camera plateau stands higher and stays on top of it
          const g = m.geometry; g.computeBoundingBox(); const bb = g.boundingBox, w2 = (bb.max.x - bb.min.x) / 2, h2 = (bb.max.y - bb.min.y) / 2, r = Math.min(w2, h2) * 0.34;
          const sh = new THREE.Shape(); sh.moveTo(-w2 + r, -h2); sh.lineTo(w2 - r, -h2); sh.absarc(w2 - r, -h2 + r, r, -Math.PI / 2, 0); sh.lineTo(w2, h2 - r); sh.absarc(w2 - r, h2 - r, r, 0, Math.PI / 2);
          sh.lineTo(-w2 + r, h2); sh.absarc(-w2 + r, h2 - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w2, -h2 + r); sh.absarc(-w2 + r, -h2 + r, r, Math.PI, 1.5 * Math.PI);
          const sheet = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), frosted.clone());
          sheet.material.side = THREE.DoubleSide; sheet.name = 'glass-back';
          const c = bb.getCenter(new THREE.Vector3()), out = (bb.max.z - bb.min.z) * 0.02 + 0.03;
          sheet.position.set(c.x, c.y, bb.min.z - out); sheet.rotation.y = Math.PI;   // the back faces -z
          glassBacks.push([m, sheet]);
        }));
        glassBacks.forEach(([m, sheet]) => m.add(sheet));
        list.forEach((p, k) => {
          p.obj.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.transparent = true; m.material.userData.base = m.material.opacity; phones.mats.push(m.material); } });
          R.setScreen(p, screens[k % screens.length]);
          if (p.screen) { p.screen.material.transparent = true; p.screen.material.userData.base = 1; phones.mats.push(p.screen.material); }
          const pv = new THREE.Group(); pv.add(p.obj); phones.root.add(pv);
          phones.list.push({ ...p, pivot: pv, spec: PHONE_PAIR.phones[k] });
        });
        await ctx.envP;
        const texs = new Set(); phones.root.traverse((m) => { if (m.isMesh) ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'clearcoatNormalMap'].forEach((k) => m.material[k] && texs.add(m.material[k])); });
        for (const t of texs) { renderer.initTexture(t); await new Promise((r) => requestAnimationFrame(r)); }
        mark('textures');
        phones.root.visible = true;
        try { await renderer.compileAsync(phoneScene, camera); } catch (e) { try { renderer.compile(phoneScene, camera); } catch (e2) {} }
        phones.root.visible = false; mark('compiled');
        placePhones();
        phones.state = 'ready';
        phones.warm = true; idleWarm();
        // a load event, not a scroll position: if frame 5's show is already past its real point, a short cross-fade
        { const l5 = ctx.lay && ctx.lay[ctx.lay.length - 1], e5 = l5 ? showAt(l5, camZ(ctx.lastQ) + l5.hd) : 0; if (e5 > SHOW.real[0]) { phones.mix = 0; liveTo(1); } else phones.mix = 1; }
        ctx.render(ctx.lastQ, true);
      } catch (e) { console.warn('[dive] phones', e); phones.state = 'missing'; }
      return phones.state;
    })();
    return phonesP;
  }
  /** each phone over its own blueprint outline on frame 5's sheet (the drawing is in millimetres x M) */
  function placePhones() {
    if (!f5 || !phones.list.length) return;
    const R = PHONE_PAIR.region, rg = f5.d.region, M = rg.M;
    phones.list.forEach((p) => {
      const sp = p.spec, cx = sp.x + sp.w / 2, cy = sp.y + sp.h / 2;
      const u_ = U(f5, rg.u + (cx - R.x0) * M), v_ = V(f5, rg.v + (R.y1 - cy) * M);
      p.pivot.position.set(u_, v_, ZT + 4 + (p.size?.z || 8) * M / 2); p.pivot.scale.setScalar(M);
      p.home = { u: u_, v: v_ };
    });
  }
  let warmT = 0;
  function idleWarm() {
    clearTimeout(warmT);
    if (!phones.warm) return;
    if (performance.now() - ctx.lastScrollRender < 220) { warmT = setTimeout(idleWarm, 120); return; }
    phones.warmNow = true; ctx.render(ctx.lastQ, true); phones.warmNow = false; phones.warm = false;
    try { performance.mark('phones:warmed'); } catch (e) {}
  }
  // the phones' first appearance if they finish loading while frame 5 is open: a short cross-fade (a load event)
  let liveRaf = 0;
  function liveTo(t) {
    cancelAnimationFrame(liveRaf); const from = phones.mix, t0 = performance.now();
    const step = () => { const k = clamp((performance.now() - t0) / 420); phones.mix = lerp(from, t, ease2(k)); ctx.render(ctx.lastQ, true); if (k < 1) liveRaf = requestAnimationFrame(step); };
    liveRaf = requestAnimationFrame(step);
  }
  // frame 5's show (pass 3, scroll-driven since pass 3b, Part 5 "The scroll drives the stage"): once frame 5 is fully open
  // the camera stops walking (page.js holds the walk for SHOW.len screens) and the scroll drives the show: the scribble
  // draws, the phones turn real and lift OUT of the frame towards you (along your line of sight, so they grow without
  // drifting: past the frame's front, breaking it on purpose), a soft shadow left on the sheet; then each makes ONE full
  // turn, about 1.5 screens of scroll each, the Android a beat behind the iPhone, ending on its front with the booking app;
  // then the walk resumes. Scrolling back plays it in reverse. Positions are screens of scroll into the hold (page.js
  // passes them to render as `show`). Folding the frame takes them back in. Reduced motion: page.js shows the still.
  const motionQ = matchMedia('(prefers-reduced-motion: reduce)');
  /** how far into frame 5's show (screens into the hold): from page.js while walking; without it (the asset sheet, the
   *  stills) the show is at its start before the frame is fully open and at its end after */
  const showAt = (l, D) => (ctx.seqHold !== null ? ctx.seqHold : ctx.showE !== null ? ctx.showE : D <= l.Dread + 1e-6 ? SHOW.len : 0);
  /** frame 5 as you walk (see SHOW) */
  function phoneFrame(f, l, D, op, st) {
    const live = phones.state === 'ready' && !st;
    const fold = 1 - ease2(span(D, l.Dc, l.Dc - 0.6 * (l.Dc - l.Dg)));   // folding the frame takes them back in
    let e = ctx.forced ? SHOW.len : showAt(l, D);
    if (motionQ.matches && e > 0) e = SHOW.len;   // reduced motion: front on, no turn
    f.real = live || ctx.forced ? ease2(span(e, ...SHOW.real)) * (ctx.forced ? 1 : fold) : 0;
    phones.lift = live || ctx.forced ? ease2(span(e, ...SHOW.lift)) * (ctx.forced ? 1 : fold) : 0;
    phones.yaws = SHOW.turn.map(([t0, t1], k) => {
      const spin = 2 * Math.PI * easeSine(span(e, t0, t1));
      // Gentle sculptural hero toe-in after spin finishes so both front screens stay 100% crisp & readable at F4T..F4E
      const settle = easeSine(span(e, t1, t1 + 0.22)) * (1 - easeSine(span(e, SHOW.len - 0.25, SHOW.len)));
      return spin + (k === 0 ? 0.11 : -0.11) * settle;
    });
    phones.yaw = phones.yaws[0];
    const a = live || ctx.forced ? f.real * phones.mix * op : 0;
    phones.root.visible = a > 0.002 && f.pivot.visible;
    if (live || ctx.forced) {
      phones.mats.forEach((m) => { m.opacity = m.userData.base * a; });
      phones.list.forEach((p, k) => {
        const yaw = phones.yaws[k]; p.pivot.rotation.y = yaw;
        p.pivot.position.x = p.home.u + (k ? 1 : -1) * (phones.spread || 0) * phones.lift;   // the iPhone out to the left, the Android to the right
        // their soft shadow on the sheet: further down and wider, softer, as they lift away from it
        const b = f.blobs[k], sz = p.size || { x: 78, y: 163, z: 8 }, M = f.d.region.M, wv = (sz.x * Math.abs(Math.cos(yaw)) + sz.z * Math.abs(Math.sin(yaw))) * M, L = phones.lift;
        b.visible = phones.root.visible; b.material.opacity = (0.36 - 0.12 * L) * a;
        b.position.set(p.pivot.position.x + 4 + 10 * L, p.home.v - 8 - 26 * L, ZS + 1.5); b.scale.set(wv * (1 + 0.3 * L) * 256 / 136, sz.y * M * (1 + 0.12 * L) * 512 / 392, 1);
      });
    }
    f.blobs.forEach((b) => { if (!(live || ctx.forced)) b.visible = false; });
  }
  /** where the lifted phones are: the offset that carries them towards the camera (a share of the way, liftF at full) */
  function phoneOffset() {
    if (!f5) return phones.off.set(0, 0, 0);
    const rg = f5.d.region, c = new THREE.Vector3(U(f5, rg.u + rg.w / 2), V(f5, rg.v + rg.h / 2), ZT).applyMatrix4(f5.panel.matrixWorld);
    return phones.off.copy(camera.position).sub(c).multiplyScalar(phones.lift * phones.liftF);
  }
  /** reduced motion: frame 5 still, the real phones standing out of it, front on (a JPEG of the frame and a little of the
   *  hall round it); null without the phone files */
  async function frameStill(i, w, h, opts = {}) {
    await ctx.load();
    if ((await loadPhones()) !== 'ready') return null;
    return ctx.shot(() => {   // (drawn again after a lost context is restored: dive.js)
      ctx.layout(w, h, { strip: 0, noTitleblock: true, ...opts });
      const l = ctx.lay[i], f = frames[i], mix = phones.mix;
      // 10 Dec: the phones fully in for this draw, whatever their load's cross-fade is at. loadPhones starts that fade
      // from nothing in the very tick that lets this still go on (liveTo: 420 ms), so the still showed the empty
      // mount. The fade's own value is put back after the draw
      phones.mix = 1;
      ctx.forced = true; f.plate.visible = false; ctx.render(qAtD(l, l.Dc));
      const q4 = visiblePoly(f) || [[0, 0], [w, h]], xs = q4.map((p) => p[0]), ys = q4.map((p) => p[1]);
      const m = 0.1 * (Math.max(...xs) - Math.min(...xs)), x0 = Math.max(0, Math.min(...xs) - m), y0 = Math.max(0, Math.min(...ys) - m), x1 = Math.min(w, Math.max(...xs) + m), y1 = Math.min(h, Math.max(...ys) + m);
      const c = document.createElement('canvas'); c.width = Math.round((x1 - x0) * dpr); c.height = Math.round((y1 - y0) * dpr);
      c.getContext('2d').drawImage(canvas, x0 * dpr, y0 * dpr, c.width, c.height, 0, 0, c.width, c.height);
      ctx.forced = false; phones.mix = mix; f.plate.visible = true;
      return { url: c.toDataURL('image/jpeg', 0.9), w: x1 - x0, h: y1 - y0 };
    });
  }

  /** the drawings' own labels (and dimension lines, if a drawing has them) */
  function rebuildLabels(force = false) {
    frames.forEach((f, i) => {
      const l0 = ctx.lay?.[i], kMax = l0 ? l0.kMax : 1, uu = ctx.gu || 20;
      const key = `${kMax.toFixed(4)}|${f.MW.toFixed(3)}|${f.MH.toFixed(3)}|${uu}|${dpr}|${l0 ? l0.kMid.toFixed(4) : ''}|${labelFontsIn() ? 'font' : 'fallback'}`;
      if (!force && f.labelKey === key) return;
      f.labelKey = key;
      f.labels.forEach((m) => { f.panel.remove(m); m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); });
      const fpx = (size) => clamp(Math.ceil(size * kMax * dpr * 1.2), 20, 160);
      const ls = f.d.labels.filter((l) => l.t);
      const segs = [], segsD = []; f.dimAt = Infinity;
      (f.d.dims || []).forEach((dm) => {
        const L0 = { t: '000.0 PX', x: 0, y: 0, size: dm.size, anchor: 'middle', light: true };
        const box = inkBox(L0), clear = l0 ? Math.min(30, (uu / 2 + 2) / l0.kMid * 1.3) : dm.size;
        const parts = dimParts(dm, box.x1 - box.x0, clear);
        parts.segs.forEach(([a, b, c, e]) => { segs.push(U(f, a), V(f, b), ZL, U(f, c), V(f, e), ZL); segsD.push([a, b, c, e]); });
        ls.push({ t: '000.0 PX', x: parts.label.x, y: parts.label.y + (parts.label.inline ? (box.b - box.t) / 2 - box.b : 0), size: dm.size, anchor: 'middle', at: dm.at, faint: true, light: true, dim: dm });
        f.dimAt = Math.min(f.dimAt, dm.at);
      });
      f.dimSegs = segs; f.dimSegsD = segsD; f.dims_.geometry.dispose(); f.dims_.geometry = segGeo(segs);
      f.labels = ls.map((l) => { const m = labelMesh(l, fpx(l.size), ANISO, l.dim ? '0000.0 PX' : ''); m.position.set(U(f, m.userData.cx), V(f, m.userData.cy), ZT); m.renderOrder = 5; m.visible = false; m.userData.alpha = m.userData.faint ? 0.62 : 1; f.panel.add(m); return m; });
      if (ctx.loaded) f.labels.forEach((m) => { m.material.map.needsUpdate = true; try { renderer.initTexture(m.material.map); } catch (e) {} });
    });
  }
  // Guarantee crisp IBM Plex Mono baking into all 4 Prussian CAD plates (FIG. 01-04) once webfonts are ready
  if (document.fonts) {
    Promise.all([...LABEL_FONTS.map((f) => document.fonts.load(f)), document.fonts.ready]).catch(() => {}).then(() => {
      if (!frames.some((f) => f.labelKey)) return;
      rebuildLabels(true);
      if (ctx.lastScrollRender) { try { ctx.render(ctx.lastQ, true); } catch (e) { console.warn('[dive] labels', e); } }
    });
  }
  /** a live measurement (a dimension line's length on the visitor's screen); no drawing has one since pass 2 */
  function measure(f) {
    f.labels.forEach((m) => {
      const dm = m.userData.l.dim; if (!dm || !m.visible) return;
      const A = P3(f, U(f, dm.x1), V(f, dm.y)), B = P3(f, U(f, dm.x2), V(f, dm.y));
      const t = `${Math.hypot(B[0] - A[0], B[1] - A[1]).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} PX`;
      if (t === m.userData.text) return;
      m.userData.text = t; m.userData.l = { ...m.userData.l, t };
      drawLabel(m.userData.canvas, m.userData.l, m.userData.fontPx, t); m.material.map.needsUpdate = true;
    });
  }

  const col = (s) => { const c = new THREE.Color(); try { c.setStyle(s); } catch (e) { c.setStyle('#888'); } return c; };
  const cBlue = col(BLUE), cWhite = col(WHITE), cPlaque = col(PLAQUE);
  function theme() {
    const cs = getComputedStyle(document.documentElement);
    ctx.dark = document.documentElement.dataset.theme === 'dark';
    ctx.ink = cs.getPropertyValue('--ink').trim() || '#121212'; ctx.paper = cs.getPropertyValue('--paper').trim() || '#F6F7F9';
    shared.uPaper.value.copy(rgb3(ctx.paper)); shared.uInk.value.copy(rgb3(ctx.ink));
    frames.forEach((f) => { f.drawMat.color.copy(cWhite); f.dimMat.color.copy(cWhite); f.labels.forEach((m) => m.material.color.copy(cWhite)); });
  }

  /** the scroll position (q) at which the camera is D from a frame's hinge */
  const qAtD = (l, D) => WALK[0] + (ctx.z0 - (D - l.hd)) / Math.max(1, ctx.z0 - ctx.zEnd) * (WALK[1] - WALK[0]);

  /** the camera walks down the hall at one steady pace while you scroll */
  const camZ = (q) => lerp(ctx.z0, ctx.zEnd, span(q, ...WALK));

  /** a frame's state for a camera distance D from its hinge: how far out it is (0 flat on the wall .. 1 square to you),
   *  how much of its drawing is drawn, its plaque's words and caption band (lab) */
  function stateAt(l, D) {
    const swing = ease(span(D, l.Dopen, l.Dread)) * (1 - ease(span(D, l.Dc, l.Dg)));
    const drawn = ease(span(D, l.Dopen - 0.1 * ctx.K, l.Dread + 0.25 * ctx.K)) * (1 - ease(span(D, l.Dc, l.Dc - 0.6 * (l.Dc - l.Dg))));   // drawn as it opens, gone again as it folds back
    const lab = span(D, l.Dread + 0.3 * ctx.K, l.Dread) * (1 - span(D, l.Dc, l.Dc - 0.3 * (l.Dc - l.Dg)));
    return { swing, op: 1, drawn, lab };
  }
  function pose(f, s) {
    f.pivot.rotation.y = (f.left ? 1 : -1) * (Math.PI / 2 - SWING * s.swing);
    f.pivot.updateMatrixWorld(true);
  }

  /** the real phones' box on the screen, lifted (their blueprint region carried towards the camera) */
  function phonesBox() {
    if (!f5) return null;
    phoneOffset();
    const rg = f5.d.region, sp = (phones.spread || 0) * phones.lift, pts = [[rg.u - sp, rg.v], [rg.u + rg.w + sp, rg.v], [rg.u + rg.w + sp, rg.v + rg.h], [rg.u - sp, rg.v + rg.h]].map(([x, y]) => { const w3 = new THREE.Vector3(U(f5, x), V(f5, y), ZT).applyMatrix4(f5.panel.matrixWorld).add(phones.off); return proj(w3.x, w3.y, w3.z); });
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  }
  /** a frame's outline on the screen: only the part in front of the camera (clipped at the near plane), so a frame
   *  folding back beside or behind you is not reported as a huge, inverted shape (for the checks) */
  const cTmpV = new THREE.Vector3();
  function visiblePoly(f) {
    const near = camera.near * 1.01;
    const pts = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sy]) => { cTmpV.set(sx * f.OX, sy * f.OY, f.FD).applyMatrix4(f.panel.matrixWorld); const w = cTmpV.clone(); const c = cTmpV.applyMatrix4(camera.matrixWorldInverse); return { w, z: -c.z }; });
    const out = [];
    for (let k = 0; k < 4; k++) {
      const A = pts[k], B = pts[(k + 1) % 4];
      if (A.z >= near) out.push(A.w);
      if ((A.z >= near) !== (B.z >= near)) { const t = (near - A.z) / (B.z - A.z); out.push(A.w.clone().lerp(B.w, t)); }
    }
    if (out.length < 3) return null;
    return out.map((p) => proj(p.x, p.y, p.z).slice(0, 2));
  }

  /** the open frames' readability (readcheck.py, pass 3: what the fixed hall now shows). For each frame at its closest
   *  fully open moment: every word's size on screen in cells (the type scale's smallest step is 0.375); the frame with
   *  its plaque (the block) between the strip and the band (top, bottom against the limits a cell inside them), how far
   *  its middle is from the room's middle (centring), its width as a share of the screen, its closest approach to the
   *  screen's sides; its words' clear space in its own plane; the eye height (one for the whole walk) */
  function readability() {
    if (!ctx.lay) return null;
    const keep = ctx.lastQ, res = [];
    frames.forEach((f, i) => {
      const l = ctx.lay[i];
      const at = (D) => {
        const s = stateAt(l, D);
        camera.position.set(l.cx * s.swing, 0, D - l.hd); camera.updateMatrixWorld();
        pose(f, s);
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => P3(f, sx * f.OX, sy * f.OY, f.FD));
        const ys = c.map((p) => p[1]), xs = c.map((p) => p[0]), top = Math.min(...ys), bottom = Math.max(...ys);
        const sizes = [];
        f.d.labels.filter((x) => x.t).forEach((lb) => {
          const b = inkBox(lb); for (const x of [b.x0, b.x1]) sizes.push(Math.abs(P3(f, U(f, x), V(f, lb.y))[1] - P3(f, U(f, x), V(f, lb.y - lb.size))[1]) / ctx.gu);
        });
        return { minSize: sizes.length ? Math.min(...sizes) : null, share: (Math.max(...ys) - top) / ctx.H, widthShare: (Math.max(...xs) - Math.min(...xs)) / ctx.W, edge: Math.min(...xs.map((x) => Math.min(x, ctx.W - x))),
          top: +top.toFixed(1), bottom: +bottom.toFixed(1), off: +(((top + bottom) / 2 - ctx.limits.mid) / ctx.gu).toFixed(2), op: s.op, swing: s.swing };
      };
      const close = at(l.Dc), clear = inPlane(f);
      if (f === f5 && phones.state === 'ready') {
        const keep2 = phones.lift; phones.lift = 1; const b = phonesBox(); phones.lift = keep2;
        const c = [[-1, 1], [1, 1]].map(([sx, sy]) => P3(f, sx * f.OX, sy * f.OY, f.FD));
        close.phones = { top: +b.y.toFixed(1), bottom: +(b.y + b.h).toFixed(1), frameTop: +Math.min(...c.map((p) => p[1])).toFixed(1), plaqueTop: +(ctx.bandR ? ctx.bandR.t : ctx.H).toFixed(1), grow: +(1 / (1 - phones.liftF)).toFixed(3) };
      }
      clear.labelPad = +(l.pad / l.c).toFixed(3);
      res.push({ i: i + 1, key: f.F.key, cells: [+(l.Ws * ctx.P / l.Dc / ctx.gu).toFixed(1), +(l.Hs * ctx.P / l.Dc / ctx.gu).toFixed(1)], size: [+(l.Ws / ctx.K).toFixed(3), +(l.Hs / ctx.K).toFixed(3)], plaque: [+l.rows.toFixed(2), +(l.label.width / ctx.gu).toFixed(2)], Dc: +(l.Dc / ctx.K).toFixed(3), slide: +(l.cx / ctx.K).toFixed(3), closest: close, lastVisible: close, inPlane: clear });
    });
    ctx.render(keep, true);
    return { W: ctx.W, H: ctx.H, u: ctx.gu, P: ctx.P, K: ctx.K, eye: +ctx.E.toFixed(3), limits: ctx.limits, smallest: 0.375, frames: res, worstSize: Math.min(...res.map((r) => r.closest.minSize ?? 9)), worstShare: Math.max(...res.map((r) => r.closest.share)) };
  }
  /** a drawing's words against its own lines (and its sheet's edges), in screen px at the moment it is read closest: at
   *  least half a cell (TYPE_RULES rule 2) */
  function inPlane(f) {
    const near = (b, s) => {   // closest points between box b {x0, x1, t, b} and segment s [ax, ay, bx, by]
      const [ax, ay, bx, by] = s, inB = (x, y) => x >= b.x0 && x <= b.x1 && y >= b.t && y <= b.b;
      if (inB(ax, ay) || inB(bx, by)) return [[ax, ay], [ax, ay], 0];
      const cl = (x, y) => [clamp(x, b.x0, b.x1), clamp(y, b.t, b.b)];
      const onS = (x, y) => { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; const k = L2 ? clamp(((x - ax) * dx + (y - ay) * dy) / L2) : 0; return [ax + k * dx, ay + k * dy]; };
      let best = null;
      const tryP = (p, q) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (!best || d < best[2]) best = [p, q, d]; };
      tryP(cl(ax, ay), [ax, ay]); tryP(cl(bx, by), [bx, by]);
      [[b.x0, b.t], [b.x1, b.t], [b.x1, b.b], [b.x0, b.b]].forEach((c) => tryP(c, onS(...c)));
      for (let k = 0; k <= 16; k++) { const x = lerp(ax, bx, k / 16), y = lerp(ay, by, k / 16); if (inB(x, y)) return [[x, y], [x, y], 0]; }
      return best;
    };
    let worst = Infinity, what = '', pair = null;
    const check = (box, segs, toScr, word) => segs.forEach((sg) => {
      const n = near(box, sg); if (!n) return;
      const d = n[2] === 0 ? 0 : Math.hypot(...[0, 1].map((k) => toScr(...n[0])[k] - toScr(...n[1])[k]));
      if (d < worst) { worst = d; what = word; pair = [box, sg, n[0], n[1]]; }
    });
    const scrD = (x, y) => P3(f, U(f, x), V(f, y)).slice(0, 2);
    const fr = [-f.mgx, -f.mgy, f.d.w + f.mgx, f.d.h + f.mgy], frame = [[fr[0], fr[1], fr[2], fr[1]], [fr[2], fr[1], fr[2], fr[3]], [fr[2], fr[3], fr[0], fr[3]], [fr[0], fr[3], fr[0], fr[1]]];
    const dots = (f.d.fills || []).map((c) => [[c.cx - c.r, c.cy - c.r, c.cx + c.r, c.cy - c.r], [c.cx + c.r, c.cy - c.r, c.cx + c.r, c.cy + c.r], [c.cx + c.r, c.cy + c.r, c.cx - c.r, c.cy + c.r], [c.cx - c.r, c.cy + c.r, c.cx - c.r, c.cy - c.r]]).flat();
    const segs = f.d.segs.concat(f.dimSegsD || [], frame, dots);
    f.d.labels.filter((x) => x.t).forEach((l) => check(inkBox(l), segs, scrD, l.t));
    const need = ctx.gu / 2 - 0.75;
    return { worst: +worst.toFixed(2), need: +need.toFixed(2), ok: worst >= need, what, pair };
  }
  return { blobMap, shadowMap, spotMap, mouldMap, frames, U, V, buildFrame, f5, phones, loadPhones, placePhones, showAt, phoneFrame, phoneOffset, frameStill, rebuildLabels, measure, cBlue, cPlaque, theme, qAtD, camZ, stateAt, pose, phonesBox, visiblePoly, readability };
}
