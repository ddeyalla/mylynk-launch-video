"""Mix VO + SFX + ducked music for the v7 films (reads out_v7_<film>/timeline.json from render.py).

usage: python3 build_audio_v7.py hero|cut30  -> out_v7_<film>/mix.wav
VO lines already carry their tempo (audio/make_vo_v7.py), so nothing is time-stretched here.
"""
import json, subprocess, sys, pathlib

ROOT = pathlib.Path(__file__).parent
FILM = sys.argv[1]
OUT = ROOT / f"out_v7_{FILM}"
AUD = ROOT / "audio"
meta = json.loads((OUT / "timeline.json").read_text())
lines = {l["id"]: l for l in json.loads((AUD / "lines_v7.json").read_text())}
start = {s["id"]: s["start"] for s in meta["shots"]}
dur = meta["total"]

inputs, chains, labels = [], [], []
def inp(path):
    inputs.extend(["-i", str(path)]); return len(inputs) // 2 - 1
for c in meta["cues"]:
    i = inp(AUD / lines[c["id"]]["file"]); ms = int(c["start"] * 1000)
    chains.append(f"[{i}:a]aresample=44100,adelay={ms}|{ms},volume=1.0[a{i}]"); labels.append(f"[a{i}]")
SFXVOL = {"blip": 0.3, "stamp": 0.45, "tick": 0.18, "click": 0.3, "whoosh": 0.22, "chime": 0.28}
for s in meta["sfx"]:
    i = inp(AUD / "sfx" / f"{s['sfx']}.wav"); ms = int(s["start"] * 1000)
    chains.append(f"[{i}:a]aresample=44100,adelay={ms}|{ms},volume={SFXVOL.get(s['sfx'], 0.3)}[a{i}]"); labels.append(f"[a{i}]")

# Music (free tracks already in audio/music_src):
#   hero:  "Umbrella Pants" (Kevin MacLeod, CC-BY 4.0) under the problem, hard cut into the thesis; near-silence for the turn;
#          "Curiosity" (Diego Nava, Mixkit licence) from its groove under the solution, faded on the stinger.
#   cut30: "Curiosity" throughout.
cur = AUD / "music_src" / "curiosity_diegonava_mixkit.mp3"
if FILM == "hero":
    a_end, b_in = start["A09"], start["A10"] + 0.7
    mu, mc = inp(AUD / "music_src" / "umbrella_pants_kevinmacleod.mp3"), inp(cur)
    bms, blen = int(b_in * 1000), dur - b_in
    music = (f"[{mu}:a]aresample=44100,atrim=0:{a_end:.3f},afade=t=in:d=0.05,afade=t=out:st={a_end - 0.1:.3f}:d=0.1,volume=0.26[mA];"
             f"[{mc}:a]aresample=44100,atrim=start=11.9:duration={blen:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,"
             f"afade=t=out:st={blen - 1.6:.3f}:d=1.6,volume=0.3,adelay={bms}|{bms}[mB];"
             "[mA][mB]amix=inputs=2:normalize=0:dropout_transition=0,aformat=channel_layouts=stereo[mus]")
else:
    mc = inp(cur)
    music = (f"[{mc}:a]aresample=44100,atrim=start=11.9:duration={dur:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,"
             f"afade=t=out:st={dur - 1.2:.3f}:d=1.2,volume=0.28,aformat=channel_layouts=stereo[mus]")
fc = (";".join(chains) + ";" + music + ";"
      + f"{''.join(labels)}amix=inputs={len(labels)}:normalize=0:dropout_transition=0,aformat=channel_layouts=stereo,asplit=2[fg][key];"
      + "[mus][key]sidechaincompress=threshold=0.03:ratio=6:attack=12:release=300:makeup=1[duck];"
      + f"[fg][duck]amix=inputs=2:normalize=0:dropout_transition=0,alimiter=limit=0.89,apad,atrim=0:{dur:.3f}[out]")
subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", fc, "-map", "[out]", "-ac", "2", "-ar", "44100", str(OUT / "mix.wav")], check=True)
print(OUT / "mix.wav", f"{dur:.2f}s", len(meta["cues"]), "lines", len(meta["sfx"]), "sfx")
