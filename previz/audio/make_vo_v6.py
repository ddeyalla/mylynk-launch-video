"""Scratch VO v6: realistic American voices with Qwen3-TTS (local, MLX).

1. VoiceDesign writes one reference take per character from a text description (refs/<CHAR>.wav).
2. The Base model clones that reference for every line, so each character stays one voice.

run: .venv/bin/python make_vo_v6.py            # all lines (reuses existing refs)
     .venv/bin/python make_vo_v6.py --refs     # redesign the reference voices too
     .venv/bin/python make_vo_v6.py L04 L17    # only some lines
"""
import json, subprocess, sys
from pathlib import Path

import mlx.core as mx
import numpy as np
import soundfile as sf
from mlx_audio.tts.utils import load_model

HERE = Path(__file__).parent
DESIGN = "mlx-community/Qwen3-TTS-12Hz-1.7B-VoiceDesign-bf16"
BASE = "mlx-community/Qwen3-TTS-12Hz-1.7B-Base-bf16"
OUT = HERE / "lines_v6"; REFS = HERE / "refs"

REF_TEXT = "Honestly, I didn't think it would go this way. But here we are, and we're figuring it out one day at a time."
VOICES = {
    "FOUNDER": "A man in his late twenties with a warm, dry, deadpan American voice. Conversational and close to the mic, slightly tired, like a startup founder narrating a mockumentary.",
    "INVESTOR": "A woman in her thirties with a bright, upbeat American voice. A friendly venture capitalist, quick and enthusiastic, smiling as she talks.",
    "BOARD": "A man in his fifties with a low, stern American voice. Clipped and serious, a no-nonsense board member.",
    "CAND1": "A cocky American guy in his mid twenties. Overconfident, casual and fast, a bit of a tech bro.",
    "CAND2": "A young American woman in her twenties, polite but firmly negotiating, casual and relaxed.",
    "CAND3": "A young American man in his twenties, nervous and apologetic, hesitant, speaking softly.",
    "LYNK": "A friendly, bright, calm American voice of a helpful AI assistant. Crisp, clear and slightly playful, youthful, gender-neutral leaning female.",
}
LINES = [
    ("L01", "FOUNDER", "There's a lot you hear after you raise.", "There's a lot you hear after you raise."),
    ("L02", "INVESTOR", "Congrats on the round!", "Congrats on the round!"),
    ("L03", "BOARD", "We need ten engineers by March.", "We need ten engineers. By March."),
    ("L04", "CAND1", "I'm basically a 10x.", "I'm basically a ten-x."),
    ("L05", "CAND2", "Ninety days notice. Buyout's on you?", "Ninety days notice. Buyout's on you?"),
    ("L06", "CAND3", "Let me check with my counter-offer.", "Let me... check with my counter-offer."),
    ("L07", "FOUNDER", "But there's one thing every founder says.", "But there's one thing every founder says."),
    ("L08", "FOUNDER", "I just need the right people.", "I just need the right people."),
    ("L09", "FOUNDER", "Some founders drown in resumes.", "Some founders drown in resumes."),
    ("L10", "FOUNDER", "Some take forty calls a week.", "Some take forty calls a week."),
    ("L11", "FOUNDER", "Everyone raises for ten. Then stalls at one.", "Everyone raises for ten. Then stalls at one."),
    ("L12", "FOUNDER", "Okay. Enough of this.", "Okay. Enough of this."),
    ("L13", "FOUNDER", "That's why there's mylynk.", "That's why there's My Link."),
    ("L14", "FOUNDER", "Now you might ask, what's mylynk? I'll let Lynk answer.", "Now you might ask, what's My Link? I'll let Link answer."),
    ("L15", "LYNK", "Tell me who you need. I'll call every candidate.", "Tell me who you need. I'll call every candidate."),
    ("L16", "LYNK", "Walk me through the outage you fixed.", "Walk me through the outage you fixed."),
    ("L17", "CAND1", "The... which outage?", "The... which outage?"),
    ("L18", "FOUNDER", "Wait. You called them?", "Wait. You called them?"),
    ("L19", "LYNK", "Then I write down what held up.", "Then I write down what held up."),
    ("L20", "FOUNDER", "Resumes. Referrals. Intros. Checked.", "Resumes. Referrals. Intros. Checked."),
    ("L21", "FOUNDER", "But can I trust it?", "But can I trust it?"),
    ("L22", "LYNK", "Would we put a claim in an ad we hadn't checked?", "Would we put a claim in an ad we hadn't checked?"),
    ("L23", "FOUNDER", "mylynk. Hire what holds up.", "My Link. Hire what holds up."),
    # script v6 ending (callbacks + stinger)
    ("L24", "BOARD", "Ten engineers by March?", "Ten engineers. By March?"),
    ("L25", "FOUNDER", "Eight. In February. Two still on calls.", "Eight. In February. Two are still on calls."),
    ("L26", "CAND1", "Hey… can I redo that call?", "Hey... can I redo that call?"),
]


def to_np(results):
    return np.concatenate([np.array(r.audio, dtype=np.float32) for r in results])


def trim_and_normalise(x, sr, thresh_db=-42.0, pad_s=0.04, peak_db=-1.0):
    win = int(0.01 * sr)
    env = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, mode="same"))
    loud = np.where(env > env.max() * 10 ** (thresh_db / 20))[0]
    if len(loud):
        pad = int(pad_s * sr); x = x[max(0, loud[0] - pad): min(len(x), loud[-1] + pad)]
    f = int(0.006 * sr); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    return x * (10 ** (peak_db / 20) / (np.abs(x).max() + 1e-9))


def duration(p):
    return round(float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)])), 3)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    REFS.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True)
    need = [c for c in VOICES if "--refs" in sys.argv or not (REFS / f"{c}.wav").exists()]
    if need:
        m = load_model(DESIGN); sr = m.sample_rate
        for i, c in enumerate(need):
            mx.random.seed(100 + i)
            x = to_np(m.generate_voice_design(text=REF_TEXT, instruct=VOICES[c], language="English", temperature=0.7))
            sf.write(REFS / f"{c}.wav", trim_and_normalise(x, sr), sr); print("ref", c)
        del m
    m = load_model(BASE); sr = m.sample_rate
    for lid, c, _, spoken in LINES:
        if args and lid not in args: continue
        mx.random.seed(7)
        x = to_np(m.generate(text=spoken, ref_audio=str(REFS / f"{c}.wav"), ref_text=REF_TEXT, temperature=0.6, lang_code="english"))
        sf.write(OUT / f"{lid}.wav", trim_and_normalise(x, sr), sr, subtype="PCM_16"); print(lid, c)
    meta = [{"id": l, "character": c, "text": t, "file": f"lines_v6/{l}.wav", "duration": duration(OUT / f"{l}.wav")}
            for l, c, t, _ in LINES if (OUT / f"{l}.wav").exists()]
    (HERE / "lines_v6.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
