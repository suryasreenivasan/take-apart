#!/usr/bin/env python3
"""Local server for Take Apart:  python serve.py [port]   then open http://127.0.0.1:8840/
Sends compressed files in one piece, as GitHub Pages does; some antivirus tools make the plain
`python -m http.server` very slow with large scripts."""
import functools, gzip, http.server, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TYPES = {".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".html": "text/html"}
_cache = {}

class Handler(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES, ".webp": "image/webp", ".mp3": "audio/mpeg"}
    def log_message(self, *a): pass
    def do_GET(self):
        path = Path(self.translate_path(self.path))
        if path.is_dir(): path /= "index.html"
        if path.suffix not in TYPES or not path.is_file() or "gzip" not in self.headers.get("Accept-Encoding", ""):
            return super().do_GET()
        stamp = path.stat().st_mtime_ns
        if _cache.get(path, (0,))[0] != stamp: _cache[path] = (stamp, gzip.compress(path.read_bytes(), 6))
        body = _cache[path][1]
        self.send_response(200)
        for k, v in {"Content-Type": TYPES[path.suffix] + "; charset=utf-8", "Content-Encoding": "gzip", "Content-Length": len(body), "Cache-Control": "no-cache"}.items():
            self.send_header(k, str(v))
        self.end_headers(); self.wfile.write(body)

class Server(http.server.ThreadingHTTPServer):
    daemon_threads = True; request_queue_size = 64
    def handle_error(self, request, client): pass  # a browser closing a connection early is not worth a stack trace

def make(port=0): return Server(("127.0.0.1", port), functools.partial(Handler, directory=str(ROOT)))

if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8840
    print(f"Take Apart is at http://127.0.0.1:{port}/  (Ctrl+C to stop)")
    try: make(port).serve_forever()
    except KeyboardInterrupt: pass
