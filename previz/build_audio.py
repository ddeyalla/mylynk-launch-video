"""Mix the scratch VO + SFX + ducked music onto the previz timeline (reads out/timeline.json from render.py).

usage: python3 build_audio.py  -> out/mix.wav
"""
import json, subprocess, pathlib

ROOT = pathlib.Path(__file__).parent
OUT = ROOT / "out_v5"
AUD = ROOT / "audio"
TEMPO = 1.0  # brisker ad read than Kokoro's default pace

meta = json.loads((OUT / "timeline.json").read_text())
lines = {l["id"]: l for l in json.loads((AUD / "lines_v6.json").read_text())}

inputs, chains, labels = [], [], []
for c in meta["cues"]:
    i = len(inputs) // 2; inputs += ["-i", str(AUD / lines[c["id"]]["file"])]
    ms = int(c["start"] * 1000)
    chains.append(f"[{i}:a]aresample=44100,atempo={TEMPO},adelay={ms}|{ms},volume=1.0[a{i}]"); labels.append(f"[a{i}]")
for s in meta["sfx"]:
    i = len(inputs) // 2; inputs += ["-i", str(AUD / "sfx" / f"{s['sfx']}.wav")]
    ms = int(s["start"] * 1000)
    vol = 0.35 if s["sfx"] == "blip" else 0.55
    chains.append(f"[{i}:a]aresample=44100,adelay={ms}|{ms},volume={vol}[a{i}]"); labels.append(f"[a{i}]")

dur = meta["total"]
start = {s["id"]: s["start"] for s in meta["shots"]}
# Music: two free tracks, ducked under the VO with a sidechain compressor.
#   Act 1 (S01 -> S11): "Umbrella Pants" (Kevin MacLeod, CC-BY 4.0), hard cut into the thesis silence.
#   Act 2 (S13 -> end): "Curiosity" (Diego Nava, Mixkit licence) from its groove, faded out on the end card.
a_end, b_in = start["S11"], start["S13"]
mu = len(inputs) // 2; inputs += ["-i", str(AUD / "music_src" / "umbrella_pants_kevinmacleod.mp3")]
mc = len(inputs) // 2; inputs += ["-i", str(AUD / "music_src" / "curiosity_diegonava_mixkit.mp3")]
bms, blen = int(b_in * 1000), dur - b_in
music = (f"[{mu}:a]aresample=44100,atrim=0:{a_end:.3f},afade=t=in:d=0.3,afade=t=out:st={a_end - 0.12:.3f}:d=0.12,volume=0.30[mA];"
         f"[{mc}:a]aresample=44100,atrim=start=11.9:duration={blen:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,"
         f"afade=t=out:st={blen - 1.8:.3f}:d=1.8,volume=0.30,adelay={bms}|{bms}[mB];"
         "[mA][mB]amix=inputs=2:normalize=0:dropout_transition=0,aformat=channel_layouts=stereo[mus]")
fc = (";".join(chains) + ";" + music + ";"
      + f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0,aformat=channel_layouts=stereo,asplit=2[fg][key];"
      + "[mus][key]sidechaincompress=threshold=0.03:ratio=6:attack=15:release=350:makeup=1[duck];"
      + f"[fg][duck]amix=inputs=2:normalize=0:dropout_transition=0,alimiter=limit=0.89,apad,atrim=0:{dur:.3f}[out]")
cmd = ["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[out]", "-ac", "2", "-ar", "44100", str(OUT / "mix.wav")]
subprocess.run(cmd, check=True)
print(OUT / "mix.wav", f"{dur:.2f}s", len(meta["cues"]), "lines", len(meta["sfx"]), "sfx")
