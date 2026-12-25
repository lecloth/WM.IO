"""The street for upright phones: the middle strip of every picture, at full sharpness, into assets/street-phone.
Held upright, a phone never shows the rest, so it doesn't have to download it. render.ps1 runs this by itself after a render.
By hand:  blender -b --factory-startup -P tools/street/phone.py        (or: pip install bpy numpy   and   python tools/street/phone.py)
It cuts from the big originals of the render (_incoming/street-master) when they're on this PC, otherwise from the site's own pictures."""
import bpy, numpy as np, os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.abspath(os.path.join(HERE, '..', '..'))
WIDE = 1280                                                                   # SLIM.w in js/hall.js says the same
WEB, BIG, OUT = os.path.join(SITE, 'assets', 'street'), os.path.join(SITE, '_incoming', 'street-master'), os.path.join(SITE, 'assets', 'street-phone')
data = json.load(open(os.path.join(WEB, 'screens.json'))); W, H = data['w'], data['h']; names = ['f%04d.webp' % f for f in data['have']]
src = BIG if all(os.path.exists(os.path.join(BIG, n)) for n in names) else WEB; q = 80 if src == BIG else 86      # from the originals: the same quality as the site's; from a picture that was already saved once: a little more careful
os.makedirs(OUT, exist_ok=True); [os.remove(os.path.join(OUT, n)) for n in os.listdir(OUT) if n.endswith('.webp')]
x0 = (W - WIDE) // 2; px = np.empty(W * H * 4, 'f'); total = 0; new = bpy.data.images.new('strip', WIDE, H); new.file_format = 'WEBP'
for n in names:
    im = bpy.data.images.load(os.path.join(src, n)); assert tuple(im.size) == (W, H), (n, tuple(im.size)); im.pixels.foreach_get(px); bpy.data.images.remove(im)
    new.pixels.foreach_set(px.reshape(H, W, 4)[:, x0:x0 + WIDE].ravel()); new.update(); fp = os.path.join(OUT, n); new.save(filepath=fp, quality=q); total += os.path.getsize(fp)
print('DONE  strips for phones: %d pictures, %.1f MB, from %s' % (len(names), total / 1048576, 'the originals' if src == BIG else "the site's own pictures"))
