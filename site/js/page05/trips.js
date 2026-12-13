// Page 5 — The build: 4-beat scroll-choreographed "Sketch -> Flagship System" stage.
// Beat 1 (01 Architecture): Prussian Blueprint CAD drawing aligned 1:1 with the real product frame.
// Beat 2 (02 Surface & craft): GPU clip-path architectural wipe transforms CAD in place into the finished portal (#4082, €2,900.00).
// Beat 3 (03 Private AI): Matte Obsidian local intelligence rail parses voice inquiry -> verified quote #4083 (€3,120.00, 38.4% margin).
// Beat 4 (04 In every hand): Synced Client + Owner device views (pure architectural CSS/DOM — zero extra WebGL context).
// Performance discipline: ZERO getBoundingClientRect() / layout reads during scroll or rAF; GPU-composited transforms, opacity & clip-path only.
import { grid } from '../engine/grid.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const ease2 = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

export const ROOM = 1.2;
export const LEN5 = 4 * ROOM; // 4.8 scroll screens of scrubbed choreography

const BEAT_STOPS = [0.25, 1.75, 3.05, 4.35];

export function initTrips(engine) {
  const sec = document.getElementById('page-05');
  if (!sec) return null;

  const reduced = engine.reduced;
  const stage = sec.querySelector('.t5__stage');
  const portal = sec.querySelector('.t5__portal');
  const uiLayer = sec.querySelector('.t5ui');
  const wipeEl = sec.querySelector('.t5__wipe');
  const aiRail = sec.querySelector('.t5ai');
  const syncLayer = sec.querySelector('.t5__sync');
  const steps = [...sec.querySelectorAll('.t5__step')];
  const heads = [...sec.querySelectorAll('.t5__head')];

  // Interactive controls & live-synced state nodes
  const approveBtns = [...sec.querySelectorAll('.js-approve-toggle')];
  const resetBtn = sec.querySelector('.js-approve-reset');
  const aiBtnLbl = sec.querySelector('.js-ai-btn-lbl');
  const aiStatus = sec.querySelector('.js-ai-status');
  const ownerBtnLbl = sec.querySelector('.js-owner-btn-lbl');
  const ownerQCard = sec.querySelector('.js-owner-qcard');
  const revVal = sec.querySelector('.js-rev-val');
  const revDelta = sec.querySelector('.js-rev-delta');
  const pendingCounts = [...sec.querySelectorAll('.js-pending-count')];
  const clientSyncRow = sec.querySelector('.js-client-sync');
  const clientSyncK = sec.querySelector('.js-client-sync-k');
  const clientSyncV = sec.querySelector('.js-client-sync-v');
  const bridgeLbl = sec.querySelector('.js-sync-bridge-lbl');

  const reorderBtn = sec.querySelector('.js-reorder');
  const reorderLbl = sec.querySelector('.js-reorder-lbl');

  const deviceTabs = [...sec.querySelectorAll('[data-device-tab]')];
  const deviceGrid = sec.querySelector('.t5sync__grid');

  // ---------- shared live operational state (#4083 approval syncs Beat 3 <-> Beat 4) ----------
  let approved = false;
  let reordered = false;

  function applyApprovalState() {
    approveBtns.forEach((btn) => {
      btn.classList.toggle('is-approved', approved);
      btn.setAttribute('aria-pressed', approved ? 'true' : 'false');
    });
    if (aiBtnLbl) aiBtnLbl.textContent = approved ? 'Dispatched · #4083' : 'Approve & dispatch';
    if (aiStatus) aiStatus.textContent = approved ? 'Synced to owner & client · #4083' : 'Awaiting sign-off · Net 30';
    if (resetBtn) resetBtn.hidden = !approved;

    if (ownerBtnLbl) ownerBtnLbl.textContent = approved ? 'Approved · #4083 (Undo)' : 'Approve quote';
    if (ownerQCard) ownerQCard.classList.toggle('is-approved', approved);
    if (revVal) revVal.textContent = approved ? '€21,540' : '€18,420';
    if (revDelta) revDelta.textContent = approved ? '+28.4% vs 30d avg' : '+14.2% vs 30d avg';
    pendingCounts.forEach((el) => { el.textContent = approved ? '2' : '3'; });

    if (clientSyncRow) clientSyncRow.classList.toggle('is-synced', approved);
    if (clientSyncK) clientSyncK.textContent = approved ? 'New dispatch · #4083' : 'Standing terms · Net 30';
    if (clientSyncV) clientSyncV.textContent = approved ? 'Ref-B4 × 40 · €3,120.00' : '1-tap reorder ready';
    if (bridgeLbl) bridgeLbl.textContent = approved ? 'Synced · #4083 live' : 'Live sync · 12ms';
  }

  function setApproved(next) {
    approved = Boolean(next);
    applyApprovalState();
  }

  approveBtns.forEach((btn) => {
    btn.addEventListener('click', () => setApproved(!approved));
  });
  resetBtn?.addEventListener('click', () => setApproved(false));

  reorderBtn?.addEventListener('click', () => {
    reordered = !reordered;
    reorderBtn.classList.toggle('is-queued', reordered);
    if (reorderLbl) reorderLbl.textContent = reordered ? 'Reorder queued · #4082' : '1-tap reorder';
  });

  // Mobile Client / Owner segmented switcher in Beat 4
  deviceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const targetDev = tab.dataset.deviceTab;
      if (!targetDev || !deviceGrid) return;
      deviceGrid.dataset.activeDevice = targetDev;
      deviceTabs.forEach((t) => {
        const on = t.dataset.deviceTab === targetDev;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
    });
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
  let portalW = 600;
  let isDesktop = innerWidth >= 1024;

  function syncSecBounds() {
    let y = 0;
    for (let n = sec; n; n = n.offsetParent) y += n.offsetTop;
    secTopDoc = y;
    secHDoc = sec.offsetHeight;
    vh = innerHeight || 800;
  }

  function layout() {
    isDesktop = innerWidth >= 1024;
    const H = stage?.clientHeight || innerHeight || 800;
    const stripEl = document.getElementById('strip');
    const stripH = stripEl ? stripEl.offsetHeight : (isDesktop ? 44 : 44);
    const tbEl = document.querySelector('.titleblock');
    const tb = tbEl ? tbEl.getBoundingClientRect() : null;

    const topPad = Math.ceil(stripH) + (isDesktop ? 16 : 12);
    let bottomPad = isDesktop ? 184 : 64;

    if (innerWidth <= 768) {
      // Mobile single-row architectural footer bar (46px + safe-area): keep >= 18px clear above it
      const tbH = tb && tb.height > 20 ? tb.height : 46;
      bottomPad = Math.max(64, Math.ceil(tbH) + 18);
    } else if (tb && tb.height > 20 && tb.top > H * 0.5 && tb.top < H) {
      // Tablet & Desktop titleblock: keep >= 16px clear above titleblock top edge
      bottomPad = Math.max(24, Math.ceil(H - tb.top) + 16);
    }

    sec.style.setProperty('--t5-top', `${topPad}px`);
    sec.style.setProperty('--t5-bottom', `${bottomPad}px`);

    if (portal) portalW = portal.clientWidth || Math.min(1220, innerWidth - 28);
    syncSecBounds();
  }

  // ---------- GPU-composited scroll choreography with strict dirty-checking ----------
  let target = 0;
  let S = 0;
  let raf = 0;
  let lastNow = 0;
  let inView = true;

  let lastBeat = -1;
  let lastClip = '';
  let lastWipeTf = '';
  let lastWipeOp = '';
  let lastAiTf = '';
  let lastAiOp = '';
  let lastAiOn = null;
  let lastPortalTf = '';
  let lastPortalOp = '';
  let lastSyncTf = '';
  let lastSyncOp = '';
  let lastSyncOn = null;
  const lastStepP = steps.map(() => '');

  function paint() {
    if (reduced) return;
    if (!inView) { S = target; return; }

    // 1. Active beat index & headline crossfade
    const beat = S < 1.15 ? 0 : S < 2.35 ? 1 : S < 3.55 ? 2 : 3;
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

    // 3. Beat 1 -> Beat 2: Architectural clip-path wipe & hairline sweep
    const w = ease2(span(S, 0.85, 1.55));
    const clip = `inset(0 ${((1 - w) * 100).toFixed(2)}% 0 0)`;
    if (uiLayer && clip !== lastClip) {
      lastClip = clip;
      uiLayer.style.clipPath = clip;
    }

    const wipeOp = (w > 0.008 && w < 0.992 ? Math.sin(w * Math.PI) : 0).toFixed(3);
    const wipeTf = `translate3d(${(w * portalW).toFixed(1)}px, 0, 0)`;
    if (wipeEl) {
      if (wipeOp !== lastWipeOp) { lastWipeOp = wipeOp; wipeEl.style.opacity = wipeOp; }
      if (wipeOp !== '0.000' && wipeTf !== lastWipeTf) { lastWipeTf = wipeTf; wipeEl.style.transform = wipeTf; }
    }

    // 4. Beat 2 -> Beat 3: Private AI Obsidian rail glides smoothly in
    const aiP = ease2(span(S, 2.25, 2.75));
    const aiTf = isDesktop
      ? `translate3d(${((1 - aiP) * 104).toFixed(2)}%, 0, 0)`
      : `translate3d(0, ${((1 - aiP) * 102).toFixed(2)}%, 0)`;
    const aiOp = (aiP > 0.005 ? Math.min(1, aiP * 1.35) : 0).toFixed(3);
    const aiOn = aiP > 0.65 && S < 3.65;
    if (aiRail) {
      if (aiTf !== lastAiTf) { lastAiTf = aiTf; aiRail.style.transform = aiTf; }
      if (aiOp !== lastAiOp) { lastAiOp = aiOp; aiRail.style.opacity = aiOp; }
      if (aiOn !== lastAiOn) { lastAiOn = aiOn; aiRail.classList.toggle('is-interactive', aiOn); }
    }

    // 5. Beat 3 -> Beat 4: Portal frame hands off cleanly to Synced Multi-Device View
    const syP = ease2(span(S, 3.45, 3.95));
    const portalOp = (1 - syP).toFixed(3);
    const portalTf = `translate3d(0, ${(-syP * 14).toFixed(1)}px, 0)`;
    if (portal) {
      if (portalOp !== lastPortalOp) { lastPortalOp = portalOp; portal.style.opacity = portalOp; }
      if (portalTf !== lastPortalTf) { lastPortalTf = portalTf; portal.style.transform = portalTf; }
      portal.style.pointerEvents = syP > 0.5 ? 'none' : 'auto';
    }

    const syncOp = syP.toFixed(3);
    const syncTf = `translate3d(0, ${((1 - syP) * 14).toFixed(1)}px, 0)`;
    const syncOn = syP > 0.5;
    if (syncLayer) {
      if (syncOp !== lastSyncOp) { lastSyncOp = syncOp; syncLayer.style.opacity = syncOp; }
      if (syncTf !== lastSyncTf) { lastSyncTf = syncTf; syncLayer.style.transform = syncTf; }
      if (syncOn !== lastSyncOn) { lastSyncOn = syncOn; syncLayer.classList.toggle('is-interactive', syncOn); }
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

  applyApprovalState();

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
    stops: { bp: BEAT_STOPS[0], ui: BEAT_STOPS[1], ai: BEAT_STOPS[2], sync: BEAT_STOPS[3] },
    isApproved: () => approved,
    setApproved,
  };

  return { length: () => (secHDoc || sec.offsetHeight) / (vh || innerHeight) };
}
