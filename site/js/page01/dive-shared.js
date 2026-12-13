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
export const DIVE = 19.8;   // 27 Nov: + the security page's beat 1 (1.5 screens; was 5.4); 28 Nov: + beat 2 (3 screens), + beat 3 (3 screens), + beat 4 (4 screens), + beat 5 (2.5 screens) and the join into page 4 (0.8)
const S_ = (screens) => screens / DIVE;
export const WAY_IN = [S_(0.02), S_(0.32)];      // the sketch stretches out into depth
export const DRESS = [S_(0.30), S_(0.56)];       // it dresses up and goes dark before opening typography enters
export const OPEN_AT = [S_(0.48), S_(1.06)];     // high-contrast warm-paper opening headline over the dark corridor
export const LIGHTS = [S_(0.92), S_(1.18)];      // the spotlights and the strip come on (as the opening line goes)
export const FRAMES_IN = [S_(1.1), S_(1.24)];    // the frames appear, lit
export const WALK = [S_(1.2), S_(5.0)];          // the walk: one steady pace, from the mouth to the shut door
export const DOOR = { walk: [S_(4.3), S_(5.0)], end: S_(5.0) };
// the security page's beat 1 (27 Nov): the steady push into the lock, in through the keyhole, past the pins, out into the
// dark; 1.5 nominal screens, its moments as shares of them (the reference demo's place1: the face fills the screen at
// 0.46, the camera is at the keyway's mouth at 0.58, past the last pin at 0.9, then out the back of the plug into the
// dark). The push (0 .. B1.fill) really takes pushLen screens of scroll, per screen, so that it starts at the walk's own
// speed (Wajih, 27 Nov): page.js maps the scroll onto it; the rest keeps its nominal 0.81 screens
export const BEAT1 = [S_(5.0), S_(6.5)];
export const B1 = { fill: 0.46, mouth: 0.58, pins: 0.9 };
// the security page's beat 2 (28 Nov): the room of locks, 3 screens, straight on from beat 1's dark end. Its first
// B2.back share backs the camera up the keyway (the reference demo's place2 BACK); the rest is lab B3 from its p B2.a
// to B2.b (opt-b.js "tesseract": the hold in the keyway, the pull-back, the hold with the headline, the circling with
// the key's turn and the wave), mapped evenly
export const BEAT2 = [S_(6.5), S_(9.5)];
export const B2 = { back: 0.12, a: 0.30, b: 0.84, head: [0.45, 0.51] };   // head: the headline's window in B3's p (timed fades)
// the security page's beat 3 (28 Nov): fly home, chaos, one lock, 3 screens, straight on from beat 2's end (the reference
// demo's place3 and setChaos, its shares): the room squares up and the camera pulls back to see all of it (0 .. square);
// each copy leaves at fly[0] + fly[1] x its distance's share (nearest first) and takes fly[2] to land; the real lock
// bursts over burst; its parts come home from build, one manifest order every (1 - dur - build) / 6, each taking dur, so
// the key seats exactly at the end (Wajih, 28 Nov); the camera pushes in from push to the end; the fog closes over fog
export const BEAT3 = [S_(9.5), S_(12.5)];
export const B3 = { square: 0.2, fly: [0.2, 0.18, 0.14], burst: [0.3, 0.42], build: 0.56, dur: 0.12, push: 0.52, fog: [0.5, 0.9] };
// the security page's beat 4 (28 Nov): three ways to see one lock, 4 screens, straight on from beat 3's end (the reference
// demo's place4 / render4 shares): the wipes (dark -> X-ray, X-ray -> matte, matte -> brass), each look holding between
// them; the spots come in one by one (step apart) from spots.x in the X-ray and spots.m in matte; the camera eases from beat
// 3's frame to beat 4's over frame (the lock drawn smaller where the labels need the room) and, once brass holds (no labels),
// back over back to beat 3's centred frame (beat 5 starts there); the lock turns (the A frame's yaw) through the whole
// beat; still: the moment of each look's reduced-motion still
export const BEAT4 = [S_(12.5), S_(16.5)];
export const B4 = { wipes: [[0, 0.08], [0.36, 0.44], [0.72, 0.8]], spots: { x: 0.1, m: 0.46, step: 0.03 }, frame: [0, 0.08], back: [0.8, 0.9], yaw: [-0.62, -0.42], still: { x: 0.3, m: 0.66, b: 0.9 } };
// the security page's beat 5 (28 Nov): "Locked.", 2.5 screens, straight on from beat 4's end (the reference demo's place5
// shares): the brass caption goes at cap; the key turns back over turn (the plug 90 -> 0 degrees), then comes out over
// out (the real key's profile under the pins) until it is clear of the frame; "Locked." from locked (held to the end);
// the lock turns on (the A frame's yaw) through the whole beat
export const BEAT5 = [S_(16.5), S_(19.0)];
export const B5 = { cap: 0.02, turn: [0.06, 0.3], out: [0.36, 0.72], locked: 0.76, yaw: [-0.42, -0.3] };
// the join into page 4: the camera eases from the A frame onto page 4's exact first frame (move), then the picture
// dissolves into page 4's X-ray on the blue ground (fade); held 0.1 screens; page 4 takes over on that frame
export const JOIN = { move: [S_(19.0), S_(19.5)], fade: [S_(19.5), S_(19.7)] };
// frame 5's held show, in screens of scroll into the hold (page.js holds the walk this long once frame 5 is fully open)
export const SHOW = { len: 2.9, draw: [0, 0.4], real: [0.4, 0.65], lift: [0.5, 1.0], turn: [[1.05, 2.55], [1.3, 2.8]] };
export const STOPS = [];                         // per frame [fully open, closest] (q), set by layout (for the tests)

export { clamp, span, ease, ease2, easeSine, lerp };
