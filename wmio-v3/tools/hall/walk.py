"""WM.IO block 4: the hallway walk.
Run:  blender -b -P walk.py -- <outdir> <quality: preview|final> [frame_step]
Builds the hall, animates the walk and the line-to-material build, renders frames,
and writes screens.json (the 4 screen corners per frame, for the live web overlays)."""
import bpy, sys, math, json, os
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[-3:]
OUT = argv[0]; Q = argv[1]; STEP = int(argv[2]) if len(argv) > 2 else 1
PORT = len(argv) > 3 and argv[3] == 'portrait'
os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
if Q == 'final':
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for t in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = t; prefs.get_devices()
            for d in prefs.devices: d.use = True
            sc.cycles.device = 'GPU'; break
        except Exception: pass
    sc.cycles.samples = 160; sc.cycles.adaptive_threshold = 0.02
    sc.render.resolution_x, sc.render.resolution_y = (720, 1280) if PORT else (1600, 900)
    try: sc.cycles.denoiser = 'OPTIX'
    except Exception: pass
    sc.render.use_persistent_data = True
else:
    sc.cycles.device = 'CPU'; sc.cycles.samples = 10; sc.render.resolution_x, sc.render.resolution_y = (360, 640) if PORT else (640, 360)
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 3; sc.cycles.transmission_bounces = 0
sc.view_settings.view_transform = 'AgX'
try: sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception: pass
EXT = 'webp' if Q == 'final' else 'jpg'
sc.render.image_settings.file_format = 'WEBP' if Q == 'final' else 'JPEG'; sc.render.image_settings.quality = 80 if Q == 'final' else 90
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.03, 0.05, 0.052, 1)

N = 240
sc.frame_start, sc.frame_end = 1, N
sc['reveal'] = -3.0

def reveal_fac(nt, soft=1.5, noisy=True):
    """0 = still lines, 1 = built. The build line is not straight: a 3D noise breaks it up, so the room
    condenses out of grain, patch by patch, instead of being wiped on."""
    a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'VIEW_LAYER'; a.attribute_name = 'reveal'
    g = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(g.outputs['Position'], s.inputs[0])
    m = nt.nodes.new('ShaderNodeMath'); m.operation = 'SUBTRACT'
    nt.links.new(a.outputs['Fac'], m.inputs[0]); nt.links.new(s.outputs['Y'], m.inputs[1])
    src = m.outputs[0]
    if noisy:
        nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 1.6; nz.inputs['Detail'].default_value = 8.0
        nz.inputs['Roughness'].default_value = 0.65
        nt.links.new(g.outputs['Position'], nz.inputs['Vector'])
        fine = nt.nodes.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value = 38.0; fine.inputs['Detail'].default_value = 2.0
        nt.links.new(g.outputs['Position'], fine.inputs['Vector'])
        c1 = nt.nodes.new('ShaderNodeMath'); c1.operation = 'MULTIPLY_ADD'; c1.inputs[1].default_value = 6.0; c1.inputs[2].default_value = -3.0
        nt.links.new(nz.outputs['Fac'], c1.inputs[0])
        c2 = nt.nodes.new('ShaderNodeMath'); c2.operation = 'MULTIPLY_ADD'; c2.inputs[1].default_value = 1.6; c2.inputs[2].default_value = -0.8
        nt.links.new(fine.outputs['Fac'], c2.inputs[0])
        add1 = nt.nodes.new('ShaderNodeMath'); add1.operation = 'ADD'; nt.links.new(src, add1.inputs[0]); nt.links.new(c1.outputs[0], add1.inputs[1])
        add2 = nt.nodes.new('ShaderNodeMath'); add2.operation = 'ADD'; nt.links.new(add1.outputs[0], add2.inputs[0]); nt.links.new(c2.outputs[0], add2.inputs[1])
        src = add2.outputs[0]
    d = nt.nodes.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.use_clamp = True; d.inputs[1].default_value = soft
    nt.links.new(src, d.inputs[0]); return d.outputs[0]

def edge_glow(nt, fac):
    """the condensing edge: where a surface is half-built it sparkles faintly, like the dots fusing into it"""
    t = nt.nodes.new('ShaderNodeMath'); t.operation = 'MULTIPLY'; t.inputs[1].default_value = 2.0; nt.links.new(fac, t.inputs[0])
    u = nt.nodes.new('ShaderNodeMath'); u.operation = 'SUBTRACT'; u.inputs[1].default_value = 1.0; nt.links.new(t.outputs[0], u.inputs[0])
    v = nt.nodes.new('ShaderNodeMath'); v.operation = 'ABSOLUTE'; nt.links.new(u.outputs[0], v.inputs[0])
    w = nt.nodes.new('ShaderNodeMath'); w.operation = 'SUBTRACT'; w.inputs[0].default_value = 1.0; nt.links.new(v.outputs[0], w.inputs[1])
    p = nt.nodes.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 1.6; nt.links.new(w.outputs[0], p.inputs[0])
    g = nt.nodes.new('ShaderNodeNewGeometry'); vo = nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 22.0
    nt.links.new(g.outputs['Position'], vo.inputs['Vector'])
    sp = nt.nodes.new('ShaderNodeMath'); sp.operation = 'LESS_THAN'; sp.inputs[1].default_value = 0.16; nt.links.new(vo.outputs['Distance'], sp.inputs[0])
    k = nt.nodes.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; nt.links.new(p.outputs[0], k.inputs[0]); nt.links.new(sp.outputs[0], k.inputs[1])
    s2 = nt.nodes.new('ShaderNodeMath'); s2.operation = 'MULTIPLY'; s2.inputs[1].default_value = 16.0; nt.links.new(k.outputs[0], s2.inputs[0])
    e = nt.nodes.new('ShaderNodeEmission'); e.inputs['Color'].default_value = (0.9, 0.96, 0.94, 1); nt.links.new(s2.outputs[0], e.inputs['Strength'])
    return e.outputs[0]

def mat(name, col, rough, metal=0.0, emit=None, es=0.0, img=None, built=True, always=False):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
    b = nt.nodes['Principled BSDF']; o = nt.nodes['Material Output']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = es
    if img:
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(img)
        nt.links.new(t.outputs['Color'], b.inputs['Emission Color']); nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Emission Strength'].default_value = es; b.inputs['Roughness'].default_value = 0.12
    if always: return m
    # before it is built, a surface is pure black: only the dot lines show
    k = nt.nodes.new('ShaderNodeEmission'); k.inputs['Strength'].default_value = 0
    mx = nt.nodes.new('ShaderNodeMixShader'); fac = reveal_fac(nt, 2.2)
    nt.links.new(fac, mx.inputs[0]); nt.links.new(k.outputs[0], mx.inputs[1]); nt.links.new(b.outputs[0], mx.inputs[2])
    ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(mx.outputs[0], ad.inputs[0]); nt.links.new(edge_glow(nt, fac), ad.inputs[1])
    nt.links.new(ad.outputs[0], o.inputs['Surface']); return m

def box(name, loc, size, m):
    bpy.ops.mesh.primitive_cube_add(location=loc)
    o = bpy.context.object; o.name = name; o.scale = (size[0] / 2, size[1] / 2, size[2] / 2)
    o.data.materials.append(m); return o

L, Wd, Ht = 26.0, 5.0, 4.2
mw = mat('wall', (0.075, 0.15, 0.155), 0.45)
mf = mat('floor', (0.02, 0.034, 0.036), 0.12)
mc = mat('ceil', (0.03, 0.06, 0.063), 0.9)
mfr = mat('frame', (0.01, 0.012, 0.012), 0.35, 0.6)
box('floor', (0, L / 2 - 1, -0.05), (Wd, L + 2, 0.1), mf)
box('ceil', (0, L / 2 - 1, Ht + 0.05), (Wd, L + 2, 0.1), mc)
box('back', (0, -2.05, Ht / 2), (Wd, 0.1, Ht), mw)
box('wl', (-Wd / 2 - 0.1, L / 2 - 1, Ht / 2), (0.1, L + 2, Ht), mw)
box('wr', (Wd / 2 + 0.1, L / 2 - 1, Ht / 2), (0.1, L + 2, Ht), mw)
for side in (-1, 1):
    sl = box('slat', (side * (Wd / 2 - 0.02), -1.5, Ht / 2), (0.05, 0.05, Ht), mw)
    a = sl.modifiers.new('a', 'ARRAY'); a.count = int((L + 1) / 0.075); a.relative_offset_displace = (0, 1.5, 0)
# the end: no wall. The hall opens onto the dot field the site started with.
w.node_tree.nodes['Background'].inputs[0].default_value = (0.006, 0.024, 0.027, 1)
import bmesh as _b
from mathutils import Matrix as _M
_bm = _b.new()
for ix in range(-46, 47):
    for iz in range(-10, 34):
        _b.ops.create_icosphere(_bm, subdivisions=1, radius=0.022, matrix=_M.Translation((ix * 0.32, L + 7, iz * 0.32)))
_me = bpy.data.meshes.new('field'); _bm.to_mesh(_me); _bm.free()
_fo = bpy.data.objects.new('field', _me); sc.collection.objects.link(_fo)
_me.materials.append(mat('fd', (0, 0, 0), 0.5, emit=(0.35, 0.55, 0.55), es=1.6, always=True))

ys = [5.0, 11.0, 17.0]
screens = []
for i, y in enumerate(ys):
    side = -1 if i % 2 == 0 else 1
    x = side * (Wd / 2 - 0.1)
    box('fr%d' % i, (x, y, 1.75), (0.05, 2.12, 1.36), mfr)
    # the real screen, baked in: the demo exactly as it looks before anyone touches it (captured from the site)
    img = os.path.join(HERE, 'screen%d.png' % i)
    sm = mat('scr%d' % i, (0.004, 0.01, 0.011), 0.08, img=img, es=0.95) if os.path.exists(img) else mat('scr%d' % i, (0.004, 0.01, 0.011), 0.08, emit=(0.06, 0.13, 0.135), es=0.6)
    bpy.ops.mesh.primitive_plane_add(size=1, location=(x - side * 0.03, y, 1.75)); p = bpy.context.object
    p.name = 'screen%d' % i; p.scale = (2.0, 1.25, 1)
    p.rotation_euler = (math.radians(90), 0, math.radians(-90 * side)); p.data.materials.append(sm)
    screens.append(p)
    bpy.ops.object.light_add(type='SPOT', location=(x - side * 0.9, y, Ht - 0.15)); s = bpy.context.object
    s.data.energy = 380; s.data.spot_size = math.radians(55); s.data.spot_blend = 0.6
    s.data.shadow_soft_size = 0.05; s.data.color = (0.93, 0.97, 0.96); s.rotation_euler = (0, math.radians(-side * 27), 0)
bpy.ops.object.light_add(type='AREA', location=(0, L / 2, Ht - 0.05)); fa = bpy.context.object
fa.data.energy = 900; fa.data.shape = 'RECTANGLE'; fa.data.size = 1.2; fa.data.size_y = L; fa.data.color = (0.9, 0.97, 0.95)

# floor light strips: the two sides of the triangle from block 3, always on
ms = mat('strip', (1, 1, 1), 0.5, emit=(0.9, 0.96, 0.94), es=7, always=True)
for side in (-1, 1): box('strip', (side * (Wd / 2 - 0.12), L / 2 - 1, 0.015), (0.03, L, 0.03), ms)

# the drawing: the hall's edges as rows of dots, which fade as each part gets built
import bmesh
segs = []
IX, IY = Wd / 2 - 0.08, L - 0.04
for sx in (-1, 1): segs.append(((sx * IX, -1, Ht - 0.03), (sx * IX, IY, Ht - 0.03)))
for z in (0.04, Ht - 0.03): segs.append(((-IX, IY, z), (IX, IY, z)))
for sx in (-1, 1): segs.append(((sx * IX, IY, 0.04), (sx * IX, IY, Ht - 0.03)))
for i, y in enumerate(ys):
    side = -1 if i % 2 == 0 else 1; x = side * (Wd / 2 - 0.16)
    c = [(x, y - 1.06, 1.07), (x, y + 1.06, 1.07), (x, y + 1.06, 2.43), (x, y - 1.06, 2.43)]
    for k in range(4): segs.append((c[k], c[(k + 1) % 4]))
bm = bmesh.new()
for a, b in segs:
    a, b = Vector(a), Vector(b); n = max(2, int((b - a).length / 0.07))
    for k in range(n + 1):
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.012, matrix=__import__('mathutils').Matrix.Translation(a.lerp(b, k / n)))
me = bpy.data.meshes.new('dots'); bm.to_mesh(me); bm.free()
do = bpy.data.objects.new('dots', me); sc.collection.objects.link(do)
md = bpy.data.materials.new('dots'); md.use_nodes = True; nt = md.node_tree
em = nt.nodes.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (0.9, 0.95, 0.93, 1)
inv = nt.nodes.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
nt.links.new(reveal_fac(nt, 3.0, False), inv.inputs[1])
mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 6.0
nt.links.new(inv.outputs[0], mul.inputs[0]); nt.links.new(mul.outputs[0], em.inputs['Strength'])
tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader')
nt.links.new(inv.outputs[0], mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(em.outputs[0], mx.inputs[2])
nt.links.new(mx.outputs[0], nt.nodes['Material Output'].inputs['Surface']); me.materials.append(md)

# camera walk
bpy.ops.object.camera_add(location=(0, -1.2, 1.6), rotation=(math.radians(88), 0, 0))
cam = bpy.context.object; cam.data.lens = 16 if PORT else 24; sc.camera = cam
cam.data.dof.use_dof = True; cam.data.dof.aperture_fstop = 2.8
def ease(t): return t * t * (3 - 2 * t)
Y0, Y1 = -1.2, L + 1.5
for f in range(1, N + 1):
    t = (f - 1) / (N - 1)
    walk = ease(min(1, max(0, (t - 0.18) / 0.74)))             # stand still while the hall builds, then walk
    y = Y0 + (Y1 - Y0) * walk
    cam.location = (0, y, 1.6); cam.keyframe_insert('location', frame=f)
    cam.data.dof.focus_distance = 6.0; cam.data.dof.keyframe_insert('focus_distance', frame=f)
    build = ease(min(1, t / 0.3))                               # the build line runs ahead of you
    sc['reveal'] = y + 2 + 30 * build; sc.keyframe_insert('["reveal"]', frame=f)

# screen corners per frame, for the live web overlays (normalised 0..1, y from top)
data = {'frames': N, 'w': sc.render.resolution_x, 'h': sc.render.resolution_y, 'screens': [[] for _ in screens]}
for f in range(1, N + 1):
    sc.frame_set(f)
    for i, p in enumerate(screens):
        corners = [p.matrix_world @ Vector(c) for c in ((-0.5, -0.5, 0), (0.5, -0.5, 0), (0.5, 0.5, 0), (-0.5, 0.5, 0))]
        pts = []
        for c in corners:
            v = world_to_camera_view(sc, cam, c); pts += [round(v.x, 5), round(1 - v.y, 5), round(v.z, 3)]
        data['screens'][i].append(pts)
sc.frame_set(1)
tri = []
for p in ((-(Wd / 2 - 0.12), -1.0, 0.03), ((Wd / 2 - 0.12), -1.0, 0.03), (-(Wd / 2 - 0.12), L - 0.05, 0.03), ((Wd / 2 - 0.12), L - 0.05, 0.03)):
    v = world_to_camera_view(sc, cam, Vector(p)); tri.append([round(v.x, 5), round(1 - v.y, 5), round(v.z, 3)])
data['strips'] = tri
endr = []
for p in ((-Wd / 2, L, Ht), (Wd / 2, L, Ht), (Wd / 2, L, 0), (-Wd / 2, L, 0)):
    v = world_to_camera_view(sc, cam, Vector(p)); endr.append([round(v.x, 5), round(1 - v.y, 5)])
data['end'] = endr
json.dump(data, open(os.path.join(OUT, 'screens.json'), 'w'))

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'hall.blend'))
# the phones' reflections: a 360-degree light map of the hall where the finale happens (wide pass only)
if not PORT and os.environ.get('ENV', '1') == '1':
    envp = os.path.join(OUT, 'hall_env.hdr')
    if not os.path.exists(envp):
        sc.frame_set(min(N, 205))
        bpy.ops.object.camera_add(location=(0, L - 6, 1.35), rotation=(math.radians(90), 0, 0)); ec = bpy.context.object
        ec.data.type = 'PANO'
        try: ec.data.panorama_type = 'EQUIRECTANGULAR'
        except Exception: ec.data.cycles.panorama_type = 'EQUIRECTANGULAR'
        keep = (sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples, sc.render.image_settings.file_format)
        sc.camera = ec; sc.render.resolution_x, sc.render.resolution_y = (2048, 1024) if Q == 'final' else (512, 256)
        sc.cycles.samples = 512 if Q == 'final' else 24
        sc.render.image_settings.file_format = 'HDR'; sc.render.filepath = envp
        keep_q = sc.render.image_settings.quality
        bpy.ops.render.render(write_still=True)
        sc.camera, sc.render.resolution_x, sc.render.resolution_y, sc.cycles.samples, sc.render.image_settings.file_format = keep
        sc.render.image_settings.quality = keep_q
for f in range(1, N + 1, STEP):
    if os.path.exists(os.path.join(OUT, 'f%04d.%s' % (f, EXT))): continue
    sc.frame_set(f); sc.render.filepath = os.path.join(OUT, 'f%04d.%s' % (f, EXT))
    bpy.ops.render.render(write_still=True)
# tell the site which frames exist, their format, and that the screens are baked into the walls
data['have'] = sorted(int(n[1:5]) for n in os.listdir(OUT) if n.startswith('f') and n.endswith('.' + EXT))
data['ext'] = EXT; data['baked'] = any(os.path.exists(os.path.join(HERE, 'screen%d.png' % i)) for i in range(3))
json.dump(data, open(os.path.join(OUT, 'screens.json'), 'w'))
print('ALL DONE')
