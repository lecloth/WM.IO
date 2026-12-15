// Page 5 — The build: 3D Extruded Obsidian-Glass Monolith (4-beat zero-dead-zone kinetic scroll choreography).
// Beat 1 (0.00 -> 0.22): CAD blueprint stroke-dashoffset draw + dramatic pitched monolith + Layer 1 lift.
// Beat 2 (0.22 -> 0.54): Full 3D Z-axis explosion (0/+32/+76/+124px desktop), Z-pins, floating spec callouts,
//                        live SVG area chart draw + brass spline tracker + staggered operations feed rows.
// Beat 3 (0.54 -> 0.80): Opposite three-quarter camera swing spotlighting Layer 3 Workflow Automation sheet + stepped waveform.
// Beat 4 (0.80 -> 1.00): Magnetic snap lamination, diagonal specular sweep, desktop pointer tilt (0 idle rAF), & Executive Proof Strip.
// Performance discipline: ZERO getBoundingClientRect() / layout reads during scroll, rAF, or pointermove; GPU transforms & opacity only.
import { grid } from '../engine/grid.js';
import { sound } from '../engine/sound.js';
import { haptics } from '../engine/haptics.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease2 = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const lerp = (a, b, t) => a + (b - a) * t;

export const LEN5 = 3.5; // Tightened from 4.8 to 3.5 high-impact scroll screens (.t5 height = 450vh / 450lvh)
export const ROOM = LEN5 / 4;

// Normalized scroll stops matching the 4 visual beats (12%, 40%, 68%, 94%)
const BEAT_U = [0.12, 0.40, 0.68, 0.94];
const BEAT_STOPS = BEAT_U.map((u) => +(u * LEN5).toFixed(3));

// Pure-math cubic Bezier evaluator matching .t5l2__line-base (viewBox 0 0 420 92) — ZERO SVG DOM reads during scroll
const CHART_SEGS = [
  [4, 76, 54, 72, 92, 60, 146, 54],
  [146, 54, 198, 48, 232, 42, 286, 33],
  [286, 33, 330, 26, 368, 27, 412, 20],
];

function evalChartSpline(t) {
  const scaled = clamp(t, 0, 1) * CHART_SEGS.length;
  const idx = Math.min(CHART_SEGS.length - 1, Math.floor(scaled));
  const lt = scaled - idx;
  const [x0, y0, x1, y1, x2, y2, x3, y3] = CHART_SEGS[idx];
  const mt = 1 - lt;
  const mt2 = mt * mt;
  const lt2 = lt * lt;
  const x = mt2 * mt * x0 + 3 * mt2 * lt * x1 + 3 * mt * lt2 * x2 + lt2 * lt * x3;
  const y = mt2 * mt * y0 + 3 * mt2 * lt * y1 + 3 * mt * lt2 * y2 + lt2 * lt * y3;
  return { x, y };
}

function formatEuro(n) {
  return '€' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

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
  const specs = [...sec.querySelectorAll('.t5__spec')];
  const mobSpecsWrap = sec.querySelector('.t5__mob-specs');
  const mobPills = [...sec.querySelectorAll('.t5__mob-pill')];
  const proofEl = sec.querySelector('.t5__proof');

  // Layer 2 live interior chart + feed nodes
  const lineBase = sec.querySelector('.t5l2__line-base');
  const chartArea = sec.querySelector('.t5l2__area');
  const trackerEl = sec.querySelector('.t5l2__tracker');
  const chartTip = sec.querySelector('.js-chart-tip');
  const feedRows = [...sec.querySelectorAll('[data-feed-row="0"], [data-feed-row="1"]')];
  const ownerView = sec.querySelector('.t5l2__view--owner');
  const clientView = sec.querySelector('.t5l2__view--client');
  const waveBars = [...sec.querySelectorAll('.t5l3__bar')];

  // Interactive controls & live-synced state nodes
  const modeBtns = [...sec.querySelectorAll('[data-console-mode]')];
  const approveBtns = [...sec.querySelectorAll('.js-approve-toggle')];
  const resetBtn = sec.querySelector('.js-approve-reset');
  const reorderBtn = sec.querySelector('.js-reorder-btn');
  const reorderLbl = sec.querySelector('.js-reorder-lbl');
  const aiBtnLbl = sec.querySelector('.js-ai-btn-lbl');
  const aiStatus = sec.querySelector('.js-ai-status');

  const crumbLeaf = sec.querySelector('.js-crumb-leaf');
  const heroVal = sec.querySelector('.js-hero-val');
  const kpiDelta = sec.querySelector('.js-kpi-delta');
  const metricB = sec.querySelector('.js-metric-b');
  const footStatus = sec.querySelector('.js-foot-status');
  const clientStatus = sec.querySelector('.js-client-status');
  const clientSub = sec.querySelector('.js-client-sub');
  const clientInv = sec.querySelector('.js-client-inv');

  // ---------- live console state (OWNER / CLIENT + #4083 dispatch + Client 1-Tap Reorder) ----------
  let mode = 'owner';
  let approved = false;
  let reordered = false;
  let pulseTimer = 0;
  let kpiRaf = 0;
  let currentRev = 18420;
  let lastChartP = reduced ? 1 : 0;

  function animateRevenue(toVal) {
    if (kpiRaf) { cancelAnimationFrame(kpiRaf); kpiRaf = 0; }
    if (!heroVal || reduced) {
      currentRev = toVal;
      if (heroVal) heroVal.textContent = formatEuro(toVal);
      return;
    }
    const fromVal = currentRev;
    if (fromVal === toVal) { heroVal.textContent = formatEuro(toVal); return; }
    const t0 = performance.now();
    const dur = 280;
    function step(now) {
      const p = clamp((now - t0) / dur, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      currentRev = lerp(fromVal, toVal, e);
      heroVal.textContent = formatEuro(currentRev);
      if (p < 1) {
        kpiRaf = requestAnimationFrame(step);
      } else {
        currentRev = toVal;
        heroVal.textContent = formatEuro(toVal);
        kpiRaf = 0;
      }
    }
    kpiRaf = requestAnimationFrame(step);
  }

  function updateChartTip(chartP) {
    if (!chartTip) return;
    if (approved && chartP > 0.85) {
      chartTip.textContent = '#4083 · €21.5k';
    } else if (chartP < 0.38) {
      chartTip.textContent = '09:40 · €7.4k';
    } else if (chartP < 0.76) {
      chartTip.textContent = '12:50 · €14.1k';
    } else {
      chartTip.textContent = '#4082 · €18.4k';
    }
  }

  function syncTrackerPosition(chartP) {
    if (!trackerEl) return;
    const pt = evalChartSpline(chartP);
    const y = (approved && chartP > 0.92) ? 9 : pt.y;
    const xPct = (pt.x / 420 * 100).toFixed(2);
    const yPct = (y / 92 * 100).toFixed(2);
    const tf = `translate3d(${xPct}%, ${yPct}%, 0)`;
    if (tf !== lastTrackerTf) {
      lastTrackerTf = tf;
      trackerEl.style.transform = tf;
    }
  }

  function renderConsoleState(animateNum = false) {
    if (layer2) {
      layer2.dataset.mode = mode;
      layer2.classList.toggle('is-approved', approved);
    }

    if (ownerView) ownerView.setAttribute('aria-hidden', mode === 'owner' ? 'false' : 'true');
    if (clientView) clientView.setAttribute('aria-hidden', mode === 'client' ? 'false' : 'true');

    modeBtns.forEach((btn) => {
      const on = btn.dataset.consoleMode === mode;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });

    if (crumbLeaf) crumbLeaf.textContent = mode === 'owner' ? 'live-ledger' : 'client-portal';

    approveBtns.forEach((btn) => {
      btn.classList.toggle('is-approved', approved);
      btn.setAttribute('aria-pressed', approved ? 'true' : 'false');
    });
    if (aiBtnLbl) aiBtnLbl.textContent = approved ? 'Dispatched · #4083' : 'Approve & Dispatch';
    if (aiStatus) aiStatus.textContent = approved ? 'Synced to ledger · #4083' : 'Ready for sign-off';
    if (resetBtn) resetBtn.hidden = !approved;

    // Owner KPI updates
    const targetRev = approved ? 21540 : 18420;
    if (animateNum) animateRevenue(targetRev);
    else {
      currentRev = targetRev;
      if (heroVal) heroVal.textContent = formatEuro(targetRev);
    }
    if (kpiDelta) kpiDelta.textContent = approved ? '+24.1%' : '+18.4%';
    if (metricB) metricB.textContent = approved ? '2' : '3';
    if (footStatus) {
      if (mode === 'owner') {
        footStatus.textContent = approved ? '#4083 DISPATCHED · LIVE' : 'LIVE SYNC';
      } else {
        footStatus.textContent = approved ? 'CLIENT PORTAL · #4083 QUEUED' : 'CLIENT PORTAL · LIVE';
      }
    }

    // Client portal sync with #4083 + 1-Tap Reorder state
    if (clientStatus) clientStatus.textContent = approved ? '2 Active' : 'In Transit';
    if (clientSub) {
      clientSub.textContent = approved
        ? 'Horizon Supply · +#4083 (€3,120) confirmed · ETA 14:00'
        : 'Horizon Supply · 36× Ref-A2 · ETA Today 14:00–16:00';
    }
    if (reorderBtn) {
      reorderBtn.classList.toggle('is-reordered', reordered);
      reorderBtn.setAttribute('aria-pressed', reordered ? 'true' : 'false');
    }
    if (reorderLbl) reorderLbl.textContent = reordered ? 'Queued · #4084' : '1-Tap Reorder';
    if (clientInv) clientInv.textContent = reordered ? 'DRAFT #4084 · NET 30 READY' : 'INV-4082.PDF · NET 30';

    updateChartTip(lastChartP);
    syncTrackerPosition(lastChartP);
  }

  function triggerDispatchPulse() {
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
    renderConsoleState(changed);
    if (changed && approved) triggerDispatchPulse();
  }

  function setMode(next) {
    if (next !== 'owner' && next !== 'client') return;
    mode = next;
    renderConsoleState(false);
  }

  approveBtns.forEach((btn) => {
    btn.addEventListener('click', () => { sound.click(); setApproved(!approved); });
  });
  resetBtn?.addEventListener('click', () => { sound.click(); setApproved(false); });
  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => { sound.click(); setMode(btn.dataset.consoleMode); });
  });
  reorderBtn?.addEventListener('click', () => {
    sound.click();
    reordered = !reordered;
    renderConsoleState(false);
  });

  // Top progress rail jump links
  steps.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = +(btn.dataset.beatJump || 0);
      const uTarget = BEAT_U[clamp(idx, 0, BEAT_U.length - 1)];
      const travel = Math.max(1, secHDoc - vh);
      if (!reduced) {
        engine.scrollTo(secTopDoc + uTarget * travel, { duration: 0.85 });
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
    vw = document.documentElement.clientWidth || innerWidth || 1440;
    vh = innerHeight || 800;
    isDesktop = vw >= 1024;
    isFinePointer = Boolean(fineMq?.matches);

    const u = grid.u || 20;
    const H = stage?.clientHeight || vh;
    const stripEl = document.getElementById('strip');
    const stripH = stripEl ? stripEl.offsetHeight : (isDesktop ? 2 * u : 3 * u);
    const tbEl = document.querySelector('.titleblock');
    const tb = tbEl ? tbEl.getBoundingClientRect() : null;

    // Snap vertical stage padding strictly to integer grid cells (rem) so outer frame edges land dead-on grid lines
    const stripCells = Math.max(2, Math.round(stripH / u));
    const topCells = (!isDesktop && H <= 740) ? stripCells : (stripCells + 1);
    let bottomCells = isDesktop ? 7 : 4;

    if (vw <= 768) {
      const tbOcc = tb && tb.height > 20 ? (H - tb.top) : 3 * u;
      bottomCells = Math.max(4, Math.ceil((tbOcc + 4) / u));
    } else if (tb && tb.height > 20 && tb.top > H * 0.5 && tb.top < H) {
      const tbOcc = H - tb.top;
      bottomCells = Math.max(5, Math.ceil((tbOcc + (H <= 820 ? 8 : 12)) / u));
    }

    sec.style.setProperty('--t5-top', `${topCells}rem`);
    sec.style.setProperty('--t5-bottom', `${bottomCells}rem`);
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
  let lastShadowTf = '', lastShadowOp = '';
  let lastL0Op = '', lastCadOff = '';
  let lastL1Tf = '', lastL1Op = '';
  let lastL2Tf = '', lastL2Op = '', lastL2On = null;
  let lastL3Tf = '', lastL3Op = '', lastL3On = null, lastL3Spot = null, lastL3Lam = null;
  let lastPinTf = '', lastPinOp = '';
  let lastZtagOp = '', lastZtagTf = '';
  let lastC1Tf = '', lastC1Op = '';
  let lastC2Tf = '', lastC2Op = '';
  let lastC3Tf = '', lastC3Op = '';
  let lastChartOff = '', lastAreaOp = '', lastTrackerOp = '', lastTrackerTf = '';
  let lastWaveLit = -1;
  let lastMobOp = '', lastMobTf = '', lastMobIdx = -1;
  let lastProofOp = '', lastProofTf = '', lastProofVis = null;
  const lastStepP = steps.map(() => '');
  const lastSpecOp = specs.map(() => '');
  const lastSpecTf = specs.map(() => '');
  const lastRowOp = feedRows.map(() => '');
  const lastRowTf = feedRows.map(() => '');

  const STEP_RANGES = [
    [0.00, 0.22],
    [0.22, 0.54],
    [0.54, 0.80],
    [0.80, 1.00],
  ];

  function paint() {
    if (reduced) return;
    if (!inView) { S = target; return; }

    const u = clamp(S / LEN5, 0, 1);

    // 1. Active beat index & editorial header crossfade
    const beat = u < 0.22 ? 0 : u < 0.54 ? 1 : u < 0.80 ? 2 : 3;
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
      const [a, b] = STEP_RANGES[i];
      const p = span(u, a, b).toFixed(3);
      if (p !== lastStepP[i]) {
        lastStepP[i] = p;
        steps[i].style.setProperty('--p', p);
      }
    }

    // 3. Continuous multi-axis camera choreography (ZERO static plateaus from u=0.00 to u=1.00)
    const t0 = ease2(span(u, 0.00, 0.22));
    const t1 = ease2(span(u, 0.22, 0.54));
    const t2 = ease2(span(u, 0.54, 0.80));
    const lam = ease2(span(u, 0.78, 0.92));

    let rx, ry, rz, ty, sc;
    if (isDesktop) {
      rx = lerp(lerp(lerp(lerp(54, 48, t0), 34, t1), 18, t2), 3, lam);
      ry = lerp(lerp(lerp(lerp(-12, -10, t0), -4, t1), 9, t2), 0, lam);
      rz = lerp(lerp(lerp(lerp(-14, -12, t0), -6, t1), -2, t2), 0, lam);
      ty = lerp(lerp(lerp(lerp(16, 20, t0), 22, t1), 12, t2), 0, lam);
      sc = lerp(lerp(lerp(lerp(0.91, 0.93, t0), 0.96, t1), 0.99, t2), 1.01, lam);
    } else {
      rx = lerp(lerp(lerp(lerp(44, 39, t0), 28, t1), 14, t2), 2, lam);
      ry = lerp(lerp(lerp(lerp(-8, -6.5, t0), -2.5, t1), 6, t2), 0, lam);
      rz = lerp(lerp(lerp(lerp(-10, -8.5, t0), -4.5, t1), -1.5, t2), 0, lam);
      ty = lerp(lerp(lerp(lerp(10, 14, t0), 14, t1), 8, t2), 0, lam);
      sc = lerp(lerp(lerp(lerp(0.84, 0.86, t0), 0.90, t1), 0.95, t2), 1.0, lam);
    }

    const rigTf = `translate3d(0, ${ty.toFixed(1)}px, 0) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg) scale3d(${sc.toFixed(3)}, ${sc.toFixed(3)}, 1)`;
    if (rig && rigTf !== lastRigTf) {
      lastRigTf = rigTf;
      rig.style.transform = rigTf;
    }

    // 4. Layer 0 CAD Blueprint active stroke-dashoffset draw (0.00 -> 0.21) & fade on lamination
    const cadDraw = ease2(span(u, 0.00, 0.21));
    const cadOff = ((1 - cadDraw) * 74).toFixed(2); // starts partially sketched (26% drawn at u=0) and completes cleanly
    const l0Op = clamp(1 - lam * 1.4, 0, 1).toFixed(3);
    if (layer0) {
      if (cadOff !== lastCadOff) { lastCadOff = cadOff; layer0.style.setProperty('--cad-off', cadOff); }
      if (l0Op !== lastL0Op) { lastL0Op = l0Op; layer0.style.opacity = l0Op; }
    }

    // 5. Z-axis extrusion factors (Layer 1 starts rising immediately during Beat 0 so scroll is alive from swipe #1)
    const l1Rise = ease2(span(u, 0.08, 0.28));
    const l2Rise = ease2(span(u, 0.16, 0.36));
    const l3Rise = ease2(span(u, 0.22, 0.42));
    const aiSurge = Math.sin(span(u, 0.50, 0.84) * Math.PI); // Layer 3 surges forward toward viewer during Beat 3
    const unLam = 1 - lam;

    // Ground contact shadow
    const shOp = lerp(0.16, lerp(0.84, 0.72, lam), l1Rise).toFixed(3);
    const shY = lerp(6, lerp(16, 4, lam), l1Rise).toFixed(1);
    const shSc = lerp(0.94, lerp(0.99, 0.98, lam), l1Rise).toFixed(3);
    const shTf = `translate3d(0, ${shY}px, -2px) scale3d(${shSc}, ${shSc}, 1)`;
    if (groundShadow) {
      if (shOp !== lastShadowOp) { lastShadowOp = shOp; groundShadow.style.opacity = shOp; }
      if (shTf !== lastShadowTf) { lastShadowTf = shTf; groundShadow.style.transform = shTf; }
    }

    // Z-axis separation tuned so Layer 3 stays clear of Layer 2 top chrome (desktop) and #4081 row (mobile)
    const z1Max = isDesktop ? 28 : 16;
    const z2Max = isDesktop ? 64 : 36;
    const z3Max = isDesktop ? 98 : 54;
    const z3Boost = (isDesktop ? 14 : 6) * aiSurge;

    const z1 = 0.5 + z1Max * l1Rise * unLam;
    const z2 = 1.0 + z2Max * l2Rise * unLam;
    const z3 = 1.5 + (z3Max * l3Rise + z3Boost) * unLam;
    // Perspective-compensating Y offset during exploded Beats 2-3 (settles to 0px flush in bay at Beat 4 lamination)
    const l3YComp = Math.max(0, z3 - z2) * Math.sin(rx * Math.PI / 180) * (isDesktop ? 0.58 : 0.72);

    // Layer 1 (Machined Obsidian Chassis)
    const l1Op = clamp(span(u, 0.07, 0.20), 0, 1).toFixed(3);
    const l1Tf = `translate3d(0, 0, ${z1.toFixed(2)}px)`;
    if (layer1) {
      if (l1Op !== lastL1Op) { lastL1Op = l1Op; layer1.style.opacity = l1Op; }
      if (l1Tf !== lastL1Tf) { lastL1Tf = l1Tf; layer1.style.transform = l1Tf; }
    }

    // Layer 2 (Shadcn Operations Console)
    const l2Op = clamp(span(u, 0.16, 0.30), 0, 1).toFixed(3);
    const l2Tf = `translate3d(0, 0, ${z2.toFixed(2)}px)`;
    const l2On = u >= 0.26;
    if (layer2) {
      if (l2Op !== lastL2Op) { lastL2Op = l2Op; layer2.style.opacity = l2Op; }
      if (l2Tf !== lastL2Tf) { lastL2Tf = l2Tf; layer2.style.transform = l2Tf; }
      if (l2On !== lastL2On) { lastL2On = l2On; layer2.classList.toggle('is-interactive', l2On); }
    }

    // Layer 3 (Floating Smoked-Glass Workflow Automation Sheet)
    const l3Op = clamp(span(u, 0.22, 0.36), 0, 1).toFixed(3);
    const l3Tf = `translate3d(0, ${l3YComp.toFixed(2)}px, ${z3.toFixed(2)}px)`;
    const l3On = u >= 0.32;
    const l3Spot = u >= 0.54 && lam < 0.35;
    const l3Lam = lam > 0.82;
    if (layer3) {
      if (l3Op !== lastL3Op) { lastL3Op = l3Op; layer3.style.opacity = l3Op; }
      if (l3Tf !== lastL3Tf) { lastL3Tf = l3Tf; layer3.style.transform = l3Tf; }
      if (l3On !== lastL3On) { lastL3On = l3On; layer3.classList.toggle('is-interactive', l3On); }
      if (l3Spot !== lastL3Spot) { lastL3Spot = l3Spot; layer3.classList.toggle('is-spotlight', l3Spot); }
      if (l3Lam !== lastL3Lam) { lastL3Lam = l3Lam; layer3.classList.toggle('is-laminated', l3Lam); }
    }

    // 6. Vertical Z-axis corner registration pins
    const pinFac = l3Rise * unLam;
    const pinOp = (pinFac > 0.02 ? clamp(pinFac * 1.35, 0, 0.95) : 0).toFixed(3);
    const pinTf = `rotateZ(12deg) rotateX(-90deg) scaleY(${pinFac.toFixed(3)})`;
    if (pinOp !== lastPinOp || pinTf !== lastPinTf) {
      lastPinOp = pinOp;
      lastPinTf = pinTf;
      for (let i = 0; i < pins.length; i++) {
        pins[i].style.opacity = pinOp;
        pins[i].style.transform = pinTf;
      }
    }

    const ztagOp = (pinFac > 0.25 ? clamp((pinFac - 0.25) * 1.5, 0, 1) : 0).toFixed(3);
    const ztagTf = `translate3d(0, 0, ${(pinFac * 14).toFixed(1)}px)`;
    if (ztag) {
      if (ztagOp !== lastZtagOp) { lastZtagOp = ztagOp; ztag.style.opacity = ztagOp; }
      if (ztagTf !== lastZtagTf) { lastZtagTf = ztagTf; ztag.style.transform = ztagTf; }
    }

    // 7. Projected inter-layer cast drop shadows (pure transform + opacity)
    const c1Fac = l1Rise * unLam;
    const c1Op = (c1Fac * 0.72).toFixed(3);
    const c1Tf = `translate3d(${(c1Fac * 8).toFixed(1)}px, ${(c1Fac * 12).toFixed(1)}px, 0)`;
    if (cast1) {
      if (c1Op !== lastC1Op) { lastC1Op = c1Op; cast1.style.opacity = c1Op; }
      if (c1Tf !== lastC1Tf) { lastC1Tf = c1Tf; cast1.style.transform = c1Tf; }
    }

    const c2Fac = l2Rise * unLam;
    const c2Op = (c2Fac * 0.68).toFixed(3);
    const c2Tf = `translate3d(${(c2Fac * 10).toFixed(1)}px, ${(c2Fac * 14).toFixed(1)}px, 0)`;
    if (cast2) {
      if (c2Op !== lastC2Op) { lastC2Op = c2Op; cast2.style.opacity = c2Op; }
      if (c2Tf !== lastC2Tf) { lastC2Tf = c2Tf; cast2.style.transform = c2Tf; }
    }

    const c3Fac = clamp((l3Rise + aiSurge * 0.25) * unLam, 0, 1.2);
    const c3Op = clamp(c3Fac * 0.84, 0, 0.92).toFixed(3);
    const c3Tf = `translate3d(${(c3Fac * 12).toFixed(1)}px, ${(c3Fac * 18).toFixed(1)}px, 0)`;
    if (cast3) {
      if (c3Op !== lastC3Op) { lastC3Op = c3Op; cast3.style.opacity = c3Op; }
      if (c3Tf !== lastC3Tf) { lastC3Tf = c3Tf; cast3.style.transform = c3Tf; }
    }

    // 8. Live SVG Area Chart Draw (0.24 -> 0.56) + Brushed Brass Tracking Point + Operations Feed Stagger
    const chartP = ease2(span(u, 0.24, 0.56));
    lastChartP = chartP;
    const chartOff = ((1 - chartP) * 100).toFixed(2);
    if (lineBase && chartOff !== lastChartOff) {
      lastChartOff = chartOff;
      lineBase.style.strokeDashoffset = chartOff;
    }
    const areaOp = clamp(chartP * 1.15, 0, 1).toFixed(3);
    if (chartArea && areaOp !== lastAreaOp) {
      lastAreaOp = areaOp;
      chartArea.style.opacity = areaOp;
    }
    const trkOp = clamp(span(u, 0.23, 0.30), 0, 1).toFixed(3);
    if (trackerEl && trkOp !== lastTrackerOp) {
      lastTrackerOp = trkOp;
      trackerEl.style.opacity = trkOp;
    }
    syncTrackerPosition(chartP);
    updateChartTip(chartP);

    // Operations feed rows stagger-glide cleanly into place during Beat 2
    for (let i = 0; i < feedRows.length; i++) {
      const a = 0.28 + i * 0.08;
      const b = a + 0.14;
      const rp = ease2(span(u, a, b));
      const rop = rp.toFixed(3);
      const rtf = `translate3d(0, ${((1 - rp) * 12).toFixed(1)}px, 0)`;
      if (rop !== lastRowOp[i]) { lastRowOp[i] = rop; feedRows[i].style.opacity = rop; }
      if (rtf !== lastRowTf[i]) { lastRowTf[i] = rtf; feedRows[i].style.transform = rtf; }
    }

    // 9. Layer 3 Voice Waveform Stepping during Beat 3 (0.52 -> 0.78)
    const litCount = u >= 0.50 ? Math.round(span(u, 0.52, 0.78) * waveBars.length) : 0;
    if (litCount !== lastWaveLit) {
      lastWaveLit = litCount;
      for (let i = 0; i < waveBars.length; i++) {
        waveBars[i].classList.toggle('is-lit', i < litCount);
      }
    }

    // 10. Floating Architectural Spec Callouts (Desktop side tags) & Mobile Synced Pill Rail
    const specFadeOut = 1 - ease2(span(u, 0.76, 0.88));
    for (let i = 0; i < specs.length; i++) {
      const a = 0.22 + i * 0.07;
      const b = a + 0.12;
      const sp = ease2(span(u, a, b)) * specFadeOut;
      const sop = sp.toFixed(3);
      const dir = i === 2 ? 1 : -1;
      const stf = `translate3d(${(dir * (1 - sp) * 18).toFixed(1)}px, 0, 0)`;
      if (sop !== lastSpecOp[i]) { lastSpecOp[i] = sop; specs[i].style.opacity = sop; }
      if (stf !== lastSpecTf[i]) { lastSpecTf[i] = stf; specs[i].style.transform = stf; }
    }

    // Mobile synced spec pill rail (visible Beats 2-3, hands off cleanly to Proof Strip at Beat 4)
    if (mobSpecsWrap) {
      const mobIn = ease2(span(u, 0.20, 0.30));
      const mobP = mobIn * specFadeOut;
      const mop = mobP.toFixed(3);
      const mtf = `translate3d(0, ${((1 - mobP) * 8).toFixed(1)}px, 0)`;
      if (mop !== lastMobOp) { lastMobOp = mop; mobSpecsWrap.style.opacity = mop; }
      if (mtf !== lastMobTf) { lastMobTf = mtf; mobSpecsWrap.style.transform = mtf; }

      const activePill = u < 0.36 ? 0 : u < 0.54 ? 1 : 2;
      if (activePill !== lastMobIdx) {
        lastMobIdx = activePill;
        mobPills.forEach((pill, i) => pill.classList.toggle('is-lit', i === activePill));
      }
    }

    // 11. Executive Proof Strip slide-in at Beat 4 (0.79 -> 0.92)
    if (proofEl) {
      const pp = ease2(span(u, 0.79, 0.92));
      const pop = pp.toFixed(3);
      const ptf = `translate3d(0, ${((1 - pp) * 14).toFixed(1)}px, 0)`;
      const pvis = pp > 0.5;
      if (pop !== lastProofOp) { lastProofOp = pop; proofEl.style.opacity = pop; }
      if (ptf !== lastProofTf) { lastProofTf = ptf; proofEl.style.transform = ptf; }
      if (pvis !== lastProofVis) { lastProofVis = pvis; proofEl.classList.toggle('is-visible', pvis); }
    }

    // 12. Beat 4 one-shot diagonal specular glass light sweep on lamination lock-in
    if (sweepEl) {
      if (lam >= 0.90 && !sweepFired) {
        sweepFired = true;
        sound.latch();
        haptics.click();
        sweepEl.classList.remove('is-sweeping');
        requestAnimationFrame(() => sweepEl.classList.add('is-sweeping'));
      } else if (lam < 0.25 && sweepFired) {
        sweepFired = false;
        sweepEl.classList.remove('is-sweeping');
      }
    }

    // 13. Beat 4 settled flag for desktop pointer tilt
    const nextSettled = lam >= 0.90;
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
    S = Math.abs(d) > 1.8 || Math.abs(d) < 1.5e-3 ? target : S + d * (1 - Math.exp(-dt / 0.08));
    paint();
    if (S !== target) raf = requestAnimationFrame(frame);
  }

  function onScroll() {
    if (!secHDoc) syncSecBounds();
    const topPos = secTopDoc - scrollY;
    const botPos = topPos + secHDoc;
    const travel = Math.max(1, secHDoc - vh);
    target = clamp(-topPos / travel, 0, 1) * LEN5;
    inView = topPos < vh && botPos > 0;
    if (!inView && Math.abs(target - S) < 1e-4) return;
    if (!raf) {
      lastNow = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  renderConsoleState(false);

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
    yAt: (s) => {
      const travel = Math.max(1, (secHDoc || sec.offsetHeight) - (vh || innerHeight));
      return secTopDoc + clamp(s / LEN5, 0, 1) * travel;
    },
    yAtPct: (pct) => {
      const travel = Math.max(1, (secHDoc || sec.offsetHeight) - (vh || innerHeight));
      return secTopDoc + clamp(pct, 0, 1) * travel;
    },
    S: () => S,
    u: () => clamp(S / LEN5, 0, 1),
    len: LEN5,
    stops: { bp: BEAT_STOPS[0], ex: BEAT_STOPS[1], ai: BEAT_STOPS[2], lam: BEAT_STOPS[3] },
    isApproved: () => approved,
    setApproved,
    mode: () => mode,
    setMode,
    debug: () => ({
      scrollRafActive: Boolean(raf),
      tiltRafActive: Boolean(tiltRaf),
      kpiRafActive: Boolean(kpiRaf),
      beat4Settled,
      u: clamp(S / LEN5, 0, 1),
    }),
  };

  return { length: () => (secHDoc || sec.offsetHeight) / (vh || innerHeight) };
}
