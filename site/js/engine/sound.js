// Opt-in Watchmaker Acoustics: 0 KB pure Web Audio API mechanical cues.
// Strictly OFF by default, persisted in localStorage ONLY after explicit user click,
// lazy AudioContext created ONLY inside a real user gesture (zero autoplay warnings, zero idle cost).

const STORAGE_KEY = 'wm:sound';
let enabled = false;
let ctx = null;
let noiseBuf = null;
let gestureArmed = false;
let lastTickAt = 0;
let lastClickAt = 0;
let lastLatchAt = 0;

function readSaved() {
  try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch (e) { return false; }
}

function saveState(on) {
  try { localStorage.setItem(STORAGE_KEY, on ? '1' : '0'); } catch (e) {}
}

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
  }
  if (ctx.state === 'suspended') {
    try { ctx.resume().catch(() => {}); } catch (e) {}
  }
  if (!noiseBuf && ctx) {
    const len = Math.max(256, Math.round(ctx.sampleRate * 0.045));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    // Deterministic crisp impulse noise (no Math.random jitter between builds)
    let s = 0x7A31C9D5;
    for (let i = 0; i < len; i++) {
      s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      ch[i] = (((t ^ (t >>> 14)) >>> 0) / 2147483648) - 1;
    }
    noiseBuf = buf;
  }
  return ctx;
}

function armGestureUnlock() {
  if (gestureArmed || ctx) return;
  gestureArmed = true;
  const unlock = () => {
    if (!enabled) return;
    ensureContext();
    removeEventListener('pointerdown', unlock, true);
    removeEventListener('keydown', unlock, true);
    gestureArmed = false;
  };
  addEventListener('pointerdown', unlock, { capture: true, passive: true });
  addEventListener('keydown', unlock, { capture: true, passive: true });
}

function ready(fromGesture = false) {
  if (!enabled) return null;
  if (fromGesture) return ensureContext();
  if (!ctx) return null; // Never create AudioContext outside a user gesture
  if (ctx.state === 'suspended') return null;
  return ctx;
}

/** 1. Horological escapement tick (~3.2kHz damped impulse, 14ms) — drum verb baseline lock */
function playTick() {
  const nowMs = performance.now();
  if (nowMs - lastTickAt < 45) return;
  const ac = ready(false);
  if (!ac) return;
  lastTickAt = nowMs;
  const t = ac.currentTime;

  // Filtered micro-impulse burst
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(3200, t);
  bp.Q.setValueAtTime(8.5, t);
  const g1 = ac.createGain();
  g1.gain.setValueAtTime(0.075, t);
  g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);
  src.connect(bp).connect(g1).connect(ac.destination);
  src.start(t);
  src.stop(t + 0.016);

  // Subtle steel pallet-fork transient
  const osc = ac.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(3250, t);
  osc.frequency.exponentialRampToValueAtTime(1850, t + 0.012);
  const g2 = ac.createGain();
  g2.gain.setValueAtTime(0.032, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.013);
  osc.connect(g2).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.015);
}

/** 2. Damped brass relay click (~22ms) — Approve & Dispatch, Owner/Client, 1-Tap Reorder, Work Slip ticks */
function playClick(fromGesture = true) {
  const nowMs = performance.now();
  if (nowMs - lastClickAt < 40) return;
  const ac = ready(fromGesture);
  if (!ac) return;
  lastClickAt = nowMs;
  const t = ac.currentTime;

  // Crisp mechanical contact transient
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1900, t);
  bp.Q.setValueAtTime(4.2, t);
  const g1 = ac.createGain();
  g1.gain.setValueAtTime(0.065, t);
  g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.011);
  src.connect(bp).connect(g1).connect(ac.destination);
  src.start(t);
  src.stop(t + 0.013);

  // Warm damped brass relay body
  const osc = ac.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(440, t);
  osc.frequency.exponentialRampToValueAtTime(175, t + 0.022);
  const g2 = ac.createGain();
  g2.gain.setValueAtTime(0.072, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
  osc.connect(g2).connect(ac.destination);
  osc.start(t);
  osc.stop(t + 0.026);
}

/** 3. Soft machined brass latch (~42ms two-stage detent) — Beat 5 key-turn lock-in & Beat 4 monolith lamination */
function playLatch() {
  const nowMs = performance.now();
  if (nowMs - lastLatchAt < 180) return;
  const ac = ready(false);
  if (!ac) return;
  lastLatchAt = nowMs;
  const t = ac.currentTime;

  // Stage A: crisp initial detent engagement (10ms)
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2450, t);
  bp.Q.setValueAtTime(5.5, t);
  const g1 = ac.createGain();
  g1.gain.setValueAtTime(0.055, t);
  g1.gain.exponentialRampToValueAtTime(0.0001, t + 0.011);
  src.connect(bp).connect(g1).connect(ac.destination);
  src.start(t);
  src.stop(t + 0.013);

  // Stage B: damped machined brass seat (+13ms offset, 30ms decay)
  const t2 = t + 0.013;
  const osc1 = ac.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(590, t2);
  osc1.frequency.exponentialRampToValueAtTime(340, t2 + 0.028);
  const g2 = ac.createGain();
  g2.gain.setValueAtTime(0.082, t2);
  g2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.030);
  osc1.connect(g2).connect(ac.destination);
  osc1.start(t2);
  osc1.stop(t2 + 0.032);

  const osc2 = ac.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(1180, t2);
  osc2.frequency.exponentialRampToValueAtTime(820, t2 + 0.018);
  const g3 = ac.createGain();
  g3.gain.setValueAtTime(0.024, t2);
  g3.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.020);
  osc2.connect(g3).connect(ac.destination);
  osc2.start(t2);
  osc2.stop(t2 + 0.022);
}

export const sound = {
  tick: playTick,
  click: playClick,
  latch: playLatch,
  enabled: () => enabled,
  contextCreated: () => Boolean(ctx),
};

export function initSound(engine) {
  const btn = document.querySelector('.tb__sound');
  const label = btn?.querySelector('.tb__sound-v');
  const sr = btn?.querySelector('.tb__sound-sr');

  const apply = (on, fromUser = false) => {
    enabled = Boolean(on);
    if (btn) {
      btn.setAttribute('aria-pressed', String(enabled));
      btn.classList.toggle('is-on', enabled);
    }
    if (label) label.textContent = enabled ? 'Sound On' : 'Sound Off';
    if (sr) sr.textContent = enabled ? ', turn sound off' : ', turn sound on';
    if (enabled && fromUser) {
      ensureContext();
      playClick(true);
    } else if (enabled && !fromUser) {
      armGestureUnlock();
    }
  };

  // Strictly OFF by default unless user previously opted in via explicit click
  apply(readSaved(), false);

  btn?.addEventListener('click', () => {
    const next = !enabled;
    saveState(next);
    apply(next, true);
    engine?.emit?.('sound', next ? 'on' : 'off');
  });

  sound.toggle = () => { btn?.click(); };
  window.__sound = sound;
  return sound;
}
