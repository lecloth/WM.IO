// Block 6: what happens next, told with one small job from start to finish: a contact form nobody fills in. We talk (five
// speech bubbles), we design it (three rough layouts, one is kept and drawn out properly, with the words in it), we build it
// (the drawing tips back, its dots fuse into lines, and the real parts come down onto them one by one), and it turns to face
// you: it's the form on this page, and it really sends. The point sets live here; main.js moves the dots (state.cs).
import { registerPin, measurePins, state } from './grid.js';
import { tick, buzz } from './haptics.js';
import { onFrame } from './clock.js';

const K = 1.4, CW = 420, CH = 532;                          // the form is 420 x 532; its drawings are in units of 1.4 px (300 x 380)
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
  /* the timeline, in screens of scroll: T runs to END. You stop at the talk, the design, the build and the form, which is where the page ends */
  const END = 5.2, LIVE = 4.95, TALK = 1.22, DESIGN = 3, BUILD = 4.02;
  const at = t => pin.top + t / END * pin.len;
  state.beats.console = () => [TALK, DESIGN, BUILD, END].map(at);
  /* however hard you scroll, this is as fast as each part may go by: long enough to see it happen. The three rough layouts stand still for a moment. And a push always plays on to the next stop (pace.js) */
  for (const [a, b, k] of [[.7, 1.12, .45], [1.3, 2.9, .46], [1.93, 2.06, .06], [3.1, 3.95, .28], [4.1, 5.05, .34]]) state.zones.push({ id: 'form', get from(){ return at(a); }, get to(){ return at(b); }, k });
  state.flows.push({ get from(){ return state.beats.turn ? state.beats.turn()[0] + 2 : at(-.5); }, get to(){ return at(END) - 2; } });
  /* and what it feels like in your hand (Android). [when, the vibration]: on, off, on… in ms */
  const you = [15], us = [6, 45, 7], word = [4], small = [13, 28, 5];
  const FEEL = [[-.05, you], [.22, us], [.49, you], [.76, us], [1.03, you],                                        // the talk: a message sent, a message in
    [1.45, [3, 34, 3, 34, 3, 34, 3, 34, 3, 34, 3]], [1.8, [8]], [1.88, [8]], [1.95, [8]], [2.1, [24]],             // the bubbles fall apart, one layout, two, three. This one
    [2.5, [12]], ...[0, 1, 2, 3, 4, 5, 6].map(i => [2.6 + i * .05, word]),                                         // drawn properly, then the words go in
    [3.12, [4, 38, 4, 38, 4, 38, 4, 38, 4]], [3.55, [10]],                                                         // it tips back, its dots become lines
    [3.92, [24, 34, 7]], [4.06, small], [4.2, small], [4.34, small], [4.54, [36, 44, 14, 50, 6]],                  // the parts land, the big one last
    [4.66, [4, 66, 5, 56, 6, 46, 8, 36, 10]], [LIVE, [16, 48, 34]]].map(([t, p]) => ({ t, p }));                    // it gets up, and it's yours
  let was = null, hitAt = -1e9, hit = 0; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const plane = sec.querySelector('.cs-plane'), stage = sec.querySelector('.cs-stage');
  const cons = sec.querySelector('.cs-lines'), probes = [...sec.querySelectorAll('.cs-pr')];
  const black = sec.querySelector('.cs-black'), shine = sec.querySelector('.cs-shine'), lines = [...sec.querySelectorAll('.cs-l')];
  const talk = sec.querySelector('.cs-talk'), said = [...sec.querySelectorAll('.cs-b')], notes = [...sec.querySelectorAll('.cs-plan > *')];
  /* the form's parts, in the order they're put on: where each one sits (px), when it leaves the air and when it lands, from how high */
  const PARTS = [['.cs-story', 34, 84, 352, 204, 3.42, 3.92, 110], ['.cs-when', 34, 300, 352, 56, 3.48, 4.06, 105], ['.cs-name', 34, 366, 171, 56, 3.54, 4.2, 118], ['.cs-who', 215, 366, 171, 56, 3.58, 4.34, 130], ['.cs-send', 34, 432, 352, 58, 3.66, 4.54, 285]]
    .map(([q, x, y, w, h, a, b, z]) => ({ e: sec.querySelector(q), x, y, w, h, a, b, z, down: false, ties: [] }));
  const head = sec.querySelector('.cs-h');

  const el = (t, a, par) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); par.appendChild(e); return e; };
  /* the dot drawings, in the form's design units (300 x 380) */
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - .5;
  function rr(x, y, w, h, r, st, out, jit = 0, tag){                 // a rounded box as dots, evenly along its outline (r: one radius, or one for each corner from the top left, clockwise)
    const [p, q_, r_, s_] = Array.isArray(r) ? r : [r, r, r, r], H2 = Math.PI / 2, arc = (cx, cy, R, a0) => [H2 * R, t => { const q = a0 + (R ? t / R : 0); return [cx + Math.cos(q) * R, cy + Math.sin(q) * R]; }];
    const parts = [[w - p - q_, t => [x + p + t, y]], arc(x + w - q_, y + q_, q_, -H2), [h - q_ - r_, t => [x + w, y + q_ + t]], arc(x + w - r_, y + h - r_, r_, 0),
      [w - r_ - s_, t => [x + w - r_ - t, y + h]], arc(x + s_, y + h - s_, s_, H2), [h - s_ - p, t => [x, y + h - s_ - t]], arc(x + p, y + p, p, Math.PI)];
    const per = parts.reduce((v, [L]) => v + L, 0), n = Math.max(4, Math.round(per / st));
    for (let i = 0; i < n; i++){ let d = i / n * per;
      for (let k = 0; k < 8; k++){ const [L, f] = parts[k]; if (d <= L || k === 7){ const [px, py] = f(Math.min(d, L)); out.push([px + rnd() * jit, py + rnd() * jit, tag]); break; } d -= L; } } }
  const ln = (x1, y1, x2, y2, st, out, tag) => { const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / st); for (let i = 0; i <= n; i++) out.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, tag]); };
  const BOX = [[0, 0, CW / K, CH / K, 20], ...PARTS.map(a => [a.x / K, a.y / K, a.w / K, a.h / K, 10])], BILL = [0, (CH + 20) / K, CW / K, 52 / K, 10];
  /* the drawings get denser as the form gets bigger on screen (u scales every dot spacing), so on a large screen the
     dots sit as close together as they do on a laptop; rebuilt when the size changes */
  function makeSets(u){
    s = 7;
    // talk: the outline of every bubble, measured round its words (in px around the middle of the stage; tag = which bubble)
    const K0 = [], tw = talk.offsetWidth / 2, th = talk.offsetHeight / 2;
    said.forEach((b, i) => { const you = b.classList.contains('you'), r = Math.min(24, b.offsetHeight / 2); rr(b.offsetLeft - tw, b.offsetTop - th, b.offsetWidth, b.offsetHeight, you ? [r, r, 5, r] : [r, r, r, 5], 7, K0, 0, i); });
    // imagine: three rough layouts side by side, wobbling; tag = which one (2 is kept: it is the real form's layout)
    const LAY = [[[24, 30, 200, 14], [24, 60, 252, 90], [24, 170, 120, 110], [156, 170, 120, 110], [24, 300, 252, 40]],
                 [[24, 30, 150, 14], [24, 60, 252, 40], [24, 110, 252, 40], [24, 160, 252, 40], [24, 250, 120, 40]],
                 [[24, 30, 252, 14], [24, 60, 252, 146], [24, 214, 252, 40], [24, 261, 122, 40], [154, 261, 122, 40], [24, 309, 252, 41]]];
    const K1 = [], SC = innerWidth < 720 ? 0.32 : 0.4;
    LAY.forEach((lay, g) => { const t = []; rr(0, 0, 300, 380, 20, 12 * u, t, 8); lay.forEach(r => rr(r[0], r[1], r[2], r[3], 4, 10 * u, t, 6));
      // the one we keep sits in the middle, where the form will be
      const dx = [-1, 1, 0][g] * 300 * SC * 1.08; t.forEach(([x, y]) => K1.push([150 + dx + (x - 150) * SC, 190 + (y - 190) * SC, g])); });
    // design: the real construction: a faint mark in the margin for every edge (0), then every box, and the bill underneath (1)
    const K2 = []; if (innerWidth >= 720) [24, 146, 154, 276].forEach(x => ln(x, -34, x, -8, 7 * u, K2, 0));
    [60, 206, 214, 254, 261, 301, 309, 350].forEach(y => { ln(-34, y, -8, y, 7 * u, K2, 0); ln(308, y, 334, y, 7 * u, K2, 0); });
    BOX.forEach(b => rr(...b, 6 * u, K2, 0, 1)); rr(...BILL, 6 * u, K2, 0, 1); [1, 2].forEach(i => ln(100 * i, BILL[1] + 6, 100 * i, BILL[1] + BILL[3] - 6, 6 * u, K2, 1));
    // build: the same boxes, dots crowded until they read as lines
    const K3 = []; BOX.forEach(b => rr(...b, 2.4 * u, K3, 0, 1));
    return [K0, K1, K2, K3];
  }
  let SETS = makeSets(1), setU = 1, setVer = 0;

  // the lines the dots fuse into; each one goes when its part has landed on it
  const C = BOX.map(([x, y, w, h, r]) => { const p = el('rect', { x: x * K, y: y * K, width: w * K, height: h * K, rx: r * K, stroke: '#E6ECE9', 'stroke-width': 1.6 }, cons); p.style.opacity = 0; return p; });
  // and the dotted strings a part comes down on, one at each corner
  const tieBox = sec.querySelector('.cs-ties');
  PARTS.forEach(a => { for (const [x, y] of [[a.x + 10, a.y], [a.x + a.w - 10, a.y], [a.x + a.w - 10, a.y + a.h], [a.x + 10, a.y + a.h]]){ const i = document.createElement('i'); i.style.left = x + 'px'; i.style.top = y + 'px'; tieBox.appendChild(i); a.ties.push(i); } });

  /* the form itself */
  const form = sec.querySelector('.cs-form');
  /* "When" is one choice: click or arrow keys, one stop for Tab */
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
    const room = () => cw.clientWidth - 22 - (cwL.style.display === 'none' ? 0 : cwL.offsetWidth + 10);
    while (cwSeg.scrollWidth > room() && fs > 11){ fs -= 0.5; cwSeg.style.setProperty('--fs', fs + 'px'); }
    if (cwSeg.scrollWidth > room()) cwL.style.display = 'none';
    cwR.slide(true);
  }
  fitWhen(); document.fonts && document.fonts.ready.then(fitWhen);
  let fwT; addEventListener('resize', () => { clearTimeout(fwT); fwT = setTimeout(fitWhen, 120); });
  const $ = q => sec.querySelector(q), msg = $('.cs-msg'), send = $('.cs-send'); let shownAt = 0;
  form.querySelectorAll('textarea, input').forEach(i => i.addEventListener('input', () => { msg.textContent = ''; }));
  form.addEventListener('submit', async e => {
    e.preventDefault(); const story = $('.cs-story').value.trim(), who = $('.cs-who').value.trim(), name = $('.cs-name').value.trim();
    const no = (t, at) => { msg.textContent = t; $(at).focus({ preventScroll: true }); buzz([22, 50, 22]); };
    if (story.length < 3) return no('Tell us a little first.', '.cs-story');
    if (!/^\+?[\d\s().-]{7,}$/.test(who) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(who)) return no('We need a WhatsApp number or an email to answer.', '.cs-who');
    const mail = who.includes('@'), when = $('.cs-seg [aria-checked=true]').textContent;
    const lead = { story, contact: who, contactType: mail ? 'email' : 'whatsapp', name, when, services: [], city: '', blueprint: false,
      company: $('.cs-company').value,                                    // the hidden trap: people never fill it
      elapsed: Math.round(performance.now() - (shownAt || performance.now())), lang: navigator.language, page: location.pathname };
    send.disabled = true; send.textContent = 'Sending…'; msg.textContent = ''; buzz([12, 90, 5, 130, 5, 130, 5, 130, 5]);
    try {
      const r = await fetch(sec.dataset.api || '/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) });
      if (!r.ok) throw new Error(r.status);
      $('.cs-ty').textContent = name && name.length < 18 ? `Got it, ${name}.` : 'Got it.'; $('.cs-via').textContent = mail ? 'email' : 'WhatsApp';
      $('.cs-o1').textContent = name || 'Somebody'; const o2 = $('.cs-o2'); o2.textContent = story; o2.style.font = story.length <= 110 ? '400 25px/34px var(--sans)' : story.length <= 220 ? '400 20px/29px var(--sans)' : '';      // a short note is written bigger
      $('.cs-o3').textContent = `${when}. ${who}`;
      sec.classList.add('sent'); $('.cs-ok').setAttribute('aria-hidden', 'false'); buzz([18, 60, 18, 60, 48]);
    } catch (x){ msg.textContent = 'It didn’t send. Our fault, not yours. Try again in a minute.'; buzz([45, 70, 45]); }
    send.disabled = false; send.textContent = 'Send it to us';
  });
  $('.cs-again').addEventListener('click', () => { sec.classList.remove('sent'); $('.cs-ok').setAttribute('aria-hidden', 'true'); $('.cs-story').value = ''; setTimeout(() => $('.cs-story').focus({ preventScroll: true }), 300); });

  let W = 0, H = 0, active = false, lastLine = -1, qC = null, qW = 0, qH = 0, settled = null;
  new IntersectionObserver(e => { active = e[0].isIntersecting; if (!active) state.cs = null; }).observe(sec);
  document.fonts && document.fonts.ready.then(() => { setU = 0; });                                 // the bubbles are measured round the real letters
  const put = (e, k, v) => { if (e['_' + k] !== v){ e['_' + k] = v; e.style[k] = v; } };              // only what changed

  function frame(){
    if (!active) return;
    W = document.documentElement.clientWidth || innerWidth; H = innerHeight;   // the page's width without the scrollbar, like the form's box
    const mob = W < 720;
    const k = mob ? Math.min(1, (W - 32) / CW, (H - 236) / CH) : Math.min(1.4, (H - 120) / CH, (W * 0.5) / CW);   // the form fills its half on big screens
    const writing = form.contains(document.activeElement);         // a phone's keyboard may push the page about: while you write, nothing moves
    const T = writing && lastLine >= 3 ? END : Math.min(END, (state.y - pin.top) / Math.max(1, pin.len) * END), now = performance.now();
    if (was !== null && T > was && T - was < .3){ let p = null; for (const f of FEEL) if (f.t > was && f.t <= T) p = f.p; if (p) buzz(p); }      // only on the way down, and not when a link brings you here
    was = T;
    const S = (a, b) => seg(T, a, b), lin = (a, b) => clamp((T - a) / (b - a));
    /* 1: the talk, a bubble at a time; its words come once its outline is there */
    const pop = said.map((b, i) => lin(-.34 + i * .27, .02 + i * .27)), gone = lin(1.32, 1.5);
    said.forEach((b, i) => put(b, 'opacity', (clamp((pop[i] - .62) / .3) * (1 - gone)).toFixed(3)));
    /* 2: the design: the words go into the boxes */
    const away = lin(3.08, 3.22); notes.forEach((n, i) => put(n, 'opacity', (clamp((T - 2.52 - i * .045) / .14) * (1 - away)).toFixed(3)));
    /* 3: the build: it tips back, the dots fuse into lines, the parts come down */
    const ti = S(3.06, 3.62), tu = S(4.5, 5), pol = S(4.5, 5), fuse = S(3.3, 3.6), done = T >= LIVE;
    const flat = mob ? Math.min(.92, (H - 256) / (604 * k)) : .84, tilt = mob ? .77 : Math.min(.88, (W * .56 - 24) / (660 * k)), rx = mob ? 44 : 50, rz = mob ? -19 : -28, size = flat + (tilt - flat) * ti + (1 - tilt) * tu, lift = 36 * (1 - ti) * lin(2.1, 2.5);      // the bill hangs under the drawing: together they sit in the middle
    const since = (now - hitAt) / 1000, give = done || since > .5 ? 0 : -hit * Math.sin(since * 21) * Math.exp(-since * 9);                 // a part that lands gives it a little knock
    put(plane, 'transform', `translate(-50%,-50%) scale3d(${k.toFixed(4)},${k.toFixed(4)},${k.toFixed(4)}) translateY(${((-lift * size) + (ti - tu) * 26).toFixed(2)}px) rotateX(${(rx * (ti - tu)).toFixed(3)}deg) rotateZ(${(rz * (ti - tu)).toFixed(3)}deg) scale3d(${size.toFixed(4)},${size.toFixed(4)},${size.toFixed(4)})${give ? ` translateZ(${give.toFixed(2)}px)` : ''}`);
    if (done !== settled){ settled = done; plane.classList.toggle('done', done); form.classList.toggle('live', done); if (done && !shownAt) shownAt = performance.now(); }
    put(black, 'opacity', S(3.4, 3.66).toFixed(3)); put(black, 'transform', done ? '' : `translateZ(${(-90 * (1 - S(3.4, 3.72)) - 2).toFixed(1)}px)`);
    put(head, 'opacity', done ? '' : S(3.78, 3.94).toFixed(3));
    put(C[0], 'opacity', (fuse * (1 - S(4.4, 4.6))).toFixed(3));
    PARTS.forEach((a, i) => { const u = lin(a.a, a.b), z = a.z * (1 - ease(u)), o = clamp((T - a.a + .02) / .16), down = u >= 1;
      if (done){ put(a.e, 'opacity', ''); put(a.e, 'transform', ''); } else { put(a.e, 'opacity', o.toFixed(3)); put(a.e, 'transform', `translateZ(${(z + 1).toFixed(1)}px)`); }
      put(C[i + 1], 'opacity', (fuse * (1 - clamp((u - .86) / .14))).toFixed(3));
      for (const t of a.ties){ put(t, 'opacity', down ? '0' : (o * .8 * clamp(z / 16)).toFixed(3)); if (!down && o > 0) put(t, 'height', z.toFixed(1) + 'px'); }
      if (down !== a.down){ a.down = down; if (!down) tick(4); else if (T < LIVE){ hitAt = now; hit = calm ? 0 : i === 4 ? 26 : i ? 11 : 17; } } });
    put(shine, 'left', (-60 + 190 * S(4.7, 5.15)).toFixed(1) + '%');
    const idx = T < 1.4 ? 0 : T < 3.14 ? 1 : T < 4.56 ? 2 : sec.classList.contains('sent') ? 4 : 3;
    if (idx !== lastLine){ lines.forEach((l, i) => l.classList.toggle('on', i === idx)); lastLine = idx; }
    // what the background dots need: where the form's plane is on screen (a projective map from its design units,
    // measured from the plane's four corners), the stage centre for the untilted bubbles, and how far each move has got
    const u = Math.min(1, 1.25 / (k * K));                          // design units per dot step at this size
    if (Math.abs(u - setU) > setU * 0.05 || qW !== W || qH !== H){ SETS = makeSets(u); setU = u; setVer++; }
    if (tu < 1 || !qC || qW !== W || qH !== H){ qC = probes.map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top]; }); qW = W; qH = H; }
    const q = qC, tb = talk.getBoundingClientRect();
    const M = mul(basis(q), adj(basis([[0, 0], [300, 0], [300, 380], [0, 380]])));
    state.cs = { pol, M, sets: SETS, ver: setVer, cx: T < 1.9 ? tb.left + tb.width / 2 : (q[0][0] + q[2][0]) / 2, cy: T < 1.9 ? tb.top + tb.height / 2 : (q[0][1] + q[2][1]) / 2, kk: 1, pop,
      st: [T > -.34 ? Math.max(.001, lin(-.34, 1.12)) : 0, lin(1.42, 1.95), lin(2.12, 2.62), lin(3.1, 3.46), lin(4.52, 5)], keep: lin(2, 2.4), fuse, wob: 1 - lin(2.1, 2.5) };
  }
  onFrame(frame, 30);
}
