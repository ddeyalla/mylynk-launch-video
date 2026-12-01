"""Scratch VO for the mylynk.ai animatic. Local Kokoro-82M via mlx-audio.

Run: .venv/bin/python make_vo.py            # all lines
     .venv/bin/python make_vo.py L03 L14    # only some lines
"""
import json, subprocess, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

HERE = Path(__file__).parent
SR = 24000

# character -> (voice, lang_code, speed)
CAST = {
    "FOUNDER":  ("hm_omega", "h", 0.95),  # Hindi male, calm/dry
    "INVESTOR": ("hf_alpha", "h", 1.08),  # Hindi female, upbeat
    "CAND1":    ("hm_psi",   "h", 1.10),  # Hindi male, cocky/fast
    "CAND2":    ("hf_beta",  "h", 1.00),  # Hindi female
    "CAND3":    ("am_onyx",  "a", 0.88),  # deep US male, very calm
    "CAND4":    ("bm_lewis", "b", 0.98),  # UK male, apologetic
}

# id, character, script text, text spoken by the model
LINES = [
    ("L01", "INVESTOR", "Congrats on the round!", "Congrats on the round!"),
    ("L02", "INVESTOR", "So... what's the hiring plan?", "So... what's the hiring plan?"),
    ("L03", "CAND1", "I'm basically a 10x.", "I'm basically a ten x."),
    ("L04", "CAND2", "Can I join in 90 days? Buyout's on you, na?", "Can I join in ninety days? Buy out is on you, na?"),
    ("L05", "CAND3", "I was leading the team.", "I was leading the team."),
    ("L06", "CAND4", "Let me get back after the counter-offer.", "Let me get back after the counter offer."),
    ("L07", "FOUNDER", "But there's one thing every founder says.", "But there's one thing every founder says."),
    ("L08", "FOUNDER", "I just need the right people.", "I just need the right people."),
    ("L09", "FOUNDER", "Hundreds of profiles.", "Hundreds of profiles."),
    ("L10", "FOUNDER", 'Every one of them "scaled" something.', "Every one of them, scaled, something."),
    ("L11", "FOUNDER", "You read everything. Take every call. Still... no one who can build it.",
     "You read everything. Take every call. | Still... | no one who can build it."),
    ("L12", "FOUNDER", "Everyone raises for ten. Most stall at one.", "Everyone raises for ten. Most stall at one."),
    ("L13", "FOUNDER", "Enough of this. That's why there's mylynk.ai.", "Enough of this. That's why there's my-link dot A I."),
    ("L14", "FOUNDER", "...What's a mylynk?", "What's a mylink?"),
    ("L15", "FOUNDER", "I'll let Lynk answer.", "I'll let Link answer."),
    ("L16", "FOUNDER", "Lynk reads every profile against your brief.", "Link reads every profile against your brief."),
    ("L17", "FOUNDER", "Interviews the best on a call...", "Interviews the best on a call..."),
    ("L18", "FOUNDER", "Wait. You called them?", "Wait. You called them?"),
    ("L19", "FOUNDER", "...and writes down what held up.", "and writes down what held up."),
    ("L20", "FOUNDER", "You only meet the ones who hold up.", "You only meet the ones who hold up."),
    ("L21", "FOUNDER", "But can I trust it?", "But can I trust it?"),
    ("L22", "FOUNDER", "Every claim in this ad held up. We checked.", "Every claim in this ad held up. We checked."),
    ("L23", "FOUNDER", "mylynk.ai. Now go build ten.", "my-link dot A I. Now go build ten."),
]


def trim_and_normalise(x: np.ndarray, thresh_db=-42.0, pad_s=0.03, peak_db=-1.0) -> np.ndarray:
    x = x.astype(np.float32)
    win = int(0.01 * SR)
    env = np.sqrt(np.convolve(x**2, np.ones(win) / win, mode="same"))
    loud = np.where(env > env.max() * 10 ** (thresh_db / 20))[0]
    if len(loud):
        pad = int(pad_s * SR)
        x = x[max(0, loud[0] - pad): min(len(x), loud[-1] + pad)]
    fade = int(0.005 * SR)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    return x * (10 ** (peak_db / 20) / np.abs(x).max())


def duration(path: Path) -> float:
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                   "-of", "csv=p=0", str(path)])
    return round(float(out), 3)


def main():
    only = set(sys.argv[1:])
    model = load_model("prince-canuma/Kokoro-82M")
    (HERE / "lines").mkdir(exist_ok=True)
    for lid, char, _, spoken in LINES:
        if only and lid not in only:
            continue
        voice, lang, speed = CAST[char]
        # "|" in the spoken text = hard pause (0.35 s) between separately generated parts
        chunks = []
        for part in spoken.split("|"):
            if chunks:
                chunks.append(np.zeros(int(0.35 * SR), np.float32))
            chunks += [np.array(r.audio) for r in model.generate(text=part.strip(), voice=voice, lang_code=lang, speed=speed)]
        sf.write(HERE / "lines" / f"{lid}.wav", trim_and_normalise(np.concatenate(chunks)), SR, subtype="PCM_16")
        print(lid, char, voice)

    meta = []
    for lid, char, text, _ in LINES:
        f = HERE / "lines" / f"{lid}.wav"
        if f.exists():
            meta.append({"id": lid, "character": char, "text": text, "file": f"lines/{lid}.wav",
                         "duration": duration(f)})
    (HERE / "lines.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
