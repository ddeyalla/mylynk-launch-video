# Previz workflow

This explains how the mylynk previz is made, so anyone can change a shot, a line or a character and rebuild the animatic. The README has setup and the one-shot build commands.

## The idea

The previz is a web page that can draw any moment of the film on request. `renderAt(t)` takes a time in seconds and draws that exact frame. A headless Chrome steps through time and saves every frame, Python mixes the audio, and ffmpeg joins the two.

Blender's job is to **prepare the characters**. It turns free Microsoft Rocketbox avatars into small GLB files with their skeleton, textures and mouth shapes. Staging, lighting, cameras and rendering all happen in three.js. That keeps every shot in plain text you can diff, retime and re-render in a few minutes, without opening a 3D app.

```
script-v6.md ──► shots.js (timings, cameras, action, captions)
                     │
Rocketbox FBX ─Blender─► web/assets/humans/*.glb ──► human.js (rig + face)
                     │
Qwen3-TTS ──► audio/lines_v6/*.wav ──► lipsync.py ──► web/assets/lipsync.json
                     │
              web/index.html  (three.js + HTML overlays)
                     │ render.py (Playwright + Chrome)
                     ▼
   out_v6/keys/*.jpg   out_v6/frames/*.jpg   out_v6/timeline.json
                                    │              │
                                    │       build_audio.py ──► mix.wav
                                    ▼              ▼
                          ffmpeg ──► mylynk_previz_v6_animatic.mp4
                                    │
                           build_board.py ──► out_v6/board/index.html
```

## 1. Characters (Blender)

Source: [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), 115 rigged humans under the MIT licence. Each avatar has a Biped skeleton (`Bip01_*` bones) and facial blend shapes, including 15 Oculus visemes (`AA_VI_00_Sil` … `AA_VI_14_U`), jaw open and eye blinks.

**Fetch** the FBX and textures. Textures are downsized to 2K; this needs ImageMagick.

```bash
previz/tools/fetch_rb.sh Adults/Male_Adult_07 Business/Business_Female_01
# -> previz/assets_src/rocketbox/<Name>/<Name>_facial.fbx + Textures/
```

**Convert** to GLB with headless Blender:

```bash
blender -b --factory-startup -P previz/tools/rocketbox2glb.py -- \
  previz/assets_src/rocketbox/Male_Adult_07/Male_Adult_07_facial.fbx \
  previz/assets_src/rocketbox/Male_Adult_07/Textures \
  previz/web/assets/humans/Male_Adult_07.glb
```

The script:

- imports the FBX;
- relinks textures (the FBX stores absolute Windows paths);
- keeps only the viseme (`AA_VI_`) and facial (`AK_`) shape keys;
- exports a GLB with JPEG textures and morph targets, about 6 MB per character.

**Cast** the character in `previz/web/src/human.js` → `AVATARS`. Each entry sets the GLB, the height in metres and an optional skin tint. `shots.js` → `CAST` then gives the role a Zoom label, a wall colour and props.

`human.js` finds the bones by name pattern. At load it calibrates each limb so its rest pose hangs straight down, which lets the same pose numbers drive any avatar. The values are shoulder, elbow, spine, neck and head rotations (`person.pose(p)`); presets such as `POSES.sit` and `POSES.stand` are in `lib.js`. `person.setFace(frame, visemes, blink)` drives the mouth and eyelids.

## 2. Shots (`previz/web/src/shots.js`)

The whole film is defined in this one file.

- **`DUR`** holds every shot's length in seconds. Shot start times are worked out from these, so to retime the film you only edit `DUR`.
- **`SH`** is the shot list. Each shot has an `id`, a `beat`, a `title`, plus `framing`, `action` and `method` notes (these appear on the storyboard). Its `fn(lt, dur, F)` draws the shot at local time `lt`:
  - `F.cam(pos, look, fov)` places the camera. Focus distance is set automatically for depth of field.
  - `F.render('office' | 'tile' | 'void')` draws one of the three sets.
  - `F.tile(rect, CAST.x, lt, {talk})` draws one Zoom tile, framed on that person's head.
  - `F.html += …` adds HTML overlays: Zoom UI, captions (`sup()`), cards, stamps.
  - `F.grade` picks a colour grade: `teal`, `night`, `cool`, `warm` or `none`.
- **`CUES`** lists the voice lines as `[lineId, shotId, offsetInShot, speaker, text]`. The speaker name connects a line to a face for lip-sync (`WHO` in `main.js`). `VO` has no face on screen.
- **`SFX`** holds the blips and stamps, placed with `at(shotId, offset)`.

Sets are built in `sets.js`: the office (founder at desk, whiteboard, phone, Lynk), the Zoom tile set and the dark void. Shared helpers and the procedural Lynk blob are in `lib.js`.

**Preview while editing:** serve `previz/web` and open it in Chrome with a time and burn-in:

```bash
cd previz/web && python3 -m http.server 8000
# http://localhost:8000/index.html?t=12.5&burnin=1
```

Or render a single frame: `python3 render.py at 12.5 check`.

## 3. Lighting and look (`main.js`, `sets.js`)

- **Image-based light.** Poly Haven HDRIs (CC0) provide ambient light and reflections. `lythwood_lounge` is used for the office and the void, and `brown_photostudio_02` for the Zoom tiles.
- **Key light.** A soft `RectAreaLight` panel from the front side.
- **Rim light.** A cool directional light from behind to separate people from the background.
- **Shadows.** A shadow-casting sun with a 4096 shadow map.
- **Post chain, full-frame shots only.** 4× MSAA, then ambient occlusion (GTAO) for contact shadows, then lens depth of field (Bokeh, focus follows the camera target), then AgX tone mapping.
- **Finish.** CSS colour grades plus animated film grain and a vignette layered over the canvas.

To change the look per set, edit the `setLight` values in `sets.js` or the `environmentIntensity` values in `main.js`. To change it per shot, set `F.aperture` or `F.focus` inside the shot.

## 4. Voices (`previz/audio/make_vo_v6.py`)

Qwen3-TTS 1.7B runs locally through mlx-audio and has two stages:

1. **VoiceDesign** turns each character's written description (in `VOICES`) into a reference recording, `audio/refs/<CHAR>.wav`.
2. **Base** clones that reference for every line, so each character keeps one consistent voice.

`LINES` holds the script text and a separate spoken form. For example, "mylynk" is written as "My Link" so the model pronounces it correctly. The script also trims silence, normalises volume, and writes `audio/lines_v6/Lxx.wav` and `lines_v6.json` with each line's duration.

```bash
cd previz
audio/.venv/bin/python audio/make_vo_v6.py            # all lines, reuses refs
audio/.venv/bin/python audio/make_vo_v6.py L04 L17    # redo some lines
audio/.venv/bin/python audio/make_vo_v6.py --refs     # redesign the voices too
```

Generation is seeded (`mx.random.seed(7)`), so a re-run gives the same take. To get a different take, change the seed or the temperature for that line.

After changing a line, listen to it, then check it still fits its shot. A cue's start plus its duration should end before the next cue and before its shot ends. If it doesn't, adjust `DUR` or the cue offset.

## 5. Lip-sync (`previz/tools/lipsync.py`)

For each line:

1. misaki (a dictionary-based phonemiser) turns the text into phonemes, and each phoneme is mapped to one of the 15 Oculus visemes.
2. The phonemes are spread across the voiced parts of the audio (found from its loudness), with vowels held longer than consonants.
3. The result is sampled at 24 fps and lightly smoothed so mouth shapes blend into each other.

The output is `web/assets/lipsync.json`. At render time `main.js` looks up which cue is playing and applies that frame's visemes and jaw to the speaking character. Each character also blinks on its own offset timer.

Re-run it whenever a line changes:

```bash
audio/.venv/bin/python tools/lipsync.py
```

## 6. Render (`previz/render.py`)

`render.py` starts a local server, opens the page in headless Chrome (Metal GPU) and writes `out_v6/timeline.json` (shots, cues, SFX with absolute times). Then:

| Mode | Output |
|---|---|
| `python3 render.py keyframes` | one frame per shot → `out_v6/keys/S01.jpg` … |
| `python3 render.py frames 24 [--burnin]` | every frame → `out_v6/frames/` (about 1,290 frames, several minutes) |
| `python3 render.py at 31.0 name` | a single frame |

`--burnin` adds shot ID, timecode and subtitles. Drop it for a clean render.

If the page times out on load (`wait_for_function … 60000ms`), run the command again. This has happened occasionally on a cold start. **Clear `out_v6/frames/` before a full render.** Old frames are not deleted automatically, and a shorter cut will otherwise pick up leftovers at the end.

## 7. Audio mix (`previz/build_audio.py`)

`build_audio.py` reads `timeline.json` and builds `out_v6/mix.wav` with ffmpeg:

- **Voice lines** are placed at their cue times.
- **SFX** blips sit at 0.35 and stamps at 0.55.
- **Music**:
  - "Umbrella Pants" runs from 0 to the start of S11, then hard-cuts into the silent thesis beat.
  - "Curiosity" enters at S13 (the product reveal) from 11.9 s into the track, so its groove lands on the cut, and fades out over the last 1.8 s.
- **Ducking.** The music passes through a sidechain compressor keyed by the voices, so it dips whenever someone speaks.
- **Master.** A limiter at -1 dBFS, then the mix is padded or trimmed to the exact film length.

Measured levels: voices are around -18 to -22 dBFS, music alone around -27 to -33 dBFS, and S11–S12 are silent.

## 8. Assemble and storyboard

```bash
ffmpeg -y -framerate 24 -i out_v6/frames/f_%05d.jpg -i out_v6/mix.wav \
  -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -b:a 192k -shortest -movflags +faststart \
  out_v6/mylynk_previz_v6_animatic.mp4
python3 build_board.py
```

`build_board.py` builds `out_v6/board/index.html`. For each beat it shows the keyframes with their framing, action, VO and method notes, plus the animatic. Clicking a panel plays the animatic from that shot. Open it from a local server, or host the `board/` folder.

## Common changes

| I want to… | Edit | Then run |
|---|---|---|
| Retime a shot | `DUR` in `shots.js` | keyframes → frames → build_audio → ffmpeg |
| Change a line | `LINES` in `make_vo_v6.py`, text in `CUES` | make_vo_v6 Lxx → lipsync → frames → build_audio → ffmpeg |
| Change a voice | `VOICES` in `make_vo_v6.py` | make_vo_v6 --refs → lipsync → … |
| Swap a character | fetch + convert in Blender, `AVATARS` in `human.js` | keyframes to check, then frames |
| Change the lighting | `setLight` in `sets.js`, env/post values in `main.js` | `render.py at` to check, then frames |
| Change the music | file paths and timings in `build_audio.py` | build_audio → ffmpeg |
| Update storyboard notes | `framing` / `action` / `method` in `shots.js` | keyframes → build_board |

## Taking it further

- **Final-quality 3D.** Load the GLBs in Blender, block cameras from the `F.cam` values in `shots.js`, and render in Cycles or Eevee. The GLBs already have the rig and mouth shapes.
- **Better faces.** Swap Rocketbox for higher-poly scanned characters (MetaHuman or Character Creator) and retarget the same bone and viseme names.
- **Real VO.** Drop recorded lines into `audio/lines_v6/` with the same IDs, then run `lipsync.py` and `build_audio.py`. Timing and lip-sync follow automatically.

## Speed, faces and look-dev (added in v6)

- **Playback speed.** `SPEED` in `shots.js` (currently 1.2) compresses the whole film. `DUR`, cue offsets and every animation threshold stay in *story* seconds; `main.js` passes `lt * SPEED` to each shot. `TEMPO` in `lipsync.py` and `build_audio.py` must match it, because the VO is time-stretched with `atempo`. The music plays at its normal speed.
- **Faces.** `EXPR` in `main.js` gives each character a resting expression using the ARKit-style `AK_` shapes in the Rocketbox rig. A shot can override it with `F.expr = { founder: { AK_44_MouthSmileLeft: 0.4 } }`. On top of that, the brows lift with the loudness of the line, and the eyes make small darts every 0.9 s.
- **Idle.** `human.js` layers breathing, a slow weight shift and head drift on every pose. Pass `noIdle: true` in a pose to switch it off.
- **Blender look-dev.** To render any office shot in Cycles:
  ```bash
  python3 tools/export_shot.py 34.8 S18      # three.js scene at t -> lookdev/S18.glb + camera + reference frame
  blender -b --factory-startup -P tools/lookdev_cycles.py -- lookdev/S18.glb lookdev/S18_cycles.png 160
  ```
  The export keeps the pose, the face shapes and the camera. The Cycles script adds the same HDRI, three area lights, subsurface skin, depth of field and AgX. It takes about 2 minutes on first run (shader compile), then roughly 5–15 s per frame.
