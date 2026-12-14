// Desktop pointer-reactive specular tilt (fine pointers only, zero reduced motion, strict zero-idle rAF discipline).
// Subtle horological tilt (±2.2° yaw / ±1.5° pitch) that eases smoothly while the pointer moves, decays cleanly back
// to rest once pointer stops or leaves the viewport, and completely halts its rAF loop once |delta| < 0.001 rad (~380ms).

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const DEG = Math.PI / 180;
export const LIMIT = { yaw: 2.2 * DEG, pitch: 1.5 * DEG };
const SETTLE_EPS = 0.001; // rad — halt rAF completely once decayed within 0.001 rad of rest
const IDLE_MS = 120;      // ms after last pointermove before decaying smoothly back toward rest

export function createLive({ reduced = matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
  const target = { yaw: 0, pitch: 0 }, now = { yaw: 0, pitch: 0 };
  let gain = 0, raf = 0, cb = null, source = 'none';
  let lastT = 0, lastMoveAt = -1e9, pointerInside = false;
  let vw = innerWidth || 1440, vh = innerHeight || 900;

  const step = (ts) => {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastT) / 1000));
    lastT = ts;
    const resting = !gain || !pointerInside || (ts - lastMoveAt > IDLE_MS);
    const ty = resting ? 0 : target.yaw * gain;
    const tp = resting ? 0 : target.pitch * gain;
    const k = 1 - Math.exp(-dt / (resting ? 0.075 : 0.06));
    now.yaw += (ty - now.yaw) * k;
    now.pitch += (tp - now.pitch) * k;

    if (resting && Math.abs(now.yaw) < SETTLE_EPS && Math.abs(now.pitch) < SETTLE_EPS) {
      now.yaw = 0; now.pitch = 0;
      cb?.(now);
      return; // Halted completely — 0 idle rAF & 0 idle WebGL draws
    }
    cb?.(now);
    raf = requestAnimationFrame(step);
  };

  const kick = () => {
    if (!raf) {
      lastT = performance.now();
      raf = requestAnimationFrame(step);
    }
  };

  if (!reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    source = 'pointer';
    addEventListener('resize', () => { vw = innerWidth || 1440; vh = innerHeight || 900; }, { passive: true });
    addEventListener('pointermove', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      pointerInside = true;
      lastMoveAt = performance.now();
      target.yaw = clamp((e.clientX / vw - 0.5) * 2, -1, 1) * LIMIT.yaw;
      target.pitch = clamp((e.clientY / vh - 0.5) * 2, -1, 1) * LIMIT.pitch;
      if (gain) kick();
    }, { passive: true });
    const leave = () => {
      pointerInside = false;
      if (Math.abs(now.yaw) >= SETTLE_EPS || Math.abs(now.pitch) >= SETTLE_EPS) kick();
    };
    document.documentElement.addEventListener('pointerleave', leave, { passive: true });
    addEventListener('blur', leave, { passive: true });
  }

  const api = {
    source, now, events: 0,
    onChange(fn) { cb = fn; },
    active: () => Boolean(raf),
    /** 0..1: active weight for pointer specular tilt */
    gain(g) {
      g = reduced || source !== 'pointer' ? 0 : g;
      if (g === gain) return;
      gain = g;
      if (gain === 0 && (Math.abs(now.yaw) >= SETTLE_EPS || Math.abs(now.pitch) >= SETTLE_EPS)) kick();
    },
    /** Snap immediately to rest and halt rAF (used when canvas scrolls out of view). */
    reset() {
      gain = 0;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (now.yaw !== 0 || now.pitch !== 0) { now.yaw = 0; now.pitch = 0; cb?.(now); }
    },
  };
  return api;
}
