"""Build the Pages exhibition with the same frontend as the live server."""
import os
import sys
import shutil
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
out = root / "preview-dist"
out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(SESSION_SECRET=os.urandom(32).hex(), HOST_PASSWORD=os.urandom(16).hex(),
                      ROOM_CODE=os.urandom(8).hex(), HTTPS_ONLY="0", DB_PATH=tmp+"/test.db")
    from app import app, render_template
    with app.test_request_context():
        for name in ("host", "index"):
            page = render_template("index.html", host=name == "host", demo=True)
            (out / f"{name}.html").write_text(page, encoding="utf-8")

shutil.copytree(root/"static", out/"static", dirs_exist_ok=True)
shutil.copyfile(root/"scripts/preview_mock.js", out/"preview_mock.js")
(out/".nojekyll").touch()
(out/"README.txt").write_text("Open index.html or host.html. Retain the static directory. Local simulation only.", encoding="utf-8")
