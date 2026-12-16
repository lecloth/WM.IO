// The story clock, piece 1 (1a): one heartbeat for the whole page. On every screen refresh the scroll moves first
// (the speed limit), then every scene draws from that same scroll position, in a fixed order, so the pinned page and
// the canvases are never a frame apart. Order: pace 0 → steps 10 → hallway 20 → console 30 → dots 40 (the dots draw
// last because they read what the hallway and the console set this frame).
const jobs = [], failed = new Set();
export function onFrame(fn, order){ jobs.push({ fn, order }); jobs.sort((a, b) => a.order - b.order); }
function beat(now){
  requestAnimationFrame(beat);
  for (const j of jobs){
    try { j.fn(now); }
    catch (e){ if (!failed.has(j.fn)){ failed.add(j.fn); console.error(e); } }   // one broken scene never stops the others
  }
}
let started = false;
export function startClock(){ if (!started){ started = true; requestAnimationFrame(beat); } }
