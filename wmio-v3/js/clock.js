// The story clock, piece 1 (1a): one heartbeat for the whole page. On every screen refresh the scroll moves first
// (the speed limit), then every scene draws from that same scroll position, in a fixed order, so the pinned page and
// the canvases are never a frame apart. Order: pace 0 → steps 10 → hallway 20 → console 30 → dots 40 (the dots draw
// last because they read what the hallway and the console set this frame).
import { state, pins } from './grid.js';
import { nextY } from './pace.js';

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

/* The stage (1b): the whole page is one fixed layer (<main id="top">) that the clock slides; the body keeps the page's
   real height underneath, so the scrollbar, keys and touch scrolling stay the browser's own. The five pinned sections
   are held by the clock instead of position:sticky (same rule: slide down by how far we are into the section, up to
   its length). The clock chases the scroll position at a capped speed (js/pace.js). */
let stage = null;
const fitBody = () => { document.body.style.height = stage.offsetHeight + 'px'; };
export function initStage(){
  stage = document.getElementById('top');
  fitBody(); new ResizeObserver(fitBody).observe(stage);
  let lastTf = '';
  onFrame(now => {
    const y = state.y = nextY(state.y, scrollY, now);
    const tf = `translate3d(0,${-y}px,0)`; if (tf !== lastTf){ stage.style.transform = tf; lastTf = tf; }
    for (const p of pins){
      if (p.inner === undefined) p.inner = p.el.querySelector(':scope > [class$="-pin"]');
      if (!p.inner) continue;
      const t = Math.min(Math.max(y - p.top, 0), p.len), ptf = t ? `translate3d(0,${t}px,0)` : '';
      if (ptf !== p.tf){ p.inner.style.transform = ptf; p.tf = ptf; }
    }
  }, 2);
}
