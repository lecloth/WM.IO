"""The four cats of the street: Farhood, Zitouni, Bayouthi and Hassan. Every one is a set of soft shapes melted into one skin, with real hairs on it,
and each hair has the colour of the spot it grows from. street.py calls them and puts them where they live. Only Blender's own numpy is needed.
To look at one on its own, on any machine:   python3 cats.py <farhood|zitouni|bayouthi|hassan> <out.png> [width] [samples] [how many hairs, 1 is all] [act, 0 to 1]"""
import bpy, bmesh, math, os, sys, numpy as np
from mathutils import Vector, Matrix, Euler
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'midnight.ttf')
V = lambda *a: np.array(a, np.float32)
def ell(p, c, r, rot=None):
    q = p - V(*c)
    if rot is not None: q = q @ np.array(Euler(rot).to_matrix(), np.float32)
    r = V(*r); k0 = np.linalg.norm(q / r, axis=-1); k1 = np.linalg.norm(q / (r * r), axis=-1) + 1e-9; return k0 * (k0 - 1) / k1
def ball(p, c, r): return np.linalg.norm(p - V(*c), axis=-1) - r
def cone(p, a, b, ra, rb): a, b = V(*a), V(*b); d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)
def smin(a, b, k): h = np.clip(k - np.abs(a - b), 0, None) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def melt(ds, k): o = ds[0]; [None for d in ds[1:] if (o := smin(o, d, k)) is None]; return o
def curve(pts, n):
    P = [np.array(v, np.float64) for v in pts]; o = []
    for k in range(n + 1):
        u = k / n * (len(P) - 1); i = min(int(u), len(P) - 2); f = u - i; a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        o.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return o
def limb(p, pts, rs, n=10, k=.006): c = curve(pts, n); r = np.interp(np.linspace(0, 1, n + 1), np.linspace(0, 1, len(rs)), rs); return melt([cone(p, c[i], c[i + 1], r[i], r[i + 1]) for i in range(n)], k)
def surface(D):                                                                # where a field crosses zero: one point in every cell it passes through, one square round every edge it cuts
    S = D < 0; nx, ny, nz = D.shape; c = sum(S[a:nx - 1 + a, b:ny - 1 + b, e:nz - 1 + e].astype(np.int8) for a in (0, 1) for b in (0, 1) for e in (0, 1)); I = np.argwhere((c > 0) & (c < 8)); at = np.full(c.shape, -1, np.int32); at[tuple(I.T)] = np.arange(len(I))
    P, n = np.zeros((len(I), 3)), np.zeros(len(I))
    for ax in range(3):
        for p, q in ((0, 0), (0, 1), (1, 0), (1, 1)):
            o = np.zeros(3, int); o[(ax + 1) % 3], o[(ax + 2) % 3] = p, q; e = np.eye(3, dtype=int)[ax]; a, b = D[tuple((I + o).T)], D[tuple((I + o + e).T)]; k = (a < 0) != (b < 0); t = np.where(k, a / np.where(k, a - b, 1), 0); P += (o + e * t[:, None]) * k[:, None]; n += k
    F = []
    for ax in range(3):
        u, v = np.eye(3, dtype=int)[(ax + 1) % 3], np.eye(3, dtype=int)[(ax + 2) % 3]; e = np.eye(3, dtype=int)[ax]; lo = tuple(slice(0, s - k) for s, k in zip(D.shape, e)); hi = tuple(slice(k, None) for k in e); E = np.argwhere(S[lo] != S[hi]); E = E[(E[:, (ax + 1) % 3] > 0) & (E[:, (ax + 2) % 3] > 0) & (E[:, (ax + 1) % 3] < D.shape[(ax + 1) % 3] - 1) & (E[:, (ax + 2) % 3] < D.shape[(ax + 2) % 3] - 1)]
        q = np.stack([at[tuple((E - w).T)] for w in (0 * u, u, u + v, v)], 1); F += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
    return I + P / n[:, None], np.concatenate(F)
def skin(f, lo, hi, vox):
    ax = [np.arange(l, h + vox, vox, np.float32) for l, h in zip(lo, hi)]; S = tuple(len(a) for a in ax); D = np.empty(S, np.float32)
    for i in range(0, S[0], 24): g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1); D[i:i + 24] = f(g)
    v, t = surface(D); v = (v * vox + V(*lo)).astype(np.float32); e = vox * .5
    def out(v): g = np.stack([f(v + V(*np.eye(3)[i] * e)) - f(v - V(*np.eye(3)[i] * e)) for i in range(3)], -1); return g / (np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9)
    n = out(v); v = v - n * np.clip(f(v), -vox * .5, vox * .5)[:, None]; n = out(v); a, b, c = (v[t[:, k]] for k in range(3)); t = np.where(((np.cross(b - a, c - a) * n[t[:, 0]]).sum(-1) < 0)[:, None], t[:, ::-1], t)
    return v.astype(np.float32), t.astype(np.int32), n.astype(np.float32)
MADE = []                                                                      # everything the cats are made of
def link(o):
    bpy.context.scene.collection.objects.link(o); MADE.append(o) if o.type != 'EMPTY' else None
def orb(segments=32, ring_count=24, radius=1.):                                # a ball
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=ring_count, radius=radius); return done(bm, 'cat ball')
def hoop(major_radius, minor_radius, major_segments=72, minor_segments=14):    # a ring
    bm = bmesh.new(); a, b = major_segments, minor_segments; vs = [[bm.verts.new(((major_radius + minor_radius * math.cos(j / b * 2 * math.pi)) * math.cos(i / a * 2 * math.pi), (major_radius + minor_radius * math.cos(j / b * 2 * math.pi)) * math.sin(i / a * 2 * math.pi), minor_radius * math.sin(j / b * 2 * math.pi))) for j in range(b)] for i in range(a)]
    [bm.faces.new((vs[i][j], vs[(i + 1) % a][j], vs[(i + 1) % a][(j + 1) % b], vs[i][(j + 1) % b])) for i in range(a) for j in range(b)]; return done(bm, 'cat ring')
def done(bm, name):
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); link(o); return o
def obj(name, v, t, mat, col=None, parent=None, smooth=True):
    name = 'cat ' + name; me = bpy.data.meshes.new(name); me.from_pydata(v.tolist() if hasattr(v, 'tolist') else v, [], t.tolist() if hasattr(t, 'tolist') else t); me.update()
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if col is not None: a = me.attributes.new('col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.concatenate([col, np.ones((len(col), 1))], 1).astype(np.float32).ravel())
    o = bpy.data.objects.new(name, me); me.materials.append(mat); link(o); o.parent = parent; return o
R = np.random.default_rng(12)
def unit(a): return a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-9)
def hairs(name, v, t, n, count, length, flow, colour, mat, parent=None, lift=.5, root=.00042, wild=.18, steps=5):
    """count hairs on a skin. length(p, n), 0 for none; flow(p, n): which way it lies; colour(p, n)"""
    A, B, C = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]; ar = np.linalg.norm(np.cross(B - A, C - A), axis=1); f = R.choice(len(t), count, p=ar / ar.sum()); r1, r2 = np.sqrt(R.random(count)), R.random(count); w = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1)[..., None]
    p = (v[t[f]] * w).sum(1); q = unit((n[t[f]] * w).sum(1)); L = length(p, q) * R.uniform(.72, 1.12, count); keep = L > 2e-4; p, q, L = p[keep], q[keep], L[keep]; N = len(p)
    d = flow(p, q); d = unit(d - q * (d * q).sum(-1, keepdims=True)); d = unit(d + R.normal(0, wild, (N, 3))); li = (lift(p, q) if callable(lift) else np.full(N, lift))[:, None]
    s = np.linspace(0, 1, steps)[None, :, None]; P = p[:, None] - q[:, None] * .0006 + L[:, None, None] * (q[:, None] * li[:, None] * (s * 1.5 - .75 * s * s) + d[:, None] * (.35 * s + .65 * s * s) * np.sqrt(np.clip(1 - li[:, None] ** 2 * .55, .1, 1)))
    c = np.clip(colour(p, q) * R.normal(1, .10, (N, 1)), 0, 1); h = bpy.data.hair_curves.new(name); h.add_curves([steps] * N); at = h.attributes
    (at.get('position') or at.new('position', 'FLOAT_VECTOR', 'POINT')).data.foreach_set('vector', P.astype(np.float32).ravel())
    rad = (np.array([1, .92, .74, .46, .10])[None] if steps == 5 else np.linspace(1, .1, steps)[None]) * root * R.uniform(.8, 1.2, (N, 1)); (at.get('radius') or at.new('radius', 'FLOAT', 'POINT')).data.foreach_set('value', rad.astype(np.float32).ravel())
    at.new('col', 'FLOAT_COLOR', 'CURVE').data.foreach_set('color', np.concatenate([c, np.ones((N, 1))], 1).astype(np.float32).ravel()); h.materials.append(mat); o = bpy.data.objects.new(name, h); link(o); o.parent = parent; return o
def mat(name, col=(.5, .5, .5), rough=.6, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    for a, x in k.items(): b.inputs[a.replace('_', ' ')].default_value = x
    return m
def painted(name, rough=.85, k=1., **kw):                                      # a skin that takes its colour from its points
    if name == 'skin': kw = dict(Specular_IOR_Level=.06, **kw)                  # under fur nothing shines: on a black cat it's all you'd see
    m = mat(name, rough=rough, **kw); nt = m.node_tree; a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'col'; x = nt.nodes.new('ShaderNodeVectorMath'); x.operation = 'SCALE'; x.inputs['Scale'].default_value = k; nt.links.new(a.outputs['Color'], x.inputs[0]); nt.links.new(x.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color']); return m
def hairmat(name='hair', rough=.42, gloss=.35, dull=1.30):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'col'; h = nt.nodes.new('ShaderNodeBsdfHairPrincipled'); h.parametrization = 'COLOR'; h.inputs['Roughness'].default_value = rough; h.inputs['Radial Roughness'].default_value = .55; h.inputs['Coat'].default_value = gloss * .3; nt.links.new(a.outputs['Color'], h.inputs['Color'])
    # black hair shines like glass and turns brown or silver under a lamp: the darker the hair, the less it shines, so black stays black
    bw = nt.nodes.new('ShaderNodeRGBToBW'); nt.links.new(a.outputs['Color'], bw.inputs[0])
    for k, dull, usual in (('IOR', dull, 1.55), ('Coat', 0., gloss * .3), ('Roughness', .50, rough)): r = nt.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .03; r.inputs['From Max'].default_value = .16; r.inputs['To Min'].default_value = dull; r.inputs['To Max'].default_value = usual; nt.links.new(bw.outputs[0], r.inputs['Value']); nt.links.new(r.outputs[0], h.inputs[k])
    nt.links.new(h.outputs[0], o.inputs[0]); return m
def noise(p, s, seed=0):                                                       # soft noise, -1 to 1
    q = p * s; o = np.zeros(p.shape[:-1]); r = np.random.default_rng(seed)
    for _ in range(9): d = unit(r.normal(size=3)) * r.uniform(.6, 1.6); o = o + np.sin(q @ d * 6.283 + r.uniform(0, 6.283))
    return o / 4.2
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mixc(a, b, t): return a + (b - a) * np.asarray(t)[..., None]
def empty(n, loc=(0, 0, 0), p=None): o = bpy.data.objects.new(n, None); link(o); o.location = loc; o.parent = p; return o
# ---------- Farhood ----------
GING, STRP, CREAM = V(.80, .385, .115), V(.50, .165, .035), V(.95, .82, .62)
PINK = V(.72, .30, .25)
def farhood(Q=1.):                                                               # Q: how many hairs, 1 for the real thing
    cat = empty('farhood'); head = empty('head', (0, -.012, .335), cat); arm = empty('arm', (-.128, -.012, .176), cat)
    hm, sk = hairmat(), painted('skin', .9, .55); H = lambda *a, **k: hairs(*a, **k)
    pinkm = mat('pinkm', PINK, .38, Subsurface_Weight=.35, Subsurface_Scale=.01); pinkm.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1, .3, .2); dark = mat('dark', (.035, .012, .008), .6)
    tee = mat('tee', (.020, .020, .023), .92, Sheen_Weight=.12); capm = mat('capm', (.020, .020, .023), .9); trim = mat('trim', (.46, .050, .032), .85, Sheen_Weight=.3); leather = mat('leather', (.055, .024, .015), .45); steel = mat('steel', (.75, .73, .70), .25, Metallic=1.); bone = mat('bone', (.80, .74, .64), .7); red = mat('red', (.60, .060, .035), .7); whisk = mat('whisk', (.93, .90, .85), .35)
    # ---------- the head ----------
    EY = [V(s * .0475, -.0665, .006) for s in (-1, 1)]; ER = .0335
    def lidz(p, s): return (p[..., 2] - .006) - (.0135 + (p[..., 0] * s - .0475) * .20 - ((p[..., 0] * s - .0475) / .034) ** 2 * .009)       # the edge of the upper lid: half closed, he has seen everything
    def lowz(p, s): return (p[..., 2] - .006) + (.0200 - ((p[..., 0] * s - .0475) / .034) ** 2 * .009 - (p[..., 0] * s - .0475) * .10)
    def face(p):
        d = melt([ell(p, (0, .004, .006), (.108, .098, .090)), ell(p, (.058, -.026, -.036), (.058, .060, .047)), ell(p, (-.058, -.026, -.036), (.058, .060, .047)), ell(p, (0, .010, -.03), (.09, .08, .06))], .035)
        d = smin(d, cone(p, (0, -.082, .030), (0, -.106, -.008), .019, .013), .022)
        m = melt([ell(p, (.0215, -.101, -.034), (.0285, .0215, .0200)), ell(p, (-.0215, -.101, -.034), (.0285, .0215, .0200))], .007); d = smin(d, m, .014); d = smin(d, ell(p, (0, -.092, -.057), (.021, .019, .0125)), .009)
        for e, s in zip(EY, (-1, 1)):
            b = ball(p, e, ER); d = smax(d, -(b - .0004), .004); sh = np.maximum(ball(p, e, ER + .0052), -(b - .0004)); d = smin(d, np.maximum(sh, -lidz(p, s)), .0045); d = smin(d, np.maximum(sh, lowz(p, s)), .0045)
        return d
    v, t, n = skin(face, (-.125, -.135, -.10), (.125, .115, .115), .0021)
    def eyed(p): return np.minimum(ball(p, EY[0], ER), ball(p, EY[1], ER))
    def fcol(p, n=None):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); w = noise(p, 26, 3) * .006; o = np.broadcast_to(GING, p.shape).copy()
        s = np.zeros(ax.shape)                                                  # the M on his forehead, two lines behind each eye, and rings on the cheeks
        for c, k in ((.0095, .0036), (.029, .0042), (.050, .0046)): s = np.maximum(s, step(k * 1.5, k * .4, np.abs(ax + w - c - (z - .035) * .14)) * step(.022, .036, z))
        for z0, sl in ((.002, .42), (-.024, .30)): s = np.maximum(s, step(.0062, .0018, np.abs(z + w - z0 + (ax - .08) * sl)) * step(.072, .086, ax))
        o = mixc(o, STRP, s * .92)
        c = np.maximum(step(.047, .030, np.sqrt((ax * .82) ** 2 + ((z + .046) * 1.15) ** 2)) * step(-.05, -.075, y), step(.0085, .003, eyed(p)) * .45); c = np.maximum(c, step(-.062, -.082, z) * .75); return mixc(o, CREAM, np.clip(c, 0, 1))
    def fskin(p): return mixc(fcol(p), V(.10, .030, .020), step(.0052, .0022, eyed(p)) * (p[..., 1] < -.06))
    obj('head', v, t, sk, fskin(v), head)
    NOSE = V(0, -.128, -.004)
    def flen(p, n):
        r = np.linalg.norm(p - NOSE, axis=-1); L = np.interp(r, [.010, .024, .05, .09, .14], [.0, .0034, .0062, .0115, .0150]); L = L * step(.0030, .0115, eyed(p)) ; L = np.where(p[..., 2] > .062, .003, L)      # under the cap: nothing much
        return np.where((np.abs(p[..., 0]) < .003) & (p[..., 2] < -.018) & (p[..., 1] < -.10), L * .3, L)
    def fflow(p, n): d = unit(p - NOSE); g = np.zeros_like(p); g[..., 2] = -np.clip((np.abs(p[..., 0]) - .05) / .05, 0, 1) * .9; return d + g
    H('head hair', v, t, n, int(125000 * Q), flen, fflow, lambda p, q: fcol(p), hm, head, lift=.42)
    # ears: thin, curved, open to the front, the light comes through
    def ear(s):
        nu, nv = 33, 40; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); w = .047 * (1 - W ** 2.1) ** .72 * (1 - .10 * (1 - W)) + .0015; Hh = .122
        X = U * w + .010 * W * W; Y = -(U * U) * w * .62 * (1 - .35 * W) + .020 * W * W; Z = W * Hh - (U * U) * .010 * (1 - W); f = np.stack([X * s, Y, Z], -1).reshape(-1, 3)
        idx = np.arange(nu * nv).reshape(nv, nu); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); tr = np.concatenate([q[:, :3], q[:, [0, 2, 3]]]); tr = tr if s > 0 else tr[:, ::-1]
        fn = np.zeros_like(f); c = np.cross(f[tr[:, 1]] - f[tr[:, 0]], f[tr[:, 2]] - f[tr[:, 0]]); [np.add.at(fn, tr[:, i], c) for i in range(3)]; fn = unit(fn); fn = fn if fn[len(fn) // 2, 1] < 0 else -fn                     # the front
        return f.astype(np.float32), tr, fn.astype(np.float32), U.ravel(), W.ravel()
    em = painted('ear', .7, 1., Subsurface_Weight=.4, Subsurface_Scale=.012); nt = em.node_tree; b = nt.nodes['Principled BSDF']; tl = nt.nodes.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value = (.95, .34, .22, 1); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .34; ou = [x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'][0]; nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ou.inputs[0])
    for s in (-1, 1):
        f, tr, fn, U, W = ear(s); e = empty('ear', (s * .066, .012, .046), head); e.rotation_euler = (.02, s * .50, s * -.30)
        front = mixc(mixc(np.broadcast_to(PINK * V(1.05, 1.1, 1.05), f.shape), V(.80, .50, .38), W * .7), GING, step(.80, .97, np.abs(U))); o = obj('ear', f, tr, em, front, e); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .0022; m.offset = 1 if s > 0 else 1
        bk = f - fn * .0022; vv = np.abs; C = lambda p, q: mixc(np.broadcast_to(GING, p.shape), STRP, step(.07, .125, p[..., 2]) * .35)
        H('ear back', bk.astype(np.float32), tr, -fn, int(15000 * Q), lambda p, q: np.full(len(p), .0052), lambda p, q: V(0, .1, 1) + p * 0, C, hm, e, lift=.25)
        rim = np.abs(U) > .80; keep = rim[tr].all(1); H('ear rim', f, tr[keep], fn, int(6500 * Q), lambda p, q: np.full(len(p), .0046), lambda p, q: V(0, -.25, 1) + p * 0, C, hm, e, lift=.35)
        inner = (np.sign(U) != 0) & (U * 1. < -.28) & (W < .62); keep = inner[tr].all(1)                                                                      # the long pale hairs inside
        H('ear tuft', f, tr[keep], fn, int(1500 * Q), lambda p, q: .030 * (1 - p[..., 2] / .11), lambda p, q: V(s * .85, -.35, .55) + p * 0, lambda p, q: np.broadcast_to(CREAM * 1.05, p.shape), hm, e, lift=.38, root=.00034, wild=.12)
    # eyes: one ball, a wet cornea, a big soft pupil
    im = mat('iris', rough=.05, Coat_Weight=1., Coat_Roughness=.01, Specular_IOR_Level=.6); nt = im.node_tree; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs['Object'], sp.inputs[0]); L = nt.links.new
    def ma(op, a, b=None): x = nt.nodes.new('ShaderNodeMath'); x.operation = op; [L(q, x.inputs[i]) if hasattr(q, 'is_output') else setattr(x.inputs[i], 'default_value', q) for i, q in enumerate((a, b)) if q is not None]; return x.outputs[0]
    ex, ez = ma('MULTIPLY', sp.outputs['X'], 1 / ER), ma('MULTIPLY', sp.outputs['Z'], 1 / ER); rr = ma('SQRT', ma('ADD', ma('MULTIPLY', ex, ex), ma('MULTIPLY', ez, ez))); pr = ma('SQRT', ma('ADD', ma('MULTIPLY', ma('MULTIPLY', ex, 1.28), ma('MULTIPLY', ex, 1.28)), ma('MULTIPLY', ez, ez)))
    ram = nt.nodes.new('ShaderNodeValToRGB'); cr = ram.color_ramp; cr.elements[0].position, cr.elements[0].color = .30, (.80, .60, .12, 1); cr.elements[1].position, cr.elements[1].color = .98, (.012, .012, .006, 1)
    for ps, c in ((.62, (.42, .44, .08, 1)), (.84, (.20, .26, .05, 1))): q = cr.elements.new(ps); q.color = c
    fib = nt.nodes.new('ShaderNodeTexNoise'); fib.inputs['Scale'].default_value = 9; at = ma('ARCTAN2', ez, ex); cb = nt.nodes.new('ShaderNodeCombineXYZ'); L(ma('MULTIPLY', at, 3.5), cb.inputs[0]); L(ma('MULTIPLY', rr, .5), cb.inputs[1]); L(cb.outputs[0], fib.inputs['Vector']); L(ma('ADD', rr, ma('MULTIPLY', ma('SUBTRACT', fib.outputs['Fac'], .5), .34)), ram.inputs[0])
    st = nt.nodes.new('ShaderNodeMapRange'); st.inputs[1].default_value, st.inputs[2].default_value = .50, .56; L(pr, st.inputs[0]); mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; L(st.outputs[0], mu.inputs['Factor']); mu.inputs[6].default_value = (.003, .003, .003, 1); L(ram.outputs[0], mu.inputs[7]); L(mu.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])
    glint = mat('glint', (1, 1, 1), .3, Emission_Strength=3.); glint.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, .97, .92, 1)
    for e, s in zip(EY, (-1, 1)):
        o = orb(segments=64, ring_count=48, radius=ER); o.parent = head; o.location = e; o.rotation_euler = (.03, 0, s * .05); o.data.materials.append(im)
        for (dx, dz, r) in ((.0085, .0085, .0034), (-.0070, -.0085, .0014)): q = V(dx, 0, dz); q[1] = -math.sqrt(ER ** 2 - dx * dx - dz * dz) - .0002; g = orb(segments=16, ring_count=12, radius=r); g.parent = head; g.location = e + q; g.scale = (1, .3, 1); g.data.materials.append(glint)
    # nose, mouth, whiskers
    nv, nt_, _ = skin(lambda p: smax(melt([ell(p, (0, -.1255, -.0085), (.0125, .0070, .0062)), ell(p, (0, -.1255, -.0145), (.0050, .0062, .0068))], .006), -np.minimum(ball(p, (.0068, -.1318, -.0120), .0021), ball(p, (-.0068, -.1318, -.0120), .0021)), .0012), (-.02, -.14, -.026), (.02, -.112, .002), .0007); obj('nose', nv, nt_, pinkm, None, head)
    def line(pts, rs, m, par, k=12): c = curve(pts, k * (len(pts) - 1)); lo, hi = np.min(c, 0) - .004, np.max(c, 0) + .004; a, b, _ = skin(lambda p: limb(p, pts, rs, k * (len(pts) - 1) // 2, .001), lo, hi, .0008); return obj('line', a, b, m, None, par)
    line([(0, -.1235, -.020), (0, -.1235, -.032)], [.0010, .0011], dark, head, 6)
    line([(0, -.1232, -.032), (.011, -.1245, -.0425), (.026, -.1225, -.0440), (.041, -.1130, -.0365), (.050, -.1015, -.0260)], [.0011, .0013, .0013, .0011, .0006], dark, head); line([(0, -.1232, -.032), (-.011, -.1245, -.0425), (-.024, -.1225, -.0450), (-.036, -.1150, -.0425)], [.0011, .0013, .0012, .0006], dark, head)
    for s in (-1, 1):
        for i in range(8):
            a = V(s * (.024 + .006 * (i % 4)), -.1195 + .002 * (i % 4), -.024 - .0052 * (i // 2)); d = V(s * R.uniform(.9, 1.05), -.24 + .1 * R.random(), .34 - .115 * i + R.uniform(-.04, .04)); d = d / np.linalg.norm(d); ln = R.uniform(.085, .125); c = bpy.data.curves.new('w', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .00052; sp = c.splines.new('POLY'); sp.points.add(9)
            for k in range(10): u = k / 9; q = a + d * ln * u + V(0, .012 * u * u, -.030 * u * u); sp.points[k].co = (*q, 1); sp.points[k].radius = 1.15 - u
            o = bpy.data.objects.new('w', c); link(o); o.parent = head; c.materials.append(whisk)
    # the cap: six panels, stitches, a brim that bends
    nu, nv = 96, 30; pts = []; 
    for j in range(nv + 1):
        a = j / nv * math.pi * .5
        for i in range(nu): b = i / nu * 2 * math.pi; seam = 1 - .010 * math.exp(-((((b / (math.pi / 3)) + .5) % 1 - .5) * 9) ** 2) * math.sin(a); pts.append((math.sin(b) * math.sin(a) * .1165 * seam, -math.cos(b) * math.sin(a) * .1155 * seam, math.cos(a) * .088 * (1.0 if a < 1 else 1)))
    fa = [[j * nu + i, (j + 1) * nu + i, (j + 1) * nu + (i + 1) % nu, j * nu + (i + 1) % nu] for j in range(nv) for i in range(nu)]; cap = empty('cap', (0, .012, .058), head); cap.rotation_euler = (-.21, 0, 0); o = obj('dome', pts, fa, capm, None, cap); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .004
    P = []; K, J = 48, 14
    for j in range(J + 1):
        for i in range(K + 1): b = (i / K * 2 - 1) * 1.18; k = j / J; ln = .056 * (1 - (b / 1.18) ** 4 * .92); r = .1165 + ln * k; x = math.sin(b) * .1165 + math.sin(b) * ln * k * .72; y = -math.cos(b) * .1155 - ln * k * (.62 + .38 * math.cos(b)); P.append((x, y, .004 - .020 * k - .026 * (x / .11) ** 2 * (.35 + .65 * k)))
    F = [[j * (K + 1) + i, j * (K + 1) + i + 1, (j + 1) * (K + 1) + i + 1, (j + 1) * (K + 1) + i] for j in range(J) for i in range(K)]; o = obj('brim', P, F, capm, None, cap); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .0052; m.offset = 0; m = o.modifiers.new('b', 'BEVEL'); m.width = .0018; m.segments = 3
    o = orb(radius=.0085); o.scale = (1, 1, .5); o.location = (0, 0, .089); o.parent = cap; o.data.materials.append(capm)
    fo = bpy.data.fonts.load(FONT)
    def words(txt, size, mats, where, par, bold=0.):
        ms = []
        for ch in txt: d = bpy.data.curves.new('t', 'FONT'); d.body = ch; d.size = size; d.extrude = .0009; d.offset = bold; d.font = fo; o = bpy.data.objects.new('t', d); me = bpy.data.meshes.new_from_object(o); ms.append((me, max(q.co.x for q in me.vertices) + size * .07))
        x = -sum(a for _, a in ms) / 2
        for k, (me, a) in enumerate(ms): o = bpy.data.objects.new('t', me); me.materials.clear(); me.materials.append(mats[k]); link(o); loc, tn, tl = where(x + a / 2); o.location = Vector(loc) + Matrix.Rotation(tn, 3, 'Z') @ Vector((-a / 2, 0, 0)); o.rotation_euler = (math.radians(90) - tl, 0, tn); o.parent = par; x += a
    words('farhood', .036, [bone] * 7, lambda x: ((math.sin(x / .108) * .1168, -math.cos(x / .108) * .1158, .0245), x / .108, .30), cap, .0004)
    # ---------- the body, in the midnight ringer ----------
    def toes(c, rs, sp, up, r):                                                 # four toes along the top edge of a paw
        return [ell(rs, V(*c) + V(d * sp, -.004, up - abs(d) * abs(d) * .0016), r) for d in (-1.5, -.5, .5, 1.5)]
    def legs(p):
        d = melt([ell(p, (0, .024, .062), (.104, .090, .064)), ell(p, (0, -.022, .058), (.074, .05, .054))], .03)
        for s in (-1, 1):
            q = melt([ell(p, (s * .084, -.018, .050), (.047, .070, .047), (0, 0, s * .18)), cone(p, (s * .092, -.055, .037), (s * .102, -.108, .034), .034, .027)], .02); d = smin(d, q, .02)
            c = (s * .104, -.124, .040); f = ell(p, c, (.0315, .021, .040), (.18, 0, s * -.10)); f = melt([f] + [ell(p, V(*c) + V(k * .0150 + s * .001, -.0045, .0335 - k * k * .0030), (.0098, .0125, .0125)) for k in (-1.5, -.5, .5, 1.5)], .0055); d = smin(d, f, .012)
        return d
    v, t, n = skin(legs, (-.15, -.16, -.012), (.15, .125, .135), .0026)
    def bands(p, k, ph=0): return step(.25, .75, np.sin(k * 6.283 + ph + noise(p, 20, 5) * 1.1) * .5 + .5)
    def lcol(p, q=None): d = np.linalg.norm(p[..., :2] - V(0, .02), axis=-1); o = mixc(np.broadcast_to(GING, p.shape), STRP, bands(p, d / .040) * .42); o = mixc(o, CREAM, step(.05, .015, np.abs(p[..., 0])) * step(-.02, -.05, p[..., 1]) * .8); return mixc(o, CREAM, step(-.098, -.112, p[..., 1]))
    obj('legs', v, t, sk, lcol(v), cat); SOLE = lambda p: np.minimum(*[np.linalg.norm((p - V(s * .104, -.146, .034)) * V(1, .55, .9), axis=-1) for s in (-1, 1)])
    H('leg hair', v, t, n, int(70000 * Q), lambda p, q: np.where(p[..., 2] > .115, 0, np.interp(p[..., 1], [-.14, -.115, -.08, 0], [.0030, .0045, .0075, .0110])) * step(.0195, .0235, SOLE(p) + (p[..., 1] > -.128) * .1), lambda p, q: V(0, -.75, -.55) + p * V(1.5, 0, 0), lcol, hm, cat, lift=.40)
    for s in (-1, 1):
        c = V(s * .104, -.1455, .034)
        for dx, dz, rx, rz in ((0, -.006, .0135, .0105), (-.0170, .0205, .0056, .0070), (-.0060, .0285, .0056, .0072), (.0060, .0285, .0056, .0072), (.0170, .0205, .0056, .0070)): a, b, _ = skin(lambda p: ell(p, c + V(dx, .0030 + (.0035 if dz > 0 else 0) - dz * .06, dz), (rx, .0052, rz)), c + V(dx, 0, dz) - .017, c + V(dx, 0, dz) + .017, .0010); obj('bean', a, b, pinkm, None, cat)
    SH = lambda p: noise(p * V(1, 1, .45), 13, 8) * .0026 + noise(p * V(1.4, 1, .3), 24, 9) * .0011
    def shirt(p):
        d = melt([ell(p, (0, .010, .122), (.103, .089, .066)), ell(p, (0, .004, .168), (.092, .075, .072)), ell(p, (0, .0, .206), (.066, .056, .040))], .03)
        d = smin(d, limb(p, [(.050, 0, .206), (.094, -.004, .190), (.126, -.014, .156)], [.036, .040, .043], 6), .018); d = smin(d, limb(p, [(-.050, 0, .206), (-.092, -.004, .196), (-.130, -.012, .180)], [.036, .040, .043], 6), .018)
        d = d + SH(p); d = np.maximum(d, -(p[..., 2] - .076 - .004 * np.sin(p[..., 0] * 60) * .4)); a, b = V(.134, -.018, .146), V(.54, -.16, -.83); d = np.maximum(d, ((p - a) @ (b / np.linalg.norm(b)))); a, b = V(-.142, -.014, .177), V(-.93, -.1, -.24); d = np.maximum(d, ((p - a) @ (b / np.linalg.norm(b)))); return np.maximum(d, p[..., 2] - .236)
    v, t, n = skin(shirt, (-.19, -.11, .06), (.19, .115, .245), .0023); obj('tee', v, t, tee, None, cat)
    def ring(c, r, w, m, rot, par=cat, flat=1.): o = hoop(major_radius=r, minor_radius=w, major_segments=72, minor_segments=14); o.location, o.rotation_euler, o.scale, o.parent = c, rot, (1, flat, 1.35), par; o.data.materials.append(m)
    ring((.1335, -.0175, .1475), .0405, .0040, trim, (0, math.radians(147), .1)); ring((-.1400, -.0140, .1775), .0405, .0040, trim, (0, math.radians(-105), 0)); ring((0, -.001, .2335), .0555, .0060, trim, (.10, 0, 0), flat=.92); ring((0, -.004, .2535), .0530, .0058, leather, (.06, 0, 0), flat=.93)
    for k in range(18): a = k / 18 * 2 * math.pi; o = orb(segments=16, ring_count=10, radius=.0026); o.location = (math.sin(a) * .0592, -math.cos(a) * .0552 - .004, .2540); o.parent = cat; o.data.materials.append(steel)
    nk = lambda p: ell(p, (0, 0, .245), (.050, .046, .034)); v, t, n = skin(nk, (-.06, -.06, .20), (.06, .06, .285), .003); obj('neck', v, t, sk, np.broadcast_to(CREAM, v.shape), cat); H('neck hair', v, t, n, int(7000 * Q), lambda p, q: np.full(len(p), .010), lambda p, q: V(0, 0, -1) + p * 0, lambda p, q: np.broadcast_to(CREAM, p.shape), hm, cat)
    words('[midnight_club]', .0205, [red] + [bone] * 8 + [red] * 6, lambda x: ((math.sin(x / .090) * .0935, -math.cos(x / .090) * .0785 + .002, .166), x / .090, -.10), cat)
    # the arm that rests, and the one that waves (it turns at the shoulder, so it's a piece of its own)
    acol = lambda f, w: (lambda p, q=None: mixc(mixc(np.broadcast_to(GING, p.shape), STRP, bands(p, f(p)) * .55), CREAM, w(p)))
    PA = V(.110, -.094, .088); rest = lambda p: melt([limb(p, [(.124, -.010, .168), (.142, -.032, .112), (.116, -.080, .092)], [.031, .0285, .0255], 9), ell(p, PA, (.030, .032, .0235))] + [ell(p, PA + V(k * .0135, -.022 + k * k * .0022, -.002), (.0092, .0130, .0120)) for k in (-1.5, -.5, .5, 1.5)], .010)
    v, t, n = skin(rest, (.075, -.135, .055), (.185, .03, .205), .0022); c = acol(lambda p: (p[..., 2] - p[..., 1] * .7) / .034, lambda p: step(-.066, -.084, p[..., 1])); obj('arm r', v, t, sk, c(v), cat); H('arm hair', v, t, n, int(21000 * Q), lambda p, q: np.interp(p[..., 1], [-.115, -.09, -.05], [.0036, .0052, .0082]), lambda p, q: V(-.15, -.75, -.65) + p * 0, c, hm, cat, lift=.36)
    S = V(-.128, -.012, .176); W = V(-.186, -.050, .272) - S
    wave = lambda p: melt([limb(p, [V(.012, 0, 0), V(-.050, -.012, .000), V(-.060, -.030, .058), W + V(0, .004, -.012)], [.031, .030, .0270, .0255], 10), ell(p, W, (.0345, .0225, .0320))] + [ell(p, W + V(k * .0165, -.002, .0300 - k * k * .0032), (.0112, .0125, .0145)) for k in (-1.5, -.5, .5, 1.5)], .0095)
    v, t, n = skin(wave, (-.125, -.10, -.05), (.05, .05, .165), .0022); c = acol(lambda p: (p[..., 2] - p[..., 0] * .5) / .036, lambda p: step(.045, .068, p[..., 2])); obj('arm l', v, t, sk, c(v), arm)
    PALM = W + V(0, -.024, -.002); pad = lambda p: np.linalg.norm((p - PALM) * V(1, .5, 1), axis=-1)
    H('wave hair', v, t, n, int(24000 * Q), lambda p, q: np.interp(p[..., 2], [.0, .05, .085, .12], [.0082, .0062, .0046, .0036]) * np.where(q[..., 1] < -.35, step(.0120, .0160, pad(p)), 1), lambda p, q: V(-.1, 0, 1) + p * 0, c, hm, arm, lift=.36)
    for dx, dz, rx, rz in ((0, -.004, .0150, .0118), (-.0235, .0225, .0062, .0080), (-.0082, .0318, .0062, .0084), (.0082, .0318, .0062, .0084), (.0235, .0225, .0062, .0080)): q = W + V(dx, -.0225 + (.0100 if dz > 0 else .0010), dz); a, b, _ = skin(lambda p: ell(p, q, (rx, .0052, rz)), q - .019, q + .019, .0010); obj('bean', a, b, pinkm, None, arm)
    # the tail
    TL = [(.02, .095, .042), (.11, .118, .036), (.192, .084, .044), (.232, .044, .096), (.222, .030, .172), (.206, .028, .200)]; tc_ = np.array(curve(TL, 60), np.float32); tail = lambda p: limb(p, TL, [.029, .029, .028, .027, .027, .024], 26, .004)
    v, t, n = skin(tail, (-.02, -.012, 0), (.272, .155, .235), .0028); near = lambda p: np.argmin(((p[:, None] - tc_[None]) ** 2).sum(-1), 1) if len(p) < 40000 else np.concatenate([np.argmin(((q[:, None] - tc_[None]) ** 2).sum(-1), 1) for q in np.array_split(p, len(p) // 20000 + 1)]); tg = unit(np.gradient(tc_, axis=0))
    c = lambda p, q=None: mixc(mixc(np.broadcast_to(GING, p.shape), STRP, bands(p, near(p) / 7.) * .6), CREAM, step(47, 53, near(p).astype(float))); obj('tail', v, t, sk, c(v), cat); H('tail hair', v, t, n, int(34000 * Q), lambda p, q: np.full(len(p), .0125), lambda p, q: tg[near(p)], c, hm, cat, lift=.42)
    return cat, head, arm
# ---------- the other three: the same head, their own faces ----------
def sphere(r, m, p, loc=(0, 0, 0), sc=(1, 1, 1), n=48): o = orb(n, n * 3 // 4, r); o.parent = p; o.location = loc; o.scale = sc; o.data.materials.append(m); return o
def irismat(name, ramp, pr=.50, pw=1.28, glowing=0., ER=.0335):                  # ramp: inner, middle, outer colour. pr, pw: how big and how narrow the pupil is
    im = mat(name, rough=.05, Coat_Weight=1., Coat_Roughness=.01, Specular_IOR_Level=.6); nt = im.node_tree; L = nt.links.new; tc = nt.nodes.new('ShaderNodeTexCoord'); sp = nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sp.inputs[0])
    def ma(op, a, b=None): x = nt.nodes.new('ShaderNodeMath'); x.operation = op; [L(q, x.inputs[i]) if hasattr(q, 'is_output') else setattr(x.inputs[i], 'default_value', q) for i, q in enumerate((a, b)) if q is not None]; return x.outputs[0]
    ex, ez = ma('MULTIPLY', sp.outputs['X'], 1 / ER), ma('MULTIPLY', sp.outputs['Z'], 1 / ER); rad = lambda k: ma('SQRT', ma('ADD', ma('MULTIPLY', ma('MULTIPLY', ex, k), ma('MULTIPLY', ex, k)), ma('MULTIPLY', ez, ez))); rr, pp = rad(1.), rad(pw)
    ram = nt.nodes.new('ShaderNodeValToRGB'); cr = ram.color_ramp; cr.elements[0].position, cr.elements[0].color = .28, (*ramp[0], 1); cr.elements[1].position, cr.elements[1].color = .99, (.010, .010, .008, 1)
    for ps, c in ((.62, ramp[1]), (.85, ramp[2])): q = cr.elements.new(ps); q.color = (*c, 1)
    fib = nt.nodes.new('ShaderNodeTexNoise'); fib.inputs['Scale'].default_value = 9; cb = nt.nodes.new('ShaderNodeCombineXYZ'); L(ma('MULTIPLY', ma('ARCTAN2', ez, ex), 3.5), cb.inputs[0]); L(ma('MULTIPLY', rr, .5), cb.inputs[1]); L(cb.outputs[0], fib.inputs['Vector']); L(ma('ADD', rr, ma('MULTIPLY', ma('SUBTRACT', fib.outputs['Fac'], .5), .30)), ram.inputs[0])
    st = nt.nodes.new('ShaderNodeMapRange'); st.inputs[1].default_value, st.inputs[2].default_value = pr, pr + .06; L(pp, st.inputs[0]); mu = nt.nodes.new('ShaderNodeMix'); mu.data_type = 'RGBA'; L(st.outputs[0], mu.inputs['Factor']); mu.inputs[6].default_value = (.003, .003, .003, 1); L(ram.outputs[0], mu.inputs[7]); b = nt.nodes['Principled BSDF']; L(mu.outputs[2], b.inputs['Base Color'])
    if glowing: L(mu.outputs[2], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = glowing
    return im
def flesh(name, c, r=.4): m = mat(name, c, r, Subsurface_Weight=.35, Subsurface_Scale=.01); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1, .3, .2); return m
def face_of(par, fcol, hm, irises, nose, line, inner, liner, Q=1., slim=1., cheek=1., muz=1., lid=.018, tilt=.14, low=.0225, earH=.122, earW=.047, out=.50, tuft=None, wh=(.93, .90, .85), whl=1., fur=1., smirk=0., skink=.55, whn=8):
    """a head that looks along -Y. fcol(p): its coat. Returns the eyes (scale them flat to blink)"""
    sk, ER = painted('skin', .9, skink), .0335; ex = .0475 * slim; EY = [V(s * ex, -.0665, .006) for s in (-1, 1)]
    lidz = lambda p, s: (p[..., 2] - .006) - (lid + (p[..., 0] * s - ex) * tilt - ((p[..., 0] * s - ex) / .034) ** 2 * .012); lowz = lambda p, s: (p[..., 2] - .006) + (low - ((p[..., 0] * s - ex) / .034) ** 2 * .011 - (p[..., 0] * s - ex) * .10)
    def face(p):
        d = melt([ell(p, (0, .004, .006), (.106 * slim, .098, .090)), ell(p, (.056 * slim, -.026, -.034), (.057 * slim * cheek, .059, .046 * cheek)), ell(p, (-.056 * slim, -.026, -.034), (.057 * slim * cheek, .059, .046 * cheek)), ell(p, (0, .010, -.03), (.088 * slim, .08, .06))], .035)
        d = smin(d, cone(p, (0, -.080, .032), (0, -.106 * muz, -.008), .018, .0125), .022); m = melt([ell(p, (.0205, -.101 * muz, -.033), (.0270, .0215, .0190)), ell(p, (-.0205, -.101 * muz, -.033), (.0270, .0215, .0190))], .007); d = smin(d, m, .014); d = smin(d, ell(p, (0, -.092 * muz, -.055), (.020, .019, .0125)), .009)
        for e, s in zip(EY, (-1, 1)): b = ball(p, e, ER); d = smax(d, -(b - .0004), .004); sh = np.maximum(ball(p, e, ER + .0046), -(b - .0004)); d = smin(d, np.maximum(sh, -lidz(p, s)), .0045); d = smin(d, np.maximum(sh, lowz(p, s)), .0045)
        return d
    v, t, n = skin(face, (-.125, -.145, -.10), (.125, .115, .115), .0021); eyed = lambda p: np.minimum(ball(p, EY[0], ER), ball(p, EY[1], ER)); obj('head', v, t, sk, mixc(fcol(v), liner / skink, step(.0052, .0022, eyed(v)) * (v[..., 1] < -.05)), par)
    NOSE = V(0, -.128 * muz, -.004)
    def flen(p, n): r = np.linalg.norm(p - NOSE, axis=-1); L = np.interp(r, [.010, .024, .05, .09, .15], [.0, .0032, .0058, .0100, .0130]) * step(.0030, .0115, eyed(p)) * fur; return np.where((np.abs(p[..., 0]) < .003) & (p[..., 2] < -.018) & (p[..., 1] < -.10 * muz), L * .3, L)
    def fflow(p, n): g = np.zeros_like(p); g[..., 2] = -np.clip((np.abs(p[..., 0]) - .05) / .05, 0, 1) * .8; return unit(p - NOSE) + g
    hairs('head hair', v, t, n, int(125000 * Q), flen, fflow, lambda p, q: fcol(p + R.normal(0, .0028, p.shape)), hm, par, lift=.40)
    for s in (-1, 1):
        nu, nv = 33, 40; U, W = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); w = earW * (1 - W ** 2.1) ** .72 * (1 - .10 * (1 - W)) + .0015; X = U * w + .010 * W * W; Y = -(U * U) * w * .62 * (1 - .35 * W) + .020 * W * W; Z = W * earH - (U * U) * .010 * (1 - W); f = np.stack([X * s, Y, Z], -1).reshape(-1, 3)
        idx = np.arange(nu * nv).reshape(nv, nu); q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4); tr = np.concatenate([q[:, :3], q[:, [0, 2, 3]]]); tr = tr if s > 0 else tr[:, ::-1]; fn = np.zeros_like(f); c = np.cross(f[tr[:, 1]] - f[tr[:, 0]], f[tr[:, 2]] - f[tr[:, 0]]); [np.add.at(fn, tr[:, i], c) for i in range(3)]; fn = unit(fn); fn = fn if fn[len(fn) // 2, 1] < 0 else -fn; f, fn, U, W = f.astype(np.float32), fn.astype(np.float32), U.ravel(), W.ravel()
        e = empty('ear', (s * .064 * slim, .012, .046), par); e.rotation_euler = (.02, s * out, s * -.30); RM = np.array(e.rotation_euler.to_matrix(), np.float32); T0 = V(*e.location); wc = lambda p: fcol(p @ RM.T + T0)                       # the coat, carried on over the ears
        em = painted('ear', .7, 1., Subsurface_Weight=.4, Subsurface_Scale=.012); nt = em.node_tree; tl = nt.nodes.new('ShaderNodeBsdfTranslucent'); tl.inputs[0].default_value = (*(np.clip(inner * V(1.35, 1.1, 1.), 0, 1)), 1); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .30; ou = [x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'][0]; nt.links.new(nt.nodes['Principled BSDF'].outputs[0], mx.inputs[1]); nt.links.new(tl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ou.inputs[0])
        o = obj('ear', f, tr, em, mixc(mixc(np.broadcast_to(inner, f.shape), inner * 1.12, W * .7), wc(f), step(.80, .97, np.abs(U))), e); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .0022; m.offset = 1; up = lambda p, q: V(0, .1, 1) + p * 0
        hairs('ear back', (f - fn * .0022).astype(np.float32), tr, -fn, int(15000 * Q), lambda p, q: np.full(len(p), .0050), up, lambda p, q: wc(p), hm, e, lift=.25); rim = np.abs(U) > .80; hairs('ear rim', f, tr[rim[tr].all(1)], fn, int(6500 * Q), lambda p, q: np.full(len(p), .0044), lambda p, q: V(0, -.25, 1) + p * 0, lambda p, q: wc(p), hm, e, lift=.35)
        inn = (U < -.28) & (W < .62); tc = V(*tuft) if tuft is not None else None; hairs('ear tuft', f, tr[inn[tr].all(1)], fn, int(1700 * Q), lambda p, q: .030 * (1 - p[..., 2] / (earH * .9)), lambda p, q: V(s * .85, -.35, .55) + p * 0, (lambda p, q: np.broadcast_to(tc, p.shape)) if tc is not None else (lambda p, q: wc(p)), hm, e, lift=.38, root=.00034, wild=.12)
    glint = mat('glint', (1, 1, 1), .3, Emission_Strength=3.); glint.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, .97, .92, 1); eyes = []
    for e, s, im in zip(EY, (-1, 1), irises):
        h = empty('eye', e, par); eyes.append(h); sphere(ER, im, h, n=64).rotation_euler = (.03, 0, s * .05)
        for dx, dz, r in ((.0085, .0085, .0034), (-.0070, -.0085, .0014)): sphere(r, glint, h, (dx, -math.sqrt(ER ** 2 - dx * dx - dz * dz) - .0002, dz), (1, .3, 1), 16)
    ny = -.1255 * muz; a, b, _ = skin(lambda p: smax(melt([ell(p, (0, ny, -.0085), (.0120, .0070, .0060)), ell(p, (0, ny, -.0145), (.0050, .0062, .0068))], .006), -np.minimum(ball(p, (.0066, ny - .0063, -.0120), .0021), ball(p, (-.0066, ny - .0063, -.0120), .0021)), .0012), (-.02, ny - .015, -.026), (.02, ny + .013, .002), .0007); obj('nose', a, b, nose, None, par)
    def stroke(pts, rs, k=12): c = curve(pts, k * (len(pts) - 1)); lo, hi = np.min(c, 0) - .004, np.max(c, 0) + .004; a, b, _ = skin(lambda p: limb(p, pts, rs, k * (len(pts) - 1) // 2, .001), lo, hi, .0008); obj('line', a, b, line, None, par)
    y = lambda q: q * muz; stroke([(0, y(-.1235), -.020), (0, y(-.1235), -.032)], [.0010, .0011], 6)
    for s in (-1, 1): k = 1 + smirk * (s > 0); stroke([(0, y(-.1232), -.032), (s * .011, y(-.1245), -.0420), (s * .024, y(-.1225), -.0435), (s * .036 * k, y(-.1150), -.0390 + .010 * smirk * (s > 0))], [.0011, .0013, .0012, .0006])
    wm = mat('whisk', wh, .35)
    for s in (-1, 1):
        for i in range(whn):
            a = V(s * (.024 + .006 * (i % 4)), y(-.1195 + .002 * (i % 4)), -.024 - .0052 * (i // 2)); d = V(s * R.uniform(.9, 1.05), -.24 + .1 * R.random(), .34 - .115 * i + R.uniform(-.04, .04)); d = d / np.linalg.norm(d); ln = R.uniform(.085, .125) * whl; c = bpy.data.curves.new('w', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .00050; sp = c.splines.new('POLY'); sp.points.add(9)
            for k in range(10): u = k / 9; q = a + d * ln * u + V(0, .012 * u * u, -.030 * u * u); sp.points[k].co = (*q, 1); sp.points[k].radius = 1.15 - u
            o = bpy.data.objects.new('w', c); link(o); o.parent = par; c.materials.append(wm)
    return eyes
def coatpart(name, f, lo, hi, vox, col, count, length, flow, hm, par, lift=.42, skink=.55, jit=.004):   # a piece of body with its fur
    v, t, n = skin(f, lo, hi, vox); obj(name, v, t, painted('skin', .9, skink), col(v), par); L = length if callable(length) else (lambda p, q: np.full(len(p), length)); hairs(name + ' hair', v, t, n, count, L, flow, lambda p, q: col(p + R.normal(0, jit, p.shape)), hm, par, lift=lift); return v
PAWS = {}
def paw_(p, c, r, d, up=(0, 0, 1), sp=.0125):                                    # inside a body: only a stump. The paw itself is made by paws(), finer, so its toes can be counted
    PAWS[tuple(np.round(np.array(c, float), 4))] = (r, d, up, sp); return ell(p, c, (r[1] * .80,) * 3)
def paws(col, hm, par, Q, sk=.86):
    for c, (r, d, up, sp) in PAWS.items():
        c, d, up = V(*c), unit(V(*d)), unit(V(*up)); s = np.cross(d, up); s = s / np.linalg.norm(s); k = r[1] / .0245
        def f(p):
            b = smin(ell(p, c - d * .001, (r[1] * .97,) * 3), cone(p, c - d * .034 * k, c, .0165 * k, .0225 * k), .008); t = np.stack([cone(p, c + s * (j_ * .0085 * k) + d * .010 * k + up * .004 * k, c + s * (j_ * .0128 * k) + d * (.0235 - j_ * j_ * .0021) * k + up * .003 * k, .0080 * k, .0084 * k) for j_ in (-1.5, -.5, .5, 1.5)]).min(0); return smin(b, t, .0022)
        coatpart('paw', f, c - .048 * k, c + .048 * k, .0013, col, int(11000 * Q), lambda p, q: np.where(((p - c) * d).sum(-1) > -.004, .0021, .0042), lambda p, q: d + p * 0, hm, par, lift=.24, skink=sk, jit=.0015)
    PAWS.clear()
def along(pts, n=60): c = np.array(curve(pts, n), np.float32); g = unit(np.gradient(c, axis=0)); near = lambda p: np.concatenate([np.argmin(((q[:, None] - c[None]) ** 2).sum(-1), 1) for q in np.array_split(p, len(p) // 20000 + 1)]); return near, (lambda p, q=None: g[near(p)])
# ---------- Zitouni ----------
INK = V(.0060, .0050, .0052)
def blink(eyes, k):                                                             # 1: wide open, 0: shut
    for e in eyes:
        edge = 58 - (1 - k) * 110; bpy.data.objects[e['lid']].rotation_euler = (math.radians(-edge), 0, 0)
        for g in e.children:                                                    # the light in his eyes goes out as the lid comes past it
            if g.data and g.data.materials and g.data.materials[0] and g.data.materials[0].name.startswith('glint'): g.scale = (1, .3, 1) if edge > (21 if g.location.z > 0 else -12) else (1e-4, 1e-4, 1e-4)
def zitouni(zit, zhead, Q=1.):
    hm = hairmat('ink', .34, .55); ink = lambda p, q=None: np.broadcast_to(INK, p.shape); olive = irismat('olive', ((.74, .78, .34), (.50, .55, .20), (.24, .28, .09)), .46, 1.25, .22); soot = mat('soot', (.022, .017, .017), .35)
    eyes = face_of(zhead, ink, hm, (olive, olive), soot, mat('zline', (.004, .003, .003), .6), V(.030, .021, .019), V(.004, .003, .003), Q, lid=.0245, tilt=.05, low=.0255, earH=.118, earW=.050, out=.46, tuft=(.05, .042, .038), wh=(.16, .15, .14), whl=1.05, skink=.6)
    lidm = mat('lid', (.012, .009, .008), .85)                                    # his eyelids: half a shell over each eye, turned up out of sight until he blinks
    for e in eyes: bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=24, radius=.0335 + .0018); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context='VERTS'); done(bm, 'cat lid'); o = MADE[-1]; o.data.materials.append(lidm); o.parent = e; e['lid'] = o.name
    blink(eyes, 1.)
    def body(p):
        d = melt([ell(p, (.16, .015, .078), (.165, .086, .076)), ell(p, (.272, .015, .080), (.092, .092, .082)), ell(p, (.045, -.005, .082), (.080, .080, .076)), ell(p, (-.005, -.028, .115), (.056, .056, .054))], .045); d = smin(d, ell(p, (.262, -.056, .060), (.070, .040, .056), (0, .25, 0)), .018)
        d = smin(d, melt([cone(p, (.236, -.084, .020), (.190, -.096, .017), .021, .018), paw_(p, (.176, -.100, .016), (.024, .0175, .0088), (-1, -.15, 0), sp=.0092)], .008), .010)
        d = smin(d, melt([limb(p, [(.055, -.055, .048), (.036, -.112, .038), (.022, -.150, .004), (.020, -.158, -.062)], [.031, .0285, .0245, .0215], 10), paw_(p, (.020, -.160, -.080), (.026, .0245, .0120), (0, -.05, -1), (0, -1, 0), .0110)], .010), .016)
        return smin(d, melt([limb(p, [(.110, -.060, .036), (.088, -.104, .028), (.052, -.118, .022)], [.028, .026, .0215], 7), paw_(p, (.040, -.120, .021), (.024, .0205, .0100), (-1, -.2, 0), sp=.0100)], .010), .014)
    coatpart('body', body, (-.08, -.20, -.115), (.385, .125, .19), .0034, ink, int(150000 * Q), lambda p, q: np.where(p[..., 2] < -.045, .0056, np.where(p[..., 1] < -.095, .0055, .0125)), lambda p, q: V(1, 0, -.25) * (p[..., 2:] > .0) + V(0, -.1, -1) * (p[..., 2:] <= .0) + p * 0, hm, zit, lift=.34); paws(ink, hm, zit, Q)
    TL = [(.335, .02, .050), (.400, -.055, .046), (.418, -.128, .020), (.412, -.158, -.090), (.392, -.160, -.230), (.402, -.162, -.360), (.440, -.164, -.420)]; _, fl = along(TL)
    coatpart('tail', lambda p: limb(p, TL, [.026, .025, .024, .023, .022, .021, .018], 34, .004), (.29, -.20, -.455), (.475, .06, .09), .0032, ink, int(48000 * Q), .0115, fl, hm, zit, lift=.40); return eyes
# ---------- Bayouthi ----------
SNOW, SKINP = V(.99, .975, .945), V(.86, .56, .50)
def bayouthi(bay, bhead, Q=1.):
    hm = hairmat('snow', .40, .3); snow = lambda p, q=None: np.broadcast_to(SNOW, p.shape); rose = flesh('rose', (.80, .36, .34)); blue = irismat('blue', ((.62, .84, .98), (.26, .55, .86), (.08, .22, .48)), .40, 1.9, .06); gold = irismat('gold', ((.98, .74, .22), (.88, .50, .06), (.45, .19, .02)), .40, 1.9, .04)
    face_of(bhead, snow, hm, (blue, gold), rose, mat('bline', (.42, .17, .15), .6), V(.90, .50, .45), V(.42, .19, .17), Q, slim=.93, cheek=.93, muz=1.09, lid=.0160, tilt=.06, low=.0245, earH=.114, earW=.045, out=.46, tuft=SNOW, whl=1.15, skink=.85)
    def body(p):
        d = melt([ell(p, (0, .075, .088), (.100, .114, .090)), ell(p, (0, .040, .172), (.078, .078, .112), (.18, 0, 0)), ell(p, (0, -.012, .228), (.062, .057, .090)), ell(p, (0, -.020, .318), (.046, .044, .066))], .04)
        for s in (-1, 1):
            d = smin(d, ell(p, (s * .076, .020, .064), (.042, .084, .064), (0, 0, s * .10)), .016); d = smin(d, melt([limb(p, [(s * .040, -.036, .210), (s * .038, -.066, .115), (s * .036, -.075, .034)], [.030, .0255, .0215], 9), paw_(p, (s * .036, -.086, .020), (.026, .0215, .0104), (s * .04, -1, -.10), sp=.0102)], .010), .012)
            d = smin(d, melt([ell(p, (s * .080, -.052, .015), (.0205, .036, .0150)), paw_(p, (s * .079, -.080, .0145), (.020, .0160, .0080), (0, -1, 0), sp=.0082)], .006), .008)
        return np.maximum(d, -(p[..., 2] + .001))
    coatpart('body', body, (-.135, -.125, -.004), (.135, .20, .39), .0032, snow, int(165000 * Q), lambda p, q: np.where(p[..., 2] < .040, .0056, np.where((p[..., 1] < -.02) & (p[..., 2] > .13), .0150, .0105)), lambda p, q: V(0, .12, -1) + p * 0, hm, bay, lift=.36, skink=.85); paws(snow, hm, bay, Q, .74)
    TL = [(.05, .175, .034), (.150, .130, .030), (.186, .030, .027), (.182, -.060, .026), (.150, -.128, .025), (.104, -.158, .023)]; _, fl = along(TL)
    coatpart('tail', lambda p: limb(p, TL, [.027, .026, .025, .024, .023, .020], 30, .004), (.0, -.20, -.004), (.225, .215, .075), .0030, snow, int(45000 * Q), .0110, fl, hm, bay, lift=.40, skink=.85)
    satin = mat('satin', (.012, .012, .016), .34, Sheen_Weight=.3); a = lambda q: np.abs(q)
    def bow(p): x, y, z = p[..., 0], p[..., 1], p[..., 2]; w = smax(smax(a(z) - (.0085 + .36 * a(x) + .0016 * np.sin(a(x) * 260)), a(x) - .060 - .006 * np.cos(z * 60), .008), a(y + .10 * a(x) * .5) - .0070 - .0022 * np.sin(z * 210) * step(.008, .03, a(x)), .008) * .75; return smin(w, ell(p, (0, -.004, 0), (.0135, .0125, .0150)), .003)
    tie = empty('tie', (0, -.082, .312), bay); tie.rotation_euler = (-.10, -.06, 0); v, t, _ = skin(bow, (-.075, -.03, -.045), (.075, .03, .045), .0014); obj('bow', v, t, satin, None, tie)
    o = hoop(major_radius=.0535, minor_radius=.0060, major_segments=72, minor_segments=14); o.parent = bay; o.location = (0, -.018, .322); o.rotation_euler = (.22, 0, 0); o.scale = (1, .95, 1.3); o.data.materials.append(satin)
# ---------- Hassan ----------
OR, BL, WH = V(.82, .37, .095), V(.014, .011, .011), V(.93, .89, .82)
def rag(p, k, s=16): return p + np.stack([noise(p, s, 40 + i) for i in range(3)], -1).astype(np.float32) * k
def pick(o, m, c): return mixc(o, c, m)
def tortie(p, o, g): n = noise(p, 24, 61); return mixc(o, BL if g else OR, step(.42, .62, n) * (.75 if g else .55))      # where the two colours run into each other
def mask(p, q=None):
    r = rag(p, .0075, 22); x, y, z = r[..., 0], r[..., 1], r[..., 2]; fr = step(-.015, -.030, y); s = lambda d, e=.0022: step(e, -e, d); o = np.broadcast_to(BL, p.shape); o = tortie(p, o, 0); og = tortie(p, np.broadcast_to(OR, p.shape), 1)
    o = mixc(o, og, s(-x) * s(z - np.where(x < .042, .088, .050)) * s(y - .040)); o = mixc(o, og, s(np.hypot(x + .022, z - .060) - .015)); w = np.where(z < .02, .030 + .55 * np.clip(-(z + .002), 0, .1), .0120 - .10 * (z - .02))
    o = mixc(o, WH, fr * s(np.abs(x - .003) - np.maximum(w, .002))); o = mixc(o, WH, np.maximum(fr * s(z + .034), s(z + .052))); o = mixc(o, OR, fr * s(np.hypot(x - .036, z + .026) - .0160)); return mixc(o, OR, fr * s(np.hypot(x + .021, z + .015) - .0075))
def calico(p, q=None):
    r = rag(p, .020, 9); x, y, z = r[..., 0], r[..., 1], r[..., 2]; s = lambda d, e=.004: step(e, -e, d); o = np.broadcast_to(WH, p.shape); band = lambda a, b: s(y - b) * s(a - y)
    og, bl = tortie(p, np.broadcast_to(OR, p.shape), 1), tortie(p, np.broadcast_to(BL, p.shape), 0); o = mixc(o, og, band(-.165, -.060) * s(.030 - x) * s(z - .092)); o = mixc(o, bl, band(-.290, -.165) * s(.000 - x) * s(z - .104)); o = mixc(o, og, band(-.350, -.290) * s(.010 - x) * s(z - .100)); return mixc(o, bl, s(y + .350) * s(z - .085))
def hassan(has, hhead, paw, Q=1.):
    hm = hairmat('calico', .38, .4); moss = irismat('moss', ((.86, .78, .22), (.60, .56, .10), (.24, .25, .04)), .60, 1.10, .04); pink = flesh('nose3', (.78, .36, .33))
    face_of(hhead, mask, hm, (moss, moss), pink, mat('hline', (.10, .035, .03), .6), V(.62, .34, .29), V(.012, .008, .007), Q, slim=.95, cheek=.95, lid=.0265, tilt=.04, low=.0265, earH=.122, earW=.049, out=.48, tuft=(.80, .72, .62), whl=1.45, whn=10, skink=.8)
    def body(p):
        d = melt([ell(p, (-.005, -.200, .062), (.074, .178, .061)), ell(p, (.005, -.075, .066), (.072, .088, .063)), ell(p, (-.005, -.345, .066), (.078, .086, .066))], .04); d = smin(d, limb(p, [(.005, -.030, .060), (.025, .040, .040), (.045, .080, -.020)], [.052, .050, .046], 8), .03)
        for A, B in (([(.040, -.375, .082), (.082, -.438, .118), (.090, -.500, .092)], (.2, -1, -.45)), ([(-.045, -.375, .082), (-.042, -.448, .126), (-.020, -.515, .112)], (.2, -1, -.25))): d = smin(d, melt([limb(p, A, [.045, .031, .0215], 9), paw_(p, V(*A[-1]) + unit(V(*B)) * .016, (.028, .0205, .0100), B, (.3, 0, 1), .0098)], .010), .020)
        return smin(d, melt([limb(p, [(-.030, -.020, .072), (.000, .110, .098), (.020, .225, .062), (.026, .260, -.018)], [.034, .029, .0245, .0215], 14), paw_(p, (.027, .264, -.036), (.026, .0235, .0114), (0, .08, -1), (1, 0, 0), .0106)], .010), .018)
    def c2(p, q=None): r = rag(p, .010, 12); o = calico(p); a = (p[..., 1] > .055) & (p[..., 2] > -.075); arm = mixc(np.broadcast_to(WH, p.shape), BL, step(.128, .136, r[..., 1]) * step(.004, .012, r[..., 2])); return np.where((a & (p[..., 0] < .034) & (p[..., 1] > .10))[..., None], arm, o)
    coatpart('body', body, (-.10, -.575, -.085), (.125, .305, .165), .0036, c2, int(185000 * Q), lambda p, q: np.where((p[..., 1] > .205) & (p[..., 2] < .0) | (p[..., 1] < -.49), .0056, .0125), lambda p, q: V(.35, -1, -.10) + p * 0, hm, has, lift=.36, skink=.8, jit=.0045); paws(c2, hm, has, Q)
    TL = [(.0, -.420, .044), (.080, -.475, .034), (.126, -.506, -.002), (.138, -.500, -.058), (.142, -.462, -.096), (.142, -.410, -.092), (.142, -.382, -.054)]; _, fl = along(TL)      # over the edge, and the tip curls up again
    coatpart('tail', lambda p: limb(p, TL, [.026, .025, .0235, .022, .0205, .019, .0155], 34, .004), (-.035, -.550, -.135), (.180, -.345, .08), .0030, lambda p, q=None: np.broadcast_to(INK, p.shape), int(42000 * Q), .0115, fl, hairmat('tail', .5, 0., 1.14), has, lift=.42)      # it hangs right under the lamp
    def sl(p, q=None): r = rag(p, .008, 14); return mixc(np.broadcast_to(WH, p.shape), calico(p * V(0, 1, 1) + V(-.02, -.118, .055)), step(-.085, -.073, r[..., 2]))
    coatpart('paw', lambda p: melt([limb(p, [(-.052, .004, .004), (.004, 0, .006), (.044, -.004, -.024), (.058, -.006, -.082), (.058, -.004, -.163)], [.030, .036, .0315, .0255, .0215], 14), paw_(p, (.060, -.004, -.180), (.027, .0245, .0120), (.03, 0, -1), (1, 0, 0), .0110)], .010), (-.09, -.05, -.225), (.10, .05, .06), .0026, sl, int(38000 * Q), lambda p, q: np.where(p[..., 2] < -.150, .0056, np.where(p[..., 0] < .02, .0125, .0085)), lambda p, q: V(.05, 0, -1) + p * 0, hm, paw, lift=.36, skink=.8); paws(sl, hm, paw, Q)
if __name__ == '__main__':
    who, out = sys.argv[1], sys.argv[2]; W, SPP, Q, ACT = [float(v) if i > 1 else int(v) for i, v in enumerate((sys.argv[3:] + ['640', '24', '.4', '0'][len(sys.argv[3:]):])[:4])]
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; root = empty(who); cam, tgt = {'farhood': ((0, -2.1, .42), (0, 0, .235)), 'zitouni': ((.02, -1.95, .06), (.165, 0, .02)), 'bayouthi': ((.05, -2.05, .52), (.02, 0, .262)), 'hassan': ((2., -.02, -.12), (0, -.13, -.03))}[who]
    def gaze(c, up=(0, 0, 1), roll=0.): c = Vector(c); Y = -(Vector(cam) - c).normalized(); Z = Vector(up); Z = (Z - Y * Z.dot(Y)).normalized(); X = Y.cross(Z); return Matrix.Translation(c) @ Matrix((X, Y, Z)).transposed().to_4x4() @ Matrix.Rotation(roll, 4, 'Y')
    hd = empty('head')
    if who == 'farhood': _, h, a = farhood(Q); h.rotation_euler = (.03, -.05, .04); a.rotation_euler = (0, math.radians(19 * ACT), 0)
    elif who == 'zitouni': hd.matrix_world = gaze((-.030, -.055, .150), roll=-.10); blink(zitouni(root, hd, Q), 1 - ACT)
    elif who == 'bayouthi': hd.matrix_world = gaze((0, -.030, .415)) @ Matrix.Rotation(math.radians(55 * ACT), 4, 'Z'); bayouthi(root, hd, Q)
    else: hd.matrix_world = gaze((.055, .098, -.068), up=(0, .22, -1)); p = empty('paw', (.072, -.118, .055), root); p.rotation_euler = (math.radians(17 * ACT), 0, 0); hassan(root, hd, p, Q)
    for loc, e, col in (((-.9, -1.4, 1.1), 15, (1, .93, .84)), ((1.1, -.9, .6), 7, (.95, .95, 1)), ((.7, .7, .9), 15, (1, .72, .44)), ((-.7, .7, .7), 9, (1, .78, .5))):
        d = bpy.data.lights.new('l', 'AREA'); d.energy, d.size, d.color = e, .6, col; o = bpy.data.objects.new('l', d); sc.collection.objects.link(o); q = Vector(loc); q = Vector((-q.y, q.x, q.z)) if who == 'hassan' else q; o.location = q; o.rotation_euler = (Vector((0, 0, .15)) - q).to_track_quat('-Z', 'Y').to_euler()
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.045, .075, .078, 1); cd = bpy.data.cameras.new('c'); cd.lens = 82; o = bpy.data.objects.new('c', cd); sc.collection.objects.link(o); sc.camera = o; o.location = cam; o.rotation_euler = (Vector(tgt) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles_curves.shape = 'RIBBONS'; sc.render.resolution_x = sc.render.resolution_y = W; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
