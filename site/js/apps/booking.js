// Concept mobile UI screens rendered in code to WM.IO's unified Obsidian (#0B0C0E) / Warm Paper (#F2EFE9) /
// Brushed Brass (#B5945B / #C6A468) / Prussian Blueprint (#143766 / #7AA8E8) palette.
// Zero invented company names; strictly labeled as concept screens.
// Exports:
//   - drawClientView(canvas) & clientViewPlan(): Left 3D phone (ACTIVE ORDER · #4082, milestone bar, verified invoice, 1-TAP REORDER)
//   - drawOwnerView(canvas)  & ownerViewPlan():  Right 3D phone (TODAY · LIVE PULSE, tabular revenue/margin, 3 PENDING APPROVALS, APPROVE QUOTE)
//   - drawBooking(canvas)    & bookingPlan():    Retained for backward compatibility with page 5 / dev sheets.
// Units: 360 x 780 portrait logical grid (rendered at 3x = 1080 x 2340 on textures for razor-sharp close-ups).
import { LIGHT } from '../engine/tokens.js';
export const SCREEN = { w: 360, h: 780 };
export const BOOKING_FONTS = ['400 12px "DM Mono"', '500 12px "DM Mono"', '400 12px Newsreader', '420 12px Newsreader', '500 12px Newsreader'];

const OBS = '#0B0C0E';
const PAPER = '#F2EFE9';
const PAPER_DIM = '#EAE5DC';
const PAPER_CARD = '#E6E1D7';
const GRAPHITE = '#5E5C57';
const PRUS = '#143766';
const PRUS_LT = '#7AA8E8';
const BRASS = '#B5945B';
const BRASS_LT = '#C6A468';

function drawStatusChrome(x, fg, dim) {
  // Minimal architectural status strip clearing Dynamic Island / punch-hole
  x.textBaseline = 'alphabetic';
  x.fillStyle = fg;
  x.font = '500 11px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.6px';
  x.textAlign = 'left';
  x.fillText('09:41', 26, 36);
  // Minimal signal bars + battery frame on right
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

/** Left Phone — CLIENT VIEW (Warm Paper Architectural Edition) */
export function drawClientView(c) {
  const x = c.getContext('2d'), k = c.width / SCREEN.w;
  const L = 24, R = 336, CW = R - L;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = PAPER;
  x.fillRect(0, 0, c.width, c.height);
  x.setTransform(k, 0, 0, k, 0, 0);

  const hw = Math.max(0.8, 1 / k);
  const hair = (y, x0 = L, x1 = R, col = OBS, a = 0.2, w = hw) => {
    x.save(); x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); x.restore();
  };

  drawStatusChrome(x, OBS, 'rgba(11, 12, 14, 0.45)');

  // Concept label + live status header (below Dynamic Island)
  x.fillStyle = GRAPHITE;
  x.font = '500 9.5px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.1px';
  x.textAlign = 'left';
  x.fillText('CLIENT VIEW · CONCEPT', L, 82);

  // Brass status square + IN TRANSIT
  x.fillStyle = BRASS;
  x.fillRect(256, 75, 6, 6);
  x.fillStyle = OBS;
  x.textAlign = 'right';
  x.fillText('IN TRANSIT', R, 82);
  x.textAlign = 'left';
  hair(96, L, R, OBS, 0.85, 1.1);

  // Primary Order Hero
  x.fillStyle = PRUS;
  x.font = '500 11px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.0px';
  x.fillText('ACTIVE ORDER · #4082', L, 126);

  if ('letterSpacing' in x) x.letterSpacing = '-0.6px';
  x.fillStyle = OBS;
  x.font = '420 33px Newsreader, Georgia, serif';
  x.fillText('Scheduled today', L - 1, 168);

  if ('letterSpacing' in x) x.letterSpacing = '0px';
  x.fillStyle = GRAPHITE;
  x.font = '400 14px Newsreader, Georgia, serif';
  x.fillText('Window 14:00 – 16:00 · Direct dispatch', L, 195);

  // Milestone Progress Architectural Panel (sharp 0px corners)
  const py = 216, ph = 128;
  x.fillStyle = PAPER_DIM;
  x.fillRect(L, py, CW, ph);
  x.strokeStyle = 'rgba(11, 12, 14, 0.18)';
  x.lineWidth = hw;
  x.strokeRect(L, py, CW, ph);
  // Subtle top Prussian progress accent
  x.fillStyle = PRUS;
  x.fillRect(L, py, CW * 0.72, 2);

  x.fillStyle = GRAPHITE;
  x.font = '500 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.fillText('MILESTONE TRACKER', L + 14, py + 24);
  x.fillStyle = PRUS;
  x.textAlign = 'right';
  x.fillText('STAGE 3 OF 4', R - 14, py + 24);
  x.textAlign = 'left';

  // Milestone rail & 4 sharp architectural nodes
  const ty = py + 58, tx0 = L + 22, tx1 = R - 22;
  const stops = ['CONFIRMED', 'PACKED', 'EN ROUTE', 'ARRIVED'];
  hair(ty, tx0, tx1, OBS, 0.2, 1.5);
  // Completed solid obsidian bar up to node 2 (EN ROUTE)
  const activeX = tx0 + (tx1 - tx0) * (2 / 3);
  x.fillStyle = OBS;
  x.fillRect(tx0, ty - 1.5, activeX - tx0, 3);

  stops.forEach((lbl, i) => {
    const nx = tx0 + (tx1 - tx0) * (i / 3);
    if (i < 2) {
      x.fillStyle = OBS;
      x.fillRect(nx - 4, ty - 4, 8, 8);
    } else if (i === 2) {
      // Active milestone: Brushed Brass core inside sharp Obsidian frame
      x.fillStyle = PAPER_DIM;
      x.fillRect(nx - 8, ty - 8, 16, 16);
      x.strokeStyle = OBS;
      x.lineWidth = 1.1;
      x.strokeRect(nx - 8, ty - 8, 16, 16);
      x.fillStyle = BRASS;
      x.fillRect(nx - 4, ty - 4, 8, 8);
    } else {
      x.fillStyle = PAPER;
      x.fillRect(nx - 4, ty - 4, 8, 8);
      x.strokeStyle = GRAPHITE;
      x.lineWidth = 1;
      x.strokeRect(nx - 4, ty - 4, 8, 8);
    }
    x.fillStyle = i <= 2 ? OBS : GRAPHITE;
    x.font = `${i === 2 ? 500 : 400} 8px "DM Mono", monospace`;
    if ('letterSpacing' in x) x.letterSpacing = '0.4px';
    x.textAlign = i === 0 ? 'left' : i === 3 ? 'right' : 'center';
    x.fillText(lbl, i === 0 ? nx - 4 : i === 3 ? nx + 4 : nx, ty + 26);
  });
  x.textAlign = 'left';

  hair(py + 98, L + 14, R - 14, OBS, 0.14, hw);
  x.fillStyle = GRAPHITE;
  x.font = '400 9.5px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.5px';
  x.fillText('HUB SCAN VERIFIED · 11:24', L + 14, py + 116);

  // Order Summary & Verified Invoice Ledger
  const sy = 372;
  x.fillStyle = GRAPHITE;
  x.font = '500 9.5px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.0px';
  x.fillText('ORDER SUMMARY', L, sy);
  x.fillStyle = PRUS;
  x.textAlign = 'right';
  x.fillText('VERIFIED', R, sy);
  x.textAlign = 'left';
  hair(sy + 12, L, R, OBS, 0.85, 1.0);

  const lines = [
    ['01', 'Core Supply Batch', '€2,400.00'],
    ['02', 'Priority Dispatch', '€320.00'],
    ['03', 'Inspection & Handling', '€180.00'],
  ];
  let ly = sy + 12;
  lines.forEach(([idx, name, amt]) => {
    x.fillStyle = GRAPHITE;
    x.font = '400 10px "DM Mono", monospace';
    if ('letterSpacing' in x) x.letterSpacing = '0.5px';
    x.fillText(idx, L, ly + 30);

    x.fillStyle = OBS;
    x.font = '400 15px Newsreader, Georgia, serif';
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillText(name, L + 28, ly + 30);

    x.fillStyle = OBS;
    x.font = '400 12px "DM Mono", monospace';
    x.textAlign = 'right';
    x.fillText(amt, R, ly + 30);
    x.textAlign = 'left';

    ly += 46;
    hair(ly, L, R, OBS, 0.16, hw);
  });

  // Verified Invoice Total Strip
  const iy = ly + 12, ih = 68;
  x.fillStyle = PAPER_CARD;
  x.fillRect(L, iy, CW, ih);
  hair(iy, L, R, OBS, 0.9, 1.2);
  hair(iy + ih, L, R, OBS, 0.28, hw);

  x.fillStyle = GRAPHITE;
  x.font = '500 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.fillText('VERIFIED INVOICE TOTAL', L + 14, iy + 24);
  x.fillStyle = PRUS;
  x.font = '400 9.5px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.5px';
  x.fillText('INV-4082 · PAID IN FULL', L + 14, iy + 48);

  x.fillStyle = OBS;
  x.font = '500 25px Newsreader, Georgia, serif';
  if ('letterSpacing' in x) x.letterSpacing = '-0.4px';
  x.textAlign = 'right';
  x.fillText('€2,900.00', R - 14, iy + 44);
  x.textAlign = 'left';

  // Primary Action CTA: 1-TAP REORDER (sharp Matte Obsidian with Brushed Brass top accent)
  const by = 634, bh = 58;
  x.fillStyle = OBS;
  x.fillRect(L, by, CW, bh);
  x.fillStyle = BRASS;
  x.fillRect(L, by, CW, 2.2);

  x.fillStyle = PAPER;
  x.font = '500 13px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.4px';
  x.fillText('1-TAP REORDER', L + 20, by + 35);
  drawArrow(x, R - 48, R - 20, by + 30, PAPER, 1.25);

  // Secondary micro actions
  x.fillStyle = GRAPHITE;
  x.font = '400 9.5px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('PDF RECEIPT', L, 720);
  x.textAlign = 'right';
  x.fillText('SUPPORT DESK →', R, 720);
  x.textAlign = 'left';

  // Minimal home indicator
  x.fillStyle = 'rgba(11, 12, 14, 0.24)';
  x.fillRect(130, 760, 100, 3.5);
  if ('letterSpacing' in x) x.letterSpacing = '0px';
  x.setTransform(1, 0, 0, 1, 0, 0);
}

/** Right Phone — OWNER VIEW (Matte Obsidian Executive Edition) */
export function drawOwnerView(c) {
  const x = c.getContext('2d'), k = c.width / SCREEN.w;
  const L = 24, R = 336, CW = R - L;
  x.setTransform(1, 0, 0, 1, 0, 0);
  x.fillStyle = OBS;
  x.fillRect(0, 0, c.width, c.height);
  x.setTransform(k, 0, 0, k, 0, 0);

  const hw = Math.max(0.8, 1 / k);
  const hair = (y, x0 = L, x1 = R, col = PAPER, a = 0.18, w = hw) => {
    x.save(); x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = w;
    x.beginPath(); x.moveTo(x0, y); x.lineTo(x1, y); x.stroke(); x.restore();
  };

  drawStatusChrome(x, PAPER, 'rgba(242, 239, 233, 0.45)');

  // Concept header + live sync indicator
  x.fillStyle = 'rgba(242, 239, 233, 0.56)';
  x.font = '500 9.5px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.1px';
  x.textAlign = 'left';
  x.fillText('OWNER VIEW · CONCEPT', L, 82);

  x.fillStyle = BRASS_LT;
  x.fillRect(280, 75, 6, 6);
  x.textAlign = 'right';
  x.fillText('LIVE', R, 82);
  x.textAlign = 'left';
  hair(96, L, R, PAPER, 0.28, 1.0);

  // Executive Pulse Header
  x.fillStyle = PRUS_LT;
  x.font = '500 11px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.0px';
  x.fillText('TODAY · LIVE PULSE', L, 126);

  if ('letterSpacing' in x) x.letterSpacing = '-0.6px';
  x.fillStyle = PAPER;
  x.font = '420 31px Newsreader, Georgia, serif';
  x.fillText('Executive brief', L - 1, 164);

  // Tabular Revenue & Margin Architectural Ledger
  const ky = 184, kh = 152, midX = L + Math.round(CW * 0.54);
  x.fillStyle = '#13151A';
  x.fillRect(L, ky, CW, kh);
  x.strokeStyle = 'rgba(242, 239, 233, 0.18)';
  x.lineWidth = hw;
  x.strokeRect(L, ky, CW, kh);
  // Crisp Prussian top edge
  x.fillStyle = PRUS_LT;
  x.fillRect(L, ky, CW, 1.8);

  // Vertical cell divider
  x.save();
  x.strokeStyle = 'rgba(242, 239, 233, 0.16)';
  x.lineWidth = hw;
  x.beginPath(); x.moveTo(midX, ky); x.lineTo(midX, ky + 96); x.stroke();
  x.restore();

  // Cell 1: Revenue
  x.fillStyle = 'rgba(242, 239, 233, 0.55)';
  x.font = '500 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.fillText('REVENUE TODAY', L + 14, ky + 24);

  x.fillStyle = PAPER;
  x.font = '420 30px Newsreader, Georgia, serif';
  if ('letterSpacing' in x) x.letterSpacing = '-0.5px';
  x.fillText('€18,420', L + 14, ky + 62);

  x.fillStyle = BRASS_LT;
  x.font = '500 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.7px';
  x.fillText('+14.2% VS 30D AVG', L + 14, ky + 84);

  // Cell 2: Net Margin
  x.fillStyle = 'rgba(242, 239, 233, 0.55)';
  x.font = '500 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.fillText('NET MARGIN', midX + 14, ky + 24);

  x.fillStyle = BRASS_LT;
  x.font = '420 30px Newsreader, Georgia, serif';
  if ('letterSpacing' in x) x.letterSpacing = '-0.5px';
  x.fillText('38.4%', midX + 14, ky + 62);

  x.fillStyle = PRUS_LT;
  x.font = '400 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.6px';
  x.fillText('TARGET 35.0%', midX + 14, ky + 84);

  // Bottom strip inside ledger: architectural hourly volume ticks + count
  hair(ky + 98, L, R, PAPER, 0.16, hw);
  const bars = [0.3, 0.45, 0.62, 0.5, 0.78, 0.92, 0.68, 0.85, 1.0, 0.74, 0.58, 0.88];
  bars.forEach((v, i) => {
    const bx = L + 14 + i * 9.5, bh_ = Math.round(v * 24);
    x.fillStyle = i === bars.length - 1 ? BRASS_LT : i >= 7 ? PRUS_LT : 'rgba(242, 239, 233, 0.28)';
    x.fillRect(bx, ky + 136 - bh_, 4.5, bh_);
  });
  x.fillStyle = 'rgba(242, 239, 233, 0.72)';
  x.font = '400 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.6px';
  x.textAlign = 'right';
  x.fillText('14 ORDERS · 0 OVERDUE', R - 14, ky + 130);
  x.textAlign = 'left';

  // Pending Approvals Queue
  const qy = 368;
  x.fillStyle = BRASS_LT;
  x.font = '500 11px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.0px';
  x.fillText('3 PENDING APPROVALS', L, qy);
  x.fillStyle = 'rgba(242, 239, 233, 0.45)';
  x.font = '400 9.5px "DM Mono", monospace';
  x.textAlign = 'right';
  x.fillText('PRIORITY', R, qy);
  x.textAlign = 'left';
  hair(qy + 12, L, R, PAPER, 0.3, 1.0);

  // Primary Pending Approval Card with One-Tap APPROVE QUOTE Action Row
  const cy = qy + 24, ch = 152;
  x.fillStyle = '#161920';
  x.fillRect(L, cy, CW, ch);
  x.strokeStyle = 'rgba(198, 164, 104, 0.42)';
  x.lineWidth = hw;
  x.strokeRect(L, cy, CW, ch);
  // 2.5px Brushed Brass left architectural edge bar
  x.fillStyle = BRASS_LT;
  x.fillRect(L, cy, 2.5, ch);

  x.fillStyle = PRUS_LT;
  x.font = '500 9.5px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('QUOTE #Q-1094', L + 16, cy + 24);
  x.fillStyle = BRASS_LT;
  x.textAlign = 'right';
  x.fillText('41.2% MARGIN', R - 14, cy + 24);
  x.textAlign = 'left';

  x.fillStyle = PAPER;
  x.font = '420 19px Newsreader, Georgia, serif';
  if ('letterSpacing' in x) x.letterSpacing = '-0.2px';
  x.fillText('Commercial Fit-Out Phase II', L + 16, cy + 56);

  x.fillStyle = 'rgba(242, 239, 233, 0.65)';
  x.font = '400 10px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.5px';
  x.fillText('€6,450.00 · VERIFIED FROM PDF', L + 16, cy + 80);

  // One-tap Action Row: APPROVE QUOTE (Warm Paper sharp CTA) + REVIEW (hairline)
  const ay = cy + 98, ah = 40;
  x.fillStyle = PAPER;
  x.fillRect(L + 16, ay, 192, ah);
  x.fillStyle = OBS;
  x.font = '500 11px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '1.0px';
  x.fillText('APPROVE QUOTE', L + 30, ay + 24);
  drawArrow(x, L + 178, L + 196, ay + 20, OBS, 1.2);

  x.strokeStyle = 'rgba(242, 239, 233, 0.34)';
  x.lineWidth = hw;
  x.strokeRect(L + 216, ay, 82, ah);
  x.fillStyle = PAPER;
  x.font = '500 10px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.9px';
  x.textAlign = 'center';
  x.fillText('REVIEW', L + 257, ay + 24);
  x.textAlign = 'left';

  // Remaining 2 Queued Items
  const queue = [
    ['Q-1095 · Annual Maintenance', '€1,850', 'READY FOR SIGN-OFF'],
    ['PO-884 · Supplier Restock', '€3,120', 'MARGIN CHECK PASSED'],
  ];
  let ry = cy + ch + 14;
  queue.forEach(([title, amt, sub]) => {
    x.fillStyle = PAPER;
    x.font = '400 15.5px Newsreader, Georgia, serif';
    if ('letterSpacing' in x) x.letterSpacing = '0px';
    x.fillText(title, L, ry + 22);

    x.fillStyle = BRASS_LT;
    x.font = '500 11.5px "DM Mono", monospace';
    if ('letterSpacing' in x) x.letterSpacing = '0.4px';
    x.textAlign = 'right';
    x.fillText(amt, R, ry + 22);
    x.textAlign = 'left';

    x.fillStyle = 'rgba(242, 239, 233, 0.5)';
    x.font = '400 8.5px "DM Mono", monospace';
    if ('letterSpacing' in x) x.letterSpacing = '0.7px';
    x.fillText(sub, L, ry + 41);

    ry += 56;
    hair(ry, L, R, PAPER, 0.16, hw);
  });

  // Private Pipeline Footer Status
  x.fillStyle = 'rgba(242, 239, 233, 0.48)';
  x.font = '400 9px "DM Mono", monospace';
  if ('letterSpacing' in x) x.letterSpacing = '0.8px';
  x.fillText('LOCAL BRIEF · 08:00', L, 720);
  x.fillStyle = PRUS_LT;
  x.font = '500 9px "DM Mono", monospace';
  x.textAlign = 'right';
  x.fillText('PRIVATE NODE', R, 720);
  x.textAlign = 'left';

  // Minimal home indicator
  x.fillStyle = 'rgba(242, 239, 233, 0.24)';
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
    { t: 'ACTIVE ORDER · #4082', x: L, y: 126, size: 11, role: 'mono' },
    { t: 'Scheduled today', x: L, y: 168, size: 32, role: 'title' },
    { t: 'VERIFIED INVOICE', x: L + 14, y: 560, size: 10, role: 'mono' },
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
    { t: 'TODAY · LIVE PULSE', x: L, y: 126, size: 11, role: 'mono' },
    { t: 'Executive brief', x: L, y: 164, size: 31, role: 'title' },
    { t: '3 PENDING APPROVALS', x: L, y: 368, size: 11, role: 'mono' },
    { t: 'APPROVE QUOTE', x: L + 30, y: 514, size: 11, role: 'mono' },
  ];
  return { lines, boxes, marks, text, L, R };
}

// Legacy exports kept for #page-05 and dev asset sheets (now rendering the flagship Client View)
export function bookingPlan() { return clientViewPlan(); }
export function drawBooking(c, theme) { void theme; drawClientView(c); }
