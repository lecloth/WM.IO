// Block 6: the console builds itself while the lines talk to the visitor.
// purpose → imagine (three rough layouts, two fade) → sketch (the real construction lines of this exact form)
// → build (glass fills the boxes on those lines) → refine (it turns to face you, glass becomes polished black,
// one light sweep) → "This one's ours." (the lines go, the form is live).
// The background dots get a job in each phase: see state.cs, read by main.js.
import { registerPin, measurePins, state } from './grid.js';
import { tick } from './haptics.js';

const K = 1.4, CW = 300 * K, CH = 380 * K;                  // the form is designed at 300 x 380, built at 1.4x
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
const NS = 'http://www.w3.org/2000/svg';

export function initConsole(){
  const sec = document.getElementById('console'); if (!sec) return;
  const pin = registerPin(sec); measurePins();
  const plane = sec.querySelector('.cs-plane'), stage = sec.querySelector('.cs-stage');
  const gh = sec.querySelector('.cs-ghosts'), cons = sec.querySelector('.cs-lines');
  const card = sec.querySelector('.cs-card'), glass = sec.querySelector('.cs-glass'), black = sec.querySelector('.cs-black');
  const ui = sec.querySelector('.cs-ui'), shine = sec.querySelector('.cs-shine'), lines = [...sec.querySelectorAll('.cs-l')];

  const el = (t, a, par) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); par.appendChild(e); return e; };
  // imagine: three rough layouts (hand-drawn wobble); two fade, the first is kept
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  const wob = (x, y, w, h, j) => { const r = () => rnd() * j; x *= K; y *= K; w *= K; h *= K;
    return `M${x + r()} ${y + r()} L${x + w + r()} ${y + r()} L${x + w + r()} ${y + h + r()} L${x + r()} ${y + h + r()} Z`; };
  const G = [[[24, 30, 200, 14], [24, 60, 252, 90], [24, 170, 120, 110], [156, 170, 120, 110], [24, 300, 252, 40]],
             [[24, 30, 150, 14], [24, 60, 252, 40], [24, 110, 252, 40], [24, 160, 252, 40], [24, 250, 120, 40]],
             [[24, 30, 252, 14], [24, 80, 252, 72], [24, 162, 252, 74], [24, 240, 252, 34], [24, 281, 252, 34], [24, 326, 252, 37]]]
    .map(lay => { const g = el('g', {}, gh); lay.forEach(r => el('path', { d: wob(...r, 7) }, g)); return g; });
  // sketch: the exact construction of the form below: 6 columns, 24px margins (pink), baselines, then every box
  const C = [];
  const line = (x1, y1, x2, y2, c, w, da) => { const p = el('line', { x1: x1 * K, y1: y1 * K, x2: x2 * K, y2: y2 * K, stroke: c, 'stroke-width': w, 'stroke-dasharray': da || '' }, cons); C.push({ p, L: Math.hypot(x2 - x1, y2 - y1) * K }); };
  const rect = (x, y, w, h, r) => { const p = el('rect', { x: x * K, y: y * K, width: w * K, height: h * K, rx: r * K, stroke: '#E6ECE9', 'stroke-width': 1.2 }, cons); C.push({ p, L: 2 * (w + h) * K }); };
  const txt = (x, y, t) => { const e = el('text', { x: x * K, y: y * K, fill: '#8EA6A3', 'font-size': 11, 'font-family': 'JetBrains Mono, monospace' }, cons); e.textContent = t; C.push({ p: e, t: true }); };
  for (let i = 0; i <= 6; i++) line(24 + i * 42, -30, 24 + i * 42, 410, 'rgba(142,166,163,.4)', .8, '3 4');
  [22, 42, 80, 152, 162, 236, 240, 274, 281, 315, 326, 363].forEach(y => line(-30, y, 330, y, 'rgba(142,166,163,.3)', .8));
  line(0, -30, 0, 410, '#ECB6C6', .9); line(300, -30, 300, 410, '#ECB6C6', .9);
  txt(4, -14, '24'); txt(278, -14, '24'); txt(306, 120, '8');
  rect(0, 0, 300, 380, 20); rect(24, 80, 252, 72, 10); rect(24, 162, 252, 74, 8); rect(24, 240, 252, 34, 10); rect(24, 281, 252, 34, 10); rect(24, 326, 252, 37, 10);
  C.forEach(c => { if (!c.t){ c.p.style.strokeDasharray = c.L; c.p.style.strokeDashoffset = c.L; } else c.p.style.opacity = 0; });

  /* the form itself */
  const form = sec.querySelector('.cs-form');
  form.querySelectorAll('.cs-ck').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); tick(8); }));
  form.addEventListener('submit', e => { e.preventDefault();
    const story = form.querySelector('textarea').value.trim(), who = form.querySelector('.cs-who').value.trim();
    const msg = form.querySelector('.cs-msg');
    if (!story){ msg.textContent = 'Tell us a little first.'; form.querySelector('textarea').focus(); tick(20); return; }
    msg.textContent = ''; tick(14);
    scrollTo({ top: pin.top + pin.len, behavior: 'smooth' });              // the card opens into the full form
  });
  form.querySelectorAll('textarea, input').forEach(i => i.addEventListener('input', () => { form.querySelector('.cs-msg').textContent = ''; }));

  let W = 0, H = 0, active = false, lastLine = -1, copied = false, shownAt = 0;
  const nar = sec.querySelector('.cs-nar'), sheet = sec.querySelector('.cs-sheet'), full = sec.querySelector('.cs-full');
  const ff = full.querySelector('.cf-main'), $f = q => full.querySelector(q);
  /* what was typed in the small card carries over to the full form */
  function copyOver(){
    const st = form.querySelector('.cs-story').value; if (st && !$f('.cf-story').value) $f('.cf-story').value = st;
    const picked = new Set([...form.querySelectorAll('.cs-ck.on')].map(b => b.textContent));
    full.querySelectorAll('.cf-svc .cs-ck').forEach(b => { if (picked.has(b.textContent)){ b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } });
    const w = form.querySelector('select').value.replace('Just exploring', 'Exploring');
    full.querySelectorAll('.cf-when .cs-ck').forEach(b => b.classList.toggle('on', b.textContent === w));
    const nm = form.querySelector('.cs-name').value, who = form.querySelector('.cs-who').value;
    if (nm && !$f('.cf-name').value) $f('.cf-name').value = nm; if (who && !$f('.cf-who').value) $f('.cf-who').value = who;
  }
  full.querySelectorAll('.cf-svc .cs-ck').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); tick(8); }));
  full.querySelectorAll('.cf-when .cs-ck').forEach(b => b.addEventListener('click', () => { full.querySelectorAll('.cf-when .cs-ck').forEach(x => x.classList.remove('on')); b.classList.add('on'); tick(8); }));
  $f('.cf-bp').addEventListener('click', e => { const t = e.currentTarget, on = t.getAttribute('aria-pressed') !== 'true'; t.setAttribute('aria-pressed', on); tick(8); });
  ff.querySelectorAll('textarea, input').forEach(i => i.addEventListener('input', () => { $f('.cf-err').textContent = ''; }));
  ff.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $f('.cf-err'), go = $f('.cf-go');
    const story = $f('.cf-story').value.trim(), who = $f('.cf-who').value.trim();
    if (story.length < 3){ err.textContent = 'Tell us a little first.'; $f('.cf-story').focus(); tick(20); return; }
    if (!/^\+?[\d\s().-]{7,}$/.test(who) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(who)){ err.textContent = 'Add a WhatsApp number or an email so we can answer.'; $f('.cf-who').focus(); tick(20); return; }
    const lead = {
      story, contact: who, contactType: who.includes('@') ? 'email' : 'whatsapp',
      name: $f('.cf-name').value.trim(), city: $f('.cf-city').value.trim(),
      services: [...full.querySelectorAll('.cf-svc .cs-ck.on')].map(b => b.textContent),
      when: (full.querySelector('.cf-when .cs-ck.on') || {}).textContent || '',
      blueprint: $f('.cf-bp').getAttribute('aria-pressed') === 'true',
      company: $f('.cf-company').value,                                   // the hidden trap: people never fill it
      elapsed: Math.round(performance.now() - (shownAt || performance.now())), lang: navigator.language, page: location.pathname
    };
    go.disabled = true; go.textContent = 'Sending…'; err.textContent = '';
    try {
      const r = await fetch(sec.dataset.api || '/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) });
      if (!r.ok) throw new Error(r.status);
      $f('.cf-via').textContent = lead.contactType === 'email' ? 'email' : 'WhatsApp';
      $f('.cf-o1').textContent = (lead.name || 'Someone') + (lead.city ? ' · ' + lead.city : '');
      $f('.cf-o2').textContent = story.length > 220 ? story.slice(0, 220) + '…' : story;
      const tags = [...lead.services, lead.when, lead.blueprint ? 'wants a blueprint' : ''].filter(Boolean);
      const o3 = $f('.cf-o3'); o3.textContent = ''; tags.forEach(t => { const sp = document.createElement('span'); sp.textContent = t; o3.appendChild(sp); });
      full.classList.add('sent'); tick(30);
    } catch (x){ err.textContent = "Couldn't send right now. Please try again in a minute."; tick(20); }
    go.disabled = false; go.textContent = 'Send it to us';
  });
  $f('.cf-again').addEventListener('click', () => { full.classList.remove('sent'); $f('.cf-story').value = ''; $f('.cf-story').focus(); });
  new IntersectionObserver(e => { active = e[0].isIntersecting; if (!active) state.cs = null; }).observe(sec);

  function frame(){
    requestAnimationFrame(frame);
    if (!active) return;
    W = innerWidth; H = innerHeight;
    const mob = W < 720;
    const k = mob ? Math.min(1, (W - 32) / CW, (H - 230) / CH) : Math.min(1.1, (H - 150) / CH, (W * 0.5) / CW);
    stage.style.setProperty('--k', k.toFixed(4));
    const P = clamp((scrollY - pin.top) / Math.max(1, pin.len)), p = clamp(P / 0.88);   // build: first 88% · expansion: the rest
    const im = seg(p, .1, .26), keep = seg(p, .2, .3), sk = seg(p, .3, .5), bu = seg(p, .5, .64), ta = seg(p, .64, .78), tu = seg(p, .62, .76), sh = seg(p, .76, .86), off = seg(p, .7, .82);
    G.forEach((g, i) => { g.style.opacity = im * (i === 2 ? 1 : 1 - keep) * (1 - seg(p, .38, .48)); });
    C.forEach((c, i) => { const t = clamp(sk * 1.6 - i / C.length * 0.6);
      if (c.t) c.p.style.opacity = t * (1 - off); else { c.p.style.strokeDashoffset = c.L * (1 - t); c.p.style.opacity = 1 - off; } });
    card.style.opacity = bu; glass.style.opacity = 1 - ta; black.style.opacity = ta; ui.style.opacity = seg(p, .56, .66);
    shine.style.left = (-60 + 190 * sh) + '%';
    plane.style.transform = `translate(-50%,-50%) scale(${k}) rotateX(${52 * (1 - tu)}deg) rotateZ(${-30 * (1 - tu)}deg) scale(${0.86 + 0.14 * tu})`;
    const idx = p < .1 ? 0 : p < .3 ? 1 : p < .5 ? 2 : p < .64 ? 3 : p < .86 ? 4 : 5;
    if (idx !== lastLine){ lines.forEach((l, i) => l.classList.toggle('on', i === idx)); if (lastLine >= 0) tick(idx === 5 ? 14 : 6); lastLine = idx; }
    const live = p > .86 && P < .9; form.classList.toggle('live', live);
    /* block 7: the card grows into the whole page, and the full form takes over */
    const ex = seg(P, .9, .97), on = seg(P, .95, 1), mob2 = W < 720;
    nar.style.opacity = (1 - ex).toFixed(3);
    ui.style.opacity = (seg(p, .56, .66) * (1 - seg(P, .9, .93))).toFixed(3);
    if (ex > 0.001){
      if (!copied){ copyOver(); copied = true; }
      const r0 = card.getBoundingClientRect(), T = mob2 ? [8, 72, W - 8, H - 8] : [24, 80, W - 24, H - 24];
      const L = (a, b) => a + (b - a) * ex;
      sheet.style.opacity = 1; sheet.style.left = L(r0.left, T[0]) + 'px'; sheet.style.top = L(r0.top, T[1]) + 'px';
      sheet.style.width = L(r0.width, T[2] - T[0]) + 'px'; sheet.style.height = L(r0.height, T[3] - T[1]) + 'px';
      sheet.style.borderRadius = L(28 * k, 24) + 'px'; card.style.visibility = 'hidden';
    } else { sheet.style.opacity = 0; card.style.visibility = ''; if (P < .86) copied = false; }
    full.style.opacity = on.toFixed(3);
    const fullLive = P > .985; full.classList.toggle('live', fullLive);
    if (fullLive && !shownAt) shownAt = performance.now(); if (!fullLive) shownAt = 0;
    // what the background dots need: the card's box on screen and the phase of the build
    const r = card.getBoundingClientRect(), cols = [];
    for (let i = 0; i <= 6; i++) cols.push(r.left + (r.width * (24 + i * 42) / 300));
    state.cs = { im: im * (1 - sk), sk: sk * (1 - off), bu: bu * (1 - ta * 0.5), pol: ta, rect: [r.left, r.top, r.right, r.bottom], cols,
      rows: [80, 152, 162, 236, 240, 274, 281, 315, 326, 363].map(y => r.top + r.height * y / 380) };
  }
  requestAnimationFrame(frame);
}
