// The quiet gate (28 Nov, "the arrival waits until the page is ready"). Heavy one-off start-up work (the hero phone's
// studio HDRI: its parse, its PMREM and the shader compile; page 1's first full layout once Bell's paths are in) waits
// here so it never lands in a frame of the arrival. Open while the page loads and while the arrival's first frame holds
// (the still mark covers the work); shut while the arrival moves (enter.js); open again at its end state, the quiet
// stretch after the second line, before the visitor taps in. Nothing else uses it: once open it stays open unless the
// arrival runs again.
// 10 Dec (the start-up split): it is also shut while start-up pauses between two of its pieces (breathe, below), so what
// waits here still runs after start-up, as it did when start-up was one piece.
let moving = false, pauses = 0;
const waiting = [];
const open = () => !moving && !pauses;
const flush = () => { if (open()) waiting.splice(0).forEach((res) => { try { res(); } catch (e) {} }); };
/** a promise that resolves once the arrival isn't moving and start-up isn't paused (at once if neither) */
export const quiet = () => (open() ? Promise.resolve() : new Promise((res) => waiting.push(res)));
/** enter.js: the arrival starts moving (true) or reaches its end state (false) */
export function setMoving(on) { moving = !!on; flush(); }
export const isMoving = () => moving;
/** Start-up in pieces (10 Dec, the start-up split): main.js ran as one task of a second or more (the hallway's surfaces,
 *  the phone's light, page 1's layout), and the top bar's draw-in stood still under it. A pause between two pieces:
 *  it resolves in a new task once the browser has drawn a frame, or after 200 ms where no frame comes (a hidden tab;
 *  later there, where the browser holds its timers back).
 *  Nothing is reordered: the code after the pause runs next, as before. The gate above stays shut through the pause,
 *  and what waits at it is let go in a task of its own afterwards: after the last pause that is after start-up.
 *  Full motion only (page01/page.js): with reduced motion start-up stays one piece. */
export function breathe() {
  pauses++;
  return new Promise((res) => {
    let gone = false;
    const go = () => { if (gone) return; gone = true; clearTimeout(late); pauses--; setTimeout(flush, 0); res(); };
    const late = setTimeout(go, 200);
    requestAnimationFrame(() => setTimeout(go, 0));   // (a new task, after that frame is drawn)
  });
}
