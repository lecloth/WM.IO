// Coupled Dual-Gear Horological Mechanism (High-DPI 2D Canvas — strictly NO WebGL context).
// Pre-renders CNC-machined brushed titanium/steel involute gear sprites once at init/theme/DPR/font change:
//   - Gear A (Drive Wheel, 30T): locked directly to scroll across 5 detents (72° spacing -> 0°, 72°, 144°, 216°, 288°)
//   - Gear B (Follower Wheel, 20T): physically meshed at exact pitch-circle contact (ratio -3:2 -> 0°, -108°, -216°, -324°, -432°)
//     with damped spring-inertia follow-through (~260ms settle lag) and 0 idle rAF ticks once locked.
// Mounted 100% inside the recessed dark exhibition cavity (#07080B Carbon / #0D0F14 Paper):
//   - Visible machined steel drive shafts + wall bearing collars coupling Bay 1 -> Gear A and Gear B -> Bay 3
//   - Dark recessed spoke cutouts (#161920) with bright 1px chamfered specular bevels along every tooth & spoke edge
//   - Watchmaker circular center hubs with slotted micro-screws & engraved degree ticks
//   - Stationary top-left screen-space specular sheen across rotating teeth
//   - Upper-wall anchored escapement pawl + two crisp 5px Precision Cobalt bezel calibration ticks (zero blue line over teeth).

const TAU = Math.PI * 2;
const DEG = 180 / Math.PI;
const ALPHA = 20 * Math.PI / 180; // Standard 20° involute pressure angle
const INV_ALPHA = Math.tan(ALPHA) - ALPHA;

const ZA = 30;
const ZB = 20;
const RATIO = -ZA / ZB; // -1.5 (A 144.0° -> B -216.0°)
const DETENT_RAD = TAU / 5; // 72° per verb detent

// Damped spring-inertia parameters: zeta=0.86, omega=22.0 -> crisp ~255-275ms horological lag, 0 idle rAF once locked
const OMEGA = 22.0;
const ZETA = 0.86;
const STOP_EPS = 0.003;
const VEL_EPS = 0.012;

const F_MONO = "'IBM Plex Mono', ui-monospace, monospace";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Build a mathematically accurate involute tooth path centered at (0, 0). Tooth 0 is centered at angle 0. */
function traceInvoluteGear(ctx, z, m, inset = 0) {
  const rp = (m * z) / 2;
  const rb = rp * Math.cos(ALPHA);
  const ra = rp + 0.92 * m - inset;
  const rf = rp - 1.18 * m + inset * 0.5;
  const pitch = TAU / z;
  const sp = pitch * 0.482; // slight running clearance for crisp visual mesh
  const halfBase = sp / 2 + INV_ALPHA;
  const invAt = (r) => {
    const q = Math.max(1, r / rb);
    return Math.sqrt(q * q - 1) - Math.acos(1 / q);
  };
  const rStart = Math.max(rf, rb);
  const steps = 6;

  ctx.beginPath();
  for (let k = 0; k < z; k++) {
    const c = k * pitch;
    const rootL = c - halfBase - 0.035 * pitch;
    const rootR = c + halfBase + 0.035 * pitch;
    const rx0 = rf * Math.cos(rootL), ry0 = rf * Math.sin(rootL);
    if (k === 0) ctx.moveTo(rx0, ry0);
    else ctx.lineTo(rx0, ry0);

    // Left flank ascending from rStart -> ra
    for (let s = 0; s <= steps; s++) {
      const r = rStart + (ra - rStart) * (s / steps);
      const a = c - (halfBase - invAt(r));
      ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    // Right flank descending from ra -> rStart
    for (let s = steps; s >= 0; s--) {
      const r = rStart + (ra - rStart) * (s / steps);
      const a = c + (halfBase - invAt(r));
      ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    ctx.lineTo(rf * Math.cos(rootR), rf * Math.sin(rootR));
    // Root valley arc to next tooth
    const nextRootL = (k + 1) * pitch - halfBase - 0.035 * pitch;
    ctx.arc(0, 0, rf, rootR, nextRootL, false);
  }
  ctx.closePath();
  return { rp, rb, ra, rf };
}

/** Trace one rounded annular sector pocket between rIn and rOut, angles a0..a1 */
function traceSectorWindow(ctx, rIn, rOut, a0, a1, padR = 3) {
  const daIn = padR / Math.max(1, rIn);
  const daOut = padR / Math.max(1, rOut);
  const a0i = a0 + daIn, a1i = a1 - daIn;
  const a0o = a0 + daOut, a1o = a1 - daOut;
  if (a1i <= a0i || a1o <= a0o) return false;
  ctx.beginPath();
  ctx.arc(0, 0, rOut, a0o, a1o, false);
  ctx.arc(0, 0, rIn, a1i, a0i, true);
  ctx.closePath();
  return true;
}

/** Pre-render a single high-DPI CNC-machined titanium/steel gear sprite onto an offscreen canvas */
function bakeGearSprite({ z, m, dpr, dark, spokes, isDrive }) {
  const rp = (m * z) / 2;
  const ra = rp + 0.92 * m;
  const rf = rp - 1.18 * m;
  const pad = Math.ceil(m * 1.4 + 4);
  const logicalSize = Math.ceil((ra + pad) * 2);
  const pxSize = Math.max(4, Math.ceil(logicalSize * dpr));

  const c = document.createElement('canvas');
  c.width = pxSize;
  c.height = pxSize;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const cx = logicalSize / 2;
  const cy = logicalSize / 2;
  g.translate(cx, cy);

  // Machined brushed titanium/steel face engineered to pop against the dark recessed obsidian cavity
  const pal = dark ? {
    rimHi: '#9099AA',
    rimMid: '#636C7C',
    rimLo: '#3B424F',
    webFill: '#4C5463',
    pocketBg: '#161920',
    pocketDeep: '#0D1015',
    chamferHi: 'rgba(242, 244, 248, 0.72)',
    chamferMid: 'rgba(200, 205, 214, 0.42)',
    bevelLo: 'rgba(5, 6, 9, 0.88)',
    ink: 'rgba(12, 15, 20, 0.92)',
    etch: 'rgba(232, 236, 244, 0.46)',
    hubOuter: '#7F8899',
    hubMid: '#515A69',
    hubInner: '#2B303B',
    bore: '#0A0B0D',
    screwFill: '#A4AEBE',
    screwSlot: 'rgba(10, 12, 16, 0.92)',
    screwHi: 'rgba(255, 255, 255, 0.76)',
    grainHi: 'rgba(248, 250, 255, ',
    grainLo: 'rgba(10, 12, 18, ',
    label: 'rgba(242, 244, 248, 0.78)',
  } : {
    rimHi: '#B0B8C7',
    rimMid: '#808A9B',
    rimLo: '#535C6B',
    webFill: '#6A7383',
    pocketBg: '#161920',
    pocketDeep: '#0E1117',
    chamferHi: 'rgba(255, 255, 255, 0.84)',
    chamferMid: 'rgba(220, 226, 236, 0.50)',
    bevelLo: 'rgba(8, 10, 14, 0.84)',
    ink: 'rgba(14, 17, 22, 0.88)',
    etch: 'rgba(244, 246, 250, 0.52)',
    hubOuter: '#9DA6B6',
    hubMid: '#6A7384',
    hubInner: '#3A414E',
    bore: '#0D0F14',
    screwFill: '#C2CAD6',
    screwSlot: 'rgba(12, 14, 18, 0.88)',
    screwHi: 'rgba(255, 255, 255, 0.86)',
    grainHi: 'rgba(255, 255, 255, ',
    grainLo: 'rgba(14, 17, 24, ',
    label: 'rgba(248, 250, 255, 0.82)',
  };

  // 1. Involute body base brushed titanium metallic gradient
  traceInvoluteGear(g, z, m);
  g.save();
  g.clip();

  const bodyGrad = g.createRadialGradient(-ra * 0.22, -ra * 0.22, ra * 0.06, 0, 0, ra);
  bodyGrad.addColorStop(0.00, pal.rimHi);
  bodyGrad.addColorStop(0.54, pal.rimMid);
  bodyGrad.addColorStop(0.88, pal.rimLo);
  bodyGrad.addColorStop(1.00, pal.rimMid);
  g.fillStyle = bodyGrad;
  g.fillRect(-ra - 2, -ra - 2, (ra + 2) * 2, (ra + 2) * 2);

  // 2. Procedural concentric radial satin-lathe grain
  const rnd = mulberry32(isDrive ? 0x31A79C11 : 0x62B4E823);
  const ringStep = Math.max(0.55, ra / 150);
  for (let r = rf * 0.16; r <= ra; r += ringStep) {
    const hi = rnd() > 0.46;
    const a = (0.03 + rnd() * 0.085).toFixed(3);
    g.strokeStyle = `${hi ? pal.grainHi : pal.grainLo}${a})`;
    g.lineWidth = Math.max(0.45, ringStep * (0.55 + rnd() * 0.65));
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }
  // Fine radial brushed lathe sheen passes on outer toothed flange
  for (let i = 0; i < 56; i++) {
    const a0 = rnd() * TAU;
    const spanA = 0.18 + rnd() * 0.72;
    const r = rf * 0.68 + rnd() * (ra - rf * 0.68);
    g.strokeStyle = `${rnd() > 0.48 ? pal.grainHi : pal.grainLo}${(0.04 + rnd() * 0.075).toFixed(3)})`;
    g.lineWidth = 0.75;
    g.beginPath();
    g.arc(0, 0, r, a0, a0 + spanA);
    g.stroke();
  }

  // 3. Recessed stepped web ring inside outer rim
  const rRimIn = rf * 0.80;
  const rWebOut = rf * 0.765;
  const rHubOut = rf * 0.34;
  g.fillStyle = pal.webFill;
  g.beginPath();
  g.arc(0, 0, rRimIn, 0, TAU);
  g.fill();

  for (let r = rHubOut; r <= rRimIn; r += Math.max(0.75, ringStep * 1.15)) {
    g.strokeStyle = `${rnd() > 0.5 ? pal.grainHi : pal.grainLo}${(0.025 + rnd() * 0.055).toFixed(3)})`;
    g.lineWidth = 0.6;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
  }

  // Subtle bright 1px CNC chamfer bevel along every involute tooth flank (inset inside clip)
  traceInvoluteGear(g, z, m, 0.55);
  g.strokeStyle = pal.chamferHi;
  g.lineWidth = 1.05;
  g.lineJoin = 'round';
  g.stroke();
  g.restore();

  // 4. Dark recessed CNC spoke cutouts (#161920) with inner wall depth & bright 1px chamfered specular bevels
  const rCutIn = rf * 0.39;
  const rCutOut = rf * 0.725;
  const spokeHalf = (TAU / spokes) * (isDrive ? 0.115 : 0.13);
  const windows = [];
  for (let i = 0; i < spokes; i++) {
    const a0 = (i * TAU) / spokes + spokeHalf;
    const a1 = ((i + 1) * TAU) / spokes - spokeHalf;
    windows.push([a0, a1]);
  }

  const cutPad = Math.max(2.2, m * 0.45);
  for (const [a0, a1] of windows) {
    if (!traceSectorWindow(g, rCutIn, rCutOut, a0, a1, cutPad)) continue;
    // Recessed #161920 pocket floor
    g.save();
    g.fillStyle = pal.pocketBg;
    g.fill();
    g.clip();
    // Internal milled depth shadow cast from upper-left spoke wall
    const pg = g.createRadialGradient(-ra * 0.12, -ra * 0.12, rCutIn * 0.5, 0, 0, rCutOut * 1.05);
    pg.addColorStop(0, pal.pocketDeep);
    pg.addColorStop(0.55, pal.pocketBg);
    pg.addColorStop(1, '#1C2029');
    g.fillStyle = pg;
    g.fillRect(-rCutOut - 2, -rCutOut - 2, (rCutOut + 2) * 2, (rCutOut + 2) * 2);
    // Dark recessed wall undercut shadow
    g.strokeStyle = pal.bevelLo;
    g.lineWidth = 2.4;
    g.stroke();
    g.restore();

    // Bright 1px chamfered specular bevel along every spoke edge
    traceSectorWindow(g, rCutIn, rCutOut, a0, a1, cutPad);
    g.strokeStyle = pal.chamferHi;
    g.lineWidth = 1.0;
    g.stroke();

    // Crisp machined inner groove outline
    g.save();
    g.translate(0.5, 0.5);
    g.strokeStyle = pal.ink;
    g.lineWidth = 0.7;
    g.stroke();
    g.restore();
  }

  // Stepped rim bevel circles
  g.strokeStyle = pal.bevelLo;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(0, 0, rRimIn, 0, TAU);
  g.stroke();

  g.strokeStyle = pal.chamferHi;
  g.lineWidth = 1.0;
  g.beginPath();
  g.arc(0, 0, rRimIn + 1.05, 0, TAU);
  g.stroke();

  g.strokeStyle = pal.chamferMid;
  g.lineWidth = 0.75;
  g.beginPath();
  g.arc(0, 0, rWebOut, 0, TAU);
  g.stroke();

  // 5. Engraved perimeter degree ticks & slotted flange micro-screws
  const rTickIn = rf * 0.835;
  const rTickOut = rf * 0.915;
  g.strokeStyle = pal.etch;
  for (let k = 0; k < z; k++) {
    const ang = (k * TAU) / z;
    const major = isDrive ? (k % 6 === 0) : (k % 5 === 0);
    const r0 = major ? rTickIn - m * 0.28 : rTickIn;
    g.lineWidth = major ? 1.15 : 0.65;
    g.beginPath();
    g.moveTo(r0 * Math.cos(ang), r0 * Math.sin(ang));
    g.lineTo(rTickOut * Math.cos(ang), rTickOut * Math.sin(ang));
    g.stroke();
  }

  const drawSlottedScrew = (sx, sy, sr, slotAng) => {
    // Counterbore shadow
    g.fillStyle = pal.bevelLo;
    g.beginPath();
    g.arc(sx + 0.4, sy + 0.45, sr + 0.65, 0, TAU);
    g.fill();
    // Machined steel head
    g.fillStyle = pal.screwFill;
    g.beginPath();
    g.arc(sx, sy, sr, 0, TAU);
    g.fill();
    g.strokeStyle = pal.ink;
    g.lineWidth = 0.65;
    g.stroke();
    // Bright top-left chamfer catch
    g.strokeStyle = pal.screwHi;
    g.lineWidth = 0.65;
    g.beginPath();
    g.arc(sx, sy, sr * 0.72, -Math.PI * 0.88, -Math.PI * 0.14);
    g.stroke();
    // Crisp watchmaker screwdriver slot
    const dx = Math.cos(slotAng) * sr * 0.78;
    const dy = Math.sin(slotAng) * sr * 0.78;
    g.strokeStyle = pal.screwSlot;
    g.lineWidth = Math.max(0.85, sr * 0.28);
    g.beginPath();
    g.moveTo(sx - dx, sy - dy);
    g.lineTo(sx + dx, sy + dy);
    g.stroke();
  };

  // Flange micro-screws aligned with each spoke
  const rRivet = rf * 0.875;
  const rivetRad = Math.max(1.85, Math.min(3.3, m * 0.42));
  for (let i = 0; i < spokes; i++) {
    const ang = (i * TAU) / spokes;
    drawSlottedScrew(rRivet * Math.cos(ang), rRivet * Math.sin(ang), rivetRad, ang + 0.65);
  }

  // Engraved 01..05 station numerals on Drive Gear A rim in explicit IBM Plex Mono
  if (isDrive && ra >= 52) {
    const rNum = rf * 0.875;
    const fs = Math.max(7, Math.min(9.5, m * 1.15));
    g.font = `500 ${fs.toFixed(1)}px ${F_MONO}`;
    g.fillStyle = pal.label;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let i = 0; i < 5; i++) {
      const ang = ((i + 0.5) * TAU) / 5;
      g.save();
      g.rotate(ang);
      g.translate(rNum, 0);
      g.rotate(Math.PI / 2);
      g.fillText(`0${i + 1}`, 0, 0);
      g.restore();
    }
  }

  // 6. Circular watchmaker center hub with stepped bearing collar & slotted micro-screws
  const rBore = rf * 0.135;
  const hubGrad = g.createRadialGradient(-rHubOut * 0.26, -rHubOut * 0.26, rBore * 0.6, 0, 0, rHubOut);
  hubGrad.addColorStop(0.00, pal.rimHi);
  hubGrad.addColorStop(0.62, pal.hubOuter);
  hubGrad.addColorStop(1.00, pal.hubMid);
  g.fillStyle = hubGrad;
  g.beginPath();
  g.arc(0, 0, rHubOut, 0, TAU);
  g.fill();

  g.strokeStyle = pal.ink;
  g.lineWidth = 1.0;
  g.beginPath();
  g.arc(0, 0, rHubOut, 0, TAU);
  g.stroke();

  g.strokeStyle = pal.chamferHi;
  g.lineWidth = 0.95;
  g.beginPath();
  g.arc(0, 0, rHubOut - 1.1, 0, TAU);
  g.stroke();

  // Inner bearing collar step
  const rCollar = rf * 0.21;
  g.fillStyle = pal.hubInner;
  g.beginPath();
  g.arc(0, 0, rCollar, 0, TAU);
  g.fill();
  g.strokeStyle = pal.bevelLo;
  g.lineWidth = 1.3;
  g.stroke();
  g.strokeStyle = pal.chamferHi;
  g.lineWidth = 0.75;
  g.beginPath();
  g.arc(0, 0, rCollar + 1.0, 0, TAU);
  g.stroke();

  // Slotted watchmaker hub collar micro-screws (4 on Gear A, 3 on Gear B)
  const hubScrewCount = isDrive ? 4 : 3;
  const rPin = (rHubOut + rCollar) * 0.51;
  const pinR = Math.max(1.5, Math.min(2.6, m * 0.34));
  for (let i = 0; i < hubScrewCount; i++) {
    const a = (i * TAU) / hubScrewCount + 0.38;
    drawSlottedScrew(rPin * Math.cos(a), rPin * Math.sin(a), pinR, a - 0.45);
  }

  // Machined steel drive arbor end-cap inside center bore
  const arborGrad = g.createLinearGradient(-rBore, -rBore, rBore, rBore);
  arborGrad.addColorStop(0, pal.rimHi);
  arborGrad.addColorStop(0.55, pal.hubMid);
  arborGrad.addColorStop(1, pal.bore);
  g.fillStyle = arborGrad;
  g.beginPath();
  g.arc(0, 0, rBore * 0.86, 0, TAU);
  g.fill();
  g.strokeStyle = pal.ink;
  g.lineWidth = 1.0;
  g.stroke();
  // Dark machined keyway notch in center arbor
  g.fillStyle = pal.bore;
  g.fillRect(-rBore * 0.24, -rBore * 0.82, rBore * 0.48, rBore * 0.44);

  // 7. Razor-sharp involute tooth outer dark contour
  traceInvoluteGear(g, z, m);
  g.strokeStyle = pal.ink;
  g.lineWidth = 0.9;
  g.lineJoin = 'round';
  g.stroke();

  return { canvas: c, size: logicalSize, rp, ra, rf, rHubOut, rRimIn };
}

/** Pre-render a stationary top-left screen-space specular sheen across the rotating teeth & hub */
function bakeSheenSprite({ ra, rf, rHubOut, dpr }) {
  const logicalSize = Math.ceil((ra + 6) * 2);
  const pxSize = Math.max(4, Math.ceil(logicalSize * dpr));
  const c = document.createElement('canvas');
  c.width = pxSize;
  c.height = pxSize;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  const cx = logicalSize / 2;
  const cy = logicalSize / 2;
  g.translate(cx, cy);

  // Clip strictly to the toothed rim band + watchmaker center hub
  g.save();
  g.beginPath();
  g.arc(0, 0, ra, 0, TAU, false);
  g.arc(0, 0, rf * 0.77, 0, TAU, true);
  g.arc(0, 0, rHubOut, 0, TAU, false);
  g.arc(0, 0, rf * 0.06, 0, TAU, true);
  g.clip('evenodd');

  const lg = g.createLinearGradient(-ra * 0.88, -ra * 0.88, ra * 0.88, ra * 0.88);
  lg.addColorStop(0.00, 'rgba(245, 248, 255, 0.34)');
  lg.addColorStop(0.22, 'rgba(245, 248, 255, 0.09)');
  lg.addColorStop(0.48, 'rgba(0, 0, 0, 0.20)');
  lg.addColorStop(0.74, 'rgba(210, 218, 232, 0.14)');
  lg.addColorStop(1.00, 'rgba(0, 0, 0, 0.28)');
  g.fillStyle = lg;
  g.fillRect(-ra - 2, -ra - 2, (ra + 2) * 2, (ra + 2) * 2);
  g.restore();

  return { canvas: c, size: logicalSize };
}

export class DualGearMechanism {
  constructor(canvas, { onState, onFollowerLock } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onState = onState || (() => {});
    this.onFollowerLock = onFollowerLock || (() => {});

    this.w = 1;
    this.h = 1;
    this.dpr = 1;
    this.dark = true;
    this.vertical = false;

    this.spriteA = null;
    this.spriteB = null;
    this.sheenA = null;
    this.sheenB = null;
    this.spriteKey = '';

    this.ax = 0;
    this.ay = 0;
    this.bx = 0;
    this.by = 0;
    this.axisAngle = 0;
    this.m = 6;
    this.pawlPivot = null;

    // Kinematics (radians)
    this.gearA = { angle: 0, detent: 0 };
    this.gearB = { angle: 0, target: 0, vel: 0, locked: true, lastLockedDetent: 0 };
    this.active = false;
    this.raf = 0;
    this.lastT = 0;
  }

  /** Force sprite rebake (called on document.fonts.ready so IBM Plex Mono numerals bake cleanly) */
  invalidateSprites() {
    this.spriteKey = '';
    if (this.w > 1 && this.h > 1) {
      this._ensureSprites();
      this.draw();
    }
  }

  _ensureSprites() {
    const key = `${this.m.toFixed(2)}|${this.dpr.toFixed(2)}|${this.dark ? 1 : 0}`;
    if (key === this.spriteKey && this.spriteA && this.spriteB) return;
    this.spriteKey = key;
    this.spriteA = bakeGearSprite({ z: ZA, m: this.m, dpr: this.dpr, dark: this.dark, spokes: 5, isDrive: true });
    this.spriteB = bakeGearSprite({ z: ZB, m: this.m, dpr: this.dpr, dark: this.dark, spokes: 4, isDrive: false });
    this.sheenA = bakeSheenSprite({ ...this.spriteA, dpr: this.dpr });
    this.sheenB = bakeSheenSprite({ ...this.spriteB, dpr: this.dpr });
  }

  resize(w, h, { dpr = 1, dark = true, vertical = false, geom = null } = {}) {
    this.w = Math.max(1, Math.round(w));
    this.h = Math.max(1, Math.round(h));
    this.dpr = Math.min(2, Math.max(1, dpr));
    this.dark = Boolean(dark);
    this.vertical = Boolean(vertical);

    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);

    if (geom && geom.m > 0) {
      this.m = geom.m;
      this.ax = geom.ax;
      this.ay = geom.ay;
      this.bx = geom.bx;
      this.by = geom.by;
      this.axisAngle = Math.atan2(this.by - this.ay, this.bx - this.ax);
      this.pawlPivot = geom.pawlPivot || null;
    } else {
      const padX = this.vertical ? 18 : 20;
      const padY = this.vertical ? 14 : 14;
      const availW = Math.max(60, this.w - padX * 2);
      const availH = Math.max(60, this.h - padY * 2);

      if (this.vertical) {
        this.m = Math.min(availH / 51.84, availW / 31.84);
        this.axisAngle = Math.PI / 2;
        const rpA = (this.m * ZA) / 2;
        const rpB = (this.m * ZB) / 2;
        const raA = rpA + 0.92 * this.m;
        const raB = rpB + 0.92 * this.m;
        const spanY = raA + rpA + rpB + raB;
        const topY = (this.h - spanY) / 2;
        this.ax = this.w / 2;
        this.ay = topY + raA;
        this.bx = this.w / 2;
        this.by = this.ay + rpA + rpB;
      } else {
        this.m = Math.min(availW / 51.84, availH / 31.84);
        this.axisAngle = 0;
        const rpA = (this.m * ZA) / 2;
        const rpB = (this.m * ZB) / 2;
        const raA = rpA + 0.92 * this.m;
        const raB = rpB + 0.92 * this.m;
        const spanX = raA + rpA + rpB + raB;
        const leftX = (this.w - spanX) / 2;
        this.ax = leftX + raA;
        this.ay = this.h / 2;
        this.bx = this.ax + rpA + rpB;
        this.by = this.h / 2;
      }
      this.pawlPivot = null;
    }

    this._ensureSprites();
    this.draw();
  }

  /** Set Gear A drive position a in [0..4] (5 detents) */
  setDrive(a, { instant = false } = {}) {
    const angA = a * DETENT_RAD;
    const nearestA = Math.max(0, Math.min(4, Math.round(a)));
    this.gearA.angle = angA;
    this.gearA.detent = nearestA;

    const targetB = angA * RATIO;
    this.gearB.target = targetB;

    if (instant) {
      this.stop();
      this.gearB.angle = targetB;
      this.gearB.vel = 0;
      this.gearB.locked = true;
      this.gearB.lastLockedDetent = nearestA;
      this.draw();
      this.emitState();
      return;
    }

    const diff = Math.abs(this.gearB.target - this.gearB.angle);
    if (diff > STOP_EPS || Math.abs(this.gearB.vel) > VEL_EPS) {
      this.gearB.locked = false;
      this.draw();
      this.emitState();
      if (!this.raf && this.active) {
        this.lastT = performance.now();
        this.raf = requestAnimationFrame(this._tick);
      }
    } else {
      this.gearB.angle = targetB;
      this.gearB.vel = 0;
      this.gearB.locked = true;
      this.draw();
      this.emitState();
    }
  }

  setActive(on) {
    this.active = Boolean(on);
    if (!this.active) {
      this.stop();
    } else if (!this.raf && (Math.abs(this.gearB.target - this.gearB.angle) > STOP_EPS || Math.abs(this.gearB.vel) > VEL_EPS)) {
      this.lastT = performance.now();
      this.raf = requestAnimationFrame(this._tick);
    }
  }

  stop() {
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  isIdle() {
    return !this.raf && Math.abs(this.gearB.target - this.gearB.angle) <= STOP_EPS && Math.abs(this.gearB.vel) <= VEL_EPS;
  }

  state() {
    const aDeg = this.gearA.angle * DEG;
    const bDeg = this.gearB.angle * DEG;
    const bProgress = this.gearB.angle / (DETENT_RAD * RATIO);
    const bStep = Math.max(0, Math.min(4, Math.round(bProgress)));
    const lagDeg = Math.abs((this.gearB.target - this.gearB.angle) * DEG);
    return {
      aDeg,
      bDeg,
      aProgress: this.gearA.angle / DETENT_RAD,
      bProgress,
      aDetent: this.gearA.detent,
      bDetent: bStep,
      locked: this.gearB.locked,
      lagDeg,
      running: Boolean(this.raf),
    };
  }

  emitState() {
    this.onState(this.state());
  }

  _tick = (now) => {
    this.raf = 0;
    if (!this.active) return;
    const rawDt = Math.min(0.25, Math.max(0.001, (now - this.lastT) / 1000));
    this.lastT = now;

    // Adaptive substeps (<= 12ms each) keep spring-damper unconditionally stable and true to ~260-300ms settle time
    const subSteps = Math.max(2, Math.ceil(rawDt / 0.012));
    const subDt = rawDt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const diff = this.gearB.target - this.gearB.angle;
      const accel = diff * (OMEGA * OMEGA) - this.gearB.vel * (2 * ZETA * OMEGA);
      this.gearB.vel += accel * subDt;
      this.gearB.angle += this.gearB.vel * subDt;
    }

    const rem = Math.abs(this.gearB.target - this.gearB.angle);
    const spd = Math.abs(this.gearB.vel);

    if (rem <= STOP_EPS && spd <= VEL_EPS) {
      this.gearB.angle = this.gearB.target;
      this.gearB.vel = 0;
      this.gearB.locked = true;
      this.draw();
      this.emitState();
      const bDetent = Math.max(0, Math.min(4, Math.round(this.gearB.angle / (DETENT_RAD * RATIO))));
      if (bDetent !== this.gearB.lastLockedDetent) {
        this.gearB.lastLockedDetent = bDetent;
        this.onFollowerLock(bDetent);
      }
      return; // STOP rAF loop completely — 0 idle ticks
    }

    this.gearB.locked = false;
    this.draw();
    this.emitState();
    this.raf = requestAnimationFrame(this._tick);
  };

  /** Draw visible machined steel drive shafts & cavity wall bearing flanges coupling Bay 1 -> Gear A and Gear B -> Bay 3 */
  _drawDriveShafts(g) {
    const shaftDia = Math.max(6, Math.min(11, this.m * 1.45));
    const halfD = shaftDia / 2;
    const collarW = 7;
    const collarHalf = shaftDia * 1.15;

    const drawShaftSegment = (x0, y0, x1, y1, wallSide) => {
      g.save();
      if (this.vertical) {
        const yMin = Math.min(y0, y1);
        const yMax = Math.max(y0, y1);
        // Shaft drop shadow onto cavity floor
        g.fillStyle = 'rgba(0, 0, 0, 0.56)';
        g.fillRect(x0 - halfD + 3, yMin, shaftDia, yMax - yMin);
        // Cylindrical machined steel gradient across X
        const sg = g.createLinearGradient(x0 - halfD, 0, x0 + halfD, 0);
        sg.addColorStop(0.00, '#2B313D');
        sg.addColorStop(0.28, '#A9B2C2');
        sg.addColorStop(0.55, '#667082');
        sg.addColorStop(1.00, '#1B1F28');
        g.fillStyle = sg;
        g.fillRect(x0 - halfD, yMin, shaftDia, yMax - yMin);
        g.strokeStyle = 'rgba(242, 244, 248, 0.24)';
        g.lineWidth = 0.7;
        g.beginPath();
        g.moveTo(x0 - halfD + 1.2, yMin);
        g.lineTo(x0 - halfD + 1.2, yMax);
        g.stroke();

        // Stepped wall bearing flange at top or bottom cavity wall
        const wy = wallSide === 'start' ? 0 : this.h - collarW;
        const fg = g.createLinearGradient(x0 - collarHalf, 0, x0 + collarHalf, 0);
        fg.addColorStop(0.0, '#252B36');
        fg.addColorStop(0.35, '#838D9F');
        fg.addColorStop(0.7, '#434B59');
        fg.addColorStop(1.0, '#171B23');
        g.fillStyle = fg;
        g.fillRect(x0 - collarHalf, wy, collarHalf * 2, collarW);
        g.strokeStyle = 'rgba(242, 244, 248, 0.28)';
        g.lineWidth = 0.75;
        g.strokeRect(x0 - collarHalf, wy, collarHalf * 2, collarW);
      } else {
        const xMin = Math.min(x0, x1);
        const xMax = Math.max(x0, x1);
        // Shaft drop shadow onto cavity floor
        g.fillStyle = 'rgba(0, 0, 0, 0.58)';
        g.fillRect(xMin, y0 - halfD + 4, xMax - xMin, shaftDia);
        // Cylindrical machined steel gradient across Y
        const sg = g.createLinearGradient(0, y0 - halfD, 0, y0 + halfD);
        sg.addColorStop(0.00, '#2B313D');
        sg.addColorStop(0.28, '#B2BAC9');
        sg.addColorStop(0.56, '#646E80');
        sg.addColorStop(1.00, '#181C24');
        g.fillStyle = sg;
        g.fillRect(xMin, y0 - halfD, xMax - xMin, shaftDia);
        // Bright 1px specular catch along top edge of steel rod
        g.strokeStyle = 'rgba(242, 244, 248, 0.32)';
        g.lineWidth = 0.75;
        g.beginPath();
        g.moveTo(xMin, y0 - halfD + 1.2);
        g.lineTo(xMax, y0 - halfD + 1.2);
        g.stroke();
        // Dark machined lower edge
        g.strokeStyle = 'rgba(4, 5, 8, 0.85)';
        g.beginPath();
        g.moveTo(xMin, y0 + halfD);
        g.lineTo(xMax, y0 + halfD);
        g.stroke();

        // Stepped wall bearing collar bolted to left/right cavity wall
        const wx = wallSide === 'start' ? 0 : this.w - collarW;
        const fg = g.createLinearGradient(0, y0 - collarHalf, 0, y0 + collarHalf);
        fg.addColorStop(0.0, '#262C37');
        fg.addColorStop(0.32, '#8A94A6');
        fg.addColorStop(0.68, '#424A58');
        fg.addColorStop(1.0, '#161A22');
        g.fillStyle = fg;
        g.fillRect(wx, y0 - collarHalf, collarW, collarHalf * 2);
        g.strokeStyle = 'rgba(242, 244, 248, 0.28)';
        g.lineWidth = 0.75;
        g.strokeRect(wx, y0 - collarHalf, collarW, collarHalf * 2);
      }
      g.restore();
    };

    if (this.vertical) {
      drawShaftSegment(this.ax, 0, this.ax, this.ay, 'start');
      drawShaftSegment(this.bx, this.by, this.bx, this.h, 'end');
    } else {
      drawShaftSegment(0, this.ay, this.ax, this.ay, 'start');
      drawShaftSegment(this.bx, this.by, this.w, this.by, 'end');
    }
  }

  /** Draw machined steel escapement / ratchet pawl anchored cleanly onto the upper cavity wall */
  _drawEscapementPawl(g) {
    const raA = this.spriteA.ra;
    const rfA = this.spriteA.rf;
    // Tooth phase [0..1) as Gear A turns across each tooth pitch (30T -> 12° per tooth)
    const toothPos = ((this.gearA.angle * ZA) / TAU % 1 + 1) % 1;
    const lift = toothPos < 0.72
      ? Math.pow(toothPos / 0.72, 1.35)
      : Math.pow(1 - (toothPos - 0.72) / 0.28, 2.2);

    // Contact angle on Gear A's upper crown
    const contactAng = this.vertical ? -Math.PI * 0.26 : -Math.PI * 0.34;
    const contactR = rfA + (raA - rfA) * (0.30 + 0.85 * lift);
    const tipX = this.ax + Math.cos(contactAng) * contactR;
    const tipY = this.ay + Math.sin(contactAng) * contactR;

    // Pivot boss anchored directly onto upper cavity wall bracket
    const pivX = this.pawlPivot ? this.pawlPivot.x : (this.vertical ? this.ax + raA * 0.88 : this.ax - raA * 0.44);
    const pivY = this.pawlPivot ? this.pawlPivot.y : 7;

    const dx = tipX - pivX;
    const dy = tipY - pivY;
    const armLen = Math.max(16, Math.hypot(dx, dy));
    const armAng = Math.atan2(dy, dx);
    const baseW = Math.max(3.2, Math.min(4.6, this.m * 0.72));
    const tipW = Math.max(1.5, Math.min(2.4, this.m * 0.36));
    const cobalt = '#6E9BE8';

    g.save();
    // Upper cavity wall anchor block flush with y = 0
    const blkW = baseW * 3.8;
    const blkH = pivY + baseW * 0.75;
    const bg = g.createLinearGradient(pivX - blkW / 2, 0, pivX + blkW / 2, 0);
    bg.addColorStop(0, '#222731');
    bg.addColorStop(0.5, '#4A5262');
    bg.addColorStop(1, '#1A1E27');
    g.fillStyle = bg;
    g.fillRect(pivX - blkW / 2, 0, blkW, blkH);
    g.strokeStyle = 'rgba(242, 244, 248, 0.22)';
    g.lineWidth = 0.75;
    g.strokeRect(pivX - blkW / 2, 0, blkW, blkH);

    // Subtle tempered-steel return spring leaf wire from wall block to pawl back
    g.strokeStyle = 'rgba(200, 205, 214, 0.40)';
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(pivX + (this.vertical ? -blkW * 0.35 : blkW * 0.35), blkH - 1);
    g.quadraticCurveTo(pivX + dx * 0.42, pivY + dy * 0.18, pivX + dx * 0.65, pivY + dy * 0.56);
    g.stroke();

    // Pawl arm rotated from wall pivot to tooth tip
    g.translate(pivX, pivY);
    g.rotate(armAng);

    // Directional shadow onto dark cavity floor
    g.fillStyle = 'rgba(0, 0, 0, 0.62)';
    g.beginPath();
    g.moveTo(-baseW * 0.85, -baseW * 0.7 + 3);
    g.lineTo(armLen - tipW * 0.5, -tipW * 0.7 + 3);
    g.lineTo(armLen + tipW * 0.85, tipW * 0.5 + 3);
    g.lineTo(armLen - tipW * 1.3, tipW * 1.15 + 3);
    g.lineTo(-baseW * 0.85, baseW * 0.7 + 3);
    g.closePath();
    g.fill();

    // Machined brushed-steel pawl arm
    const grad = g.createLinearGradient(0, -baseW, 0, baseW);
    grad.addColorStop(0.0, '#A5AEBF');
    grad.addColorStop(0.5, '#5E6778');
    grad.addColorStop(1.0, '#252A34');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-baseW * 0.85, -baseW * 0.75);
    g.lineTo(armLen - tipW * 0.45, -tipW * 0.75);
    g.lineTo(armLen + tipW * 0.85, tipW * 0.5);
    g.lineTo(armLen - tipW * 1.35, tipW * 1.15);
    g.lineTo(-baseW * 0.85, baseW * 0.75);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(242, 244, 248, 0.56)';
    g.lineWidth = 0.8;
    g.lineJoin = 'round';
    g.stroke();

    // Slotted watchmaker pivot screw
    const pivR = baseW * 0.82;
    g.fillStyle = '#9AA4B5';
    g.beginPath();
    g.arc(0, 0, pivR, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(10, 12, 16, 0.9)';
    g.lineWidth = 0.85;
    g.stroke();
    g.beginPath();
    g.moveTo(-pivR * 0.58, -pivR * 0.35);
    g.lineTo(pivR * 0.58, pivR * 0.35);
    g.stroke();

    // Subtle cobalt detent indicator pip on beak when seated in valley
    if (lift < 0.22) {
      g.fillStyle = cobalt;
      g.beginPath();
      g.arc(armLen - tipW * 0.15, 0, 1.35, 0, TAU);
      g.fill();
    }
    g.restore();
  }

  draw() {
    const g = this.ctx;
    if (!g || !this.spriteA || !this.spriteB) return;

    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const cobalt = '#6E9BE8';
    const rpA = this.spriteA.rp;
    const halfA = this.spriteA.size / 2;
    const halfB = this.spriteB.size / 2;

    // 1. Whisper-subtle architectural datum reticle etched into the dark obsidian cavity floor
    g.save();
    g.strokeStyle = 'rgba(242, 244, 248, 0.045)';
    g.lineWidth = 0.75;
    g.beginPath();
    if (this.vertical) {
      g.moveTo(this.ax, 0); g.lineTo(this.ax, this.h);
      g.moveTo(0, this.ay); g.lineTo(this.w, this.ay);
      g.moveTo(0, this.by); g.lineTo(this.w, this.by);
    } else {
      g.moveTo(0, this.ay); g.lineTo(this.w, this.ay);
      g.moveTo(this.ax, 0); g.lineTo(this.ax, this.h);
      g.moveTo(this.bx, 0); g.lineTo(this.bx, this.h);
    }
    g.stroke();
    g.restore();

    // 2. Visible machined steel drive shafts coupling Bay 1 -> Gear A and Gear B -> Bay 3
    this._drawDriveShafts(g);

    // 3. Directional depth shadows cast behind both gears onto the dark cavity floor
    const drawDepthShadow = (cx, cy, r) => {
      g.save();
      const ox = cx + 4.5;
      const oy = cy + 6.5;
      const rg = g.createRadialGradient(ox, oy, r * 0.25, ox, oy, r * 1.12);
      rg.addColorStop(0.00, 'rgba(0, 0, 0, 0.78)');
      rg.addColorStop(0.76, 'rgba(0, 0, 0, 0.62)');
      rg.addColorStop(1.00, 'rgba(0, 0, 0, 0)');
      g.fillStyle = rg;
      g.beginPath();
      g.arc(ox, oy, r * 1.12, 0, TAU);
      g.fill();
      g.restore();
    };
    drawDepthShadow(this.ax, this.ay, this.spriteA.ra);
    drawDepthShadow(this.bx, this.by, this.spriteB.ra);

    // 4. Draw rotated CNC-machined titanium gear sprites (100% inside exhibition cavity)
    g.save();
    g.translate(this.ax, this.ay);
    g.rotate(this.axisAngle + this.gearA.angle);
    g.drawImage(this.spriteA.canvas, -halfA, -halfA, this.spriteA.size, this.spriteA.size);
    g.restore();

    g.save();
    g.translate(this.bx, this.by);
    g.rotate(this.axisAngle + Math.PI / ZB + this.gearB.angle);
    g.drawImage(this.spriteB.canvas, -halfB, -halfB, this.spriteB.size, this.spriteB.size);
    g.restore();

    // 5. Stationary top-left screen-space specular sheen across rotating teeth
    g.save();
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = 0.42;
    g.drawImage(this.sheenA.canvas, this.ax - this.sheenA.size / 2, this.ay - this.sheenA.size / 2, this.sheenA.size, this.sheenA.size);
    g.drawImage(this.sheenB.canvas, this.bx - this.sheenB.size / 2, this.by - this.sheenB.size / 2, this.sheenB.size, this.sheenB.size);
    g.restore();

    // 6. Machined steel escapement pawl anchored cleanly onto the upper cavity wall
    this._drawEscapementPawl(g);

    // 7. Two tiny 5px Precision Cobalt calibration ticks on the cavity bezel at the exact pitch tangent point
    //    (ZERO solid blue line cutting across the gear teeth)
    const cosA = Math.cos(this.axisAngle);
    const sinA = Math.sin(this.axisAngle);
    const px = this.ax + rpA * cosA;
    const py = this.ay + rpA * sinA;

    g.save();
    g.strokeStyle = cobalt;
    g.globalAlpha = this.gearB.locked ? 0.92 : 1;
    g.lineWidth = 1.5;
    g.beginPath();
    if (this.vertical) {
      const yTick = Math.round(py) + 0.5;
      g.moveTo(0, yTick); g.lineTo(5, yTick);
      g.moveTo(this.w - 5, yTick); g.lineTo(this.w, yTick);
    } else {
      const xTick = Math.round(px) + 0.5;
      g.moveTo(xTick, 0); g.lineTo(xTick, 5);
      g.moveTo(xTick, this.h - 5); g.lineTo(xTick, this.h);
    }
    g.stroke();
    g.restore();
  }
}
