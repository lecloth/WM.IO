// The dive's shared mutable state (6 Dec, technical run piece 2: dive.js split). createDive (dive.js) makes one
// object with createState() and hands it to hall.js's builders as ctx: every value here is read and written as
// ctx.NAME in every file, never copied. Each line keeps the comment it had where it was declared in createDive.
// (piece 3: beats-1-3.js's builders take it too; the last two lines were createDive's lets for the door's lock)
import { HALL } from './dive-shared.js';

/** one per createDive: the values createDive's own lets held, at the same starting values */
export function createState() {
  return {
    // world units are CSS px at the screen plane (the hall's mouth, z = 0); K px to one hall unit (layout)
    W: 1, H: 1, P: 1, K: 1, X: 1, FY: -1, CY: 1, L: 1, ink: '#121212', paper: '#F2EFE9', dark: false, gu: 20,
    z0: 1, zEnd: 0, Dend: 1, P4l: 1, D4: 1, portrait: false, bandR: null, lockBandR: null, E: HALL.eye, limits: null, faceH: 1, lens0: { near: 1, far: 1e5 }, pushLen: 1,
    staticBase: [], knockKey: '',   // the static hairlines (sizeHall) and the knockout's key (knockout)
    lastScrollRender: 0,   // when render last drew for the scroll (the phones' idle warm-up waits for a quiet moment)
    forced: false, seqHold: null, showE: null,   // seqHold: the tests hold the show at a position (screens into the hold)
    loaded: null, envP: null,   // load()'s promise and the studio light's
    lay: null, lastStrip: 0, lastTb: 0, lastTbR: null,   // layout's results
    depthNow: -1,   // the depth the hall is drawn to now (sizeHall)
    lastQ: 0,   // the last q drawn (render)
    doorLock: null, studioEnv: null, roomEnv: null, brushedMap: null, concreteMap: null,   // the door's lock, lights, and procedural roughness maps
    xLock: null, lockParts: null,   // the lock's parsed parts
  };
}
