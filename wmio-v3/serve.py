"""Local test server for WM.IO v3: like `python -m http.server 8080`, but it tells the browser
never to keep old copies, so a reload always gets the newest files (ES modules included)."""
import http.server, socketserver, functools, os, json, time, datetime

class NoCache(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
                      '.glb': 'model/gltf-binary', '.hdr': 'application/octet-stream', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json'}
    hits = {}
    def do_POST(self):
        # local stand-in for the live backend: /api/lead takes a project message, checks it, prints it, saves it
        if self.path != '/api/lead': return self.send_error(404)
        ip = self.client_address[0]; now = time.time()
        NoCache.hits[ip] = [t for t in NoCache.hits.get(ip, []) if now - t < 600] + [now]
        def reply(code, body): b = json.dumps(body).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        try:
            n = int(self.headers.get('Content-Length', 0))
            if n > 20000: return reply(413, {'ok': False})
            lead = json.loads(self.rfile.read(n) or b'{}')
        except Exception: return reply(400, {'ok': False})
        if len(NoCache.hits[ip]) > 5: return reply(429, {'ok': False})          # more than 5 in 10 minutes from one place
        story, contact = str(lead.get('story', '')).strip(), str(lead.get('contact', '')).strip()
        if lead.get('company') or (lead.get('elapsed', 99999) < 2500):      # the hidden trap was filled, or sent inhumanly fast
            return reply(200, {'ok': True})                                    # bots get a quiet "thanks" and nothing is kept
        if len(story) < 3 or len(story) > 3000 or len(contact) < 5 or len(contact) > 120: return reply(400, {'ok': False})
        keep = {k: lead.get(k) for k in ('name', 'city', 'contact', 'contactType', 'services', 'when', 'blueprint', 'story', 'lang')}
        keep['received'] = datetime.datetime.now().isoformat(timespec='seconds')
        os.makedirs('_incoming', exist_ok=True)
        with open(os.path.join('_incoming', 'leads.jsonl'), 'a', encoding='utf-8') as f: f.write(json.dumps(keep, ensure_ascii=False) + '\n')
        print('\n=== NEW PROJECT', keep['received'], '===')
        print(f"  {keep.get('name') or 'Someone'} · {keep.get('city') or '-'} · {keep.get('contactType')}: {keep.get('contact')}")
        print(f"  touches: {', '.join(keep.get('services') or []) or '-'} · when: {keep.get('when') or '-'} · blueprint: {'yes' if keep.get('blueprint') else 'no'}")
        print('  ' + story.replace('\n', '\n  ') + '\n')
        return reply(200, {'ok': True})
    def send_error(self, code, message=None, explain=None):
        # an address that doesn't exist gets our own page, as on the live site
        if code != 404 or self.command not in ('GET', 'HEAD') or not os.path.exists('404.html') or 'text/html' not in self.headers.get('Accept', ''): return super().send_error(code, message, explain)
        b = open('404.html', 'rb').read(); self.send_response(404); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(b))); self.end_headers()
        if self.command == 'GET': self.wfile.write(b)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Expires', '0')
        super().end_headers()

os.chdir(os.path.dirname(os.path.abspath(__file__)))
socketserver.TCPServer.allow_reuse_address = True
socketserver.ThreadingTCPServer.request_queue_size = 128   # the page asks for dozens of files at once; Python's default queue of 5 refuses some
with socketserver.ThreadingTCPServer(('', 8080), NoCache) as s:
    print('WM.IO v3 on http://localhost:8080  (no caching; Ctrl+C to stop)')
    s.serve_forever()
