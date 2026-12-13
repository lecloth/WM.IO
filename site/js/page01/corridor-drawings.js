// The hallway's four architectural plates: Prussian-blue cyanotype blueprints (#143766 with crisp white CAD hairlines),
// each in a matte-black float frame alternating down the corridor toward the brass-locked door.
//   FIG. 01 · WHERE MARGIN LEAKS   — Signal-loss & bottleneck CAD schematic (WhatsApp · Spreadsheets · Calls)
//   FIG. 02 · THE FRONT DOOR       — Architectural blueprint elevation of a calm, high-trust client portal
//   FIG. 03 · THE QUIET EDGE       — Precision technical flow diagram of a sealed local Private AI pipeline
//   FIG. 04 · IN BOTH HANDS        — True-scale outlines of the twin 3D phones (Client View + Owner View)
// Each drawing is sequential stroke data { w, h, segs, labels, fills } drawn on in real time as you walk.
import { clientViewPlan, ownerViewPlan, SCREEN as APP } from '../apps/booking.js';

// The two phones' true outlines (mm, y up, centred pair) — preserved exactly for the 3D twin-phone reveal
export const PHONE_PAIR = {
  gap: 22, pad: 3, region: { x0: -92.94, x1: 92.06, y0: -84.65, y1: 84.65 },
  phones: [
    { key: 'iphone18', label: 'CLIENT VIEW', x: -89.94, y: -81.65, w: 78.94, h: 163.3, r: 13.69, screen: { x: -86.99, y: -79.24, w: 73, h: 158.43, r: 10.7 },
      island: { cx: -50.5, cy: 73.9, w: 15.6, h: 6.2 }, keys: [['l', 44.26, 50.73], ['l', 27.91, 38.71], ['l', 13.73, 24.52], ['r', 17.43, 35.01]] },
    { key: 's26', label: 'OWNER VIEW', x: 11, y: -81.5, w: 78.06, h: 163, r: 7.9, screen: { x: 13.47, y: -78.69, w: 72.69, h: 157.73, r: 5.4 },
      hole: { cx: 50.03, cy: 75.1, r: 1.85 }, keys: [['r', 31.46, 50.4], ['r', 12.81, 21.44]] },
  ],
};

function sheet(w, h, size) {
  const segs = [], labels = [], fills = [], step = w / 44;
  const d = {
    w, h, size, segs, labels, fills,
    line(x1, y1, x2, y2) {
      const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / step));
      for (let i = 0; i < n; i++) segs.push([x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, x1 + (x2 - x1) * (i + 1) / n, y1 + (y2 - y1) * (i + 1) / n]);
      return d;
    },
    poly(pts, closed = false) { for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; d.line(a[0], a[1], b[0], b[1]); } return d; },
    rect(x, y, rw, rh) { return d.poly([[x, y], [x + rw, y], [x + rw, y + rh], [x, y + rh]], true); },
    arc(cx, cy, r, a0, a1, n = 12) { const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return d.poly(pts); },
    rrect(x, y, rw, rh, r) {
      const P = Math.PI;
      d.line(x + r, y, x + rw - r, y).arc(x + rw - r, y + r, r, -P / 2, 0).line(x + rw, y + r, x + rw, y + rh - r).arc(x + rw - r, y + rh - r, r, 0, P / 2)
        .line(x + rw - r, y + rh, x + r, y + rh).arc(x + r, y + rh - r, r, P / 2, P).line(x, y + rh - r, x, y + r).arc(x + r, y + r, r, P, 1.5 * P);
      return d;
    },
    circle(cx, cy, r, n = 24) { return d.arc(cx, cy, r, 0, Math.PI * 2, n); },
    dashCircle(cx, cy, r, count = 16) {
      const stepA = (Math.PI * 2) / count;
      for (let i = 0; i < count; i++) d.arc(cx, cy, r, i * stepA, i * stepA + stepA * 0.55, 3);
      return d;
    },
    disc(cx, cy, r, alpha = 1) { fills.push({ cx, cy, r, alpha, at: segs.length }); return d; },
    cross(cx, cy, r = 6) { return d.line(cx - r, cy, cx + r, cy).line(cx, cy - r, cx, cy + r); },
    xmark(cx, cy, r = 7) { return d.line(cx - r, cy - r, cx + r, cy + r).line(cx - r, cy + r, cx + r, cy - r); },
    node(cx, cy, r = 8) { return d.circle(cx, cy, r, 18).disc(cx, cy, Math.max(2.6, r * 0.34), 1); },
    head(x1, y1, x2, y2, s = 9) {
      const a = Math.atan2(y2 - y1, x2 - x1), k = 0.32;
      d.line(x2 - s * Math.cos(a - k), y2 - s * Math.sin(a - k), x2, y2).line(x2 - s * Math.cos(a + k), y2 - s * Math.sin(a + k), x2, y2); return d;
    },
    arrow(x1, y1, x2, y2, s = 9) { return d.line(x1, y1, x2, y2).head(x1, y1, x2, y2, s); },
    dash(x1, y1, x2, y2, on = 8, off = 6) {
      const L = Math.hypot(x2 - x1, y2 - y1); if (L < 0.5) return d;
      const ux = (x2 - x1) / L, uy = (y2 - y1) / L;
      for (let t = 0; t < L; t += on + off) { const e = Math.min(L, t + on); d.line(x1 + ux * t, y1 + uy * t, x1 + ux * e, y1 + uy * e); }
      return d;
    },
    dashRect(x, y, rw, rh, on = 9, off = 6) {
      return d.dash(x, y, x + rw, y, on, off).dash(x + rw, y, x + rw, y + rh, on, off)
        .dash(x + rw, y + rh, x, y + rh, on, off).dash(x, y + rh, x, y, on, off);
    },
    tickH(x0, x1, y, gap, len = 6, major = 4) {
      let i = 0;
      for (let x = x0; x <= x1 + 0.5; x += gap, i++) d.line(x, y, x, y + (i % major === 0 ? len * 1.6 : len));
      return d;
    },
    tickV(x, y0, y1, gap, len = 6, major = 4) {
      let i = 0;
      for (let y = y0; y <= y1 + 0.5; y += gap, i++) d.line(x, y, x + (i % major === 0 ? len * 1.6 : len), y);
      return d;
    },
    dimHStatic(x1, x2, y, gapHalf = 0, ext = 7) {
      const mid = (x1 + x2) / 2;
      d.line(x1, y - ext, x1, y + ext).line(x2, y - ext, x2, y + ext);
      if (gapHalf > 0 && mid - gapHalf > x1 + 12) {
        d.line(x1, y, mid - gapHalf, y).line(mid + gapHalf, y, x2, y);
      } else {
        d.line(x1, y, x2, y);
      }
      d.head(x2, y, x1, y, 7).head(x1, y, x2, y, 7);
      return d;
    },
    dimH(x1, x2, y, o = {}) { (d.dims ||= []).push({ x1, x2, y, ext: o.ext ?? w / 90, size: size * 0.9, at: segs.length }); return d; },
    text(t, x, y, o = {}) { labels.push({ t, x, y, size: o.size || size, anchor: o.anchor || 'start', faint: !!o.faint, light: !!o.light, at: segs.length }); return d; },
  };
  return d;
}

const S = 18;
export const MOUNT = 0.065;

// FIG. 01 — WHERE MARGIN LEAKS
// Precision Prussian-blue CAD signal-loss & bottleneck schematic: three fragmented inquiry channels
// (WhatsApp · Spreadsheets · Calls) converge into a constricted manual aperture where friction fractures
// signal into unanswered drop-offs before reaching conversion.
function marginLeaks() {
  const d = sheet(480, 480, S);
  const cy = 228;

  // Outer architectural registration ticks & top calibration scale
  d.cross(14, 14, 6).cross(466, 14, 6).cross(14, 466, 6).cross(466, 466, 6);
  d.line(36, 14, 444, 14).tickH(36, 444, 14, 24, 4, 4);
  d.text('SIGNAL ATTENUATION · SEC. A—A', 240, 42, { anchor: 'middle', size: 14, faint: true, light: true });

  // Vertical left datum axis tying the 3 fragmented inquiry channels
  d.dash(44, 84, 44, 372, 6, 6);
  const channels = [
    { y: 118, name: 'WHATSAPP' },
    { y: 228, name: 'SPREADSHEETS' },
    { y: 338, name: 'CALLS' },
  ];
  channels.forEach(({ y, name }) => {
    d.node(44, y, 8);
    d.line(52, y, 188, y);
    d.disc(188, y, 2.8, 1);
    d.text(name, 54, y - 16, { size: 14 });
  });

  // Converging venturi / bottleneck manifold (CAD double-hairline geometry)
  d.line(188, 96, 188, 360);
  d.poly([[188, 118], [254, 206], [288, 206]]);
  d.poly([[188, 338], [254, 250], [288, 250]]);
  // Inner converging guide traces
  d.poly([[188, 148], [250, 216], [288, 216]]);
  d.poly([[188, 308], [250, 240], [288, 240]]);
  d.line(188, cy, 252, cy);

  // Congestion hatching inside the bottleneck throat
  for (let hx = 256; hx <= 286; hx += 8) {
    d.line(hx, 206, hx - 6, 250);
  }
  // Central datum reticle over the constriction point
  d.circle(270, cy, 36, 28).dashCircle(270, cy, 48, 18);
  d.line(270, 98, 270, 180).disc(270, 180, 3, 1);
  d.text('BOTTLENECK', 270, 84, { anchor: 'middle', size: 15 });

  // Fractured drop-off bleed vectors peeling off before conversion
  d.dash(224, 170, 248, 134, 6, 5).xmark(252, 128, 6);
  d.dash(224, 286, 248, 334, 6, 5).xmark(252, 342, 6);
  d.dash(270, 276, 270, 374, 6, 5).xmark(270, 384, 7);

  // Weakening fractured output signal failing to reach target conversion
  d.dash(306, cy, 378, cy, 7, 9);
  d.xmark(386, cy, 6);

  // Hollow unreached conversion target reticle on right
  d.dashCircle(430, cy, 24, 14).circle(430, cy, 11, 18).cross(430, cy, 5);
  d.text('CONVERSION', 430, 184, { anchor: 'middle', size: 14 });
  d.text('STALLED', 430, 276, { anchor: 'middle', size: 14, faint: true });

  // Bottom datum bar & plain technical callout
  d.dash(36, 412, 444, 412, 5, 5);
  d.text('FRAGMENTED INTAKE  ·  MANUAL RE-ENTRY', 240, 446, { anchor: 'middle', size: 14 });
  return d;
}

// FIG. 02 — THE FRONT DOOR (Client Portal & Web)
// Orthographic architectural elevation of a calm, high-trust client portal:
// Swiss grid ticks, top 3-second navigation dimension, live catalogue/configurator, instant structured quote.
function frontDoor() {
  const d = sheet(480, 480, S);

  // Swiss 12-column top ticks + left module ticks
  d.line(44, 16, 436, 16).tickH(44, 436, 16, 32.66, 5, 3);
  d.line(16, 74, 16, 396).tickV(16, 74, 396, 32.2, 5, 2);

  // Top CAD dimension line broken around 3-SEC NAVIGATION
  d.dimHStatic(44, 436, 48, 102, 7);
  d.text('3-SEC NAVIGATION', 240, 53, { anchor: 'middle', size: 14 });

  // Main architectural portal elevation frame
  const fx = 44, fy = 74, fw = 392, fh = 322;
  d.rect(fx, fy, fw, fh);
  // Subtle corner architectural witness ticks
  d.line(fx - 8, fy, fx, fy).line(fx, fy - 8, fx, fy);
  d.line(fx + fw, fy, fx + fw + 8, fy).line(fx + fw, fy - 8, fx + fw, fy);

  // Navigation bar datum (y = 74..114) — crisp wireframe nav links, no browser dots
  d.line(fx, 114, fx + fw, 114);
  d.rect(fx + 18, 86, 16, 16).disc(fx + 26, 94, 2.5, 1);
  [272, 322, 372].forEach((nx) => d.line(nx, 94, nx + 34, 94));

  // Two-bay interior architectural grid (vertical datum at x = 246)
  const midX = 246;
  d.line(midX, 114, midX, 326);

  // Left Bay: Live Catalogue & Configurator elevation
  d.text('LIVE CATALOGUE', fx + 18, 146, { size: 14 });
  d.line(fx + 18, 160, midX - 22, 160);
  // Three orthographic catalogue slots with active crosshair selection
  const slots = [178, 224, 270];
  slots.forEach((sy, idx) => {
    d.rect(fx + 18, sy, 164, 34);
    if (idx === 0) {
      d.disc(fx + 32, sy + 17, 3.8, 1);
      d.line(fx + 46, sy + 13, fx + 148, sy + 13).line(fx + 46, sy + 22, fx + 116, sy + 22);
    } else {
      d.circle(fx + 32, sy + 17, 3.8, 12);
      d.line(fx + 46, sy + 17, fx + 134 - idx * 14, sy + 17);
    }
  });

  // Right Bay: Orthographic product/quote configurator preview
  d.text('CONFIGURATOR', midX + 18, 146, { size: 14 });
  d.rect(midX + 18, 162, 154, 84);
  // Orthographic projection cross-diagonals & target reticle inside viewport
  d.dash(midX + 18, 162, midX + 172, 246, 5, 5).dash(midX + 172, 162, midX + 18, 246, 5, 5);
  d.circle(midX + 95, 204, 18, 20).cross(midX + 95, 204, 8);
  // Itemised spec ledger ticks underneath
  [266, 286, 306].forEach((ly, j) => {
    d.line(midX + 18, ly, midX + 110 - j * 10, ly);
    d.line(midX + 136, ly, midX + 172, ly);
  });

  // Bottom Structural Action Band: INSTANT STRUCTURED QUOTE
  d.line(fx, 326, fx + fw, 326);
  d.text('INSTANT QUOTE', fx + 18, 367, { size: 16 });
  d.arrow(234, 361, fx + fw - 22, 361, 10);

  // Bottom CAD bay dimensions
  d.dimHStatic(fx, midX, 424, 0, 6);
  d.dimHStatic(midX, fx + fw, 424, 0, 6);
  d.text('TRUST ON SIGHT', (fx + midX) / 2, 456, { anchor: 'middle', size: 13, faint: true });
  d.text('STRUCTURED INTAKE', (midX + fx + fw) / 2, 456, { anchor: 'middle', size: 13, faint: true });
  return d;
}

// FIG. 03 — THE QUIET EDGE (Private AI & Automation)
// Precision technical flow schematic: unstructured voice note & PDF inquiry enter a double-walled
// local pipeline (PARSE -> VERIFY -> ROUTE) with blocked external leakage, outputting a verified quote
// and daily owner brief.
function quietEdge() {
  const d = sheet(480, 480, S);

  // Top Inputs: Voice Note (oscilloscope trace) + PDF Inquiry (orthographic document sheet)
  d.text('VOICE NOTE', 112, 26, { anchor: 'middle', size: 15 });
  const amp = [8, 18, 28, 14, 30, 20, 10];
  d.line(70, 68, 154, 68);
  amp.forEach((a, i) => {
    const wx = 82 + i * 10;
    d.line(wx, 68 - a * 0.55, wx, 68 + a * 0.55);
  });
  d.disc(112, 92, 3, 1);

  d.text('PDF INQUIRY', 368, 26, { anchor: 'middle', size: 15 });
  // Orthographic folded-corner document elevation
  d.poly([[346, 44], [380, 44], [390, 54], [390, 88], [346, 88]], true);
  d.poly([[380, 44], [380, 54], [390, 54]]);
  d.line(354, 62, 382, 62).line(354, 71, 382, 71).line(354, 80, 372, 80);
  d.disc(368, 92, 3, 1);

  // Converging input manifold into sealed local perimeter
  d.poly([[112, 92], [112, 118], [240, 118]]).poly([[368, 92], [368, 118], [240, 118]]);
  d.arrow(240, 118, 240, 152, 9);

  // Center Sealed Double-Wall Local Containment Perimeter
  d.dashRect(24, 144, 432, 186, 10, 6);
  d.rect(36, 156, 408, 162);
  d.cross(36, 156, 5).cross(444, 156, 5).cross(36, 318, 5).cross(444, 318, 5);
  d.text('LOCAL PIPELINE · ZERO CLOUD', 240, 188, { anchor: 'middle', size: 15 });

  // Precision Instrument Pipeline inside the sealed wall: PARSE -> VERIFY -> ROUTE
  const py = 244;
  d.node(112, py, 16);
  d.arrow(128, py, 212, py, 9);
  // Central verification core: concentric double ring + crosshair
  d.circle(240, py, 24, 28).circle(240, py, 13, 20).disc(240, py, 3.6, 1);
  d.arrow(264, py, 350, py, 9);
  d.node(368, py, 16);

  d.text('PARSE', 112, 294, { anchor: 'middle', size: 14 });
  d.text('VERIFY', 240, 294, { anchor: 'middle', size: 14 });
  d.text('ROUTE', 368, 294, { anchor: 'middle', size: 14 });

  // Outward leak-prevention barrier tick on outer right perimeter
  d.dash(444, py, 466, py, 4, 4).line(466, py - 12, 466, py + 12).xmark(474, py, 4.5);

  // Bifurcated structured output bus leaving bottom port
  d.line(240, 318, 240, 358);
  d.poly([[240, 358], [122, 358]]).arrow(122, 358, 122, 388, 9);
  d.poly([[240, 358], [358, 358]]).arrow(358, 358, 358, 388, 9);

  // Structured Output Terminals (architectural corner brackets, not heavy SaaS boxes)
  const bracket = (cx, y0, hw) => {
    d.poly([[cx - hw, y0 + 10], [cx - hw, y0], [cx + hw, y0], [cx + hw, y0 + 10]]);
    d.poly([[cx - hw, y0 + 68], [cx - hw, y0 + 78], [cx + hw, y0 + 78], [cx + hw, y0 + 68]]);
  };
  bracket(122, 394, 96);
  d.text('VERIFIED QUOTE', 122, 428, { anchor: 'middle', size: 15 });
  d.text('ZERO RE-ENTRY', 122, 454, { anchor: 'middle', size: 13, faint: true });

  bracket(358, 394, 96);
  d.text('OWNER BRIEF', 358, 428, { anchor: 'middle', size: 15 });
  d.text('08:00 DAILY', 358, 454, { anchor: 'middle', size: 13, faint: true });
  return d;
}

// FIG. 04 — IN BOTH HANDS (Twin 3D Phones stepping out of the frame)
// True hardware outlines of iPhone + Android, carrying wireframe plans for Client View (left) & Owner View (right),
// which seamlessly lift out into the live 3D twin phones.
function phones() {
  const R = PHONE_PAIR.region, M = 2.4, top = 6;
  const w = (R.x1 - R.x0) * M, h = (R.y1 - R.y0) * M + 2 * top;
  const d = sheet(w, h, S);
  const U = (x) => (x - R.x0) * M, V = (y) => top + (R.y1 - y) * M;
  d.region = { u: 0, v: top, w: (R.x1 - R.x0) * M, h: (R.y1 - R.y0) * M, M };
  const plans = [clientViewPlan(), ownerViewPlan()];
  PHONE_PAIR.phones.forEach((p, idx) => {
    d.rrect(U(p.x), V(p.y + p.h), p.w * M, p.h * M, p.r * M);
    const s = p.screen; d.rrect(U(s.x), V(s.y + s.h), s.w * M, s.h * M, s.r * M);
    if (p.island) { const i = p.island; d.rrect(U(i.cx - i.w / 2), V(i.cy + i.h / 2), i.w * M, i.h * M, i.h * M / 2); }
    if (p.hole) d.circle(U(p.hole.cx), V(p.hole.cy), p.hole.r * M);
    p.keys.forEach(([side, y0, y1]) => { const x = side === 'l' ? U(p.x) - 1.6 : U(p.x + p.w) + 1.6; d.line(x, V(y1), x, V(y0)); });
    const k = s.w * M / APP.w, ox = U(s.x), oy = V(s.y + s.h) + (s.h * M - APP.h * k) / 2, plan = plans[idx];
    const P = (x, y) => [ox + x * k, oy + y * k];
    plan.lines.forEach(([a, b, c, e]) => d.line(...P(a, b), ...P(c, e)));
    plan.boxes.forEach(([a, b, bw, bh]) => { const [x, y] = P(a, b); d.rect(x, y, bw * k, bh * k); });
    plan.marks.forEach(([a, b, c, e]) => d.line(...P(a, b), ...P(c, e)));
    plan.text.forEach((t) => {
      const cw = t.role === 'mono' ? 0.62 : 0.46, tw = t.t.length * t.size * cw;
      const x = t.anchor === 'center' ? t.x - tw / 2 : t.anchor === 'right' ? t.x - tw : t.x;
      const [x0, y0] = P(x, t.y - t.size * 0.62), [x1, y1] = P(x + tw, t.y);
      if (t.size >= 28) d.rect(x0, y0, x1 - x0, y1 - y0); else d.line(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2);
    });
  });
  return d;
}

// 4 tight, purposeful architectural plates leading toward the brass-locked door (left, right, left, right)
export const FRAMES = [
  {
    key: 'leaks', side: 'l',
    fig: 'FIG. 01 · DIAGNOSIS',
    caption: 'Where margin leaks.',
    story: 'Fragmented messages, calls, and spreadsheets lose good clients before they ever buy.',
    alt: 'Prussian-blue CAD schematic showing fragmented WhatsApp, spreadsheet, and call inquiries entering a manual bottleneck and fracturing before conversion.',
    draw: marginLeaks(),
  },
  {
    key: 'frontdoor', side: 'r',
    fig: 'FIG. 02 · CLIENT PORTALS & WEB',
    caption: 'The front door.',
    story: 'Three-second navigation, a live catalogue, and structured quotes that earn trust on sight.',
    alt: 'Architectural blueprint elevation of a calm client portal with Swiss grid ticks, 3-second navigation dimension, live catalogue configurator, and instant quote bar.',
    draw: frontDoor(),
  },
  {
    key: 'privateai', side: 'l',
    fig: 'FIG. 03 · PRIVATE AI',
    caption: 'The quiet edge.',
    story: 'Client voice notes and PDFs become verified quotes and daily briefs—zero cloud leakage.',
    alt: 'Precision technical flow diagram showing voice notes and PDF inquiries entering a sealed local pipeline (parse, verify, route) and outputting a verified quote and daily owner brief.',
    draw: quietEdge(),
  },
  {
    key: 'phones', side: 'r',
    fig: 'FIG. 04 · IN BOTH HANDS',
    caption: 'In both hands.',
    story: 'One flagship mobile tracker for your clients, one calm executive pulse for you.',
    alt: 'True-scale blueprint of twin iPhone and Android phones that lift out in 3D, running Client View (active order tracker) on the left and Owner View (live revenue and approvals pulse) on the right.',
    draw: phones(),
  },
];

// Clean architectural corridor transition headline (rendered directly over the dark corridor — no muddy grey box)
export const OPENING = {
  eyebrow: '02 · ARCHITECTURE',
  lead: 'We design backwards.',
  rest: 'From where your business loses time and margin, straight back to clean engineering.',
};

export function dimParts(dm, textW, clear) {
  const { y, ext } = dm, a = Math.min(dm.x1, dm.x2), b = Math.max(dm.x1, dm.x2), mid = (a + b) / 2, hw = textW / 2 + clear;
  const s = Math.min(6, (b - a) / 8), k = 0.32;
  const segs = [[a, y - ext, a, y + ext], [b, y - ext, b, y + ext],
    [a + s * Math.cos(k), y - s * Math.sin(k), a, y], [a + s * Math.cos(k), y + s * Math.sin(k), a, y],
    [b - s * Math.cos(k), y - s * Math.sin(k), b, y], [b - s * Math.cos(k), y + s * Math.sin(k), b, y]];
  if (mid - hw > a + s + 2) { segs.push([a, y, mid - hw, y], [mid + hw, y, b, y]); return { segs, label: { x: mid, y, inline: true } }; }
  segs.push([a, y, b, y]); return { segs, label: { x: b + ext + clear + textW / 2, y, inline: true } };
}

export function toSVG(d, { ink = '#FFFFFF', ground = '#143766', pad = 0 } = {}) {
  const f = (v) => +v.toFixed(2);
  const path = d.segs.map(([a, b, c, e]) => `M${f(a)} ${f(b)}L${f(c)} ${f(e)}`).join('');
  const dimPath = (d.dims || []).map((dm) => dimParts(dm, 0, 0).segs.map(([a, b, c, e]) => `M${f(a)} ${f(b)}L${f(c)} ${f(e)}`).join('')).join('');
  const dots = (d.fills || []).map((c) => `<circle cx="${f(c.cx)}" cy="${f(c.cy)}" r="${f(c.r)}" fill="${ink}" fill-opacity="${c.alpha}"/>`).join('');
  const txt = d.labels.filter((l) => l.t).map((l) => `<text x="${f(l.x)}" y="${f(l.y)}" font-size="${f(l.size)}" text-anchor="${l.anchor}"${l.faint ? ' opacity="0.72"' : ''}>${l.t}</text>`).join('');
  return `<svg viewBox="${-pad} ${-pad} ${f(d.w + 2 * pad)} ${f(d.h + 2 * pad)}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">` +
    `<rect x="${-pad}" y="${-pad}" width="${f(d.w + 2 * pad)}" height="${f(d.h + 2 * pad)}" fill="${ground}"/>` +
    `<path d="${path}${dimPath}" fill="none" stroke="${ink}" stroke-width="1" vector-effect="non-scaling-stroke" stroke-linecap="round"/>${dots}` +
    `<g fill="${ink}" font-family="DM Mono, monospace" font-weight="500" letter-spacing=".06em">${txt}</g></svg>`;
}
