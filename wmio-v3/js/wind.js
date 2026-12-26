// The opening moment, seen from the page's side. index.html draws it (it has to be there before any script arrives): Grace Hopper's clock winds back
// once. Behind it, everything that would make the page hiccup later gets done: the page says what's worth waiting for, and hands over the heavy work
// in small pieces, one or two per tick of the hand. If it takes too long the page opens anyway, and what's left is done quietly afterwards.
const w = window.wind || { on: false, left: new Set(), work: [], over: Promise.resolve(null) };
export const over = w.over, dark = w.on;                                         // over: the ring's dots, for the logo to be made of (or nothing); dark: the page starts unlit
export const wait = name => { if (w.on) w.left.add(name); return () => { w.left.delete(name); }; };
/* fn: one piece of the work; true when there's none left. later: what to do with it if the moment has passed */
export const work = (fn, later) => { if (!w.on){ if (later) later(); return; } w.work.push(fn); if (later) w.over.then(() => { if (w.work.includes(fn)) later(); }); };
