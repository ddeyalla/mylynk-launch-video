"""Render previz frames from the three.js page with headless Chrome (Playwright).

usage:
  python3 render.py keyframes            # one frame per shot -> out/keys/S01.jpg ...
  python3 render.py frames [fps]         # full animatic frames -> out/frames/f_00001.jpg
  python3 render.py at 12.5 [name]       # single frame
  add --comp to composite the Blender renders from web/blender/ (writes out_v7/)
"""
import json, sys, subprocess, time, pathlib, socket
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).parent
WEB = ROOT / "web"
COMP = "--comp" in sys.argv
FILM = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--film=")), None)  # hero | cut30
OUT = ROOT / (f"out_v7_{FILM}" if FILM else "out_v7" if COMP else "out_v6")
LINES = ROOT / "audio" / "lines_v6.json"


def free_port():
    s = socket.socket(); s.bind(("127.0.0.1", 0)); p = s.getsockname()[1]; s.close(); return p


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "keyframes"
    port = free_port()
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1"], cwd=WEB,
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(0.8)
    try:
        with sync_playwright() as p:
            b = p.chromium.launch(channel="chrome", headless=True,
                                  args=["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"])
            pg = b.new_page(viewport={"width": 1280, "height": 720}, device_scale_factor=1)
            logs = []
            pg.on("console", lambda m: logs.append(f"{m.type}: {m.text}"))
            pg.on("pageerror", lambda e: logs.append(f"pageerror: {e}"))
            q = [k for k, on in (("burnin=1", "--burnin" in sys.argv), ("comp=1", COMP), (f"film={FILM}", FILM)) if on]
            for attempt in range(4):  # cold page loads occasionally stall; a reload fixes it
                try:
                    pg.goto(f"http://127.0.0.1:{port}/index.html" + ("?" + "&".join(q) if q else ""))
                    pg.wait_for_function("window.PREVIZ_READY === true", timeout=60000); break
                except Exception:
                    if attempt == 3: print("\n".join(logs)); raise
                    print("page load stalled, retrying", flush=True)
            if LINES.exists() and not FILM:
                durs = {l["id"]: l["duration"] / 1.2 for l in json.loads(LINES.read_text())}
                pg.evaluate("m => PREVIZ.setCueDur(m)", durs)
            meta = pg.evaluate("({total: PREVIZ.TOTAL, shots: PREVIZ.shots, cues: PREVIZ.CUES, sfx: PREVIZ.SFX})")
            OUT.mkdir(exist_ok=True)
            (OUT / "timeline.json").write_text(json.dumps(meta, indent=1))
            stage = pg.locator("#stage")

            def shot(t, path):
                pg.evaluate(f"PREVIZ.renderAt({t})")
                if COMP: pg.evaluate("Promise.all([...document.querySelectorAll('#comp img')].map((i) => i.decode().catch(() => {})))")
                stage.screenshot(path=str(path), type="jpeg", quality=90)

            if mode == "keyframes":
                d = OUT / "keys"; d.mkdir(parents=True, exist_ok=True)
                for s in meta["shots"]:
                    kf = s.get("key", 0.7)
                    t = s["start"] + s["dur"] * kf
                    shot(t, d / f"{s['id']}.jpg")
                print(f"{len(meta['shots'])} keyframes -> {d}  total {meta['total']:.2f}s")
            elif mode == "frames":
                fps = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else 24
                d = OUT / "frames"; d.mkdir(parents=True, exist_ok=True)
                for f in d.glob("*.jpg"): f.unlink()
                n = int(meta["total"] * fps)
                t0 = time.time()
                for i in range(n):
                    shot(i / fps, d / f"f_{i:05d}.jpg")
                    if i % 120 == 0: print(f"frame {i}/{n}  {time.time()-t0:.0f}s", flush=True)
                print(f"{n} frames @ {fps}fps -> {d}")
            elif mode == "at":
                t = float(sys.argv[2]); name = sys.argv[3] if len(sys.argv) > 3 and not sys.argv[3].startswith("--") else f"at_{t}"
                shot(t, OUT / f"{name}.jpg"); print(OUT / f"{name}.jpg")
            errs = [l for l in logs if "error" in l.lower()]
            if errs: print("\n".join(errs[:20]))
            b.close()
    finally:
        srv.terminate()


if __name__ == "__main__":
    main()
