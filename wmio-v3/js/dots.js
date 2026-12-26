// The painter: every dot, ring and streak on the page goes to the graphics card in one go, so a frame costs it next to nothing
// however many dots there are (drawn the ordinary way, the same picture took up to fifty milliseconds on a sharp screen: that was the stutter).
// Where the graphics card can't help, it's the ordinary canvas, with the same picture.
const VS = `#version 300 es
layout(location=0) in vec4 ab; layout(location=1) in vec2 rw; layout(location=2) in vec4 ink; uniform vec3 view;   // from and to (the same spot for a dot), radius and line width (0: filled), colour; the page's size and its sharpness
flat out vec4 seg; flat out vec2 size; flat out vec4 col; out vec2 at;
void main(){ vec2 k = vec2(gl_VertexID & 1, gl_VertexID >> 1); seg = ab * view.z; size = rw * view.z; col = vec4(ink.rgb * ink.a, ink.a); float pad = size.x + size.y * .5 + 1.;
  at = mix(min(seg.xy, seg.zw) - pad, max(seg.xy, seg.zw) + pad, k); gl_Position = vec4(at / (view.xy * view.z) * vec2(2., -2.) + vec2(-1., 1.), 0., 1.); }`;
const FS = `#version 300 es
precision highp float; flat in vec4 seg; flat in vec2 size; flat in vec4 col; in vec2 at; out vec4 o;
void main(){ vec2 l = seg.zw - seg.xy, p = at - seg.xy; float n = dot(l, l), d = length(n > 0. ? p - l * clamp(dot(p, l) / n, 0., 1.) : p);
  float m = size.y > 0. ? clamp(size.y * .5 + .5 - abs(d - size.x), 0., 1.) : clamp(size.x + .5 - d, 0., 1.); if (m <= 0.) discard; o = col * m; }`;
const STRIDE = 28, byte = v => v <= 0 ? 0 : v >= 255 ? 255 : v + .5 | 0;

export function initDots(cv, bg){
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  return gl ? card(cv, gl, bg) : plain(cv, bg);
}

function card(cv, gl, bg){
  let W = 1, H = 1, D = 1, cap = 0, n = 0, F, C, view, buf, dead = false, data;
  const grow = to => { const old = data; data = new ArrayBuffer(to * STRIDE); if (old) new Uint8Array(data).set(new Uint8Array(old, 0, n * STRIDE)); F = new Float32Array(data); C = new Uint8Array(data); cap = to; if (buf) gl.bufferData(gl.ARRAY_BUFFER, to * STRIDE, gl.DYNAMIC_DRAW); };
  const set = () => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]){ const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
    gl.linkProgram(p); gl.useProgram(p); view = gl.getUniformLocation(p, 'view'); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, cap * STRIDE, gl.DYNAMIC_DRAW);
    [[4, gl.FLOAT, false, 0], [2, gl.FLOAT, false, 16], [4, gl.UNSIGNED_BYTE, true, 24]].forEach(([s, t, norm, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, t, norm, STRIDE, off); gl.vertexAttribDivisor(i, 1); });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(bg[0] / 255, bg[1] / 255, bg[2] / 255, 1); };
  grow(8192); set();
  // a phone can take the graphics card back while you're in another app: start over when it returns
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); dead = true; }); cv.addEventListener('webglcontextrestored', () => { dead = false; set(); });
  const put = (x0, y0, x1, y1, r, w, R, G, B, A) => { if (n >= cap) grow(cap * 2); const o = n * 7, c = n++ * STRIDE + 24; F[o] = x0; F[o + 1] = y0; F[o + 2] = x1; F[o + 3] = y1; F[o + 4] = r; F[o + 5] = w; C[c] = byte(R); C[c + 1] = byte(G); C[c + 2] = byte(B); C[c + 3] = byte(A * 255); };
  return { card: true,
    size(w, h, d){ W = w; H = h; D = d; cv.width = Math.round(W * D); cv.height = Math.round(H * D); },
    begin(){ n = 0; },
    dots(b, off, count, R, G, B, A){ for (let i = off, e = off + count * 3; i < e; i += 3) put(b[i], b[i + 1], b[i], b[i + 1], b[i + 2], 0, R, G, B, A); },
    dot(x, y, r, R, G, B, A){ put(x, y, x, y, r, 0, R, G, B, A); },
    ring(x, y, r, w, R, G, B, A){ put(x, y, x, y, r, w, R, G, B, A); },
    lines(b, count, w, R, G, B, A){ for (let i = 0, e = count * 4; i < e; i += 4) put(b[i], b[i + 1], b[i + 2], b[i + 3], w / 2, 0, R, G, B, A); },
    end(){ if (dead) return; gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); if (!n) return; gl.uniform3f(view, W, H, D); gl.bufferSubData(gl.ARRAY_BUFFER, 0, C, 0, n * STRIDE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); } };
}

function plain(cv, bg){
  const g = cv.getContext('2d', { alpha: false }); let W = 1, H = 1; const ink = (R, G, B, A) => `rgba(${byte(R)},${byte(G)},${byte(B)},${Math.min(1, Math.max(0, A)).toFixed(3)})`, round = (x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, 6.283); };
  return { card: false,
    size(w, h, d){ W = w; H = h; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); g.lineCap = 'round'; },
    begin(){ g.fillStyle = ink(...bg, 1); g.fillRect(0, 0, W, H); },
    dots(b, off, count, R, G, B, A){ if (!count) return; g.fillStyle = ink(R, G, B, A); g.beginPath(); for (let i = off, e = off + count * 3; i < e; i += 3) round(b[i], b[i + 1], b[i + 2]); g.fill(); },
    dot(x, y, r, R, G, B, A){ g.fillStyle = ink(R, G, B, A); g.beginPath(); round(x, y, r); g.fill(); },
    ring(x, y, r, w, R, G, B, A){ g.strokeStyle = ink(R, G, B, A); g.lineWidth = w; g.beginPath(); round(x, y, r); g.stroke(); },
    lines(b, count, w, R, G, B, A){ if (!count) return; g.strokeStyle = ink(R, G, B, A); g.lineWidth = w; g.beginPath(); for (let i = 0, e = count * 4; i < e; i += 4){ g.moveTo(b[i], b[i + 1]); g.lineTo(b[i + 2], b[i + 3]); } g.stroke(); },
    end(){} };
}
