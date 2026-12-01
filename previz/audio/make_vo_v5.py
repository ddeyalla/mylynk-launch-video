"""Scratch VO for the mylynk.ai animatic, script v5. Local Kokoro-82M via mlx-audio.

Run: .venv/bin/python make_vo_v5.py            # all lines
     .venv/bin/python make_vo_v5.py L03 L14    # only some lines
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
    "FOUNDER":  ("hm_omega", "h", 1.0),   # founder + narrator, calm/dry
    "INVESTOR": ("hf_alpha", "h", 1.08),  # upbeat
    "BOARD":    ("bm_george", "b", 1.0),  # board member, clipped
    "CAND1":    ("hm_psi",   "h", 1.10),  # the "10x", cocky/fast
    "CAND2":    ("hf_beta",  "h", 1.02),
    "CAND3":    ("bm_lewis", "b", 1.0),   # apologetic
    "LYNK":     ("af_heart", "a", 1.06),  # bright, friendly
}

# id, character, script text, text spoken by the model
LINES = [
    ("L01", "FOUNDER", "There's a lot you hear after you raise.", "There's a lot you hear, after you raise."),
    ("L02", "INVESTOR", "Congrats on the round!", "Congrats on the round!"),
    ("L03", "BOARD", "We need ten engineers by March.", "We need ten engineers by March."),
    ("L04", "CAND1", "I'm basically a 10x.", "I'm basically a ten x."),
    ("L05", "CAND2", "Ninety days notice. Buyout's on you?", "Ninety days notice. Buy out is on you?"),
    ("L06", "CAND3", "Let me check with my counter-offer.", "Let me check with my counter offer."),
    ("L07", "FOUNDER", "But there's one thing every founder says.", "But there's one thing every founder says."),
    ("L08", "FOUNDER", "I just need the right people.", "I just need the right people."),
    ("L09", "FOUNDER", "Some founders drown in resumes.", "Some founders drown in resumes."),
    ("L10", "FOUNDER", "Some take forty calls a week.", "Some take forty calls a week."),
    ("L11", "FOUNDER", "Everyone raises for ten. Then stalls at one.", "Everyone raises for ten. | Then stalls at one."),
    ("L12", "FOUNDER", "Okay. Enough of this.", "Okay. Enough of this."),
    ("L13", "FOUNDER", "That's why there's mylynk.", "That's why there's my-link."),
    ("L14", "FOUNDER", "Now you might ask, what's mylynk? I'll let Lynk answer.", "Now you might ask, what's my-link? | I'll let Link answer."),
    ("L15", "LYNK", "Tell me who you need. I'll call every candidate.", "Tell me who you need. I'll call every candidate."),
    ("L16", "LYNK", "Walk me through the outage you fixed.", "Walk me through the outage you fixed."),
    ("L17", "CAND1", "The... which outage?", "The... | which outage?"),
    ("L18", "FOUNDER", "Wait. You called them?", "Wait. You called them?"),
    ("L19", "LYNK", "Then I write down what held up.", "Then I write down what held up."),
    ("L20", "FOUNDER", "Resumes. Referrals. Intros. Checked.", "Resumes. Referrals. Intros. | Checked."),
    ("L21", "FOUNDER", "But can I trust it?", "But can I trust it?"),
    ("L22", "LYNK", "Would we put a claim in an ad we hadn't checked?", "Would we put a claim in an ad, we hadn't checked?"),
    ("L23", "FOUNDER", "mylynk. Hire what holds up.", "my-link. Hire what holds up."),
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
    (HERE / "lines_v5").mkdir(exist_ok=True)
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
        sf.write(HERE / "lines_v5" / f"{lid}.wav", trim_and_normalise(np.concatenate(chunks)), SR, subtype="PCM_16")
        print(lid, char, voice)

    meta = []
    for lid, char, text, _ in LINES:
        f = HERE / "lines_v5" / f"{lid}.wav"
        if f.exists():
            meta.append({"id": lid, "character": char, "text": text, "file": f"lines_v5/{lid}.wav",
                         "duration": duration(f)})
    (HERE / "lines_v5.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
