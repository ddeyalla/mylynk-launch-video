"""Scratch VO v7: hero film (H) and cut-down film (C), fast delivery, Qwen3-TTS (local, MLX).

1. VoiceDesign writes a reference take for NARR only (refs/NARR.wav). FOUNDER and CAND1 reuse the
   existing v6 refs and are never redesigned here.
2. The Base model clones the reference for every line.
3. Post: trim, shorten internal pauses to <= 0.18 s, then if a NARR/FOUNDER line is under 3.2 words/s,
   speed it with ffmpeg atempo (pitch-preserving, max 1.3), re-trim to ~30 ms and normalise.

run: .venv/bin/python make_vo_v7.py              # all lines (reuses existing refs)
     .venv/bin/python make_vo_v7.py --refs       # redesign the NARR reference too
     .venv/bin/python make_vo_v7.py H07 C15      # only some lines
     .venv/bin/python make_vo_v7.py H07:11       # one line with a different seed (also add it to SEEDS)
"""
import json, subprocess, sys, tempfile
from pathlib import Path

import mlx.core as mx
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

HERE = Path(__file__).parent
DESIGN = "mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16"
BASE = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16"
OUT = HERE / "lines_v7"; REFS = HERE / "refs"; META = HERE / "lines_v7.json"

REF_TEXT = "Honestly, I didn't think it would go this way. But here we are, and we're figuring it out one day at a time."
NEW_VOICES = {  # only these are designed by this script
    "NARR": "A man in his thirties with a confident, warm, premium American voice, like an Apple product film narrator. Crisp, intimate, quick and assured, never salesy.",
}
NARR_SEED = 300
FAST = {"NARR", "FOUNDER"}          # characters that get the pace treatment
MIN_WPS, TARGET_WPS, MAX_TEMPO = 3.2, 3.35, 1.3
MAX_PAUSE = 0.18                    # seconds
DEFAULT_SEED = 7
SEEDS = {}                          # per-line seed overrides, filled after whisper checks

LINES = [
    # hero film
    ("H01", "NARR", "You raised. Now you need ten engineers. By March.", "You raised. Now you need ten engineers. By March."),
    ("H02", "NARR", "So you post the role.", "So you post the role."),
    ("H03", "NARR", "Four hundred applications.", "Four hundred applications."),
    ("H04", "NARR", "Every one says senior.", "Every one says senior."),
    ("H05", "NARR", "Every one says ten x.", "Every one says ten-x."),
    ("H06", "NARR", "You take forty calls a week.", "You take forty calls a week."),
    ("H07", "NARR", "And the one you finally hire can't explain the system on their own resume.", "And the one you finally hire can't explain the system on their own resume."),
    ("H08", "NARR", "You don't rise to your plan.", "You don't rise to your plan."),
    ("H09", "NARR", "You fall to the level of your team.", "You fall to the level of your team."),
    ("H10", "NARR", "Unless someone checks first.", "Unless someone checks first."),
    ("H11", "NARR", "Send mylynk your website.", "Send My Link your website."),
    ("H12", "NARR", "Lynk learns what you build.", "Link learns what you build."),
    ("H13", "NARR", "Tell it the role, in plain words.", "Tell it the role, in plain words."),
    ("H14", "NARR", "It reads every candidate, ranks them, picks the few,", "It reads every candidate, ranks them, picks the few,"),
    ("H15", "NARR", "and calls each one.", "and calls each one."),
    ("H16", "NARR", "Claims ten x? Lynk asks how.", "Claims ten-x? Link asks how."),
    ("H17", "NARR", "Led the migration? Lynk asks what broke.", "Led the migration? Link asks what broke."),
    ("H18", "NARR", "Only the ones who can defend their resume reach you.", "Only the ones who can defend their resume reach you."),
    ("H19", "NARR", "mylynk. The AI-native recruitment agency.", "My Link. The AI-native recruitment agency."),
    ("H20", "NARR", "Bring us one open role.", "Bring us one open role."),
    ("H21", "CAND1", "The… which outage?", "The... which outage?"),
    ("H22", "CAND1", "Hey… can I redo that call?", "Hey... can I redo that call?"),
    # cut-down film
    ("C01", "FOUNDER", "So you want to hire ten engineers by March?", "So you want to hire ten engineers by March?"),
    ("C02", "FOUNDER", "Go to mylynk. Paste your website.", "Go to My Link. Paste your website."),
    ("C03", "FOUNDER", "Lynk learns your company.", "Link learns your company."),
    ("C04", "FOUNDER", "Name the role.", "Name the role."),
    ("C05", "FOUNDER", "It reads every candidate.", "It reads every candidate."),
    ("C06", "FOUNDER", "Ranks them.", "Ranks them."),
    ("C07", "FOUNDER", "Picks the few.", "Picks the few."),
    ("C08", "FOUNDER", "Calls each one.", "Calls each one."),
    ("C09", "FOUNDER", "Says they're a ten x?", "Says they're a ten-x?"),
    ("C10", "FOUNDER", "Lynk asks how.", "Link asks how."),
    ("C11", "FOUNDER", "Says they scaled payments?", "Says they scaled payments?"),
    ("C12", "FOUNDER", "Lynk asks to what.", "Link asks to what."),
    ("C13", "CAND1", "Uh… a lot?", "Uh... a lot?"),
    ("C14", "FOUNDER", "Can't defend it? Doesn't reach you.", "Can't defend it? Doesn't reach you."),
    ("C15", "FOUNDER", "Can? You get them, with a note on every claim that held up.", "Can? You get them, with a note on every claim that held up."),
    ("C16", "FOUNDER", "mylynk. The AI-native recruitment agency.", "My Link. The AI-native recruitment agency."),
    ("C17", "FOUNDER", "So. Still want to hire ten by March? Tell Lynk.", "So. Still want to hire ten by March? Tell Link."),
]


def to_np(results):
    return np.concatenate([np.array(r.audio, dtype=np.float32) for r in results])


def envelope(x, sr):
    win = int(0.01 * sr)
    return np.sqrt(np.convolve(x ** 2, np.ones(win) / win, mode="same"))


def trim_and_normalise(x, sr, thresh_db=-42.0, pad_s=0.03, peak_db=-1.0):
    env = envelope(x, sr)
    loud = np.where(env > env.max() * 10 ** (thresh_db / 20))[0]
    if len(loud):
        pad = int(pad_s * sr); a, b = loud[0] - pad, loud[-1] + pad
        # zero-pad when speech starts/ends closer to the buffer edge than pad_s
        x = np.concatenate([np.zeros(max(0, -a), x.dtype), x[max(0, a): min(len(x), b)], np.zeros(max(0, b - len(x)), x.dtype)])
    x = x.copy(); f = int(0.006 * sr); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x * (10 ** (peak_db / 20) / (np.abs(x).max() + 1e-9))


def shorten_pauses(x, sr, max_s=MAX_PAUSE, thresh_db=-40.0):
    """Cut internal silent runs longer than max_s down to max_s, keeping half on each side so word tails
    and onsets stay intact, with a short crossfade at the join."""
    env = envelope(x, sr)
    quiet = env < env.max() * 10 ** (thresh_db / 20)
    keep, half, xf = int(max_s * sr), int(max_s * sr / 2), int(0.005 * sr)
    out, i, n, start = [], 0, len(x), 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]: j += 1
            if i > 0 and j < n and j - i > keep:  # internal run only
                a, b = x[start:i + half].copy(), x[j - half:j].copy()
                ramp = np.linspace(0, 1, xf)
                a[-xf:] *= ramp[::-1]; b[:xf] *= ramp
                out.append(a); start = j - half
                x = x.copy(); x[start:start + xf] = b[:xf]
            i = j
        else:
            i += 1
    out.append(x[start:])
    return np.concatenate(out)


def atempo(x, sr, t):
    with tempfile.TemporaryDirectory() as d:
        a, b = Path(d) / "a.wav", Path(d) / "b.wav"
        sf.write(a, x, sr, subtype="FLOAT")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(a), "-filter:a", f"atempo={t:.4f}", str(b)], check=True)
        y, _ = sf.read(b, dtype="float32")
    return y


def words(text):
    return len(text.replace("…", " ").split())


def duration(p):
    return round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)])), 3)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    picks = {a.split(":")[0]: (int(a.split(":")[1]) if ":" in a else None) for a in args}
    REFS.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
    need = [c for c in NEW_VOICES if "--refs" in sys.argv or not (REFS / f"{c}.wav").exists()]
    if need:
        m = load_model(DESIGN); sr = m.sample_rate
        for c in need:
            mx.random.seed(NARR_SEED)
            x = to_np(m.generate_voice_design(text=REF_TEXT, instruct=NEW_VOICES[c], language="English", temperature=0.7))
            sf.write(REFS / f"{c}.wav", trim_and_normalise(x, sr, pad_s=0.04), sr); print("ref", c)
        del m

    old = {d["id"]: d for d in json.loads(META.read_text())} if META.exists() else {}
    m = load_model(BASE); sr = m.sample_rate
    for lid, c, text, spoken in LINES:
        if picks and lid not in picks: continue
        seed = picks.get(lid) or SEEDS.get(lid, DEFAULT_SEED)
        mx.random.seed(seed)
        x = to_np(m.generate(text=spoken, ref_audio=str(REFS / f"{c}.wav"), ref_text=REF_TEXT, temperature=0.6, lang_code="english"))
        x = trim_and_normalise(x, sr)
        tempo = 1.0
        if c in FAST:
            x = trim_and_normalise(shorten_pauses(x, sr), sr)
            wps = words(text) / (len(x) / sr)
            if wps < MIN_WPS:
                tempo = round(min(MAX_TEMPO, TARGET_WPS / wps), 3)
                x = trim_and_normalise(atempo(x, sr, tempo), sr)
        sf.write(OUT / f"{lid}.wav", x, sr, subtype="PCM_16")
        old[lid] = {"tempo": tempo, "seed": seed}
        print(lid, c, f"seed={seed} tempo={tempo} wps={words(text) / (len(x) / sr):.2f}")

    meta = []
    for l, c, t, _ in LINES:
        p = OUT / f"{l}.wav"
        if not p.exists(): continue
        d = duration(p)
        meta.append({"id": l, "character": c, "text": t, "file": f"lines_v7/{l}.wav", "duration": d,
                     "tempo": old.get(l, {}).get("tempo", 1.0), "seed": old.get(l, {}).get("seed", DEFAULT_SEED),
                     "wps": round(words(t) / d, 2)})
    META.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
