"""Prints the three signs: board0-2.webp in assets/street, the paper you see on the walls from a distance.
Up close the page swaps them for the live signs, so run this again whenever a word on a sign changes, or the two won't match.
    pip install playwright pillow          then:   python tools/street/boards.py      (needs Chrome)"""
import asyncio, functools, http.server, io, os, threading
from PIL import Image
from playwright.async_api import async_playwright
SITE = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def log_message(self, *a): pass

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=SITE)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    html = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read(); a = html.index('<article class="pop d1"'); z = html.index('</article>', html.index('<article class="pop d3"')) + 10
    flat = ('<!DOCTYPE html><meta charset="utf-8"><link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/site.css"><style>body{margin:0}.pop{position:relative!important;visibility:visible!important}</style>'
            + html[a:z] + '<script type="module">' + ''.join(f'import{{initDemo{i}}}from"./js/demo{i}.js";initDemo{i}();' for i in (1, 2, 3)) + '</script>')
    async with async_playwright() as p:
        b = await p.chromium.launch(channel='chrome'); pg = await b.new_page(viewport={'width': 960, 'height': 1800}, device_scale_factor=2)
        await pg.route('**/flat.html', lambda r: r.fulfill(body=flat, content_type='text/html'))
        await pg.goto(f'http://127.0.0.1:{srv.server_port}/flat.html'); await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(1500)
        for i in range(3):
            im = Image.open(io.BytesIO(await pg.locator(f'.d{i + 1}').screenshot())).convert('RGB'); assert im.size == (1920, 1200), im.size
            im.save(os.path.join(SITE, 'assets', 'street', f'board{i}.webp'), quality=92, method=6); print(f'board{i}.webp printed')
        await b.close()
asyncio.run(main())
