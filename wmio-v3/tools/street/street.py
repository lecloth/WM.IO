"""WM.IO, the street: it assembles itself out of the site's dots, then you walk it, from a corner shop to a city, and stop at three lit signs on the way.
On the desktop, through render.ps1:  blender -b -P street.py -- <outdir> final <test|full> [portrait]
On any machine, small and rough:     python3 street.py <outdir> preview <first> <last> <step>     (RES, SPP, LIST in the environment)
It writes the pictures the page uses (f0001.webp ...), what the page needs to know (screens.json) and the street's true shape
(shape.bin). In final it also keeps a near-lossless master of every picture, so the page's ones can be remade without rendering.
Nothing is written on the three signs, they're only lit: the page puts those up itself (board0-2.webp). BAKE=1 bakes tools/hall/screen0-2.png in."""
import bpy, bmesh, sys, os, math, json, random
from mathutils import Vector, Matrix, Euler
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
OUT, Q = a[0], a[1]; PORT = 'portrait' in a; nums = [int(v) for v in a[2:] if v.lstrip('-').isdigit()]; TEST = 'test' in a; HERE = os.path.dirname(os.path.abspath(__file__)); os.makedirs(OUT, exist_ok=True)
NA, NW, NS = 110, 180, 20; N = NA + NW + NS                                   # frames: assembling, walking, standing still at the end
L, FAR, G = 26., 33., .32                                                     # where the street ends, the dot field beyond it, its spacing
R = random.Random(20261224)
clamp = lambda v, lo=0., hi=1.: lo if v < lo else hi if v > hi else v
sm = lambda t: t * t * (3 - 2 * t)
# where you stand and where you look, frame by frame: x, y, height, turn (degrees, left is +), tilt. It builds while you edge forward; then you
# walk up to each board, step back from it and turn to it (nothing ever leaves its wall), and at last you walk out to the city
STAND = lambda i: {0: (1.02, 4.42, 1.72, 80, 0), 1: (-1.10, 10.38, 1.76, -80, 0), 2: (1.42, 17.12, 1.84, 78, 0)}[i]
STOPS = (148, 190, 232); PHONES = 260; YP = 20.9                               # the frames where you stand at a board, and in front of the phones; how far down the street that is
def path(f):
    if f <= NA: return (0, -1.2 + .5 * sm(clamp((f - 1) / (NA - 1))), 1.6, 0, -2)
    K = [(NA, (0, -.7, 1.6, 0, -2), 3.2)] + [(s, STAND(i), 5.2) for i, s in enumerate(STOPS)] + [(PHONES, (0, YP, 1.6, 0, -2), 3.4), (NA + NW, (0, 27.5, 1.6, 0, -2), 0)]      # frame, pose, how fast you're moving down the street there (metres per leg)
    if f >= NA + NW: return K[-1][1]
    j = max(k for k in range(len(K) - 1) if K[k][0] <= f); (f0, p, v0), (f1, q, v1) = K[j], K[j + 1]; t = (f - f0) / (f1 - f0); t2, t3 = t * t, t * t * t; e = sm(t)
    if j == 0: v0 = 1.2
    if j == len(K) - 2: v0, v1 = 9., 0
    y = (2 * t3 - 3 * t2 + 1) * p[1] + (t3 - 2 * t2 + t) * v0 + (3 * t2 - 2 * t3) * q[1] + (t3 - t2) * v1
    away, to = 1 - sq(clamp(t / (.62 if j < len(K) - 3 else .8))), sq(clamp((t - .38) / .62) if j else clamp((t - .06) / .94))                # you look back down the street first, then to the next board
    return (p[0] + (q[0] - p[0]) * e, y, p[2] + (q[2] - p[2]) * e, p[3] * away + q[3] * to, (p[4] * away + q[4] * to + -2 * (1 - away - to)) if j < len(K) - 2 else -2)
sq = lambda t: t * t * t * (t * (6 * t - 15) + 10)
cam_y = lambda f: path(f)[1]
def on(i, f):                                                                 # the next board is the one that's lit: it switches on as you leave the last one
    return sm(clamp((f - 88) / 12)) if i == 0 else sm(clamp((f - STOPS[i - 1] - 6) / 12))

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles
c.use_denoising = True; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transmission_bounces = 0; c.sample_clamp_indirect = 4; c.use_adaptive_sampling = True
if Q == 'final':
    p = bpy.context.preferences.addons['cycles'].preferences; gpu = []
    for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try: p.compute_device_type = t; p.get_devices()
        except Exception: continue
        gpu = [d for d in p.devices if d.type == t]
        if gpu: break
    for d in p.devices: d.use = d in gpu                                          # the graphics card alone: a processor helping out only slows it down
    if not gpu and not os.environ.get('RES') and not os.environ.get('SPP'): print('NO GPU FOUND: nothing rendered. Blender sees', [d.name for d in p.devices], flush=True); sys.exit(1)
    c.device = 'GPU' if gpu else 'CPU'; print('RENDERING ON', c.device, [d.name for d in gpu] or 'the processor', '| Blender', bpy.app.version_string, flush=True)
    c.samples = 1024; c.adaptive_threshold = .006; c.denoiser = 'OPENIMAGEDENOISE'; c.denoising_prefilter = 'ACCURATE'; c.denoising_use_gpu = c.device == 'GPU'; RX, RY = (1080, 1920) if PORT else (2560, 1440)
    if os.environ.get('RES'): k = int(os.environ['RES']); RX, RY = (k * 9 // 16, k) if PORT else (k, k * 9 // 16)      # only for trying it out
    if os.environ.get('SPP'): c.samples = int(os.environ['SPP'])
    if os.environ.get('CROP'): x0, x1, y0, y1 = map(float, os.environ['CROP'].split(',')); sc.render.use_border = sc.render.use_crop_to_border = True; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = x0, x1, y0, y1
else: c.device = 'CPU'; c.samples = int(os.environ.get('SPP', 12)); c.adaptive_threshold = .06; k = int(os.environ.get('RES', 640)); RX, RY = (k * 9 // 16, k) if PORT else (k, k * 9 // 16)
sc.render.resolution_x, sc.render.resolution_y = RX, RY; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.render.use_persistent_data = Q == 'final'
sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 82
TN = (18 / 24, 18 / 24 * RY / RX) if not PORT else (18 / 16 * RX / RY, 18 / 16)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; wt = w.node_tree; BG = wt.nodes['Background']
PAGE = tuple(float(v) for v in os.environ.get('PAGE', '0.01575,0.04019,0.04538').split(','))     # what comes out as the page's own background

# ---------- materials ----------
def nd(nt, t, **k):
    n = nt.nodes.new(t)
    for x, y in k.items(): setattr(n, x, y)
    return n
def M(nt, op, x, y=None, cl=False):                                           # a sum, a product...
    n = nd(nt, 'ShaderNodeMath', operation=op, use_clamp=cl)
    for i, v in enumerate((x, y)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: nt.links.new(v, n.inputs[i])
    return n.outputs[0]
def mat(name, col, rough=.5, metal=0., emit=None, es=0., spec=.5, vary=0., bump=0., scale=5.):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    oi = nd(nt, 'ShaderNodeObjectInfo') if vary or bump else None; val = M(nt, 'ADD', M(nt, 'MULTIPLY', oi.outputs['Random'], vary), 1 - vary / 2) if oi else None      # every stone a little different
    if bump:
        g = nd(nt, 'ShaderNodeTexCoord'); mv = nd(nt, 'ShaderNodeVectorMath', operation='ADD'); cv = nd(nt, 'ShaderNodeCombineXYZ'); nt.links.new(M(nt, 'MULTIPLY', oi.outputs['Random'], 37.), cv.inputs[0]); nt.links.new(M(nt, 'MULTIPLY', oi.outputs['Random'], 91.), cv.inputs[1]); nt.links.new(g.outputs['Object'], mv.inputs[0]); nt.links.new(cv.outputs[0], mv.inputs[1])
        def noise(sc_, det): n = nd(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc_; n.inputs['Detail'].default_value = det; nt.links.new(mv.outputs[0], n.inputs['Vector']); return n.outputs['Fac']
        big, fine = noise(scale, 7), noise(scale * 11, 4); pits = M(nt, 'MULTIPLY', M(nt, 'SUBTRACT', .40, noise(scale * 6, 3)), 5., True)
        h = M(nt, 'SUBTRACT', M(nt, 'ADD', big, M(nt, 'MULTIPLY', fine, .22)), M(nt, 'MULTIPLY', pits, .3)); bp = nd(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = min(1., bump * 2.4); bp.inputs['Distance'].default_value = .02; nt.links.new(h, bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
        val = M(nt, 'MULTIPLY', val, M(nt, 'ADD', M(nt, 'MULTIPLY', big, .55), M(nt, 'ADD', M(nt, 'MULTIPLY', fine, .2), .62)))
    if val: hs = nd(nt, 'ShaderNodeHueSaturation'); hs.inputs['Color'].default_value = (*col, 1); nt.links.new(val, hs.inputs['Value']); nt.links.new(hs.outputs[0], b.inputs['Base Color'])
    return m
WARM, COOL = (1, .68, .36), (.7, .92, .95)
WALL = {'sage': mat('sage', (.15, .25, .235), .85, vary=.3, bump=.25), 'cream': mat('cream', (.34, .34, .29), .85, vary=.22, bump=.25), 'deep': mat('deep', (.06, .125, .13), .8, vary=.35, bump=.25), 'brick': mat('brick', (.2, .085, .065), .85, vary=.5, bump=.3, scale=9.), 'stone': mat('stone', (.21, .245, .235), .6, vary=.14, bump=.12), 'metal': mat('metal', (.05, .085, .09), .35, .6, vary=.12)}
dark, trim = mat('dark', (.012, .018, .018), .45, .3), mat('trim', (.5, .53, .47), .7); back = under = mat('under', (.01, .018, .02), .9, emit=PAGE, es=1, spec=.1)
PAINT = [mat(f'p{k}', q, .42, bump=.06, scale=14.) for k, q in enumerate(((.03, .115, .10), (.15, .032, .036), (.03, .06, .085)))]; steel = mat('steel', (.09, .125, .13), .38, .55, vary=.12); brass = mat('brass', (.7, .48, .24), .28, 1.)
wood = mat('wood', (.105, .072, .045), .7, vary=.5, bump=.25, scale=12.); glassy = mat('glassy', (.012, .03, .034), .06)
stone = mat('pave', (.05, .068, .07), .3, vary=.45); nt = stone.node_tree; b = nt.nodes['Principled BSDF']; g = nd(nt, 'ShaderNodeNewGeometry'); n = nd(nt, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .8; n.inputs['Detail'].default_value = 6; nt.links.new(g.outputs['Position'], n.inputs['Vector'])      # wet in patches
mr = nd(nt, 'ShaderNodeMapRange'); mr.inputs['From Min'].default_value = .4; mr.inputs['From Max'].default_value = .6; mr.inputs['To Min'].default_value = .05; mr.inputs['To Max'].default_value = .45; nt.links.new(n.outputs['Fac'], mr.inputs[0]); nt.links.new(mr.outputs[0], b.inputs['Roughness'])

# ---------- pieces: each knows its place, where it comes from, and when ----------
PIECES, LIGHTS, GLOW, TRI = [], [], [], []
MESH = {}
def cube(size, bev):
    k = tuple(round(v, 3) for v in size) + (bev,)
    if k not in MESH:
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
        if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(size) * .4), segments=1, affect='EDGES')
        me = bpy.data.meshes.new('c'); bm.to_mesh(me); bm.free(); MESH[k] = me
    return MESH[k]
def put(me, m, loc, t0, dur, off=(0, 0, 0), rot=(0, 0, 0), frm=(0, 0, 0), grow=1., proxy=None, solid=True):
    o = bpy.data.objects.new('o', me); sc.collection.objects.link(o)
    if len(me.materials) == 0: me.materials.append(None)
    o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = m
    PIECES.append((o, Vector(loc), Vector(off), Euler(rot).to_quaternion(), Euler([r + f for r, f in zip(rot, frm)]).to_quaternion(), t0, dur, grow))
    if solid and proxy is not None: TRI.append((proxy, loc, rot))
    return o
def box(loc, size, m, t0, dur=.12, bev=0, **k): return put(cube(size, bev), m, loc, t0, dur, proxy=k.pop('proxy', size), **k)
T = lambda y: clamp((y + 3) / 32) ** .8
def lamp(loc, size, e, col, t0, rot=(0, 0, 0), dur=.1):
    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.color = col; o = bpy.data.objects.new('l', d); o.location = loc; o.rotation_euler = rot; o.visible_camera = False; sc.collection.objects.link(o); LIGHTS.append((d, e, t0, dur)); return o
def glow(col, es, t0, dur=.05, curtain=False, room=0.):                                # a light that switches on
    m = mat('g', (0, 0, 0), 1, emit=col, es=0, spec=0); GLOW.append((m, es, t0, dur, None))
    if curtain:
        nt = m.node_tree; g = nd(nt, 'ShaderNodeNewGeometry'); wv = nd(nt, 'ShaderNodeTexWave'); wv.inputs['Scale'].default_value = 5; wv.bands_direction = 'Y'; nt.links.new(g.outputs['Position'], wv.inputs['Vector']); v = nd(nt, 'ShaderNodeValue'); nt.links.new(M(nt, 'MULTIPLY', v.outputs[0], M(nt, 'ADD', M(nt, 'MULTIPLY', wv.outputs['Fac'], .5), .55)), nt.nodes['Principled BSDF'].inputs['Emission Strength']); GLOW[-1] = (m, es, t0, dur, v)
    if room:
        nt = m.node_tree; g = nd(nt, 'ShaderNodeNewGeometry'); sp_ = nd(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Position'], sp_.inputs[0]); v = nd(nt, 'ShaderNodeValue'); k = M(nt, 'POWER', M(nt, 'DIVIDE', sp_.outputs[2], room, True), 1.6); nt.links.new(M(nt, 'MULTIPLY', v.outputs[0], M(nt, 'ADD', M(nt, 'MULTIPLY', k, .95), .22)), nt.nodes['Principled BSDF'].inputs['Emission Strength']); GLOW[-1] = (m, es, t0, dur, v)
    return m
EDGE = []                                                                     # what the dots draw first: lines in the hall's own space
def rect(x, y0, y1, z0, z1): EDGE.extend([((x, y0, z0), (x, y1, z0)), ((x, y1, z0), (x, y1, z1)), ((x, y1, z1), (x, y0, z1)), ((x, y0, z1), (x, y0, z0))])

def facade(s, x, y0, y1, h, m, holes, bw=.95, bh=.46, z0=0., room=None):                 # a wall laid in courses round its openings
    zi, row = z0, 0
    while zi < h - .01:
        z2 = min(h, zi + bh); y = y0 - (row % 2) * bw / 2
        while y < y1 - .01:
            rs = [(max(y, y0), min(y + bw, y1), zi, z2)]
            for a0, a1, c0, c1 in holes:
                nx = []
                for p0, p1, q0, q1 in rs:
                    if a1 <= p0 or a0 >= p1 or c1 <= q0 or c0 >= q1: nx.append((p0, p1, q0, q1)); continue
                    if p0 < a0: nx.append((p0, a0, q0, q1))
                    if p1 > a1: nx.append((a1, p1, q0, q1))
                    i0, i1 = max(p0, a0), min(p1, a1)
                    if q0 < c0: nx.append((i0, i1, q0, c0))
                    if q1 > c1: nx.append((i0, i1, c1, q1))
                rs = nx
            for p0, p1, q0, q1 in rs:
                if p1 - p0 < .02 or q1 - q0 < .02: continue
                yc, zc = (p0 + p1) / 2, (q0 + q1) / 2; box((s * (x + .15), yc, zc), (.3, p1 - p0 - .008, q1 - q0 - .008), m, .10 + .30 * T(yc) + .24 * clamp(zc / 9) + R.random() * .05, .15, .012, off=(s * R.uniform(.7, 1.6), R.uniform(-.3, .3), R.uniform(.3, 1.1)), frm=(R.uniform(-.5, .5), R.uniform(-.3, .3), R.uniform(-.3, .3)), proxy=None)
            y += bw
        zi, row = z2, row + 1
    TRI.append(((3., .02, h - z0), (s * (x + 1.5), y1 - .01, (h + z0) / 2), (0, 0, 0)))
    parts = [(y0, y1, z0, h)] if not room else [(y0, room[0], z0, h), (room[1], y1, z0, h), (room[0], room[1], room[3], h)]
    for a0, a1, c0, c1 in parts:
        TRI.append(((.02, a1 - a0, c1 - c0), (s * (x + .31), (a0 + a1) / 2, (c0 + c1) / 2), (0, 0, 0)))
        cut = [(q[0] - .01, q[1] + .01, q[2] - .01 * (q[2] > 0), q[3] + .01) for q in holes if q[1] > a0 and q[0] < a1 and q[3] > c0 and q[2] < c1]; ys = sorted({a0, a1, *(min(a1, max(a0, v)) for q in cut for v in q[:2])})      # the wall as thick as it is, with its openings open
        for p0, p1 in zip(ys, ys[1:]):
            z_ = c0
            for _, _, q0, q1 in sorted((q for q in cut if q[0] < (p0 + p1) / 2 < q[1]), key=lambda q: q[2]) + [(0, 0, c1, c1)]:
                if q0 - z_ > .001: TRI.append(((.3, p1 - p0, q0 - z_), (s * (x + .15), (p0 + p1) / 2, (q0 + z_) / 2), (0, 0, 0)))
                z_ = max(z_, q1)
        box((s * (x + .36), (a0 + a1) / 2, (c0 + c1) / 2 - .025), (.1, a1 - a0 - .02, c1 - c0 - .05), back, .12 + .3 * T((y0 + y1) / 2), .3, off=(s * 1.5, 0, 0), proxy=None)
    box((s * (x + .1), (y0 + y1) / 2, h + .06), (.5, y1 - y0, .13), trim, .40 + .30 * T((y0 + y1) / 2), .12, .02, off=(0, 0, 1.2))
    EDGE.extend([((s * x, y1, 0), (s * x, y1, h)), ((s * x, y0, h), (s * x, y1, h))])
def window(s, x, y, z, wd, ht, lit=None, col=WARM, es=1.6, m=dark, draw=False, bars=True):
    t = .34 + .30 * T(y) + .06 * clamp(z / 8); k = dict(off=(-s * .7, 0, .1), grow=.7)
    g = glow(col, es, .66 + .22 * T(y) + R.random() * .12) if lit else glassy; box((s * (x + .06), y, z), (.04, wd, ht), g, t, **k)
    for dz in (-ht / 2, ht / 2): box((s * (x - .005), y, z + dz), (.07, wd + .1, .06), m, t + .02, .1, **k)
    for dy in ((-wd / 2, 0, wd / 2) if bars else (-wd / 2, wd / 2)): box((s * (x - .003), y + dy, z), (.06, .045, ht), m, t + .03, .1, **k)
    if bars: box((s * (x - .05), y, z - ht / 2 - .06), (.2, wd + .2, .07), trim, t + .04, .1, .012, off=(0, 0, -.4))
    if draw: rect(s * x, y - wd / 2, y + wd / 2, z - ht / 2, z + ht / 2)
def door(s, x, y, m, lit=False, wd=.98, ht=2.35, up=0.):
    t = .36 + .30 * T(y); box((s * (x - .0), y, ht / 2), (.08, wd, ht), m, t, .12, .012, off=(-s * .9, 0, 0), frm=(0, 0, s * 1.2)); rect(s * x, y - wd / 2, y + wd / 2, 0, ht)
    k = dict(off=(-s * .9, 0, 0))
    for dy, wq, z0, z1 in ((-(wd / 2 + .05), .1, 0, ht), (wd / 2 + .05, .1, 0, ht)): box((s * (x - .035), y + dy, (z0 + z1) / 2), (.14, wq, z1 - z0), m, t - .02, .12, .012, **k)
    box((s * (x - .035), y, ht + .05), (.14, wd + .2, .1), m, t - .02, .12, .012, **k); box((s * (x - .1), y, .04), (.34, wd + .24, .08), WALL['stone'], t - .04, .12, .015, off=(0, 0, -.4))
    for z0, z1 in ([(.2, .56)] if lit else [(.2, .98), (1.12, 2.14)]):                    # raised panels, with a dark line round them
        for dy in ((-.21, .21) if not lit else (0,)): wq = .34 if not lit else wd - .34; box((s * (x - .041), y + dy, (z0 + z1) / 2), (.006, wq, z1 - z0), dark, t + .01, .12, **k); box((s * (x - .046), y + dy, (z0 + z1) / 2), (.022, wq - .03, z1 - z0 - .03), m, t + .01, .12, .009, **k)
    if lit:
        box((s * (x - .045), y, 1.42), (.02, wd - .3, 1.45), glow(WARM, 1.5, .74 + .2 * T(y), curtain=True), t + .02, off=(-s * .9, 0, 0)); [box((s * (x - .06), y, z), (.02, wd - .28, .035), m, t + .03, off=(-s * .9, 0, 0)) for z in (1.18, 1.66)]; box((s * (x - .06), y, 1.42), (.02, .035, 1.45), m, t + .03, off=(-s * .9, 0, 0)); lamp((s * (x - .7), y, 1.4), (.8, .8), 9, WARM, .74 + .2 * T(y), (0, math.radians(90 * s), 0))
    box((s * (x - .07), y - s * (wd / 2 - .1), 1.05), (.05, .03, .14), brass, t + .05, off=(-s * .9, 0, 0))
    box((s * (x - .12), y, ht + .3 + up), (.3, .16, .09), dark, t + .06, .1, .015, off=(0, 0, .8)); lamp((s * (x - .3), y, ht + .22 + up), (.25, .25), 0 if up else 9, WARM, .70 + .22 * T(y))
def shutter(s, x, y, wd, z1):
    n = int(z1 / .1); t = .40 + .28 * T(y); box((s * (x + .05), y, z1 / 2), (.03, wd, z1), dark, t); rect(s * x, y - wd / 2, y + wd / 2, 0, z1); box((s * (x - .03), y, z1 + .1), (.2, wd + .1, .24), steel, t, .12, .02, off=(0, 0, .8))
    for q in range(n): box((s * (x - .0), y, z1 - .06 - q * .1), (.022, wd - .06, .088), steel, t + .03 + q * .004, .08, rot=(0, s * .22, 0), off=(0, 0, min(.1 + q * .1, 1.6)), proxy=None)
    for dy in (-wd / 2 - .03, wd / 2 + .03): box((s * (x - .02), y + dy, z1 / 2), (.09, .08, z1), steel, t + .01, .12, .01, off=(0, 0, .8))
    box((s * (x - .015), y, .06), (.05, wd - .06, .12), steel, t + .03 + n * .004, .08, .01, off=(0, 0, 1.6)); box((s * (x - .05), y, .1), (.03, .22, .03), dark, t + .05 + n * .004, .08, .008, off=(0, 0, 1.6))
    TRI.append(((.02, wd, z1), (s * (x - .01), y, z1 / 2), (0, 0, 0)))
BOARDS, PAPER = [], {}
def board(i, s, x, y, z, wd, frame=.11, m=dark):
    ht = wd / 1.6; mt = bpy.data.materials.new(f'b{i}'); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Specular IOR Level'].default_value = .06; b.inputs['Emission Color'].default_value = (.60, .68, .62, 1); b.inputs['Emission Strength'].default_value = 0
    if os.environ.get('BAKE'): tx = nd(nt, 'ShaderNodeTexImage'); tx.image = bpy.data.images.load(f'{HERE}/../hall/screen{i}.png'); nt.links.new(tx.outputs['Color'], b.inputs['Emission Color'])
    PAPER[i] = mt
    me = bpy.data.meshes.new('q'); me.from_pydata([(-.5 * wd, -.5 * ht, 0), (.5 * wd, -.5 * ht, 0), (.5 * wd, .5 * ht, 0), (-.5 * wd, .5 * ht, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(); [setattr(uv.data[k], 'uv', v) for k, v in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]
    t = .44 + .28 * T(y); X = s * (x - .055); put(me, mt, (X, y, z), t, .12, off=(-s * .8, 0, 0), rot=(math.radians(90), 0, math.radians(-90 * s)))
    TRI.append(((.02, wd + 2 * frame, ht + 2 * frame), (s * (x - .045), y, z), (0, 0, 0)))
    for cy, cz, sy, sz in ((-(wd + frame) / 2, 0, frame, ht + 2 * frame), ((wd + frame) / 2, 0, frame, ht + 2 * frame), (0, (ht + frame) / 2, wd, frame), (0, -(ht + frame) / 2, wd, frame)): box((s * (x - .05), y + cy, z + cz), (.12, sy, sz), m, t + .03, .12, .012, off=(-s * .5, cy * .5, cz * .8), proxy=None)
    rect(X, y - wd / 2, y + wd / 2, z - ht / 2, z + ht / 2); BOARDS.append((i, [X, y, z, wd, ht, s]))
FONT = next((f for f in (HERE + '/sign.ttf', '/usr/share/fonts/truetype/google-fonts/ofl/gelasio/Gelasio[wght].ttf') if os.path.exists(f)), None); FD = bpy.data.fonts.load(FONT) if FONT else None
FM = bpy.data.fonts.load(HERE + '/midnight.ttf') if os.path.exists(HERE + '/midnight.ttf') else None
def sign(s, x, y, z, txt, size, m, t, font=None, deep=.006, gap=.055, slim=0.):      # m: one paint, or one for every letter
    lets = list(txt); cu = []; ms = m if isinstance(m, list) else [m] * len(txt)
    for ch in lets:                                                           # letter by letter
        if ch == ' ': cu.append((None, size * .28)); continue
        d = bpy.data.curves.new('t', 'FONT'); d.body = ch; d.size = size; d.extrude = deep; d.offset = slim; d.font = font or FD or d.font; o = bpy.data.objects.new('t', d); me = bpy.data.meshes.new_from_object(o); cu.append((me, max(v.co.x for v in me.vertices) + size * gap - slim))
    tot = sum(v for _, v in cu); p = -tot / 2
    for i, (me, adv) in enumerate(cu):
        if me: put(me, ms[i], (s * x, y - s * p, z), t + i * .008, .08, off=(-s * .1, 0, .5), rot=(math.radians(90), 0, math.radians(-90 * s)), solid=False)
        p += adv
def awning(s, x, y, wd, z, m0, m1, n=13):
    t = .56 + .20 * T(y); tilt = math.radians(20)
    for q in range(n):
        yq, wq, m = y - wd / 2 + (q + .5) * wd / n, wd / n, m0 if q % 2 == 0 else m1
        box((s * (x - .47), yq, z), (1., wq, .02), m, t + q * .004, .14, rot=(0, -s * tilt, 0), frm=(0, -s * 1.1, 0), off=(s * .4, 0, .15), proxy=None); box((s * (x - .94), yq, z - .255), (.016, wq, .19), m, t + .06 + q * .004, .1, off=(s * .5, 0, .3), proxy=None)
    TRI.append(((1., wd, .02), (s * (x - .47), y, z), (0, -s * tilt, 0))); TRI.append(((.016, wd, .19), (s * (x - .94), y, z - .255), (0, 0, 0)))
    f = lambda d, h: s * (x - d); EDGE.append(((f(.94, 0), y - wd / 2, z - .35), (f(.94, 0), y + wd / 2, z - .35))); EDGE.append(((f(.94, 0), y - wd / 2, z - .17), (f(.94, 0), y + wd / 2, z - .17)))
def crate(x, y, z, sz, m=wood, r=0., t=None):
    t = .52 + .2 * T(y) if t is None else t; k = dict(off=(0, 0, 1.4), rot=(0, 0, r), frm=(.3, .2, .5), proxy=None); box((x, y, z + sz[2] / 2), (sz[0] - .05, sz[1] - .05, sz[2] - .02), dark, t, **k); n = max(2, round(sz[2] / .13)); cr, sr = math.cos(r), math.sin(r)
    at = lambda dx, dy: (x + dx * cr - dy * sr, y + dx * sr + dy * cr)
    for q in range(n):
        zz = z + sz[2] * (q + .5) / n
        for dx, dy, ax, ay in ((0, -sz[1] / 2, sz[0], .02), (0, sz[1] / 2, sz[0], .02), (-sz[0] / 2, 0, .02, sz[1]), (sz[0] / 2, 0, .02, sz[1])): box((*at(dx, dy), zz), (ax, ay, sz[2] / n - .022), m, t, bev=.004, **k)
    for q in range(4): box((*at(0, (q - 1.5) * sz[1] / 4), z + sz[2] - .008), (sz[0], sz[1] / 4 - .02, .016), m, t, bev=.004, **k)
    TRI.append((sz, (x, y, z + sz[2] / 2), (0, 0, r)))

# ---------- the ground, stone by stone ----------
y, row = -4., 0
while y < L + 1.5:
    x = -4.2 - (row % 2) * .3
    while x < 4.2:
        d = math.hypot(x, y + 1.2); box((x + .3, y + .15, -.05), (.592, .292, .1), stone, -.035 + .42 * clamp(d / 30) ** .85 + R.random() * .04, .13, .009, off=(R.uniform(-.1, .1), .25, -R.uniform(.5, 1.)), frm=(R.uniform(.6, 1.5), R.uniform(-.4, .4), 0), proxy=None); x += .6
    y += .3; row += 1
TRI.append(((8.7, L + 5.4, .02), (0, (L + 1.4 - 4) / 2, -.01), (0, 0, 0)))
box((0, 11.7, -.22), (8.7, 31.4, .1), under, -.1, .02, proxy=None)          # between the stones, before they're down, there's only the page
for s in (-1, 1): EDGE.append(((s * 2.5, -3, 0), (s * 2.5, 14, 0))); EDGE.append(((s * 3.0, 14, 0), (s * 3.0, L, 0)))

# ---------- the street, getting bigger as you walk ----------
SMALL = []; sph0 = bpy.data.meshes.new('s0'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=9, radius=.075); bm.to_mesh(sph0); bm.free()
am = [mat('a0', (.62, .66, .6), .8, emit=WARM, es=.03), mat('a1', (.03, .13, .12), .8, emit=WARM, es=.012), mat('a2', (.26, .05, .07), .8, emit=WARM, es=.012)]; ink = mat('ink', (.8, .78, .68), .5, emit=(1, .9, .74), es=.0); GLOW.append((ink, .55, .72, .1, None))
# left: a house, the salon, a house, the office block, a tower
facade(-1, 2.5, -4, 2, 5.6, WALL['deep'], [(-.2, .8, 0, 2.35)]); door(-1, 2.53, .3, PAINT[2])
wi = 2.74; z = 1.755
facade(-1, 2.5, 2, 8, 6.2, WALL['sage'], [(3.6, 6.4, .85, 2.66), (6.75, 7.75, 0, 2.35)] + [(q - .5, q + .5, 3.95, 5.45) for q in (3.2, 5., 6.8)]); board(0, -1, 2.5, 5., z, wi, .13, PAINT[0]); door(-1, 2.5, 7.25, PAINT[0], True, up=.20); box((-2.36, 7.25, 2.475), (.30, 1.24, .045), PAINT[0], .60, .1, .010, off=(.6, 0, 0)); box((-2.44, 5., 2.86), (.12, 3.0, .26), PAINT[0], .5, .12, .012, off=(.6, 0, 0)); sign(-1, 2.372, 5., 2.79, 'Split Ends', .25, ink, .60); awning(-1, 2.5, 5., 3.06, 3.32, am[0], am[1]); lamp((-1.95, 5, 2.85), (.7, 2.4), 110, WARM, .78); lamp((-1.9, 5, 2.4), (.5, 2.4), 14, WARM, .78, (math.radians(180), 0, 0))
for i, q in enumerate((3.2, 5., 6.8)): window(-1, 2.52, q, 4.7, 1., 1.5, i != 1, draw=True)
facade(-1, 2.5, 8, 14, 8.2, WALL['cream'], [(8.6, 11.2, 0, 2.6), (12.3, 13.3, 0, 2.35)] + [(q - .5, q + .5, zz - .75, zz + .75) for q in (9., 11., 13.) for zz in (4.3, 6.8)]); shutter(-1, 2.52, 9.9, 2.6, 2.6); door(-1, 2.5, 12.8, PAINT[1])
for i, q in enumerate((9., 11., 13.)):
    for j, zz in enumerate((4.3, 6.8)): window(-1, 2.52, q, zz, 1., 1.5, (i + 2 * j) % 3 == 0, draw=j == 0)
OX = 3.0
facade(-1, OX, 14, 22, 15., WALL['stone'], [(15.9, 20.1, .5, 3.3)] + [(14.2 + q * 1.3, 15.2 + q * 1.3, zz, zz + 1.1) for q in range(6) for zz in [3.9 + 1.55 * k for k in range(7)]], 1.3, .775); board(2, -1, OX, 18., 1.9, 3.7, .16, WALL['metal'])
for q in range(6):
    for k in range(7): window(-1, OX + .02, 14.7 + q * 1.3, 4.45 + 1.55 * k, 1., 1.1, R.random() < .62, COOL if R.random() < .7 else WARM, 1.25, WALL['metal'], draw=k < 2 and q < 5, bars=False)
box((-2.35, 18, 3.72), (1.5, 4.6, .1), WALL['metal'], .56, .14, .02, off=(-.8, 0, .4)); box((-2.86, 18, 3.235), (.30, 4.06, .04), WALL['metal'], .58, .12, .008, off=(-.6, 0, .4)); EDGE.append(((-1.6, 15.7, 3.72), (-1.6, 20.3, 3.72))); lamp((-2.4, 17.6, 3.62), (1., 3.2), 110, (.86, .95, 1), .84)
# right: a house, a shuttered shop, the warehouse, an hotel, a tower
facade(1, 2.5, -4, 2, 6., WALL['cream'], []); 
facade(1, 2.5, 2, 8, 7., WALL['sage'], [(2.5, 5.1, 0, 2.6), (6., 7., 0, 2.35)] + [(q - .5, q + .5, 3.95, 5.45) for q in (3.2, 5., 6.8)]); shutter(1, 2.52, 3.8, 2.6, 2.6); door(1, 2.5, 6.5, PAINT[1])
for i, q in enumerate((3.2, 5., 6.8)): window(1, 2.52, q, 4.7, 1., 1.5, i == 1, draw=True)
facade(1, 2.5, 8, 14.6, 9.6, WALL['brick'], [(9.55, 12.45, .85, 2.75), (12.75, 14.35, 0, 2.9)] + [(q - .75, q + .75, zz - .6, zz + .6) for q in (9.2, 11.3, 13.4) for zz in (4.6, 6.4, 8.2)], .5, .155 * 2); board(1, 1, 2.5, 11., 1.8, 2.8, .13, PAINT[1]); sign(1, 2.44, 11.2, 3.3, 'Dough & Sons', .5, ink, .62); lamp((1.9, 11, 3.), (.7, 2.6), 110, WARM, .82)
gy = 13.55; box((2.72, gy, 1.45), (.05, 1.6, 2.9), glow(WARM, 1.5, .8, room=2.1), .4); rect(2.5, 12.75, 14.35, 0, 2.9); [box((2.52, gy, 2.85 - q * .12), (.03, 1.6, .108), steel, .5 + q * .006, .08, off=(0, 0, .5), proxy=None) for q in range(9)]; TRI.append(((.02, 1.6, 1.07), (2.515, gy, 2.37), (0, 0, 0))); lamp((2.2, gy, 1.2), (1., 1.4), 26, WARM, .8, (0, math.radians(90), 0))
# behind the half-open door: the bakery's rack, tomorrow's loaves on it
loaf = bpy.data.meshes.new('loaf'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=9, radius=1); bmesh.ops.scale(bm, vec=(.05, .105, .052), verts=bm.verts); [setattr(f_, 'smooth', True) for f_ in bm.faces]; bm.to_mesh(loaf); bm.free(); crust = mat('crust', (.30, .135, .05), .6, vary=.35, bump=.2, scale=9.)
LOAVES = []
for q, dy in enumerate((-.62, 0, .62)): box((2.655, gy + dy, .9), (.035, .035, 1.8), dark, .46 + q * .006, .1, off=(0, 0, 1.))
for q in range(6):
    zz = .2 + q * .29; box((2.65, gy, zz), (.09, 1.3, .022), steel, .47 + q * .008, .1, .004, off=(0, 0, .9))
    for j in range(5):
        if (q * 5 + j * 3) % 11 != 4: put(loaf, crust, (2.64, gy - .5 + j * .25, zz + .055), .50 + q * .008 + j * .004, .09, off=(0, 0, .5), solid=False); LOAVES.append((2.64, gy - .5 + j * .25, zz + .055))
for i, q in enumerate((9.2, 11.3, 13.4)):
    for j, zz in enumerate((4.6, 6.4, 8.2)): window(1, 2.52, q, zz, 1.5, 1.2, (i + j) % 2 == 0, draw=j == 0)
for cx, cy, cz, ss, rr in ((2.05, 12.68, 0, (.5, .62, .34), .1), (2.05, 12.66, .34, (.5, .62, .34), -.08), (2.05, 12.67, .68, (.5, .60, .30), .05), (2.1, 14.75, 0, (.7, .8, .5), .2), (-2.1, 8.35, 0, (.45, .45, .45), .3), (-2.12, 8.4, .45, (.36, .36, .3), -.2)): crate(cx, cy, cz, ss, r=rr)
def pieces_of(y0, y1, h, holes, bw, bh):                                      # how many stones a wall has: the dice below must fall as they always did, or the whole city changes
    n = row = 0; zi = 0.
    while zi < h - .01:
        z2 = min(h, zi + bh); y = y0 - (row % 2) * bw / 2
        while y < y1 - .01:
            rs = [(max(y, y0), min(y + bw, y1), zi, z2)]
            for a0, a1, c0, c1 in holes:
                nx = []
                for p0, p1, q0, q1 in rs:
                    if a1 <= p0 or a0 >= p1 or c1 <= q0 or c0 >= q1: nx.append((p0, p1, q0, q1)); continue
                    if p0 < a0: nx.append((p0, a0, q0, q1))
                    if p1 > a1: nx.append((a1, p1, q0, q1))
                    i0, i1 = max(p0, a0), min(p1, a1)
                    if q0 < c0: nx.append((i0, i1, q0, c0))
                    if q1 > c1: nx.append((i0, i1, c1, q1))
                rs = nx
            n += sum(not (p1 - p0 < .02 or q1 - q0 < .02) for p0, p1, q0, q1 in rs); y += bw
        zi = z2; row += 1
    return n
dice = R.getstate()
facade(1, OX, 14.6, 22, 13., WALL['deep'], [(16.2, 20.4, 0, 3.2), (14.6, 22, 0, 4.0)] + [(15. + q * 1.45, 16. + q * 1.45, zz, zz + 1.25) for q in range(5) for zz in [4.05 + 1.8 * k for k in range(5)]], 1.45, .9, room=(16.2, 20.4, 0, 3.2)); rect(3., 16.2, 20.4, 0, 3.2)
R.setstate(dice); [R.random() for _ in range(7 * pieces_of(14.6, 22, 13., [(16.2, 20.4, 0, 3.2)] + [(15. + q * 1.45, 16. + q * 1.45, zz, zz + 1.25) for q in range(5) for zz in [3.9 + 1.8 * k for k in range(5)]], 1.45, .9))]
# [midnight_club], l'Aouina, Tunis. It's 02:14 and it's the one place on the street that's still open. It's home.
cream3, black, gloss, rust = mat('cream3', (.80, .66, .45), .8, bump=.05, scale=6.), mat('black', (.010, .010, .012), .42, .2), mat('gloss', (.008, .008, .010), .16, .1), mat('duct', (.50, .035, .026), .38)
redm, inox, stone2, terra, seat, tabl, leaf = mat('redm', (.55, .012, .01), .22), mat('inox', (.55, .55, .53), .22, 1.), mat('micro', (.36, .34, .31), .34, vary=.12), mat('terra', (.36, .145, .065), .32, vary=.18), mat('seat', (.62, .52, .40), .9, bump=.15, scale=30.), mat('tabl', (.72, .72, .70), .25), mat('leaf', (.055, .16, .055), .45, vary=.3)
marb = mat('marb', (.050, .046, .040), .22, vary=.05, bump=.05, scale=3.); MY = 18.3; IN = dict(off=(0, 0, .8), proxy=None); tm = lambda q: .44 + q
CYL = {}
def tube(p0, p1, r, m, t0, n=28, solid=False):                                # a round pipe from one point to another
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0; k = (round(r, 4), round(d.length, 3))
    if k not in CYL: bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r, depth=d.length); [setattr(f_, 'smooth', len(f_.verts) == 4) for f_ in bm.faces]; me = bpy.data.meshes.new('cy'); bm.to_mesh(me); bm.free(); CYL[k] = me
    return put(CYL[k], m, (p0 + p1) / 2, t0, .1, off=(0, 0, .7), rot=d.to_track_quat('Z', 'Y').to_euler(), proxy=(2 * r, 2 * r, d.length) if solid else None, solid=solid)
# the room: grey stone with a warm strip down the middle, cream walls, black everywhere above
X0, X1, Y0, Y1 = 3.3, 9.4, 15.0, 21.6
box((3.12, MY, .02), (.5, 4.2, .05), mat('sill', (.42, .40, .38), .25), tm(0), .12, .006, proxy=None)
for a in range(8):
    for b_ in range(8): box((X0 + .42 + a * .8, Y0 + .42 + b_ * .83, .0), (.79, .82, .08), stone2, tm(.004 * (a + b_)), .1, .003, off=(0, 0, -.5), proxy=None)
for a in range(11):                                                           # wooden planks, one row after the other, with straight edges
    yy = 17.0 - (a * 5 % 8) * .108
    while yy < 19.6: p0, p1 = max(yy, 17.0), min(yy + .86, 19.6); box((X0 + .2 + a * .30, (p0 + p1) / 2, .008), (.295, p1 - p0 - .006, .08), terra, tm(.03 + .002 * a), .1, .003, off=(0, 0, -.5), proxy=None) if p1 - p0 > .03 else None; yy += .86
TRI.append(((6.2, 6.7, .02), (6.35, MY, .03), (0, 0, 0)))
box((X1, MY, 1.6), (.1, 6.7, 3.4), cream3, tm(.01), .12, off=(1.2, 0, 0)); box((6.35, Y1, 1.6), (6.2, .1, 3.4), cream3, tm(.02), .12, off=(0, 1., 0)); box((6.35, Y0, 1.6), (6.2, .1, 3.4), black, tm(.02), .12, off=(0, -1., 0)); box((6.35, MY, 3.27), (6.2, 6.7, .1), black, tm(.03), .12, off=(0, 0, 1.))
for yy in (15.15, 17.2, 19.4, 21.45): box((9.30, yy, 1.6), (.14, .30, 3.2), black, tm(.03), .12, off=(0, 0, .8), proxy=None)
for q in range(8): box((X0 + .5 + q * .78, MY, 3.13), (.09, 6.5, .16), black, tm(.035), .1, .004, off=(0, 0, .8), proxy=None)
# the red ducts, the thing you remember
D_ = 2.80
tube((5.6, Y0 + .1, D_), (5.6, Y1 - .1, D_), .155, rust, tm(.05)); tube((8.1, Y0 + .1, D_), (8.1, Y1 - .1, D_), .155, rust, tm(.055)); tube((X0 + .5, 16.0, D_ + .02), (9.2, 16.0, D_ + .02), .18, rust, tm(.06))
for xx, yy in ((5.6, 17.5), (5.6, 19.8), (8.1, 18.4), (8.1, 20.6)): tube((xx, yy, D_), (xx, yy, D_ - .30), .12, rust, tm(.065)); tube((xx, yy, D_ - .30), (xx, yy, D_ - .33), .145, black, tm(.066)); tube((xx, yy - .19, D_), (xx, yy - .16, D_), .168, rust, tm(.066)); tube((xx, yy + .16, D_), (xx, yy + .19, D_), .168, rust, tm(.066))
# paper lanterns, caged bulbs, spots
lant = glow((1., .060, .018), 1.35, .86); hot = glow((1., .70, .38), 14, .86); ribs = bmesh.new(); bmesh.ops.create_uvsphere(ribs, u_segments=28, v_segments=22, radius=1)
for v in ribs.verts: k_ = 1 + .035 * math.cos(v.co.z * 30); v.co = Vector((v.co.x * .135 * k_, v.co.y * .135 * k_, v.co.z * .20))
LAN = bpy.data.meshes.new('lan'); ribs.to_mesh(LAN); ribs.free(); [setattr(f_, 'use_smooth', True) for f_ in LAN.polygons]
for xx, yy, zz in ((6.5, 19.0, 2.18), (7.3, 17.3, 2.12), (8.7, 20.3, 2.2), (6.9, 20.9, 2.15), (8.8, 16.3, 2.2)): put(LAN, lant, (xx, yy, zz), .56, .08, off=(0, 0, .5), solid=False); [tube((xx, yy, zz + s_ * .185), (xx, yy, zz + s_ * .215), .06, black, .57) for s_ in (-1, 1)]; tube((xx, yy, zz + .2), (xx, yy, 3.2), .004, black, .57, n=6)
for xx, yy, zz in ((4.5, 17.5, 2.45), (4.65, 17.75, 2.28), (4.6, 18.75, 2.42)):
    put(sph0, hot, (xx, yy, zz), .57, .06, off=(0, 0, .5), grow=.4, solid=False).name = 'bulb'; tube((xx, yy, zz + .15), (xx, yy, 3.2), .005, black, .57, n=6)
    for a_, b_ in ((-1, -1), (-1, 1), (1, -1), (1, 1)): box((xx + a_ * .085, yy + b_ * .085, zz), (.010, .010, .18), black, .57, rot=(0, 0, 0), **IN); box((xx + a_ * .085 * (b_ == 1), yy + a_ * .085 * (b_ == -1), zz + .09), ((.010, .18, .010) if b_ == 1 else (.18, .010, .010)), black, .57, **IN); box((xx + a_ * .085 * (b_ == 1), yy + a_ * .085 * (b_ == -1), zz - .09), ((.010, .18, .010) if b_ == 1 else (.18, .010, .010)), black, .57, **IN)
for yy in (17.75, 20.5): box((9.24, yy, 1.62), (.05, .22, .07), glow((1., .82, .55), 9, .87), tm(.08), .1, .02, **IN); lamp((9.1, yy, 1.62), (.2, .3), 9, (1, .72, .42), .87, (0, math.radians(-90), 0))
box((9.27, 18.35, 1.95), (.06, 1.05, .62), gloss, tm(.07), .1, .01, **IN); box((9.235, 18.35, 1.95), (.01, .98, .55), glow((.05, .55, .14), .9, .88), tm(.075), **IN); [box((9.228, 18.35 + d_, 1.95 + e_), (.006, w_, h_), tabl, tm(.08), **IN) for d_, e_, w_, h_ in ((0, 0, .008, .52), (-.40, 0, .008, .28), (.40, 0, .008, .28), (-.44, .14, .08, .008), (-.44, -.14, .08, .008), (.44, .14, .08, .008), (.44, -.14, .08, .008))]
# the pillar in its cage, with an orange cat on it (whoever could that be)
box((7.4, 18.95, 1.55), (.44, .44, 3.1), stone2, tm(.05), .12, off=(0, 0, .9), proxy=(.52, .52, 3.1)); [box((7.4 + a_ * .25, 18.95 + b_ * .25, 1.55), (.04, .04, 3.1), black, tm(.055), .1, **IN) for a_ in (-1, 1) for b_ in (-1, 1)]
for q in range(17): box((7.145, 18.95, .2 + q * .10), (.006, .48, .006), black, tm(.06), **IN) if q < 14 else None
for q in range(6): box((7.145, 18.95 - .2 + q * .08, .85), (.006, .006, 1.4), black, tm(.06), **IN)
box((7.135, 18.95, 2.02), (.03, .54, .80), black, tm(.06), .1, .006, **IN)
POST = mat('post', (.62, .27, .08), .7)
def flat(c, r, m=None): me = bpy.data.meshes.new('fl'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=1); bmesh.ops.scale(bm, vec=(.004, *r), verts=bm.verts); bm.to_mesh(me); bm.free(); put(me, m or POST, (7.115, 18.95 + c[0], 2.02 + c[1]), tm(.07), .08, off=(0, 0, .5), solid=False)
flat((0, -.12), (.12, .17)); flat((0, .10), (.105, .09)); flat((-.07, .19), (.030, .055)); flat((.07, .19), (.030, .055)); flat((-.14, -.24), (.06, .025)); flat((0, .085), (.05, .012), rust)
# the bar on one side, the red machine on it, light under its edge; a second counter on the other
def bar(x0, x1, yf, s_, t_):
    box(((x0 + x1) / 2, yf + s_ * .30, .52), (x1 - x0, .60, 1.04), marb, t_, .12, .012, off=(0, 0, .8)); box(((x0 + x1) / 2, yf + s_ * .28, 1.07), (x1 - x0 + .06, .70, .05), black, t_ + .01, .12, .008, **IN); box(((x0 + x1) / 2, yf - s_ * .012, 1.03), (x1 - x0, .012, .022), glow((1., .62, .20), 11, .87), t_ + .01, **IN); lamp(((x0 + x1) / 2, yf - s_ * .08, 1.0), (x1 - x0, .06), 7, (1, .66, .28), .87, (math.radians(-25 * s_), 0, 0))
bar(3.75, 6.9, 20.0, 1, tm(.05)); bar(3.7, 5.3, 16.35, -1, tm(.05))
box((4.75, 20.42, 1.32), (.86, .42, .42), redm, tm(.08), .1, .05, **IN); box((4.75, 20.42, 1.555), (.92, .46, .05), inox, tm(.08), .1, .015, **IN); box((4.75, 20.19, 1.22), (.74, .10, .05), inox, tm(.085), .1, .012, **IN); box((4.75, 20.20, 1.125), (.8, .24, .03), inox, tm(.085), .1, .008, **IN)
for q in range(3): box((4.49 + q * .26, 20.14, 1.19), (.03, .14, .025), dark, tm(.09), .1, .008, **IN)
for q in range(9): tube((4.38 + q * .092, 20.42 + .08 * (q % 2) - .04, 1.58), (4.38 + q * .092, 20.42 + .08 * (q % 2) - .04, 1.65), .033, tabl, tm(.09), n=14)
for zz in (1.75, 2.15): box((5.3, 21.40, zz), (3.0, .26, .035), black, tm(.07), .1, .006, **IN)
for q in range(24): zz = 1.77 if q < 12 else 2.17; hh = (.22, .28, .18, .25)[(q * 7) % 4]; tube((3.95 + (q % 12) * .245, 21.38, zz), (3.95 + (q % 12) * .245, 21.38, zz + hh), .036, (crust, inox, redm, black, tabl)[(q * 5) % 5], tm(.09), n=12)
# tables and those cream chairs
def chair(x, y, r, t_=.56):
    cr, sr = math.cos(r), math.sin(r); at = lambda a_, b_: (x + a_ * cr - b_ * sr, y + a_ * sr + b_ * cr); k = dict(rot=(0, 0, r), **IN); box((*at(0, 0), .47), (.46, .46, .085), seat, t_, .1, .035, **k); box((*at(-.23, 0), .80), (.075, .50, .24), seat, t_ + .01, .1, .035, **k)
    for b_ in (-1, 1): box((*at(-.02, b_ * .10), .77), (.36, .055, .15), seat, t_ + .01, .1, .025, rot=(0, 0, r + b_ * .42), off=(0, 0, .8), proxy=None) if False else None; [tube((*at(a_ * .19, b_ * .20), .44), (*at(a_ * .23, b_ * .23), .0), .012, black, t_ + .005, n=8) for a_ in (-1, 1)]; tube((*at(-.22, b_ * .24), .44), (*at(-.26, b_ * .25), .86), .012, black, t_ + .005, n=8)
def table(x, y, t_=.55, r=.38, z=.74): tube((x, y, z - .025), (x, y, z), r, tabl, t_, n=40); tube((x, y, .06), (x, y, z - .02), .035, black, t_, n=12); [box((x, y, .035), (.62, .05, .035), black, t_, .1, .01, rot=(0, 0, a_), **IN) for a_ in (.4, .4 + math.pi / 2)]; TRI.append(((2 * r, 2 * r, .04), (x, y, z), (0, 0, 0)))
for tx, ty, rs in ((5.0, 18.35, (.5, 2.7, 4.6)), (6.35, 17.2, (0., 1.7, 3.5)), (6.3, 19.35, (.9, 3.0, 5.1)), (8.3, 17.6, (.3, 2.4, 4.4)), (8.4, 19.9, (.8, 2.9, 5.0))):
    table(tx, ty); [chair(tx - .66 * math.cos(r_), ty - .66 * math.sin(r_), r_) for r_ in rs]
# the front: black ribbed steel all round, the glass, and the name in light
for a0, a1, c0, c1 in ((14.62, 16.2, 0, 4.0), (20.4, 21.98, 0, 4.0), (16.2, 20.4, 3.2, 4.0)): box((3.02, (a0 + a1) / 2, (c0 + c1) / 2), (.05, a1 - a0, c1 - c0), black, .48, .12, off=(-.6, 0, .4), proxy=None); [box((2.985, a0 + .05 + q * .102, (c0 + c1) / 2), (.03, .058, c1 - c0), black, .485 + q * .0015, .1, .007, off=(-.6, 0, .4), proxy=None) for q in range(int((a1 - a0) / .102))]
box((2.99, MY, 4.02), (.12, 7.4, .06), black, .50, .1, .01, off=(-.6, 0, .4), proxy=None); box((2.93, MY, 3.60), (.07, 4.12, .66), gloss, .52, .12, .008, off=(-.6, 0, .4))
cold, red = glow((.78, .88, 1.), 2.2, .84), glow((1., .004, .010), 1.25, .86); NAME = '[midnight_club]'
sign(1, 2.845, MY, 3.485, NAME, .47, black, .60, font=FM, deep=.026, gap=.075); sign(1, 2.8165, MY, 3.485, NAME, .47, [red] + [cold] * 8 + [red] * 6, .61, font=FM, deep=.0015, gap=.075, slim=0.)
lamp((2.55, 17.3, 3.6), (.3, 1.4), 9, (.7, .82, 1.), .86, (0, math.radians(80), 0)); lamp((2.55, 19.3, 3.6), (.3, 1.4), 9, (1, .12, .1), .86, (0, math.radians(80), 0)) if False else None
for yy in (15.0, 21.6): box((2.80, yy, 3.92), (.22, .20, .10), black, .56, .1, .01, off=(-.4, 0, .4), proxy=None); lamp((2.74, yy, 3.86), (.12, .16), 34, (.78, .88, 1.), .86, (0, math.radians(12), 0))
# the door: four tall panes in thick black frames, the two in the middle folded open
F_ = dict(off=(-.7, 0, 0), proxy=None); box((2.97, MY, 3.12), (.14, 4.2, .16), black, .53, .1, .01, **F_)
for yy, w_ in ((16.24, .10), (17.32, .10), (19.28, .10), (20.36, .10)): box((2.97, yy, 1.56), (.12, w_, 3.12), black, .53, .1, .008, off=(-.7, 0, 0))
for y0_, y1_ in ((16.29, 17.27), (19.33, 20.31)): box((2.97, (y0_ + y1_) / 2, .12), (.07, y1_ - y0_, .22), black, .54, .1, .006, **F_)
for yy, s_ in ((17.34, 1), (19.26, -1)):                                      # the open panes, folded towards the street
    for q in (0, 1): box((2.62 if q == 0 else 2.62, yy + s_ * .02, (.10 if q == 0 else 3.0)), (.72, .05, .16), black, .55, .1, .006, **F_)
    box((2.27, yy + s_ * .02, 1.55), (.07, .05, 3.0), black, .55, .1, .006, **F_)
tube((2.86, 17.12, .75), (2.86, 17.12, 1.75), .014, black, .56, n=10)
# outside: a table for two, two spiky plants
def slat(x, y, r, t_=.60):
    cr, sr = math.cos(r), math.sin(r); at = lambda a_, b_: (x + a_ * cr - b_ * sr, y + a_ * sr + b_ * cr); k = dict(rot=(0, 0, r), **IN)
    for q in range(5): box((*at(-.16 + q * .085, 0), .44), (.07, .42, .018), black, t_, .1, .006, **k)
    for q in range(3): box((*at(-.24 - q * .02, 0), .60 + q * .10), (.018, .44, .075), black, t_ + .01, .1, .006, rot=(0, 0, r), **IN)
    for b_ in (-1, 1): tube((*at(.18, b_ * .22), .0), (*at(.16, b_ * .22), .64), .014, black, t_, n=8); tube((*at(-.26, b_ * .22), .0), (*at(-.20, b_ * .22), .84), .014, black, t_, n=8); box((*at(-.02, b_ * .22), .65), (.40, .035, .02), black, t_ + .01, .1, .006, **k)
table(2.25, 20.45, .60, .33, .73); slat(2.25, 19.85, math.radians(90)); slat(2.28, 21.02, math.radians(-92))
def agave(x, y, h_, seed):
    rr_ = random.Random(seed); box((x, y, .17), (.36, .36, .34), black, .56, .1, .012, off=(0, 0, .8))
    for q in range(26):
        an, ln, lean = q * 2.4, h_ * rr_.uniform(.7, 1.05), rr_.uniform(.25, 1.0); bm = bmesh.new(); pr = None
        for k in range(8): u_ = k / 7; w_ = .034 * (1 - u_) ** .7 * (1 + .6 * u_ * (1 - u_)); c_ = (u_ * ln * math.sin(lean * (.45 + .55 * u_)), u_ * ln * math.cos(lean * (.45 + .75 * u_))); vs = [bm.verts.new((c_[0], -w_, c_[1])), bm.verts.new((c_[0] + .012 * (1 - u_), 0, c_[1] - .010 * (1 - u_))), bm.verts.new((c_[0], w_, c_[1]))]; [bm.faces.new((pr[a_], pr[a_ + 1], vs[a_ + 1], vs[a_])) for a_ in (0, 1)] if pr else None; pr = vs
        me = bpy.data.meshes.new('lf'); bm.to_mesh(me); bm.free(); put(me, leaf, (x, y, .32), .60 + q * .002, .1, rot=(0, 0, an), grow=.1, solid=False)
agave(2.66, 15.28, .85, 3); agave(2.62, 21.68, .75, 8)
# light: warm and low, like home
lamp((5.2, 18.3, 3.0), (2.4, 3.0), 78, (1, .70, .40), .86); lamp((8.0, 18.4, 3.0), (2.2, 5.0), 120, (1, .74, .46), .86); lamp((4.9, 20.2, 2.9), (2.4, .5), 34, (1, .72, .44), .86); lamp((2.75, MY, 1.7), (2.6, 3.4), 40, (1, .62, .32), .86, (0, math.radians(90), 0))
for q in range(5):
    for k in range(5): window(1, OX + .02, 15.5 + q * 1.45, 4.68 + 1.8 * k, 1., 1.25, R.random() < .6, WARM if R.random() < .6 else COOL, 1.3, WALL['metal'], draw=k < 2, bars=False)
for s, h, m in ((-1, 24., WALL['metal']), (1, 27., WALL['stone'])):
    ws = [(22.45 + q * 1.1, 23.1 + q * 1.1, zz, zz + .75) for q in range(4) for zz in [.9 + 1.2 * k for k in range(18)]]; facade(s, OX, 22, L, h, m, ws, 1.1, 1.2)
    for a0, a1, c0, c1 in ws: window(s, OX + .02, (a0 + a1) / 2, (c0 + c1) / 2, .65, .75, R.random() < .6, COOL if R.random() < .6 else WARM, 1.2, WALL['metal'], bars=False)
for y in (15.4, 21.2):
    for s in (-1,): box((s * 2.35, y, .4), (.14, .14, .8), WALL['metal'], .58, .1, .02, off=(0, 0, 1.2))

# ---------- Farhood. Pale ginger, huge ears, and in charge of the street at night ----------
def coat(name, a_, b_, scale, dist=2.6):                                      # stripes with soft edges, a little lighter and darker hair by hair
    m = mat(name, b_, .8); nt = m.node_tree; bs = nt.nodes['Principled BSDF']; tcx = nd(nt, 'ShaderNodeTexCoord'); wv = nd(nt, 'ShaderNodeTexWave'); wv.bands_direction = 'Z'; wv.inputs['Scale'].default_value = scale; wv.inputs['Distortion'].default_value = dist; wv.inputs['Detail'].default_value = 2.; wv.inputs['Detail Scale'].default_value = 1.8; nt.links.new(tcx.outputs['Object'], wv.inputs['Vector'])
    r_ = nd(nt, 'ShaderNodeValToRGB'); r_.color_ramp.elements[0].position = .16; r_.color_ramp.elements[0].color = (*a_, 1); r_.color_ramp.elements[1].position = .52; r_.color_ramp.elements[1].color = (*b_, 1); nt.links.new(wv.outputs['Fac'], r_.inputs[0]); nz = nd(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 90; nt.links.new(tcx.outputs['Object'], nz.inputs['Vector'])
    hs = nd(nt, 'ShaderNodeHueSaturation'); nt.links.new(r_.outputs[0], hs.inputs['Color']); nt.links.new(M(nt, 'ADD', M(nt, 'MULTIPLY', nz.outputs['Fac'], .5), .75), hs.inputs['Value']); nt.links.new(hs.outputs[0], bs.inputs['Base Color'])
    if 'Sheen Weight' in bs.inputs: bs.inputs['Sheen Weight'].default_value = .7
    return m
GING, STRP = (.78, .49, .235), (.62, .30, .105)
fur, facef = coat('fur', STRP, GING, 6.5), coat('facef', (.66, .36, .15), GING, 9., 5.); white = mat('white', (.80, .68, .54), .85); pinkm = mat('pink', (.60, .235, .19), .5); earin = mat('earin', (.62, .30, .24), .7); iris = mat('iris', (.33, .35, .085), .08); pupil = mat('pupil', (.004, .004, .004), .04); lidm = mat('lid', (.68, .39, .17), .8); linem = mat('line', (.16, .05, .035), .7); whisk = mat('whisk', (.85, .82, .76), .5)
tee, capm, trimr, leather = mat('tee', (.017, .017, .019), .85, bump=.05, scale=60.), mat('cap', (.016, .016, .019), .8, bump=.06, scale=60.), mat('trimr', (.42, .045, .03), .8), mat('leather', (.05, .022, .014), .5); bonep, redp = mat('bonep', (.78, .72, .62), .6), mat('redp', (.52, .045, .03), .6)
Z0 = (0, 0, 0); CAT = []
cat = bpy.data.objects.new('farhood', None); head = bpy.data.objects.new('head', None); arm = bpy.data.objects.new('arm', None)
for o in (cat, head, arm): sc.collection.objects.link(o)
head.parent = cat; head.location = (0, -.005, .335); arm.parent = cat; arm.location = (-.135, -.012, .168)
def blob(parts, m, vox=.009, hair=0, long=.010, p=None, smooth=6):            # round shapes melted into one skin; hair: how many of them, and how long
    bm = bmesh.new()
    for c, r, rot in parts: bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=16, radius=1, matrix=Matrix.Translation(c) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((*((r,) * 3 if isinstance(r, float) else r), 1)))
    me = bpy.data.meshes.new('cat'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('cat', me); sc.collection.objects.link(o)
    if vox:
        r_ = o.modifiers.new('r', 'REMESH'); r_.mode = 'VOXEL'; r_.voxel_size = vox; q_ = o.modifiers.new('s', 'SMOOTH'); q_.iterations = smooth; q_.factor = .5; bpy.context.view_layer.update(); me2 = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me2
    o.data.materials.clear(); o.data.materials.append(m); [setattr(f_, 'use_smooth', True) for f_ in o.data.polygons]; o.parent = p or cat; CAT.append(o)
    if hair and os.environ.get('FUR'):                                        # real hairs, for a close-up; at the size he has here he looks better without
        ps = o.modifiers.new('h', 'PARTICLE_SYSTEM').particle_system.settings; ps.type = 'HAIR'; ps.count = hair; ps.hair_length = long * .42; ps.hair_step = 3; ps.render_step = 3; ps.child_type = 'INTERPOLATED'; ps.rendered_child_count = 34; ps.child_length = 1; ps.child_length_threshold = 0; ps.roughness_1 = .0006; ps.roughness_2 = .0008; ps.roughness_endpoint = .0012; ps.clump_factor = 0; ps.root_radius = .05; ps.tip_radius = .006; ps.radius_scale = .008; ps.material = 1
    return o
def chain(pts, r0, r1, n=26):                                                 # a limb or a tail along a few points
    P_ = [Vector(v) for v in pts]; out = []
    for k in range(n + 1):
        u_ = k / n * (len(P_) - 1); i_ = min(int(u_), len(P_) - 2); f_ = u_ - i_; a0, a1, a2, a3 = P_[max(0, i_ - 1)], P_[i_], P_[i_ + 1], P_[min(len(P_) - 1, i_ + 2)]
        out.append((.5 * ((2 * a1) + (a2 - a0) * f_ + (2 * a0 - 5 * a1 + 4 * a2 - a3) * f_ ** 2 + (3 * a1 - a0 - 3 * a2 + a3) * f_ ** 3), r0 + (r1 - r0) * k / n, Z0))
    return out
def ring(c, R_, r_, m, rot=Z0, p=None, flat=1.):
    bm = bmesh.new(); vs = [[bm.verts.new(((R_ + r_ * math.cos(b_ / 10 * 2 * math.pi)) * math.cos(a_ / 48 * 2 * math.pi), (R_ + r_ * math.cos(b_ / 10 * 2 * math.pi)) * math.sin(a_ / 48 * 2 * math.pi) * flat, r_ * math.sin(b_ / 10 * 2 * math.pi) * 1.25)) for b_ in range(10)] for a_ in range(48)]
    for a_ in range(48):
        for b_ in range(10): bm.faces.new((vs[a_][b_], vs[(a_ + 1) % 48][b_], vs[(a_ + 1) % 48][(b_ + 1) % 10], vs[a_][(b_ + 1) % 10]))
    me = bpy.data.meshes.new('ring'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('ring', me); me.materials.append(m); [setattr(f_, 'use_smooth', True) for f_ in me.polygons]; sc.collection.objects.link(o); o.location = c; o.rotation_euler = rot; o.parent = p or cat; CAT.append(o)
def words(txt, size, cols, where, p, bold=.0):                                # letter by letter on a curve: where(x) gives the spot and the turn
    mes = []
    for ch in txt: d = bpy.data.curves.new('t', 'FONT'); d.body = ch; d.size = size; d.extrude = .0008; d.offset = bold; d.font = FM or FD or d.font; o = bpy.data.objects.new('t', d); me = bpy.data.meshes.new_from_object(o); mes.append((me, max(v.co.x for v in me.vertices) + size * .07))
    x = -sum(a_ for _, a_ in mes) / 2
    for k, (me, a_) in enumerate(mes): o = bpy.data.objects.new('t', me); me.materials.clear(); me.materials.append(cols[k]); sc.collection.objects.link(o); loc, turn_, tilt_ = where(x + a_ / 2); o.location = Vector(loc) + Matrix.Rotation(turn_, 3, 'Z') @ Vector((-a_ / 2, 0, 0)); o.rotation_euler = (math.radians(90) - tilt_, 0, turn_); o.parent = p; CAT.append(o); x += a_
# the body, in the midnight ringer
blob([((0, .022, .058), (.100, .088, .062), Z0), ((.088, -.030, .046), (.044, .078, .044), (0, 0, .15)), ((-.088, -.030, .046), (.044, .078, .044), (0, 0, -.15)), ((0, -.028, .060), (.066, .05, .055), Z0)], fur, .008, 2600)
blob([((.100, -.118, .036), (.031, .026, .040), (.35, 0, .1)), ((-.100, -.118, .036), (.031, .026, .040), (.35, 0, -.1))], white, .006, 900)
blob([((0, .008, .115), (.098, .084, .070), Z0), ((0, .004, .165), (.090, .074, .078), Z0), ((0, 0, .205), (.066, .056, .042), Z0)] + chain([(.055, .0, .205), (.098, -.004, .188), (.128, -.012, .158)], .038, .037, 10) + chain([(-.055, .0, .205), (-.098, -.004, .192), (-.130, -.012, .172)], .038, .037, 10), tee, .0065, smooth=4)
ring((.131, -.013, .154), .0345, .0042, trimr, (0, math.radians(137), 0)); ring((-.134, -.013, .170), .0345, .0042, trimr, (0, math.radians(-112), 0)); ring((0, -.002, .234), .0545, .0065, trimr, (.10, 0, 0), flat=.9); blob([((0, 0, .245), (.050, .045, .028), Z0)], white, .007, 500); ring((0, -.002, .254), .051, .0065, leather, (.06, 0, 0), flat=.92)
for k in range(16): a_ = k / 16 * 2 * math.pi; blob([((math.sin(a_) * .0575, -math.cos(a_) * .053 - .002, .2545), .0024, Z0)], inox, 0)
blob(chain([(.128, -.012, .150), (.140, -.030, .108), (.118, -.078, .092)], .030, .026, 14), fur, .007, 1300); blob([((.112, -.092, .090), (.030, .033, .027), Z0)], white, .006, 600)
blob([(Vector(c) - Vector((-.135, -.012, .168)), r, q) for c, r, q in chain([(-.132, -.012, .168), (-.176, -.024, .172), (-.186, -.044, .238)], .031, .027, 16)], fur, .007, 1300, p=arm); blob([(Vector((-.187, -.050, .268)) - Vector((-.135, -.012, .168)), (.034, .027, .036), (0, -.1, 0))] + [(Vector((-.187 + d_, -.052, .298 - abs(d_) * .25)) - Vector((-.135, -.012, .168)), (.0125, .0125, .015), Z0) for d_ in (-.022, -.007, .008, .022)], white, .0055, 800, p=arm)
for d_, z_, r_ in ((0, .262, .013), (-.018, .288, .0062), (-.006, .294, .0062), (.007, .293, .0062), (.018, .286, .0062)): blob([(Vector((-.187 + d_, -.0775 + (.004 if z_ > .27 else 0), z_)) - Vector((-.135, -.012, .168)), (r_, .004, r_), Z0)], pinkm, 0, p=arm)
blob(chain([(.02, .095, .040), (.11, .120, .034), (.195, .085, .042), (.235, .045, .095), (.222, .030, .165)], .028, .026, 40), fur, .007, 1700); blob([((.2215, .0295, .172), .0285, Z0), ((.2185, .029, .190), .0255, Z0)], white, .006, 500)
MIDN = '[midnight_club]'; words(MIDN, .0200, [redp] + [bonep] * 8 + [redp] * 6, lambda x: ((math.sin(x / .088) * .0905, -math.cos(x / .088) * .0765 + .0005, .166), x / .088, -.10), cat, 0)
# the head: he has seen everything
blob([(Z0, (.112, .096, .092), Z0), ((.058, -.028, -.032), (.060, .062, .050), Z0), ((-.058, -.028, -.032), (.060, .062, .050), Z0), ((0, -.058, .006), (.052, .044, .044), Z0)], facef, .007, 5200, .009, head)
blob([((.026, -.097, -.033), (.036, .025, .025), Z0), ((-.026, -.097, -.033), (.036, .025, .025), Z0), ((0, -.086, -.056), (.032, .025, .019), Z0), ((0, -.098, -.006), (.012, .012, .022), Z0)], white, .005, 1500, .006, head); blob([((0, -.1235, -.0135), (.0125, .007, .0075), Z0), ((0, -.1215, -.021), (.006, .006, .006), Z0)], pinkm, .0025, p=head)
blob(chain([(0, -.1235, -.024), (0, -.1235, -.034), (0, -.1225, -.037)], .0016, .0016, 8), linem, 0, p=head); blob(chain([(0, -.1225, -.037), (.016, -.1235, -.0425), (.034, -.1175, -.035), (.047, -.107, -.024)], .0017, .0013, 26), linem, 0, p=head); blob(chain([(0, -.1225, -.037), (-.014, -.1232, -.0425), (-.030, -.1190, -.0405)], .0017, .0012, 18), linem, 0, p=head)
for a_ in (-1, 1):
    blob([((a_ * .049, -.0835, .013), (.0285, .0170, .0205), (0, 0, a_ * .30))], iris, 0, p=head); blob([((a_ * .0475, -.0985, .0105), (.0118, .0040, .0155), (0, 0, a_ * .30))], pupil, 0, p=head); blob([((a_ * .0475 + .005, -.1015, .0155), .0026, Z0)], mat('spark', (1, 1, 1), .3, emit=(1, 1, 1), es=1.2), 0, p=head)
    blob([((a_ * .049, -.0845, .0325), (.0345, .0225, .0175), (0, a_ * -.26, a_ * .30))], lidm, 0, 0, p=head); blob([((a_ * .049, -.0815, -.0125), (.0280, .0170, .0075), (0, a_ * -.12, a_ * .30))], lidm, 0, p=head)
    for m, h_, r_, y_, dz in ((facef, .205, .064, .010, 0), (earin, .172, .049, -.0095, .008)):                                                          # ears like satellite dishes
        bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=24, radius=1)
        for v in bm.verts: h01 = (v.co.z + 1) / 2; k_ = math.hypot(v.co.x, v.co.y) or 1e-6; w_ = (min(1, h01 / .22) ** .5) * (1 - h01) ** .72 * 1.12 + .02 * math.sin(math.pi * h01); v.co = Vector((v.co.x / k_ * w_ * r_, v.co.y / k_ * w_ * r_ * .30 + (.018 * h01 * h01 if m is facef else .018 * h01 * h01), h01 * h_))
        me = bpy.data.meshes.new('ear'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('ear', me); sc.collection.objects.link(o); me.materials.append(m); [setattr(f_, 'use_smooth', True) for f_ in me.polygons]
        o.location = (a_ * (.074 + dz * .4), y_, .034 + dz); o.rotation_euler = (-.04, a_ * .47, a_ * -.32); o.parent = head; CAT.append(o)
    for q in range(5): me = cube((.105, .0008, .0008), 0).copy(); o = bpy.data.objects.new('w', me); me.materials.clear(); me.materials.append(whisk); sc.collection.objects.link(o); o.location = (a_ * .098, -.094, -.026 - q * .006); o.rotation_euler = (0, a_ * (.20 - q * .13), a_ * (.12 + .05 * (q % 2))); o.parent = head; CAT.append(o)
# the cap, with his name on it
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=32, radius=1); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.02], context='VERTS'); me = bpy.data.meshes.new('cap'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('cap', me); sc.collection.objects.link(o); me.materials.append(capm); [setattr(f_, 'use_smooth', True) for f_ in me.polygons]; th = o.modifiers.new('t', 'SOLIDIFY'); th.thickness = .02; o.scale = (.110, .108, .092); o.location = (0, -.006, .046); o.rotation_euler = (-.10, 0, 0); o.parent = head; CAT.append(o)
blob([((0, -.118, .0475), (.088, .070, .0065), (.24, 0, 0))], capm, 0, p=head); blob([((0, .003, .139), (.011, .011, .005), Z0)], capm, 0, p=head)
words('farhood', .036, [bonep] * 7, lambda x: ((math.sin(x / .108) * .1105, -math.cos(x / .108) * .1065 - .0085, .078), x / .108, .30), head, .0004)
# ---------- the other three. Nobody introduces them: their names are on the signs next to them ----------
from mathutils import noise as NZ
def coated(name, rough=.8, sheen=.5, spec=.35):                                # a coat painted point by point: no two patches are the same on a real cat either
    m = mat(name, (.5, .5, .5), rough, spec=spec); nt = m.node_tree; at_ = nd(nt, 'ShaderNodeAttribute', attribute_name='coat'); nt.links.new(at_.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    if 'Sheen Weight' in nt.nodes['Principled BSDF'].inputs: nt.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = sheen
    return m
def paint(o, f):
    c_ = o.data.color_attributes.new(name='coat', type='FLOAT_COLOR', domain='POINT')
    for v in o.data.vertices: k = .90 + .22 * NZ.noise(v.co * 95) + .10 * NZ.noise(v.co * 23); c_.data[v.index].color = (*(q * k for q in f(v.co)), 1)
    return o
def spot(name, M_): e_ = bpy.data.objects.new(name, None); sc.collection.objects.link(e_); e_.matrix_world = M_; return e_
def gaze(M_, c_, f, up=(0, 0, 1), roll=0., soft=1.):                          # where a head sits, and which way it looks: at you, when you're at picture f
    o_ = M_ @ Vector(c_); d_ = (Vector(path(f)[:3]) - o_).normalized(); d_ = (d_ * soft + (M_.to_3x3() @ Vector((0, -1, 0))).normalized() * (1 - soft)).normalized(); Y_ = -d_; Z_ = Vector(up); Z_ = (Z_ - Y_ * Z_.dot(Y_)).normalized(); X_ = Y_.cross(Z_)
    return Matrix.Translation(o_) @ Matrix((X_, Y_, Z_)).transposed().to_4x4() @ Matrix.Rotation(roll, 4, 'Y') @ Matrix.Scale(M_.to_scale()[0], 4)
def looks(p, m, f, nosem, inm, irises, lid=None, wide=1., earh=.185, earw=.060, out=.44, whiskers=True, slim=1., puff=1.):      # a head, from the front: skull, cheeks, muzzle, eyes, ears
    paint(blob([(Z0, (.110 * slim, .096, .090), Z0), ((.056 * slim, -.028, -.030), (.058 * slim * puff, .060, .048), Z0), ((-.056 * slim, -.028, -.030), (.058 * slim * puff, .060, .048), Z0), ((0, -.058, .006), (.050, .044, .044), Z0), ((.024, -.095, -.032), (.034, .026, .024), Z0), ((-.024, -.095, -.032), (.034, .026, .024), Z0), ((0, -.084, -.054), (.030, .025, .018), Z0), ((0, -.096, -.006), (.014, .014, .022), Z0)], m, .0055, p=p), f)
    blob([((0, -.1225, -.0135), (.0125, .007, .0075), Z0), ((0, -.1205, -.021), (.006, .006, .006), Z0)], nosem, .0025, p=p)
    eyes = []
    for a_ in (-1, 1):
        e_ = bpy.data.objects.new('eye', None); sc.collection.objects.link(e_); e_.parent = p; e_.location = (a_ * .048 * slim, -.0830, .013); e_.rotation_euler = (0, 0, a_ * .30); eyes.append(e_)
        blob([(Z0, (.0275, .0175, .0225), Z0)], irises[a_ > 0], 0, p=e_); blob([((-a_ * .002, -.0152, -.0005), (.0118 * wide, .0040, .0165 * min(1.15, .75 + .25 * wide)), Z0)], pupil, 0, p=e_); blob([((.006, -.0185, .0065), .0028, Z0)], sparkm, 0, p=e_)
        if lid: paint(blob([((a_ * .049 * slim, -.0838, .013 + lid[0]), (.0335, .0215, .0175), (0, a_ * lid[1], a_ * .30))], m, 0, p=p), f)
        for q_, h_, r_, y_, dz in ((m, earh, earw, .010, 0), (inm, earh * .84, earw * .77, -.0095, .008)):
            bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=24, radius=1)
            for v in bm.verts: h01 = (v.co.z + 1) / 2; k_ = math.hypot(v.co.x, v.co.y) or 1e-6; w_ = (min(1, h01 / .22) ** .5) * (1 - h01) ** .72 * 1.12 + .02 * math.sin(math.pi * h01); v.co = Vector((v.co.x / k_ * w_ * r_, v.co.y / k_ * w_ * r_ * .30 + .018 * h01 * h01, h01 * h_))
            me = bpy.data.meshes.new('ear'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('ear', me); sc.collection.objects.link(o); me.materials.append(q_); [setattr(f_, 'use_smooth', True) for f_ in me.polygons]
            o.location = (a_ * (.066 * slim + dz * .4), y_, .036 + dz); o.rotation_euler = (-.04, a_ * out, a_ * -.30); o.parent = p; CAT.append(o)
            if q_ is m: R_ = Euler(o.rotation_euler).to_matrix(); L_ = o.location.copy(); paint(o, lambda c_, R_=R_, L_=L_: f(R_ @ c_ + L_))
        for q in range(4 if whiskers else 0): me = cube((.10, .0008, .0008), 0).copy(); o = bpy.data.objects.new('w', me); me.materials.clear(); me.materials.append(whisk); sc.collection.objects.link(o); o.location = (a_ * .092, -.092, -.026 - q * .007); o.rotation_euler = (0, a_ * (.18 - q * .14), a_ * (.12 + .05 * (q % 2))); o.parent = p; CAT.append(o)
    return eyes
sparkm = mat('sparkm', (1, 1, 1), .3, emit=(1, 1, 1), es=1.2); satin = mat('satin', (.010, .013, .024), .38, bump=.03, scale=80.)
# Zitouni, above the salon's door, where the light doesn't reach: a tail on the glass, and two eyes
INK = lambda c_: (.0052, .0052, .0058); inkm = coated('zitouni', .60, 0, .16); olive = mat('olive', (.50, .55, .20), .10, emit=(.62, .72, .30), es=.30)
Mz = Matrix.Translation((-2.375, 6.83, 2.4975)) @ Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Scale(1.15, 4); zit = spot('zitouni', Mz); zhead = spot('zitouni head', gaze(Mz, (-.030, -.055, .150), STOPS[0], roll=-.10))
paint(blob([((.16, .015, .074), (.170, .088, .078), Z0), ((.275, .015, .072), (.095, .092, .078), Z0), ((.045, -.005, .076), (.080, .080, .074), Z0), ((-.005, -.030, .110), (.056, .056, .052), Z0)] + chain([(.055, -.055, .045), (.035, -.115, .034), (.022, -.150, .004), (.020, -.158, -.060)], .030, .024, 16) + [((.020, -.162, -.078), (.027, .025, .030), Z0)] + chain([(.110, -.060, .034), (.085, -.105, .028)], .028, .027, 8), inkm, .008, p=zit), INK)
paint(blob(chain([(.335, .02, .050), (.400, -.055, .046), (.418, -.128, .020), (.412, -.158, -.090), (.392, -.160, -.230), (.402, -.162, -.360), (.440, -.164, -.420)], .025, .019, 54), inkm, .007, p=zit), INK)
ZEYE = looks(zhead, inkm, INK, mat('soot', (.018, .013, .013), .5), mat('zear', (.026, .016, .015), .8), (olive, olive), wide=1.05, earh=.150, earw=.058, out=.40, whiskers=False)
# Bayouthi, on the terrace of midnight_club. Always dressed, always at the same table
SNOW = lambda c_: (.80, .765, .715); snowm = coated('bayouthi', .85, .6); blue, gold = mat('blue', (.20, .42, .66), .08, emit=(.30, .55, .85), es=.10), mat('gold', (.72, .42, .05), .08, emit=(.9, .55, .08), es=.06); rose = mat('rose', (.66, .30, .27), .5); shell = mat('shell', (.72, .40, .35), .7)
BT = (2.12, 15.72); table(*BT, .60, .45, .74); slat(2.20, 16.50, math.radians(-88))
dv = Vector(path(203)[:3]) - Vector((*BT, 1.)); dv.z = 0; dv.normalize(); side = Vector((-dv.y, dv.x, 0))      # from his table to you as you walk past; and the side that's on your right
Mb = Matrix.Translation(Vector((*BT, .741)) - side * .11 - dv * .05) @ Matrix.Rotation(math.atan2(dv.x, -dv.y) * .9, 4, 'Z') @ Matrix.Scale(1.15, 4); bay = spot('bayouthi', Mb); bhead = spot('bayouthi head', gaze(Mb, (0, -.030, .415), 203, soft=.95))
paint(blob([((0, .075, .085), (.110, .120, .092), Z0), ((.080, .010, .062), (.048, .088, .062), Z0), ((-.080, .010, .062), (.048, .088, .062), Z0), ((0, .040, .170), (.086, .084, .110), (.18, 0, 0)), ((0, -.012, .225), (.068, .060, .090), Z0), ((0, -.022, .315), (.052, .048, .060), Z0)] + chain([(.040, -.040, .200), (.038, -.066, .110), (.036, -.074, .030)], .030, .023, 18) + chain([(-.040, -.040, .200), (-.038, -.066, .110), (-.036, -.074, .030)], .030, .023, 18) + [((.036, -.088, .019), (.026, .034, .019), Z0), ((-.036, -.088, .019), (.026, .034, .019), Z0)], snowm, .007, p=bay), SNOW)
paint(blob(chain([(.05, .175, .034), (.150, .130, .028), (.172, .010, .025), (.120, -.090, .024), (.020, -.128, .022), (-.055, -.122, .022)], .025, .019, 54), snowm, .0065, p=bay), SNOW)
looks(bhead, snowm, SNOW, rose, shell, (blue, gold), lid=(.0215, -.10), wide=.85, earh=.205, earw=.066, out=.40, slim=.90, puff=.92)
ring((0, -.018, .322), .0535, .0060, satin, (.22, 0, 0), bay, flat=.95); tie = bpy.data.objects.new('tie', None); sc.collection.objects.link(tie); tie.parent = bay; tie.location = (0, -.082, .312); tie.rotation_euler = (-.10, -.09, 0)
for a_ in (-1, 1):
    bm = bmesh.new(); L_ = [(.004, -.011), (.030, -.026), (.066, -.036), (.057, 0), (.066, .036), (.030, .026), (.004, .011)]; fr = [bm.verts.new((a_ * x_, -.010 - .006 * (x_ > .02), z_)) for x_, z_ in L_]; bk = [bm.verts.new((a_ * x_, .008, z_)) for x_, z_ in L_]; bm.faces.new(fr); bm.faces.new(bk[::-1]); [bm.faces.new((fr[k], fr[k - 1], bk[k - 1], bk[k])) for k in range(7)]; bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('cat bow'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('cat bow', me); sc.collection.objects.link(o); me.materials.append(satin); b_ = o.modifiers.new('b', 'BEVEL'); b_.width = .0035; b_.segments = 2; o.parent = tie; CAT.append(o)
blob([((0, -.012, 0), (.0125, .010, .0150), Z0)], satin, 0, p=tie)
# the card on his table
cardm = mat('card', (.014, .014, .015), .55); inkc = mat('inkc', (.80, .74, .63), .7); Mc = Matrix.Translation(Vector((*BT, .741)) + side * .215 + dv * .13) @ Matrix.Rotation(math.atan2(dv.x, -dv.y) + .10, 4, 'Z'); card = spot('card', Mc)
for s_ in (-1, 1): me = cube((.330, .004, .200), .0006).copy(); o = bpy.data.objects.new('cat card', me); me.materials.clear(); me.materials.append(cardm); sc.collection.objects.link(o); o.parent = card; o.rotation_euler = (s_ * .26, 0, 0); o.location = (0, s_ * .0255, .0967); CAT.append(o)
for txt, sz_, z_ in (('reserved', .052, .137), ('Bayouthi', .080, .048)):
    d = bpy.data.curves.new('t', 'FONT'); d.body = txt; d.size = sz_; d.extrude = .0006; d.font = FM or FD or d.font; d.align_x = 'CENTER'; o = bpy.data.objects.new('t', d); me = bpy.data.meshes.new_from_object(o); me.materials.clear(); me.materials.append(inkc); o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); o.parent = card; R_ = Euler((-.26, 0, 0)).to_matrix(); o.rotation_euler = (math.radians(90) - .26, 0, 0); o.location = R_ @ Vector((0, -.0032, z_ - .0967)) + Vector((0, -.0255, .0967)); CAT.append(o)
# Hassan, on top of the sign the machine made, on her back, letting her head hang. She has all the others' colours
OR_, BL_, WH_ = (.60, .255, .060), (.016, .014, .014), (.80, .755, .69)
def rag(c_, k=.012): return Vector((c_.x + k * NZ.noise(c_ * 55), c_.y + k * NZ.noise(c_ * 55 + Vector((7, 3, 1))), c_.z + k * NZ.noise(c_ * 55 + Vector((2, 9, 5)))))
def mask(c_):                                                                 # her face: white down the middle, black over one eye, ginger round the other
    x_, y_, z_ = rag(c_, .009); near_ = lambda a_, b_, r_: math.hypot(x_ - a_, z_ - b_) < r_
    if y_ < -.035 and near_(.036, -.024, .0165): return OR_
    if y_ < -.035 and near_(-.021, -.014, .0085): return OR_
    w_ = .046 - .9 * max(0, z_ + .018) if z_ < .02 else .0125 - .16 * (z_ - .02)
    if y_ < -.02 and (z_ < -.030 or abs(x_ - .003) < w_): return WH_
    if z_ < -.050: return WH_
    if near_(.026, .008, .011): return BL_
    if x_ > 0: return OR_ if (z_ < .046 or (x_ < .042 and z_ < .085)) and y_ < .035 or x_ > .108 else BL_
    return OR_ if near_(-.020, .056, .014) else BL_
def calico(c_):                                                               # and the rest of her: a white front, patches down the side
    x_, y_, z_ = rag(c_, .034)
    if y_ > -.085: return WH_ if x_ < .040 or z_ > .075 else OR_
    if y_ > -.165: return OR_ if x_ > .015 and z_ < .100 else WH_
    if y_ > -.290: return BL_ if x_ > -.010 else WH_
    if y_ > -.350: return OR_ if x_ > .010 else WH_
    return BL_ if z_ < .085 else WH_
calm = coated('hassan', .85, .04, .15); Mh = Matrix.Translation((-2.845, 19.99, 3.256)) @ Matrix.Scale(1.62, 4); has = spot('hassan', Mh); hhead = spot('hassan head', gaze(Mh, (.055, .098, -.068), STOPS[2], up=(0, .22, -1)))
paint(blob([((-.005, -.200, .060), (.078, .180, .060), Z0), ((.005, -.075, .064), (.074, .088, .062), Z0), ((-.005, -.350, .062), (.080, .090, .064), Z0)] + chain([(.005, -.030, .060), (.025, .040, .040), (.045, .080, -.020)], .050, .044, 14) + chain([(.045, -.380, .080), (.085, -.440, .118), (.090, -.505, .085)], .040, .025, 14) + chain([(-.050, -.380, .080), (-.045, -.450, .125), (-.020, -.520, .110)], .040, .025, 14), calm, .0075, p=has), calico)
paint(blob(chain([(.0, -.420, .040), (.080, -.470, .030), (.128, -.500, -.010), (.135, -.505, -.090)], .024, .017, 34), calm, .0065, p=has), lambda c_: (.0045, .004, .004))
paw = bpy.data.objects.new('paw', None); sc.collection.objects.link(paw); paw.parent = has; paw.location = (.072, -.118, .055)      # the arm she bats with
def sleeve(c_): z_ = rag(c_, .02).z; return WH_ if z_ < -.085 else OR_ if z_ < -.030 else WH_
paint(blob(chain([(0, 0, 0), (.040, -.004, -.020), (.058, -.006, -.080), (.058, -.004, -.165)], .032, .023, 24) + [((.060, -.004, -.186), (.028, .028, .030), Z0)], calm, .0065, p=paw), sleeve)
def sleeve2(c_): z_ = rag(c_, .02).z; return WH_ if z_ < .012 else BL_ if c_.y > .135 else WH_
paint(blob(chain([(-.030, -.020, .070), (.000, .110, .098), (.020, .225, .062), (.026, .262, -.020)], .032, .023, 30) + [((.027, .266, -.042), (.027, .028, .030), Z0)], calm, .0065, p=has), sleeve2)
looks(hhead, calm, mask, mat('nose3', (.62, .27, .22), .5), mat('ear3', (.30, .17, .14), .8), (mat('moss', (.46, .42, .07), .08),) * 2, wide=1.75, earh=.165, earw=.060, out=.44, slim=.96)
CATAT, CATS = Vector((2.0, 12.66, .985)), 1.16
# what each of them does when you stop there, or touch them: which picture it happens in, in how many small pictures the page gets it, how far (degrees)
ACTS = [dict(name='farhood', file='wave', stop=1, n=21, swing=19., arm=arm, axis=(0, 1, 0)), dict(name='hassan', file='paw', stop=2, n=21, swing=17., arm=paw, axis=(1, 0, 0)), dict(name='zitouni', file='blink', stop=0, n=6, swing=0., arm=None, axis=(0, 0, 0))]
def doing(a_, q): return a_['swing'] * (2 * q / (a_['n'] - 1) - 1) if a_['swing'] else (1., .74, .46, .22, .08, .03)[q]
ACT = {a_['name']: a_ for a_ in ACTS}
def pose_cat(f, t, now={}):                                                  # he jumps onto his crate when the lights come on, looks at where you'll stop, and puts his paw up. After that he holds still, as cats do: only the paw moves, and only when you're there
    u = clamp((t - .845) / .075); hid = u <= 0
    for o in CAT: o.hide_render = hid
    e = sm(u); cat.location = CATAT + Vector((.25 * (1 - e), .55 * (1 - e), .32 * math.sin(math.pi * u) - .3 * (1 - e))); cat.scale = (CATS,) * 3; turn = math.radians(-50); cat.rotation_euler = (0, 0, turn)
    d = Vector(path(STOPS[1])[:3]) - (CATAT + Vector((0, 0, .40))); yaw = math.atan2(d.x, -d.y) - turn; yaw = (yaw + math.pi) % (2 * math.pi) - math.pi; head.rotation_euler = (-math.atan2(d.z, math.hypot(d.x, d.y)) * .75, .05, max(-1.1, min(1.1, yaw)))
    arm.rotation_euler = (0, math.radians(-105 * (1 - sm(clamp((t - .915) / .07))) + now.get('farhood', 0.)), 0)
    paw.rotation_euler = (math.radians(now.get('hassan', 0.)), 0, 0)
    for e_ in ZEYE: e_.scale = (1, 1, .80 * now.get('zitouni', 1.))

# ---------- string lights: the dots that stay dots ----------
wire = mat('wire', (.01, .012, .012), .6); sph = bpy.data.meshes.new('s'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=1); bm.to_mesh(sph); bm.free(); BULB = []
for k in range(5):
    y0 = 1.6 + k * 2.9; P = [Vector((-2.45 + 4.9 * q / 14, y0 + .4 * math.sin(k * 1.7), 4.05 + .1 * k - .72 * math.sin(math.pi * q / 14))) for q in range(15)]; tl = .60 + .16 * T(y0)
    for q, (p0, p1) in enumerate(zip(P, P[1:])):
        d = p1 - p0; me = cube((.009, .009, d.length), 0); put(me, wire, (p0 + p1) / 2, tl + q * .006, .04, rot=d.to_track_quat('Z', 'Y').to_euler(), grow=0., solid=False)
    for q, p0 in enumerate(P[1:-1]): bl = glow((1, .82, .6), 24, tl + .04 + q * .008, .04); o = put(sph, bl, p0 - Vector((0, 0, .05)), tl + .02 + q * .006, .04, grow=.33, solid=False); o.scale = (.034,) * 3; BULB.append((tuple(p0 - Vector((0, 0, .05))), tl + .03 + q * .006)); TRI.append(((.09, .001, .09), tuple(p0 - Vector((0, 0, .05))), (0, 0, 0)))
    lamp((0, y0, 3.3), (3.5, .4), 24, (1, .78, .5), tl + .08)
SC = {id(o): .034 for o, *_ in PIECES if o.data == sph}; SC.update({id(o): .36 for o in SMALL}); SC.update({id(o): .55 for o, *_ in PIECES if o.name.startswith('bulb')})

# ---------- beyond the end: a city, its windows are the site's dots; by the time you get there they are only dots ----------
city = mat('city', (0, 0, 0), 1, emit=PAGE, es=1, spec=0); TW = []; ix = -52
while ix < 52: wd = R.choice((4, 5, 6, 7)); TW.append((ix, wd, R.randint(9, 21) + (9 if abs(ix + wd / 2) < 9 else 0) * (R.random() < .5))); ix += wd + R.choice((0, 0, 1))
bm = bmesh.new()
for ix, wd, h in TW:
    x0, x1, z1 = (ix - .5) * G, (ix + wd - .5) * G, (h + .5) * G; vs = [bm.verts.new(v) for v in ((x0, FAR + .3, -4), (x1, FAR + .3, -4), (x1, FAR + .3, z1), (x0, FAR + .3, z1))]; bm.faces.new(vs)
me = bpy.data.meshes.new('t'); bm.to_mesh(me); bm.free(); me.materials.append(city); sc.collection.objects.link(bpy.data.objects.new('t', me))
def dotset(name, pts, m, r):
    bm = bmesh.new(); [bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r(p), matrix=Matrix.Translation(p)) for p in pts]; me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
inside = lambda i, k: any(ix <= i < ix + wd and k <= h for ix, wd, h in TW); GR = [(i, k) for i in range(-46, 47) for k in range(-10, 40)]
FD0 = mat('f0', (0, 0, 0), 1, emit=(.35, .55, .55), es=1.6, spec=0); FD1 = mat('f1', (0, 0, 0), 1, emit=(.35, .55, .55), es=1.6, spec=0); FD2 = mat('f2', (0, 0, 0), 1, emit=(.35, .55, .55), es=1.6, spec=0)
ON = {q for q in GR if inside(*q) and R.random() < .34}; THRU = lambda i, k: abs(i * G) < 3.05 * (FAR + 1.2) / (L + 1.2) and k >= 0; SIDE = []      # SIDE: the dots no wall hides yet wait until the walls are up
for m, test in ((FD0, lambda q: q in ON), (FD1, lambda q: inside(*q) and q not in ON), (FD2, lambda q: not inside(*q))):
    for thru in (True, False):
        pts = [Vector((i * G, FAR, k * G)) for i, k in GR if test((i, k)) and THRU(i, k) == thru]
        if pts: o = dotset('f', pts, m, lambda p: .022); SIDE.append(o) if not thru else None

# ---------- the drawing: every edge as dots of one size on the screen, exactly where the page's own dots land ----------
cp, sp = math.cos(math.radians(2)), math.sin(math.radians(2))
def im(p, cy): dy, dz = p[1] - cy, p[2] - 1.6; zc = dy * cp - dz * sp; return (.5 + .5 * p[0] / (zc * TN[0]), .5 - .5 * (dy * sp + dz * cp) / (zc * TN[1]), zc) if zc > .05 else (-9, -9, zc)
DOT, seen = [], set()
def adddot(p, tt):
    u, v, z = im(p, cam_y(1)); q = (round(u * 1440 / 7), round(v * 1440 * RY / RX / 7))
    if 0 < u < 1 and 0 < v < 1 and q not in seen: seen.add(q); DOT.append((Vector(p), tt, u, v))
for p, t in BULB: adddot(p, t)
for p0, p1 in EDGE:
    p0, p1 = Vector(p0), Vector(p1); n = 400; last = None
    for k in range(n + 1):
        p = p0.lerp(p1, k / n); u, v, z = im(p, cam_y(1))
        if z < .3: continue
        if last is None or math.hypot((u - last[0]) * 1440, (v - last[1]) * 1440 * RY / RX) >= 8.5: last = (u, v); adddot(p, .16 + .32 * T(p.y) + .20 * clamp(p.z / 9))
NG = 14; groups = {}
for p, t, u, v in DOT: groups.setdefault(min(NG - 1, int(clamp((t - .15) / .75) * NG)), []).append(p)
DG = []
for gk, pts in groups.items(): m = mat('d', (0, 0, 0), 1, emit=(.9, .95, .93), es=6, spec=0); od = dotset('d', pts, m, lambda p: .0016 * ((p.y - cam_y(1)) if not PORT else (p.y - cam_y(1)) * 1.9)); DG.append((m, .15 + .75 * (gk + .5) / NG, od))

sky = lamp((0, L / 2, 14), (7, L + 6), 0, (.42, .74, .86), 0); work = lamp((0, -3.4, 4.6), (4, 3), 0, (.62, .86, .92), 0, (math.radians(68), 0, 0)); work2 = lamp((0, 9, 9), (4, 14), 0, (.55, .82, .9), 0)      # the light it's built in, which goes when the street's own lights come on
under_n = under.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
ramp = nd(wt, 'ShaderNodeValToRGB'); tc = nd(wt, 'ShaderNodeTexCoord'); sx = nd(wt, 'ShaderNodeSeparateXYZ'); wt.links.new(tc.outputs['Generated'], sx.inputs[0]); wt.links.new(sx.outputs['Z'], ramp.inputs[0]); wt.links.new(ramp.outputs[0], BG.inputs[0]); ramp.color_ramp.elements[1].position = .5; BG.inputs[1].default_value = 1
HOR, ZEN = (.085, .19, .205), (.012, .042, .05); mix = lambda p, q, t: tuple(u + (v - u) * t for u, v in zip(p, q))
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam; cd.lens = 16 if PORT else 24; cam.rotation_euler = (math.radians(88), 0, 0)

def pose(f, now={}):
    t = clamp((f - 1) / (NA - 1)) * 1.02; v = path(f); cam.location = v[:3]; cam.rotation_euler = (math.radians(90 + v[4]), 0, math.radians(v[3])); y = v[1]; home = sm(clamp((y - YP - .4) / 5.6))      # home: the city turns back into the page
    for o, loc, off, q1, q0, t0, dur, gr in PIECES:
        u = clamp((t - t0) / dur); hid = u <= 0; 
        if o.hide_render != hid: o.hide_render = hid
        if hid or o.get('d') == u: continue
        o['d'] = u; e = 1 - (1 - u) ** 3; o.location = loc + off * (1 - e); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q0.slerp(q1, e); s = (gr + (1 - gr) * e) * SC.get(id(o), 1); o.scale = (s, s, s)
    pose_cat(f, t, now)
    for d, e, t0, dur in LIGHTS: d.energy = e * sm(clamp((t - t0) / dur)) * (1 - .0 * home)
    for m, es, t0, dur, v in GLOW:
        k = clamp((t - t0) / dur); k = k if k >= 1 or k <= 0 else (.75 if .25 < k < .5 else k)       # a small flicker as it comes on
        if v: v.outputs[0].default_value = es * k; continue
        m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = es * k
    for i, m in PAPER.items(): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = .16 * sm(clamp((t - .78) / .1)) + 1.35 * on(i, f)
    for m, t0, od in DG: v = 1 - sm(clamp((t - t0) / .1)); m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 6 * v; od.hide_render = v <= 0
    for o in SIDE: o.hide_render = t < .62
    up, lit = sm(clamp(t / .22)), sm(clamp((t - .62) / .3)); sky.data.energy = up * (2300 - 1680 * lit); work.data.energy = up * 620 * (1 - .93 * lit); work2.data.energy = up * 900 * (1 - lit); under_n.default_value = 1 - sm(clamp((t - .45) / .3))
    k = sm(clamp((t - .25) / .65)) * (1 - home); ramp.color_ramp.elements[0].color = (*mix(PAGE, HOR, k), 1); ramp.color_ramp.elements[1].color = (*mix(PAGE, ZEN, k), 1)
    es = lambda m, v, c=(.35, .55, .55): (setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', v), setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Color'], 'default_value', (*c, 1)))
    es(FD0, 1.6 + 5 * k, mix((.35, .55, .55), (.85, .72, .5), k)); es(FD1, 1.6 * (1 - .8 * k)); es(FD2, 1.6 * (1 - .93 * k)); es(city, 1, mix(PAGE, (.03, .075, .085), k))
    cd.dof.use_dof = f > NA * .8; cd.dof.focus_distance = 7 - 3.4 * max(1 - abs(f - q) / 16 if abs(f - q) < 16 else 0 for q in STOPS); cd.dof.aperture_fstop = 5.6

# ---------- what the page needs to know ----------
SCENE = 'midnight 1'
data = {'scene': SCENE, 'frames': N, 'assemble': NA, 'w': RX, 'h': RY, 'ext': 'webp', 'baked': True, 'cam': [round(cam_y(f), 5) for f in range(1, N + 1)], 'path': [[round(v, 5) for v in path(f)] for f in range(1, N + 1)], 'stops': STOPS, 'phones': PHONES, 'on': [[round(on(i, f), 3) for f in range(1, N + 1)] for i in range(3)], 'tan': TN, 'boards': [b for _, b in sorted(BOARDS)], 'far': FAR, 'end': [im(p, cam_y(1))[:2] for p in ((-3, L, 9), (3, L, 9), (3, L, 0), (-3, L, 0))], 'strips': [[0, 0, 0]] * 4,
        'draw': [[round(u, 4), round(v, 4), 1] for p, t, u, v in DOT] + [[round(u, 4), round(v, 4), 0] for i, k in GR for u, v, z in [im((i * G, FAR, k * G), cam_y(1))] if THRU(i, k) and 0 < v and im((3, L, 0), cam_y(1))[1] > v]}
fy = cam_y(N); A_ = FAR - fy; k0 = 4                                           # the field's grid step (i, j) from the dot nearest the middle, to the render: a flat plane seen by the last frame
d0 = A_ * cp; row = lambda *v: list(v); hz = [0, G * sp, A_ * cp - (k0 * G - 1.6) * sp]; hv = [0, -G * cp, A_ * sp + (k0 * G - 1.6) * cp]; H = [[.5 * hz[j] + .5 * (G if j == 0 else 0) / TN[0] for j in range(3)], [.5 * hz[j] - .5 * hv[j] / TN[1] for j in range(3)], hz]
data['field'] = {'H': [v / hz[2] for r_ in H for v in r_], 'r': .022 / (d0 * TN[0]) / 2 * 1.0, 'col': [161, 185, 187]}
fin = PHONES; data['grid'] = {'step': G, 'i0': -46, 'k0': -10, 'nx': 93, 'nz': 50, 'mid': k0}; data['wall'] = [[round(u, 4), round(v, 4), i, k] for i, k in GR for u, v, z in [im((i * G, FAR, k * G), cam_y(fin))] if 0 < u < 1 and 0 < v < 1]
import array
tri = array.array('h')
for size, loc, rot in TRI:                                                    # the street's true shape (centimetres... millimetres / 2), so the page can stand between two pictures
    mt = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4(); c8 = [mt @ Vector((x * size[0] / 2, y * size[1] / 2, z * size[2] / 2)) for x in (-1, 1) for y in (-1, 1) for z in (-1, 1)]
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        for k in (0, 1, 2, 0, 2, 3): tri.extend(int(round(max(-32., min(32., v)) * 1000)) for v in c8[q[k]])
pose(STOPS[1]); n0 = len(tri) // 9
bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=9, radius=1); bmesh.ops.scale(bm, vec=(.0465, .1015, .0485), verts=bm.verts); bmesh.ops.triangulate(bm, faces=bm.faces[:]); LOAF = [[v.co.copy() for v in p.verts] for p in bm.faces]; bm.free()
for at in LOAVES:                                                             # the loaves are round as well
    for p in LOAF:
        for v in p: tri.extend(int(round((a_ + b_) * 1000)) for a_, b_ in zip(at, v))
LIMB = [a_ for a_ in ACTS if a_['arm']]; which = lambda o: next((k + 1 for k, a_ in enumerate(LIMB) if o.parent == a_['arm']), 0); FROM = {}
for o in sorted(CAT, key=which):                                              # and the cats' own (the arms they wave with come last: the page turns those), in fewer triangles: what's round has to be round here too, or an ear smears on the wall when you walk past
    if o.name[0] in 'tw' and not o.name.startswith('cat') or max(o.dimensions) < .02 or min(sorted(o.dimensions)[1:]) < .006: continue
    if which(o): FROM.setdefault(which(o), len(tri) // 3)
    k = o.modifiers.new('less', 'DECIMATE'); area = sum(p.area for p in o.data.polygons); faces = sum(len(p.vertices) - 2 for p in o.data.polygons); k.ratio = min(1, max(24, area / 1.3e-4) / faces)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles()
    for q in me.loop_triangles:
        for c in q.vertices: tri.extend(int(round(v * 1000)) for v in o.matrix_world @ me.vertices[c].co - (o.matrix_world.to_3x3() @ me.vertices[c].normal).normalized() * .003)      # a hair inside the outline, so it's always fur that's read, never the wall behind
    o.modifiers.remove(k); bpy.data.meshes.remove(me)
ends = sorted(FROM.values()) + [len(tri) // 3]; print('cats', len(tri) // 9 - n0, 'triangles, arms', [(b_ - a_) // 3 for a_, b_ in zip(ends, ends[1:])])
from bpy_extras.object_utils import world_to_camera_view
WHO = {'farhood': (cat, head, arm), 'hassan': (has, hhead, paw), 'zitouni': (zit, zhead)}; data['acts'] = []
for a_ in ACTS:
    at_ = STOPS[a_['stop']]; pose(at_); bpy.context.view_layer.update(); bb = [o.matrix_world @ Vector(c) for o in CAT if o.parent in WHO[a_['name']] for c in o.bound_box]; lo, hi_ = [min(v[k] for v in bb) for k in range(3)], [max(v[k] for v in bb) for k in range(3)]; mo = [o for o in CAT if (o.parent == a_['arm'] if a_['arm'] else o.parent in ZEYE)]; uv = []
    for q in range(a_['n']): pose(at_, {a_['name']: doing(a_, q)}); bpy.context.view_layer.update(); uv += [world_to_camera_view(sc, cam, o.matrix_world @ Vector(c)) for o in mo for c in o.bound_box]
    u0, u1, v0, v1 = min(p.x for p in uv) - .012, max(p.x for p in uv) + .012, 1 - max(p.y for p in uv) - .02, 1 - min(p.y for p in uv) + .02; X0, Y0 = max(0, int(u0 * RX)), max(0, int(v0 * RY)); w_ = WHO[a_['name']][0].matrix_world; k = LIMB.index(a_) + 1 if a_ in LIMB else 0
    data['acts'].append({'name': a_['name'], 'file': a_['file'], 'at': at_, 'n': a_['n'], 'swing': a_['swing'], 'arm': [FROM[k], ends[ends.index(FROM[k]) + 1] - FROM[k]] if k else None, 'hinge': [round(v, 5) for v in a_['arm'].matrix_world.translation] if k else [0, 0, 0], 'axis': [round(v, 5) for v in (w_.to_3x3() @ Vector(a_['axis'])).normalized()] if k else [0, 0, 1], 'cat': [round((p + q) / 2, 4) for p, q in zip(lo, hi_)] + [round(hi_[2] - lo[2], 4)], 'wide': [round(q - p, 4) for p, q in zip(lo, hi_)], 'box': [X0, Y0, min(RX, int(u1 * RX)) - X0, min(RY, int(v1 * RY)) - Y0]})
open(os.path.join(OUT, 'shape.bin'), 'wb').write(tri.tobytes()); print('pieces', len(PIECES), 'lights', len(LIGHTS), 'dots', len(DOT), 'triangles', len(tri) // 9, 'final frame for the phones', fin)
if len(nums) == 1: seq = nums
elif len(nums) >= 2: seq = list(range(nums[0], nums[1] + 1, nums[2] if len(nums) > 2 else 1))
elif Q == 'final': seq = [40, 110, STOPS[0], STOPS[1]] if TEST else sorted({*range(1, NA + 1), *range(NA + 3, NA + NW + 1, 3), *STOPS, PHONES, N})
else: seq = []
if Q == 'final' and os.path.exists(os.path.join(OUT, 'screens.json')):
    import shutil
    try: was = json.load(open(os.path.join(OUT, 'screens.json'))).get('scene')
    except Exception: was = None
    old = [n_ for n_ in os.listdir(OUT) if n_.endswith('.webp') and n_.startswith(('f', 'wave', 'paw', 'blink'))]
    if was != SCENE and old:                                                  # they aren't thrown away: they wait next to the masters
        to = os.path.join(HERE, '..', '..', '_incoming', 'street-before' + ('-test' if TEST else '')); os.makedirs(to, exist_ok=True); [shutil.move(os.path.join(OUT, n_), os.path.join(to, n_)) for n_ in old]; print('DONE WITH THE OLD STREET: %d pictures moved to _incoming/street-before' % len(old), flush=True)
if os.environ.get('LIST'): seq = [int(v) for v in os.environ['LIST'].split(',')]
json.dump({**data, 'have': []}, open(os.path.join(OUT, 'screens.json'), 'w'))
import time
MASTER = os.environ.get('MASTER') or os.path.join(OUT, 'master'); im = sc.render.image_settings; T0 = time.time(); did = 0
if Q == 'final': os.makedirs(MASTER, exist_ok=True)
for f in seq:
    fp = os.path.join(OUT, 'f%04d.webp' % f)
    if os.path.exists(fp) and not os.environ.get('FORCE'): continue                  # stop and start again any time: what's done is kept
    pose(f); t1 = time.time()
    if Q != 'final': sc.render.filepath = fp; bpy.ops.render.render(write_still=True); continue
    bpy.ops.render.render(); rr = bpy.data.images['Render Result']; im.quality = 97; rr.save_render(os.path.join(MASTER, 'f%04d.webp' % f), scene=sc); im.quality = 80; rr.save_render(fp + '.part.webp', scene=sc); os.replace(fp + '.part.webp', fp)
    did += 1; left = len([q for q in seq if not os.path.exists(os.path.join(OUT, 'f%04d.webp' % q))]); print('FRAME %d  %.1f s  %d KB  | %d left, about %d min' % (f, time.time() - t1, os.path.getsize(fp) // 1024, left, left * (time.time() - T0) / did / 60), flush=True)
rd = sc.render                                                                # what they do: only the piece of the picture where something moves
for a_, d_ in zip(ACTS, data['acts']) if not os.environ.get('STILL') else ():
    X0, Y0, BW, BH = d_['box']
    for q in range(a_['n']) if d_['at'] in seq else ():
        fp = os.path.join(OUT, '%s%02d.webp' % (a_['file'], q))
        if os.path.exists(fp) and not os.environ.get('FORCE'): continue
        pose(d_['at'], {a_['name']: doing(a_, q)}); t1 = time.time(); rd.use_border = rd.use_crop_to_border = True; rd.border_min_x, rd.border_max_x, rd.border_min_y, rd.border_max_y = X0 / RX, (X0 + BW) / RX, 1 - (Y0 + BH) / RY, 1 - Y0 / RY
        bpy.ops.render.render(); im.quality = 88; bpy.data.images['Render Result'].save_render(fp + '.part.webp', scene=sc); os.replace(fp + '.part.webp', fp); print('%s %d of %d  %.1f s' % (a_['name'].upper(), q + 1, a_['n'], time.time() - t1), flush=True)
rd.use_border = rd.use_crop_to_border = False
data['have'] = sorted(int(n[1:5]) for n in os.listdir(OUT) if n.startswith('f') and n.endswith('.webp')); json.dump(data, open(os.path.join(OUT, 'screens.json'), 'w')); print('DONE')
