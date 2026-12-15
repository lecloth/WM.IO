// "Cutting to the chase." — Architectural Sheet-Stack Bypass (Step 9F).
// Design language: Leica focal-plane shutter x late-90s Sony PS2 monolith x Palantir/Santalarch drafting stack.
// Strictly 2D Canvas + GPU CSS translate3d: ZERO 3rd WebGL context, ZERO backdrop-filter, ZERO gold, ZERO star-streaks.
// Three-phase choreography (~920ms):
//   Phase 1 (0–160ms):   Focal-plane shutter blades clamp shut at centerline (sound.latch + haptics.click).
//   Phase 2 (160–680ms): Orthographic blueprint sheet-stack tunnel + outer vertical vernier micrometer rails +
//                        dead-center Precision Cobalt reticle, "Cutting to the chase." clip-mask headline, and
//                        mechanical chapter stepper (01 ENTER -> 05 DIRECT LOCKED, sound.tick + haptics.tick(8)).
//                        At ~580ms (peak lock, 100% masked): silent scroll jump to #page-07 + ~90ms lock hold.
//   Phase 3 (680–920ms): Stage extinguishes into the horizontal seam; shutter blades split cleanly apart revealing
//                        #page-07 (sound.latch + haptics.tick(14)); overlay hides & cancels rAF (0 idle rAF).
import { sound } from './sound.js';
import { haptics } from './haptics.js';

export const HYPER_MS = 920;

const CHAPTERS = [
  { no: '01', code: 'SH.01', name: 'ENTER',     at: 0.195 },
  { no: '02', code: 'SH.02', name: 'HALLWAY',   at: 0.295 },
  { no: '03', code: 'SH.03', name: 'THE LOCK',  at: 0.398 },
  { no: '04', code: 'SH.04', name: 'THE BUILD', at: 0.505 },
  { no: '05', code: 'SH.05', name: 'DIRECT',    at: 0.614 },
];

// Normalized timeline checkpoints (HYPER_MS = 920ms)
const T = {
  clampEnd: 0.174,      // 160ms — shutter blades fully clamped
  stageIn: 0.165,       // 152ms — stage snaps visible under/at contact
  tunnelStart: 0.174,   // 160ms — orthographic sheet-stack overdrive begins
  tunnelLock: 0.625,    // 575ms — decelerated & locked on SH.05 / Z 05.00
  jumpAt: 0.630,        // 580ms — silent reposition while 100% covered
  holdEnd: 0.728,       // 670ms — ~90ms lock hold so eye registers 05 · DIRECT · LOCKED
  stageOut: 0.761,      // 700ms — HUD/tunnel extinguished cleanly into seam
  splitStart: 0.750,    // 690ms — shutter blades begin splitting apart
  detentAt: 0.761,      // 700ms — arrival latch detent as shutter opens
  splitEnd: 1.0,        // 920ms — blades fully retracted; hide & stop rAF
};

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const span = (t, a, b) => clamp((t - a) / (b - a));
const easeOutQuart = (x) => 1 - Math.pow(1 - x, 4);
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutCubic = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function palette(dark) {
  if (dark) {
    return {
      bg: '#0A0B0D',
      frameRgb: '200,205,214',     // #C8CDD6 brushed titanium
      ink: '#F2F4F8',
      inkRgb: '242,244,248',
      muted: '#8B919E',
      cobalt: '#6E9BE8',
      cobaltRgb: '110,155,232',
      gridMinor: 'rgba(200,205,214,0.036)',
      gridMajor: 'rgba(200,205,214,0.082)',
      railBg: '#0A0B0D',
      railEdge: 'rgba(200,205,214,0.26)',
      diag: 'rgba(200,205,214,0.11)',
    };
  }
  return {
    bg: '#F4F4F1',
    frameRgb: '14,16,20',          // #0E1014 crisp drafted ink
    ink: '#0E1014',
    inkRgb: '14,16,20',
    muted: '#666B75',
    cobalt: '#1E4482',
    cobaltRgb: '30,68,130',
    gridMinor: 'rgba(14,16,20,0.036)',
    gridMajor: 'rgba(14,16,20,0.082)',
    railBg: '#F4F4F1',
    railEdge: 'rgba(14,16,20,0.24)',
    diag: 'rgba(14,16,20,0.10)',
  };
}

function stepIndexAt(t) {
  let idx = 0;
  for (let i = 0; i < CHAPTERS.length; i++) {
    if (t >= CHAPTERS[i].at) idx = i;
  }
  return idx;
}

/**
 * Draw one frame of the Architectural Sheet-Stack Bypass at normalized progress t (0..1) into ctx (w x h device px).
 * Used both by live playHyperdrive() (with opts.hud = false, since live mode uses GPU CSS shutter blades + crisp DOM HUD)
 * and by site/dev/hyper.html & site/dev/assets.js (with opts.hud !== false for self-contained canvas preview).
 */
export function drawHyperdrive(ctx, w, h, t, opts = {}) {
  const dpr = Math.max(1, opts.dpr || 1);
  const px1 = Math.max(1, Math.round(opts.px1 || dpr));
  const half = (px1 % 2) * 0.5;
  const dark = Boolean(opts.dark);
  const pal = palette(dark);
  const standAlone = opts.hud !== false;
  const vw = w / dpr;
  const isCompact = vw < 640;
  const railW = Math.round((isCompact ? 30 : 54) * dpr);
  const innerL = railW;
  const innerR = w - railW;
  const innerW = Math.max(1, innerR - innerL);
  const cx = w * 0.5;
  const cy = h * 0.5;
  const snap = (v) => Math.round(v) + half;

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';

  // Standalone canvas preview: render Phase 1 clamp & Phase 3 split over transparent background
  if (standAlone) {
    ctx.clearRect(0, 0, w, h);
    if (t < T.clampEnd) {
      const k = easeOutQuart(span(t, 0, T.clampEnd));
      const bh = Math.ceil(cy * k);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, bh);
      ctx.fillRect(0, h - bh, w, bh);
      ctx.fillStyle = `rgba(${pal.frameRgb},0.42)`;
      ctx.fillRect(0, Math.max(0, bh - px1), w, px1);
      ctx.fillRect(0, Math.min(h - px1, h - bh), w, px1);
      return;
    }
    if (t > T.splitStart) {
      const k = 1 - easeOutExpo(span(t, T.splitStart, T.splitEnd));
      const bh = Math.ceil(cy * k);
      if (bh <= 0) return;
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, bh);
      ctx.fillRect(0, h - bh, w, bh);
      ctx.fillStyle = `rgba(${pal.cobaltRgb},${(0.45 * k + 0.15).toFixed(3)})`;
      ctx.fillRect(0, Math.max(0, bh - px1), w, px1);
      ctx.fillRect(0, Math.min(h - px1, h - bh), w, px1);
      return;
    }
  }

  // Solid matte drafting ground
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, w, h);

  // Travel progress & velocity across Phase 2 (160ms -> 575ms lock, held until 670ms)
  const u2 = span(t, T.tunnelStart, T.tunnelLock);
  const travel = easeInOutCubic(u2);           // 0..1 smoothly accelerating & locking at 1
  const vel = u2 > 0 && u2 < 1 ? 6 * u2 * (1 - u2) : 0; // peaks at 1.5 mid-run, 0 at lock
  const zCoord = 1 + 4 * travel;               // Z 01.00 -> Z 05.00
  const locked = t >= CHAPTERS[4].at;
  const activeStep = stepIndexAt(t);

  // 1. Subtle architectural drafting grid aligned to center
  const cell = Math.max(12 * dpr, Math.round(opts.u || (w / (isCompact ? 20 : 60))));
  ctx.fillStyle = pal.gridMinor;
  ctx.beginPath();
  for (let x = cx % cell; x < innerR; x += cell) {
    if (x <= innerL) continue;
    ctx.rect(Math.round(x), 0, px1, h);
  }
  for (let y = cy % cell; y < h; y += cell) {
    ctx.rect(innerL, Math.round(y), innerW, px1);
  }
  ctx.fill();

  const major = cell * 5;
  ctx.fillStyle = pal.gridMajor;
  ctx.beginPath();
  for (let x = cx - Math.floor((cx - innerL) / major) * major; x < innerR; x += major) {
    if (x <= innerL) continue;
    ctx.rect(Math.round(x), 0, px1, h);
  }
  for (let y = cy - Math.floor(cy / major) * major; y < h; y += major) {
    ctx.rect(innerL, Math.round(y), innerW, px1);
  }
  ctx.fill();

  // 2. Center orthographic axes + 4 vanishing corridor corner guide hairlines
  const vanW = innerW * 0.14;
  const vanH = h * 0.12;
  ctx.strokeStyle = pal.diag;
  ctx.lineWidth = px1;
  ctx.beginPath();
  // Vertical & horizontal datum centerlines
  ctx.moveTo(snap(cx), 0); ctx.lineTo(snap(cx), h);
  ctx.moveTo(innerL, snap(cy)); ctx.lineTo(innerR, snap(cy));
  // Perspective corner rails from vanishing rectangle to inner chamber corners
  ctx.moveTo(cx - vanW * 0.5, cy - vanH * 0.5); ctx.lineTo(innerL, 0);
  ctx.moveTo(cx + vanW * 0.5, cy - vanH * 0.5); ctx.lineTo(innerR, 0);
  ctx.moveTo(cx - vanW * 0.5, cy + vanH * 0.5); ctx.lineTo(innerL, h);
  ctx.moveTo(cx + vanW * 0.5, cy + vanH * 0.5); ctx.lineTo(innerR, h);
  ctx.stroke();

  // 3. Receding Rectangular Orthographic Blueprint Frames (SH.01..SH.05)
  ctx.save();
  ctx.beginPath();
  ctx.rect(innerL, 0, innerW, h);
  ctx.clip();

  const FRAME_COUNT = 10;
  const Z_SPAN = 4.6;
  const Z_NEAR = 0.42;
  const Z_TRAVEL = 3.92; // calibrated so at travel=1 the foreground sheet locks cleanly framing the viewport
  const focal = 0.56;
  const baseW = innerW * 0.90;
  const baseH = h * 0.84;
  const fontMono = `500 ${Math.round((isCompact ? 9 : 10) * dpr)}px "IBM Plex Mono", ui-monospace, monospace`;
  ctx.font = fontMono;
  ctx.textBaseline = 'top';

  // Build sorted depth list (far -> near) so foreground frames crisp over deeper sheets
  const frames = [];
  for (let i = 0; i < FRAME_COUNT; i++) {
    const raw = (i / FRAME_COUNT) * Z_SPAN - travel * Z_TRAVEL;
    let wrapped = ((raw % Z_SPAN) + Z_SPAN) % Z_SPAN;
    const z = Z_NEAR + wrapped;
    // Map each frame to a deterministic sheet index SH.01..SH.05
    const cycle = Math.floor((travel * Z_TRAVEL - (i / FRAME_COUNT) * Z_SPAN) / Z_SPAN);
    const sheetIdx = ((i + Math.abs(cycle) * 2) % 5);
    frames.push({ z, i, sheetIdx });
  }
  frames.sort((a, b) => b.z - a.z);

  // Identify the foreground-most frame within visible range for Cobalt active highlight
  let activeFrameIdx = -1;
  for (let k = frames.length - 1; k >= 0; k--) {
    const s = focal / frames[k].z;
    if (s >= 0.48 && s <= 1.06) { activeFrameIdx = k; break; }
  }

  const crossArm = Math.round((isCompact ? 4 : 6) * dpr);
  const velExt = Math.round(vel * (isCompact ? 4 : 8) * dpr);

  for (let k = 0; k < frames.length; k++) {
    const f = frames[k];
    const s = focal / f.z;
    if (s < 0.11 || s > 1.38) continue;

    const rw = baseW * s;
    const rh = baseH * s;
    const x0 = snap(cx - rw * 0.5);
    const y0 = snap(cy - rh * 0.5);
    const x1 = snap(cx + rw * 0.5);
    const y1 = snap(cy + rh * 0.5);
    const fw = x1 - x0;
    const fh = y1 - y0;

    // Smooth entry from vanishing point and exit past viewport bounds
    const nearFade = s > 0.98 ? clamp(1 - (s - 0.98) / 0.36) : 1;
    const farFade = clamp((s - 0.11) / 0.24);
    const isCobalt = k === activeFrameIdx || (locked && s >= 0.72 && s <= 1.04);
    const baseA = (0.14 + 0.44 * clamp(s)) * nearFade * farFade;
    if (baseA <= 0.01) continue;

    // Main orthographic sheet perimeter hairline
    ctx.lineWidth = isCobalt && locked ? Math.max(px1, Math.round(1.5 * dpr)) : px1;
    ctx.strokeStyle = isCobalt
      ? `rgba(${pal.cobaltRgb},${Math.min(0.92, baseA * 1.45).toFixed(3)})`
      : `rgba(${pal.frameRgb},${baseA.toFixed(3)})`;
    ctx.strokeRect(x0, y0, fw, fh);

    // Corner '+' registration crosshairs on every readable sheet
    if (s > 0.20) {
      const ca = Math.min(0.95, baseA * 1.35);
      ctx.lineWidth = px1;
      ctx.strokeStyle = isCobalt
        ? `rgba(${pal.cobaltRgb},${ca.toFixed(3)})`
        : `rgba(${pal.frameRgb},${ca.toFixed(3)})`;
      ctx.beginPath();
      const arm = crossArm;
      // Top-left, top-right, bottom-left, bottom-right '+' marks
      const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
      for (let c = 0; c < 4; c++) {
        const [qx, qy] = corners[c];
        ctx.moveTo(qx - arm, qy); ctx.lineTo(qx + arm, qy);
        ctx.moveTo(qx, qy - arm); ctx.lineTo(qx, qy + arm);
      }
      // Center edge calibration ticks (top, bottom, left, right) on mid/foreground sheets
      if (s > 0.34) {
        const tk = Math.round(4 * dpr);
        const mx = snap(cx), my = snap(cy);
        ctx.moveTo(mx, y0); ctx.lineTo(mx, y0 + tk);
        ctx.moveTo(mx, y1); ctx.lineTo(mx, y1 - tk);
        ctx.moveTo(x0, my); ctx.lineTo(x0 + tk, my);
        ctx.moveTo(x1, my); ctx.lineTo(x1 - tk, my);
      }
      // Subtle orthogonal velocity corner ticks during overdrive (strictly 90-deg architectural)
      if (velExt > 0 && s > 0.36) {
        ctx.moveTo(x0, y0); ctx.lineTo(x0 + velExt, y0);
        ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + velExt);
        ctx.moveTo(x1, y0); ctx.lineTo(x1 - velExt, y0);
        ctx.moveTo(x1, y0); ctx.lineTo(x1, y0 + velExt);
        ctx.moveTo(x0, y1); ctx.lineTo(x0 + velExt, y1);
        ctx.moveTo(x0, y1); ctx.lineTo(x0, y1 - velExt);
        ctx.moveTo(x1, y1); ctx.lineTo(x1 - velExt, y1);
        ctx.moveTo(x1, y1); ctx.lineTo(x1, y1 - velExt);
      }
      ctx.stroke();
    }

    // Architectural sheet code stamp (top-left inner corner: SH.01..SH.05) + miniature title-block notch (bottom-right)
    if (s > 0.38 && s < 1.08) {
      const stampIdx = locked && isCobalt ? 4 : (isCobalt ? activeStep : f.sheetIdx);
      const pad = Math.round((isCompact ? 7 : 10) * dpr);
      const stampA = Math.min(0.88, baseA * (isCobalt ? 1.55 : 1.05));
      ctx.fillStyle = isCobalt
        ? `rgba(${pal.cobaltRgb},${stampA.toFixed(3)})`
        : `rgba(${pal.frameRgb},${(stampA * 0.72).toFixed(3)})`;
      ctx.textAlign = 'left';
      ctx.fillText(CHAPTERS[stampIdx].code, x0 + pad, y0 + pad * 0.8);

      if (!isCompact && s > 0.56) {
        ctx.textAlign = 'right';
        ctx.fillStyle = `rgba(${pal.frameRgb},${(stampA * 0.48).toFixed(3)})`;
        ctx.fillText(`${CHAPTERS[stampIdx].no}/05`, x1 - pad, y0 + pad * 0.8);
      }

      // Miniature architectural title-block corner box (bottom-right of sheet)
      if (s > 0.50) {
        const tbW = Math.round((isCompact ? 26 : 52) * dpr * Math.min(1, s));
        const tbH = Math.round((isCompact ? 10 : 16) * dpr * Math.min(1, s));
        ctx.strokeStyle = isCobalt
          ? `rgba(${pal.cobaltRgb},${(baseA * 0.85).toFixed(3)})`
          : `rgba(${pal.frameRgb},${(baseA * 0.55).toFixed(3)})`;
        ctx.lineWidth = px1;
        ctx.beginPath();
        ctx.moveTo(x1 - tbW, y1);
        ctx.lineTo(x1 - tbW, y1 - tbH);
        ctx.lineTo(x1, y1 - tbH);
        ctx.stroke();
      }
    }
  }
  ctx.restore();

  // 4. Outer Left & Right Vertical Vernier Micrometer Ruler Rails
  ctx.fillStyle = pal.railBg;
  ctx.fillRect(0, 0, railW, h);
  ctx.fillRect(innerR, 0, railW, h);

  // Vertical rail boundary hairlines
  ctx.strokeStyle = pal.railEdge;
  ctx.lineWidth = px1;
  ctx.beginPath();
  ctx.moveTo(snap(innerL), 0); ctx.lineTo(snap(innerL), h);
  ctx.moveTo(snap(innerR), 0); ctx.lineTo(snap(innerR), h);
  ctx.stroke();

  // Calibrated 1mm / 5mm / 10mm vernier ticks scrolling downward in sync with zCoord
  const step1 = Math.max(4, Math.round((isCompact ? 5 : 6) * dpr));
  const pxPerZ = step1 * 30; // 30 minor ticks per 1.00 Z unit -> crisp 0.50 / 1.00 major graduations
  const scrollPx = (zCoord - 1) * pxPerZ; // increases smoothly -> ticks scroll DOWNWARD

  const tickMinor = Math.round((isCompact ? 5 : 6) * dpr);
  const tickMid = Math.round((isCompact ? 9 : 12) * dpr);
  const tickMajor = Math.round((isCompact ? 14 : 18) * dpr);

  // Batch minor & medium/major ticks for crisp rendering
  const startIdx = Math.floor((-cy - scrollPx) / step1) - 1;
  const endIdx = Math.ceil((cy - scrollPx) / step1) + 1;

  ctx.lineWidth = px1;
  ctx.strokeStyle = `rgba(${pal.frameRgb},0.28)`;
  ctx.beginPath();
  for (let n = startIdx; n <= endIdx; n++) {
    if (n % 5 === 0) continue;
    const y = snap(cy + n * step1 + scrollPx);
    if (y < 0 || y > h) continue;
    ctx.moveTo(innerL, y); ctx.lineTo(innerL - tickMinor, y);
    ctx.moveTo(innerR, y); ctx.lineTo(innerR + tickMinor, y);
  }
  ctx.stroke();

  ctx.strokeStyle = `rgba(${pal.frameRgb},0.62)`;
  ctx.beginPath();
  for (let n = startIdx; n <= endIdx; n++) {
    if (n % 5 !== 0) continue;
    const y = snap(cy + n * step1 + scrollPx);
    if (y < 0 || y > h) continue;
    const len = n % 10 === 0 ? tickMajor : tickMid;
    ctx.moveTo(innerL, y); ctx.lineTo(innerL - len, y);
    ctx.moveTo(innerR, y); ctx.lineTo(innerR + len, y);
  }
  ctx.stroke();

  // Scrolling vernier elevation coordinates along the rails (every 15 ticks = 0.50 Z units)
  if (!isCompact) {
    ctx.font = `400 ${Math.round(8.5 * dpr)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillStyle = pal.muted;
    ctx.textBaseline = 'middle';
    for (let n = startIdx; n <= endIdx; n++) {
      if (n % 15 !== 0) continue;
      const y = cy + n * step1 + scrollPx;
      if (y < 14 * dpr || y > h - 14 * dpr || Math.abs(y - cy) < 16 * dpr) continue;
      const zVal = 1 - n / 30;
      const label = zVal >= 0 ? `0${Math.min(9.9, Math.abs(zVal)).toFixed(1)}` : `00.0`;
      ctx.textAlign = 'left';
      ctx.fillText(label, Math.round(7 * dpr), y);
      ctx.textAlign = 'right';
      ctx.fillText(label, w - Math.round(7 * dpr), y);
    }
  }

  // Fixed centerline Precision Cobalt vernier datum index on both rails
  const ptr = Math.round((isCompact ? 4 : 5) * dpr);
  ctx.fillStyle = pal.cobalt;
  ctx.strokeStyle = pal.cobalt;
  ctx.lineWidth = Math.max(px1, Math.round(1.5 * dpr));
  ctx.beginPath();
  ctx.moveTo(0, snap(cy)); ctx.lineTo(innerL, snap(cy));
  ctx.moveTo(innerR, snap(cy)); ctx.lineTo(w, snap(cy));
  ctx.stroke();

  // Machined cobalt pointer triangles pointing inward at centerline
  ctx.beginPath();
  ctx.moveTo(innerL + ptr, cy);
  ctx.lineTo(innerL, cy - ptr * 0.72);
  ctx.lineTo(innerL, cy + ptr * 0.72);
  ctx.closePath();
  ctx.moveTo(innerR - ptr, cy);
  ctx.lineTo(innerR, cy - ptr * 0.72);
  ctx.lineTo(innerR, cy + ptr * 0.72);
  ctx.closePath();
  ctx.fill();

  // Live Z-elevation readout pill on left & right rails (desktop)
  if (!isCompact) {
    const pillH = Math.round(18 * dpr);
    const pillY = Math.round(cy - pillH * 0.5);
    const pillW = railW - Math.round(6 * dpr);
    ctx.fillStyle = pal.bg;
    ctx.fillRect(Math.round(3 * dpr), pillY, pillW, pillH);
    ctx.fillRect(innerR + Math.round(3 * dpr), pillY, pillW, pillH);
    ctx.strokeStyle = pal.cobalt;
    ctx.lineWidth = px1;
    ctx.strokeRect(snap(3 * dpr), snap(pillY), pillW, pillH);
    ctx.strokeRect(snap(innerR + 3 * dpr), snap(pillY), pillW, pillH);

    ctx.font = `500 ${Math.round(8.5 * dpr)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillStyle = pal.cobalt;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(`Z${zCoord.toFixed(2)}`, Math.round(3 * dpr) + pillW * 0.5, cy + 0.5 * dpr);
    ctx.fillText(CHAPTERS[activeStep].code, innerR + Math.round(3 * dpr) + pillW * 0.5, cy + 0.5 * dpr);
  }

  // 5. Standalone preview HUD (only when drawHyperdrive is used directly in site/dev/hyper.html or assets.js)
  if (standAlone) {
    const boxW = Math.min(Math.round(420 * dpr), innerW - Math.round(28 * dpr));
    const boxH = Math.round((isCompact ? 112 : 132) * dpr);
    const bx = Math.round(cx - boxW * 0.5);
    const by = Math.round(cy - boxH * 0.5);

    ctx.fillStyle = pal.bg;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = `rgba(${pal.frameRgb},0.18)`;
    ctx.lineWidth = px1;
    ctx.strokeRect(snap(bx), snap(by), boxW, boxH);

    // Cobalt reticle corner brackets ┌ ┐ └ ┘
    const padOut = Math.round((locked ? 4 : 7) * dpr);
    const arm = Math.round(12 * dpr);
    const rx0 = snap(bx - padOut), ry0 = snap(by - padOut);
    const rx1 = snap(bx + boxW + padOut), ry1 = snap(by + boxH + padOut);
    ctx.strokeStyle = pal.cobalt;
    ctx.lineWidth = Math.max(px1, Math.round(1.5 * dpr));
    ctx.beginPath();
    ctx.moveTo(rx0, ry0 + arm); ctx.lineTo(rx0, ry0); ctx.lineTo(rx0 + arm, ry0);
    ctx.moveTo(rx1 - arm, ry0); ctx.lineTo(rx1, ry0); ctx.lineTo(rx1, ry0 + arm);
    ctx.moveTo(rx0, ry1 - arm); ctx.lineTo(rx0, ry1); ctx.lineTo(rx0 + arm, ry1);
    ctx.moveTo(rx1 - arm, ry1); ctx.lineTo(rx1, ry1); ctx.lineTo(rx1, ry1 - arm);
    ctx.stroke();

    // Headline
    ctx.fillStyle = pal.ink;
    ctx.font = `400 ${Math.round((isCompact ? 22 : 34) * dpr)}px "Switzer", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Cutting to the chase.', cx, cy - Math.round(6 * dpr));

    // Mechanical stepper readout
    const ch = CHAPTERS[activeStep];
    ctx.font = `500 ${Math.round((isCompact ? 9.5 : 11) * dpr)}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.fillStyle = locked ? pal.cobalt : pal.muted;
    const stepText = locked ? '05 · DIRECT · LOCKED' : `${ch.no} · ${ch.name}`;
    ctx.fillText(stepText, cx, by + boxH - Math.round(20 * dpr));
  }
}

// ---------- Persistent zero-idle DOM overlay (created once lazily, hidden & stopped when idle) ----------
let dom = null;
function ensureDom() {
  if (dom) return dom;
  const root = document.createElement('div');
  root.className = 'bypass';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = `
    <div class="bypass__blade bypass__blade--top"><i class="bypass__edge"></i></div>
    <div class="bypass__blade bypass__blade--bot"><i class="bypass__edge"></i></div>
    <div class="bypass__seam"></div>
    <div class="bypass__stage">
      <canvas class="bypass__canvas"></canvas>
      <div class="bypass__hud">
        <div class="bypass__reticle">
          <i class="bypass__brk bypass__brk--tl"></i>
          <i class="bypass__brk bypass__brk--tr"></i>
          <i class="bypass__brk bypass__brk--bl"></i>
          <i class="bypass__brk bypass__brk--br"></i>
          <div class="bypass__meta mono">
            <span class="bypass__tag">SHEET-STACK BYPASS</span>
            <span class="bypass__z">Z 01.00</span>
          </div>
          <div class="bypass__mask">
            <p class="bypass__h display">Cutting to the chase.</p>
          </div>
          <div class="bypass__foot mono">
            <div class="bypass__pips" aria-hidden="true">
              <span class="bypass__pip" data-s="0">01</span>
              <span class="bypass__pip" data-s="1">02</span>
              <span class="bypass__pip" data-s="2">03</span>
              <span class="bypass__pip" data-s="3">04</span>
              <span class="bypass__pip" data-s="4">05</span>
            </div>
            <div class="bypass__step">
              <i class="bypass__dot"></i>
              <span class="bypass__chap">01 · ENTER</span>
              <span class="bypass__state">BYPASS</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.body.append(root);
  dom = {
    root,
    top: root.querySelector('.bypass__blade--top'),
    bot: root.querySelector('.bypass__blade--bot'),
    seam: root.querySelector('.bypass__seam'),
    stage: root.querySelector('.bypass__stage'),
    canvas: root.querySelector('.bypass__canvas'),
    reticle: root.querySelector('.bypass__reticle'),
    z: root.querySelector('.bypass__z'),
    h: root.querySelector('.bypass__h'),
    pips: [...root.querySelectorAll('.bypass__pip')],
    chap: root.querySelector('.bypass__chap'),
    state: root.querySelector('.bypass__state'),
  };
  return dom;
}

// ---------- Full-screen Bypass Controller ----------
let current = null;
let currentPhase = 'idle';

const BLOCK_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/**
 * Play the Architectural Sheet-Stack Bypass (~920ms).
 * jump() is called once at ~580ms while 100% of the viewport is masked.
 * Reduced motion executes an instant clean jump with zero shutter/tunnel motion.
 */
export function playHyperdrive({ jump = () => {}, onDone = null, reduced = false, engine = null } = {}) {
  if (current) return current;
  const isReduced = Boolean(reduced || matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (isReduced) {
    try { jump(); } catch (e) { console.error('[bypass] jump', e); }
    try { onDone?.(); } catch (e) { console.error('[bypass] onDone', e); }
    return Promise.resolve();
  }

  current = new Promise((resolve) => {
    const ui = ensureDom();
    const docEl = document.documentElement;
    const dark = docEl.dataset.theme === 'dark';

    // Capture viewport dimensions ONCE before the rAF loop (zero layout reads inside rAF)
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const vw = docEl.clientWidth || window.innerWidth;
    const vh = window.innerHeight;
    const W = Math.max(1, Math.round(vw * dpr));
    const H = Math.max(1, Math.round(vh * dpr));
    const uDev = ((window.__grid?.u) || (vw / (vw < 640 ? 20 : 65))) * dpr;

    if (ui.canvas.width !== W || ui.canvas.height !== H) {
      ui.canvas.width = W;
      ui.canvas.height = H;
    }
    ui.canvas.style.width = `${vw}px`;
    ui.canvas.style.height = `${vh}px`;

    const ctx = ui.canvas.getContext('2d', { alpha: false });
    const drawOpts = { u: uDev, px1: Math.max(1, Math.round(dpr)), dpr, dark, hud: false };

    // Block user wheel/touch/key scroll during the 920ms run WITHOUT toggling overflow:hidden (0px scrollbar/#strip drift)
    const blockWheel = (e) => { if (e.cancelable) e.preventDefault(); };
    const blockKey = (e) => { if (BLOCK_KEYS.has(e.key) && e.cancelable) e.preventDefault(); };
    window.addEventListener('wheel', blockWheel, { passive: false, capture: true });
    window.addEventListener('touchmove', blockWheel, { passive: false, capture: true });
    window.addEventListener('keydown', blockKey, { passive: false, capture: true });

    // Cancel any active Lenis inertia cleanly before shutter clamp
    if (engine?.lenis) {
      try { engine.lenis.scrollTo(window.scrollY, { immediate: true, force: true }); } catch (e) {}
    }

    // Tactile opening cue: focal-plane shutter clamp
    haptics.unlock();
    haptics.click();
    sound.latch();

    // Reset DOM state for Phase 1
    docEl.classList.add('bypass-active');
    ui.root.classList.remove('is-locked');
    ui.root.classList.add('is-open');
    ui.root.style.display = 'block';
    ui.root.style.pointerEvents = 'auto';
    ui.top.style.transform = 'translate3d(0, -100%, 0)';
    ui.bot.style.transform = 'translate3d(0, 100%, 0)';
    ui.seam.style.opacity = '0';
    ui.stage.style.opacity = '0';
    ui.h.style.transform = 'translate3d(0, 108%, 0)';
    ui.z.textContent = 'Z 01.00';
    ui.chap.textContent = '01 · ENTER';
    ui.state.textContent = 'BYPASS';
    ui.pips.forEach((p, i) => {
      p.classList.toggle('is-cur', i === 0);
      p.classList.remove('is-done', 'is-lock');
    });

    let jumped = false;
    let detentFired = false;
    let lastStep = -1;
    let rafId = 0;
    let t0 = performance.now();
    currentPhase = 'clamp';

    const doJump = () => {
      if (jumped) return;
      jumped = true;
      try { jump(); } catch (e) { console.error('[bypass] jump', e); }
    };

    const cleanup = () => {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      doJump();
      window.removeEventListener('wheel', blockWheel, { capture: true });
      window.removeEventListener('touchmove', blockWheel, { capture: true });
      window.removeEventListener('keydown', blockKey, { capture: true });
      docEl.classList.remove('bypass-active');
      ui.root.classList.remove('is-open', 'is-locked');
      ui.root.style.display = 'none';
      ui.root.style.pointerEvents = 'none';
      ui.stage.style.opacity = '0';
      ui.seam.style.opacity = '0';
      currentPhase = 'idle';
      current = null;
      try { onDone?.(); } catch (e) { console.error('[bypass] onDone', e); }
      resolve();
    };

    const step = (now) => {
      rafId = 0;
      const t = clamp((now - t0) / HYPER_MS);

      // Phase 1 (0–160ms): Focal-plane shutter blades clamp shut at vertical centerline
      if (t <= T.clampEnd) {
        currentPhase = 'clamp';
        const k = easeOutQuart(span(t, 0, T.clampEnd));
        const pct = ((1 - k) * 100).toFixed(3);
        ui.top.style.transform = `translate3d(0, -${pct}%, 0)`;
        ui.bot.style.transform = `translate3d(0, ${pct}%, 0)`;
        // Crisp seam glint right as blades contact
        ui.seam.style.opacity = k > 0.86 ? ((k - 0.86) / 0.14 * 0.85).toFixed(3) : '0';
        if (t >= T.stageIn) {
          drawHyperdrive(ctx, W, H, t, drawOpts);
          ui.stage.style.opacity = span(t, T.stageIn, T.clampEnd).toFixed(3);
        }
      } else if (t < T.splitStart) {
        // Phase 2 (160–690ms): Orthographic sheet-stack tunnel + vernier overdrive + lock hold
        currentPhase = t < T.tunnelLock ? 'tunnel' : 'lock';
        ui.top.style.transform = 'translate3d(0, 0%, 0)';
        ui.bot.style.transform = 'translate3d(0, 0%, 0)';

        // Render high-DPI 2D canvas sheet-stack & vernier rails
        drawHyperdrive(ctx, W, H, Math.min(t, T.holdEnd), drawOpts);

        // Stage opacity: 1.0 during tunnel & hold, crisp extinguish into horizontal seam right before split
        if (t <= T.holdEnd) {
          ui.stage.style.opacity = '1';
          ui.seam.style.opacity = '0';
        } else {
          const out = span(t, T.holdEnd, T.stageOut);
          ui.stage.style.opacity = (1 - out).toFixed(3);
          ui.seam.style.opacity = Math.sin(out * Math.PI).toFixed(3);
        }

        // Switzer clip-mask headline rise (160–285ms)
        const hK = easeOutQuart(span(t, T.tunnelStart, 0.310));
        ui.h.style.transform = `translate3d(0, ${((1 - hK) * 108).toFixed(2)}%, 0)`;

        // Live vernier Z coordinate in DOM telemetry header
        const u2 = span(t, T.tunnelStart, T.tunnelLock);
        const zVal = 1 + 4 * easeInOutCubic(u2);
        ui.z.textContent = `Z ${zVal.toFixed(2).padStart(5, '0')}`;

        // Mechanical chapter stepper (01 ENTER -> 05 · DIRECT · LOCKED) with spaced audio/haptic ticks
        const sIdx = stepIndexAt(t);
        if (sIdx !== lastStep) {
          lastStep = sIdx;
          const ch = CHAPTERS[sIdx];
          const isLock = sIdx === CHAPTERS.length - 1;
          ui.chap.textContent = isLock ? '05 · DIRECT · LOCKED' : `${ch.no} · ${ch.name}`;
          ui.state.textContent = isLock ? 'LOCKED' : 'BYPASS';
          ui.root.classList.toggle('is-locked', isLock);
          ui.pips.forEach((p, i) => {
            p.classList.toggle('is-done', i < sIdx);
            p.classList.toggle('is-cur', i === sIdx && !isLock);
            p.classList.toggle('is-lock', i === sIdx && isLock);
          });
          sound.tick();
          haptics.tick(8);
        }

        // Silent reposition at peak lock (~580ms) while viewport is 100% masked
        if (t >= T.jumpAt) doJump();
      } else {
        // Phase 3 (690–920ms): Shutter blades split cleanly apart revealing #page-07
        currentPhase = 'split';
        doJump();
        if (!detentFired && t >= T.detentAt) {
          detentFired = true;
          sound.latch();
          haptics.tick(14);
        }
        const outStage = span(t, T.holdEnd, T.stageOut);
        ui.stage.style.opacity = outStage >= 1 ? '0' : (1 - outStage).toFixed(3);

        const sk = easeOutExpo(span(t, T.splitStart, T.splitEnd));
        const pct = (sk * 100).toFixed(3);
        ui.top.style.transform = `translate3d(0, -${pct}%, 0)`;
        ui.bot.style.transform = `translate3d(0, ${pct}%, 0)`;
        ui.seam.style.opacity = sk < 0.18 ? ((1 - sk / 0.18) * 0.75).toFixed(3) : '0';
      }

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        cleanup();
      }
    };

    rafId = requestAnimationFrame((now) => {
      t0 = now;
      step(now);
    });
  });

  return current;
}

if (typeof window !== 'undefined') {
  window.__hyper = {
    playing: () => Boolean(current),
    phase: () => currentPhase,
  };
}
