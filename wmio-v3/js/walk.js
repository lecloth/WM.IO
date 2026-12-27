// The street, between its rendered pictures. Shown one after the other, pictures are a flipbook. Here the page also has the
// street's true shape (shape.bin: every wall, board, awning, crate and bulb). It draws that shape from wherever you stand and
// paints each point with the colour it has in the two nearest renders, unless something stood in front of it there. So you
// can be anywhere on the walk, at any speed, and lean a little. Standing on a render, the picture is exactly that render.
// The camera walks up to each board, turns to it and steps closer; the boards never leave their walls.
const NEAR = 0.06, FARZ = 260, n = v => v.toFixed(6), rad = Math.PI / 180;
const CAM = `struct Rig { vec3 p, r, u, a; };                                          // where a camera is, and its right, up and away
vec3 seen(vec3 q, Rig c){ vec3 d = q - c.p; return vec3(dot(d, c.r), dot(d, c.u), dot(d, c.a)); }      // a point as that camera sees it: right, up, away
vec4 clip(vec3 v, vec2 t){ return vec4(v.xy / t, (v.z * ${n((FARZ + NEAR) / (FARZ - NEAR))} - ${n(2 * FARZ * NEAR / (FARZ - NEAR))}), v.z); }`;
const READ = `vec3 read(sampler2D S, vec2 uv){                                             // Catmull-Rom: keeps the edges crisp when the render is smaller than the screen
  vec2 q = uv / px, c = floor(q - .5) + .5, f = q - c, w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f), w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f), w = w1 + w2;
  vec2 a = (c - 1.) * px, b = (c + w2 / w) * px, e = (c + 2.) * px;
  vec3 r = texture(S, vec2(b.x, a.y)).rgb * w.x * w0.y + texture(S, vec2(a.x, b.y)).rgb * w0.x * w.y + texture(S, b).rgb * w.x * w.y + texture(S, vec2(e.x, b.y)).rgb * w3.x * w.y + texture(S, vec2(b.x, e.y)).rgb * w.x * w3.y;
  return max(r / (w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y), 0.); }`;
const VS = `#version 300 es
${CAM}
uniform vec4 bend; uniform vec3 hinge;                                      // a cat's arm turns at the shoulder when it waves; everything else stays where it is
vec3 bent(vec3 p){ vec3 d = p - hinge; return p + 2. * cross(bend.xyz, cross(bend.xyz, d) + bend.w * d); }
uniform Rig eye; uniform vec2 tn, crop; in vec3 v; out vec3 q; invariant gl_Position;
void main(){ q = bent(v); gl_Position = clip(seen(q, eye), tn * crop); }`;
const DVS = `#version 300 es
${CAM}
uniform vec4 bend; uniform vec3 hinge;                                      // a cat's arm turns at the shoulder when it waves; everything else stays where it is
vec3 bent(vec3 p){ vec3 d = p - hinge; return p + 2. * cross(bend.xyz, cross(bend.xyz, d) + bend.w * d); }
uniform Rig eye; uniform vec2 tn; in vec3 v; out float z; void main(){ vec3 s = seen(bent(v), eye); z = s.z; gl_Position = clip(s, tn); }`;
const DFS = `#version 300 es
precision highp float; in float z; out vec4 o; void main(){ o = vec4(z, 0., 0., 1.); }`;
// next to how far away everything is, the map says where the edges are: over a flat surface 1/z runs in a straight line, and where it doesn't, something ends. Only there the page has to look twice
const EVS = `#version 300 es
void main(){ gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }`;
const EFS = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D Z; out vec4 o;
float r(ivec2 p){ return 1. / max(texelFetch(Z, clamp(p, ivec2(0), textureSize(Z, 0) - 1), 0).r, .01); }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); float z = r(p), e = 0.; for (int k = 1; k < 3; k++) for (int i = 0; i < 4; i++){ ivec2 d = k * (i == 0 ? ivec2(1, 0) : i == 1 ? ivec2(0, 1) : i == 2 ? ivec2(1, 1) : ivec2(1, -1)); e = max(e, abs(r(p + d) + r(p - d) - 2. * z) / z); }
  o = vec4(1. / z, e > .004 ? 1. : 0., 0., 1.); }`;
// a picture as it is in its file (brightness, and two colours at half size), turned into the colours of the screen
const PFS = `#version 300 es
precision highp float; precision highp sampler2D; uniform sampler2D Y, U, V; out vec4 o;
void main(){ vec2 p = gl_FragCoord.xy / vec2(textureSize(Y, 0)); float y = 1.164384 * (texelFetch(Y, ivec2(gl_FragCoord.xy), 0).r - .0627451), u = texture(U, p).r - .5019608, v = texture(V, p).r - .5019608;
  o = vec4(y + 1.596027 * v, y - .391762 * u - .812968 * v, y + 2.017232 * u, 1.); }`;
// while the street is still putting itself together there's nothing to walk around yet: one picture, moved by the hair the camera has moved since
const BFS = `#version 300 es
precision highp float; precision highp sampler2D;
${CAM}
uniform sampler2D A; uniform Rig eye, ca; uniform vec2 tn, px, crop, size; out vec4 o;
${READ}
void main(){ vec2 n = (gl_FragCoord.xy / size * 2. - 1.) * crop * tn; vec3 s = seen(eye.p + (eye.r * n.x + eye.u * n.y + eye.a) * 6., ca); vec2 u = .5 + .5 * s.xy / (s.z * tn); o = vec4(read(A, vec2(u.x, 1. - u.y)), 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2D;
${CAM}
uniform sampler2D A, B, C, D, zA, zB, zC, zD, gone; uniform Rig ca, cb, cc, cd, me; uniform vec2 zp; uniform float t, still, bare; uniform vec3 on; uniform vec2 tn, px; uniform vec4 grid; uniform sampler2D b0, b1, b2; uniform vec3 bc[3], bs[3]; uniform float lit; in vec3 q; out vec4 o;     // b0-b2: what's on the boards (their middle: bc, their size and side: bs). grid: the far dots' spacing, first column, first row, how far away
vec3 Q;
${READ}
vec2 spot(vec3 s){ return .5 + .5 * s.xy / (s.z * tn); }
float ahead(float z, vec2 u, vec4 g){                                      // a flat surface goes through your point (g: which way it looks, and how far it is). At this spot of a render: is something in front of it (more than 0), is it that surface (0), or is it further back (less)?
  vec2 m = (floor(u / zp) + .5) * zp; float k = dot(g.xyz, vec3((m * 2. - 1.) * tn, 1.)) / g.w; return k <= 0. ? 1. : 1. / (k * max(z, .01)) - 1.; }
float ahead(sampler2D Z, vec2 u, vec4 g){ return ahead(texture(Z, u).r, u, g); }
vec4 plane(Rig cy, vec3 side){ vec3 g = vec3(dot(side, cy.r), dot(side, cy.u), dot(side, cy.a)); return vec4(g, dot(g, seen(Q, cy))); }
vec4 at(Rig cy, sampler2D Z, vec3 side, bool other){                           // where this point sits in a render, how well that render saw it, and whether it saw it at all (a harder and a softer answer)
  vec3 s = seen(Q, cy); if (s.z < .05) return vec4(.5, .5, 0., 0.); vec2 u = spot(s), e = min(u, 1. - u); float w = smoothstep(0., .05, min(e.x, e.y)); if (still > .5) return vec4(u.x, 1. - u.y, w, w);
  vec2 zz = texture(Z, u).rg; float soft = 1. - smoothstep(.02, .05, s.z / max(zz.r, .01) - 1.); if (dot(side, cy.p - Q) <= 0.) return vec4(u.x, 1. - u.y, 0., w * soft);      // the side of a thing that render couldn't see
  vec4 g = plane(cy, side); float hard = 1. - smoothstep(.004, .010, ahead(zz.r, u, g)); if (!other && zz.g < .5) return vec4(u.x, 1. - u.y, w * smoothstep(.3, .6, hard), w * soft);
  vec2 y = zp * (other ? 3.5 : 1.5), h = vec2(0.); float t = 0., back = 0.;
  for (int i = 0; i < 4; i++){ vec2 d = vec2(i < 2 ? y.x : -y.x, i % 2 == 0 ? y.y : -y.y); float a = ahead(Z, u + d, g), k = smoothstep(.006, .012, a); h += d * k; t += k; back = max(back, -a); }
  if (other) hard *= (1. - min(t, 1.)) * (1. - smoothstep(.012, .024, back));   // a render from further away has its edges a little out of focus: only what's well clear of any edge
  else if (t > 0.){ vec2 v = u - h / t * min(t, 1.); hard *= 1. - min(t, 1.) * smoothstep(.006, .02, abs(ahead(Z, v, g))); u = v; }      // right beside something in front of it: the same surface, read a few pixels further from that edge
  return vec4(u.x, 1. - u.y, w * smoothstep(.3, .6, hard), w * soft); }
vec3 boards(vec3 c){                                                         // the boards aren't in the renders: the page puts them up, so their words can change
  if (lit <= 0.) return c;
  for (int i = 0; i < 3; i++){ vec3 d = q - bc[i]; if (abs(d.x) > .015) continue; vec2 u = vec2(.5 - d.y * bs[i].z / bs[i].x, .5 - d.z / bs[i].y); if (min(u.x, u.y) < 0. || max(u.x, u.y) > 1.) continue;
    vec3 t = i == 0 ? texture(b0, u).rgb : i == 1 ? texture(b1, u).rgb : texture(b2, u).rgb; t = mix(t, vec3(.878, .910, .886), bare); return mix(c, t * mix(vec3(.17, .2, .2), vec3(1.), on[i]), lit); }
  return c; }
// painted on a shutter: the paint takes the light and the shadows of what's under it
uniform sampler2D m0, m1; uniform vec3 mc[2], ms[2]; uniform vec2 wet;
vec3 painted(vec3 c){
  for (int i = 0; i < 2; i++){ vec3 d = q - mc[i]; if (wet[i] <= 0. || abs(d.x) > .02) continue; vec2 u = vec2(.5 - d.y * ms[i].z / ms[i].x, .5 - d.z / ms[i].y); if (min(u.x, u.y) < 0. || max(u.x, u.y) > 1.) continue;
    float a = (i == 0 ? texture(m0, u).a : texture(m1, u).a) * (1. - smoothstep(wet[i] * 1.2 - .2, wet[i] * 1.2, u.x)), l = dot(c, vec3(.3, .59, .11)); return mix(c, vec3(.93, .95, .90) * min(1., .22 + 2.1 * l), a * .94); }
  return c; }
// the clock's hands. They go the other way round, and they're right
uniform vec4 clk; uniform vec3 hands;                                        // its middle and its radius, and where the hour, the minute and the second are
float hand(vec2 p, float a, float from, float to, float w, float e){ vec2 d = vec2(-sin(a), cos(a)); float l = length(p - d * clamp(dot(p, d), from, to)); return 1. - smoothstep(w - e, w + e, l); }
vec3 timely(vec3 c, float e){
  vec3 d = q - clk.xyz; if (lit <= 0. || abs(d.y) > .02 || dot(d.xz, d.xz) > clk.w * clk.w) return c; vec2 p = d.xz / clk.w, s = p + vec2(-.022, .034); e = .6 * e / clk.w;
  c *= 1. - .30 * lit * max(hand(s, hands.x, -.12, .44, .034, e + .035), hand(s, hands.y, -.15, .70, .022, e + .035));
  c = mix(c, vec3(.035, .045, .045), lit * max(hand(p, hands.x, -.12, .44, .036, e), hand(p, hands.y, -.15, .70, .024, e)));
  return mix(c, vec3(.80, .16, .10), lit * max(hand(p, hands.z, -.22, .80, .014, e), 1. - smoothstep(.052 - e, .052 + e, length(p)))); }
void main(){
  Q = q; float fine = max(length(dFdx(q)), length(dFdy(q)));
  if (abs(q.y - grid.w) < .01){ vec2 g = q.xz / grid.x, c = floor(g + .5), d = g - c; float l = length(d);                        // a dot that has flown off (to a phone, to a letter) isn't here any more:
    if (l < .24 && texelFetch(gone, ivec2(c - grid.yz), 0).r > .5) Q.xz = (c + d / max(l, .001) * .3) * grid.x; }                 // its spot shows the wall right beside it
  vec3 side = cross(dFdx(q), dFdy(q)); if (dot(side, me.p - q) < 0.) side = -side;                                             // which way this surface looks
  vec4 a = at(ca, zA, side, false), b = t > 0. ? at(cb, zB, side, false) : vec4(a.xy, 0., 0.); vec2 ua = spot(seen(Q, ca)), ub = spot(seen(Q, cb)), da = dFdx(ua), ea = dFdy(ua), db = dFdx(ub), eb = dFdy(ub);
  float ra = abs(da.x * ea.y - da.y * ea.x) + 1e-9, rb = abs(db.x * eb.y - db.y * eb.x) + 1e-9;                  // which of the two renders shows this spot larger: that one says more
  float wa = (1. - t) * a.z * (.04 + ra / (ra + rb)), wb = t * b.z * (.04 + rb / (ra + rb)), s = wa + wb;
  if (s > .002){ o = vec4((wa > 0. ? read(A, a.xy) * wa : vec3(0.)) + (wb > 0. ? read(B, b.xy) * wb : vec3(0.)), 1.); o.rgb = timely(painted(boards(o.rgb / s)), fine); return; }
  vec4 c = at(cc, zC, side, true), d = at(cd, zD, side, true); vec3 k;                                                       // hidden from where you stand: a render from further back or further on has seen it
  if (c.z + d.z > .02) k = ((c.z > 0. ? read(C, c.xy) * c.z : vec3(0.)) + (d.z > 0. ? read(D, d.xy) * d.z : vec3(0.))) / (c.z + d.z);
  else if (min(a.x, a.y) < 0. || max(a.x, a.y) > 1.) k = read(A, 1. - abs(1. - abs(a.xy)));                       // a window wider than the render, by a hair at the sides: the wall goes on, folded over
  else { vec4 r = vec4(0.), g = plane(ca, side); vec2 p = spot(seen(Q, ca));                                      // no render has: it's painted in from what's beside it on the same surface, best where that is clear all round
    for (int i = 1; i < 15; i++) for (int j = 0; j < 4; j++){ vec2 h = (j < 2 ? vec2(zp.x, 0.) : vec2(0., zp.y)) * (j % 2 == 0 ? 3. : -3.), v = p + h * float(i + 1), y = vec2(h.y * zp.x / zp.y, h.x * zp.y / zp.x) * .75; if (min(v.x, v.y) < .01 || max(v.x, v.y) > .99) continue;
      if (max(abs(ahead(zA, v - h, g)), abs(ahead(zA, v, g))) < .005) r += vec4(texture(A, vec2(v.x, 1. - v.y)).rgb, 1.) * (max(abs(ahead(zA, v + h, g)), max(abs(ahead(zA, v + y, g)), abs(ahead(zA, v - y, g)))) < .004 ? 1. : .004) / float(i + 2); }
    k = r.a > 0. ? r.rgb / r.a : a.w > .02 ? read(A, a.xy) : b.w > .02 ? read(B, b.xy) : c.w > .02 ? read(C, c.xy) : read(D, d.xy); }
  o = vec4(timely(painted(boards(k)), fine), 1.); }`;

/* the camera on frame f (any fraction): [x, y, height, turn (degrees, left is +), tilt]. lean: turned, tilted (radians) and shifted aside a little; closer: metres stepped forward; zoom: a longer lens, from the same spot */
export function rigAt(path, f, lean = [0, 0, 0], closer = 0, zoom = 1){
  const i = Math.min(path.length - 1, Math.max(0, f - 1)), a = Math.floor(i), b = Math.min(path.length - 1, a + 1), v = path[a].map((q, k) => q + (path[b][k] - q) * (i - a));
  const w = v[3] * rad - lean[0], p = v[4] * rad + lean[1], c = Math.cos(w), s = Math.sin(w), cp = Math.cos(p), sp = Math.sin(p);
  const r = [c, s, 0], up = [s * sp, -c * sp, cp], away = [-s * cp, c * cp, sp];
  return { p: [v[0] + r[0] * lean[2] - s * closer, v[1] + r[1] * lean[2] + c * closer, v[2]], r: r.map(k => k * zoom), u: up.map(k => k * zoom), a: away }; }
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/* a point of the street from a camera: right, up, away */
export const seen = (x, y, z, g) => { const d = [x - g.p[0], y - g.p[1], z - g.p[2]]; return [dot(d, g.r), dot(d, g.u), dot(d, g.a)]; };
/* the corners of a board (top left, top right, bottom right, bottom left) from a camera: [x, y, depth], 0..1 of the render */
export const board = ([X, Y, Z, W, H, s], g, tn) => [[s, 1], [-s, 1], [-s, -1], [s, -1]].map(([a, b]) => { const q = seen(X, Y + a * W / 2, Z + b * H / 2, g); return [0.5 + 0.5 * q[0] / (q[2] * tn[0]), 0.5 - 0.5 * q[1] / (q[2] * tn[1]), q[2]]; });

const at1 = (o, f) => { const i = Math.min(o.length - 1, Math.max(0, f - 1)), a = Math.floor(i), b = Math.min(o.length - 1, a + 1); return o[a] + (o[b] - o[a]) * (i - a); };
const lampOn = k => k <= 0 ? 0 : k >= 1 ? 1 : k < .22 ? k * 2.2 : k < .4 ? .14 : k * k * (3 - 2 * k);      // a tube light: a first blink, then it's on
const KEEP = 16, BACK = 8, ZF = 1280, CUT = 4;                                    // pictures kept on the graphics card; how far back the hidden bits are read from; the size of the "what's in front" maps; in how many slices a picture goes to the graphics card
/* slim: an upright phone only ever sees the middle of a picture, so that's all it gets: { dir, w }, the same pictures cut to a strip w wide, which is the
   same street through a narrower lens. wait: nothing is fetched until start(), and then only every 8th picture until more() */
export async function initWalk(cv, { base, ext, frames: N, have, w: fullW, h, path, tan: lens, far, assemble, grid, boards, on, murals, clock = null, acts = [], slim = null, wait = false }){
  const gl = cv.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' }); if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;
  const program = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]){ const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, 'v'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = new Proxy({}, { get: (c, k) => k in c ? c[k] : (c[k] = gl.getUniformLocation(p, k)) }); return { p, u }; };
  let main, depth, first, edges, paint, plain; try { edges = program(EVS, EFS); plain = program(EVS, BFS); paint = program(EVS, PFS); main = program(VS, FS); depth = program(DVS, DFS); first = program(VS, '#version 300 es\nprecision mediump float; out vec4 o; void main(){ o = vec4(0.); }'); } catch (e){ console.warn('walk:', e.message); return null; }
  let count = 0; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.enable(gl.DEPTH_TEST);
  const getShape = async () => { const shape = await fetch(base + 'shape.bin').then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); if (!shape) return false;
    const mm = new Int16Array(shape), S = 90, back = [[-S, far, -30], [S, far, -30], [S, far, 60], [-S, far, -30], [S, far, 60], [-S, far, 60]].flat(), pos = new Float32Array(mm.length + back.length);
    for (let i = 0; i < mm.length; i++) pos[i] = mm[i] / 1000; pos.set(back, mm.length); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW); count = pos.length / 3; return true; };
  gl.useProgram(main.p); ['A', 'B', 'C', 'zA', 'zB', 'zC', 'gone'].forEach((k, i) => gl.uniform1i(main.u[k], i)); gl.uniform1i(main.u.D, 12); gl.uniform1i(main.u.zD, 13); gl.uniform4f(main.u.grid, grid.step, grid.i0, grid.k0, far); gl.useProgram(plain.p); gl.uniform1i(plain.u.A, 0); gl.depthFunc(gl.LEQUAL);
  const ZH = Math.round(ZF * h / fullW), fbo = gl.createFramebuffer(), rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const blank = (fmt, W, H, filter) => { const T = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, W, H); for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v); return T; };
  /* the shape, piece by piece: the arms of the cats that are moving are drawn turned, the rest as it stands */
  const REST = [0, 0, 0, 1], turned = (w, a) => { const h = a * rad / 2, s = Math.sin(h); return [w.axis[0] * s, w.axis[1] * s, w.axis[2] * s, Math.cos(h)]; };
  const arms = acts.map((a, i) => ({ ...a, i })).filter(a => a.arm).sort((a, b) => a.arm[0] - b.arm[0]);
  const solid = (u, b) => { let from = 0; const draw = (s, n) => { if (n > 0) gl.drawArrays(gl.TRIANGLES, s, n); }; gl.uniform4fv(u.bend, REST);
    for (const w of arms) if (b && b[w.i]){ const [s, n] = w.arm; draw(from, s - from); gl.uniform3fv(u.hinge, w.hinge); gl.uniform4fv(u.bend, turned(w, b[w.i])); draw(s, n); gl.uniform4fv(u.bend, REST); from = s + n; }
    draw(from, count - from); };
  let raw = null, w = fullW, tn = lens, part = 1, dir = base, ZW = ZF, half = w / 2, PT = null, set = 0, begun = false, shown = false;
  let changed = true; const put = (u, name, g) => { gl.uniform3fv(u[name + '.p'], g.p); gl.uniform3fv(u[name + '.r'], g.r); gl.uniform3fv(u[name + '.u'], g.u); gl.uniform3fv(u[name + '.a'], g.a); }, lifted = new Uint8Array(grid.nx * grid.nz), GT = blank(gl.R8, grid.nx, grid.nz, gl.NEAREST); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  // the boards' pictures, with smaller copies of themselves for when they're far away
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'); let up = 0; gl.useProgram(main.p); gl.uniform3fv(main.u['bc'], boards.flatMap(b => b.slice(0, 3))); gl.uniform3fv(main.u['bs'], boards.flatMap(b => b.slice(3, 6)));
  boards.forEach((b, i) => gl.uniform1i(main.u['b' + i], 7 + i));
  const getBoards = () => boards.forEach((b, i) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { const T = gl.createTexture(); gl.activeTexture(gl.TEXTURE7 + i); gl.bindTexture(gl.TEXTURE_2D, T); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, im);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); up++; changed = true; }; im.src = base + 'board' + i + '.webp'; });
  // what's painted on the shutters: written here with the page's own letters, so it can change without a new render
  const MUR = murals || []; gl.useProgram(main.p); gl.uniform3fv(main.u.mc, MUR.flatMap(m => m.at)); gl.uniform3fv(main.u.ms, MUR.flatMap(m => m.size)); let brush = 0;
  document.fonts.load("500 100px 'Inter Tight'").catch(() => {}).then(() => MUR.forEach((m, i) => { const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.fillStyle = '#fff'; m.draw(g, S);
    const T = gl.createTexture(); gl.activeTexture(gl.TEXTURE10 + i); gl.bindTexture(gl.TEXTURE_2D, T); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, a, gl.CLAMP_TO_EDGE); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    gl.useProgram(main.p); gl.uniform1i(main.u['m' + i], 10 + i); brush = 1; changed = true; }));
  const leave = m => { let diff = false; for (let i = 0; i < lifted.length; i++) if (lifted[i] !== m[i]){ lifted[i] = m[i]; diff = true; }
    if (diff){ gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, GT); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, grid.nx, grid.nz, gl.RED, gl.UNSIGNED_BYTE, lifted); changed = true; } };

  /* the files: every 8th picture first (the whole walk already works with those), then the ones between. They stay as small
     files in memory; only the few around you are unpacked, off the main thread, and kept on the graphics card */
  const blobs = new Map(), tex = new Map(), busy = new Set(), ready = [], pool = []; let stamp = 0, next = 0, opening = 0, job = null;
  const order = [...new Set([have[0], ...[8, 4, 2, 1].flatMap(s => have.filter((f, i) => i % s === 0))])]; let limit = wait ? Math.ceil(have.length / 8) : order.length;
  const get = async () => { const now = set; while (now === set && next < limit){ const f = order[next++]; try { const r = await fetch(dir + 'f' + String(f).padStart(4, '0') + '.' + ext, { priority: 'low' }); const b = r.ok && await r.blob(); if (b && now === set) blobs.set(f, b); } catch (e) {} } };
  /* unpacking: a picture's file holds its brightness at full size and its colours at half size. Where the browser hands it over like that, it goes to
     the graphics card like that (a third of the weight) and gets its colours there; elsewhere it goes as an ordinary bitmap. Both ways in slices */
  const PLAIN = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, spare = [], SH = h / CUT; let planes = typeof ImageDecoder !== 'undefined' && fullW % 2 === 0 && SH % 2 === 0;
  const pfbo = gl.createFramebuffer();
  gl.useProgram(paint.p); ['Y', 'U', 'V'].forEach((k, i) => gl.uniform1i(paint.u[k], i));
  // which pictures: the whole ones, or the strips. Also the way from one to the other, when a phone is turned on its side
  const through = s => {
    set++; w = s ? s.w : fullW; part = w / fullW; dir = s ? s.dir : base; tn = [lens[0] * part, lens[1]]; ZW = Math.round(ZF * part); half = w / 2;
    for (const e of [...tex.values(), ...pool, ...(job && job.e ? [job.e] : [])]){ gl.deleteTexture(e.T); gl.deleteTexture(e.Z); } for (const T of [raw, ...(PT || [])]) if (T) gl.deleteTexture(T);
    tex.clear(); blobs.clear(); busy.clear(); ready.length = spare.length = pool.length = next = 0; job = null; shown = false; changed = true;
    raw = blank(gl.R16F, ZW, ZH, gl.NEAREST); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, ZW, ZH);
    PT = planes ? [blank(gl.R8, w, h, gl.NEAREST), blank(gl.R8, half, h / 2, gl.LINEAR), blank(gl.R8, half, h / 2, gl.LINEAR)] : null;
    for (const p of [main, depth, first, plain]){ gl.useProgram(p.p); gl.uniform2f(p.u.tn, tn[0], tn[1]); if (p === main || p === plain) gl.uniform2f(p.u.px, 1 / w, 1 / h); } gl.useProgram(main.p); gl.uniform2f(main.u.zp, 1 / ZW, 1 / ZH);
    if (begun) for (let i = 0; i < 8; i++) get(); };
  through(slim);
  const start = async () => { if (begun) return true; begun = true; for (let i = 0; i < 8; i++) get(); getBoards(); return getShape(); };
  const open = async blob => {
    if (planes) try {
      const d = new ImageDecoder({ type: blob.type || 'image/webp', data: await blob.arrayBuffer(), colorSpaceConversion: 'none' }), im = (await d.decode()).image, cs = im.colorSpace;
      if (im.format === 'I420' && im.visibleRect.width === w && im.visibleRect.height === h && !cs.fullRange && (cs.matrix === 'smpte170m' || cs.matrix === 'bt470bg')){
        const bytes = spare.pop() || new Uint8Array(w * h * 1.5); await im.copyTo(bytes, { layout: [{ offset: 0, stride: w }, { offset: w * h, stride: half }, { offset: w * h * 1.25, stride: half }] }); im.close(); d.close(); return { bytes }; }
      im.close(); d.close(); planes = false;
    } catch (e) { planes = false; }
    const b = await createImageBitmap(blob, PLAIN), cuts = await Promise.all(Array.from({ length: CUT }, (_, k) => createImageBitmap(b, 0, k * SH, w, SH, PLAIN))); b.close(); return { cuts }; };
  const unpack = f => { if (tex.has(f)){ tex.get(f).at = ++stamp; return; } if (busy.has(f) || opening > 3 || busy.size > 5 || !blobs.has(f)) return; busy.add(f); opening++; const now = set; open(blobs.get(f)).then(d => { if (now === set) ready.push({ f, d, step: 0 }); }, () => { if (now === set) busy.delete(f); }).finally(() => opening--); };
  const near = (f, dir, m) => { let best = 0; for (const k of have) if (m.has(k)){ if (dir < 0 ? k <= f : k >= f){ if (!best || Math.abs(k - f) < Math.abs(best - f)) best = k; } } return best; };
  /* onto the graphics card, a slice or two per frame: a whole picture at once would hold up the frame it lands in. The one you need first goes first;
     only when there's nothing near you to show yet (you jumped here), it goes in one piece */
  const room = () => ({ T: blank(gl.RGBA8, w, h, gl.LINEAR), Z: blank(gl.RG16F, ZW, ZH, gl.NEAREST) });
  function portion(){
    const { f, d, step } = job, u8 = gl.UNSIGNED_BYTE;
    if (!job.e){ let e; if (tex.size >= KEEP){ let old = 0, o = Infinity; for (const [k, v] of tex) if (v.at < o){ o = v.at; old = k; } e = tex.get(old); tex.delete(old); } else e = pool.pop() || room(); job.e = e; }
    const e = job.e; job.step++; gl.activeTexture(gl.TEXTURE0);
    if (step < CUT){
      if (d.cuts){ gl.bindTexture(gl.TEXTURE_2D, e.T); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, step * SH, gl.RGBA, u8, d.cuts[step]); d.cuts[step].close(); return; }
      [[w, SH, 0], [half, SH / 2, w * h], [half, SH / 2, w * h * 1.25]].forEach(([W, H, from], i) => { gl.bindTexture(gl.TEXTURE_2D, PT[i]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, step * H, W, H, gl.RED, u8, d.bytes, from + step * H * W); }); return; }
    if (step === CUT && d.bytes){ gl.useProgram(paint.p); PT.forEach((T, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T); }); gl.bindFramebuffer(gl.FRAMEBUFFER, pfbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, e.T, 0);
      gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); spare.push(d.bytes); return; }
    e.z = f > assemble - 14 - BACK - 2; if (e.z) front(e, f, 0); e.k = -1; e.at = ++stamp; tex.set(f, e); busy.delete(f); job = null; changed = true; }
  /* while you're still reading: one small thing per frame, so nothing is left to do at the moment the street appears (true: all done). bare: without the pictures. The room for the pictures,
     the programs (a card only really learns one when it's first used), and the first few pictures */
  let taught = false;
  function prime(bare){
    if (!begun || !count) return false;
    if (tex.size + pool.length + (job && job.e ? 1 : 0) < KEEP){ const e = room(); gl.bindFramebuffer(gl.FRAMEBUFFER, pfbo); for (const T of [e.Z, e.T]){ gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T, 0); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); pool.push(e); return false; }
    if (!taught){ taught = true; front(pool[0] || tex.values().next().value, 1, 0); gl.viewport(0, 0, 1, 1); for (const p of [first, plain, main]){ gl.useProgram(p.p); gl.drawArrays(gl.TRIANGLES, 0, 3); } return false; }
    if (bare || tex.size >= KEEP - 6) return true; for (const f of have.slice(0, KEEP - 6)) unpack(f);
    if (!job && ready.length) job = ready.shift(); if (job) portion(); return false; }
  function upload(f){
    const pick = () => { if (!job && ready.length){ let b = 0; ready.forEach((r, i) => { if (Math.abs(r.f - f) < Math.abs(ready[b].f - f)) b = i; }); job = ready.splice(b, 1)[0]; } return job; };
    const lost = () => { for (const k of tex.keys()) if (Math.abs(k - f) <= 12) return false; return true; };
    let left = (job ? CUT + 2 - job.step : 0) + ready.length * (CUT + 2), n = Math.max(2, Math.ceil(left / 6)); while (pick() && (n-- > 0 || lost())) portion(); }
  // what's in front, seen from frame f
  function front(e, f, a){
    gl.useProgram(depth.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, raw, 0); gl.viewport(0, 0, ZW, ZH); gl.clearColor(FARZ, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    put(depth.u, 'eye', rigAt(path, f)); solid(depth.u, a);
    gl.useProgram(edges.p); gl.activeTexture(gl.TEXTURE0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, e.Z, 0); gl.bindTexture(gl.TEXTURE_2D, raw); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  /* what the cats do: the render you stand in has them at rest; these are the same picture, only the piece around the paw (or the eyes), at other moments.
     They're put into that render one after the other, and the arm in the shape turns with it */
  const show = acts.map(() => ({ pics: [], k: -1, asked: false })), still = i => acts[i].swing ? (acts[i].n - 1) / 2 : 0, angle = (i, k) => k < 0 ? 0 : acts[i].swing ? acts[i].swing * (2 * k / (acts[i].n - 1) - 1) : (acts[i].span || 0) * k / (acts[i].n - 1);
  const bends = () => acts.map((a, i) => tex.get(a.at) ? angle(i, tex.get(a.at).k) : 0);
  const fetchActs = i => { const a = acts[i], s = show[i]; if (s.asked) return; s.asked = true; for (let k = 0; k < a.n; k++) fetch(base + a.file + String(k).padStart(2, '0') + '.' + ext).then(r => r.ok ? r.blob() : Promise.reject()).then(b => createImageBitmap(b, PLAIN)).then(b => { s.pics[k] = b; }).catch(() => {}); };
  const side = () => Math.round((fullW - w) / 2), inside = a => a.box[0] >= side() && a.box[0] + a.box[2] <= side() + w;      // in the strips, only what's in the middle of the picture
  function act(){ acts.forEach((a, i) => { const e = tex.get(a.at), s = show[i], want = s.k; if (!e || e.k === want) return; const pic = s.pics[want < 0 ? still(i) : want]; if (!pic) return;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.T); gl.texSubImage2D(gl.TEXTURE_2D, 0, a.box[0] - side(), a.box[1], gl.RGBA, gl.UNSIGNED_BYTE, pic); if (a.arm) front(e, a.at, acts.map((_, j) => j === i ? angle(i, want) : 0)); e.k = want; changed = true; }); }
  const FLAT = assemble - 14;                                                    // until here nothing hangs or is painted yet: the picture is all there is
  let lf = -1, ll = '', lW = 0, lH = 0, vel = 0, sec = -1;
  gl.useProgram(main.p); gl.uniform4fv(main.u.clk, clock || [0, -99, 0, 0]);
  // once a second the clock moves on, if you can see it
  const beat = (f, eye) => { if (!clock || f < FLAT) return; const q = seen(clock[0], clock[1], clock[2], eye), d = new Date(), s = d.getSeconds(); if (s === sec || q[2] < .3 || q[2] > 16 || Math.abs(q[0] / q[2]) > lens[0] * 1.1) return;
    sec = s; const m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60, T = 2 * Math.PI; gl.useProgram(main.p); gl.uniform3f(main.u.hands, h / 12 * T, m / 60 * T, s / 60 * T); changed = true; };
  if (!wait && !await start()) return null;
  const more = () => { if (limit < order.length){ limit = order.length; if (begun) for (let i = 0; i < 8; i++) get(); } };
  return { start, more, through, prime, get slim(){ return part < 1; }, get shown(){ return shown; }, get loaded(){ return blobs.size; }, ready(i){ if (!begun || !inside(acts[i])) return false; fetchActs(i); return show[i].pics.length === acts[i].n && !show[i].pics.includes(undefined); }, play(i, k){ show[i].k = k === still(i) ? -1 : k; },
    get textures(){ return [...tex.keys()].sort((a, b) => a - b); },
    /* f: the frame you're at (any fraction), eye: the camera (rigAt), iw/ih: how big the render lies over the W by H screen, bare: the boards without their print (0..1) */
    draw(f, eye, W, H, iw, ih, gone, bare = 0){
      if (!count) return false; iw *= part;
      if (gone) leave(gone);
      vel = lf < 0 ? 0 : vel * 0.7 + (f - lf) * 0.3; f = Math.min(N, Math.max(1, f)); const b0 = Math.max(1, f - BACK), lead = Math.min(N, Math.max(1, f + vel * 8));
      const lo = near(f, -1, blobs), hi = near(f, 1, blobs); for (const k of [lo, hi, near(hi + 0.5, 1, blobs), near(lead, vel < 0 ? -1 : 1, blobs), near(b0, -1, blobs), near(lo - 0.5, -1, blobs), near(Math.min(N, f + BACK), 1, blobs)]) if (k) unpack(k);
      upload(f + vel * 2); act(); beat(f, eye); const key = [...eye.p, ...eye.a, ...eye.u, bare].map(v => v.toFixed(5)).join(); if (!changed && f === lf && key === ll && W === lW && H === lH) return true;
      let a = near(f, -1, tex) || near(f, 1, tex), b = near(f, 1, tex) || a; if (!a) return false;
      if (f < assemble) a = b = b - f < f - a ? b : a;                          // while things are still flying into place: one moment, never a blend of two
      // standing right where a picture was taken: then it's that picture, as sharp and clean as it is, whichever way you turn or zoom
      const there = k => { const v = path[k - 1]; return Math.hypot(eye.p[0] - v[0], eye.p[1] - v[1], eye.p[2] - v[2]) < .0015; }, exact = f < assemble || there(a) || there(b); if (f >= assemble && !there(a) && there(b)) a = b;
      shown = true; if (f < FLAT){ changed = false; lf = f; ll = key; lW = W; lH = H; tex.get(a).at = ++stamp; const u = plain.u; gl.useProgram(plain.p); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.get(a).T); put(u, 'eye', eye); put(u, 'ca', rigAt(path, a)); gl.uniform2f(u.crop, W / iw, H / ih); gl.uniform2f(u.size, cv.width, cv.height); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); return true; }
      const c = near(b0, -1, tex) || a, d = near(Math.min(N, f + BACK), 1, tex) || b;
      changed = false; lf = f; ll = key; lW = W; lH = H; const now = ++stamp, u = main.u; for (const k of [a, b, c, d]){ const e = tex.get(k); e.at = now; if (!e.z){ e.z = true; front(e, k, 0); } }
      const bend = bends();
      // first only the shape, without colour: so every pixel is painted once, by what's really in front, and never behind something
      gl.useProgram(first.p); gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); put(first.u, 'eye', eye); gl.uniform2f(first.u.crop, W / iw, H / ih); gl.colorMask(false, false, false, false); solid(first.u, bend); gl.colorMask(true, true, true, true);
      gl.useProgram(main.p);
      [a, b, c].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex.get(k).T); gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, tex.get(k).Z); });
      gl.activeTexture(gl.TEXTURE12); gl.bindTexture(gl.TEXTURE_2D, tex.get(d).T); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, tex.get(d).Z);
      gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, GT);
      put(u, 'ca', rigAt(path, a)); put(u, 'cb', rigAt(path, b)); put(u, 'cc', rigAt(path, c)); put(u, 'cd', rigAt(path, d)); put(u, 'me', eye); put(u, 'eye', eye); gl.uniform1f(u.bare, bare);
      gl.uniform3fv(u.on, on.map(o => lampOn(at1(o, f)))); gl.uniform1f(u.t, b > a && !exact ? (f - a) / (b - a) : 0); gl.uniform1f(u.still, exact ? 1 : 0); gl.uniform1f(u.lit, up < boards.length ? 0 : Math.min(1, Math.max(0, (f - assemble + 14) / 10)));      // they switch on once they're hanging
      gl.uniform2f(u.wet, brush * Math.min(1, Math.max(0, (f - assemble + 11) / 11)), brush * Math.min(1, Math.max(0, f - assemble)));      // the first is painted as the street comes to rest
      gl.uniform2f(u.crop, W / iw, H / ih); solid(u, bend); return true; } };
}
