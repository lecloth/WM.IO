// How we work, told as one story: "Let's say you run a bakery", the seven steps, and the question it ends on. This file has
// the words, the We_ drum, the progress line and what the pointer touches; opening.js draws the pictures with the dots.
import { tick } from './haptics.js';
import { onFrame } from './clock.js';
import { U, state, registerPin, effScroll } from './grid.js';
import { SOLD, ASKED, LATER } from './opening.js';

const VERBS = ['understood', 'imagined', 'designed', 'built', 'tuned', 'refined', 'delivered'];
const STORY = [
  'You asked us for an app. First we looked at your Saturdays: you bake 140 croissants, same as any other day, and 52 people go home without one.',
  'We compared the ways to fix it: counting the stock by hand, a bigger oven, or something that tells you every evening how many to bake.',
  'We designed the main screen around one number: how many to bake tomorrow, worked out from your past sales. You said yes before we built anything.',
  'We built it, then tried to break it. We cut the wifi in the middle of a busy morning, and not one sale was lost.',
  'Your hands are covered in flour, so we made the button twice as big. It clicks when you press it, so you don’t even have to look.',
  'We had drawn eleven screens and you only ever opened three, so we took the other eight out.',
  'Four weeks later you bake the right number every Saturday. Nobody goes home without a croissant, and you sell 51 more in one morning.'
];
const DAY = ['Your Saturday morning. Each dot is one croissant.', 'Your Saturday, four weeks later.'];
const STOPS = 9, TAIL = 1 / 3;                      // the croissant, the seven steps, the question; then a third of a stop to rest on it
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;

/* the few words on each picture, in its own 560 by 524 space (the stop they belong to: 1 to 7) */
const at = (x, y, html, cls = '', w = 0) => `<div class="${cls}" style="left:${x}px;${typeof y === 'number' ? `top:${y}px` : y};${w ? `width:${w}px` : ''}">${html}</div>`;
const hours = [7, 8, 9, 10, 11, 12].map((h, i) => at(2 + 96 * i, 444, h + ':00', 'mo')).join('');
const LABELS = ['',
  at(0, 96, `<span id="day0">${DAY[0]}</span>`, 'q') + '<i style="left:280px;top:240px;width:1px;height:192px"></i>' + at(292, 'bottom:232px', '<b>Gone by 10:04</b><br><span class="q">52 people went home without one</span>', '', 268) + hours,
  at(0, 336, '<b>Count the stock</b><br><span class="q">Nobody counts at 5&nbsp;a.m.</span>', '', 160) + at(196, 336, '<b>Buy a bigger oven</b><br><span class="q">More in the bin on Monday.</span>', '', 164) + at(392, 336, '<b>Get a number, every evening</b><br><span class="q">This one.</span>', '', 168),
  at(280, 96, 'Bake tomorrow', 'n ct q'),
  '<i style="left:0;top:208px;width:560px;height:1px"></i><i class="dash" style="left:128px;top:209px;height:132px"></i><i class="dash" style="left:304px;top:209px;height:132px"></i>' + at(0, 112, 'Sold', 'q') + at(0, 284, 'Saved', 'q') + at(140, 284, 'Wifi off', 'q n') + at(364, 276, '<b>Wifi back</b><br><span class="q">Nothing lost</span>', 'n')
    + '<div class="rows"><p><span>Two people sell the last croissant at once</span><span class="q">Found and fixed</span></p><p><span>Your tablet is from 2016</span><span class="q">Opens in 1.4 seconds</span></p></div>',
  at(112, 356, 'Before', 'n ct q') + at(400, 426, '<b>After.</b> <span class="q">Press it</span>', 'n ct'),
  at(136, 240, '<b>Tomorrow</b>', 'n ct') + at(328, 240, '<b>Till</b>', 'n ct') + at(280, 368, '<b>Closing</b>', 'n ct'),
  at(0, 96, `<span id="day1">${DAY[1]}</span>`, 'q') + at(292, 'bottom:232px', '<b>Still selling at noon</b><br><span class="q">5 left when you close</span>', '', 268) + hours,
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
  art.style.cssText = `left:${x - o}px;top:${y}px;transform:scale(${k});--m:${k < .8 ? 1.25 : 1}`;
  state.art = { x, y, k, top: pin.top, len: pin.len };
}

export function initSteps(){
  sec = document.getElementById('how'); if (!sec) return;
  const $ = s => sec.querySelector(s), drum = $('.drum'), count = $('.count'), egg = $('.egg'), blocks = [...sec.querySelectorAll('.story-b')], bar = $('.pg'), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  art = $('.story-art');
  sec.querySelector('.sr-list').innerHTML = VERBS.map((v, i) => `<li>We ${v}: ${STORY[i]}</li>`).join('');
  $('.st').innerHTML = STORY.map(s => `<p>${s}</p>`).join(''); bar.innerHTML = VERBS.map(() => '<i></i>').join('');
  art.innerHTML = LABELS.map(h => `<div class="tx">${h}</div>`).join('');
  const story = [...$('.st').children], tx = [...art.children], segs = [...bar.children], day = [$('#day0'), $('#day1')];
  const N = VERBS.length, STEP = 360 / N, faces = VERBS.map(v => { const f = document.createElement('span'); f.textContent = v; drum.appendChild(f); return f; });

  pin = registerPin(sec);
  const gap = () => pin.len / (STOPS - 1 + TAIL);
  state.beats.steps = () => Array.from({ length: STOPS }, (_, i) => pin.top + gap() * i);
  state.story = { t: 0 };

  /* where the story is: p follows the scroll; t rests on each stop and moves between them (the dots travel while you scroll) */
  let v = 0, vel = 0, cur = -1, still = null, active = false, last = 0, LH = 64, fill = [];
  const hold = p => { const b = Math.min(STOPS - 2, Math.floor(p)); return p >= STOPS - 1 ? STOPS - 1 : b + clamp((p - b - .14) / .72); };
  new IntersectionObserver(e => { active = e[0].isIntersecting; }).observe(sec);
  function frame(now){
    const p = clamp((state.y - pin.top) / (gap() || 1), 0, STOPS - 1), t = state.story.t = hold(p), idx = Math.round(t), n = clamp(idx - 1, 0, N - 1);
    const s = clamp(t - 1, 0, N - 1), base = Math.floor(s), fr = s - base, target = Math.min(N - 1, base + fr * fr * (3 - 2 * fr));
    if (idx !== cur){ const first = cur < 0; cur = idx;
      blocks[0].classList.toggle('on', idx === 0); blocks[1].classList.toggle('on', idx > 0 && idx < STOPS - 1); blocks[2].classList.toggle('on', idx === STOPS - 1);
      story.forEach((e, j) => e.classList.toggle('on', j === n)); count.textContent = `${n + 1} of ${N}`; still = null; hover(-1); egg.classList.remove('on');
      if (!first && idx > 0 && idx < STOPS - 1) tick(20); }                         // the drum clicks into place
    const rest = Math.abs(t - idx) < .1; if (rest !== still){ still = rest; tx.forEach((e, j) => e.classList.toggle('on', j === idx && rest)); }
    segs.forEach((e, j) => { const f = clamp(p - .5 - j); if (fill[j] !== f){ fill[j] = f; e.style.setProperty('--p', f.toFixed(4)); } });
    if (idx === STOPS - 1 && rest && active) waitWink(now); else arrived = 0;
    if (!active || reduce){ v = target; vel = 0; } else { vel += (target - v) * .18; vel *= .62; v += vel; if (Math.abs(vel) < 1e-5 && Math.abs(target - v) < 1e-4) v = target; }
    if (!active || v === last && LH === frame.lh) return; last = v; frame.lh = LH;
    const R = LH * 1.05;
    faces.forEach((f, k) => { let a = ((k - v) * STEP) % 360; if (a > 180) a -= 360; if (a < -180) a += 360;
      if (Math.abs(a) >= 90){ f.style.opacity = 0; return; }
      const r = a * Math.PI / 180, c = Math.cos(r); f.style.transform = `translateY(${(Math.sin(r) * R).toFixed(2)}px) scaleY(${c.toFixed(3)})`; f.style.opacity = (.16 + .84 * Math.pow(c, 10)).toFixed(3); });
  }
  const size = () => { LH = parseFloat(getComputedStyle(faces[0]).height) || 64; frame.lh = 0; };
  addEventListener('resize', () => setTimeout(size, 120)); document.fonts && document.fonts.ready.then(size); size();

  /* for the bakers: a second after the question lands, "(or maybe it will)", and the question turns into the croissant and
     back. Once per visit; pressing the question brings it back */
  let arrived = 0, winked = false, off = 0;
  function wink(now){ if (now - (state.wink || -1e9) < 2200) return; winked = true; state.wink = now; tick(14); setTimeout(() => { if (cur === STOPS - 1) egg.classList.add('on'); }, 260); clearTimeout(off); off = setTimeout(() => egg.classList.remove('on'), 1560); }
  function waitWink(now){ if (winked) return; if (!arrived) arrived = now; else if (now - arrived > 900) wink(now); }

  /* the pointer: a column of the chart says its half hour, the big button can be pressed, and so can the question */
  const hour = m => `${7 + (m >> 1)}:${m % 2 ? '30' : '00'}`;
  function hover(i){ const h = i < 0 ? -1 : i; if (h === (state.hov == null ? -1 : state.hov)) return; state.hov = h; day.forEach((e, j) => { e.textContent = DAY[j]; e.classList.remove('hot'); }); if (h < 0) return;
    const l = cur === 7 ? 1 : 0, e = day[l]; e.classList.add('hot');
    e.textContent = l ? h > 10 ? '5 left when you close.' : `${hour(h)} to ${hour(h + 1)}: ${LATER[h]} sold.` : h === 6 ? '10:00 to 10:30: 2 sold, then 14 went without.' : h > 6 ? `${hour(h)} to ${hour(h + 1)}: ${ASKED[h]} went without.` : `${hour(h)} to ${hour(h + 1)}: ${SOLD[h]} sold.`; }
  const spot = e => { const r = art.getBoundingClientRect(), k = r.width / 560; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; };
  function move(e){ const [x, y] = spot(e), i = Math.floor(x / 48); hover((cur === 1 || cur === 7) && still && y > 150 && y < 440 && i >= 0 && i < (cur === 7 ? 12 : 11) ? i : -1); }
  const area = $('.story-pin');
  area.addEventListener('pointermove', move, { passive: true }); area.addEventListener('pointerleave', () => hover(-1));
  area.addEventListener('pointerdown', e => { move(e); const [x, y] = spot(e);
    if (cur === 5 && still && Math.hypot(x - 400, y - 272) < 130){ state.press = performance.now(); tick(35); }
    if (cur === STOPS - 1 && still && !e.target.closest('a') && Math.hypot(x - 280, y - 270) < 210) wink(performance.now()); }, { passive: true });
  area.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(() => hover(-1), 1400); }, { passive: true });
  onFrame(frame, 10);
}
