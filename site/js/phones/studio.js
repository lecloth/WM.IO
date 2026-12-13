// The studio light (Poly Haven "Studio Small 09", CC0): the same for phone A's reflections, the real phones and the
// hallway's frames and glass. One shared fetch + RGBE decode promise across every renderer; each renderer builds its
// own PMREM cubemap from the decoded half-float data once the quiet gate is open.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { quiet } from '../engine/quiet.js';

const envs = new WeakMap(), now = new WeakMap(), hdrs = new Map();
let decoded = null;   // the decoded HDR ({ data, width, height, type }), kept so any renderer or restored context builds PMREM at once

function loadHDR(base = '') {
  const url = `${base}media/hdri/studio_small_09_1k.hdr`;
  const key = typeof location !== 'undefined' ? new URL(url, location.href).href : url;
  if (hdrs.has(key)) return hdrs.get(key);
  const p = new Promise((res) => {
    const go = (n) => fetch(n ? `${url}?r=${n}` : url)
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((buf) => quiet().then(() => {
        const d = new HDRLoader().parse(buf);
        decoded = { data: d.data, width: d.width, height: d.height, type: d.type };
        res(decoded);
      }))
      .catch(() => (n < 4 ? setTimeout(() => go(n + 1), 200 * (n + 1)) : res(null)));
    go(0);
  });
  hdrs.set(key, p);
  return p;
}

function pmrem(renderer, d) {
  const t = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type);
  t.colorSpace = THREE.LinearSRGBColorSpace;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  t.flipY = true;
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.needsUpdate = true;
  const g = new THREE.PMREMGenerator(renderer);
  const env = g.fromEquirectangular(t).texture;
  g.dispose();
  t.dispose();
  return env;
}

/** the studio light as a PMREM environment for one renderer (deduplicated fetch + decode across all renderers) */
export function studio(renderer, base = '') {
  if (envs.has(renderer)) return envs.get(renderer);
  const p = loadHDR(base).then((d) => {
    if (!d) return null;
    return quiet().then(() => {
      const env = pmrem(renderer, d);
      now.set(renderer, env);
      return env;
    });
  });
  envs.set(renderer, p);
  return p;
}

/** after a lost context is restored (engine/glloss.js): this renderer's studio light made again from the kept HDR, or
 *  null if it never came in; the caller swaps it in for the old one (swapTexture) */
export function studioRestore(renderer) {
  if (!decoded || !now.has(renderer)) return null;
  const env = pmrem(renderer, decoded);
  now.set(renderer, env);
  envs.set(renderer, Promise.resolve(env));
  return env;
}
