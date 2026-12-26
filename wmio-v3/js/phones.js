// The two phones, and the light they stand in. realPhones() brings the iPhone and the Galaxy: their files are local only (never in git, see
// CREDITS.md). Where they aren't there, makePhone() makes our own instead: nobody sells those, the back is the site's dot grid, the camera is
// the one big dot in it, and the dots can light up. All in millimetres.
import * as THREE from 'three';

export const PW = 76, PH = 160, PD = 8.2;                       // wide, tall, deep
const EDGE = 2.3, R = 15;                                        // black round the display, the corners
export const SCREEN = { w: PW - 2 * EDGE, h: PH - 2 * EDGE };    // the display (1 : 2.17, like the apps)
const LAMP = 0xFFB52E;                                             // the amber of a lift's buttons
const STEP = 4, COLS = 17, ROWS = 37, LENS = { c: 3.5, r: 3.5, R: 11 };      // the grid on the back; where the camera sits in it

/* the real ones, or nothing. r: the display's corners (px on a 390 wide app), edge: the body's (of its width) */
const REAL = [{ file: 'iphone18.glb', r: 54, edge: .16 }, { file: 's26.glb', r: 34, edge: .08 }], TALL = 163;
export async function realPhones(dir = 'assets/phones-unverified/'){
  try {
    const files = await Promise.all(REAL.map(async p => { const a = await fetch(dir + p.file); if (!a.ok) throw 0; const b = await a.arrayBuffer(); if (new TextDecoder().decode(b.slice(0, 4)) !== 'glTF') throw 0; return b; }));
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([import('three/addons/loaders/GLTFLoader.js'), import('three/addons/libs/meshopt_decoder.module.js')]), loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    return await Promise.all(REAL.map(async ({ r, edge }, i) => {
      const g = (await loader.parseAsync(files[i], '')).scene; g.updateMatrixWorld(true); let screen = null; g.traverse(m => { if (m.isMesh && (m.name === 'SCREEN' || m.material?.name === 'SCREEN')) screen = m; });
      const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3()), k = TALL / size.y, obj = new THREE.Group(); g.position.sub(box.getCenter(new THREE.Vector3())); obj.add(g); obj.scale.setScalar(k); obj.updateMatrixWorld(true);
      let bk = null; g.traverse(m => { if (m.isMesh && m.name === 'Back_Panel') bk = m; });                      // a hairline is missing in the middle of this one's back: the same metal, just under it, closes it
      if (bk){ const q = new THREE.Box3().setFromObject(bk), pl = new THREE.Mesh(new THREE.PlaneGeometry(40, 50), bk.material); pl.rotation.y = Math.PI; pl.position.set((q.min.x + q.max.x) / 2, (q.min.y + q.max.y) / 2, q.min.z + .06); const w = new THREE.Group(); w.scale.setScalar(1 / k); w.add(pl); obj.add(w); }
      screen.material = new THREE.MeshBasicMaterial({ color: 0x050a0b }); const b = new THREE.Box3().setFromObject(screen), z = b.max.z + .15;
      return { obj, r, edge, real: true, w: size.x * k, h: TALL, d: size.z * k, corners: [[b.min.x, b.max.y], [b.max.x, b.max.y], [b.max.x, b.min.y], [b.min.x, b.min.y]].map(([x, y]) => new THREE.Vector3(x, y, z)) }; }));
  } catch (e) { return null; } }

/* a rounded rectangle whose corners ease in and out (no hard start to the curve: that's what makes a reflection run round it cleanly) */
function outline(inset, n = 28){
  const w = PW / 2 - inset, h = PH / 2 - inset, r = Math.max(0.5, R - inset), e = 2 / 2.35, out = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++){
    const a = (a0 + i / n) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    out.push([sx * (w - r) + Math.sign(c) * r * Math.abs(c) ** e * (Math.abs(c) > 1e-9 ? 1 : 0), sy * (h - r) + Math.sign(s) * r * Math.abs(s) ** e * (Math.abs(s) > 1e-9 ? 1 : 0)]); }
  return out; }
/* a skin through a stack of those outlines: [inset, z] from one side to the other; cap closes the last one */
function skin(rows, cap){
  const pos = [], idx = [], M = outline(0).length;
  rows.forEach(([inset, z]) => outline(inset).forEach(([x, y]) => pos.push(x, y, z)));
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < M; i++){ const j = (i + 1) % M, a = k * M + i, b = k * M + j, c = a + M, d = b + M; idx.push(a, b, c, b, d, c); }
  if (cap){ const k = (rows.length - 1) * M, z = rows[rows.length - 1][1]; pos.push(0, 0, z); const o = pos.length / 3 - 1; for (let i = 0; i < M; i++) idx.push(k + i, k + (i + 1) % M, o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const arc = (r, z, a, b, n, at) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [at - r * Math.cos(t), z + r * Math.sin(t)]; });
const turned = (pts, seg = 72) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); g.rotateX(Math.PI / 2); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3){ const k = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = k; } g.computeVertexNormals(); return g; };

/* the letters of a lift's floor display, drawn in dots */
export const GLYPH = {
  up: ['......#......', '.....###.....', '....#####....', '...#######...', '..#########..', '.###########.', '#############', '....#####....', '....#####....', '....#####....', '....#####....', '....#####....'],
  3: ['.########.', '##########', '##......##', '........##', '........##', '....#####.', '....#####.', '........##', '........##', '##......##', '##########', '.########.'],
  4: ['.....###..', '....####..', '...#####..', '..###.##..', '.###..##..', '###...##..', '##########', '##########', '......##..', '......##..', '......##..', '......##..'],
  5: ['##########', '##########', '##........', '##........', '#########.', '##########', '........##', '........##', '........##', '##......##', '##########', '.########.'],
  6: ['..#######.', '.########.', '###.......', '##........', '#########.', '##########', '##......##', '##......##', '##......##', '##......##', '##########', '.########.'],
  7: ['##########', '##########', '........##', '.......###', '......###.', '.....###..', '.....##...', '....###...', '....##....', '....##....', '....##....', '....##....'] };

export function makePhone({ body, rim, dot, mark, lamp = LAMP }){
  const g = new THREE.Group(), add = (geo, mat, to = g) => { const m = new THREE.Mesh(geo, mat); to.add(m); return m; }, H = PD / 2;
  const M = {
    body: new THREE.MeshPhysicalMaterial({ color: body, metalness: .12, roughness: .46, clearcoat: .5, clearcoatRoughness: .3 }),
    rim: new THREE.MeshPhysicalMaterial({ color: rim, metalness: .95, roughness: .26, clearcoat: .2, clearcoatRoughness: .3 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x020405, metalness: 0, roughness: .08, clearcoat: 1, clearcoatRoughness: .05, envMapIntensity: .16 }),
    pit: new THREE.MeshStandardMaterial({ color: dot, metalness: .1, roughness: .7 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x050708, metalness: .6, roughness: .35 }),
    coat: new THREE.MeshPhysicalMaterial({ color: 0x06090d, metalness: .2, roughness: .05, clearcoat: 1, clearcoatRoughness: .02, iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessRange: [260, 420] }) };
  // the frame: flat sides, a fine bevel each way, a hair fuller in the middle so the light has something to slide along
  add(skin([[1.15, -H + .55], [.62, -H + .62], [.28, -H + .95], [.08, -H + 1.7], [0, 0], [.08, H - 1.7], [.28, H - .95], [.62, H - .62], [1.15, H - .55]]), M.rim);
  // the front: black glass, rolled over at the edge
  add(skin([...arc(1.5, H - 1.5, .55, Math.PI / 2, 8, 2.55).map(([i, z]) => [i, z])], true), M.glass);
  const back = new THREE.Group(); back.rotation.y = Math.PI; g.add(back);                                    // built facing you, then turned round
  add(skin([...arc(2.6, H - 2.6, .75, Math.PI / 2, 12, 3.65).map(([i, z]) => [i, z + .12])], true), M.body, back);
  const Z = H + .12, X = c => (c - (COLS - 1) / 2) * STEP, Y = r => ((ROWS - 1) / 2 - r) * STEP;
  // the dots: every one is a small hollow; the ones the camera or the corners need aren't there
  const spots = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++){ const x = X(c), y = Y(r); if (Math.hypot(x - X(LENS.c), y - Y(LENS.r)) < LENS.R + 3.1) continue;
    const ax = Math.abs(x) - (PW / 2 - R), ay = Math.abs(y) - (PH / 2 - R); if (ax > 0 && ay > 0 && Math.hypot(ax, ay) > R - 5.2) continue; if (Math.abs(x) > PW / 2 - 5 || Math.abs(y) > PH / 2 - 5) continue; if (r > ROWS - 7 && Math.abs(x) < 15 && mark) continue; spots.push([c, r, x, y]); }
  const disc = new THREE.CircleGeometry(.92, 18), pits = new THREE.InstancedMesh(disc, M.pit, spots.length), lamps = new THREE.InstancedMesh(new THREE.CircleGeometry(1.42, 22), new THREE.MeshBasicMaterial({ color: lamp, toneMapped: false }), spots.length), m4 = new THREE.Matrix4();
  const halo = document.createElement('canvas'); halo.width = halo.height = 64; { const t = halo.getContext('2d'), gr = t.createRadialGradient(32, 32, 2, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(.35, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); t.fillStyle = gr; t.fillRect(0, 0, 64, 64); }
  const glow = new THREE.InstancedMesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ color: LAMP, map: new THREE.CanvasTexture(halo), transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), spots.length);
  spots.forEach(([, , x, y], i) => { m4.makeTranslation(x, y, Z + .015); pits.setMatrixAt(i, m4); }); back.add(pits, lamps, glow);
  // the camera: the big dot
  const cam = new THREE.Group(); cam.position.set(X(LENS.c), Y(LENS.r), Z); back.add(cam); const L = LENS.R;
  add(turned([[L - 1.5, 1.5], [L - 1.2, 1.72], [L - .7, 1.78], [L - .3, 1.62], [L - .08, 1.2], [L, .5], [L, -.2]]), M.rim, cam);
  add(turned([[0, 1.55], [L * .5, 1.55], [L - 1.45, 1.5]]), M.glass, cam);
  for (const [r0, r1, z, mt] of [[L * .62, L * .7, 1.58, M.rim], [L * .44, L * .6, 1.575, M.dark], [0, L * .43, 1.585, M.coat]]) add(turned(r0 ? [[r0, z], [r1, z]] : [[0, z + .55], [r1 * .35, z + .5], [r1 * .7, z + .3], [r1, z]]), mt, cam);
  // the lamp beside it: one dot, a size up
  const fl = add(new THREE.CircleGeometry(2.1, 28), new THREE.MeshStandardMaterial({ color: 0xF6E7C8, roughness: .35, emissive: 0x3a2c12 }), back); fl.position.set(X(8), Y(1.5), Z + .04);
  // buttons
  const key = (x, y, l) => { const b = add(new THREE.CapsuleGeometry(1.05, l, 6, 14), M.rim); b.scale.set(.62, 1, 1); b.position.set(x, y, 0); }; key(PW / 2 - .05, 22, 15); key(-PW / 2 + .05, 32, 9); key(-PW / 2 + .05, 17, 9);
  // our mark, small, pressed into the back
  if (mark){ const c = document.createElement('canvas'); c.width = 512; c.height = 184; const t = c.getContext('2d'); t.translate(16, 14); t.scale(2.4, 2.4); t.lineWidth = 5.5; t.strokeStyle = '#fff'; t.stroke(new Path2D(mark));
    const tx = new THREE.CanvasTexture(c); tx.anisotropy = 8; const pl = add(new THREE.PlaneGeometry(17, 6.1), new THREE.MeshPhysicalMaterial({ color: rim, metalness: .9, roughness: .3, alphaMap: tx, transparent: true, depthWrite: false }), back); pl.position.set(0, Y(ROWS - 4), Z + .02); }
  /* light the dots: a glyph of the lift's display, its top row at `row` (any fraction: it rolls), brightness 0..1. roll: it goes round, one after the other, that many rows apart */
  let last = '';
  const show = (name, row, k, roll = 0) => { const id = name + row.toFixed(2) + k.toFixed(2); if (id === last) return; last = id; const G = GLYPH[name] || [], c0 = Math.round((COLS - (G[0] || '').length) / 2), f = Math.floor(row), u = row - f, on = (c, r) => { if (roll) r = ((r % roll) + roll) % roll; return G[r] && G[r][c] === '#' ? 1 : 0; };
    spots.forEach(([c, r], i) => { const v = k * (roll ? Math.max(0, Math.min(1, (r - 8.5) / 2.5, (30.5 - r) / 2.5)) : 1) * (on(c - c0, r - f) * (1 - u) + on(c - c0, r - f - 1) * u); const [, , x, y] = spots[i], s = Math.max(1e-4, v); m4.makeScale(s, s, 1).setPosition(x, y, Z + .03); lamps.setMatrixAt(i, m4); m4.makeScale(s, s, 1).setPosition(x, y, Z + .05); glow.setMatrixAt(i, m4); }); lamps.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true; };
  show('', 0, 0);
  const sx = SCREEN.w / 2, sy = SCREEN.h / 2, corners = [[-sx, sy], [sx, sy], [sx, -sy], [-sx, -sy]].map(([x, y]) => new THREE.Vector3(x, y, H + .05));
  return { obj: g, corners, show, r: 60, edge: 14 / PW, w: PW, h: PH, d: PD }; }

/* the light: the street they stand in, made of soft lamps. Tall warm windows on one side, the night's blue-green on the other, a string of bulbs overhead */
export function makeLight(renderer){
  const s = new THREE.Scene(), lamp = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new THREE.Color(0x0d2226);
  lamp(3.2, 9, -8, 1.5, 3.5, 0xfff0dc, 6); lamp(1.1, 8, -5, 1, 8.5, 0xffffff, 5); lamp(2.4, 9, 8.5, 1, 2, 0xbfe6ea, 5); lamp(.8, 7, 6, 1, 8, 0xffffff, 6); lamp(11, 2.4, 0, 8.5, 1.5, 0xf2fbff, 6);
  lamp(3, 8, -7, 0, -6, 0xffd3a0, 6); lamp(3, 8, 7, 1, -6, 0xa9dce0, 5); lamp(14, 5, 0, -8, 0, 0x1a3b3f, 1.2);
  for (let i = -5; i <= 5; i++) lamp(.32, .32, i * 1.35, 5.4 - .06 * i * i, 6.5, 0xffe9c4, 30);
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, .012).texture; pm.dispose(); s.traverse(o => { if (o.isMesh){ o.geometry.dispose(); o.material.dispose(); } }); return t; }
