"""Export the three.js office scene at time t as a GLB (+ camera json) for a Blender look-dev render.

usage: python3 tools/export_shot.py 34.8 S18   -> lookdev/S18.glb, lookdev/S18.json
"""
import base64, json, socket, subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
t, name = float(sys.argv[1]), sys.argv[2]
s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=ROOT / "web",
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True, args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        pg.goto(f"http://127.0.0.1:{port}/index.html")
        pg.wait_for_function("window.PREVIZ_READY === true", timeout=90000)
        r = pg.evaluate(f"PREVIZ.exportOffice({t})")
        out = ROOT / "lookdev"; out.mkdir(exist_ok=True)
        (out / f"{name}.glb").write_bytes(base64.b64decode(r["glb"]))
        (out / f"{name}.json").write_text(json.dumps(r["cam"], indent=1))
        pg.screenshot(path=str(out / f"{name}_threejs.jpg"), clip={"x": 0, "y": 0, "width": 1280, "height": 720})
        print(out / f"{name}.glb", len(r["glb"]) * 3 // 4, "bytes")
finally:
    srv.terminate()
