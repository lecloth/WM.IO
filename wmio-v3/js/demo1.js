// The first sign, on the salon: the shop is shut, the book is open. While you look, somebody books; then you can.
import { tick } from './haptics.js';

export function initDemo1(){
  const el = document.querySelector('.pop.d1'); if (!el) return;
  const free = [...el.querySelectorAll('button.bk-r')], foot = el.querySelector('.bk-f'); let n = 0, t = 0;
  const count = () => { foot.textContent = 'While you slept: ' + (n ? `${n} ${n > 1 ? 'bookings' : 'booking'}` : 'nothing yet'); };
  // a name is written in, left to right, like with a pen
  function write(r, who, you){
    r.classList.add('own'); if (you) r.classList.add('you'); r.disabled = true;
    r.querySelector('span').innerHTML = `<i class="ink" style="font-style:normal"></i>`; r.querySelector('.ink').textContent = who;
    const e = document.createElement('em'); e.textContent = you ? 'deposit paid' : 'just now'; r.appendChild(e);
    requestAnimationFrame(() => requestAnimationFrame(() => r.classList.add('in'))); n++; setTimeout(count, 700); }
  free.forEach(r => r.addEventListener('click', () => { if (el.classList.contains('set')) return; clearTimeout(t); el.classList.add('set'); tick(16); write(r, 'You, finally', true); }));
  el.arrive = () => { clearTimeout(t); if (!n) t = setTimeout(() => { if (!n){ write(free[1], 'Fringe. She’s sure.'); tick(6); } }, 900); };
  el.reset = () => { clearTimeout(t); n = 0; el.classList.remove('set'); count();
    free.forEach(r => { r.className = 'bk-r'; r.disabled = false; r.querySelector('span').textContent = 'free'; const e = r.querySelector('em'); if (e) e.remove(); }); };
  el.reset();
}
