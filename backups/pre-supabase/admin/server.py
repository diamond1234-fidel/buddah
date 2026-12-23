"""
Buddha the Plug: local server + admin.

Run from the site folder:      python admin/server.py
Then open the shop:             http://localhost:5173
And the admin:                  http://localhost:5173/admin/

It only listens on this computer (127.0.0.1), so nobody else on the
network or the internet can reach the admin. The admin folder is also
left out of the Vercel upload (.vercelignore), so the live site has no
admin page at all.
"""
import datetime
import functools
import http.server
import json
import os
import re
import shutil
import subprocess
from urllib.parse import urlsplit

PORT = 5173
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "js", "data.js")
PHOTOS = os.path.join(ROOT, "assets", "products")
BACKUPS = os.path.join(ROOT, "backups")
MAX_PHOTO = 8 * 1024 * 1024
MAX_DATA = 2 * 1024 * 1024
SAFE_NAME = re.compile(r"^[a-z0-9][a-z0-9_-]{0,80}\.(jpg|jpeg|png|webp)$")


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    # ---- helpers -------------------------------------------------------
    def _json(self, code, obj):
        body = json.dumps(obj).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _allowed(self):
        # Only the admin page on this machine may write. The custom header
        # can't be sent by another website without a CORS preflight, which
        # this server never approves.
        host = (self.headers.get("Host") or "").split(":")[0]
        return host in ("localhost", "127.0.0.1") and self.headers.get("X-Buddah-Admin") == "1"

    def _body(self, limit):
        n = int(self.headers.get("Content-Length") or 0)
        if n <= 0 or n > limit:
            return None
        return self.rfile.read(n)

    # ---- API -----------------------------------------------------------
    def do_GET(self):
        if self.path.startswith("/api/ping"):
            return self._json(200, {"ok": True})
        # clean addresses, like on Vercel: /iphones -> iphones.html, /p/iphone-13 -> p/iphone-13.html
        parts = urlsplit(self.path)
        last = parts.path.rsplit("/", 1)[-1]
        if last and "." not in last and os.path.isfile(os.path.join(ROOT, parts.path.lstrip("/") + ".html")):
            self.path = parts.path + ".html" + (("?" + parts.query) if parts.query else "")
        return super().do_GET()

    def _build(self):
        # rebuild the Google-ready pages (product pages, categories, sitemap)
        try:
            r = subprocess.run(["node", os.path.join("admin", "build.js")], cwd=ROOT, capture_output=True, text=True, timeout=120)
            if r.returncode == 0:
                return {"ok": True, "info": json.loads(r.stdout.strip().splitlines()[-1])}
            return {"ok": False, "error": (r.stderr or r.stdout).strip().splitlines()[-1][:300]}
        except FileNotFoundError:
            return {"ok": False, "error": "Node.js isn't installed, so product pages weren't rebuilt"}
        except Exception as e:  # noqa: BLE001
            return {"ok": False, "error": str(e)[:300]}

    def do_POST(self):
        if not self._allowed():
            return self._json(403, {"ok": False, "error": "Not allowed"})

        if self.path.startswith("/api/save-data"):
            body = self._body(MAX_DATA)
            if body is None:
                return self._json(400, {"ok": False, "error": "Empty or too large"})
            text = body.decode("utf-8")
            if "window.BUDDAH" not in text:
                return self._json(400, {"ok": False, "error": "That doesn't look like the product file"})
            os.makedirs(BACKUPS, exist_ok=True)
            stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
            backup = os.path.join(BACKUPS, f"data-{stamp}.js")
            # autosaves happen often, so they only keep a backup every 10 minutes
            auto = "auto=1" in self.path
            older = [os.path.join(BACKUPS, f) for f in os.listdir(BACKUPS) if f.startswith("data-")]
            recent = older and (datetime.datetime.now().timestamp() - max(os.path.getmtime(f) for f in older)) < 600
            if os.path.exists(DATA) and not (auto and recent):
                shutil.copy2(DATA, backup)
            else:
                backup = None
            tmp = DATA + ".tmp"
            with open(tmp, "w", encoding="utf-8", newline="\n") as f:
                f.write(text)
            os.replace(tmp, DATA)
            return self._json(200, {"ok": True, "backup": os.path.relpath(backup, ROOT).replace("\\", "/") if backup else None, "build": self._build()})

        if self.path.startswith("/api/photo"):
            from urllib.parse import urlparse, parse_qs
            name = (parse_qs(urlparse(self.path).query).get("name") or [""])[0].lower()
            if not SAFE_NAME.match(name):
                return self._json(400, {"ok": False, "error": "Bad file name"})
            body = self._body(MAX_PHOTO)
            if body is None:
                return self._json(400, {"ok": False, "error": "Photo missing or over 8 MB"})
            os.makedirs(PHOTOS, exist_ok=True)
            with open(os.path.join(PHOTOS, name), "wb") as f:
                f.write(body)
            return self._json(200, {"ok": True, "path": f"assets/products/{name}"})

        return self._json(404, {"ok": False, "error": "Unknown"})


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=ROOT)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    print(f"Shop:  http://localhost:{PORT}")
    print(f"Admin: http://localhost:{PORT}/admin/")
    print("Press Ctrl+C to stop.")
    server.serve_forever()
