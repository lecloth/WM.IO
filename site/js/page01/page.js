// Page 1 (Enter + hook) and page 2 (the hallway), rounds 3-8, pass 3b. Scroll-driven: the stage stays put while 13.24 screens
// of scroll play the story, then it scrolls away and page 3 follows. Positions p are in screens of scroll (0..13.24):
//   S0     Bell's 1877 sheet (his ink on our grid), headline and credit                                0.00 – 0.22
//          eight clean outlines draw on exactly over the scan (DrawSVG); the scan fades and leaves them 0.12 – 0.36
//          the ground turns blue (one timed beat); the outlines morph into the phone's (MorphSVG)       0.36 – 0.80
//          the 3D X-ray appears exactly on them; the pieces spread far apart and turn                  0.80 – 1.12
//   S1     six pieces, named on hairline leaders (each pointing at its own piece)                      1.12 – 1.42
//   KIN    kinetic line; the pieces come together (a tick each); paper, built, real                    1.44 – 2.32
//   S2     "…to serve you."                                                                            2.34 – 2.60
//   YOU    alone                                                                                       2.62 – 2.80
//   TASK   "YOU gave us the task."                                                                     2.82 – 3.00
//   WE     "us" becomes WE, pinned; the verb drum turns through the seven steps, each meaning beneath   3.02 – 4.62
//   END    "Now, how can we serve you?" (round 8, signed off)                                          4.64 – 4.94
//   HALL   page 2: the grid folds into the hallway, which dresses up as you walk; "We design backwards…";
//          five drawings swing out as you walk past; at frame 5 the walk stops for 2.9 screens while the scroll
//          drives its show (scribble, lift, a turn each); the shut door, then the hand-over to page 3         4.94 – 13.24
// Round 8, held scenes: each scene holds still for a stretch of scroll, and the page renders from a lagged scroll
// position that follows the real one smoothly (scrubbed, never timed), so nothing pops and nothing jumps when the thumb
// lets go. Pass 3b (Part 5 "The scroll drives the stage"): every object animation is scrubbed, the ground's and the
// dress's changes included; kept timed: the words' reveals (a paused frame always settles on whole, readable words) and
// the travelling words, the drum's detent (Wajih kept it); STATE.md lists each with its reason.
// Reduced motion: still frames with the full text, no vibration.
// Round 6: the grid is the layout system (site/js/engine/grid.js; the texts' baselines are set in CSS, .gt).
import { Phone } from './phone.js';
import { BellMorph } from './morph.js';
import { DualGearMechanism } from './gears.js';
import { createLive } from './live.js';
import { createDive, captionHTML, openingHTML, roomHeadHTML, breakdownHTML, lookHTML, spotHTML, lockedHTML, DIVE, SHOW, BEAT1, B1, BEAT2, B2, BEAT3, B3, BEAT4, B4, BEAT5, B5 } from './dive.js';
import { SECURITY_WORDS } from './security-words.js';
import { FRAMES, OPENING, toSVG, MOUNT } from './corridor-drawings.js';
const OPENING_TXT = OPENING.rest ? `${OPENING.lead} ${OPENING.rest}` : OPENING.lead;
import { haptics } from '../engine/haptics.js';
import { sound } from '../engine/sound.js';
import { quiet, breathe } from '../engine/quiet.js';
import { grid, baselineOf } from '../engine/grid.js';
import { LIGHT } from '../engine/tokens.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a, b, t) => a + (b - a) * t;
function keys(p, k) {
  if (p <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (p <= k[i][0]) return lerp(k[i - 1][1], k[i][1], ease(span(p, k[i - 1][0], k[i][0])));
  return k[k.length - 1][1];
}
const inR = (p, [a, b]) => p >= a - 1e-4 && p <= b + 1e-4;

// round 7: the drum turns slower (more room: 1.6 screens for seven verbs); round 8: the hallway is 4.6 screens; pass 3b:
// the walk (DIVE, 5.4 screens) plus frame 5's held show (SHOW.len, 2.9 screens: the camera stops while the scroll drives it);
// 27 Nov: DIVE 6.9 with the security page's beat 1 (1.5 nominal screens: the push into the lock and down its keyway);
// 28 Nov: DIVE 9.9 with beat 2 (3 screens, 1:1 with the scroll: the room of locks); DIVE 12.9 with beat 3 (3 screens, 1:1:
// fly home, chaos, one lock); DIVE 16.9 with beat 4 (4 screens, 1:1: the three views); DIVE 19.8 with beat 5 (2.5
// screens, 1:1: "Locked.") and the join into page 4 (0.8 screens: the camera onto page 4's first frame, the dissolve).
// Its push really takes dive.pushLen() screens (it starts at the walk's own speed: per screen), so the hall's length and
// the page's are set at layout (layoutDive); these are the nominal values until then
const DIVE_START = 4.52;
const B1W = BEAT1[0] * DIVE, B1N = B1.fill * (BEAT1[1] - BEAT1[0]) * DIVE;   // where the push starts (walk screens), its nominal length
let HALL = DIVE + SHOW.len;
export let SCROLL = DIVE_START + HALL;
const R = {
  s0: [0, 0.22], draw: [0.12, 0.28], scanOut: [0.26, 0.36], blueOn: 0.36, morph: [0.4, 0.8], xray: [0.8, 0.88], linesOut: [0.86, 0.9],
  spread: [0.9, 1.12], s1: [1.12, 1.42], kin: [1.44, 2.32], kinWords: [1.44, 1.86], seat: 1.5, paperOn: 1.98, built: [2.0, 2.14], real: [2.16, 2.3],
  s2: [2.34, 2.6], task: [2.62, 2.86], we: [2.88, DIVE_START], verbs: [2.92, 4.18], settled: [4.18, DIVE_START], dive: [DIVE_START, DIVE_START + HALL],
};
const HAND = 0.9;          // the handover: Bell's outlines -> X-ray, pose held until here
export const STOPS = { S0: 0.1, draw: 0.24, blue: 0.36, morph: 0.6, S1: 1.3, kin: 1.72, paper: 2.2, dress: 2.23, REAL: 2.45, S2: 2.5, TASK: 2.74, WE: 3.00, DRUM_ROLL: 3.456, DRUM: 3.60, SETTLED: 4.35, TR: 4.69, OPEN: 5.22, LIT: 5.78, F1: 6.2, F2: 6.9, F3: 7.6, F4H: 8.3, F4S: 8.5, F4R: 8.85, F4L: 9.3, F4T: 10.1, F4E: 11.2, F4: 11.4, F4B: 11.55, DOOR: 12.42, B1H: 12.59, B1F: 12.75, B1K: 12.80, B1P: 12.98, B1E: 13.17, B2K: 13.42, B2H: 13.77, B2W: 13.98, B2E: 14.22, B3S: 14.43, B3F: 14.53, B3C: 14.85, B3B: 15.23, B3L: 15.52, B4I: 15.60, B4X: 16.21, B4W: 16.59, B4M: 17.22, B4V: 17.58, B4B: 17.77, B4E: 17.82, B5T: 18.08, B5O: 18.51, B5L: 18.82, B5E: 18.92, B5J: 18.92, LOCK: 18.92 };
const NAMES = ['Back', 'Battery', 'Board', 'Frame', 'Screen', 'Glass'];   // back to front
const BLUE = [23, 63, 115];

const rgb = (s) => { s = s.trim(); if (s[0] === '#') return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); const m = s.match(/[\d.]+/g); return m ? m.slice(0, 3).map(Number) : [0, 0, 0]; };
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

export async function initPage01(engine) {
  const sec = document.getElementById('page-01');
  if (!sec) return null;
  const { gsap } = engine;
  const $ = (s) => sec.querySelector(s);
  const stage = $('.p1__stage');
  const canvas = $('.p1__canvas'), morphSvg = $('.p1__morph');
  const leaders = $('.p1__leaders'), lctx = leaders.getContext('2d');
  const labelsEl = $('.p1__labels');
  const blue = $('.p1__bg--blue');
  const plateFig = $('.p1__plate');
  const credit = $('.p1__credit');
  const figEl = $('.p1__fig');
  const T = Object.fromEntries([...sec.querySelectorAll('.p1-txt, .p1-we')].map((t) => [t.dataset.k, t]));
  const weEl = T.we;

  // ---------- words: SplitText splits every line into words for the rise-and-straighten reveal ----------
  const Split = window.SplitText;
  const split = (el, cls) => {
    if (!Split) return [];
    const s = new Split(el, { type: 'words', wordsClass: cls, tag: 'span', aria: 'none' });
    s.words.forEach((w, i) => w.style.setProperty('--i', i));
    return s.words;
  };
  [T.s0, T.s1, T.s2, T.task].forEach((t) => t?.querySelectorAll('.p1-txt__eyebrow, .p1-txt__h').forEach((el) => split(el, 'w')));
  const kinWords = split(T.kin.querySelector('.p1-kin'), 'kw');
  kinWords.forEach((w) => w.style.setProperty('--i', 0));

  // Coupled Mechanical Presentation Machine: Verb Drum (Gear A) + 3D Definition Card Drum (Gear B)
  const steps = [...weEl.querySelectorAll('.p1-steps li')].map((li) => ({
    verb: li.querySelector('.p1-steps__verb').textContent.trim(),
    mean: li.querySelector('.p1-steps__mean').textContent.trim(),
  }));
  const chassisEl = $('.p1-chassis');
  const machineEl = $('.p1-machine');
  const bayVerb = $('.p1-bay--verb'), bayCav = $('.p1-bay--cavity'), bayDef = $('.p1-bay--def');
  const verbBox = $('.p1-verb-box'), drumEl = $('.p1-drum'), wheel = $('.p1-drum__wheel');
  const defBox = $('.p1-def-box'), defWin = $('.p1-def-win'), defWheel = $('.p1-def-wheel');
  const verbs = steps.map((s, k) => {
    const v = document.createElement('span');
    v.className = k === steps.length - 1 ? 'p1-verb display is-static-pick' : 'p1-verb display';
    v.textContent = s.verb;
    wheel.append(v);
    return v;
  });
  const defCards = steps.map((s, k) => {
    const c = document.createElement('article');
    c.className = 'p1-def-card';
    c.innerHTML =
      `<div class="p1-def-card__head mono">` +
      `<span class="p1-def-card__tag">0${k + 1} · ${s.verb}</span>` +
      `<span class="p1-def-card__dot" aria-hidden="true"></span>` +
      `</div>` +
      `<p class="p1-def-card__body">${s.mean}</p>`;
    defWheel?.append(c);
    return c;
  });
  const railEl = $('.p1-rail'), railIdx = $('.p1-rail__idx'), railMesh = $('.p1-rail__mesh');
  const mechCanvas = $('.p1-mech__canvas'), copyEl = $('.p1-we__copy');
  const flyYou = $('.p1-fly[data-w="you"]'), flyWe = $('.p1-fly[data-w="we"]');
  const slot = { a: $('.p1-slot--a'), c: $('.p1-slot--c'), u: $('.p1-slot--u'), w: $('.p1-slot--w') };
  const diveEl = $('.p1-dive'), diveTop = $('.p1-dive-top'), mark2 = $('#page-02'), mark3 = $('#page-03-door');   // 28 Nov: + where page 3 starts (beat 1, at the door)
  // 10 Dec (the start-up split): the phone's live turn listens to the pointer from here, before the first pause, so a
  // move delivered in a pause still sets its target (it was made further down, after the phone)
  const live = engine.reduced ? null : createLive();
  const lockLive = engine.reduced ? null : createLive();
  const dive = createDive(diveEl, diveTop);
  // 10 Dec (the start-up split): the hallway is built; a frame for the browser before the phone (engine/quiet.js). Full
  // motion only: with reduced motion any key or scroll enters the site at once and must not fall into a pause
  if (!engine.reduced) await breathe();

  const phone = new Phone(canvas);
  phone.shadowK = 1;
  const morph = new BellMorph(morphSvg, gsap);
  const labels = phone.parts.map((p) => { const d = document.createElement('div'); d.className = 'p1-lbl'; d.textContent = p.name; labelsEl.append(d); return d; });
  let labelWidths = labels.map(() => 48), labelsOn = false;
  let W = 1, H = 1, band = null, plateRect = null, P = -1, portrait = true, dpr = 1, ink = [18, 18, 18], paper = [242, 240, 235], dark = false;
  let box0 = null, bottomInset = 0, stripH = 40, tbTopPx = 760;
  let secTop = 0, secBottomDoc = 0, lastSecHgt = 0, lastDiveKey = '', diveOff = false;
  const syncSecBounds = () => {
    let y = 0; for (let n = sec; n; n = n.offsetParent) y += n.offsetTop;
    secTop = y; secBottomDoc = y + sec.offsetHeight;
  };
  const seated = phone.parts.map(() => true);

  // ---------- poses ----------
  function pose(p) {
    const E = portrait ? { yaw: -0.42, pitch: 1.02 } : { yaw: -1.0, pitch: 0.32 };
    const Hd = { yaw: -0.22, pitch: 0.1 }, F = { yaw: 0.34, pitch: 0.1 };
    const F2 = { yaw: F.yaw + 0.34, pitch: F.pitch };   // the finished phone keeps turning, slowly, as you scroll
    const K = [[HAND, Hd], [R.spread[1], E], [R.seat, E], [R.real[1], F], [R.s2[1], F2]];
    const spread = ease(span(p, HAND, R.spread[1]));
    const explodeEach = phone.parts.map((_, i) => (p < R.seat ? spread : 1 - ease(span(p, R.seat + i * 0.06, R.seat + 0.14 + i * 0.06))));   // back seats first
    return { explodeEach, yaw: keys(p, K.map(([q, o]) => [q, o.yaw])), pitch: keys(p, K.map(([q, o]) => [q, o.pitch])), fit: band, gap: 68 };   // round 8: the pieces further apart (was 52 mm)
  }

  // ---------- layout: where the picture may sit (never under the text, the strip or the title block) ----------
  // Round 6: the band is whole cells, its edges on lines; Bell's sheet is the biggest whole-cell sheet of its shape in it
  // (the scan keeps its true proportions inside its own white sheet); the phone fills the band exactly (fit.snap).
  let imgRect = null, bellLines = null;
  const BELL_LINES = { x: 1025, y: 1203 };   // two long, straight ink lines of the scan (px in the 1600 x 1740 file)
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    const u = grid.u, desktop = W >= 1024; portrait = !desktop;
    dpr = Math.min(devicePixelRatio || 1, Math.min(W, H) < 768 ? 1.5 : 2);
    phone.resize(W, H);
    leaders.width = Math.round(W * dpr); leaders.height = Math.round(H * dpr);
    const cs = getComputedStyle(document.documentElement);
    ink = rgb(cs.getPropertyValue('--ink')); paper = rgb(cs.getPropertyValue('--paper'));
    dark = document.documentElement.dataset.theme === 'dark';
    phone.setInk(parseInt(hex(ink).slice(1), 16));
    phone.refreshScreen(LIGHT.ink, LIGHT.paper, LIGHT.graphite);
    labelWidths = labels.map((el) => el.getBoundingClientRect().width || el.offsetWidth || 48);
    stripH = document.getElementById('strip')?.offsetHeight || 2 * u;
    const tb = document.querySelector('.titleblock');
    const tbTop = tb && tb.getClientRects().length ? tb.getBoundingClientRect().top : grid.floor(innerHeight);
    tbTopPx = tbTop;
    const tbH = Math.max(0, innerHeight - tbTop);
    // the stage is 100lvh, but while the phone's address bar shows, its bottom is off screen: use what's visible
    const hidden = Math.max(0, H - innerHeight);
    bottomInset = hidden + tbH;
    const pictureTexts = [T.s0, T.s1, T.kin, T.s2];
    let bT, bB, bL, bR;   // the band's edges (stage px, on lines)
    if (desktop) {
      const sl = stage.getBoundingClientRect().left;
      const textRight = Math.max(...pictureTexts.map((t) => t.getBoundingClientRect().right - sl));
      bT = 4 * u; bB = grid.floor(tbTop) - 2 * u; bL = grid.ceil(Math.max(Math.min(W * 0.5, textRight + 2 * u), textRight + u)); bR = W - 2 * u;   // round 8: never under a wide line
    } else {
      const tallest = Math.max(...pictureTexts.map((t) => t.getBoundingClientRect().height));
      bT = 3 * u + grid.ceil(tallest) + u; bB = grid.floor(tbTop) - 2 * u; bL = u; bR = W - u;   // the last cell: the plate's credit line
    }
    band = { top: bT, bottom: H - bB, left: bL, right: W - bR, snap: u };
    // Bell's drawing straight on the page (round 7: the sheet felt cheap). The scan's paper is gone (it prints by
    // multiply, so only its ink shows, on our paper and grid), true to the scan, as large as the band allows; then moved
    // (less than half a cell) so two of its own long ink lines sit on grid lines: Fig. 2's top edge (scan y 1203) and a
    // vertical edge (scan x 1025). The scan keeps its true proportions; Bell's traced outlines are placed on it.
    const bw = bR - bL, bh = bB - bT, a = 1600 / 1740;
    let iw = bw - u, ih = iw / a; if (ih > bh - u) { ih = bh - u; iw = ih * a; }   // (half a cell spare each side for the move onto the grid)
    const ks = iw / 1600;
    let il = bL + (bw - iw) / 2, it = bT + (bh - ih) / 2;
    il += grid.snap(il + BELL_LINES.x * ks) - (il + BELL_LINES.x * ks);
    it += grid.snap(it + BELL_LINES.y * ks) - (it + BELL_LINES.y * ks);
    plateRect = imgRect = { left: il, top: it, width: iw, height: ih };
    bellLines = { x: il + BELL_LINES.x * ks, y: it + BELL_LINES.y * ks };
    Object.assign(plateFig.style, { left: `${il}px`, top: `${it}px`, width: `${iw}px`, height: `${ih}px` });
    credit.style.top = `${grid.ceil(it + ih) + u / 2}px`; credit.style.left = `${grid.ceil(il)}px`;   // round 8: half a cell clear of the scan, a cell clear of the title block
    // the handover: pose the phone where the X-ray appears, and give Bell's outlines the X-ray outlines to land on
    phone.parts.forEach((part) => { part.e = 0; });
    phone.set(pose(HAND));
    morph.place(imgRect, W, H, (...s) => phone.loop2D(...s), dpr);
    layoutDrum();
    layoutDive();
    placeFlies();
    paintGround();
    P = -1;
  }

  // ---------- Coupled Mechanical Presentation Machine ----------
  // Unified horizontal (desktop) / vertical (mobile) machine:
  //   WE fixed left -> Recessed 3D Verb Drum driven 1:1 by Gear A (30T + escapement pawl)
  //   -> Visible pitch-circle mesh -> Follower Gear B (20T, ~260ms damped spring lag)
  //   -> Recessed 3D Definition Card Drum driven directly by Gear B's angle.
  // All geometry is measured ONCE in layoutDrum(). ZERO getBoundingClientRect() during scroll/rAF; 0 idle rAF once locked.
  const VERB_STEP_DEG = 72;   // 360 / 5 = exact 1:1 angular coupling with Gear A (72° per detent)
  const CARD_STEP_DEG = 72;   // 5-face pentagonal 3D Definition Card Drum coupled directly to Follower Gear B
  let drumR = 72;
  let cardR = 96;
  let drumMeta = { u: 20, capCells: 2.5, capRow: 10, baseRow: 12.5, yCap: 200, yBase: 250, weColCells: 5, verbStartX: 120, drumFs: 76 };
  let verbMetrics = steps.map((s) => ({ word: s.verb, inkL: 0, inkR: 160, width: 160, cap: 55 }));
  const drum = { i: 0, a: 0, locked: false, settled: false };
  const calState = { xL: 0, xR: 0, wPx: 0, capH: 0, locked: false };
  let lastMeshTxt = '', lastCardB = -99, lastFollowerLocked = null;
  const lastCardTf = defCards.map(() => ''), lastCardOp = defCards.map(() => '');

  function paintDefDrum(b, locked, force = false) {
    const N = defCards.length;
    if (!N) return;
    if (!force && Math.abs(b - lastCardB) < 1e-4 && locked === lastFollowerLocked) return;
    if (force) { lastCardTf.fill(''); lastCardOp.fill(''); }
    lastCardB = b;
    lastFollowerLocked = locked;
    if (defBox) defBox.classList.toggle('is-lag', !locked);

    const radStep = CARD_STEP_DEG * Math.PI / 180;
    for (let k = 0; k < N; k++) {
      const delta = k - b;
      const ad = Math.abs(delta);
      const card = defCards[k];
      if (ad > 0.92) {
        if (lastCardOp[k] !== '0') {
          lastCardOp[k] = '0';
          card.style.opacity = '0';
          card.style.visibility = 'hidden';
          card.classList.remove('is-lit');
        }
        continue;
      }
      // Counter-rotating 3D pentagonal card drum matching Follower Gear B's counter-rotation
      const rad = delta * radStep;
      const y = -Math.sin(rad) * cardR;
      const z = (Math.cos(rad) - 1) * cardR;
      const rotX = delta * CARD_STEP_DEG;
      const op = ad <= 0.78 ? Math.pow(1 - ad / 0.78, 0.6) : 0;
      const tf = ad < 1e-3
        ? 'translate3d(0px,0px,0px) rotateX(0deg)'
        : `translate3d(0px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg)`;
      const opS = op.toFixed(3);
      if (lastCardOp[k] === '0') card.style.visibility = 'visible';
      if (tf !== lastCardTf[k]) { lastCardTf[k] = tf; card.style.transform = tf; }
      if (opS !== lastCardOp[k]) { lastCardOp[k] = opS; card.style.opacity = opS; }
      card.classList.toggle('is-lit', ad < 0.06 && locked);
    }
  }

  const gears = (!engine.reduced && mechCanvas) ? new DualGearMechanism(mechCanvas, {
    onState: (st) => {
      const aStr = st.aDeg.toFixed(1);
      const bVal = Math.abs(st.bDeg) < 0.05 ? 0 : st.bDeg;
      const bStr = bVal.toFixed(1);
      const stateWord = st.locked ? 'LOCKED' : 'MESHING';
      const meshStr = portrait
        ? `A ${aStr}° · B ${bStr}° · ${st.locked ? 'LOCKED' : 'SYNC'}`
        : `GEAR A ${aStr}° · GEAR B ${bStr}° · ${stateWord}`;
      if (railMesh && meshStr !== lastMeshTxt) {
        lastMeshTxt = meshStr;
        railMesh.textContent = meshStr;
      }
      // Drive the 3D Definition Card Drum directly from Follower Gear B's lagged angle
      paintDefDrum(st.bProgress, st.locked);
    },
    onFollowerLock: () => {
      sound.tick();
      haptics.tick(8);
    },
  }) : null;

  const mctx = document.createElement('canvas').getContext('2d');
  function metrics(el, sample) {
    const cs = getComputedStyle(el), fs = parseFloat(cs.fontSize);
    mctx.font = `${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
    if ('letterSpacing' in mctx) mctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    const m = mctx.measureText(sample), H = mctx.measureText('H');
    return { fs, cap: H.actualBoundingBoxAscent, inkL: -m.actualBoundingBoxLeft, inkR: m.actualBoundingBoxRight, adv: m.width };
  }

  function layoutDrum() {
    if (!verbs.length) return;
    if (engine.reduced) return;
    const wordEl = weEl.querySelector('.p1-we__word');
    if (!wordEl || !slot.w || !chassisEl || !machineEl || !bayVerb || !bayCav || !bayDef || !verbBox || !drumEl || !defBox) return;

    const u = grid.u, desktop = W >= 1024;
    const stTop = stage.getBoundingClientRect().top;
    const box = weEl.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const boxW = box.width;

    const vcs0 = getComputedStyle(verbs[0]);
    const fDisp = vcs0.fontFamily || "'Switzer', system-ui, sans-serif";
    mctx.font = `400 100px ${fDisp}`;
    if ('letterSpacing' in mctx) mctx.letterSpacing = '-4px';
    const refCap = mctx.measureText('H').actualBoundingBoxAscent || 71.5;

    const safeTop = Math.ceil((stripH + (desktop ? 2 : 1) * u) / u) * u;
    const safeBot = Math.floor((Math.min(tbTopPx, H - bottomInset) - (desktop ? 1 : 1) * u) / u) * u;
    const availH = Math.max(desktop ? 300 : 380, safeBot - safeTop);

    let chassisTop = safeTop, chassisH = 12 * u, railH = 1.5 * u;
    let targetCapH = 44, drumFs = 62;
    let yBaseStage = 240, yCapStage = 196;
    let verbBoxL = 120, verbBoxW = 220, verbBoxH = 112;
    let weColCells = 5;

    if (desktop) {
      // ---------- DESKTOP: ONE CONTINUOUS CONSTANT-HEIGHT 3-BAY MACHINED CHASSIS ----------
      // Snapped dead-flush to integer rem grid lines:
      //   Top Header Rail (1.5rem) + 3 Uniform Bays (10.5rem -> right inside 10rem-11rem) = 12rem total chassis height
      const totalCols = Math.max(36, Math.round(boxW / u));
      const bay2Cols = Math.max(15, Math.min(18, Math.round(totalCols * 0.31)));
      const bay1Cols = Math.max(16, Math.min(19, Math.round(totalCols * 0.33)));
      const bay3Cols = Math.max(14, totalCols - bay1Cols - bay2Cols);

      const bay1W = bay1Cols * u;
      const bay2W = bay2Cols * u;
      const bay3W = Math.max(240, boxW - bay1W - bay2W);

      railH = 1.5 * u;
      const bayH = 10.5 * u;
      chassisH = railH + bayH; // exact 12rem integer height
      chassisTop = Math.max(safeTop, Math.round((safeTop + (availH - chassisH - 2 * u) * 0.46) / u) * u);

      // Fit WE + Verb Drum cleanly inside Bay 1 with generous machined faceplate margins
      const padL = Math.round(0.95 * u);
      const padR = Math.round(0.85 * u);
      const gapWV = Math.round(0.55 * u);
      const innerPadV = Math.round(1.65 * u); // left/right breathing inside verb aperture

      const capCells = W >= 1600 && H >= 900 ? 2.15 : (W >= 1360 ? 1.92 : 1.78);
      targetCapH = capCells * u;
      drumFs = targetCapH * (100 / refCap);

      // Measure WE + widest verb ("DESIGN") at candidate drumFs and clamp cleanly to Bay 1 width
      mctx.font = `400 ${drumFs}px ${fDisp}`;
      if ('letterSpacing' in mctx) mctx.letterSpacing = `${(-0.04 * drumFs).toFixed(2)}px`;
      let weRawW = mctx.measureText('WE').width;
      let maxVerbW = 0;
      steps.forEach((s) => { maxVerbW = Math.max(maxVerbW, mctx.measureText(s.verb).width); });
      const needW = padL + weRawW + gapWV + maxVerbW + innerPadV + padR;
      if (needW > bay1W) {
        const sc = (bay1W - padL - gapWV - innerPadV - padR) / Math.max(1, weRawW + maxVerbW);
        drumFs *= Math.max(0.62, sc);
        targetCapH = drumFs * (refCap / 100);
        mctx.font = `400 ${drumFs}px ${fDisp}`;
        if ('letterSpacing' in mctx) mctx.letterSpacing = `${(-0.04 * drumFs).toFixed(2)}px`;
        weRawW = mctx.measureText('WE').width;
        maxVerbW = 0;
        steps.forEach((s) => { maxVerbW = Math.max(maxVerbW, mctx.measureText(s.verb).width); });
      }
      sec.style.setProperty('--drum-fs', `${drumFs.toFixed(3)}px`);

      Object.assign(chassisEl.style, { top: `${chassisTop.toFixed(2)}px`, height: `${chassisH.toFixed(2)}px` });
      if (railEl) Object.assign(railEl.style, { height: `${railH.toFixed(2)}px` });
      Object.assign(machineEl.style, {
        gridTemplateColumns: `${bay1W.toFixed(2)}px ${bay2W.toFixed(2)}px ${bay3W.toFixed(2)}px`,
        gridTemplateRows: `${bayH.toFixed(2)}px`,
      });
      bayVerb.style.height = '';
      bayCav.style.height = '';
      bayDef.style.height = '';

      const mw = metrics(slot.w, 'WE');
      const weW = Math.max(slot.w.getBoundingClientRect().width, mw.inkR, weRawW);
      weColCells = Math.max(3, Math.ceil((weW + 0.35 * u) / u));

      // Bay 1 internal placement: WE on left machined faceplate rail, Verb Drum aperture dead-aligned beside it
      const bayMidY = bayH / 2;
      wordEl.style.left = `${padL}px`;
      wordEl.style.top = '0px';
      wordEl.style.translate = '';

      verbBoxL = Math.round(padL + weW + gapWV);
      verbBoxW = Math.max(120, Math.round(bay1W - verbBoxL - padR));
      verbBoxH = Math.round(Math.min(bayH * 0.64, Math.max(targetCapH * 2.2, 108)));
      const verbBoxT = Math.round(bayMidY - verbBoxH / 2);
      Object.assign(verbBox.style, { left: `${verbBoxL}px`, top: `${verbBoxT}px`, width: `${verbBoxW}px`, height: `${verbBoxH}px` });

      // Align WE baseline flush with Bay 1 horizontal center axis (immune to parent transform)
      const bayTop = bayVerb.getBoundingClientRect().top;
      const targetWeBase = bayTop + bayMidY + targetCapH * 0.5;
      const wBaseRaw = baselineOf(slot.w);
      wordEl.style.top = `${(targetWeBase - wBaseRaw).toFixed(3)}px`;
      yBaseStage = chassisTop + railH + bayMidY + targetCapH * 0.5;
      yCapStage = yBaseStage - targetCapH;

      // Seat 3D Verb Drum so active locked verb sits dead-flush on WE's exact optical baseline
      drumR = verbBoxH * 0.52;
      cardR = bayH * 0.54;
      wheel.style.setProperty('--seat', '0px');
      const prevT = verbs.map((v) => v.style.transform);
      verbs.forEach((v) => { v.style.transform = 'none'; });
      const vBaseRaw = baselineOf(verbs[0]);
      const seatPx = targetWeBase - vBaseRaw;
      verbs.forEach((v, k) => { v.style.transform = prevT[k]; });
      wheel.style.setProperty('--seat', `${seatPx.toFixed(3)}px`);

      // Bay 2: Recessed Dark Exhibition Cavity — BOTH Gear A (30T) and Gear B (20T) 100% inside with ~14px clearance
      const cavW = bay2W;
      const cavH = bayH;
      const padY = Math.max(14, Math.round(cavH * 0.065));
      const padX = Math.max(20, Math.round(cavW * 0.07));
      const m = Math.max(3.2, Math.min((cavH - padY * 2) / 31.84, (cavW - padX * 2) / 51.84));
      const rpA = 15 * m, raA = rpA + 0.92 * m;
      const rpB = 10 * m, raB = rpB + 0.92 * m;
      const spanX = raA + rpA + rpB + raB;
      const leftX = (cavW - spanX) / 2;
      const ax = leftX + raA;
      const ay = cavH / 2;
      const bx = ax + rpA + rpB;
      const by = cavH / 2;

      gears?.resize(cavW, cavH, {
        dpr: Math.min(devicePixelRatio || 1, 2),
        dark,
        vertical: false,
        geom: {
          m, ax, ay, bx, by,
          pawlPivot: { x: Math.max(18, ax - raA * 0.44), y: 7 },
        },
      });
    } else {
      // ---------- MOBILE: UNIFIED VERTICAL 3-BAY GRID-LOCKED HOUSING ----------
      // Top: Header Rail + Bay 1 (WE + Verb Drum) | Middle: Bay 2 (Dark Exhibition Cavity, Gear A meshing vertically into Gear B)
      // Bottom: Bay 3 (Definition Card Drum)
      railH = 1.5 * u;
      const bay1H = (H >= 760 ? 5 : 4.5) * u;
      const bay2H = (H >= 760 ? 12 : 9.5) * u;
      const bay3H = (H >= 760 ? 8.5 : 7.5) * u;
      chassisH = railH + bay1H + bay2H + bay3H; // exact integer rem (27rem on 390x844, 23rem on 375x667)
      chassisTop = Math.max(safeTop, Math.round((safeTop + Math.max(0, (availH - chassisH - 2 * u) * 0.35)) / u) * u);

      const padL = Math.round(0.75 * u);
      const padR = Math.round(0.75 * u);
      const gapWV = Math.round(0.45 * u);
      const innerPadV = Math.round(1.35 * u);

      const capCells = H >= 760 ? 1.75 : 1.55;
      targetCapH = capCells * u;
      drumFs = targetCapH * (100 / refCap);

      mctx.font = `400 ${drumFs}px ${fDisp}`;
      if ('letterSpacing' in mctx) mctx.letterSpacing = `${(-0.04 * drumFs).toFixed(2)}px`;
      let weRawW = mctx.measureText('WE').width;
      let maxVerbW = 0;
      steps.forEach((s) => { maxVerbW = Math.max(maxVerbW, mctx.measureText(s.verb).width); });
      const needW = padL + weRawW + gapWV + maxVerbW + innerPadV + padR;
      if (needW > boxW) {
        const sc = (boxW - padL - gapWV - innerPadV - padR) / Math.max(1, weRawW + maxVerbW);
        drumFs *= Math.max(0.62, sc);
        targetCapH = drumFs * (refCap / 100);
        mctx.font = `400 ${drumFs}px ${fDisp}`;
        if ('letterSpacing' in mctx) mctx.letterSpacing = `${(-0.04 * drumFs).toFixed(2)}px`;
        weRawW = mctx.measureText('WE').width;
      }
      sec.style.setProperty('--drum-fs', `${drumFs.toFixed(3)}px`);

      Object.assign(chassisEl.style, { top: `${chassisTop.toFixed(2)}px`, height: `${chassisH.toFixed(2)}px` });
      if (railEl) Object.assign(railEl.style, { height: `${railH.toFixed(2)}px` });
      Object.assign(machineEl.style, {
        gridTemplateColumns: '1fr',
        gridTemplateRows: `${bay1H.toFixed(2)}px ${bay2H.toFixed(2)}px ${bay3H.toFixed(2)}px`,
      });

      const mw = metrics(slot.w, 'WE');
      const weW = Math.max(slot.w.getBoundingClientRect().width, mw.inkR, weRawW);
      weColCells = Math.max(3, Math.ceil((weW + 0.25 * u) / u));

      const bay1MidY = bay1H / 2;
      wordEl.style.left = `${padL}px`;
      wordEl.style.top = '0px';
      wordEl.style.translate = '';

      verbBoxL = Math.round(padL + weW + gapWV);
      verbBoxW = Math.max(130, Math.round(boxW - verbBoxL - padR));
      verbBoxH = Math.round(Math.min(bay1H * 0.74, Math.max(targetCapH * 2.05, 64)));
      const verbBoxT = Math.round(bay1MidY - verbBoxH / 2);
      Object.assign(verbBox.style, { left: `${verbBoxL}px`, top: `${verbBoxT}px`, width: `${verbBoxW}px`, height: `${verbBoxH}px` });

      const bayTop = bayVerb.getBoundingClientRect().top;
      const targetWeBase = bayTop + bay1MidY + targetCapH * 0.5;
      const wBaseRaw = baselineOf(slot.w);
      wordEl.style.top = `${(targetWeBase - wBaseRaw).toFixed(3)}px`;
      yBaseStage = chassisTop + railH + bay1MidY + targetCapH * 0.5;
      yCapStage = yBaseStage - targetCapH;

      drumR = verbBoxH * 0.52;
      cardR = bay3H * 0.54;
      wheel.style.setProperty('--seat', '0px');
      const prevT = verbs.map((v) => v.style.transform);
      verbs.forEach((v) => { v.style.transform = 'none'; });
      const vBaseRaw = baselineOf(verbs[0]);
      const seatPx = targetWeBase - vBaseRaw;
      verbs.forEach((v, k) => { v.style.transform = prevT[k]; });
      wheel.style.setProperty('--seat', `${seatPx.toFixed(3)}px`);

      // Bay 2: Recessed Dark Exhibition Cavity (Gear A meshing vertically into Gear B)
      const cavW = boxW;
      const cavH = bay2H;
      const padY = Math.max(12, Math.round(cavH * 0.065));
      const padX = 24;
      const m = Math.max(2.6, Math.min((cavH - padY * 2) / 51.84, (cavW - padX * 2) / 31.84));
      const rpA = 15 * m, raA = rpA + 0.92 * m;
      const rpB = 10 * m, raB = rpB + 0.92 * m;
      const spanY = raA + rpA + rpB + raB;
      const topY = (cavH - spanY) / 2;
      const ax = cavW / 2;
      const ay = topY + raA;
      const bx = cavW / 2;
      const by = ay + rpA + rpB;

      gears?.resize(cavW, cavH, {
        dpr: Math.min(devicePixelRatio || 1, 2),
        dark,
        vertical: true,
        geom: {
          m, ax, ay, bx, by,
          pawlPivot: { x: Math.min(cavW - 18, ax + raA * 0.78), y: 7 },
        },
      });
    }

    // Measure verb ink metrics once on layout (for API / QA consistency)
    const vcs = getComputedStyle(verbs[0]), vfs = parseFloat(vcs.fontSize);
    mctx.font = `${vcs.fontStyle} ${vcs.fontWeight} ${vfs}px ${vcs.fontFamily}`;
    if ('letterSpacing' in mctx) mctx.letterSpacing = vcs.letterSpacing === 'normal' ? '0px' : vcs.letterSpacing;
    verbMetrics = verbs.map((v, k) => {
      const word = steps[k].verb;
      const m = mctx.measureText(word);
      const domW = v.getBoundingClientRect().width || m.width;
      const leftB = Math.max(0, -m.actualBoundingBoxLeft);
      const rightB = Math.max(0, m.width - m.actualBoundingBoxRight);
      const inkL = leftB;
      const inkR = Math.max(inkL + 12, domW - rightB);
      return { word, inkL, inkR, width: inkR - inkL, cap: targetCapH };
    });

    // Position quiet settled thesis line cleanly beneath the unified chassis (clearing .titleblock)
    if (copyEl) {
      const copyTop = chassisTop + chassisH + (desktop ? 1.25 * u : 0.75 * u);
      const maxCopyTop = Math.min(tbTopPx, H - bottomInset) - (desktop ? 2.25 * u : 2.1 * u);
      copyEl.style.top = `${Math.min(copyTop, maxCopyTop).toFixed(2)}px`;
    }

    drumMeta = { u, capCells: targetCapH / u, capRow: yCapStage / u, baseRow: yBaseStage / u, yCap: yCapStage, yBase: yBaseStage, weColCells, verbStartX: verbBoxL, drumFs };
    gridLines = { wCap: yCapStage, wBase: yBaseStage, vCap: yCapStage, vBase: yBaseStage, L: 0, R: boxW, T: chassisTop, B: chassisTop + chassisH, sepX: verbBoxL };
    calState.xL = verbBoxL; calState.xR = verbBoxL + verbBoxW; calState.wPx = verbBoxW; calState.capH = targetCapH; calState.locked = drum.locked;
    paintDrum(drum.a, drum.settled, true);
  }
  let gridLines = null;

  // Deterministic mechanical detent transfer curve:
  // Each verb holds dead-flush in its detent, then snaps briskly along the 3D drum into the next detent.
  const quarticEase = (u) => (u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2);
  function drumAngleAt(p) {
    const N = steps.length;
    if (N <= 1) return 0;
    const raw = span(p, R.verbs[0], R.verbs[1]) * (N - 1);
    if (raw <= 0) return 0;
    if (raw >= N - 1) return N - 1;
    const k = Math.min(N - 2, Math.floor(raw));
    const f = raw - k;
    if (f <= 0.48) return k;
    if (f >= 0.92) return k + 1;
    return k + quarticEase((f - 0.48) / 0.44);
  }

  let lastPaintedA = -99, lastSettled = null, lastActiveIdx = -1, lastLockedIdx = -1;
  const lastVerbTf = verbs.map(() => ''), lastVerbOp = verbs.map(() => '');

  function paintDrum(a, settled, force = false) {
    const N = steps.length;
    if (!N) return;
    if (!force && Math.abs(a - lastPaintedA) < 1e-4 && settled === lastSettled) return;
    if (force) { lastVerbTf.fill(''); lastVerbOp.fill(''); }
    lastPaintedA = a;
    drum.a = a;

    // 1. 3D rotateX Verb Drum driven 1:1 by Gear A's angle (72° per detent, clipped cleanly inside aperture)
    const radK = VERB_STEP_DEG * Math.PI / 180;
    for (let k = 0; k < N; k++) {
      const delta = k - a;
      const ad = Math.abs(delta);
      const v = verbs[k];
      if (ad > 1.02) {
        if (lastVerbOp[k] !== '0') {
          lastVerbOp[k] = '0';
          v.style.opacity = '0';
          v.style.visibility = 'hidden';
          v.classList.remove('is-lit');
        }
        continue;
      }
      const rad = delta * radK;
      const y = Math.sin(rad) * drumR;
      const z = (Math.cos(rad) - 1) * drumR;
      const rotX = -delta * VERB_STEP_DEG;
      const op = ad <= 0.86 ? Math.pow(1 - ad / 0.86, 0.72) : 0;
      const tf = ad < 1e-3
        ? 'translate3d(0px,0px,0px) rotateX(0deg)'
        : `translate3d(0px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${rotX.toFixed(2)}deg)`;
      const opS = op.toFixed(3);
      if (lastVerbOp[k] === '0') v.style.visibility = 'visible';
      if (tf !== lastVerbTf[k]) { lastVerbTf[k] = tf; v.style.transform = tf; }
      if (opS !== lastVerbOp[k]) { lastVerbOp[k] = opS; v.style.opacity = opS; }
      v.classList.toggle('is-lit', ad < 0.04);
    }

    // 2. Primary Gear A detent lock detection & tactile click
    const nearest = clamp(Math.round(a), 0, N - 1);
    const dist = Math.abs(a - nearest);
    const locked = dist < 0.035;
    drum.i = nearest;
    drum.locked = locked;
    drum.settled = settled;
    calState.locked = locked;
    if (verbBox) verbBox.classList.toggle('is-locked', locked);
    if (locked && nearest !== lastLockedIdx) {
      lastLockedIdx = nearest;
      if (!force) {
        haptics.click();
        sound.tick();
      }
    } else if (!locked && dist > 0.14) {
      lastLockedIdx = -1;
    }

    // 3. Drive Gear A directly -> meshes into Gear B (~260ms damped lag) -> drives 3D Definition Card Drum
    if (gears) {
      gears.setDrive(a, { instant: force });
      if (force) paintDefDrum(gears.state().bProgress, true, true);
    } else {
      paintDefDrum(a, locked, force);
    }

    // 4. Dirty-checked top index (01 / 05) + settled studio thesis toggle
    if (nearest !== lastActiveIdx || settled !== lastSettled || force) {
      lastActiveIdx = nearest;
      lastSettled = settled;
      if (railIdx) railIdx.textContent = `0${nearest + 1} / 0${N}`;
      weEl.classList.toggle('is-settled', settled);
    }
  }

  // ---------- "you" -> "YOU" and "us" -> "WE": GPU-composited typographic handoff (measured in layout() only) ----------
  let flyT = { you: {}, we: {} };
  const flyState = { you: null, we: null };
  function measureFly(fly, places) {
    if (!fly) return {};
    const prev = fly.style.transform; fly.style.transition = 'none'; fly.style.transform = 'none';
    const upEl = fly.querySelector('.up'), up = upEl.getBoundingClientRect(), o = fly.getBoundingClientRect();
    const fx = up.left - o.left, fs = parseFloat(getComputedStyle(fly).fontSize), fb = baselineOf(upEl) - o.top;
    const to = (el) => {
      const r = el.getBoundingClientRect(), s = parseFloat(getComputedStyle(el).fontSize) / fs, b = baselineOf(el);
      return `translate3d(${(r.left - o.left - s * fx).toFixed(2)}px, ${(b - o.top - s * fb).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    };
    const out = {};
    Object.entries(places).forEach(([k, v]) => { if (v) out[k] = to(v); });
    fly.style.transform = prev; void fly.offsetWidth; fly.style.transition = '';
    return out;
  }
  function placeFlies() {
    if (engine.reduced) return;
    stage.classList.add('is-measuring');
    flyT.you = measureFly(flyYou, { a: slot.a, c: slot.c });
    flyT.we = measureFly(flyWe, { a: slot.u, b: slot.w });
    stage.classList.remove('is-measuring');
    flyState.you = flyState.we = null;
  }
  function setFly(which, s) {
    if (s === flyState[which]) return;
    flyState[which] = s;
    const el = which === 'you' ? flyYou : flyWe;
    if (!el) return;
    el.dataset.state = s === 'off' ? 'off' : s;
    if (s !== 'off' && flyT[which][s]) el.style.transform = flyT[which][s];
  }

  // ---------- the hallway's layout ----------
  function layoutDive() {
    dive.layout(diveEl.clientWidth || W, diveEl.clientHeight || innerHeight, { u: grid.u });
    const c = dive.closeAt(), o = dive.openAt(); if (!c || !o) return;
    holdAt = o[o.length - 1];
    const at = (s) => +(R.dive[0] + s).toFixed(3);
    c.forEach((s, i) => { STOPS[`F${i + 1}`] = at(hallOf(s)); });
    const lastK = `F${c.length}`;
    Object.assign(STOPS, { [`${lastK}H`]: at(holdAt), [`${lastK}S`]: at(holdAt + 0.15), [`${lastK}R`]: at(holdAt + 0.42), [`${lastK}L`]: at(holdAt + 0.78), [`${lastK}T`]: at(holdAt + 1.38), [`${lastK}E`]: at(holdAt + SHOW.len) });
    STOPS[`${lastK}B`] = +((STOPS[lastK] ?? at(holdAt + SHOW.len)) + 0.12).toFixed(3); STOPS.DOOR = at(5.0 + SHOW.len);
    // beat 1 at walking speed: the push's real length, the hall's and the page's (the section's height follows)
    pushLen = dive.pushLen() || B1N;
    HALL = DIVE + SHOW.len + pushLen - B1N; SCROLL = DIVE_START + HALL; R.dive[1] = DIVE_START + HALL;
    STOPS.LOCK = at(HALL);
    if (!engine.reduced) {
      const hgtVal = +((SCROLL + 1) * 100).toFixed(2);
      if (Math.abs(hgtVal - lastSecHgt) > 0.005) { lastSecHgt = hgtVal; sec.style.height = `${hgtVal}lvh`; heightMoved = true; }
    }
    syncSecBounds();
    const b1 = (b) => at(hallOf((BEAT1[0] + (BEAT1[1] - BEAT1[0]) * b) * DIVE));   // beat 1's share b -> a stop
    Object.assign(STOPS, { B1H: b1(B1.fill / 2), B1F: b1(B1.fill), B1K: b1((B1.fill + B1.mouth) / 2), B1P: b1(B1.mouth + (B1.pins - B1.mouth) * 0.51), B1E: b1(1) });
    // beat 2 (28 Nov): a moment of lab B3 (its p) -> a stop; B2E beat 2's last frame
    const b2 = (pB) => at(hallOf((BEAT2[0] + (BEAT2[1] - BEAT2[0]) * (B2.back + (1 - B2.back) * (pB - B2.a) / (B2.b - B2.a))) * DIVE));
    Object.assign(STOPS, { B2K: b2(0.37), B2H: b2((B2.head[0] + B2.head[1]) / 2), B2W: b2(0.7), B2E: b2(B2.b) });
    // beat 3 (28 Nov): its share -> a stop (1:1 with the scroll); B3L beat 3's last frame (the key seated)
    const b3 = (b) => at(hallOf((BEAT3[0] + (BEAT3[1] - BEAT3[0]) * b) * DIVE));
    Object.assign(STOPS, { B3S: b3(B3.square), B3F: b3(B3.burst[0]), B3C: b3((B3.build + B3.burst[1]) / 2 + 0.01), B3B: b3(0.78), B3L: b3(1) });
    // beat 4 (28 Nov): its share -> a stop (1:1); each wipe halfway, each look held with every label in, its end
    const b4 = (b) => at(hallOf((BEAT4[0] + (BEAT4[1] - BEAT4[0]) * b) * DIVE)), mid = (w) => (w[0] + w[1]) / 2;
    Object.assign(STOPS, { B4I: b4(mid(B4.wipes[0])), B4X: b4(B4.still.x), B4W: b4(mid(B4.wipes[1])), B4M: b4(B4.still.m), B4V: b4(mid(B4.wipes[2])), B4B: b4(B4.still.b), B4E: b4(1) });
    // beat 5 (28 Nov): its share -> a stop (1:1); the key turning back, the key halfway out of the lock, "Locked." held,
    // its end; the join's camera halfway (then LOCK, the hand-over to page 4 done)
    const b5 = (b) => at(hallOf((BEAT5[0] + (BEAT5[1] - BEAT5[0]) * b) * DIVE));
    // B5O: the key half out of the keyway (its tip 40 mm out, half its 80 mm blade), once beat 5 is laid out (dive.onB5)
    const b5O = () => { const sh = dive.b5Share(40); STOPS.B5O = b5(B5.out[0] + (B5.out[1] - B5.out[0]) * (sh ?? 0.5)); };
    dive.onB5(b5O);
    Object.assign(STOPS, { B5T: b5(mid(B5.turn)), B5L: b5((B5.locked + 1) / 2), B5E: b5(1), B5J: b5(1) });
    b5O();
  }

  // ---------- the ground: paper -> blue -> paper. Pass 3b ("the scroll drives the stage"): each change is scrubbed over a
  // short stretch of scroll (GROUND_K screens, centred on its beat), no longer a timed beat ----------
  const GROUND_K = 0.08;
  const groundAt = (p) => span(p, R.blueOn - GROUND_K / 2, R.blueOn + GROUND_K / 2) * (1 - span(p, R.paperOn - GROUND_K / 2, R.paperOn + GROUND_K / 2));
  const G = { b: 0, target: 0 };
  const look = { xray: 0, ground: 1, built: 0, real: 0 };
  let wasOnBlue = false, lastFigTxt = '', lastFigOn = false;
  function paintGround() {
    blue.style.opacity = G.b.toFixed(3);
    const onBlue = G.b >= 0.5 && !diveOff;
    if (onBlue !== wasOnBlue) {
      wasOnBlue = onBlue;
      if (P >= 0) { sound.click(false); haptics.tick(10); }
    }
    stage.classList.toggle('is-inv', onBlue && !dark);
    document.documentElement.classList.toggle('is-blue', onBlue);
    look.ground = onBlue ? 0 : 1;
    morph.set({ ...morphState, color: onBlue ? '#ECF1F6' : hex(ink) });
  }
  function groundTo(b) {
    if (b === G.b) return; G.b = b; paintGround();
  }
  let morphState = { draw: 0, t: 0, alpha: 0 };
  // matte -> real: pass 3b, scrubbed over R.real (was one short timed beat)

  // ---------- one frame of the story at scroll position p ----------
  function render(p) {
    // Bell's sheet: the scan, its clean outlines drawn on top, then the outlines alone, morphing into the phone's
    const scanOut = span(p, ...R.scanOut);
    plateFig.style.opacity = String(1 - scanOut);
    plateFig.style.visibility = scanOut >= 1 ? 'hidden' : 'visible';
    credit.style.opacity = String(1 - span(p, 0.2, 0.28));
    groundTo(ease(groundAt(p)));
    morphState = { draw: span(p, ...R.draw), t: span(p, ...R.morph), alpha: p < R.draw[0] || p >= R.linesOut[1] ? 0 : 1 - span(p, ...R.linesOut) };
    morph.set({ ...morphState, color: G.b >= 0.5 ? '#ECF1F6' : hex(ink) });

    const shown = p >= R.xray[0] && p < R.s2[1];
    canvas.classList.toggle('is-off', !shown);
    canvas.style.opacity = shown ? (span(p, R.xray[0], R.xray[0] + 0.04) * (1 - span(p, R.s2[1] - 0.06, R.s2[1]))).toFixed(3) : '0';   // pass 3b: in and out by scroll (was a timed fade)
    if (shown || phoneSeen) {
      const ps = pose(Math.max(p, HAND));
      phone.parts.forEach((part, i) => { part.e = ps.explodeEach[i]; });
      phone.set(ps);
      look.xray = span(p, ...R.xray); look.built = ease(span(p, ...R.built)); look.real = ease(span(p, ...R.real));
      look.ground = G.b >= 0.5 ? 0 : 1;
      phone.looks(look);
      // snap ticks (forward only, after the unlock tap; haptics checks reduced motion)
      ps.explodeEach.forEach((e, i) => { const s = e <= 0.001; if (s && !seated[i] && p > R.seat) { haptics.tick(14); sound.tick(); } seated[i] = s; });
      // Subtle precision figure readout (Paper / Cyanotype / Clearance)
      if (figEl) {
        let fTxt = '';
        if (p >= R.spread[0] && p < R.real[1]) {
          const maxE = Math.max(...ps.explodeEach);
          fTxt = `CLEARANCE ${(maxE * 68).toFixed(1)} MM · TOL ±0.05 MM`;
        } else if (G.b >= 0.5) {
          fTxt = 'CYANOTYPE · 1:1';
        } else if (p < R.we[0]) {
          fTxt = 'PAPER · 300GSM';
        }
        const fOn = Boolean(fTxt) && p < R.we[0];
        if (fTxt !== lastFigTxt) { lastFigTxt = fTxt; figEl.textContent = fTxt; }
        if (fOn !== lastFigOn) { lastFigOn = fOn; figEl.classList.toggle('on', fOn); }
      }
    } else if (figEl) {
      const fTxt = p < R.we[0] ? (G.b >= 0.5 ? 'CYANOTYPE · 1:1' : 'PAPER · 300GSM') : '';
      const fOn = Boolean(fTxt) && p < R.we[0];
      if (fTxt !== lastFigTxt) { lastFigTxt = fTxt; figEl.textContent = fTxt; }
      if (fOn !== lastFigOn) { lastFigOn = fOn; figEl.classList.toggle('on', fOn); }
    }

    // texts: on at their beats
    T.s0.classList.toggle('on', inR(p, R.s0));
    T.s1.classList.toggle('on', inR(p, R.s1));
    T.kin.classList.toggle('on', inR(p, R.kin));
    const nOn = p < R.kinWords[0] ? 0 : Math.min(kinWords.length, 1 + Math.floor(span(p, ...R.kinWords) * kinWords.length));
    kinWords.forEach((w, i) => w.classList.toggle('on', i < nOn));
    T.s2.classList.toggle('on', inR(p, R.s2));
    T.task?.classList.toggle('on', inR(p, R.task));
    const weOn = p >= R.we[0] && p < R.dive[0];
    const weOut = weOn ? (1 - span(p, DIVE_START - 0.08, DIVE_START - 0.005)) : 0;
    weEl.classList.toggle('on', weOn);
    weEl.style.opacity = weOn ? weOut.toFixed(3) : '';
    gears?.setActive(weOn);
    setFly('you', 'off');
    setFly('we', inR(p, R.task) ? 'a' : weOn ? 'b' : 'off');
    if (flyWe) flyWe.style.opacity = weOn ? weOut.toFixed(3) : '';
    if (weOn) paintDrum(drumAngleAt(p), p >= R.settled[0] && p < R.dive[0]);

    if (!shown) live?.reset();
    else live?.gain(p >= R.real[0] && p < R.s2[1] ? 1 : 0);   // desktop specular tilt only while the finished phone is visible
    drawLabels(inR(p, R.s1));
    renderDive(p);
    setGlActive(shown || (p > R.dive[0] && !diveOff));
    // the 3D phone only renders while it can be seen (and one more frame as it goes)
    if (shown || phoneSeen) phone.render();
    phoneSeen = shown;
  }
  let phoneSeen = true, glActive = false;
  const setGlActive = (on) => { if (on === glActive) return; glActive = on; document.documentElement.classList.toggle('gl-active', on); };

  // page 2, the hallway: on from its first scroll position until page 1's last (then the stage, plain paper and grid like
  // the open door's view, scrolls away and page 3 follows)
  let diveNow = null, hallDark = false, phonesT = 0, b5Latched = false;
  // pass 3b: once frame 5 is fully open the walk stops for SHOW.len screens while the scroll drives its show (holdAt: the
  // walk's screens at that moment, from the hallway's layout); hall screens h -> the walk's screens and the show
  let holdAt = Infinity;
  // 27 Nov, beat 1 at walking speed: past the walk's end the push takes pushLen screens of scroll for the dive's nominal
  // B1N (beatAt: the scroll's walk screens -> the dive's; beatOf the other way); the rest of the beat is 1:1
  let pushLen = B1N, heightMoved = false;
  const beatAt = (v) => (v <= B1W ? v : v <= B1W + pushLen ? B1W + (v - B1W) * B1N / pushLen : v - pushLen + B1N);
  const beatOf = (w) => (w <= B1W ? w : w <= B1W + B1N ? B1W + (w - B1W) * pushLen / B1N : w + pushLen - B1N);
  const hallAt = (h) => (h <= holdAt ? { w: h, show: 0 } : h < holdAt + SHOW.len ? { w: holdAt, show: h - holdAt } : { w: beatAt(h - SHOW.len), show: SHOW.len });
  const hallOf = (w) => (w <= holdAt + 1e-9 ? w : beatOf(w) + SHOW.len);   // the walk's screens -> hall screens
  // hallway pass 2: the strip and the title block wear their dark version while you are in the dark hall
  const setHallDark = (on) => { if (on === hallDark) return; hallDark = on; document.documentElement.classList.toggle('hall-dark', on); };
  function renderDive(p) {
    const h = clamp(p - R.dive[0], 0, HALL), { w, show } = hallAt(h), q = w / DIVE, going = p > R.dive[0];   // round 8b: the hallway holds its last frame (the lock filling the screen) while page 3 takes over
    // frame 5's real phones (pass 3) load from page 1's X-ray scene on, in the first pause (300 ms without scrolling), so
    // their parsing never lands in a moving frame; once the hallway starts they load at once whatever happens
    if (p >= R.dive[0]) dive.loadPhones();
    else if (p >= R.s1[0]) { clearTimeout(phonesT); phonesT = setTimeout(() => dive.loadPhones(), 300); }
    diveEl.classList.toggle('on', going); diveTop.classList.toggle('on', going);
    if (!going) { diveNow = null; lastDiveKey = ''; setHallDark(false); lockLive?.reset(); return; }
    if (!secBottomDoc) syncSecBounds();
    const bot = secBottomDoc - scrollY;
    if (bot <= 1) { lockLive?.reset(); return; }
    const dk = `${q.toFixed(6)}|${show.toFixed(5)}`;
    if (dk === lastDiveKey && diveNow) return;
    lastDiveKey = dk;
    const d = dive.render(q, false, show); if (!d) return;
    setHallDark(d.dress > 0.5 && bot > innerHeight * 0.14);
    diveNow = { ...d, q, h };
    const lockHold = Boolean(d.beat5 && d.beat5.p >= B5.out[1] && !diveOff);
    if (lockHold) lockLive?.gain(1);
    else if (!d.beat5) lockLive?.reset();
    else lockLive?.gain(0);
  }

  // Fixed hallway/lock layers: as #page-01 unsticks and #page-05 rises from below, slide diveEl and diveTop up in
  // 1:1 scroll lockstep with #page-01's bottom edge so Beat 5's brushed brass hold exits directly into #page-05 with zero flash.
  const past = () => {
    if (!secBottomDoc) syncSecBounds();
    const bot = secBottomDoc - scrollY;
    const off = bot <= 1;
    const wasOff = diveOff;
    diveOff = off;
    const dy = bot < innerHeight && !off ? Math.min(0, bot - innerHeight) : 0;
    diveEl.classList.toggle('is-past', off); diveTop.classList.toggle('is-past', off);
    const tf = dy < -0.5 ? `translate3d(0,${dy.toFixed(2)}px,0)` : '';
    if (diveEl.style.transform !== tf) { diveEl.style.transform = tf; diveTop.style.transform = tf; }
    if (off) { setHallDark(false); setGlActive(false); document.documentElement.classList.remove('is-blue'); lockLive?.reset(); }
    else if (bot < innerHeight * 0.14) setHallDark(false);
    else if (diveNow && diveNow.dress > 0.5 && diveTop.classList.contains('on')) setHallDark(true);
    if (!off && diveTop.classList.contains('on')) setGlActive(true);
    if (wasOff && !off) { lastDiveKey = ''; renderDive(P); }
  };
  const isTouch = () => matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches;
  let lastW = innerWidth;
  addEventListener('scroll', past, { passive: true }); addEventListener('resize', () => { if (isTouch() && innerWidth === lastW) return; past(); });

  // names beside each piece: a mono word on a hairline leader with a short shelf under it, alternating sides.
  // Round 8: each leader points at its own piece (a point on the piece's face that no other piece covers, on its name's
  // side), and every name keeps half a grid cell clear of every piece (TYPE_RULES rule 2)
  let shelves = [], leaderSegs = [];   // for the checks: each name's shelf and leader (stage px)
  const inBox = (x, y, q, m = 0) => x > q.left - m && x < q.right + m && y > q.top - m && y < q.bottom + m;
  /** does the segment s meet the rect (x0, y0)-(x1, y1) */
  const segNear = (s, x0, y0, x1, y1) => {
    let t0 = 0, t1 = 1; const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
    for (const [p, q] of [[-dx, s.x1 - x0], [dx, x1 - s.x1], [-dy, s.y1 - y0], [dy, y1 - s.y1]]) {
      if (Math.abs(p) < 1e-9) { if (q < 0) return false; continue; }
      const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
    }
    return t0 <= t1;
  };
  function anchorFor(i, side, boxes) {
    const part = phone.parts[i]; let best = null;
    for (const v of [0, -0.35, 0.35, -0.65, 0.65]) for (const uu of [0.55, 0.3, 0.8, 0, -0.3, -0.55, -0.8]) {
      const [x, y] = phone.anchor(part, side * uu, v);
      if (!inBox(x, y, boxes[i], -2)) continue;
      const covered = phone.parts.reduce((n, _, k) => n + (k !== i && phone.inHull(k, x, y, 3) ? 1 : 0), 0);   // inside how many other pieces' outlines
      const score = covered * 1000 + Math.abs(v) * 2 + Math.abs(uu - 0.55);
      if (!best || score < best.score) best = { x, y, score };
    }
    return best ? [best.x, best.y] : phone.anchor(part, side * 0.55, 0);
  }
  function drawLabels(on) {
    if (!on && !labelsOn) return;
    labelsOn = on;
    const d = leaders.width / W; shelves = []; leaderSegs = [];
    lctx.clearRect(0, 0, leaders.width, leaders.height);
    labels.forEach((l) => l.classList.toggle('on', on));
    if (!on) return;
    const boxes = phone.parts.map((part) => phone.partBox(part));
    const order = boxes.map((b, i) => ({ b, i })).sort((p, q) => (portrait ? p.b.cy - q.b.cy : p.b.cx - q.b.cx));
    const col = stage.classList.contains('is-inv') || G.b >= 0.5 ? 'rgba(236,241,246,.9)' : `rgb(${ink})`;
    lctx.strokeStyle = col; lctx.fillStyle = col; lctx.lineWidth = Math.max(1, d * 0.75);
    const u = grid.u, c = u / 2 + 1;                                      // half a cell clear of every piece
    const placed = [];
    order.forEach(({ b, i }, k) => {
      const el = labels[i], w = labelWidths[i] || 48, ww = grid.ceil(w), side = k % 2 ? 1 : -1;
      const [ax, ay] = anchorFor(i, side, boxes);
      let lx, sy;                                                  // the word's left edge and its shelf, on lines
      if (portrait) {   // pieces stacked down the screen: names left and right
        lx = side < 0 ? Math.max(band.left, grid.floor(b.left - u - ww)) : Math.min(W - band.right - ww, grid.ceil(b.right + u));
        sy = clamp(grid.snap(ay), band.top + u, H - band.bottom);
      } else {          // pieces spread across: names above and below
        lx = clamp(grid.snap(ax - ww / 2), band.left, W - band.right - ww);
        sy = side < 0 ? Math.max(band.top + u, grid.floor(b.top - u)) : Math.min(H - band.bottom, grid.ceil(b.bottom + 1.5 * u));
        // below the piece the leader rises to it: the word stands beside the anchor, so the leader never crosses it
        if (side > 0) { lx = grid.ceil(ax + u); if (lx + ww + u > W - band.right) lx = grid.floor(ax - 2 * u - ww); }
      }
      // the word's ink: from its cap line to its baseline (half a cell above the shelf); clear of every piece's outline
      const touches = (x, y) => { const t0 = y - u / 2 - 0.45 * u, b0 = y - u / 2;
        return phone.parts.some((_, q) => phone.hullNear(q, x - c, t0 - c, x + ww + c, b0 + c))
          || placed.some((q) => x < q.x1 + u && x + ww > q.x0 - u && y - u < q.y + u && y > q.y - 2 * u)
          || leaderSegs.some((s) => segNear(s, x - c, t0 - c, x + ww + c, b0 + c)); };   // and every other name's shelf and leader
      const fits = (x, y) => x >= band.left && x + ww <= W - band.right && y >= band.top + u && y <= H - band.bottom;
      // out a cell at a time, away from the phone; else down or up a cell at a time
      if (touches(lx, sy)) {
        let found = null;
        for (let n = 1; n <= 12 && !found; n++) {
          const cands = portrait ? [[lx + (side < 0 ? -n * u : n * u), sy], [lx, sy + n * u], [lx, sy - n * u]] : [[lx, sy + (side < 0 ? -n * u : n * u)], [lx + n * u, sy], [lx - n * u, sy]];
          for (const [x, y] of cands) if (fits(x, y) && !touches(x, y)) { found = [x, y]; break; }
        }
        if (found) [lx, sy] = found;
      }
      placed.push({ x0: lx, x1: lx + ww, y: sy });
      const ly = sy - u;                                           // its box is half a cell: the baseline half a cell above the shelf
      el.style.transform = `translate(${lx.toFixed(2)}px, ${ly.toFixed(2)}px)`;
      // the leader meets the shelf where it can't cross the word: straight down from under it, or (rising) from the shelf
      // run out a cell past the word's end nearest the anchor
      let sx0 = lx, sx1 = lx + ww, ex;
      if (ay > sy + 1) ex = clamp(grid.snap(ax), sx0, sx1);
      else if (ax >= lx + ww / 2) { sx1 = lx + ww + u; ex = sx1; } else { sx0 = lx - u; ex = sx0; }
      shelves.push({ x0: sx0, x1: sx1, y: sy, name: el.textContent });
      leaderSegs.push({ x1: sx0, y1: sy, x2: sx1, y2: sy, tag: `shelf:${el.textContent}` }, { x1: ex, y1: sy, x2: ax, y2: ay, tag: `leader:${el.textContent}` });
      const S = (v) => Math.round(v * d) + 0.5;
      lctx.beginPath(); lctx.moveTo(S(sx0), S(sy)); lctx.lineTo(S(sx1), S(sy)); lctx.stroke();
      lctx.beginPath(); lctx.moveTo(S(ex), S(sy)); lctx.lineTo(ax * d, ay * d); lctx.stroke();
      lctx.beginPath(); lctx.arc(ax * d, ay * d, 1.6 * d, 0, 7); lctx.fill();
    });
  }

  // ---------- reduced motion: still frames, in normal flow, with the full text ----------
  if (engine.reduced) {
    layout();
    const frame = (alt, cls) => { const f = document.createElement('figure'); f.className = `p1-frame ${cls || ''}`; const img = new Image(); img.alt = alt; f.append(img); return [f, img]; };
    const [f1, img1] = frame("Today's phone as a blue X-ray drawing, its six pieces apart: glass, screen, frame, board, battery, back.", 'p1-frame--blue');
    const [f2, img2] = frame("Today's phone, assembled in real materials on paper; its screen displays the WM.IO capabilities index: web portals, mobile apps, operations systems, workflow automation, and AI slop fixes.");
    const still = (p, lk) => { const ps = pose(p); phone.parts.forEach((pt, i) => { pt.e = ps.explodeEach[i]; }); phone.set(ps); phone.looks(lk); return phone.snapshot(); };
    const shoot2 = () => { img2.src = still(2.45, { xray: 1, ground: 1, built: 1, real: 1 }); };
    const shoot = () => {
      img1.src = still(1.3, { xray: 1, ground: 0, built: 0, real: 0 });
      shoot2();
    };
    shoot();
    // 8 Dec (phones/shadows.js): the finished phone's shadow is a baked picture now, in a moment after this code and not
    // at once as its canvas was. The second still, shot above without it, takes its place in the page (the layout below
    // measures it) but is not shown: once the picture is in it is shot again, and shown when that still has loaded (an
    // <img> can paint its old picture until the new one is in; while one is pending, complete is false)
    img2.style.visibility = 'hidden';
    phone.shadowIn.then(([ok]) => {
      const show = () => { if (!img2.complete) return; img2.style.visibility = ''; img2.removeEventListener('load', show); img2.removeEventListener('error', show); };
      if (!ok) { img2.style.visibility = ''; return; }
      img2.addEventListener('load', show); img2.addEventListener('error', show);
      try { shoot2(); } catch (e) { img2.style.visibility = ''; }
    });
    phone.ready.then(shoot);
    phone.gl.onRedraw(shoot);   // a lost WebGL context, restored: the two stills made again (engine/glloss.js)
    sec.classList.add('is-static'); weEl.classList.add('is-static'); stage.classList.remove('is-inv');
    [plateFig, credit].forEach((el) => { el.removeAttribute('style'); });
    [flyYou, flyWe].forEach((f) => { if (f) f.style.display = 'none'; });
    if (railIdx) railIdx.textContent = `0${steps.length} / 0${steps.length}`;
    const list = document.createElement('p'); list.className = 'p1-frame__names mono'; list.textContent = NAMES.slice().reverse().join(' · ');
    f1.prepend(T.s1); f1.append(list);
    kinWords.forEach((w) => w.classList.add('on'));
    stage.append(T.s0, plateFig, credit, f1, T.kin, f2, T.s2, T.task, weEl);   // reading order
    // the corridor's frames, still: each blueprint with its line (frame 4 also shows the real phones, if the
    // local-only still is there); all reduced-motion figures stay at full opacity: 1
    const hallList = () => {
      const list = document.createElement('div'); list.className = 'p1-hall';
      // round 7: the line that opens the hallway, then (hallway pass 1) the dressed hall, still, every frame open, then the
      // four drawings with their captions
      list.insertAdjacentHTML('afterbegin', openingHTML().replace('dive__open', 'dive__open p1-hall__open'));
      const hall = document.createElement('figure'); hall.className = 'p1-hall__f p1-hall__still';
      const himg = new Image(); himg.alt = 'The hallway, dressed: dark walls, a light strip down the ceiling, a spotlight over each of four drawings open on their hinges, and a shut door at the end.';
      hall.append(himg); list.querySelector('.p1-hall__open').after(hall);
      requestAnimationFrame(() => { const w = Math.round(list.getBoundingClientRect().width) || 320, h = Math.round(Math.min(innerHeight * 0.75, w * 1.25));
        himg.width = w; himg.height = h;
        // frame 4 still: the twin real phones standing out of their frame, front on, no turn (local files only;
        // without them its blueprint stays)
        dive.still(w, h, { u: grid.u }).then((url) => { himg.src = url; return dive.frameStill(FRAMES.length - 1, w, Math.round(w * 1.45), { u: grid.u }); })
          .then((r) => { if (!r) return; const d4 = list.querySelectorAll('.p1-hall__d')[FRAMES.length - 1]; if (!d4) return;
            const img = new Image(); img.className = 'p1-hall__real'; img.alt = 'Client View and Owner View concept apps running on the twin 3D iPhone and Android phones stepping out of their frame.'; img.width = Math.round(r.w); img.height = Math.round(r.h); img.src = r.url;
            d4.replaceWith(img); })
          .catch((e) => console.warn('[page 01] hall still', e)); });
      FRAMES.forEach((F) => {
        const fig = document.createElement('figure'); fig.className = 'p1-hall__f';
        fig.innerHTML = `<div class="p1-hall__d" role="img" aria-label="${F.alt}">${toSVG(F.draw, { pad: Math.round(F.draw.w * MOUNT) })}</div><figcaption>${captionHTML(F)}</figcaption>`;
        list.append(fig);
      });
      // beat 1 with reduced motion: still of the lock's face (stays at opacity: 1)
      let lockStillDone; const lockStill = new Promise((r) => { lockStillDone = r; });
      const lockF = document.createElement('figure'); lockF.className = 'p1-hall__lock';
      const limg = new Image(); limg.alt = "The door's brushed brass lock, close up: its face fills the frame, the keyway at its foot.";
      lockF.append(limg); list.append(lockF);
      requestAnimationFrame(() => {
        const w = Math.round(list.getBoundingClientRect().width) || 320, h = Math.round(Math.min(innerHeight * 0.75, w * 1.25));
        limg.width = w; limg.height = h;
        lockStillDone(dive.faceStill(w, h, { u: grid.u }).then((url) => { if (url) limg.src = url; else lockF.remove(); }).catch((e) => console.warn('[page 01] lock still', e)));
      });
      // beat 2 with reduced motion: still of the room of locks with its headline
      const roomF = document.createElement('figure'); roomF.className = 'p1-hall__room';
      roomF.insertAdjacentHTML('afterbegin', roomHeadHTML());
      const rimg = new Image(); rimg.alt = 'Out of the keyhole, a room of brushed brass locks in every direction around the one in the middle.';
      roomF.append(rimg); list.append(roomF);
      requestAnimationFrame(() => {
        const w = Math.round(list.getBoundingClientRect().width) || 320, h = Math.round(Math.min(innerHeight * 0.75, w * 1.25));
        rimg.width = w; rimg.height = h;
        // (after the face's still: both lay the same hallway out at the figure's size, one at a time)
        lockStill.then(() => dive.roomStill(w, h, { u: grid.u })).then((url) => { if (url) rimg.src = url; else roomF.remove(); }).catch((e) => console.warn('[page 01] room still', e));
      });
      // beat 3 with reduced motion: still of the mechanism stripped and reassembled, with breakdown caption
      const oneF = document.createElement('figure'); oneF.className = 'p1-hall__one';
      oneF.insertAdjacentHTML('afterbegin', breakdownHTML());
      const oimg = new Image(); oimg.alt = 'One brushed brass lock mechanism, stripped to working parts and reassembled on Anodized Carbon.';
      oneF.append(oimg); list.append(oneF);
      requestAnimationFrame(() => {
        const w = Math.round(list.getBoundingClientRect().width) || 320, h = Math.round(Math.min(innerHeight * 0.75, w * 1.25));
        oimg.width = w; oimg.height = h;
        lockStill.then(() => dive.oneStill(w, h, { u: grid.u })).then((url) => { if (url) oimg.src = url; else oneF.remove(); }).catch((e) => console.warn('[page 01] one-lock still', e));
      });
      // beat 4 with reduced motion: the three inspection looks as stills in order
      const LOOK_ALT = { x: 'The mechanism in X-ray cutaway on Anodized Carbon: every internal part visible, five friction points marked.',
        m: 'The same mechanism in matte inked cutaway: the same five points rebuilt with tighter tolerances.', b: 'The same mechanism rebuilt in brushed brass and machined steel.' };
      const looks = ['x', 'm', 'b'].map((k) => {
        const f = document.createElement('figure'); f.className = 'p1-hall__look'; f.insertAdjacentHTML('afterbegin', lookHTML(k));
        const pic = document.createElement('div'); pic.className = 'p1-hall__pic'; const img = new Image(); img.alt = LOOK_ALT[k]; pic.append(img); f.append(pic); list.append(f);
        return { k, f, pic, img };
      });
      // beat 5 with reduced motion: still of the finished brushed brass lock after key turn
      const lockedF = document.createElement('figure'); lockedF.className = 'p1-hall__locked'; lockedF.insertAdjacentHTML('afterbegin', lockedHTML());
      const lkimg = new Image(); lkimg.alt = 'The finished brushed brass lock after the key turns cleanly.';
      lockedF.append(lkimg); list.append(lockedF);
      requestAnimationFrame(() => {
        const w = Math.round(list.getBoundingClientRect().width) || 320, h = Math.round(Math.min(innerHeight * 0.75, w * 1.25));
        // (one at a time, after the face's still: each lays the same hallway out at the figure's size)
        let chain = lockStill;
        looks.forEach(({ k, f, pic, img }) => {
          img.width = w; img.height = h;
          chain = chain.then(() => dive.lookStill(k, w, h, { u: grid.u })).then((r) => {
            if (!r) { f.remove(); return; }
            img.src = r.url;
            r.labels.forEach((l) => pic.insertAdjacentHTML('beforeend', spotHTML(k, l.i, `left:${l.x}px;top:${l.top}px;width:${l.w}px`)));
            pic.querySelectorAll('.dive__spot').forEach((el, j) => el.classList.toggle('is-l', r.labels[j].left));
          }).catch((e) => console.warn('[page 01] look still', k, e));
        });
        lkimg.width = w; lkimg.height = h;
        chain.then(() => dive.lockedStill(w, h, { u: grid.u })).then((url) => { if (url) lkimg.src = url; else lockedF.remove(); }).catch((e) => console.warn('[page 01] locked still', e));
      });
      weEl.after(list);
      // page 2 starts at the hallway's still figures
      mark2.style.top = `${list.getBoundingClientRect().top - sec.getBoundingClientRect().top}px`;
      // and page 3 at the lock's face (beat 1's still)
      if (mark3) mark3.style.top = `${lockF.getBoundingClientRect().top - sec.getBoundingClientRect().top}px`;
    };
    hallList();
    Object.values(T).forEach((t) => t.classList.add('on'));
    [canvas, morphSvg, leaders, labelsEl, blue].forEach((el) => { el.hidden = true; });
    diveEl.hidden = true; diveTop.hidden = true;
    return { length: () => sec.offsetHeight / innerHeight };
  }

  // the corridor is drawn (aria-hidden); readers get its four frames as a list, in reading order after the last line
  { const l = document.createElement('div'); l.className = 'sr-only'; l.innerHTML = `<p>${OPENING_TXT} Down the hallway, four architectural plates, then a door with a lock:</p><ol>${FRAMES.map((f) => `<li>${f.caption} ${f.fig}. ${f.story} ${f.alt}</li>`).join('')}</ol><h2>The lock</h2><p>${SECURITY_WORDS.sr}</p>`; stage.append(l); }

  // ---------- live: desktop pointer-reactive specular tilt (Page 1 3D phone & Beat 5 brass lock) ----------
  live.onChange((t) => { phone.tilt(t.yaw, t.pitch); if (phoneSeen) phone.render(); });
  lockLive.onChange((t) => { dive.setLockTilt(t.yaw, t.pitch); });

  // ---------- scroll (round 8: held scenes, no snap). The page renders from a lagged position that follows the real
  // scroll smoothly (an exponential follow, about 0.1 s), so the scenes are scrubbed, never timed, and nothing jumps when
  // the thumb lets go. A jump of more than two screens (a link, the hyperdrive) is taken at once. ----------
  await breathe();   // 10 Dec (the start-up split): the phone has its light; a frame before page 1's first layout
  layout();
  phone.warm();
  const { ScrollTrigger } = engine;
  const TAU = 0.1;
  let target = 0, lagRaf = 0, lastT = 0;
  function chase(now) {
    lagRaf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000)); lastT = now;
    const d = target - P;
    const p = Math.abs(d) > 2 || Math.abs(d) < 2e-4 ? target : P + d * (1 - Math.exp(-dt / TAU));
    P = p; render(p);
    if (p !== target) lagRaf = requestAnimationFrame(chase);
  }
  function setTarget(p) { target = p; if (!lagRaf && p !== P) { lastT = performance.now(); lagRaf = requestAnimationFrame(chase); } }
  // the pages' marks: page 2 where the hallway starts; page 3 (28 Nov) where its beat 1 starts, the walk's end at the door
  const placeMark = (s) => { mark2.style.top = `${((s.end - s.start) * R.dive[0] / SCROLL).toFixed(1)}px`; if (mark3) mark3.style.top = `${((s.end - s.start) * STOPS.DOOR / SCROLL).toFixed(1)}px`; };
  // the section's height follows beat 1's length (layoutDive): when it moves, every trigger measures again (once)
  function refreshIfMoved() { if (!heightMoved) return; heightMoved = false; requestAnimationFrame(() => ScrollTrigger.refresh()); }
  const st = ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => setTarget(s.progress * SCROLL),
    onRefresh: (s) => { lastDiveKey = ''; layout(); cancelAnimationFrame(lagRaf); lagRaf = 0; target = P = s.progress * SCROLL; render(P); placeMark(s); refreshIfMoved(); },
  });
  render(0); placeMark(st); refreshIfMoved();   // (the first layout set the section's height: every trigger measures it once)
  const again = () => { lastDiveKey = ''; layout(); cancelAnimationFrame(lagRaf); lagRaf = 0; target = P = st.progress * SCROLL; render(P); placeMark(st); refreshIfMoved(); };
  // first paints of the dashed hairlines (Bell's outlines) and the corridor's sheets cost ~120 ms once on the GPU: they
  // happen right after the page opens, at 1% opacity, not mid-scroll
  let warmed = false;
  const warm = () => {
    if (warmed || !morph.ready || document.documentElement.dataset.phase !== 'ready' || P >= R.draw[0]) return; warmed = true;
    morph.warm();
    dive.load().then(() => {
      if (P >= R.we[0]) return;
      // every frame drawn whole once, then three depths over three frames, so it all reaches the GPU now, not mid-dive
      // pass 3b: first one painted frame of the opening line, fully on (its frosted backing's backdrop blur cost a 130-150 ms
      // frame the first time it was drawn, on the first walk in: found in real Chrome, no script in that frame)
      diveEl.style.opacity = '0.01'; diveEl.classList.add('on'); diveTop.style.opacity = '0.01'; diveTop.classList.add('on', 'is-warm'); dive.render(0.6 / DIVE);
      requestAnimationFrame(() => { diveTop.classList.remove('is-warm'); dive.warm(1.89 / DIVE); requestAnimationFrame(() => { dive.render(2.97 / DIVE); requestAnimationFrame(() => { dive.render(4.05 / DIVE); requestAnimationFrame(() => requestAnimationFrame(() => {
        diveEl.style.opacity = ''; diveEl.classList.remove('on'); diveTop.style.opacity = ''; diveTop.classList.remove('on'); render(P); })); }); }); });
    });
  };
  // 28 Nov (the arrival waits until the page is ready): page 1's layout once Bell's paths are in, and the phone's warm-up
  // (its HDRI's PMREM inside phone.ready, then every look's shaders compiled), wait for the quiet gate: the arrival's
  // hold covers them, or, if the hold ran out first, its end state. The hold waits for window.__wm.warm (enter.js).
  morph.load('media/plates/bell-us186787-paths.json').then(() => quiet()).then(() => { again(); warm(); }).catch((e) => console.warn('[page 01] paths', e));
  engine.on('opening:done', () => requestAnimationFrame(warm));
  window.__wm.warm = phone.ready.then(() => quiet()).then(() => { phone.warm(); if (phoneSeen) phone.render(); })   // the dressed materials compile now, not on their first frame
    .catch((e) => console.warn('[page 01] warm-up', e)).then(() => { window.__wm.warmed = performance.now(); });
  addEventListener('resize', () => { if (isTouch() && innerWidth === lastW) return; lastW = innerWidth; again(); });
  engine.on('theme', again);
  document.fonts?.ready.then(() => {
    gears?.invalidateSprites();
    phone.refreshScreen(LIGHT.ink, LIGHT.paper, LIGHT.graphite, true);
    again();
  });
  grid.onChange(() => requestAnimationFrame(again));

  // for tests
  window.__p1 = { phone, morph, stops: STOPS, get scroll() { return SCROLL; }, pushLen: () => pushLen, R, yAt: (p) => st.start + (st.end - st.start) * p / SCROLL,
    hall: () => ({ holdAt, show: SHOW, len: HALL }), look: () => ({ ...look, canvas: +(canvas.style.opacity || 0) }),
    // pass 3b: render the story at p at once (no scroll, no lag), for the continuity check (tools/stagechrome.py)
    at: (p) => { cancelAnimationFrame(lagRaf); lagRaf = 0; target = P = p; render(p); return diveNow ? { t: diveNow.t, show: diveNow.show, phones: diveNow.phones, f4: diveNow.info?.[FRAMES.length - 1] ? { swing: diveNow.info[FRAMES.length - 1].swing, drawn: diveNow.info[FRAMES.length - 1].drawn } : null, dress: diveNow.dress, lights: diveNow.lights } : null; },
    box: () => phone.screenBox(), band: () => band, plate: () => plateRect, P: () => P, top: () => sec.offsetTop, settled: () => !lagRaf && Math.abs(target - P) < 1e-4,
    leaders: () => leaderSegs, drum: () => drum.i, drumA: () => drum.a, gears: () => gears ? gears.state() : null, gearsIdle: () => gears ? gears.isIdle() : true, drumMetrics: () => verbMetrics, drumLayout: () => drumMeta, calipers: () => calState, grid: () => gridLines, shelves: () => shelves, imgRect: () => imgRect, bellLines: () => bellLines, ground: () => G.b, live, lockLive, dive: () => diveNow, diveApi: dive, morphOn: () => morphState.alpha > 0.001, morphT: () => morphState.t };
  // for the type check (TYPE_RULES.md): page 1's drawn lines and shapes that are not in the DOM (the 3D phone's pieces as
  // their outlines, the names' shelves and leaders) and the hallway's (dive.js)
  window.__drawn = () => {
    const D = { lines: [], shapes: [], texts: [] };
    if (!canvas.classList.contains('is-off') && P >= R.xray[0] && P < R.s2[1]) phone.parts.forEach((pt, k) => {
      const h = phone.partHull(k); h.forEach((a, j) => { const b = h[(j + 1) % h.length]; D.lines.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], tag: `phoneA:${pt.name}` }); });
    });
    if (inR(P, R.s1)) leaderSegs.forEach((s) => D.lines.push(s));
    // the hallway only while page 1's stage is pinned on screen (after it, page 3 covers it and it scrolls away)
    if (diveTop.classList.contains('on') && sec.getBoundingClientRect().bottom >= innerHeight - 1) { const dd = dive.drawn(); D.lines.push(...dd.lines); D.shapes.push(...dd.shapes); D.texts.push(...dd.texts); }
    return D;
  };
  return { length: () => sec.offsetHeight / innerHeight };
}
