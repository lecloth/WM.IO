"""Local test server for WM.IO v3: like `python -m http.server 8080`, but it tells the browser
never to keep old copies, so a reload always gets the newest files (ES modules included)."""
import http.server, socketserver, functools, os

class NoCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
                      '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.webp': 'image/webp'}
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

os.chdir(os.path.dirname(os.path.abspath(__file__)))
socketserver.TCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('', 8080), NoCache) as s:
    print('WM.IO v3 on http://localhost:8080  (no caching; Ctrl+C to stop)')
    s.serve_forever()
