// Concept mobile UI screens rendered in code to WM.IO's unified Anodized Carbon (#0A0B0D) / Cool Mineral Paper (#F4F4F1) /
// Machined Titanium (#C8CDD6) / Precision Cobalt (#1E4482 / #6E9BE8) palette. Zero gold. Switzer + IBM Plex Mono.
// Exports:
//   - drawClientView(canvas) & clientViewPlan(): Left 3D phone (ACTIVE ORDER · #4082, milestone bar, verified invoice, 1-TAP REORDER)
//   - drawOwnerView(canvas)  & ownerViewPlan():  Right 3D phone (TODAY · LIVE PULSE, tabular revenue/margin, 3 PENDING APPROVALS, APPROVE QUOTE)
//   - drawBooking(canvas)    & bookingPlan():    Retained for backward compatibility.
export const SCREEN = { w: 360, h: 780 };
export const BOOKING_FONTS = ['400 12px "IBM Plex Mono"', '500 12px "IBM Plex Mono"', '400 12px Switzer', '500 12px Switzer', '600 12px Switzer'];

const CARBON = '#0A0B0D';
const INK = '#0E1014';
const PAPER = '#F4F4F1';
const PAPER_DIM = '#EAEAE6';
const PAPER_CARD = '#E5E6E2';
const SILVER = '#666B75';
const SILVER_DK = '#8B919E';
const TITANIUM = '#C8CDD6';
const LIGHT_INK = '#F2F4F8';
const COBALT = '#1E4482';
const COBALT_LT = '#6E9BE8';

const F_UI = 'Switzer, "Helvetica Neue", -apple-system, BlinkMacSystemFont, sans-serif';
const F_MONO = '"IBM Plex Mono", ui-monospace, monospace';

function drawStatusChrome(x, fg, dim) {
  x.textBaseline = 'alphabetic';
  x.fillStyle = fg;
  x.font = `500 11px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.5px';
  x.textAlign = 'left';
  x.fillText('09:41', 26, 36);
  x.fillStyle = dim;
  [0, 1, 2, 3].forEach((i) => {
    const bh = 4 + i * 2.2;
    x.fillRect(286 + i * 5, 36 - bh, 2.5, bh);
  });
  x.strokeStyle = dim;
  x.lineWidth = 1;
  x.strokeRect(312, 26.5, 21, 9.5);
  x.fillStyle = fg;
  x.fillRect(314, 28.5, 14, 5.5);
  x.fillRect(334, 29.5, 1.8, 3.5);
}

function drawArrow(x, x0, x1, y, col, lw = 1.1) {
  x.save();
  x.strokeStyle = col;
  x.lineWidth = lw;
  x.beginPath();
  x.moveTo(x0, y); x.lineTo(x1, y);
  x.moveTo(x1 - 6, y - 4.5); x.lineTo(x1, y); x.lineTo(x1 - 6, y + 4.5);
  x.stroke();
  x.restore();
}

/** Left Phone — CLIENT VIEW (Cool Mineral Paper Edition) */
export function drawClientView(c) {
  const x = c.getContext('2d'), k = c.width / SCREEN.w;
  const L = 24, R = 336, CW = R - L;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = PAPER;
  x.fillRect(0, 0, c.width, c.height);
  x.setTransform(k, 0, 0, k, 0, 0);

  const hw = Math.max(0.8, 1 / k);
  const hair = (y, x0 = L, x1 = R, col = INK, a = 0.16, w = hw) => {
    x.save(); x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); x.restore();
  };

  drawStatusChrome(x, INK, 'rgba(14, 16, 20, 0.42)');

  // Header + microscopic 4px Cobalt status indicator
  x.fillStyle = SILVER;
  x.font = `500 9.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.textAlign = 'left';
  x.fillText('CLIENT · CONCEPT', L, 82);

  x.fillStyle = COBALT;
  x.fillRect(262, 76, 4, 4);
  x.fillStyle = INK;
  x.textAlign = 'right';
  x.fillText('IN TRANSIT', R, 82);
  x.textAlign = 'left';
  hair(96, L, R, INK, 0.72, 1.0);

  // Primary Order Hero
  x.fillStyle = COBALT;
  x.font = `500 10.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('ORDER · #4082', L, 126);

  if ('letterSpacing' in x) x.letterSpacing = '-0.9px';
  x.fillStyle = INK;
  x.font = `400 31px ${F_UI}`;
  x.fillText('Scheduled today', L - 1, 166);

  if ('letterSpacing' in x) x.letterSpacing = '-0.1px';
  x.fillStyle = SILVER;
  x.font = `400 13.5px ${F_UI}`;
  x.fillText('14:00 – 16:00 · Direct dispatch', L, 193);

  // Milestone Progress Panel (sharp 0px corners)
  const py = 216, ph = 128;
  x.fillStyle = PAPER_DIM;
  x.fillRect(L, py, CW, ph);
  x.strokeStyle = 'rgba(14, 16, 20, 0.14)';
  x.lineWidth = hw;
  x.strokeRect(L, py, CW, ph);
  x.fillStyle = COBALT;
  x.fillRect(L, py, CW * 0.72, 2);

  x.fillStyle = SILVER;
  x.font = `500 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('MILESTONES', L + 14, py + 24);
  x.fillStyle = COBALT;
  x.textAlign = 'right';
  x.fillText('03 / 04', R - 14, py + 24);
  x.textAlign = 'left';

  // Milestone rail & 4 sharp nodes
  const ty = py + 58, tx0 = L + 22, tx1 = R - 22;
  const stops = ['CONFIRMED', 'PACKED', 'EN ROUTE', 'ARRIVED'];
  hair(ty, tx0, tx1, INK, 0.18, 1.5);
  const activeX = tx0 + (tx1 - tx0) * (2 / 3);
  x.fillStyle = INK;
  x.fillRect(tx0, ty - 1.5, activeX - tx0, 3);

  stops.forEach((lbl, i) => {
    const nx = tx0 + (tx1 - tx0) * (i / 3);
    if (i < 2) {
      x.fillStyle = INK;
      x.fillRect(nx - 4, ty - 4, 8, 8);
    } else if (i === 2) {
      x.fillStyle = PAPER_DIM;
      x.fillRect(nx - 8, ty - 8, 16, 16);
      x.strokeStyle = INK;
      x.lineWidth = 1.1;
      x.strokeRect(nx - 8, ty - 8, 16, 16);
      x.fillStyle = COBALT;
      x.fillRect(nx - 4, ty - 4, 8, 8);
    } else {
      x.fillStyle = PAPER;
      x.fillRect(nx - 4, ty - 4, 8, 8);
      x.strokeStyle = SILVER;
      x.lineWidth = 1;
      x.strokeRect(nx - 4, ty - 4, 8, 8);
    }
    x.fillStyle = i <= 2 ? INK : SILVER;
    x.font = `${i === 2 ? 500 : 400} 8px ${F_MONO}`;
    if ('letterSpacing' in x) x.letterSpacing = '0.3px';
    x.textAlign = i === 0 ? 'left' : i === 3 ? 'right' : 'center';
    x.fillText(lbl, i === 0 ? nx - 4 : i === 3 ? nx + 4 : nx, ty + 26);
  });
  x.textAlign = 'left';

  hair(py + 98, L + 14, R - 14, INK, 0.12, hw);
  x.fillStyle = SILVER;
  x.font = `400 9.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.4px';
  x.fillText('HUB SCAN · 11:24', L + 14, py + 116);

  // Order Summary & Verified Invoice Ledger
  const sy = 372;
  x.fillStyle = SILVER;
  x.font = `500 9.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.fillText('ORDER SUMMARY', L, sy);
  x.fillStyle = COBALT;
  x.textAlign = 'right';
  x.fillText('VERIFIED', R, sy);
  x.textAlign = 'left';
  hair(sy + 12, L, R, INK, 0.72, 1.0);

  const lines = [
    ['01', 'Core Supply Batch', '€2,400.00'],
    ['02', 'Priority Dispatch', '€320.00'],
    ['03', 'Inspection & Handling', '€180.00'],
  ];
  let ly = sy + 12;
  lines.forEach(([idx, name, amt]) => {
    x.fillStyle = SILVER;
    x.font = `400 10px ${F_MONO}`;
    if ('letterSpacing' in x) x.letterSpacing = '0.4px';
    x.fillText(idx, L, ly + 30);

    x.fillStyle = INK;
    x.font = `400 14.5px ${F_UI}`;
    if ('letterSpacing' in x) x.letterSpacing = '-0.2px';
    x.fillText(name, L + 28, ly + 30);

    x.fillStyle = INK;
    x.font = `400 12px ${F_MONO}`;
    x.textAlign = 'right';
    x.fillText(amt, R, ly + 30);
    x.textAlign = 'left';

    ly += 46;
    hair(ly, L, R, INK, 0.14, hw);
  });

  // Verified Invoice Total Strip
  const iy = ly + 12, ih = 68;
  x.fillStyle = PAPER_CARD;
  x.fillRect(L, iy, CW, ih);
  hair(iy, L, R, INK, 0.8, 1.1);
  hair(iy + ih, L, R, INK, 0.22, hw);

  x.fillStyle = SILVER;
  x.font = `500 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('INVOICE TOTAL', L + 14, iy + 24);
  x.fillStyle = COBALT;
  x.font = `400 9.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.4px';
  x.fillText('INV-4082 · PAID', L + 14, iy + 48);

  x.fillStyle = INK;
  x.font = `400 24px ${F_UI}`;
  if ('letterSpacing' in x) x.letterSpacing = '-0.6px';
  x.textAlign = 'right';
  x.fillText('€2,900.00', R - 14, iy + 44);
  x.textAlign = 'left';

  // Primary Action CTA: High-Contrast Monochrome (#0E1014 bg / #F4F4F1 ink, titanium trim)
  const by = 634, bh = 58;
  x.fillStyle = INK;
  x.fillRect(L, by, CW, bh);
  x.fillStyle = TITANIUM;
  x.fillRect(L, by, CW, 1.5);

  x.fillStyle = PAPER;
  x.font = `500 13px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '1.2px';
  x.fillText('1-TAP REORDER', L + 20, by + 35);
  drawArrow(x, R - 48, R - 20, by + 30, PAPER, 1.25);

  // Secondary micro actions
  x.fillStyle = SILVER;
  x.font = `400 9.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.7px';
  x.fillText('PDF RECEIPT', L, 720);
  x.textAlign = 'right';
  x.fillText('SUPPORT →', R, 720);
  x.textAlign = 'left';

  x.fillStyle = 'rgba(14, 16, 20, 0.22)';
  x.fillRect(130, 760, 100, 3.5);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  x.setTransform(1, 0, 0, 1, 0, 0);
}

/** Right Phone — OWNER VIEW (Anodized Carbon Edition) */
export function drawOwnerView(c) {
  const x = c.getContext('2d'), k = c.width / SCREEN.w;
  const L = 24, R = 336, CW = R - L;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = CARBON;
  x.fillRect(0, 0, c.width, c.height);
  x.setTransform(k, 0, 0, k, 0, 0);

  const hw = Math.max(0.8, 1 / k);
  const hair = (y, x0 = L, x1 = R, col = LIGHT_INK, a = 0.14, w = hw) => {
    x.save(); x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); x.restore();
  };

  drawStatusChrome(x, LIGHT_INK, 'rgba(242, 244, 248, 0.42)');

  // Concept header + 4px Cobalt live indicator
  x.fillStyle = SILVER_DK;
  x.font = `500 9.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.textAlign = 'left';
  x.fillText('OWNER · CONCEPT', L, 82);

  x.fillStyle = COBALT_LT;
  x.fillRect(286, 76, 4, 4);
  x.fillStyle = LIGHT_INK;
  x.textAlign = 'right';
  x.fillText('LIVE', R, 82);
  x.textAlign = 'left';
  hair(96, L, R, LIGHT_INK, 0.22, 1.0);

  // Executive Pulse Header
  x.fillStyle = COBALT_LT;
  x.font = `500 10.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('TODAY · LIVE STATE', L, 126);

  if ('letterSpacing' in x) x.letterSpacing = '-0.9px';
  x.fillStyle = LIGHT_INK;
  x.font = `400 30px ${F_UI}`;
  x.fillText('Operations brief', L - 1, 164);

  // Tabular Revenue & Margin Ledger
  const ky = 184, kh = 152, midX = L + Math.round(CW * 0.54);
  x.fillStyle = '#111318';
  x.fillRect(L, ky, CW, kh);
  x.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  x.lineWidth = hw;
  x.strokeRect(L, ky, CW, kh);
  x.fillStyle = COBALT_LT;
  x.fillRect(L, ky, CW, 1.5);

  x.save();
  x.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  x.lineWidth = hw;
  x.beginPath(); x.moveTo(midX, ky); x.lineTo(midX, ky + 96); x.stroke();
  x.restore();

  // Cell 1: Revenue
  x.fillStyle = SILVER_DK;
  x.font = `500 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('REVENUE TODAY', L + 14, ky + 24);

  x.fillStyle = LIGHT_INK;
  x.font = `400 28px ${F_UI}`;
  if ('letterSpacing' in x) x.letterSpacing = '-0.8px';
  x.fillText('€18,420', L + 14, ky + 61);

  x.fillStyle = COBALT_LT;
  x.font = `500 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.6px';
  x.fillText('+14.2% VS 30D', L + 14, ky + 84);

  // Cell 2: Net Margin
  x.fillStyle = SILVER_DK;
  x.font = `500 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('NET MARGIN', midX + 14, ky + 24);

  x.fillStyle = LIGHT_INK;
  x.font = `400 28px ${F_UI}`;
  if ('letterSpacing' in x) x.letterSpacing = '-0.8px';
  x.fillText('38.4%', midX + 14, ky + 61);

  x.fillStyle = SILVER_DK;
  x.font = `400 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.5px';
  x.fillText('TARGET 35.0%', midX + 14, ky + 84);

  // Bottom strip inside ledger
  hair(ky + 98, L, R, LIGHT_INK, 0.12, hw);
  const bars = [0.3, 0.45, 0.62, 0.5, 0.78, 0.92, 0.68, 0.85, 1.0, 0.74, 0.58, 0.88];
  bars.forEach((v, i) => {
    const bx = L + 14 + i * 9.5, bh_ = Math.round(v * 24);
    x.fillStyle = i === bars.length - 1 ? LIGHT_INK : i >= 7 ? COBALT_LT : 'rgba(200, 205, 214, 0.28)';
    x.fillRect(bx, ky + 136 - bh_, 4.5, bh_);
  });
  x.fillStyle = SILVER_DK;
  x.font = `400 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.5px';
  x.textAlign = 'right';
  x.fillText('14 ORDERS · 0 OVERDUE', R - 14, ky + 130);
  x.textAlign = 'left';

  // Pending Approvals Queue
  const qy = 368;
  x.fillStyle = LIGHT_INK;
  x.font = `500 10.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.fillText('3 PENDING APPROVALS', L, qy);
  x.fillStyle = SILVER_DK;
  x.font = `400 9.5px ${F_MONO}`;
  x.textAlign = 'right';
  x.fillText('PRIORITY', R, qy);
  x.textAlign = 'left';
  hair(qy + 12, L, R, LIGHT_INK, 0.22, 1.0);

  // Primary Pending Approval Card
  const cy = qy + 24, ch = 152;
  x.fillStyle = '#171A21';
  x.fillRect(L, cy, CW, ch);
  x.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  x.lineWidth = hw;
  x.strokeRect(L, cy, CW, ch);
  // 2px Machined Titanium left edge bar
  x.fillStyle = TITANIUM;
  x.fillRect(L, cy, 2, ch);

  x.fillStyle = COBALT_LT;
  x.font = `500 9.5px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.7px';
  x.fillText('QUOTE #Q-1094', L + 16, cy + 24);
  x.fillStyle = TITANIUM;
  x.textAlign = 'right';
  x.fillText('41.2% MARGIN', R - 14, cy + 24);
  x.textAlign = 'left';

  x.fillStyle = LIGHT_INK;
  x.font = `400 18px ${F_UI}`;
  if ('letterSpacing' in x) x.letterSpacing = '-0.3px';
  x.fillText('Commercial Fit-Out Phase II', L + 16, cy + 56);

  x.fillStyle = SILVER_DK;
  x.font = `400 10px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.4px';
  x.fillText('€6,450.00 · PARSED LOCALLY', L + 16, cy + 80);

  // One-tap Action Row: High-Contrast Monochrome (#F2F4F8 bg / #0A0B0D ink) + REVIEW
  const ay = cy + 98, ah = 40;
  x.fillStyle = LIGHT_INK;
  x.fillRect(L + 16, ay, 192, ah);
  x.fillStyle = CARBON;
  x.font = `500 11px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.fillText('APPROVE QUOTE', L + 30, ay + 24);
  drawArrow(x, L + 178, L + 196, ay + 20, CARBON, 1.2);

  x.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  x.lineWidth = hw;
  x.strokeRect(L + 216, ay, 82, ah);
  x.fillStyle = LIGHT_INK;
  x.font = `500 10px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.textAlign = 'center';
  x.fillText('REVIEW', L + 257, ay + 24);
  x.textAlign = 'left';

  // Remaining 2 Queued Items
  const queue = [
    ['Q-1095 · Annual Service', '€1,850', 'READY FOR SIGN-OFF'],
    ['PO-884 · Stock Replenish', '€3,120', 'MARGIN VERIFIED'],
  ];
  let ry = cy + ch + 14;
  queue.forEach(([title, amt, sub]) => {
    x.fillStyle = LIGHT_INK;
    x.font = `400 14.5px ${F_UI}`;
    if ('letterSpacing' in x) x.letterSpacing = '-0.2px';
    x.fillText(title, L, ry + 22);

    x.fillStyle = TITANIUM;
    x.font = `500 11.5px ${F_MONO}`;
    if ('letterSpacing' in x) x.letterSpacing = '0.3px';
    x.textAlign = 'right';
    x.fillText(amt, R, ry + 22);
    x.textAlign = 'left';

    x.fillStyle = SILVER_DK;
    x.font = `400 8.5px ${F_MONO}`;
    if ('letterSpacing' in x) x.letterSpacing = '0.6px';
    x.fillText(sub, L, ry + 41);

    ry += 56;
    hair(ry, L, R, LIGHT_INK, 0.12, hw);
  });

  // Private Pipeline Footer Status
  x.fillStyle = SILVER_DK;
  x.font = `400 9px ${F_MONO}`;
  if ('letterSpacing' in x) x.letterSpacing = '0.7px';
  x.fillText('LOCAL BRIEF · 08:00', L, 720);
  x.fillStyle = COBALT_LT;
  x.font = `500 9px ${F_MONO}`;
  x.textAlign = 'right';
  x.fillText('PRIVATE NODE', R, 720);
  x.textAlign = 'left';

  x.fillStyle = 'rgba(242, 244, 248, 0.22)';
  x.fillRect(130, 760, 100, 3.5);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  x.setTransform(1, 0, 0, 1, 0, 0);
}

/** Wireframe blueprint plan for Left Phone (Client View) in corridor Fig. 04 */
export function clientViewPlan() {
  const L = 24, R = SCREEN.w - 24;
  const lines = [
    [L, 96, R, 96],
    [L + 22, 274, R - 22, 274],
    [L, 384, R, 384],
    [L, 430, R, 430],
    [L, 476, R, 476],
    [L, 522, R, 522],
    [L, 602, R, 602],
  ];
  const boxes = [
    [L, 216, R - L, 128],
    [L, 534, R - L, 68],
    [L, 634, R - L, 58],
  ];
  const marks = [
    [R - 44, 663, R - 20, 663],
    [R - 28, 658, R - 20, 663],
    [R - 28, 668, R - 20, 663],
  ];
  const text = [
    { t: 'ORDER · #4082', x: L, y: 126, size: 11, role: 'mono' },
    { t: 'Scheduled today', x: L, y: 166, size: 31, role: 'title' },
    { t: 'INVOICE TOTAL', x: L + 14, y: 560, size: 10, role: 'mono' },
    { t: '1-TAP REORDER', x: L + 20, y: 668, size: 13, role: 'mono' },
  ];
  return { lines, boxes, marks, text, L, R };
}

/** Wireframe blueprint plan for Right Phone (Owner View) in corridor Fig. 04 */
export function ownerViewPlan() {
  const L = 24, R = SCREEN.w - 24, midX = L + Math.round((R - L) * 0.54);
  const lines = [
    [L, 96, R, 96],
    [midX, 184, midX, 280],
    [L, 282, R, 282],
    [L, 380, R, 380],
    [L, 614, R, 614],
    [L, 670, R, 670],
  ];
  const boxes = [
    [L, 184, R - L, 152],
    [L, 392, R - L, 152],
    [L + 16, 490, 192, 40],
    [L + 216, 490, 82, 40],
  ];
  const marks = [
    [L + 178, 510, L + 196, 510],
    [L + 190, 505, L + 196, 510],
    [L + 190, 515, L + 196, 510],
  ];
  const text = [
    { t: 'TODAY · LIVE STATE', x: L, y: 126, size: 11, role: 'mono' },
    { t: 'Operations brief', x: L, y: 164, size: 30, role: 'title' },
    { t: '3 PENDING APPROVALS', x: L, y: 368, size: 11, role: 'mono' },
    { t: 'APPROVE QUOTE', x: L + 30, y: 514, size: 11, role: 'mono' },
  ];
  return { lines, boxes, marks, text, L, R };
}

// Legacy exports kept for dev asset sheets
export function bookingPlan() { return clientViewPlan(); }
export function drawBooking(c, theme) { void theme; drawClientView(c); }
