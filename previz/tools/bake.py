"""Bake previz shots to animated glTF for Blender: web/blender/bake/<name>.glb + .json (+ whiteboard frames).

usage: python3 tools/bake.py            # every shot with 3D content
       python3 tools/bake.py S18 S03    # some shots
"""
import base64, json, socket, subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "web" / "blender" / "bake"
SKIP = {"S08", "S19", "S20"}  # void (instanced papers: stays WebGL) and pure UI shots

s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=ROOT / "web",
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True, args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": 1280, "height": 720})
        logs = []; pg.on("console", lambda m: logs.append(m.text)); pg.on("pageerror", lambda e: logs.append(str(e)))
        for attempt in range(3):  # cold page loads occasionally stall; a reload fixes it
            try:
                pg.goto(f"http://127.0.0.1:{port}/index.html"); pg.wait_for_function("window.PREVIZ_READY === true", timeout=90000); break
            except Exception:
                if attempt == 2: raise
                print("page load stalled, retrying", flush=True)
        pg.evaluate("async () => { window.BAKE = await import('./src/bake.js'); }")
        ids = sys.argv[1:] or [s["id"] for s in pg.evaluate("PREVIZ.shots") if s["id"] not in SKIP]
        OUT.mkdir(parents=True, exist_ok=True)
        for sid in ids:
            t0 = time.time()
            for item in pg.evaluate(f"BAKE.bakeShot('{sid}')"):
                n = item["name"]
                (OUT / f"{n}.glb").write_bytes(base64.b64decode(item["glb"]))
                meta = item["meta"]
                if item.get("board"):
                    bd = OUT / f"{n}_board"; bd.mkdir(exist_ok=True); seq, last = [], None
                    for f, d in zip(meta["frames"], item["board"]):
                        if d: last = bd / f"b_{f:05d}.jpg"; last.write_bytes(base64.b64decode(d.split(",", 1)[1]))
                        seq.append(str(last.relative_to(OUT)))
                    meta["board"] = seq
                    # glTF stores textures flipped vertically; match that for the swapped-in frames
                    subprocess.run(["sips", "-f", "vertical", *map(str, bd.glob("*.jpg"))], check=True, stdout=subprocess.DEVNULL)
                (OUT / f"{n}.json").write_text(json.dumps(meta))
                print(f"{n:24s} {len(meta['frames']):3d} frames  {len(item['glb']) * 3 // 4 // 1024} KB", flush=True)
            print(f"  {sid} baked in {time.time() - t0:.1f}s", flush=True)
        # manifest for comp mode: [first, last+1] global frame of every bake
        man = {j.stem: [json.loads(j.read_text())["frames"][0], json.loads(j.read_text())["frames"][-1] + 1] for j in OUT.glob("*.json")}
        (OUT.parent / "manifest.json").write_text(json.dumps(man))
        errs = [l for l in logs if "rror" in l]
        if errs: print("\n".join(errs[:10]))
finally:
    srv.terminate()
