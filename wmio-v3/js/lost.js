// The page that isn't there (404.html). The dots leave their grid and write 404; the 0 is a moon, and somebody is sitting in
// front of it. He watches your cursor. The same 16px grid, the same push and the same pink as the rest of the site.
const cv = document.getElementById('dots'), ctx = cv.getContext('2d'), art = document.querySelector('.art');
const U = 16, still = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => 1 - Math.pow(1 - t, 3);
let W = 0, H = 0, N = 0, box = null, quiet = [], born = 0, hx, hy, tx, ty, on, rad, del, dx, dy, vx, vy, heat;
const ptr = { x: 0, y: 0, a: 0, seen: false };

/* where the dots go: two fours, a moon, and the ledge they all stand on */
function drawing(){
  const r = art.getBoundingClientRect(), b = { left: r.left, top: r.top + scrollY, height: r.height }, w = r.width, g = clamp(w / 54, 6.2, 10.5), D = Math.min(b.height * .8, w * .415), cx = b.left + w / 2, floor = b.top + (b.height + D) / 2 - D * .04, out = [];
  const c = document.createElement('canvas'), k = c.getContext('2d', { willReadFrequently: true }), fs = D * 1.02; c.width = Math.ceil(fs); c.height = Math.ceil(fs * 1.2);
  k.font = `500 ${fs}px "Inter Tight", system-ui, sans-serif`; k.textBaseline = 'alphabetic'; k.fillText('4', 0, fs); const m = k.measureText('4').width, px = k.getImageData(0, 0, c.width, c.height).data, top = fs * .727;
  for (const x0 of [cx - D / 2 - w * .025 - m, cx + D / 2 + w * .025]) for (let y = g / 2; y < top; y += g) for (let x = g / 2; x < m; x += g)
    if (px[(((fs - y) | 0) * c.width + (x | 0)) * 4 + 3] > 128) out.push([x0 + x, floor - y, 1.55]);
  const R = D / 2, my = floor - R - g * .6, holes = [[-.34, -.42, .2], [.4, .12, .16], [.22, -.6, .12], [-.52, .2, .13]];                   // the moon, with a few quieter patches
  for (let y = -R + g / 2; y < R; y += g) for (let x = -R + g / 2; x < R; x += g){ if (x * x + y * y > R * R) continue; const q = holes.some(h => Math.hypot(x / R - h[0], y / R - h[1]) < h[2]); out.push([cx + x, my + y, q ? 1.05 : 1.85]); }
  for (let x = cx - w / 2 + g / 2; x < cx + w / 2; x += g) out.push([x, floor + g, 1.2]);
  box = { cx, floor: floor + g * .4, D, g }; return out;
}
function lay(){
  const d = Math.min(devicePixelRatio || 1, 2); W = document.documentElement.clientWidth; cv.style.height = 0; H = Math.max(innerHeight, document.documentElement.scrollHeight); cv.style.height = H + 'px'; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
  const cols = Math.ceil(W / U) + 1, rows = Math.ceil(H / U) + 1, T = drawing(); N = Math.max(cols * rows, T.length);
  [hx, hy, tx, ty, rad, del, dx, dy, vx, vy, heat] = Array.from({ length: 11 }, () => new Float32Array(N)); on = new Uint8Array(N);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, idx = [...Array(N).keys()];
  for (let i = N - 1; i > 0; i--){ const j = (r() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
  for (let i = 0; i < N; i++){ hx[i] = (i % cols) * U; hy[i] = (((i / cols) | 0) % rows) * U; del[i] = r() * .45; }
  quiet = [...document.querySelectorAll('.say > *')].map(e => { const b = e.getBoundingClientRect(); return [b.left - 12, b.top + scrollY - 6, b.right + 12, b.bottom + scrollY + 6]; });       // behind the words the dots keep quiet
  T.forEach((p, j) => { const i = idx[j]; on[i] = 1; tx[i] = p[0]; ty[i] = p[1]; rad[i] = p[2]; });
}

/* him. Drawn 240 tall, sitting on y = 0, facing you */
const FUR = '#060B0C', body = new Path2D('M-48 0C-66 -30 -56 -66 -39 -98C-32 -112 -30 -124 -30 -138L30 -138C30 -124 32 -112 39 -98C56 -66 66 -30 48 0C47 4 21 5 19 -1C12 -6 5 -6 0 -3C-5 -6 -12 -6 -19 -1C-21 5 -47 4 -47 0Z');
const head = new Path2D('M-44 0C-46 -14 -47 -40 -49 -66C-49 -71 -45 -72 -42 -68L-19 -38C-8 -42 8 -42 19 -38L42 -68C45 -72 49 -71 49 -66C47 -40 46 -14 44 0C41 22 22 33 0 33C-22 33 -41 22 -44 0Z');
const ear = new Path2D('M-41 -24C-42 -38 -43 -48 -44 -57L-26 -34C-32 -32 -37 -28 -41 -24Z');
let look = [0, 0], wide = 0, lids = 1, blink = 2.4, asleep = 0;
function cat(t, a){
  const { cx, floor, D } = box, k = D * .76 / 240, hxx = cx, hyy = floor - 164 * k, ax = ptr.seen ? clamp((ptr.x - hxx) / 260, -1, 1) : Math.sin(t * .35) * .5, ay = ptr.seen ? clamp((ptr.y - hyy) / 220, -1, 1) : .1;
  look[0] += (ax - look[0]) * .09; look[1] += (ay - look[1]) * .09;
  const near = ptr.seen ? clamp(1 - (Math.hypot(ptr.x - hxx, ptr.y - hyy) - 60) / 220, 0, 1) : .25; wide += (near - wide) * .07;                         // the closer you get, the bigger his pupils
  if (t > blink) blink = t + 2.6 + Math.random() * 3.4; const shut = t < asleep ? 0 : blink - t < .14 ? 0 : 1; lids += (shut - lids) * (t < asleep ? .12 : .42);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(cx, floor); ctx.scale(k, k); ctx.fillStyle = ctx.strokeStyle = FUR; ctx.lineCap = 'round';
  const w = still ? 0 : Math.sin(t * 1.15), w2 = still ? 0 : Math.sin(t * 1.15 - 1); ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(34, -9); ctx.bezierCurveTo(74, -4, 84, 6, 84 + w * 3, 34); ctx.bezierCurveTo(84 + w * 7, 58, 66 + w2 * 13, 66, 70 + w2 * 17, 88); ctx.stroke();      // the tail, over the edge
  const br = still ? 1 : 1 + Math.sin(t * 1.7) * .008; ctx.save(); ctx.scale(1, br); ctx.fill(body); ctx.lineWidth = 2; ctx.strokeStyle = '#1B2829'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(0, -46); ctx.moveTo(-25, -3); ctx.quadraticCurveTo(-27, -34, -38, -44); ctx.moveTo(25, -3); ctx.quadraticCurveTo(27, -34, 38, -44); ctx.stroke(); ctx.restore();
  ctx.translate(look[0] * 5, -164 * br + look[1] * 3); ctx.rotate(look[0] * .07); ctx.fill(head);
  ctx.fillStyle = '#1B2829'; ctx.fill(ear); ctx.save(); ctx.scale(-1, 1); ctx.fill(ear); ctx.restore();
  for (const s of [-1, 1]){ ctx.save(); ctx.translate(s * 18.5 + look[0] * 2.5, -3 + look[1] * 1.5); ctx.rotate(s * -.16);
    if (lids > .08){ ctx.beginPath(); ctx.ellipse(0, 0, 11.5, 10.5 * lids, 0, 0, TAU); ctx.fillStyle = '#C6D06B'; ctx.fill(); ctx.clip();
      ctx.beginPath(); ctx.ellipse(look[0] * 4, look[1] * 3, 2.6 + wide * 5, 8.6, 0, 0, TAU); ctx.fillStyle = FUR; ctx.fill(); ctx.beginPath(); ctx.arc(-3 + look[0] * 2, -4, 1.9, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(0, 5, 9, 0); ctx.lineWidth = 2; ctx.strokeStyle = '#5E6837'; ctx.stroke(); }
    ctx.restore(); }
  ctx.fillStyle = '#26302F'; ctx.beginPath(); ctx.moveTo(-3.6 + look[0] * 3, 11 + look[1] * 2); ctx.lineTo(3.6 + look[0] * 3, 11 + look[1] * 2); ctx.lineTo(look[0] * 3, 15 + look[1] * 2); ctx.fill();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(200,212,208,.38)'; ctx.beginPath(); for (const s of [-1, 1]) for (const q of [-1, 1]){ ctx.moveTo(s * 15 + look[0] * 3, 13 + q * 2); ctx.quadraticCurveTo(s * 34, 11 + q * 4, s * 56, 10 + q * 9); } ctx.stroke();
  ctx.restore();
}

function frame(now){
  const t = now / 1000, age = still ? 9 : (now - born) / 1000; ctx.clearRect(0, 0, W, H); ptr.a += ((ptr.seen ? 1 : 0) - ptr.a) * .12;
  const mv = new Path2D(), lo = new Path2D(), qt = new Path2D(), hot = [];
  for (let i = 0; i < N; i++){
    const e = on[i] ? ease(clamp((age - .25 - del[i]) / 1.15, 0, 1)) : 0, bx = hx[i] + (tx[i] - hx[i]) * e, by = hy[i] + (ty[i] - hy[i]) * e; let x = bx + dx[i], y = by + dy[i], fx = -dx[i] * .06, fy = -dy[i] * .06, q = 0;
    if (ptr.a > .01 && !still){ const ux = x - ptr.x, uy = y - ptr.y, L = Math.hypot(ux, uy) || 1; if (L < 90){ const s = 1 - L / 90; fx += ux / L * s * s * 5 * ptr.a; fy += uy / L * s * s * 5 * ptr.a; q = s * ptr.a; } }
    vx[i] = (vx[i] + fx) * .78; vy[i] = (vy[i] + fy) * .78; dx[i] += vx[i]; dy[i] += vy[i]; heat[i] += (q - heat[i]) * .15;
    const wv = still ? .5 : .5 + .5 * Math.sin(bx * .011 + by * .017 - t * 1.1) * Math.sin(by * .009 + t * .55), r = on[i] ? .8 + (rad[i] - .8) * e : .6 + wv * .8;
    if (heat[i] > .03){ hot.push(x, y, r + heat[i] * .5, heat[i], on[i] ? 1 : wv); continue; }
    const p = on[i] && e > .02 ? mv : quiet.some(b => x > b[0] && x < b[2] && y > b[1] && y < b[3]) ? qt : lo; p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU);
  }
  ctx.fillStyle = 'rgba(142,166,163,.3)'; ctx.fill(lo); ctx.fillStyle = 'rgba(142,166,163,.09)'; ctx.fill(qt); ctx.fillStyle = 'rgba(236,240,238,.92)'; ctx.fill(mv);
  for (let i = 0; i < hot.length; i += 5){ const h = Math.min(1, hot[i + 3] * 1.6); ctx.fillStyle = `rgba(${236},${Math.round(240 - 58 * h)},${Math.round(238 - 40 * h)},${(.35 + .6 * Math.max(h, hot[i + 4] === 1 ? 1 : 0)).toFixed(2)})`; ctx.beginPath(); ctx.arc(hot[i], hot[i + 1], hot[i + 2], 0, TAU); ctx.fill(); }
  cat(t, still ? 1 : clamp((age - 1.25) / .5, 0, 1));
  if (!still || ptr.a > .01 && ptr.a < .99) requestAnimationFrame(frame);
}
const see = e => { ptr.x = e.pageX; ptr.y = e.pageY; ptr.seen = true; if (still) requestAnimationFrame(frame); };
addEventListener('pointermove', see, { passive: true }); addEventListener('pointerdown', e => { see(e); if (box && Math.abs(e.pageX - box.cx) < box.D * .2 && Math.abs(e.pageY - box.floor + box.D * .4) < box.D * .42) asleep = performance.now() / 1000 + 1.3; }, { passive: true });   // stroke him and he closes his eyes
const gone = () => { ptr.seen = false; }; document.documentElement.addEventListener('pointerleave', gone); addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') setTimeout(gone, 900); }, { passive: true });
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { lay(); born = -1e9; if (still) requestAnimationFrame(frame); }, 80); });
Promise.race([document.fonts.load('500 200px "Inter Tight"', '4'), new Promise(r => setTimeout(r, 1200))]).then(() => { lay(); born = performance.now(); requestAnimationFrame(frame); });
