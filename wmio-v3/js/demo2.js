// Hallway frame 2: one WhatsApp order runs a whole workflow by itself, drawn like an automation tool
// (nodes and wires): read the order, take the stock out, send the invoice, post tomorrow's batch on social,
// draft the supplier reorder, update the month. The price helper turns costs and a wanted margin into a price.
import { tick } from './haptics.js';

const NODES = [   // b/s: on the wide card; bt/st: the shorter words for a phone
  { id: 'a', t: 'trigger',  b: 'New order',          s: 'WhatsApp message',        bt: 'New order',   st: 'WhatsApp' },
  { id: 'b', t: 'read',     b: 'Order understood',   s: '2 boxes · 1 tray · 9:00', bt: 'Order read',  st: '2 boxes, 1 tray' },
  { id: 'c', t: 'stock',    b: 'Stock taken out',    s: 'flour, butter, boxes',    bt: 'Stock out',   st: 'flour, butter' },
  { id: 'd', t: 'invoice',  b: 'Invoice #0184',      s: 'sent in the same chat',   bt: 'Invoice sent', st: 'same chat' },
  { id: 'e', t: 'social',   b: 'Tomorrow’s batch',   s: 'Instagram + TikTok',      bt: 'Posted',      st: 'IG + TikTok' },
  { id: 'f', t: 'supplier', b: 'Butter running low', s: 'reorder drafted for you', bt: 'Butter low',  st: 'reorder drafted' },
  { id: 'g', t: 'report',   b: 'Your month',         s: 'margin now 36%',          bt: 'Your month',  st: 'margin 36%' }
];
const WIRES = [['a','b'],['b','c'],['b','d'],['b','e'],['c','f'],['c','g'],['d','g'],['e','g']];
const STAGES = [['a'], ['b'], ['c','d','e'], ['f','g']];
// node spots: wide card (a 600 x 250 canvas, left to right) and tall card (a 320 x 248 canvas, top to bottom)
const WIDE = { W: 600, H: 250, a: [0, 95], b: [152, 95], c: [304, 0], d: [304, 95], e: [304, 190], f: [456, 0], g: [456, 142] };
const TALL = { W: 320, H: 232, nw: 100, a: [50, 0], b: [170, 0], c: [0, 86], d: [110, 86], e: [220, 86], f: [55, 172], g: [165, 172] };   // phones: three rows, narrower nodes
const NH = 60;

export function initDemo2(){
  const el = document.querySelector('.pop.d2'); if (!el) return;
  const $ = s => el.querySelector(s), go = $('.go'), ms = $('.ms'), cvs = $('.fl-cv'), box = $('.fl-n'), svg = $('.fl-w'), st = $('.fl-st');
  const nd = {}; NODES.forEach(n => { const d = document.createElement('div'); d.className = 'nd';
    d.innerHTML = `<em>${n.t}</em><b>${n.b}</b><span>${n.s}</span>`; box.appendChild(d); nd[n.id] = d; });
  const words = tall => NODES.forEach(n => { nd[n.id].children[1].textContent = tall ? n.bt : n.b; nd[n.id].children[2].textContent = tall ? n.st : n.s; });
  let wires = [], L = null, sc = 1;
  // lay the nodes out for this card's shape and draw the wires between them (in canvas pixels)
  function layout(){
    const tall = el.classList.contains('tall'), lay = tall ? TALL : WIDE, cw = cvs.clientWidth, ch = cvs.clientHeight, NW = lay.nw || 136;
    if (!cw || (L === lay && sc === Math.min(cw / lay.W, ch / lay.H))) return;
    L = lay; sc = Math.min(cw / lay.W, ch / lay.H); words(tall); const ox = (cw - lay.W * sc) / 2, oy = (ch - lay.H * sc) / 2;
    box.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`;
    NODES.forEach(n => { nd[n.id].style.left = lay[n.id][0] + 'px'; nd[n.id].style.top = lay[n.id][1] + 'px'; nd[n.id].style.width = NW + 'px'; });
    const P = (id, side) => { const [x, y] = lay[id]; const X = x * sc + ox, Y = y * sc + oy;
      return side === 'r' ? [X + NW * sc, Y + NH / 2 * sc] : side === 'l' ? [X, Y + NH / 2 * sc] : side === 'b' ? [X + NW / 2 * sc, Y + NH * sc] : [X + NW / 2 * sc, Y]; };
    svg.innerHTML = ''; wires = WIRES.map(([a, b]) => {
      const sideways = lay[b][1] === lay[a][1] || (!tall && Math.abs(lay[b][0] - lay[a][0]) > NW * 0.9);
      const A = P(a, sideways ? 'r' : 'b'), B = P(b, sideways ? 'l' : 't');
      const d = sideways ? `M${A[0]} ${A[1]} C${(A[0] + B[0]) / 2} ${A[1]} ${(A[0] + B[0]) / 2} ${B[1]} ${B[0]} ${B[1]}`
                         : `M${A[0]} ${A[1]} C${A[0]} ${(A[1] + B[1]) / 2} ${B[0]} ${(A[1] + B[1]) / 2} ${B[0]} ${B[1]}`;
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); svg.appendChild(p);
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3); c.style.opacity = 0; svg.appendChild(c);
      return { a, b, p, c }; });
  }
  new ResizeObserver(layout).observe(cvs); layout();

  function price(){ const m = +ms.value, p = 8.5 / (1 - m / 100), z = $('.pz');
    $('.mv').textContent = m + '%'; $('.pr').textContent = p.toFixed(2);
    const out = p < 12 || p > 16; z.textContent = p < 12 ? 'below what shops charge' : p > 16 ? 'above what shops charge' : 'in range';
    z.style.color = out ? 'var(--touch)' : ''; }
  let lastStep = 40;
  ms.addEventListener('input', () => { price(); const v = +ms.value; if (Math.abs(v - lastStep) >= 3){ tick(5); lastStep = v; } });

  let run = 0;
  const pulse = (w, ms, id) => new Promise(res => { const len = w.p.getTotalLength(), t0 = performance.now(); w.p.classList.add('on'); w.c.style.opacity = 1;
    const f = now => { if (id !== run) return res(); const k = Math.min(1, (now - t0) / ms), q = w.p.getPointAtLength(len * k);
      w.c.setAttribute('cx', q.x); w.c.setAttribute('cy', q.y); if (k < 1) requestAnimationFrame(f); else { w.c.style.opacity = 0; res(); } };
    requestAnimationFrame(f); });
  go.addEventListener('click', async () => {
    if (go.disabled) return; layout(); go.disabled = true; go.textContent = 'Running…'; tick(16);
    const id = ++run; nd.a.classList.add('on'); st.textContent = 'running';
    for (let i = 1; i < STAGES.length; i++){
      const from = new Set(STAGES[i - 1]), to = new Set(STAGES[i]);
      await Promise.all(wires.filter(w => from.has(w.a) && to.has(w.b)).map(w => pulse(w, 620, id)));
      if (id !== run) return;
      STAGES[i].forEach(n => nd[n].classList.add('on')); tick(8);
      if (i === 2) el.classList.add('ran');                            // the reply lands in the chat with the invoice
      if (i === 3) nd.f.classList.add('pk');
    }
    st.textContent = 'done · 3 s'; go.textContent = 'Done, by itself';
  });
  el.reset = () => { run++; NODES.forEach(n => nd[n.id].className = 'nd'); wires.forEach(w => { w.p.classList.remove('on'); w.c.style.opacity = 0; });
    el.classList.remove('ran'); go.disabled = false; go.textContent = 'Send this order'; st.textContent = '';
    ms.value = 40; lastStep = 40; price(); };
  el.reset();
}
