"""Drive a local Chrome instance against disposable six-point calibration scenes."""
import json
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import urlopen

from serve import ROOT, ThreadingHTTPServer, handler
from test_splats import fixture
from manifest import build


def run():
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp)
        ply, camera = fixture(root)
        for name, route, start, end, budget in [("rail", "rail", 73.4, 73.6, 6),
                                               ("lite", "rail", 73.4, 73.6, 3),
                                               ("next", "rail", 73.55, 73.75, 6),
                                               ("road", "road", 79.9, 80.1, 6)]:
            subprocess.run([sys.executable, "tools/pack_splats.py", "--ply", ply, "--cameras", camera,
                            "--route", route, "--start-km", str(start), "--end-km", str(end),
                            "--limit", str(budget), "--out", root / name], cwd=ROOT, check=True)
        report = build(root)["sections"]
        assert len(report)==3 and len(report[0]["levels"])==2
        assert report[0]["next"]==report[1]["id"] and report[1]["next"] is None
        assert report[2]["previous"] is None and all(s["status"]=="preview" for s in report)
        with ThreadingHTTPServer(("127.0.0.1", 0), handler(root)) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            url = f"http://127.0.0.1:{server.server_port}"
            try:
                for suffix in ["/../README.md", "/.git/config", "/_sections/camera.json", "/_sections/../rail.splat"]:
                    try:
                        urlopen(url+suffix)
                    except HTTPError as err:
                        assert err.code == 404
                    else:
                        raise AssertionError("Unexpected data exposure")
                manifest = json.load(urlopen(url+"/_sections/manifest"))
                assert len(manifest["sections"]) == 3 and str(root) not in str(manifest)
                subprocess.run(["node", "tools/test_browser.cjs", url, str(root)], cwd=ROOT, check=True)
            finally:
                server.shutdown()


if __name__ == "__main__":
    run()
