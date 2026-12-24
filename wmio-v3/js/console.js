// Block 6: the console builds itself while the lines talk to the visitor, and the background dots do all the drawing:
// purpose (a speech bubble: this tool's why) → imagine (three rough layouts, two dissolve) → sketch (the exact
// construction of this form: columns, baselines, pink margins, every box) → build (the dots crowd the outlines
// until they fuse into lines, the glass fills in) → refine (it turns to face you, polished black, one light sweep)
// → "This one's ours." (the form is live). The point sets live here; main.js moves the dots (state.cs).
import { registerPin, measurePins, state } from './grid.js';
import { tick } from './haptics.js';
import { onFrame } from './clock.js';

const K = 1.4, CW = 300 * K, CH = 380 * K;                  // the form is designed at 300 x 380, built at 1.4x
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));
const NS = 'http://www.w3.org/2000/svg';
/* projective map maths (same as the hallway screens) */
function adj(m){ return [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]]; }
function mul(a, b){ const c = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++){ let s = 0; for (let k = 0; k < 3; k++) s += a[3*i+k] * b[3*k+j]; c[3*i+j] = s; } return c; }
function basis(p){ const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1];
  const v = adj(m); const x = [v[0]*p[3][0]+v[1]*p[3][1]+v[2], v[3]*p[3][0]+v[4]*p[3][1]+v[5], v[6]*p[3][0]+v[7]*p[3][1]+v[8]];
  return mul(m, [x[0], 0, 0, 0, x[1], 0, 0, 0, x[2]]); }

export function initConsole(){
  const sec = document.getElementById('console'); if (!sec) return;
  const pin = registerPin(sec); measurePins();
  /* the timeline, as fractions of the section (7.5 screens of scroll): the build (the dots draw the form, it turns to
     face you, the card is live), then the card grows into the whole page and the full form fades in as it lands */
  const BUILD = .88, GROW0 = .9, GROW1 = .97, ON0 = .95, ON1 = 1, LIVE = .985;
  state.beats.console = () => [0.05, 0.2, 0.4, 0.56, 0.78, 0.9].map(p => pin.top + p * BUILD * pin.len);
  const plane = sec.querySelector('.cs-plane'), stage = sec.querySelector('.cs-stage');
  const cons = sec.querySelector('.cs-lines'), probes = [...sec.querySelectorAll('.cs-pr')];
  const card = sec.querySelector('.cs-card'), glass = sec.querySelector('.cs-glass'), black = sec.querySelector('.cs-black');
  const ui = sec.querySelector('.cs-ui'), shine = sec.querySelector('.cs-shine'), lines = [...sec.querySelectorAll('.cs-l')];

  const el = (t, a, par) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); par.appendChild(e); return e; };
  /* the dot drawings, in the form's design units (300 x 380) */
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  function rr(x, y, w, h, r, st, out, jit = 0, tag){                 // a rounded box as dots, evenly along its outline
    const s1 = w - 2 * r, s2 = h - 2 * r, a = Math.PI / 2 * r, per = 2 * (s1 + s2) + 4 * a, n = Math.max(4, Math.round(per / st));
    const parts = [[s1, t => [x + r + t, y]], [a, t => { const q = -Math.PI / 2 + t / r; return [x + w - r + Math.cos(q) * r, y + r + Math.sin(q) * r]; }],
      [s2, t => [x + w, y + r + t]], [a, t => { const q = t / r; return [x + w - r + Math.cos(q) * r, y + h - r + Math.sin(q) * r]; }],
      [s1, t => [x + w - r - t, y + h]], [a, t => { const q = Math.PI / 2 + t / r; return [x + r + Math.cos(q) * r, y + h - r + Math.sin(q) * r]; }],
      [s2, t => [x, y + h - r - t]], [a, t => { const q = Math.PI + t / r; return [x + r + Math.cos(q) * r, y + r + Math.sin(q) * r]; }]];
    for (let i = 0; i < n; i++){ let d = i / n * per;
      for (let k = 0; k < 8; k++){ const [L, f] = parts[k]; if (d <= L || k === 7){ const [px, py] = f(Math.min(d, L)); out.push([px + rnd() * jit, py + rnd() * jit, tag]); break; } d -= L; } } }
  const ln = (x1, y1, x2, y2, st, out, tag) => { const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / st); for (let i = 0; i <= n; i++) out.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, tag]); };
  const BOX = [[0, 0, 300, 380, 20], [24, 80, 252, 72, 10], [24, 162, 252, 74, 8], [24, 240, 252, 34, 10], [24, 281, 252, 34, 10], [24, 326, 252, 37, 10]];
  /* the drawings get denser as the form gets bigger on screen (u scales every dot spacing), so on a large screen the
     dots sit as close together as they do on a laptop; rebuilt when the size changes */
  function makeSets(u){
    s = 7;
    // purpose: a speech bubble with a typing "…" (untilted, in screen units around the stage centre)
    const K0 = []; rr(-110, -70, 220, 140, 28, 8 * u, K0); ln(-62, 70, -82, 102, 8 * u, K0); ln(-82, 102, -30, 70, 8 * u, K0);
    [-30, 0, 30].forEach(dx => { for (let a = 0; a < 7; a++) K0.push([dx + Math.cos(a) * 3.5, Math.sin(a) * 3.5]); K0.push([dx, 0]); });
    // imagine: three rough layouts side by side, wobbling; tag = which one (2 is kept: it is the real form's layout)
    const LAY = [[[24, 30, 200, 14], [24, 60, 252, 90], [24, 170, 120, 110], [156, 170, 120, 110], [24, 300, 252, 40]],
                 [[24, 30, 150, 14], [24, 60, 252, 40], [24, 110, 252, 40], [24, 160, 252, 40], [24, 250, 120, 40]],
                 [[24, 30, 252, 14], [24, 80, 252, 72], [24, 162, 252, 74], [24, 240, 252, 34], [24, 281, 252, 34], [24, 326, 252, 37]]];
    const K1 = [], SC = 0.4;
    LAY.forEach((lay, g) => { const t = []; rr(0, 0, 300, 380, 20, 12 * u, t, 8); lay.forEach(r => rr(r[0], r[1], r[2], r[3], 4, 10 * u, t, 6));
      // the one we keep sits in the middle, where the form will be
      const dx = [-1, 1, 0][g] * 300 * SC * 1.08; t.forEach(([x, y]) => K1.push([150 + dx + (x - 150) * SC, 190 + (y - 190) * SC, g])); });
    // sketch: the real construction: column rows of dots (0 = faint), the 24px margins (2 = pink), every box (1)
    const K2 = []; for (let i = 0; i <= 6; i++) ln(24 + i * 42, -30, 24 + i * 42, 410, 12 * u, K2, 0);
    [42, 80, 152, 162, 236, 240, 274, 281, 315, 326, 363].forEach(y => ln(-30, y, 330, y, 13 * u, K2, 0));
    ln(0, -40, 0, 420, 8 * u, K2, 2); ln(300, -40, 300, 420, 8 * u, K2, 2); BOX.forEach(b => rr(...b, 6 * u, K2, 0, 1));
    // build: the same boxes, dots crowded until they read as lines
    const K3 = []; BOX.forEach(b => rr(...b, 2.4 * u, K3, 0, 1));
    return [K0, K1, K2, K3];
  }
  let SETS = makeSets(1), setU = 1, setVer = 0;

  // the lines the dots fuse into (only the boxes: everything else stays dots and leaves)
  const C = [];
  const line = (x1, y1, x2, y2, c, w, da) => { const p = el('line', { x1: x1 * K, y1: y1 * K, x2: x2 * K, y2: y2 * K, stroke: c, 'stroke-width': w, 'stroke-dasharray': da || '' }, cons); C.push({ p, L: Math.hypot(x2 - x1, y2 - y1) * K }); };
  const rect = (x, y, w, h, r) => { const p = el('rect', { x: x * K, y: y * K, width: w * K, height: h * K, rx: r * K, stroke: '#E6ECE9', 'stroke-width': 1.6 }, cons); C.push({ p, L: 2 * (w + h) * K }); };
  const txt = (x, y, t) => { const e = el('text', { x: x * K, y: y * K, fill: '#8EA6A3', 'font-size': 11, 'font-family': 'JetBrains Mono, monospace' }, cons); e.textContent = t; C.push({ p: e, t: true }); };
  rect(0, 0, 300, 380, 20); rect(24, 80, 252, 72, 10); rect(24, 162, 252, 74, 8); rect(24, 240, 252, 34, 10); rect(24, 281, 252, 34, 10); rect(24, 326, 252, 37, 10);
  C.forEach(c => { c.p.style.opacity = 0; });

  /* the form itself */
  const form = sec.querySelector('.cs-form');
  form.querySelectorAll('.cs-ck').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); tick(8); }));
  /* one-choice groups (the card's "When" bar, the full form's "When" chips): click or arrow keys, one stop for Tab */
  function radios(g){
    const bs = [...g.querySelectorAll('[role=radio]')], pl = g.querySelector('.cs-pl');
    const slide = now => { if (!pl) return; const b = g.querySelector('[aria-checked=true]'); if (now) pl.style.transition = 'none';
      pl.style.left = b.offsetLeft + 'px'; pl.style.width = b.offsetWidth + 'px'; if (now){ void pl.offsetWidth; pl.style.transition = ''; } };
    const pick = (b, focus) => { bs.forEach(x => { const on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; x.classList.toggle('on', on); }); if (focus) b.focus(); slide(); };
    bs.forEach((b, i) => {
      b.addEventListener('click', () => { pick(b); tick(8); });
      b.addEventListener('keydown', e => { const n = bs.length, j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1 + n, ArrowUp: i - 1 + n, Home: 0, End: n - 1 }[e.key];
        if (j === undefined) return; e.preventDefault(); pick(bs[j % n], true); tick(8); }); });
    return { pick, slide, bs };
  }
  const cw = form.querySelector('.cs-when'), cwL = cw.querySelector('span'), cwSeg = cw.querySelector('.cs-seg'), cwR = radios(cwSeg);
  /* the bar never runs past its box: if a fallback font, a minimum font size or text zoom makes it wider, the words
     shrink a little, and as a last resort the "When" label steps aside (the group keeps its spoken name) */
  function fitWhen(){
    cwL.style.display = ''; let fs = 12.5; cwSeg.style.setProperty('--fs', fs + 'px');
    const room = () => cw.clientWidth - 21 - (cwL.style.display === 'none' ? 0 : cwL.offsetWidth + 10);
    while (cwSeg.scrollWidth > room() && fs > 11){ fs -= 0.5; cwSeg.style.setProperty('--fs', fs + 'px'); }
    if (cwSeg.scrollWidth > room()) cwL.style.display = 'none';
    cwR.slide(true);
  }
  fitWhen(); document.fonts && document.fonts.ready.then(fitWhen);
  let fwT; addEventListener('resize', () => { clearTimeout(fwT); fwT = setTimeout(fitWhen, 120); });
  form.addEventListener('submit', e => { e.preventDefault();
    const story = form.querySelector('textarea').value.trim(), who = form.querySelector('.cs-who').value.trim();
    const msg = form.querySelector('.cs-msg');
    if (!story){ msg.textContent = 'Tell us a little first.'; form.querySelector('textarea').focus(); tick(20); return; }
    msg.textContent = ''; tick(14);
    scrollTo({ top: pin.top + pin.len, behavior: 'smooth' });              // the card opens into the full form
  });
  form.querySelectorAll('textarea, input').forEach(i => i.addEventListener('input', () => { form.querySelector('.cs-msg').textContent = ''; }));

  let W = 0, H = 0, active = false, lastLine = -1, copied = false, shownAt = 0, r0 = null, r0W = 0, r0H = 0, shW = 0, shH = 0, qC = null, qW = 0, qH = 0;
  const nar = sec.querySelector('.cs-nar'), sheet = sec.querySelector('.cs-sheet'), shade = sec.querySelector('.cs-sheet-sh'), full = sec.querySelector('.cs-full');
  const ff = full.querySelector('.cf-main'), $f = q => full.querySelector(q);
  /* what was typed in the small card carries over to the full form */
  function copyOver(){
    const st = form.querySelector('.cs-story').value; if (st && !$f('.cf-story').value) $f('.cf-story').value = st;
    const picked = new Set([...form.querySelectorAll('.cs-ck.on')].map(b => b.textContent));
    full.querySelectorAll('.cf-svc .cs-ck').forEach(b => { if (picked.has(b.textContent)){ b.classList.add('on'); b.setAttribute('aria-pressed', 'true'); } });
    const w = (form.querySelector('.cs-seg [aria-checked=true]') || {}).textContent, wb = fwR.bs.find(b => b.textContent === w); if (wb) fwR.pick(wb);
    const nm = form.querySelector('.cs-name').value, who = form.querySelector('.cs-who').value;
    if (nm && !$f('.cf-name').value) $f('.cf-name').value = nm; if (who && !$f('.cf-who').value) $f('.cf-who').value = who;
  }
  full.querySelectorAll('.cf-svc .cs-ck').forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); tick(8); }));
  const fwR = radios(full.querySelector('.cf-when'));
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
  new IntersectionObserver(e => { active = e[0].isIntersecting; if (!active){ state.cs = null; state.cover = null; } }).observe(sec);
  const cover = { x: 0, y: 0, w: 0, h: 0, r: 0 };                  // the grown sheet (opaque), for the dots: what it hides needs no drawing

  function frame(){
    if (!active) return;
    W = document.documentElement.clientWidth || innerWidth; H = innerHeight;   // the page's width without the scrollbar, like the form's box
    const mob = W < 720;
    const k = mob ? Math.min(1, (W - 32) / CW, (H - 230) / CH) : Math.min(1.4, (H - 120) / CH, (W * 0.5) / CW);   // the form fills its half on big screens
    stage.style.setProperty('--k', k.toFixed(4));
    const P = clamp((state.y - pin.top) / Math.max(1, pin.len)), p = clamp(P / BUILD);   // the build, then the growth
    const im = seg(p, .1, .26), keep = seg(p, .2, .3), sk = seg(p, .3, .5), bu = seg(p, .5, .64), ta = seg(p, .64, .78), tu = seg(p, .62, .76), sh = seg(p, .76, .86), off = seg(p, .7, .82);
    const fuse = seg(p, .56, .64);                               // the crowded dots fuse into the box lines
    C.forEach(c => { c.p.style.opacity = (fuse * (1 - off)).toFixed(3); });
    card.style.opacity = seg(p, .6, .68); glass.style.opacity = 1 - ta; black.style.opacity = ta; ui.style.opacity = seg(p, .56, .66);
    shine.style.left = (-60 + 190 * sh) + '%';
    plane.style.transform = `translate(-50%,-50%) scale(${k}) rotateX(${52 * (1 - tu)}deg) rotateZ(${-30 * (1 - tu)}deg) scale(${(mob ? 0.64 : 0.86) + (mob ? 0.36 : 0.14) * tu})`;   // phones: the tilted plane is wider than it is tall, so it sits smaller until it turns
    const idx = p < .1 ? 0 : p < .3 ? 1 : p < .5 ? 2 : p < .64 ? 3 : p < .86 ? 4 : 5;
    if (idx !== lastLine){ lines.forEach((l, i) => l.classList.toggle('on', i === idx)); if (lastLine >= 0) tick(idx === 5 ? 14 : 6);
      lastLine = idx; }
    const live = p > .86 && P < GROW0; form.classList.toggle('live', live);
    /* block 7: the card grows into the whole page, and the full form takes over */
    const ex = seg(P, GROW0, GROW1), on = seg(P, ON0, ON1), mob2 = W < 720;
    nar.style.opacity = (1 - ex).toFixed(3);
    ui.style.opacity = (seg(p, .56, .66) * (1 - seg(P, GROW0, GROW0 + .03))).toFixed(3);
    if (ex > 0.001){
      if (!copied){ copyOver(); copied = true; }
      if (!r0 || r0W !== W || r0H !== H){ r0 = card.getBoundingClientRect(); r0W = W; r0H = H; }   // the card doesn't move while it grows: measured once
      const T = mob2 ? [8, 72, W - 8, H - 8] : [24, 80, W - 24, H - 24], L = (a, b) => a + (b - a) * ex;
      const x = L(r0.left, T[0]), y = L(r0.top, T[1]), w = L(r0.width, T[2] - T[0]), h = L(r0.height, T[3] - T[1]), rad = L(28 * k, 24);
      sheet.style.opacity = 1; sheet.style.left = x + 'px'; sheet.style.top = y + 'px'; sheet.style.width = w + 'px'; sheet.style.height = h + 'px';
      sheet.style.borderRadius = rad + 'px'; card.style.visibility = 'hidden';
      cover.x = x; cover.y = y; cover.w = w; cover.h = h; cover.r = rad; state.cover = cover;
      // its big soft shadow is painted once, at full size, and only moved and scaled (no repaint while it grows)
      const tw = T[2] - T[0], th = T[3] - T[1];
      if (shW !== tw || shH !== th){ shade.style.width = tw + 'px'; shade.style.height = th + 'px'; shW = tw; shH = th; }
      shade.style.opacity = 1; shade.style.transform = `translate(${x}px,${y}px) scale(${w / tw},${h / th})`;
    } else { sheet.style.opacity = 0; shade.style.opacity = 0; card.style.visibility = ''; r0 = null; if (P < .86) copied = false; state.cover = null; }
    full.style.opacity = on.toFixed(3);
    const fullLive = P > LIVE; full.classList.toggle('live', fullLive);
    if (fullLive && !shownAt) shownAt = performance.now(); if (!fullLive) shownAt = 0;
    // what the background dots need: where the form's plane is on screen (a projective map from its design units,
    // measured from the plane's four corners), the stage centre for the untilted bubble, and how far each move has got
    const u = Math.min(1, 1.25 / (k * K));                          // design units per dot step at this size
    if (Math.abs(u - setU) > setU * 0.05){ SETS = makeSets(u); setU = u; setVer++; }
    if (tu < 1 || !qC || qW !== W || qH !== H){ qC = probes.map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top]; }); qW = W; qH = H; }
    const q = qC;
    const M = mul(basis(q), adj(basis([[0, 0], [300, 0], [300, 380], [0, 380]])));
    const lin = (a, b) => clamp((p - a) / (b - a));
    state.cs = { pol: ta, M, sets: SETS, ver: setVer, cx: (q[0][0] + q[2][0]) / 2, cy: (q[0][1] + q[2][1]) / 2, kk: k * K * 0.92,
      st: [lin(0, .08), lin(.1, .19), lin(.3, .42), lin(.5, .6), lin(.64, .74)], keep: lin(.2, .29), fuse, wob: 1 - lin(.3, .4) };
  }
  onFrame(frame, 30);
}
