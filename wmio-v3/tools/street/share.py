"""Makes what the world sees outside the site: assets/share/share.jpg (the picture under a shared link: our headline painted on
the bakery's sign, in the real street) and the icons, cut from favicon.svg. Run it again after the street has been rendered anew,
or when the headline changes.
    pip install playwright pillow opencv-python          then:   python tools/street/share.py      (needs Chrome)"""
import asyncio, functools, http.server, io, json, math, os, re, threading
import cv2, numpy as np
from PIL import Image
from playwright.async_api import async_playwright
SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')); OUT = os.path.join(SITE, 'assets', 'share'); os.makedirs(OUT, exist_ok=True)
FRAME, SIGN, LEFT, WIDTH, MIDDLE = 191, 1, .045, .85, .53                      # which picture of the walk, which of its three signs, and what part of it is kept
read = lambda n: open(os.path.join(SITE, n), encoding='utf-8').read()

class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def log_message(self, *a): pass

PAPER = '''<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="css/fonts.css"><style>
body{margin:0;width:1920px;height:1200px;background:#fff;color:#0F2A2E;font-family:'Inter Tight';position:relative;-webkit-font-smoothing:antialiased}
h1{position:absolute;left:104px;top:72px;margin:0;font:500 238px/212px 'Inter Tight';letter-spacing:-.045em}
svg{position:absolute;left:108px;bottom:92px;height:96px;width:auto}svg [stroke-width]{stroke-width:7.5}p{position:absolute;right:108px;bottom:88px;margin:0;font:500 70px/84px 'Inter Tight';letter-spacing:-.02em}
</style><h1>Tell us<br>what’s broken.<br>We’ll build<br>the fix.</h1>LOGO<p>Websites, apps, social media</p>'''

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=SITE)); threading.Thread(target=srv.serve_forever, daemon=True).start(); at = f'http://127.0.0.1:{srv.server_port}/'
    logo = re.search(r'<a class="mark".*?(<svg.*?</svg>)', read('index.html'), re.S).group(1); mark = re.search(r'<path.*?/>', read('favicon.svg'), re.S).group(0)
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome'); pg = await b.new_page(viewport={'width': 1920, 'height': 1200}, device_scale_factor=2)
        await pg.route('**/paper.html', lambda r: r.fulfill(body=PAPER.replace('LOGO', logo), content_type='text/html')); await pg.goto(at + 'paper.html'); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(400)
        paper = cv2.imdecode(np.frombuffer(await pg.screenshot(), np.uint8), cv2.IMREAD_COLOR)
        async def icon(n, svg):
            q = await b.new_page(viewport={'width': n, 'height': n}); await q.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{n}px;height:{n}px}}</style>{svg}'); im = Image.open(io.BytesIO(await q.screenshot(omit_background=True))).convert('RGBA'); await q.close(); return im
        full = f'<svg viewBox="0 0 64 64"><rect width="64" height="64" fill="#0F2A2E"/>{mark}</svg>'                                    # phones round the corners themselves
        for n in (180, 192, 512): (await icon(n, full)).convert('RGB').save(os.path.join(OUT, f'icon-{n}.png'))
        ims = [await icon(n, read('favicon.svg')) for n in (48, 32, 16)]; ims[0].save(os.path.join(SITE, 'favicon.ico'), sizes=[(48, 48), (32, 32), (16, 16)], append_images=ims[1:]); await b.close()
    d = json.loads(read('assets/street/screens.json')); f = min(d['have'], key=lambda h: abs(h - FRAME)); im = cv2.imdecode(np.fromfile(os.path.join(SITE, 'assets', 'street', f'f{f:04d}.webp'), np.uint8), cv2.IMREAD_COLOR); H, W = im.shape[:2]
    x, y, z, yaw, pit = d['path'][f - 1]; tx, ty = d['tan']; a, q = math.radians(yaw), math.radians(pit)                               # the camera of that picture, to know where the sign is in it
    fw = np.array([-math.sin(a) * math.cos(q), math.cos(a) * math.cos(q), math.sin(q)]); rt = np.array([math.cos(a), math.sin(a), 0]); up = np.cross(rt, fw)
    def at_(P): v = np.array(P) - [x, y, z]; zc = v @ fw; return [(.5 + .5 * (v @ rt) / (zc * tx)) * W, (.5 - .5 * (v @ up) / (zc * ty)) * H]
    bx, by, bz, bw, bh, s = d['boards'][SIGN]; g = 1 if s < 0 else -1; quad = np.float32([at_([bx, by + i * g * bw / 2, bz + k * bh / 2]) for i, k in ((-1, 1), (1, 1), (1, -1), (-1, -1))])
    h, w = paper.shape[:2]; M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), quad * 2); ink = cv2.resize(cv2.warpPerspective(paper, M, (W * 2, H * 2), flags=cv2.INTER_AREA, borderValue=(255, 255, 255)), (W, H), interpolation=cv2.INTER_AREA)
    o = cv2.multiply(im, ink, scale=1 / 255); X, C = int(LEFT * W), int(WIDTH * W); R = int(C * 630 / 1200); Y = int(max(0, min(H - R, MIDDLE * H - R / 2)))
    ok, buf = cv2.imencode('.jpg', cv2.resize(o[Y:Y + R, X:X + C], (1200, 630), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 88]); buf.tofile(os.path.join(OUT, 'share.jpg')); print('share.jpg', len(buf) // 1024, 'KB, from picture', f)
asyncio.run(main())
