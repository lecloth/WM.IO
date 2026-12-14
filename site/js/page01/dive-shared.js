// The dive's shared pieces (6 Dec, technical run piece 2: dive.js split): the easing helpers, the lenses, the
// hallway's sizes and the timeline. dive.js (the security page's beats and the conductor) and hall.js (the hallway)
// both use them; dive.js re-exports every exported name here, so other files keep importing them from dive.js.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const ease2 = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const easeSine = (t) => (1 - Math.cos(Math.PI * t)) / 2;
const lerp = (a, b, t) => a + (b - a) * t;

/** the site's lens (page 3 starts on the hallway's last frame with it): 50 degrees across the narrower side, at most 66
 *  degrees across (the camera distance P of the screen plane) */
export const LENS = { narrow: 50, across: 66 };
export function lensP(W, H) {
  const t = (deg) => Math.tan(deg * Math.PI / 360);
  return Math.max(Math.min(W, H) / 2 / t(LENS.narrow), W / 2 / t(LENS.across));
}
/** the hallway's lens (pass 2): on a portrait screen a narrower one, 36 degrees across its width; otherwise the site's */
export const HALL_LENS = { portrait: 36 };
export function hallP(W, H) { return H > W ? Math.max(lensP(W, H), W / 2 / Math.tan(HALL_LENS.portrait * Math.PI / 360)) : lensP(W, H); }

/** the hallway in its own units (about metres), the same on every screen */
export const HALL = {
  w: 2.6, h: 3, len: 16, eye: 1.5,
  at: [4, 7, 10, 13],                      // 4 architectural plates alternating left, right, left, right (3m spacing, 3m to end wall)
  frameH: 1.0, frameMaxW: 1.0, hang: 1.55, // a third of its height; never past 1.0 wide (so it never reaches the middle); its middle 1.55 up
  // the float frame: the moulding's face width and depth, the shadow gap round the blueprint
  frame: { mould: 0.032, depth: 0.05, gap: 0.026 },
  door: { w: 0.9, h: 2.1, arch: 0.07, stile: [0.12, 0.14], panels: [[0.15, 0.82], [1.18, 1.95]], lock: { x: 0.385, y: 1.0, face: 0.13 } },
  skirting: 0.1, strip: 0.035, fixture: { r: 0.05, h: 0.06 },
};

// ---------- the timeline, in screens of scroll (q = screens / DIVE) ----------
// Hallway stays 0..5.0 screens (untouched). 3D Lock tightened from 14.80 nominal screens (19.8 - 5.0)
// to 6.50 nominal screens (11.5 - 5.0), retiring the obsolete JOIN.fade dissolve into deleted page 4:
//   BEAT1 (0.75) · BEAT2 (1.05) · BEAT3 (1.30) · BEAT4 (2.30) · BEAT5 (1.10) = 6.50 nominal screens (~6.7-6.8 actual).
export const DIVE = 11.5;
const S_ = (screens) => screens / DIVE;
export const WAY_IN = [S_(0.02), S_(0.32)];      // the sketch stretches out into depth
export const DRESS = [S_(0.30), S_(0.56)];       // it dresses up and goes dark before opening typography enters
export const OPEN_AT = [S_(0.48), S_(1.06)];     // high-contrast warm-paper opening headline over the dark corridor
export const LIGHTS = [S_(0.92), S_(1.18)];      // the spotlights and the strip come on (as the opening line goes)
export const FRAMES_IN = [S_(1.1), S_(1.24)];    // the frames appear, lit
export const WALK = [S_(1.2), S_(5.0)];          // the walk: one steady pace, from the mouth to the shut door
export const DOOR = { walk: [S_(4.3), S_(5.0)], end: S_(5.0) };
// Beat 1 (0.75 nominal screens): brisk push into the brushed brass lock, through the keyhole, past the pins into the dark.
export const BEAT1 = [S_(5.0), S_(5.75)];
export const B1 = { fill: 0.44, mouth: 0.58, pins: 0.9 };
// Beat 2 (1.05 screens): emerge from the keyway into the room of locks, orbiting with the key turn and wave.
export const BEAT2 = [S_(5.75), S_(6.80)];
export const B2 = { back: 0.10, a: 0.30, b: 0.84, head: [0.34, 0.84] };
// Beat 3 (1.30 screens): copies fly home, mechanism bursts into 15 working parts (FIG. 05 · BREAKDOWN), then reassembles.
export const BEAT3 = [S_(6.80), S_(8.10)];
export const B3 = { square: 0.16, fly: [0.16, 0.16, 0.12], burst: [0.24, 0.38], build: 0.58, dur: 0.12, push: 0.54, fog: [0.48, 0.88] };
// Beat 4 (2.30 screens): three cutaway inspections on Matte Obsidian — X-ray diagnosis (0.83s hold), Matte inked cutaway
// hero moment (0.83s hold), then hairline wipe into machined Brushed Brass flowing straight into Beat 5.
export const BEAT4 = [S_(8.10), S_(10.40)];
export const B4 = { wipes: [[0, 0.07], [0.43, 0.50], [0.86, 0.93]], spots: { x: 0.08, m: 0.51, step: 0.024 }, frame: [0, 0.07], back: [0.87, 0.97], yaw: [-0.62, -0.42], still: { x: 0.30, m: 0.74, b: 0.98 } };
// Beat 5 (1.10 screens): brushed brass key turn (90 -> 0 deg), smooth key withdrawal, and crisp precision hold
// ("Clicks on the first turn.") exiting directly into #page-05 with zero blue X-ray dissolve.
export const BEAT5 = [S_(10.40), S_(11.50)];
export const B5 = { cap: 0.02, turn: [0.06, 0.42], out: [0.46, 0.80], locked: 0.82, yaw: [-0.42, -0.30] };
// Retired obsolete page-4 blue X-ray join (zero-width no-op retained for export compatibility).
export const JOIN = { move: [S_(11.50), S_(11.50)], fade: [S_(11.50), S_(11.50)] };
// frame 4's held show: phones turn real, lift out, complete their showcase spin BEFORE F4T (e = 1.8) so both Client / Owner screens face cleanly readable
export const SHOW = { len: 2.9, draw: [0, 0.4], real: [0.4, 0.65], lift: [0.5, 1.0], turn: [[0.82, 1.58], [0.92, 1.68]] };
export const STOPS = [];                         // per frame [fully open, closest] (q), set by layout (for the tests)

export { clamp, span, ease, ease2, easeSine, lerp };
