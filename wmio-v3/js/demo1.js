// Hallway frame 1: a booking on the customer's site lands on the owner's side,
// and a dot walks the customer's path: found you, booked, reminded, came in, came back.
import { tick } from './haptics.js';

const NODES = [[40, 'Found you'], [220, 'Booked'], [400, 'Reminded'], [580, 'Came in'], [760, 'Came back']];
const DAYS = { 'Wed 17': 'Wednesday 17', 'Thu 18': 'Thursday 18', 'Fri 19': 'Friday 19', 'Sat 20': 'Saturday 20' };

export function initDemo1(){
  const el = document.querySelector('.pop.d1'); if (!el) return;
  const $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)];
  const bk = $('.bk'), rows = $('.rows'), dot = $('.fdot'), path = $('.fpath');
  const ns = 'http://www.w3.org/2000/svg', g = $('.fnodes');
  const circ = [], lab = [];
  NODES.forEach(([x, t]) => {
    const c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', 48); c.setAttribute('r', 5);
    c.setAttribute('fill', '#0F2A2E'); c.setAttribute('stroke', '#6F8885'); c.setAttribute('stroke-width', 1.5); g.appendChild(c); circ.push(c);
    const l = document.createElementNS(ns, 'text'); l.setAttribute('x', x); l.setAttribute('y', 80); l.setAttribute('text-anchor', 'middle'); l.textContent = t; g.appendChild(l); lab.push(l);
  });
  [[8, 'Google · Instagram · marketplace', 'start'], [760, '5th visit free', 'middle']].forEach(([x, t, a]) => {
    const l = document.createElementNS(ns, 'text'); l.setAttribute('x', x); l.setAttribute('y', 98); l.setAttribute('text-anchor', a); l.setAttribute('class', 'sub'); l.textContent = t; g.appendChild(l); });

  const ROWS0 = rows.innerHTML;
  let st, raf;
  const upd = () => { bk.disabled = !st.tm; bk.textContent = st.tm ? `Book ${st.sv.toLowerCase()} · ${st.dy} · ${st.tm}` : 'Pick a time'; };
  function reset(){
    cancelAnimationFrame(raf); st = { sv: 'Haircut', dy: 'Thu 18', tm: null, done: false };
    $$('.chs').forEach(grp => grp.querySelectorAll('.ch').forEach(c => c.classList.toggle('on', c.dataset.v === st[grp.dataset.g])));
    rows.innerHTML = ROWS0; $('.day').textContent = 'Thursday 18'; $('.n-ct').textContent = '23'; $('.n-cb').textContent = '62%';
    $$('.stamps i').forEach((s, i) => s.className = i < 3 ? 'f' : ''); $('.lt').textContent = '4th visit';
    circ.forEach(c => { c.setAttribute('fill', '#0F2A2E'); c.setAttribute('stroke', '#6F8885'); }); lab.forEach(l => l.classList.remove('on'));
    dot.setAttribute('opacity', 0); upd();
  }
  $$('.chs').forEach(grp => grp.querySelectorAll('.ch:not(.x)').forEach(c => c.addEventListener('click', () => {
    if (st.done) return; grp.querySelectorAll('.ch').forEach(x => x.classList.remove('on')); c.classList.add('on');
    st[grp.dataset.g] = c.dataset.v; tick(8); upd(); })));
  const light = i => { const pink = i === 4; circ[i].setAttribute('fill', pink ? '#ECB6C6' : '#E6ECE9'); circ[i].setAttribute('stroke', pink ? '#ECB6C6' : '#E6ECE9'); lab[i].classList.add('on'); };
  bk.addEventListener('click', () => {
    if (st.done || !st.tm) return; st.done = true; tick(16);
    bk.disabled = true; bk.textContent = 'Booked · a reminder goes out the day before';
    $('.day').textContent = DAYS[st.dy]; if (st.dy !== 'Thu 18') rows.innerHTML = '';
    const r = document.createElement('div'); r.className = 'rw nw'; r.innerHTML = `<b>${st.tm}</b><span class="dt"></span>New · ${st.sv} · deposit paid`;
    const after = [...rows.children].find(x => x.querySelector('b').textContent > st.tm); after ? rows.insertBefore(r, after) : rows.appendChild(r);
    setTimeout(() => { $('.n-ct').textContent = '24'; }, 350);
    const L = path.getTotalLength(), stop = L * 0.62, t0 = performance.now(); let lit = 0; dot.setAttribute('opacity', 1);
    const f = n => { const t = Math.min(1, (n - t0) / 3200), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, p = path.getPointAtLength(e * stop);
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
      while (lit < 5 && p.x >= NODES[lit][0] - 2){ light(lit); tick(6);
        if (lit === 4){ $$('.stamps i')[3].className = 'p'; $('.lt').textContent = 'next one is free'; $('.n-cb').textContent = '63%'; }
        lit++; }
      if (t < 1) raf = requestAnimationFrame(f); };
    raf = requestAnimationFrame(f);
  });
  el.reset = reset;               // the hallway resets the demo each time the screen comes to you
  reset();
}
