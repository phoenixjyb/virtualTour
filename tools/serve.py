"""Serve only the tour and explicitly indexed previews on loopback."""
import argparse
import json
import re
import shutil
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
TYPES = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp"}


def index(library):
    models, sections = {}, {}
    if library:
        library = library.resolve(strict=True)
        if ROOT in (library, *library.parents) or not library.is_dir():
            raise ValueError("Choose a private preview directory outside the repository")
        for p in sorted(library.rglob("*.splat")):
            config = p.with_suffix(".json")
            if not config.is_file():
                continue
            if any(q.is_symlink() or library not in q.resolve().parents for q in (p, config)):
                raise ValueError("Preview links outside the library are forbidden")
            if config.stat().st_size > 12000000 or p.stat().st_size > 48000000:
                raise ValueError("Preview exceeds player limit")
            spec = json.loads(config.read_text(encoding="utf8"))
            count = spec["count"]
            if (spec["file"] != p.name or spec["version"] != 1 or type(count) is not int
                    or not 1 <= count <= 1500000 or count * 32 != p.stat().st_size):
                raise ValueError("Invalid model pair")
            uid = f"m{len(models)}"
            models[uid] = p
            key = tuple(spec[k] for k in ("route", "view", "startKm", "endKm"))
            camera = {k: spec[k] for k in ("version", "route", "view", "startKm", "endKm", "seconds", "frames")}
            if key not in sections:
                sections[key] = dict(id=uid, camera=dict(camera, file=uid+".splat"), levels=[])
            item = sections[key]
            if any(item["camera"][k] != v for k, v in camera.items()):
                raise ValueError("LOD variants must share a camera and duration")
            if any(l["count"] == count for l in item["levels"]):
                raise ValueError("Ambiguous duplicate level for a section")
            item["levels"].append(dict(id=uid, count=count, bytes=count*32))
            item["levels"].sort(key=lambda row: row["count"])
    manifest = json.dumps(dict(version=1, sections=list(sections.values())),
                          separators=(",", ":"), allow_nan=False).encode()
    if len(manifest) > 32000000:
        raise ValueError("Limit the preview selection to 32 MB of metadata")
    return manifest, models


def handler(library):
    manifest, models = index(library)

    class Tour(BaseHTTPRequestHandler):
        def do_GET(self):
            port = self.server.server_port
            if self.headers.get("Host") not in (f"127.0.0.1:{port}", f"localhost:{port}"):
                return self.send_error(403)
            route = urlsplit(self.path).path
            if route == "/_sections/manifest":
                self.headers_for("application/json", len(manifest))
                return self.wfile.write(manifest)
            if route.startswith("/_sections/"):
                path = models.get(route[len("/_sections/"):])
                mime = "application/octet-stream"
                if not path or library.resolve() not in path.resolve().parents:
                    return self.send_error(404)
            else:
                if route == "/":
                    route = "/index.html"
                if not re.fullmatch(r"/[a-zA-Z0-9_-]+\.(html|css|js|webp)", route):
                    return self.send_error(404)
                path = DIST / route[1:]
                mime = TYPES[path.suffix]
            if path.is_symlink() or not path.is_file():
                return self.send_error(404)
            self.headers_for(mime, path.stat().st_size)
            try:
                with path.open("rb") as stream:
                    shutil.copyfileobj(stream, self.wfile)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def headers_for(self, mime, size):
            self.send_response(200)
            self.send_header("Content-Type", mime)
            self.send_header("Content-Length", str(size))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Cross-Origin-Resource-Policy", "same-origin")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
    return Tour


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--library", type=Path)
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler(args.library)) as server:
        print(f"http://127.0.0.1:{server.server_port}/?library=1", flush=True)
        server.serve_forever()
