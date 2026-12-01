# mylynk launch video

Script development and a code-rendered previz for the mylynk.ai launch film: a sub-60-second spot for funded Indian founders trying to scale from $1M to $10M ARR.

The current cut is **script v6**, 25 shots at **53.8 s** (played at 1.2×). It takes its structure from the OSlash launch video and uses Prism only as a tone reference.

No image or video generation models are used anywhere. Every frame is rendered from code. Every voice comes from a text-to-speech model running on the local machine.

![storyboard keyframes](previz/out_v6/board/keys/S01.jpg)

## What's in here

| Path | What it is |
|---|---|
| `breakdown.md` | Frame-by-frame breakdown of the Prism reference: transcript, shot list, mylynk brand notes |
| `ref2-oslash-breakdown.md` | The same breakdown for the OSlash launch video |
| `script-v2.md` … `script-v4.md` | Earlier script iterations and critique, kept unchanged |
| `script-v5.md` | Previous script (OSlash structure, beats A–H) |
| `script-v6.md` | **Current script.** v5 with a callback ending and stinger, 25 shots |
| `brand/` | mylynk logo and site screenshots used for UI styling |
| `previz/` | The previz pipeline: three.js scenes, rigged avatars, TTS voices, lip-sync, mix |
| `previz/out_v6/mylynk_previz_v6_animatic.mp4` | Latest animatic (53.8 s, burnt-in shot IDs and subtitles) |
| `previz/out_v6/board/index.html` | Storyboard sheet: keyframe per shot with framing, action and VO |

`WORKFLOW.md` explains how the previz is built and how to re-run or change it.

## Quick start

Requirements: macOS on Apple silicon, Google Chrome, Python 3.12 for the voice tools, any recent Python 3 for the renderer, Node, ffmpeg, and Blender 5.x (only needed to add new avatars).

```bash
# 1. three.js for the page
cd previz/web && npm install && cd ..

# 2. Renderer (Playwright drives your installed Chrome)
python3 -m pip install playwright

# 3. Voice + lip-sync environment (MLX, Apple silicon)
python3.12 -m venv audio/.venv && audio/.venv/bin/pip install -r audio/requirements.txt

# 4. Music: not committed, see "Music" below. Put both files in audio/music_src/
```

Build the animatic:

```bash
cd previz
audio/.venv/bin/python audio/make_vo_v6.py     # voices -> audio/lines_v6/*.wav (already committed)
audio/.venv/bin/python tools/lipsync.py        # visemes -> web/assets/lipsync.json (already committed)
python3 render.py keyframes                    # out_v6/keys/S01..S23.jpg + out_v6/timeline.json
python3 render.py frames 24 --burnin           # out_v6/frames/f_00000.jpg ...
python3 build_audio.py                         # out_v6/mix.wav (VO + SFX + ducked music)
ffmpeg -y -framerate 24 -i out_v6/frames/f_%05d.jpg -i out_v6/mix.wav \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -b:a 192k -shortest -movflags +faststart \
  out_v6/mylynk_previz_v6_animatic.mp4
python3 build_board.py                         # out_v6/board/index.html
```

The voices and lip-sync data are committed, so you can skip the first two steps unless you change a line.

## Credits and licences

| Asset | Source | Licence |
|---|---|---|
| Characters | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) avatars, converted to GLB | MIT |
| Lighting | Poly Haven HDRIs `lythwood_lounge`, `brown_photostudio_02` | CC0 |
| Voices | Qwen3-TTS 1.7B (VoiceDesign + Base) via mlx-audio, generated locally | Apache 2.0 model |
| Music, act 1 | "Umbrella Pants" Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0 License, http://creativecommons.org/licenses/by/4.0/ | CC BY 4.0, **credit required** |
| Music, act 2 | "Curiosity" by Diego Nava, Mixkit | Mixkit free licence, no credit needed |
| Sound effects | Synthesised with ffmpeg | n/a |

### Music

The music files are not committed: the Mixkit licence does not allow redistributing the raw track. Download both and save them with these exact names:

- `previz/audio/music_src/umbrella_pants_kevinmacleod.mp3`: "Umbrella Pants" from incompetech.com
- `previz/audio/music_src/curiosity_diegonava_mixkit.mp3`: "Curiosity" by Diego Nava from mixkit.co

### Not committed

The reference videos (Prism and OSlash), their extracted frames and audio (`analysis/`, `ref2/`), raw Rocketbox FBX sources (`previz/assets_src/`), rendered frames, older voice takes and the Python venv are not in the repo. The breakdown documents describe the references in full.

## Status and caveats

- This is previz. Voices are scratch reads; replace them with real VO before picture lock.
- The Rocketbox cast does not fully read as Indian founders and candidates. Recast or retexture for the real shoot or final 3D.
- The final Kevin MacLeod credit must appear wherever the film is published if that track is kept.
