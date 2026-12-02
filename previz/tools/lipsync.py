"""Viseme tracks for every scratch VO line -> web/assets/lipsync.json

Phonemes come from misaki (the rule/dictionary G2P Kokoro uses). They are spread across the
line's voiced frames (loudness envelope), weighted so vowels last longer than consonants, then
smoothed for coarticulation. Output is sampled at the animatic fps in *playback* time (atempo 1.1).

run: audio/.venv/bin/python tools/lipsync.py
"""
import json, re, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from misaki import en

ROOT = Path(__file__).resolve().parent.parent
AUD = ROOT / "audio"
V7 = "--v7" in sys.argv  # v7 lines already carry their tempo in the wav
LINES = json.loads((AUD / ("lines_v7.json" if V7 else "lines_v6.json")).read_text())
TEMPO, FPS = (1.0 if V7 else 1.2), 24
VIS = ['Sil', 'PP', 'FF', 'TH', 'DD', 'KK', 'CH', 'SS', 'nn', 'RR', 'aa', 'E', 'I', 'O', 'U']
MAP = {}
for chars, v in [('pbm', 'PP'), ('fv', 'FF'), ('θð', 'TH'), ('td', 'DD'), ('kgŋ', 'KK'), ('ʧʤʃʒ', 'CH'),
                 ('sz', 'SS'), ('nl', 'nn'), ('ɹr', 'RR'), ('ɑaɐʌæIW', 'aa'), ('ɛeəᵊAɜ', 'E'),
                 ('iɪyj', 'I'), ('ɔoOQY', 'O'), ('uʊw', 'U'), ('h', 'E')]:
    for c in chars: MAP[c] = v
VOWEL = {'aa', 'E', 'I', 'O', 'U'}
OPEN = {'aa': 1.0, 'O': 0.75, 'E': 0.55, 'U': 0.45, 'I': 0.35}  # jaw opening per viseme

g2p = en.G2P(trf=False, british=False, fallback=None)


def phonemes(text):
    text = text.replace('…', ' ').replace('mylynk', 'my link').replace('Lynk', 'Link').replace('10x', 'ten x')
    ps, _ = g2p(text)
    return [MAP[c] for c in ps if c in MAP]


def track(line):
    x, sr = sf.read(AUD / line["file"])
    if x.ndim > 1: x = x.mean(1)
    hop = sr // 100
    env = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    env = np.convolve(env, np.ones(3) / 3, mode='same'); env /= env.max() + 1e-9
    voiced = env > 0.08
    ph = phonemes(line["text"])
    w = np.array([1.0 if p in VOWEL else 0.55 for p in ph]); cum = np.concatenate([[0], np.cumsum(w)]) / w.sum()
    vidx = np.cumsum(voiced) / max(1, voiced.sum())          # 0..1 position along voiced time
    n_out = int(np.ceil(len(env) / 100 / TEMPO * FPS)) + 1
    W = np.zeros((n_out, len(VIS))); jaw = np.zeros(n_out)
    for f in range(n_out):
        k = min(len(env) - 1, int(f / FPS * TEMPO * 100))
        a = env[k]
        if not voiced[k] or not ph: W[f, 0] = 1; continue
        i = min(len(ph) - 1, int(np.searchsorted(cum, vidx[k], side='right') - 1))
        v = ph[i]; W[f, VIS.index(v)] = min(1, 0.35 + a); jaw[f] = OPEN.get(v, 0.15) * min(1, 0.3 + a)
    # coarticulation: small temporal blur
    ker = np.array([0.25, 0.5, 0.25])
    W = np.stack([np.convolve(W[:, j], ker, mode='same') for j in range(len(VIS))], 1)
    jaw = np.convolve(jaw, ker, mode='same')
    frames = []
    for f in range(n_out):
        top = np.argsort(-W[f])[:2]
        frames.append([[int(j), round(float(W[f, j]), 2)] for j in top if W[f, j] > 0.05 and j != 0] + [round(float(jaw[f]), 2)])
    return {"fps": FPS, "frames": frames, "env": [round(float(env[min(len(env) - 1, int(f / FPS * TEMPO * 100))]), 2) for f in range(n_out)]}


out = {"visemes": [f"AA_VI_{i:02d}_{v}" for i, v in enumerate(VIS)], "lines": {l["id"]: track(l) for l in LINES}}
(ROOT / "web" / "assets" / ("lipsync_v7.json" if V7 else "lipsync.json")).write_text(json.dumps(out, separators=(',', ':')))
print("lipsync.json", len(out["lines"]), "lines", sum(len(v["frames"]) for v in out["lines"].values()), "frames")
