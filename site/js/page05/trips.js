// Page 5 — The build: 3D Extruded Obsidian-Glass Monolith (4-beat scroll choreography).
// Beat 1 (01 Blueprint plane): Tilted Prussian CAD plinth flush on Warm Paper (Layer 0 only).
// Beat 2 (02 Physical extrusion): Continuous Z-axis extrusion into 4 hovering planes + corner Z-pins + projected shadows.
// Beat 3 (03 Private AI lens): Inspection angle spotlighting floating Smoked-Glass Lens & interactive Brushed Brass trigger.
// Beat 4 (04 Magnetic lamination): Flush compression to upright obsidian monolith, one-shot specular sweep, & desktop pointer tilt (0 idle rAF).
// Performance discipline: ZERO getBoundingClientRect() / layout reads during scroll, rAF, or pointermove; GPU transforms & opacity only.
import { grid } from '../engine/grid.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease2 = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

export const ROOM = 1.2;
export const LEN5 = 4 * ROOM; // 4.8 scroll screens of scrubbed 3D choreography

const BEAT_STOPS = [0.25, 1.85, 3.10, 4.45];

export function initTrips(engine) {
  const sec = document.getElementById('page-05');
  if (!sec) return null;

  const reduced = engine.reduced;
  const stage = sec.querySelector('.t5__stage');
  const rig = sec.querySelector('.t5m__rig');
  const tiltEl = sec.querySelector('.t5m__tilt');
  const groundShadow = sec.querySelector('.t5m__ground-shadow');
  const layer0 = sec.querySelector('.t5m__layer--0');
  const layer1 = sec.querySelector('.t5m__layer--1');
  const layer2 = sec.querySelector('.t5m__layer--2');
  const layer3 = sec.querySelector('.t5m__layer--3');
  const pins = [...sec.querySelectorAll('.t5m__pin')];
  const ztag = sec.querySelector('.t5m__ztag');
  const cast1 = sec.querySelector('.t5m__cast--1');
  const cast2 = sec.querySelector('.t5m__cast--2');
  const cast3 = sec.querySelector('.t5m__cast--3');
  const sweepEl = sec.querySelector('.t5m__sweep');
  const glintEl = sec.querySelector('.t5m__pointer-glint');

  const steps = [...sec.querySelectorAll('.t5__step')];
  const heads = [...sec.querySelectorAll('.t5__head')];

  // Interactive controls & live-synced state nodes
  const modeBtns = [...sec.querySelectorAll('[data-console-mode]')];
  const approveBtns = [...sec.querySelectorAll('.js-approve-toggle')];
  const resetBtn = sec.querySelector('.js-approve-reset');
  const aiBtnLbl = sec.querySelector('.js-ai-btn-lbl');
  const aiStatus = sec.querySelector('.js-ai-status');

  const consoleEyebrow = sec.querySelector('.js-console-eyebrow');
  const heroVal = sec.querySelector('.js-hero-val');
  const metricA = sec.querySelector('.js-metric-a');
  const metricALbl = sec.querySelector('.js-metric-a-lbl');
  const metricB = sec.querySelector('.js-metric-b');
  const metricBLbl = sec.querySelector('.js-metric-b-lbl');
  const chartLabel = sec.querySelector('.js-chart-label');
  const chartDelta = sec.querySelector('.js-chart-delta');
  const footStatus = sec.querySelector('.js-foot-status');

  // ---------- live console state (OWNER / CLIENT + #4083 dispatch) ----------
  let mode = 'owner';
  let approved = false;
  let pulseTimer = 0;

  function renderConsoleState() {
    if (layer2) {
      layer2.dataset.mode = mode;
      layer2.classList.toggle('is-approved', approved);
    }

    modeBtns.forEach((btn) => {
      const on = btn.dataset.consoleMode === mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    approveBtns.forEach((btn) => {
      btn.classList.toggle('is-approved', approved);
      btn.setAttribute('aria-pressed', approved ? 'true' : 'false');
    });
    if (aiBtnLbl) aiBtnLbl.textContent = approved ? 'Dispatched · #4083' : 'Approve & dispatch';
    if (aiStatus) aiStatus.textContent = approved ? 'Live in ledger · #4083' : 'Ready for sign-off';
    if (resetBtn) resetBtn.hidden = !approved;

    if (mode === 'owner') {
      if (consoleEyebrow) consoleEyebrow.textContent = approved ? 'Dispatched · #4083 verified live' : 'Live executive ledger · Today';
      if (heroVal) heroVal.textContent = approved ? '€21,540' : '€18,420';
      if (metricA) metricA.textContent = '38.4%';
      if (metricALbl) metricALbl.textContent = 'Margin';
      if (metricB) metricB.textContent = approved ? '2' : '3';
      if (metricBLbl) metricBLbl.textContent = 'Pending';
      if (chartLabel) chartLabel.textContent = 'Settlement velocity · 24H';
      if (chartDelta) chartDelta.textContent = approved ? '+28.4% vs 30d' : '+14.2% vs 30d';
      if (footStatus) footStatus.textContent = approved ? 'BATCH #4083 DISPATCHED · 12MS SYNC' : '12MS LOCAL SYNC · ZERO TEMPLATE';
    } else {
      if (consoleEyebrow) consoleEyebrow.textContent = approved ? 'New dispatch queued · #4083 live' : 'Active client dispatch · Net 30';
      if (heroVal) heroVal.textContent = 'ORDER #4082';
      if (metricA) metricA.textContent = '€2,900.00';
      if (metricALbl) metricALbl.textContent = approved ? '+#4083 €3,120' : 'Verified total';
      if (metricB) metricB.textContent = 'In transit';
      if (metricBLbl) metricBLbl.textContent = approved ? '2 active' : '14:00–16:00';
      if (chartLabel) chartLabel.textContent = 'Fulfillment SLA · 30D';
      if (chartDelta) chartDelta.textContent = approved ? '#4083 confirmed' : '100% on time';
      if (footStatus) footStatus.textContent = approved ? 'ORDER #4083 QUEUED · NET 30' : 'CLIENT PORTAL · LIVE DISPATCH';
    }
  }

  function triggerBrassPulse() {
    if (!layer2 || reduced) return;
    layer2.classList.remove('is-pulsing');
    if (pulseTimer) clearTimeout(pulseTimer);
    requestAnimationFrame(() => {
      layer2.classList.add('is-pulsing');
      pulseTimer = setTimeout(() => {
        layer2.classList.remove('is-pulsing');
        pulseTimer = 0;
      }, 720);
    });
  }

  function setApproved(next) {
    const val = Boolean(next);
    const changed = val !== approved;
    approved = val;
    renderConsoleState();
    if (changed && approved) triggerBrassPulse();
  }

  function setMode(next) {
    if (next !== 'owner' && next !== 'client') return;
    mode = next;
    renderConsoleState();
  }

  approveBtns.forEach((btn) => {
    btn.addEventListener('click', () => setApproved(!approved));
  });
  resetBtn?.addEventListener('click', () => setApproved(false));
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.consoleMode));
  });

  // Top progress rail jump links
  steps.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = +(btn.dataset.beatJump || 0);
      const stop = BEAT_STOPS[clamp(idx, 0, BEAT_STOPS.length - 1)];
      if (!reduced) {
        engine.scrollTo(secTopDoc + stop * vh, { duration: 0.9 });
      }
    });
  });

  // ---------- cached layout bounds (measured ONLY on init/resize/refresh, NEVER in scroll or rAF) ----------
  let secTopDoc = 0;
  let secHDoc = 0;
  let vh = innerHeight || 800;
  let vw = innerWidth || 1440;
  let isDesktop = vw >= 1024;
  const fineMq = matchMedia?.('(hover: hover) and (pointer: fine)');
  let isFinePointer = Boolean(fineMq?.matches);

  function syncSecBounds() {
    let y = 0;
    for (let n = sec; n; n = n.offsetParent) y += n.offsetTop;
    secTopDoc = y;
    secHDoc = sec.offsetHeight;
    vh = innerHeight || 800;
    vw = innerWidth || 1440;
  }

  function layout() {
    vw = innerWidth || 1440;
    vh = innerHeight || 800;
    isDesktop = vw >= 1024;
    isFinePointer = Boolean(fineMq?.matches);

    const H = stage?.clientHeight || vh;
    const stripEl = document.getElementById('strip');
    const stripH = stripEl ? stripEl.offsetHeight : 44;
    const tbEl = document.querySelector('.titleblock');
    const tb = tbEl ? tbEl.getBoundingClientRect() : null;

    const topPad = Math.ceil(stripH) + (isDesktop ? 16 : 10);
    let bottomPad = isDesktop ? 184 : 64;

    if (vw <= 768) {
      // Mobile single-row architectural footer bar (46px + safe-area): keep >= 18px clear above it
      const tbH = tb && tb.height > 20 ? tb.height : 46;
      bottomPad = Math.max(64, Math.ceil(tbH) + 18);
    } else if (tb && tb.height > 20 && tb.top > H * 0.5 && tb.top < H) {
      // Tablet & Desktop titleblock: keep >= 16px clear above titleblock top edge
      bottomPad = Math.max(24, Math.ceil(H - tb.top) + 16);
    }

    sec.style.setProperty('--t5-top', `${topPad}px`);
    sec.style.setProperty('--t5-bottom', `${bottomPad}px`);

    if (ztag) ztag.textContent = isDesktop ? 'Z-EXTRUDE · +104 MM' : 'Z-EXTRUDE · +66 MM';
    syncSecBounds();
  }

  // ---------- Beat 4 Desktop Pointer Specular Tilt (ZERO idle rAF burn) ----------
  let tiltRaf = 0;
  let tiltLastNow = 0;
  let lastPointerAt = 0;
  let pointerInside = false;
  let beat4Settled = false;

  let curRx = 0, curRy = 0, curGx = 0, curGy = 0, curGop = 0;
  let tgtRx = 0, tgtRy = 0, tgtGx = 0, tgtGy = 0, tgtGop = 0;
  let lastTiltTf = '';
  let lastGlintTf = '';
  let lastGlintOp = '';

  function writeTilt(rx, ry, gx, gy, gop) {
    if (tiltEl) {
      const tf = (rx === 0 && ry === 0)
        ? 'rotateX(0deg) rotateY(0deg)'
        : `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      if (tf !== lastTiltTf) {
        lastTiltTf = tf;
        tiltEl.style.transform = tf;
      }
    }
    if (glintEl) {
      const op = gop.toFixed(3);
      if (op !== lastGlintOp) {
        lastGlintOp = op;
        glintEl.style.opacity = op;
      }
      if (op !== '0.000') {
        const gtf = `translate3d(${(20 + gx).toFixed(1)}%, ${gy.toFixed(1)}%, 0)`;
        if (gtf !== lastGlintTf) {
          lastGlintTf = gtf;
          glintEl.style.transform = gtf;
        }
      }
    }
  }

  function tiltFrame(now) {
    tiltRaf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - tiltLastNow) / 1000));
    tiltLastNow = now;

    // Decay smoothly to rest once pointer stops moving (~140ms), leaves, or Beat 4 ends
    const idle = !pointerInside || !beat4Settled || !inView || (now - lastPointerAt > 140);
    const goalRx = idle ? 0 : tgtRx;
    const goalRy = idle ? 0 : tgtRy;
    const goalGx = idle ? 0 : tgtGx;
    const goalGy = idle ? 0 : tgtGy;
    const goalGop = idle ? 0 : tgtGop;

    const k = 1 - Math.exp(-dt / 0.08);
    curRx += (goalRx - curRx) * k;
    curRy += (goalRy - curRy) * k;
    curGx += (goalGx - curGx) * k;
    curGy += (goalGy - curGy) * k;
    curGop += (goalGop - curGop) * k;

    const atRest = idle
      && Math.abs(curRx) < 0.02
      && Math.abs(curRy) < 0.02
      && Math.abs(curGop) < 0.008;

    if (atRest) {
      curRx = 0; curRy = 0; curGx = 0; curGy = 0; curGop = 0;
      writeTilt(0, 0, 0, 0, 0);
      return; // Stop rAF completely — 0 idle GPU burn
    }

    writeTilt(curRx, curRy, curGx, curGy, curGop);
    tiltRaf = requestAnimationFrame(tiltFrame);
  }

  function kickTilt() {
    if (!tiltRaf) {
      tiltLastNow = performance.now();
      tiltRaf = requestAnimationFrame(tiltFrame);
    }
  }

  function onPointerMove(e) {
    if (reduced || !isFinePointer || !isDesktop || !beat4Settled || !inView) return;
    pointerInside = true;
    lastPointerAt = performance.now();
    // Normalized against cached viewport dimensions (ZERO getBoundingClientRect)
    const nx = clamp((e.clientX / (vw || 1440) - 0.5) * 2, -1, 1);
    const ny = clamp((e.clientY / (vh || 900) - 0.5) * 2, -1, 1);
    tgtRy = nx * 4.0;
    tgtRx = -ny * 4.0;
    tgtGx = nx * 28;
    tgtGy = ny * 18;
    tgtGop = 0.85;
    kickTilt();
  }

  function onPointerLeave() {
    pointerInside = false;
    if (curRx !== 0 || curRy !== 0 || curGop !== 0) kickTilt();
  }

  if (!reduced && stage) {
    stage.addEventListener('pointermove', onPointerMove, { passive: true });
    stage.addEventListener('pointerleave', onPointerLeave, { passive: true });
  }

  // ---------- GPU-composited scroll choreography with strict dirty-checking ----------
  let target = 0;
  let S = 0;
  let raf = 0;
  let lastNow = 0;
  let inView = true;

  let lastBeat = -1;
  let sweepFired = false;
  let lastRigTf = '';
  let lastShadowTf = '';
  let lastShadowOp = '';
  let lastL0Op = '';
  let lastL1Tf = '', lastL1Op = '';
  let lastL2Tf = '', lastL2Op = '', lastL2On = null;
  let lastL3Tf = '', lastL3Op = '', lastL3On = null, lastL3Spot = null, lastL3Lam = null;
  let lastPinTf = '', lastPinOp = '';
  let lastZtagOp = '', lastZtagTf = '';
  let lastC1Tf = '', lastC1Op = '';
  let lastC2Tf = '', lastC2Op = '';
  let lastC3Tf = '', lastC3Op = '';
  const lastStepP = steps.map(() => '');

  function paint() {
    if (reduced) return;
    if (!inView) { S = target; return; }

    // 1. Active beat index & editorial caption crossfade
    const beat = S < 1.15 ? 0 : S < 2.38 ? 1 : S < 3.56 ? 2 : 3;
    if (beat !== lastBeat) {
      lastBeat = beat;
      heads.forEach((h, i) => h.classList.toggle('is-on', i === beat));
      steps.forEach((st, i) => {
        st.classList.toggle('is-active', i === beat);
        st.classList.toggle('is-done', i < beat);
        st.setAttribute('aria-selected', i === beat ? 'true' : 'false');
      });
    }

    // 2. Top progress rail fill (GPU transform: scaleX via --p)
    for (let i = 0; i < steps.length; i++) {
      const p = span(S, i * ROOM, (i + 1) * ROOM).toFixed(3);
      if (p !== lastStepP[i]) {
        lastStepP[i] = p;
        steps[i].style.setProperty('--p', p);
      }
    }

    // 3. Continuous 4-beat physical transition curves
    const p12 = ease2(span(S, 0.82, 1.56)); // Beat 1 -> Beat 2: Physical extrusion
    const p23 = ease2(span(S, 2.22, 2.84)); // Beat 2 -> Beat 3: Private AI lens spotlight
    const lam = ease2(span(S, 3.42, 4.08)); // Beat 3 -> Beat 4: Magnetic lamination

    const zFac = p12 * (1 - lam);

    // Monolith 3D orientation & scale calibrated for Desktop (1440x900) vs Mobile (390x844)
    let rx, rz, ty, sc;
    if (isDesktop) {
      rx = lerp(lerp(lerp(50, 44, p12), 28, p23), 6, lam);
      rz = lerp(lerp(lerp(-14, -12, p12), -6, p23), 0, lam);
      ty = lerp(lerp(lerp(12, 26, p12), 18, p23), 0, lam);
      sc = lerp(lerp(lerp(0.94, 0.95, p12), 0.99, p23), 1.02, lam);
    } else {
      rx = lerp(lerp(lerp(44, 40, p12), 20, p23), 4, lam);
      rz = lerp(lerp(lerp(-10, -9, p12), -4, p23), 0, lam);
      ty = lerp(lerp(lerp(10, 20, p12), 10, p23), 0, lam);
      sc = lerp(lerp(lerp(0.84, 0.85, p12), 0.94, p23), 1.0, lam);
    }

    const rigTf = `translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale3d(${sc.toFixed(3)}, ${sc.toFixed(3)}, 1)`;
    if (rig && rigTf !== lastRigTf) {
      lastRigTf = rigTf;
      rig.style.transform = rigTf;
    }

    // Ground contact shadow (deepens & spreads under extruded obsidian mass, settles clean when laminated)
    const shOp = lerp(0.14, lerp(0.84, 0.72, lam), p12).toFixed(3);
    const shY = lerp(6, lerp(16, 4, lam), p12).toFixed(1);
    const shSc = lerp(0.94, lerp(0.99, 0.98, lam), p12).toFixed(3);
    const shTf = `translate3d(0, ${shY}px, -2px) scale3d(${shSc}, ${shSc}, 1)`;
    if (groundShadow) {
      if (shOp !== lastShadowOp) { lastShadowOp = shOp; groundShadow.style.opacity = shOp; }
      if (shTf !== lastShadowTf) { lastShadowTf = shTf; groundShadow.style.transform = shTf; }
    }

    // Layer 0 (Blueprint CAD Plinth): 100% crisp in Beats 1–3, fades completely behind laminated monolith in Beat 4
    const l0Op = clamp(1 - lam * 1.35, 0, 1).toFixed(3);
    if (layer0 && l0Op !== lastL0Op) {
      lastL0Op = l0Op;
      layer0.style.opacity = l0Op;
    }

    // Z-axis heights (Desktop: 0 / +26 / +64 / +104px; Mobile: 0 / +16 / +40 / +66px)
    const z1Max = isDesktop ? 26 : 16;
    const z2Max = isDesktop ? 64 : 40;
    const z3Max = isDesktop ? 104 : 66;

    // Tiny laminated sub-pixel Z offsets prevent GPU Z-fighting when locked flush in Beat 4
    const z1 = 0.5 + z1Max * zFac;
    const z2 = 1.0 + z2Max * zFac;
    const z3 = 1.5 + z3Max * zFac;

    // Layer 1 (Machined Obsidian Chassis)
    const l1Op = clamp(span(S, 0.80, 1.12), 0, 1).toFixed(3);
    const l1Tf = `translate3d(0, 0, ${z1.toFixed(2)}px)`;
    if (layer1) {
      if (l1Op !== lastL1Op) { lastL1Op = l1Op; layer1.style.opacity = l1Op; }
      if (l1Tf !== lastL1Tf) { lastL1Tf = l1Tf; layer1.style.transform = l1Tf; }
    }

    // Layer 2 (Quiet Flagship Interface Plane)
    const l2Op = clamp(span(S, 0.96, 1.32), 0, 1).toFixed(3);
    const l2Tf = `translate3d(0, 0, ${z2.toFixed(2)}px)`;
    const l2On = S >= 1.25;
    if (layer2) {
      if (l2Op !== lastL2Op) { lastL2Op = l2Op; layer2.style.opacity = l2Op; }
      if (l2Tf !== lastL2Tf) { lastL2Tf = l2Tf; layer2.style.transform = l2Tf; }
      if (l2On !== lastL2On) { lastL2On = l2On; layer2.classList.toggle('is-interactive', l2On); }
    }

    // Layer 3 (Floating Smoked-Glass AI Lens & Brass Trigger)
    const l3Op = clamp(span(S, 1.12, 1.48), 0, 1).toFixed(3);
    const l3Tf = `translate3d(0, 0, ${z3.toFixed(2)}px)`;
    const l3On = S >= 1.40;
    const l3Spot = p23 > 0.5 && lam < 0.35;
    const l3Lam = lam > 0.82;
    if (layer3) {
      if (l3Op !== lastL3Op) { lastL3Op = l3Op; layer3.style.opacity = l3Op; }
      if (l3Tf !== lastL3Tf) { lastL3Tf = l3Tf; layer3.style.transform = l3Tf; }
      if (l3On !== lastL3On) { lastL3On = l3On; layer3.classList.toggle('is-interactive', l3On); }
      if (l3Spot !== lastL3Spot) { lastL3Spot = l3Spot; layer3.classList.toggle('is-spotlight', l3Spot); }
      if (l3Lam !== lastL3Lam) { lastL3Lam = l3Lam; layer3.classList.toggle('is-laminated', l3Lam); }
    }

    // Vertical Z-axis corner registration pins
    const pinOp = (zFac > 0.02 ? clamp(zFac * 1.35, 0, 0.95) : 0).toFixed(3);
    const pinTf = `rotateZ(12deg) rotateX(-90deg) scaleY(${zFac.toFixed(3)})`;
    if (pinOp !== lastPinOp || pinTf !== lastPinTf) {
      lastPinOp = pinOp;
      lastPinTf = pinTf;
      for (let i = 0; i < pins.length; i++) {
        pins[i].style.opacity = pinOp;
        pins[i].style.transform = pinTf;
      }
    }

    const ztagOp = (zFac > 0.25 ? clamp((zFac - 0.25) * 1.5, 0, 1) : 0).toFixed(3);
    const ztagTf = `translate3d(0, 0, ${(zFac * 14).toFixed(1)}px)`;
    if (ztag) {
      if (ztagOp !== lastZtagOp) { lastZtagOp = ztagOp; ztag.style.opacity = ztagOp; }
      if (ztagTf !== lastZtagTf) { lastZtagTf = ztagTf; ztag.style.transform = ztagTf; }
    }

    // Projected inter-layer cast drop shadows (pure transform + opacity)
    const c1Op = (zFac * 0.72).toFixed(3);
    const c1Tf = `translate3d(${(zFac * 8).toFixed(1)}px, ${(zFac * 12).toFixed(1)}px, 0)`;
    if (cast1) {
      if (c1Op !== lastC1Op) { lastC1Op = c1Op; cast1.style.opacity = c1Op; }
      if (c1Tf !== lastC1Tf) { lastC1Tf = c1Tf; cast1.style.transform = c1Tf; }
    }

    const c2Op = (zFac * 0.68).toFixed(3);
    const c2Tf = `translate3d(${(zFac * 10).toFixed(1)}px, ${(zFac * 14).toFixed(1)}px, 0)`;
    if (cast2) {
      if (c2Op !== lastC2Op) { lastC2Op = c2Op; cast2.style.opacity = c2Op; }
      if (c2Tf !== lastC2Tf) { lastC2Tf = c2Tf; cast2.style.transform = c2Tf; }
    }

    const c3Op = (zFac * 0.84).toFixed(3);
    const c3Tf = `translate3d(${(zFac * 12).toFixed(1)}px, ${(zFac * 18).toFixed(1)}px, 0)`;
    if (cast3) {
      if (c3Op !== lastC3Op) { lastC3Op = c3Op; cast3.style.opacity = c3Op; }
      if (c3Tf !== lastC3Tf) { lastC3Tf = c3Tf; cast3.style.transform = c3Tf; }
    }

    // Beat 4 one-shot diagonal specular glass light sweep on lamination lock-in
    if (sweepEl) {
      if (lam >= 0.94 && !sweepFired) {
        sweepFired = true;
        sweepEl.classList.remove('is-sweeping');
        requestAnimationFrame(() => sweepEl.classList.add('is-sweeping'));
      } else if (lam < 0.25 && sweepFired) {
        sweepFired = false;
        sweepEl.classList.remove('is-sweeping');
      }
    }

    // Beat 4 settled flag for desktop pointer tilt
    const nextSettled = lam >= 0.94;
    if (nextSettled !== beat4Settled) {
      beat4Settled = nextSettled;
      if (!beat4Settled && (curRx !== 0 || curRy !== 0 || curGop !== 0)) kickTilt();
    }
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    const d = target - S;
    S = Math.abs(d) > 2.2 || Math.abs(d) < 3e-4 ? target : S + d * (1 - Math.exp(-dt / 0.085));
    paint();
    if (S !== target) raf = requestAnimationFrame(frame);
  }

  function onScroll() {
    if (!secHDoc) syncSecBounds();
    const topPos = secTopDoc - scrollY;
    const botPos = topPos + secHDoc;
    target = clamp(-topPos / vh, 0, LEN5);
    inView = topPos < vh && botPos > 0;
    if (!inView && Math.abs(target - S) < 1e-4) return;
    if (!raf) {
      lastNow = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  renderConsoleState();

  if (reduced) {
    sec.classList.add('is-static');
    requestAnimationFrame(layout);
    addEventListener('resize', layout);
  } else {
    layout();
    addEventListener('scroll', onScroll, { passive: true });
    engine.ScrollTrigger?.addEventListener?.('refresh', () => { layout(); onScroll(); });
    onScroll();
    paint();
  }

  const onResize = () => { layout(); if (!reduced) paint(); };
  addEventListener('resize', onResize);
  grid.onChange(() => requestAnimationFrame(onResize));
  engine.on('theme', onResize);
  document.fonts?.ready.then(onResize);

  window.__p5 = {
    yAt: (s) => secTopDoc + s * vh,
    S: () => S,
    len: LEN5,
    stops: { bp: BEAT_STOPS[0], ex: BEAT_STOPS[1], ai: BEAT_STOPS[2], lam: BEAT_STOPS[3] },
    isApproved: () => approved,
    setApproved,
    mode: () => mode,
    setMode,
    debug: () => ({ scrollRafActive: Boolean(raf), tiltRafActive: Boolean(tiltRaf), beat4Settled }),
  };

  return { length: () => (secHDoc || sec.offsetHeight) / (vh || innerHeight) };
}
