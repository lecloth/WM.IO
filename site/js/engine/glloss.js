// A lost WebGL context (7 Dec, the chain's piece 6). A canvas can lose its context (a GPU reset, a driver update, a phone
// short of memory taking it back); three.js (r183) prevents the default, so the browser may restore it, and on restore
// re-creates its own state: whatever still has its source in memory (geometry, images, canvases, data) uploads again on
// its next use. What lived only on the GPU, the PMREM lights, is made again by its owner, then each canvas is drawn
// again (no scroll needed). Until the restore three.js skips its draws and the canvas stays blank, as the browser leaves
// it; if it never comes back, it stays blank.
const guards = new WeakMap();

/** one guard per renderer: lost(), ready() (resolves now, or at the next restore), onRestore(fn) (the owners' rebuilds, in
 *  the order registered) and onRedraw(fn) (after every rebuild) */
export function guard(renderer) {
  let g = guards.get(renderer); if (g) return g;
  const canvas = renderer.domElement, rebuilds = [], redraws = [];
  let wait = null, wake = null;
  const sleep = () => wait || (wait = new Promise((r) => { wake = r; }));
  const lost = () => renderer.getContext().isContextLost();
  canvas.addEventListener('webglcontextlost', sleep);
  canvas.addEventListener('webglcontextrestored', () => {   // (after three.js's own listener, added with the renderer)
    const run = (fn) => { try { fn(); } catch (e) { console.warn('[gl] restore', e); } };
    rebuilds.forEach(run);
    // then its size set again, as its owner last set it: the restore and the rebuilds (setRenderTarget(null)) leave the
    // viewport floored to the drawing buffer, where setSize rounds a fractional CSS size (page 5's phones: 1205.78 -> a
    // 1206 px viewport on 1205 buffer pixels), and every pixel follows
    run(() => { const s = renderer.getSize({ set(x, y) { this.x = x; this.y = y; return this; } }); renderer.setSize(s.x, s.y, false); });
    redraws.forEach(run);
    const w = wake; wait = wake = null; if (w) w();
  });
  g = { lost, ready: () => (lost() ? sleep() : wait || Promise.resolve()), onRestore: (fn) => { rebuilds.push(fn); }, onRedraw: (fn) => { redraws.push(fn); } };
  guards.set(renderer, g); return g;
}

/** a rebuilt PMREM in place of the old one wherever it is held (a scene's environment or background, any material's
 *  texture slot under the roots, loose materials), then the old one freed */
export function swapTexture(roots, old, nu) {
  if (!old || !nu || old === nu) return;
  const mat = (m) => { for (const k in m) if (m[k] === old) { m[k] = nu; m.needsUpdate = true; } };
  roots.forEach((r) => {
    if (!r) return;
    if (r.isMaterial) { mat(r); return; }
    if (r.environment === old) r.environment = nu;
    if (r.background === old) r.background = nu;
    r.traverse((o) => { if (o.material) [].concat(o.material).forEach(mat); });
  });
  old.dispose();
}
