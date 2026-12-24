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

def facade(s, x, y0, y1, h, m, holes, bw=.95, bh=.46, z0=0.):                 # a wall laid in courses round its openings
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
    TRI.append(((.02, y1 - y0, h - z0), (s * (x + .01), (y0 + y1) / 2, (h + z0) / 2), (0, 0, 0))); TRI.append(((3., .02, h - z0), (s * (x + 1.5), y1 - .01, (h + z0) / 2), (0, 0, 0)))
    box((s * (x + .36), (y0 + y1) / 2, h / 2), (.1, y1 - y0 - .02, h - .05), back, .12 + .3 * T((y0 + y1) / 2), .3, off=(s * 1.5, 0, 0), proxy=None); box((s * (x + .1), (y0 + y1) / 2, h + .06), (.5, y1 - y0, .13), trim, .40 + .30 * T((y0 + y1) / 2), .12, .02, off=(0, 0, 1.2))
    EDGE.extend([((s * x, y1, 0), (s * x, y1, h)), ((s * x, y0, h), (s * x, y1, h))])
def window(s, x, y, z, wd, ht, lit=None, col=WARM, es=1.6, m=dark, draw=False, bars=True):
    t = .34 + .30 * T(y) + .06 * clamp(z / 8); k = dict(off=(-s * .7, 0, .1), grow=.7)
    g = glow(col, es, .66 + .22 * T(y) + R.random() * .12) if lit else glassy; box((s * (x + .06), y, z), (.04, wd, ht), g, t, **k)
    for dz in (-ht / 2, ht / 2): box((s * (x - .005), y, z + dz), (.07, wd + .1, .06), m, t + .02, .1, **k)
    for dy in ((-wd / 2, 0, wd / 2) if bars else (-wd / 2, wd / 2)): box((s * (x - .003), y + dy, z), (.06, .045, ht), m, t + .03, .1, **k)
    if bars: box((s * (x - .05), y, z - ht / 2 - .06), (.2, wd + .2, .07), trim, t + .04, .1, .012, off=(0, 0, -.4))
    if draw: rect(s * x, y - wd / 2, y + wd / 2, z - ht / 2, z + ht / 2)
def door(s, x, y, m, lit=False, wd=.98, ht=2.35):
    t = .36 + .30 * T(y); box((s * (x - .0), y, ht / 2), (.08, wd, ht), m, t, .12, .012, off=(-s * .9, 0, 0), frm=(0, 0, s * 1.2)); rect(s * x, y - wd / 2, y + wd / 2, 0, ht)
    k = dict(off=(-s * .9, 0, 0))
    for dy, wq, z0, z1 in ((-(wd / 2 + .05), .1, 0, ht), (wd / 2 + .05, .1, 0, ht)): box((s * (x - .035), y + dy, (z0 + z1) / 2), (.14, wq, z1 - z0), m, t - .02, .12, .012, **k)
    box((s * (x - .035), y, ht + .05), (.14, wd + .2, .1), m, t - .02, .12, .012, **k); box((s * (x - .1), y, .04), (.34, wd + .24, .08), WALL['stone'], t - .04, .12, .015, off=(0, 0, -.4))
    for z0, z1 in ([(.2, .56)] if lit else [(.2, .98), (1.12, 2.14)]):                    # raised panels, with a dark line round them
        for dy in ((-.21, .21) if not lit else (0,)): wq = .34 if not lit else wd - .34; box((s * (x - .041), y + dy, (z0 + z1) / 2), (.006, wq, z1 - z0), dark, t + .01, .12, **k); box((s * (x - .046), y + dy, (z0 + z1) / 2), (.022, wq - .03, z1 - z0 - .03), m, t + .01, .12, .009, **k)
    if lit:
        box((s * (x - .045), y, 1.42), (.02, wd - .3, 1.45), glow(WARM, 1.5, .74 + .2 * T(y), curtain=True), t + .02, off=(-s * .9, 0, 0)); [box((s * (x - .06), y, z), (.02, wd - .28, .035), m, t + .03, off=(-s * .9, 0, 0)) for z in (1.18, 1.66)]; box((s * (x - .06), y, 1.42), (.02, .035, 1.45), m, t + .03, off=(-s * .9, 0, 0)); lamp((s * (x - .7), y, 1.4), (.8, .8), 9, WARM, .74 + .2 * T(y), (0, math.radians(90 * s), 0))
    box((s * (x - .07), y - s * (wd / 2 - .1), 1.05), (.05, .03, .14), brass, t + .05, off=(-s * .9, 0, 0))
    box((s * (x - .12), y, ht + .3), (.3, .16, .09), dark, t + .06, .1, .015, off=(0, 0, .8)); lamp((s * (x - .3), y, ht + .22), (.25, .25), 9, WARM, .70 + .22 * T(y))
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
def sign(s, x, y, z, txt, size, m, t):
    lets = [txt] if len(txt) < 1 else list(txt); cu = []
    for ch in lets:                                                           # letter by letter
        if ch == ' ': cu.append((None, size * .28)); continue
        d = bpy.data.curves.new('t', 'FONT'); d.body = ch; d.size = size; d.extrude = .006; d.font = FD or d.font; o = bpy.data.objects.new('t', d); me = bpy.data.meshes.new_from_object(o); cu.append((me, max(v.co.x for v in me.vertices) + size * .055))
    tot = sum(v for _, v in cu); p = -tot / 2
    for i, (me, adv) in enumerate(cu):
        if me: put(me, m, (s * x, y - s * p, z), t + i * .008, .08, off=(-s * .1, 0, .5), rot=(math.radians(90), 0, math.radians(-90 * s)), solid=False)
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
sph0 = bpy.data.meshes.new('s0'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=9, radius=.075); bm.to_mesh(sph0); bm.free()
am = [mat('a0', (.62, .66, .6), .8, emit=WARM, es=.03), mat('a1', (.03, .13, .12), .8, emit=WARM, es=.012), mat('a2', (.26, .05, .07), .8, emit=WARM, es=.012)]; ink = mat('ink', (.8, .78, .68), .5, emit=(1, .9, .74), es=.0); GLOW.append((ink, .55, .72, .1, None))
# left: a house, the salon, a house, the office block, a tower
facade(-1, 2.5, -4, 2, 5.6, WALL['deep'], [(-.2, .8, 0, 2.35)]); door(-1, 2.53, .3, PAINT[2])
wi = 2.74; z = 1.755
facade(-1, 2.5, 2, 8, 6.2, WALL['sage'], [(3.6, 6.4, .85, 2.66), (6.75, 7.75, 0, 2.35)] + [(q - .5, q + .5, 3.95, 5.45) for q in (3.2, 5., 6.8)]); board(0, -1, 2.5, 5., z, wi, .13, PAINT[0]); door(-1, 2.5, 7.25, PAINT[0], True); box((-2.44, 5., 2.86), (.12, 3.0, .26), PAINT[0], .5, .12, .012, off=(.6, 0, 0)); sign(-1, 2.372, 5., 2.79, 'Atelier Vela', .24, ink, .60); awning(-1, 2.5, 5., 3.06, 3.32, am[0], am[1]); lamp((-1.95, 5, 2.85), (.7, 2.4), 110, WARM, .78); lamp((-1.9, 5, 2.4), (.5, 2.4), 14, WARM, .78, (math.radians(180), 0, 0))
for i, q in enumerate((3.2, 5., 6.8)): window(-1, 2.52, q, 4.7, 1., 1.5, i != 1, draw=True)
facade(-1, 2.5, 8, 14, 8.2, WALL['cream'], [(8.6, 11.2, 0, 2.6), (12.3, 13.3, 0, 2.35)] + [(q - .5, q + .5, zz - .75, zz + .75) for q in (9., 11., 13.) for zz in (4.3, 6.8)]); shutter(-1, 2.52, 9.9, 2.6, 2.6); door(-1, 2.5, 12.8, PAINT[1])
for i, q in enumerate((9., 11., 13.)):
    for j, zz in enumerate((4.3, 6.8)): window(-1, 2.52, q, zz, 1., 1.5, (i + 2 * j) % 3 == 0, draw=j == 0)
OX = 3.0
facade(-1, OX, 14, 22, 15., WALL['stone'], [(15.9, 20.1, .5, 3.3)] + [(14.2 + q * 1.3, 15.2 + q * 1.3, zz, zz + 1.1) for q in range(6) for zz in [3.9 + 1.55 * k for k in range(7)]], 1.3, .775); board(2, -1, OX, 18., 1.9, 3.7, .16, WALL['metal'])
for q in range(6):
    for k in range(7): window(-1, OX + .02, 14.7 + q * 1.3, 4.45 + 1.55 * k, 1., 1.1, R.random() < .62, COOL if R.random() < .7 else WARM, 1.25, WALL['metal'], draw=k < 2 and q < 5, bars=False)
box((-2.35, 18, 3.5), (1.5, 4.6, .1), WALL['metal'], .56, .14, .02, off=(-.8, 0, .4)); EDGE.append(((-1.6, 15.7, 3.5), (-1.6, 20.3, 3.5))); lamp((-2.4, 18, 3.4), (1., 4.), 120, (.86, .95, 1), .84)
# right: a house, a shuttered shop, the warehouse, an hotel, a tower
facade(1, 2.5, -4, 2, 6., WALL['cream'], []); 
facade(1, 2.5, 2, 8, 7., WALL['sage'], [(2.5, 5.1, 0, 2.6), (6., 7., 0, 2.35)] + [(q - .5, q + .5, 3.95, 5.45) for q in (3.2, 5., 6.8)]); shutter(1, 2.52, 3.8, 2.6, 2.6); door(1, 2.5, 6.5, PAINT[1])
for i, q in enumerate((3.2, 5., 6.8)): window(1, 2.52, q, 4.7, 1., 1.5, i == 1, draw=True)
facade(1, 2.5, 8, 14.6, 9.6, WALL['brick'], [(9.55, 12.45, .85, 2.75), (12.75, 14.35, 0, 2.9)] + [(q - .75, q + .75, zz - .6, zz + .6) for q in (9.2, 11.3, 13.4) for zz in (4.6, 6.4, 8.2)], .5, .155 * 2); board(1, 1, 2.5, 11., 1.8, 2.8, .13, PAINT[1]); sign(1, 2.44, 11.2, 3.3, 'Maison Sable', .52, ink, .62); lamp((1.9, 11, 3.), (.7, 2.6), 110, WARM, .82)
gy = 13.55; box((2.72, gy, 1.45), (.05, 1.6, 2.9), glow(WARM, 1.5, .8, room=2.1), .4); rect(2.5, 12.75, 14.35, 0, 2.9); [box((2.52, gy, 2.85 - q * .12), (.03, 1.6, .108), steel, .5 + q * .006, .08, off=(0, 0, .5), proxy=None) for q in range(9)]; lamp((2.2, gy, 1.2), (1., 1.4), 26, WARM, .8, (0, math.radians(90), 0))
# behind the half-open door: the bakery's rack, tomorrow's loaves on it
loaf = bpy.data.meshes.new('loaf'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=9, radius=1); bmesh.ops.scale(bm, vec=(.05, .105, .052), verts=bm.verts); [setattr(f_, 'smooth', True) for f_ in bm.faces]; bm.to_mesh(loaf); bm.free(); crust = mat('crust', (.30, .135, .05), .6, vary=.35, bump=.2, scale=9.)
for q, dy in enumerate((-.62, 0, .62)): box((2.655, gy + dy, .9), (.035, .035, 1.8), dark, .46 + q * .006, .1, off=(0, 0, 1.))
for q in range(6):
    zz = .2 + q * .29; box((2.65, gy, zz), (.09, 1.3, .022), steel, .47 + q * .008, .1, .004, off=(0, 0, .9), proxy=None)
    for j in range(5):
        if (q * 5 + j * 3) % 11 != 4: put(loaf, crust, (2.64, gy - .5 + j * .25, zz + .055), .50 + q * .008 + j * .004, .09, off=(0, 0, .5), solid=False)
for i, q in enumerate((9.2, 11.3, 13.4)):
    for j, zz in enumerate((4.6, 6.4, 8.2)): window(1, 2.52, q, zz, 1.5, 1.2, (i + j) % 2 == 0, draw=j == 0)
for cx, cy, cz, ss, rr in ((2.05, 12.55, 0, (.5, .62, .34), .1), (2.07, 12.53, .34, (.5, .62, .34), -.08), (2.1, 14.75, 0, (.7, .8, .5), .2), (-2.1, 8.35, 0, (.45, .45, .45), .3), (-2.12, 8.4, .45, (.36, .36, .3), -.2)): crate(cx, cy, cz, ss, r=rr)
facade(1, OX, 14.6, 22, 13., WALL['deep'], [(16.2, 20.4, 0, 3.2)] + [(15. + q * 1.45, 16. + q * 1.45, zz, zz + 1.25) for q in range(5) for zz in [3.9 + 1.8 * k for k in range(5)]], 1.45, .9); box((3.1, 18.3, 1.6), (.05, 4.2, 3.2), glow(COOL, .85, .86, room=3.2), .5); rect(3., 16.2, 20.4, 0, 3.2); lamp((2.4, 18.3, 1.6), (2.6, 4.), 40, COOL, .86, (0, math.radians(90), 0))
for q in range(5): box((2.98, 16.2 + q * 1.05, 1.6), (.06, .06, 3.2), WALL['metal'], .52, off=(-.7, 0, 0))
# behind the office glass: a lobby after hours, its desk and its lamps still on
box((2.98, 18.3, 2.42), (.05, 4.2, .05), WALL['metal'], .53, off=(-.7, 0, 0)); box((2.98, 18.3, .07), (.07, 4.2, .14), WALL['metal'], .53, off=(-.7, 0, 0)); box((3.055, 18.0, .5), (.04, 1.5, 1.), dark, .54, .1, .01, off=(0, 0, .8)); box((3.05, 18.0, 1.02), (.05, 1.62, .05), wood, .55, .1, .01, off=(0, 0, .8))
for q, dy in enumerate((17.55, 18., 18.45)): box((3.055, dy, 2.62), (.012, .012, 1.1), dark, .56, .08, off=(0, 0, .6)); put(sph0, glow(WARM, 9, .88 + q * .01), (3.045, dy, 2.04), .56, .08, solid=False)
for dy, h_ in ((19.6, 1.05), (19.72, 1.35), (19.86, 1.2), (19.98, .9), (19.48, .8)): box((3.055, dy, h_ / 2 + .3), (.012, .07, h_), dark, .56, .1, rot=(math.radians((dy - 19.73) * -70), 0, 0), off=(0, 0, .6), proxy=None)
box((3.05, 19.73, .2), (.05, .34, .4), dark, .55, .1, .01, off=(0, 0, .6), proxy=None)
for q in range(5):
    for k in range(5): window(1, OX + .02, 15.5 + q * 1.45, 4.53 + 1.8 * k, 1., 1.25, R.random() < .6, WARM if R.random() < .6 else COOL, 1.3, WALL['metal'], draw=k < 2, bars=False)
for s, h, m in ((-1, 24., WALL['metal']), (1, 27., WALL['stone'])):
    ws = [(22.45 + q * 1.1, 23.1 + q * 1.1, zz, zz + .75) for q in range(4) for zz in [.9 + 1.2 * k for k in range(18)]]; facade(s, OX, 22, L, h, m, ws, 1.1, 1.2)
    for a0, a1, c0, c1 in ws: window(s, OX + .02, (a0 + a1) / 2, (c0 + c1) / 2, .65, .75, R.random() < .6, COOL if R.random() < .6 else WARM, 1.2, WALL['metal'], bars=False)
for y in (15.4, 21.2):
    for s in (-1, 1): box((s * 2.35, y, .4), (.14, .14, .8), WALL['metal'], .58, .1, .02, off=(0, 0, 1.2))

# ---------- string lights: the dots that stay dots ----------
wire = mat('wire', (.01, .012, .012), .6); sph = bpy.data.meshes.new('s'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=1); bm.to_mesh(sph); bm.free(); BULB = []
for k in range(5):
    y0 = 1.6 + k * 2.9; P = [Vector((-2.45 + 4.9 * q / 14, y0 + .4 * math.sin(k * 1.7), 4.05 + .1 * k - .72 * math.sin(math.pi * q / 14))) for q in range(15)]; tl = .60 + .16 * T(y0)
    for q, (p0, p1) in enumerate(zip(P, P[1:])):
        d = p1 - p0; me = cube((.009, .009, d.length), 0); put(me, wire, (p0 + p1) / 2, tl + q * .006, .04, rot=d.to_track_quat('Z', 'Y').to_euler(), grow=0., solid=False)
    for q, p0 in enumerate(P[1:-1]): bl = glow((1, .82, .6), 24, tl + .04 + q * .008, .04); o = put(sph, bl, p0 - Vector((0, 0, .05)), tl + .02 + q * .006, .04, grow=.33, solid=False); o.scale = (.034,) * 3; BULB.append((tuple(p0 - Vector((0, 0, .05))), tl + .03 + q * .006)); TRI.append(((.09, .001, .09), tuple(p0 - Vector((0, 0, .05))), (0, 0, 0)))
    lamp((0, y0, 3.3), (3.5, .4), 24, (1, .78, .5), tl + .08)
SC = {id(o): .034 for o, *_ in PIECES if o.data == sph}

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

def pose(f):
    t = clamp((f - 1) / (NA - 1)) * 1.02; v = path(f); cam.location = v[:3]; cam.rotation_euler = (math.radians(90 + v[4]), 0, math.radians(v[3])); y = v[1]; home = sm(clamp((y - YP - .4) / 5.6))      # home: the city turns back into the page
    for o, loc, off, q1, q0, t0, dur, gr in PIECES:
        u = clamp((t - t0) / dur); hid = u <= 0; 
        if o.hide_render != hid: o.hide_render = hid
        if hid or o.get('d') == u: continue
        o['d'] = u; e = 1 - (1 - u) ** 3; o.location = loc + off * (1 - e); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = q0.slerp(q1, e); s = (gr + (1 - gr) * e) * SC.get(id(o), 1); o.scale = (s, s, s)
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
    cd.dof.use_dof = f > NA * .8; cd.dof.focus_distance = 7; cd.dof.aperture_fstop = 5.6

# ---------- what the page needs to know ----------
data = {'frames': N, 'assemble': NA, 'w': RX, 'h': RY, 'ext': 'webp', 'baked': True, 'cam': [round(cam_y(f), 5) for f in range(1, N + 1)], 'path': [[round(v, 5) for v in path(f)] for f in range(1, N + 1)], 'stops': STOPS, 'phones': PHONES, 'on': [[round(on(i, f), 3) for f in range(1, N + 1)] for i in range(3)], 'tan': TN, 'boards': [b for _, b in sorted(BOARDS)], 'far': FAR, 'end': [im(p, cam_y(1))[:2] for p in ((-3, L, 9), (3, L, 9), (3, L, 0), (-3, L, 0))], 'strips': [[0, 0, 0]] * 4,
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
open(os.path.join(OUT, 'shape.bin'), 'wb').write(tri.tobytes()); print('pieces', len(PIECES), 'lights', len(LIGHTS), 'dots', len(DOT), 'triangles', len(tri) // 9, 'final frame for the phones', fin)
if len(nums) == 1: seq = nums
elif len(nums) >= 2: seq = list(range(nums[0], nums[1] + 1, nums[2] if len(nums) > 2 else 1))
elif Q == 'final': seq = [40, 110, STOPS[0], STOPS[1]] if TEST else sorted({*range(1, NA + 1), *range(NA + 3, NA + NW + 1, 3), *STOPS, PHONES, N})
else: seq = []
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
data['have'] = sorted(int(n[1:5]) for n in os.listdir(OUT) if n.startswith('f') and n.endswith('.webp')); json.dump(data, open(os.path.join(OUT, 'screens.json'), 'w')); print('DONE')
