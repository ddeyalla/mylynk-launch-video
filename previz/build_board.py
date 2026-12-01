"""Build the storyboard sheet (out/board/index.html) from out/timeline.json + out/keys/*.jpg.

usage: python3 build_board.py   (run after render.py keyframes and the animatic assemble)
"""
import json, html, pathlib, shutil

ROOT = pathlib.Path(__file__).parent
OUT = ROOT / "out_v6"
BOARD = OUT / "board"
BOARD.mkdir(exist_ok=True)
(BOARD / "keys").mkdir(exist_ok=True)

meta = json.loads((OUT / "timeline.json").read_text())
for k in (OUT / "keys").glob("S*.jpg"):
    shutil.copy(k, BOARD / "keys" / k.name)
has_video = (OUT / "mylynk_previz_v6_animatic.mp4").exists()
if has_video:
    shutil.copy(OUT / "mylynk_previz_v6_animatic.mp4", BOARD / "animatic.mp4")

e = html.escape
tc = lambda t: f"{int(t // 60)}:{t % 60:05.2f}"
cues_by_shot = {}
for c in meta["cues"]:
    cues_by_shot.setdefault(c["shot"], []).append(c)

beats, order = {}, []
for s in meta["shots"]:
    if s["beat"] not in beats:
        beats[s["beat"]] = []; order.append(s["beat"])
    beats[s["beat"]].append(s)

sections = []
for b in order:
    shots = beats[b]
    num, _, name = b.partition(" · ")
    span = f"{tc(shots[0]['start'])} – {tc(shots[-1]['end'])}"
    panels = []
    for s in shots:
        vo = "".join(
            f'<p class="vo"><span class="who">{e(c["who"])}</span>{e(c["text"])}</p>'
            for c in cues_by_shot.get(s["id"], [])
        ) or '<p class="vo none">No dialogue</p>'
        panels.append(f"""
      <article class="panel" id="{s['id']}">
        <button class="thumb" data-t="{s['start']:.3f}" aria-label="Play animatic from {s['id']}">
          <img src="keys/{s['id']}.jpg" alt="{e(s['id'])}: {e(s['action'])}" loading="lazy" width="1280" height="720">
          <span class="dur">{s['dur']:.1f}s</span>
        </button>
        <header class="ph"><span class="sid">{s['id']}</span><span class="tc">{tc(s['start'])}</span></header>
        <h3>{e(s['title'])}</h3>
        <dl>
          <div><dt>Frame</dt><dd>{e(s['framing'])}</dd></div>
          <div><dt>Action</dt><dd>{e(s['action'])}</dd></div>
        </dl>
        {vo}
        <p class="method">{e(s['method'])}</p>
      </article>""")
    sections.append(f"""
  <section class="beat">
    <div class="bh"><span class="bn">Beat {e(num)}</span><h2>{e(name)}</h2><span class="bs">{span} · {len(shots)} shots</span></div>
    <div class="grid">{''.join(panels)}</div>
  </section>""")

total = meta["total"]
video = f"""
    <video id="vid" src="animatic.mp4" poster="keys/S01.jpg" controls playsinline preload="metadata"></video>""" if has_video else ""

page = f"""<title>Mylynk Launch Storyboard</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@500&family=Source+Serif+4:ital,opsz,wght@0,8..60,600;1,8..60,500&display=swap" rel="stylesheet">
<style>
  /* Layout: a cutting-room board — film strip of beats, each a row of 16:9 panels with slate notes under them. Single dark look on purpose (screening room). */
  :root {{
    --bg:#131311; --panel:#1a1a18; --line:#2c2c29; --ink:#EDEAE1; --mut:#8f8b82; --acc:#6E9BFF;
    --serif:'Source Serif 4', Georgia, serif; --sans:Inter, system-ui, sans-serif; --mono:'JetBrains Mono', ui-monospace, Menlo, monospace;
    color-scheme: dark;
  }}
  body {{ background:var(--bg); color:var(--ink); font:400 14px/1.5 var(--sans); }}
  .wrap {{ max-width:1320px; margin:0 auto; padding-block:40px 80px; padding-left:max(16px, env(safe-area-inset-left, 0px)); padding-right:max(16px, env(safe-area-inset-right, 0px)); display:flex; flex-direction:column; gap:56px; }}
  .top {{ display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1.6fr); gap:40px; align-items:end; }}
  .eyebrow {{ font:500 12px var(--mono); color:var(--acc); letter-spacing:.08em; text-transform:uppercase; }}
  h1 {{ font:600 clamp(34px,5vw,56px)/1.02 var(--serif); letter-spacing:-.02em; margin:10px 0 16px; text-wrap:balance; }}
  h1 em {{ font-style:italic; font-weight:500; color:var(--acc); }}
  .lede {{ color:var(--mut); max-width:46ch; margin:0 0 20px; }}
  .stats {{ display:flex; flex-wrap:wrap; gap:8px 28px; font:500 12px var(--mono); color:var(--mut); }}
  .stats b {{ display:block; font:600 20px var(--sans); color:var(--ink); font-variant-numeric:tabular-nums; }}
  video {{ width:100%; aspect-ratio:16/9; max-width:100%; background:#000; border-radius:10px; border:1px solid var(--line); display:block; }}
  .note {{ border:1px solid var(--line); border-radius:10px; padding:18px 20px; display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:18px 32px; }}
  .note h4 {{ margin:0 0 6px; font:600 12px var(--sans); letter-spacing:.06em; text-transform:uppercase; color:var(--mut); }}
  .note p {{ margin:0; color:var(--ink); }}
  .beat {{ display:flex; flex-direction:column; gap:18px; }}
  .bh {{ display:flex; flex-wrap:wrap; align-items:baseline; gap:6px 16px; border-bottom:1px solid var(--line); padding-bottom:10px; }}
  .bn {{ font:500 12px var(--mono); color:var(--acc); letter-spacing:.06em; text-transform:uppercase; }}
  .bh h2 {{ margin:0; font:500 italic 26px var(--serif); }}
  .bs {{ margin-left:auto; font:500 12px var(--mono); color:var(--mut); font-variant-numeric:tabular-nums; }}
  .grid {{ display:grid; grid-template-columns:repeat(auto-fill,minmax(290px,1fr)); gap:28px 22px; }}
  .panel {{ min-width:0; display:flex; flex-direction:column; gap:6px; }}
  .thumb {{ position:relative; padding:0; border:1px solid var(--line); border-radius:6px; overflow:hidden; background:#000; cursor:pointer; aspect-ratio:16/9; max-width:100%; }}
  .thumb img {{ width:100%; height:100%; object-fit:cover; display:block; transition:transform .25s ease; }}
  .thumb:hover img {{ transform:scale(1.02); }}
  .thumb:focus-visible {{ outline:2px solid var(--acc); outline-offset:2px; }}
  .dur {{ position:absolute; right:6px; bottom:6px; font:500 11px var(--mono); background:rgba(0,0,0,.7); color:#fff; padding:2px 6px; border-radius:3px; }}
  .ph {{ display:flex; justify-content:space-between; font:500 12px var(--mono); color:var(--mut); margin-top:4px; font-variant-numeric:tabular-nums; }}
  .sid {{ color:var(--ink); }}
  .panel h3 {{ margin:0; font:600 15px/1.3 var(--sans); }}
  dl {{ margin:0; display:flex; flex-direction:column; gap:2px; }}
  dl div {{ display:grid; grid-template-columns:52px minmax(0,1fr); gap:8px; }}
  dt {{ font:500 11px var(--mono); color:var(--mut); text-transform:uppercase; padding-top:2px; }}
  dd {{ margin:0; color:#cfcbc2; }}
  .vo {{ margin:4px 0 0; padding-left:10px; border-left:2px solid var(--acc); font:500 italic 15px/1.4 var(--serif); }}
  .vo .who {{ display:block; font:500 10px var(--mono); font-style:normal; color:var(--acc); letter-spacing:.06em; }}
  .vo.none {{ border-left-color:var(--line); color:var(--mut); font-size:13px; }}
  .method {{ margin:2px 0 0; font:500 11px var(--mono); color:var(--mut); }}
  @media (max-width:860px) {{ .top {{ grid-template-columns:minmax(0,1fr); }} .bs {{ margin-left:0; }} }}
  @media (prefers-reduced-motion:reduce) {{ .thumb img {{ transition:none; }} }}
</style>
<div class="wrap">
  <div class="top">
    <div>
      <div class="eyebrow">mylynk.ai · launch film · previz v4 · script v6</div>
      <h1>Things you hear <em>after you raise</em></h1>
      <p class="lede">Storyboard and animatic for script v6: OSlash’s structure, Prism only as a tone reference. Every frame is rendered from code in three.js with rigged human models, and every voice is a local text-to-speech model. Click any panel to play the animatic from that shot.</p>
      <div class="stats">
        <span><b>{len(meta['shots'])}</b>shots</span>
        <span><b>{len(order)}</b>beats</span>
        <span><b>{total:.1f}s</b>runtime</span>
        <span><b>{len(meta['cues'])}</b>VO lines</span>
      </div>
    </div>
    <div>{video}</div>
  </div>
  <div class="note">
    <div><h4>How it was made</h4><p>three.js scenes rendered in headless Chrome, frame by frame. The cast are Microsoft Rocketbox avatars (MIT licence, 7k-triangle rigged meshes), converted in Blender, posed by code, lip-synced from the VO, with ARKit-style facial expressions, eye darts and a breathing idle on every character. Lit with Poly Haven HDRIs (CC0), soft area lights, ambient occlusion and lens depth of field. No image or video generation models.</p></div>
    <div><h4>Voice</h4><p>Scratch read at 1.2× with Qwen3-TTS 1.7B running locally on Apple silicon (MLX): each character's American voice is designed from a text description, then cloned for every line. Sound effects synthesised with ffmpeg. Replace with real VO before picture lock.</p></div>
    <div><h4>Music</h4><p>“Umbrella Pants” by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0, under the cold open. “Curiosity” by Diego Nava (Mixkit free licence) from the product reveal. Both duck under the VO.</p></div>
    <div><h4>Runtime</h4><p>{total:.1f}s at 1.2×, timed against the real scratch read. Every line lands inside its shot. v6 replaces the v5 ending with callbacks, the rising ARR line and a stinger.</p></div>
  </div>
  {''.join(sections)}
</div>
<script>
  const v = document.getElementById('vid');
  document.querySelectorAll('.thumb').forEach((b) => b.addEventListener('click', () => {{
    if (!v) return;
    v.currentTime = parseFloat(b.dataset.t) + 0.01;
    v.play().catch(() => {{}});
    v.scrollIntoView({{ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' }});
  }}));
</script>
"""
(BOARD / "index.html").write_text(page)
print(BOARD / "index.html", "video" if has_video else "no video")
