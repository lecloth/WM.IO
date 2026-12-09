// The studio light (Poly Haven "Studio Small 09", CC0): the same for phone A's reflections, the real phones and the
// hallway's frames and glass. Its own small module, so the hallway can light itself at page load without pulling in
// the real phones' loaders (those load only when the dive begins: realphones.js).
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

/** the studio light as a PMREM environment for one renderer (retries a refused request on the plain local server) */
const envs = new WeakMap(), now = new WeakMap();
let src = null;   // the decoded HDR (half floats, about 4 MB), kept: a lost WebGL context's light is made again from it at once
const pmrem = (renderer, t) => { const g = new THREE.PMREMGenerator(renderer); const env = g.fromEquirectangular(t).texture; g.dispose(); t.dispose(); return env; };
export function studio(renderer, base = '') {
  if (envs.has(renderer)) return envs.get(renderer);
  const url = `${base}media/hdri/studio_small_09_1k.hdr`;
  const p = new Promise((res) => {
    const go = (n) => new HDRLoader().load(n ? `${url}?r=${n}` : url, (t) => {
      t.mapping = THREE.EquirectangularReflectionMapping; src = src || t;
      const env = pmrem(renderer, t); now.set(renderer, env); res(env);
    }, undefined, () => (n < 4 ? setTimeout(() => go(n + 1), 200 * (n + 1)) : res(null)));
    go(0);
  });
  envs.set(renderer, p); return p;
}
/** after a lost context is restored (engine/glloss.js): this renderer's studio light made again from the kept HDR, or
 *  null if it never came in; the caller swaps it in for the old one (swapTexture) */
export function studioRestore(renderer) {
  if (!src || !now.has(renderer)) return null;
  const env = pmrem(renderer, src); now.set(renderer, env); envs.set(renderer, Promise.resolve(env)); return env;
}
