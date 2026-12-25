// The second sign, on the bakery's warehouse: one message goes in and a receipt comes out, line by line, for everything that then did itself.
import { tick } from './haptics.js';

export function initDemo2(){
  const el = document.querySelector('.pop.d2'); if (!el) return;
  const go = el.querySelector('.ms-s'), paper = el.querySelector('.tk-p'), no = el.querySelector('.tk-n'), lines = [...paper.children];
  let run = 0, num = 183;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // how much of the paper is out of the printer: its first line comes first, like on any till
  const out = i => { const h = paper.offsetHeight, y = i < 0 ? 0 : i >= lines.length - 1 ? h : lines[i].offsetTop + lines[i].offsetHeight + 6; return `translateY(${(h - y).toFixed(1)}px)`; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function print(){
    const id = ++run; go.disabled = true; go.textContent = 'Printing…'; tick(12);
    // the last order's receipt is torn off, the new one starts
    paper.style.transition = 'transform .55s cubic-bezier(.5,0,.8,.45),opacity .25s .28s'; paper.style.opacity = 0; paper.style.transform = 'translate(26px,-62%) rotate(5deg)'; await wait(600); if (id !== run) return;
    no.textContent = '0' + ++num; paper.style.transition = 'none'; paper.style.opacity = 1; paper.style.transform = out(-1); void paper.offsetHeight; await wait(160); if (id !== run) return;
    el.used = true;
    for (let i = 0; i < lines.length; i++){
      paper.style.transition = still ? 'none' : `transform ${i ? 0.24 : 0.34}s cubic-bezier(.3,.1,.3,1)`; paper.style.transform = out(i); tick(4);
      await wait(i === 0 ? 480 : i === lines.length - 2 ? 620 : 330); if (id !== run) return; }
    go.textContent = 'Done, by itself'; await wait(2600); if (id !== run) return; go.disabled = false; go.textContent = 'Send another'; }
  go.addEventListener('click', () => { if (!go.disabled) print(); });
  el.arrive = () => { const id = run; setTimeout(() => { if (id === run && !el.used) print(); }, 800); };
  el.reset = () => { run++; el.used = false; num = 183; no.textContent = '0183'; go.disabled = false; go.textContent = 'Send it'; paper.style.transition = 'none'; paper.style.opacity = 1; paper.style.transform = 'none'; };
  el.reset();
}
