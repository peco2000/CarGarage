"""Serve the app locally with stable paths and no stale development cache."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import argparse
import threading
import webbrowser

ROOT = Path(__file__).resolve().parents[2]

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if 'If-Modified-Since' in self.headers:
            del self.headers['If-Modified-Since']
        super().do_GET()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

class Server(ThreadingHTTPServer):
    request_queue_size = 128

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--open', action='store_true')
    args = parser.parse_args()
    handler = partial(Handler, directory=str(ROOT))
    try:
        server = Server(('127.0.0.1', args.port), handler)
    except OSError:
        if not args.open:
            raise
        server = Server(('127.0.0.1', 0), handler)
    url = f'http://localhost:{server.server_port}/cars/audi-a6-2013/atlas.html'
    print('Audi Garage:', url, flush=True)
    print('Dejá esta ventana abierta. Ctrl+C para detener la app.', flush=True)
    if args.open:
        threading.Timer(.5, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == '__main__':
    main()
