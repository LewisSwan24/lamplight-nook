"""Synthesise the fireworks over the river on New Year's night (plan-2.0.md J45) into assets/audio/*.ogg. Nothing from any pack.

  whistle  a shell going up: a thin whistle that climbs and fades, over a soft hiss
  boom     the burst: a low thump with a rumble after it, and a crackle of sparks

Deterministic (fixed seed). Needs numpy and ffmpeg with libvorbis. Run: py -3.12 scripts/audio/fireworks.py
How loud each plays, and when, is in app/renderer/audio/mix.ts and app/renderer/main.ts.
"""
import os
import subprocess
import tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/audio'
RATE = 44100
PEAK = {'whistle': 0.35, 'boom': 0.6}


def save(name, x):
    x = x / max(np.abs(x).max(), 1e-9) * PEAK[name]
    # Closed before ffmpeg reads it: Windows will not open a temporary file a second time while it is open.
    with tempfile.NamedTemporaryFile(suffix='.f32', delete=False) as tmp:
        tmp.write(x.astype(np.float32).tobytes())
    try:
        subprocess.run(['ffmpeg', '-v', 'quiet', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', tmp.name,
                        '-c:a', 'libvorbis', '-q:a', '3', str(OUT / f'{name}.ogg')], check=True)
    finally:
        os.unlink(tmp.name)


def band(x, lo, hi):
    """Keep lo..hi Hz, with soft edges."""
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    gain = ((f >= lo) & (f <= hi)).astype(float)
    gain = np.convolve(gain, np.hanning(31) / np.hanning(31).sum(), 'same')
    return np.fft.irfft(np.fft.rfft(x) * gain, len(x))


def whistle(rng):
    seconds = 1.0
    tt = np.arange(int(seconds * RATE)) / RATE
    f = 1400 + 1300 * (tt / seconds) ** 0.8
    tone = np.sin(2 * np.pi * np.cumsum(f) / RATE)
    # A little wobble, as a shell turns on its way up.
    tone *= 1 + 0.15 * np.sin(2 * np.pi * 9 * tt)
    hiss = band(rng.standard_normal(len(tt)), 2000, 7000)
    env = np.minimum(tt / 0.05, 1) * (1 - tt / seconds) ** 1.5
    return (0.8 * tone + 0.25 * hiss) * env


def boom(rng):
    seconds = 2.2
    tt = np.arange(int(seconds * RATE)) / RATE
    thump = np.sin(2 * np.pi * np.cumsum(70 * np.exp(-tt / 0.3) + 38) / RATE) * np.exp(-tt / 0.25)
    rumble = band(rng.standard_normal(len(tt)), 30, 300) * np.minimum(tt / 0.01, 1) * np.exp(-tt / 0.6)
    crack = band(rng.standard_normal(len(tt)), 300, 2500) * np.minimum(tt / 0.003, 1) * np.exp(-tt / 0.05)
    x = 1.0 * thump + 0.9 * rumble / max(np.abs(rumble).max(), 1e-9) + 0.5 * crack / max(np.abs(crack).max(), 1e-9)
    # The sparks crackle as they fall.
    for _ in range(60):
        at = int(rng.uniform(0.25, 1.6) * RATE)
        m = int(0.012 * RATE)
        pop = band(rng.standard_normal(m), 2500, 8000) * np.exp(-np.arange(m) / RATE / 0.003)
        x[at:at + m] += 0.12 * rng.uniform(0.3, 1) * pop / max(np.abs(pop).max(), 1e-9) * np.exp(-at / RATE / 0.8)
    return x


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(45)
    for name, make in (('whistle', whistle), ('boom', boom)):
        save(name, make(rng))
    print('wrote whistle, boom')


if __name__ == '__main__':
    main()
