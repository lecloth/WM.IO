// Grace Hopper's clock (nobody explains it, on purpose), a line about us, then How we work as a story of two bakeries: seven steps, each one a big line about us and a small line about the bakery, and the
// question it ends on. This file has the words, the We_ drum, the progress line and what the pointer touches; opening.js draws the pictures with the dots.
import { tick, buzz } from './haptics.js';
import { onFrame } from './clock.js';
import { U, state, registerPin, effScroll } from './grid.js';
import { CLOCK } from './opening.js';

const VERBS = ['understand', 'measure', 'design', 'build', 'simplify', 'attract', 'improve'];
/* the big line is about us, and true for any business; the small one, under the picture, is the bakery */
const BIG = [
  'We find the real problem behind your request.',
  'We find what sells, what it costs and what gets wasted.',
  'We work on it until it feels right to your customers.',
  'We build the system, so the boring work does itself.',
  'We keep cutting until nothing is extra.',
  'We find the people who’d love you but don’t know you yet.',
  'We watch how it goes, then fix what’s next.'
];
const SMALL = [
  'Same croissant, same price. So why is next door full?',
  'Half the cakes get thrown away.',
  'New sign, warm light. Same croissant.',
  'The baker just bakes.',
  'The menu had 40 things. Everyone ordered the same five.',
  'They had no idea you deliver.',
  'Now there’s a queue. Nice problem.'
];
const PILES = ['All sold.', 'Almost all sold.', 'Half of them sold.'];
const STOPS = 11, FIRST = 3, TAIL = 1 / 3;          // the clock, us, the croissant, the seven steps, the question; then a third of a stop to rest on it
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

/* the few words on each picture, in its own 560 by 524 space (the stop they belong to: 1 to 7) */
const at = (x, y, html, cls = '', w = 0) => `<div class="${cls}" style="left:${x}px;${typeof y === 'number' ? `top:${y}px` : y};${w ? `width:${w}px` : ''}">${html}</div>`;
const shops = at(120, 36, 'Next door', 'q ct') + at(440, 36, 'Yours', 'ct');
const numbers = Array.from({ length: 12 }, (_, i) => { const a = -i * Math.PI / 6; return at(Math.round(CLOCK.x + Math.sin(a) * 160), Math.round(CLOCK.y - Math.cos(a) * 160), i || 12, 'num'); }).join('');      // minus: they go round backwards, like the hands
const LABELS = [
  numbers,
  '',
  '',
  shops + at(440, 384, 'Each dot is<br>a customer.', 'ct q n'),
  at(80, 414, 'Croissants', 'ct') + at(280, 414, 'Bread', 'ct') + at(480, 414, 'Cakes', 'ct') + at(480, 240, 'Not sold', 'ct q n') + at(280, 96, '<span id="pile"></span>', 'ct n hot'),
  at(120, 36, 'Before', 'q ct') + at(440, 36, 'After', 'ct'),
  at(101, 412, 'One order comes in', 'ct n') + [[134, 'Baking list'], [252, 'Stock'], [370, 'Invoice']].map(([y, t]) => at(434, y, t, 'mid n')).join(''),
  at(280, 36, '<b>The menu.</b> <span class="q" id="mn"></span>', 'ct n'),
  at(84, 150, 'The office<br>upstairs', 'q ct n') + at(104, 344, 'Yours', 'ct'),
  shops,
  ''];

let sec, pin, art, ptr = null;
/* the picture's place on screen: big screens keep it at full size, exactly on the dot grid, so its dots are the grid's own places */
export function layoutSteps(){
  if (!sec) return; const box = sec.querySelector('.story-in'), W = box.clientWidth, H = sec.querySelector('.story-pin').clientHeight, wide = innerWidth >= 1024, side = !wide && innerWidth >= 640 && innerHeight <= 560, pad = parseFloat(getComputedStyle(box).paddingLeft) || 0;
  const o = box.getBoundingClientRect().left, words = sec.querySelector('.story-steps'); let k, x, y;
  const ox = state.originX || 0, oy = state.originDocY - effScroll(pin.top), snap = (v, a) => Math.round((v + 8 - a) / U) * U + a - 8;   // its first dot sits 8 in
  if (wide){ k = Math.min(1, (H - 64 - 32) / 524, (W - 2 * pad - (innerWidth < 1200 ? 432 : 528)) / 560); x = o + W - pad - 560 * k; y = 64 + (H - 64 - 524 * k) / 2; if (k === 1){ x = snap(x, ox); y = snap(y, oy); } }
  else if (side){ k = Math.min((H - 64 - 12) / 500, (W * .52 - pad - 24) / 560); x = o + W - pad - 560 * k; y = 64 + (H - 64 - 524 * k) / 2; }
  else { const top = words.offsetTop + words.offsetHeight; k = Math.min(1, (W - 2 * pad) / 560, (H - top - 20) / 470); x = o + (W - 560 * k) / 2; y = top - 56 * k + clamp((H - 90 - top - 430 * k) * .5, 0, 160); }
  art.style.cssText = `left:${x - o}px;top:${y}px;transform:scale(${k});--m:${!side && k < .8 ? 1.25 : 1}`;
  state.art = { x, y, k, top: pin.top, len: pin.len };
}

export function initSteps(){
  sec = document.getElementById('how'); if (!sec) return;
  const $ = s => sec.querySelector(s), drum = $('.drum'), count = $('.count'), egg = $('.egg'), blocks = [...sec.querySelectorAll('.story-b')], bar = $('.pg'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  art = $('.story-art');
  sec.querySelector('.sr-list').innerHTML = VERBS.map((v, i) => `<li>We ${v}. ${BIG[i]} For example, a bakery: ${SMALL[i]}</li>`).join('');
  $('.st').innerHTML = BIG.map(s => `<p>${s}</p>`).join(''); bar.innerHTML = VERBS.map(() => '<i></i>').join('');
  art.innerHTML = LABELS.map((h, i) => `<div class="tx">${h}${SMALL[i - FIRST] ? `<p class="ex">${SMALL[i - FIRST]}</p>` : ''}</div>`).join('');
  const story = [...$('.st').children], tx = [...art.children], segs = [...bar.children], pile = $('#pile'), mn = $('#mn');
  const N = VERBS.length, STEP = 360 / N, faces = VERBS.map(v => { const f = document.createElement('span'); f.textContent = v; drum.appendChild(f); return f; });

  pin = registerPin(sec);
  const gap = () => pin.len / (STOPS - 1 + TAIL);
  state.beats.steps = () => Array.from({ length: STOPS }, (_, i) => pin.top + gap() * i);
  state.story = { t: 0 };

  /* where the story is: p follows the scroll; t rests on each stop and moves between them (the dots travel while you scroll) */
  const MENU = FIRST + 4; let cutM = null;
  let sec1 = -1, v = 0, vel = 0, cur = -1, still = null, active = false, last = 0, LH = 64, fill = [];
  const hold = p => { const b = Math.min(STOPS - 2, Math.floor(p)); return p >= STOPS - 1 ? STOPS - 1 : b + clamp((p - b - .14) / .72); };
  new IntersectionObserver(e => { active = e[0].isIntersecting; }).observe(sec);
  function frame(now){
    const p = clamp((state.y - pin.top) / (gap() || 1), 0, STOPS - 1), t = state.story.t = hold(p), idx = Math.round(t), n = clamp(idx - FIRST, 0, N - 1), step = idx >= FIRST && idx < STOPS - 1;
    const s = clamp(t - FIRST, 0, N - 1), base = Math.floor(s), fr = s - base, target = Math.min(N - 1, base + fr * fr * (3 - 2 * fr));
    if (idx !== cur){ const first = cur < 0, turns = step && cur >= FIRST && cur < STOPS - 1; cur = idx;
      blocks[0].classList.toggle('on', idx === 0); blocks[1].classList.toggle('on', idx === 1); blocks[2].classList.toggle('on', idx === 2); blocks[3].classList.toggle('on', step); blocks[4].classList.toggle('on', idx === STOPS - 1);
      story.forEach((e, j) => e.classList.toggle('on', j === n)); count.textContent = `${n + 1} of ${N}`; still = null; hover(-1); egg.classList.remove('on');
      if (!first && !turns) tick(9); }                           // between two verbs the drum does the talking (feel)
    const rest = Math.abs(t - idx) < .1 && state.y > pin.top - innerHeight * .12; if (rest !== still){ still = rest; tx.forEach((e, j) => e.classList.toggle('on', j === idx && rest)); }
    segs.forEach((e, j) => { const f = clamp(p - FIRST + .5 - j); if (fill[j] !== f){ fill[j] = f; e.style.setProperty('--p', f.toFixed(4)); } });
    if (state.press && Math.abs(t - MENU) >= 1) state.press = 0;                      // out of sight, the menu grows back
    const pressed = !!state.press; if (pressed !== cutM){ cutM = pressed; mn.textContent = pressed ? 'Much better.' : 'Press it.'; }
    if (idx === 0 && rest && active){ const s = new Date().getSeconds(); if (s !== sec1){ if (sec1 >= 0) tick(s % 5 ? 5 : 10); sec1 = s; } } else sec1 = -1;      // the clock, ticking in your hand
    if (idx === STOPS - 1 && rest && active) waitWink(now); else arrived = 0;
    if (!active || reduce){ v = target; vel = 0; } else { vel += (target - v) * .18; vel *= .62; v += vel; if (Math.abs(vel) < 1e-5 && Math.abs(target - v) < 1e-4) v = target; }
    feel();
    if (!active || v === last && LH === frame.lh) return; last = v; frame.lh = LH;
    const R = LH * 1.05;
    faces.forEach((f, k) => { let a = ((k - v) * STEP) % 360; if (a > 180) a -= 360; if (a < -180) a += 360;
      if (Math.abs(a) >= 90){ f.style.opacity = 0; return; }
      const r = a * Math.PI / 180, c = Math.cos(r); f.style.transform = `translateY(${(Math.sin(r) * R).toFixed(2)}px) scaleY(${c.toFixed(3)})`; f.style.opacity = (.16 + .84 * Math.pow(c, 10)).toFixed(3); });
  }
  /* the drum in your hand (Android), like the wheel of a lock: two faint notches on the way round, and a click as the verb drops in. "We build" adds three small taps, one for each job that's done. That's all, on purpose */
  let felt = 0, home = 0;
  function feel(){
    const from = felt, near = Math.round(v); felt = v; if (!active || Math.abs(v - from) > .4){ home = near; return; }      // a jump makes no sound
    if (Math.abs(v - near) < .04){ if (near !== home){ home = near; buzz(VERBS[near] === 'build' ? [15, 260, 5, 80, 5, 80, 7] : [15]); } }
    else if (Math.floor(v * 3) !== Math.floor(from * 3) && Math.abs(v - home) > .2) tick(3); }
  const size = () => { LH = parseFloat(getComputedStyle(faces[0]).height) || 64; frame.lh = 0; };
  addEventListener('resize', () => setTimeout(size, 120)); document.fonts && document.fonts.ready.then(size); size();

  /* for the bakers: a second after the question lands, "(or maybe it will)", and the question turns into the croissant and
     back. Once per visit; pressing the question brings it back */
  let arrived = 0, winked = false, off = 0;
  function wink(now){ if (now - (state.wink || -1e9) < 2200) return; winked = true; state.wink = now; tick(14); setTimeout(() => { if (cur === STOPS - 1) egg.classList.add('on'); }, 260); clearTimeout(off); off = setTimeout(() => egg.classList.remove('on'), 1560); }
  function waitWink(now){ if (winked) return; if (!arrived) arrived = now; else if (now - arrived > 900) wink(now); }

  /* the pointer: a pile says how it sold, the menu can be pressed, and so can the question */
  function hover(i){ if (i === (state.hov == null ? -1 : state.hov)) return; state.hov = i; pile.textContent = PILES[i] || ''; if (i >= 0) pile.parentNode.style.left = 80 + 200 * i + 'px'; }
  const spot = e => { const r = art.getBoundingClientRect(), k = r.width / 560; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  function move(e){ const [x, y] = spot(e), i = Math.floor(x / 187); hover(cur === FIRST + 1 && still && y > 120 && y < 440 && i >= 0 && i < 3 ? i : -1); }
  const area = $('.story-pin');
  area.addEventListener('pointermove', move, { passive: true }); area.addEventListener('pointerleave', () => hover(-1));
  area.addEventListener('pointerdown', e => { move(e); const [x, y] = spot(e);
    if (cur === MENU && still && !state.press && x > -20 && x < 580 && y > 20 && y < 470){ state.press = performance.now(); buzz([35, 60, 7, 45, 6, 55, 8, 40, 6, 70, 5, 60, 6, 90, 14]); }      // the press, and everything that falls off
    if (cur === STOPS - 1 && still && !e.target.closest('a') && Math.hypot(x - 280, y - 270) < 210) wink(performance.now()); }, { passive: true });
  area.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(() => hover(-1), 1400); }, { passive: true });
  onFrame(frame, 10);
}
