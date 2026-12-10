"""Synthesise the sounds of the two streets (plan-2.0.md J20) into assets/audio/*.ogg. Nothing from any pack.

Loops, each seamless (filtered whole in the frequency domain, so it wraps round on itself, and every swell and burst
placed round the loop):
  water   the river lapping at the bank: low rushing water that swells and ebbs, small laps now and then
  street  the main street: a low town murmur, far-off voices and a few footsteps
  rain    rain: a soft hiss and many small drops
  oars    the boat ride: two strokes of the oars, each a dip, a pull and drips
One sound, played when the ducks come for the crusts:
  quack   a duck, twice
Deterministic (fixed seed). Needs numpy and ffmpeg with libvorbis. Run: py -3.12 scripts/audio/river.py
Levels and when each plays are in app/renderer/audio/ambience.ts and mix.ts.
"""
import os
import subprocess
import tempfile
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets/audio'
RATE = 44100
PEAK = {'water': 0.5, 'street': 0.4, 'rain': 0.4, 'oars': 0.5, 'quack': 0.45}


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


def band(x, lo, hi, tilt=0.0):
    """Keep lo..hi Hz, with the highs rolled off by `tilt` (0 flat, 1 like pink). Circular, so a loop stays a loop."""
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    spec = np.fft.rfft(x)
    gain = ((f >= lo) & (f <= hi)).astype(float)
    gain *= np.where(f > 0, (np.maximum(f, 1) / max(lo, 1)) ** (-tilt / 2), 0)
    # Soft edges, so nothing rings.
    gain = np.convolve(gain, np.hanning(31) / np.hanning(31).sum(), 'same')
    return np.fft.irfft(spec * gain, len(x))


def loop_sine(n, seconds, cycles, phase=0.0):
    """A slow swell that goes round a whole number of times in the loop."""
    return np.sin(2 * np.pi * cycles * np.arange(n) / n + phase)


def burst(n, at, length, rng, lo, hi, decay):
    """A short shaped burst of filtered noise placed at sample `at`, wrapping round the loop's end."""
    m = int(length * RATE)
    tt = np.arange(m) / RATE
    env = np.minimum(tt / 0.01, 1) * np.exp(-tt / decay)
    piece = band(rng.standard_normal(m), lo, hi) * env
    out = np.zeros(n)
    idx = (at + np.arange(m)) % n
    np.add.at(out, idx, piece)
    return out


def water(rng):
    seconds = 8
    n = seconds * RATE
    rush = band(rng.standard_normal(n), 60, 900, tilt=1.2)
    swell = 0.65 + 0.2 * loop_sine(n, seconds, 2) + 0.15 * loop_sine(n, seconds, 3, 1.3)
    x = rush * swell
    for _ in range(7):
        x += 0.8 * burst(n, int(rng.uniform(0, n)), 0.5, rng, 250, 1400, 0.12) * rng.uniform(0.5, 1)
    return x


def street(rng):
    seconds = 10
    n = seconds * RATE
    hum = band(rng.standard_normal(n), 40, 400, tilt=1.4)
    voices = band(rng.standard_normal(n), 300, 1500, tilt=0.8)
    # Talk comes and goes in syllables, now nearer, now further.
    talk = np.clip(loop_sine(n, seconds, 37) * 0.6 + loop_sine(n, seconds, 23, 0.7) * 0.5, 0, None)
    talk *= 0.5 + 0.5 * loop_sine(n, seconds, 2, 0.4)
    x = hum + 0.35 * voices * talk
    for _ in range(9):
        x += 0.25 * burst(n, int(rng.uniform(0, n)), 0.06, rng, 400, 3000, 0.012)
    return x


def rain(rng):
    seconds = 6
    n = seconds * RATE
    x = 0.6 * band(rng.standard_normal(n), 1500, 9000, tilt=0.6)
    for _ in range(260):
        x += rng.uniform(0.2, 1) * burst(n, int(rng.uniform(0, n)), 0.03, rng, 2000, 8000, 0.004)
    return x


def oars(rng):
    seconds = 4.4
    n = int(seconds * RATE)
    x = 0.15 * band(rng.standard_normal(n), 80, 700, tilt=1.2)
    for at in (0.0, 2.2):
        a = int(at * RATE)
        x += burst(n, a, 0.6, rng, 200, 2500, 0.18)
        x += 0.5 * burst(n, a + int(0.35 * RATE), 0.9, rng, 100, 600, 0.35)
        for drip in range(4):
            x += 0.2 * burst(n, a + int((0.9 + drip * 0.22 + rng.uniform(0, 0.08)) * RATE), 0.05, rng, 1500, 5000, 0.01)
    return x


def quack(rng):
    def one(f0):
        tt = np.arange(int(0.2 * RATE)) / RATE
        f = f0 * (1 - 0.35 * tt / tt[-1])
        phase = 2 * np.pi * np.cumsum(f) / RATE
        tone = sum(np.sin(k * phase) / k ** 0.7 for k in range(1, 12))
        nasal = band(tone, 600, 2600)
        env = np.minimum(tt / 0.015, 1) * np.exp(-tt / 0.09)
        return (0.7 * nasal + 0.3 * tone) * env
    gap = np.zeros(int(0.09 * RATE))
    return np.concatenate([one(430), gap, one(400), np.zeros(int(0.1 * RATE))])


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(20)
    for name, make in (('water', water), ('street', street), ('rain', rain), ('oars', oars), ('quack', quack)):
        save(name, make(rng))
    print('wrote water, street, rain, oars, quack')


if __name__ == '__main__':
    main()
