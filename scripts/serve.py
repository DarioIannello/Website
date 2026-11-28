#!/usr/bin/env python3
"""Serve the static checkout with its existing Netlify-style 200 route rewrites."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, routes, **kwargs):
        self.routes = routes
        super().__init__(*args, **kwargs)

    def translate_path(self, path):
        return super().translate_path(self.routes.get(urlsplit(path).path, path))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=3000)
    args = parser.parse_args()
    root = args.directory.resolve(strict=True)
    routes = {}
    for line in (root / "_redirects").read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        source, target, status = line.split()
        if status != "200" or not source.startswith("/") or not target.startswith("/"):
            raise ValueError(f"Unsupported route: {line}")
        if not (root / target.lstrip("/")).is_file():
            raise FileNotFoundError(target)
        routes[source] = target
    handler = partial(Handler, directory=str(root), routes=routes)
    with ThreadingHTTPServer((args.bind, args.port), handler) as server:
        print(f"Serving {root}, port {args.port}, {len(routes)} route rewrites", flush=True)
        server.serve_forever()

if __name__ == "__main__":
    main()
