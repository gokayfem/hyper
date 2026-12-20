"""Spectra, 32 seconds. A small electronic piece in F minor at 120 bpm."""

from pathlib import Path

import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter, fftconvolve, sosfilt

Path("cache").mkdir(exist_ok=True)
sr = 48000
rng = np.random.default_rng(861)


def sec(d):
    return np.arange(round(d * sr)) / sr


def hz(k):
    return 440 * 2 ** ((k - 69) / 12)


def filt(x, fr):
    a = sosfilt(
        butter(
            3, fr, fs=sr, btype="band" if isinstance(fr, list) else "low", output="sos"
        ),
        rng.normal(size=len(x)),
    )
    return a / np.std(a)


mix = np.zeros((sr * 32, 2))


def add(t, a, pan=0.5):
    i = round(t * sr)
    if i < 0:
        a = a[-i:]
        i = 0
    n = min(len(a), len(mix) - i)
    if n > 0:
        mix[i : i + n] += a[:n, None] * np.sqrt([1 - pan, pan])


def voice(t, k, d, g, pan):
    x = sec(d)
    q = 2 * np.pi * hz(k) * x + 0.037 * np.sin(21 * x) + 0.114 * np.sin(4.1 * x)
    a = (
        np.sin(q)
        + 0.53 * np.sin(q * 1.0026)
        + 0.29 * np.sin(1.997 * q + 1)
        + 0.24 * np.sin(q * 3.004 + 0.2)
        + 0.09 * np.sin(q * 4)
    )
    add(t, a * np.sin(np.pi * x / d) ** 1.6 * g, pan)


def tine(t, k, v, pan=0.5):
    x = sec(2.8)
    q = x * 2 * np.pi * hz(k)
    a = 0
    for r, g in [
        (1.0, 1.0),
        (2.003, 0.34),
        (3.014, 0.145),
        (4.336, 0.085),
        (7.04, 0.058),
    ]:
        a += (
            g
            * (np.sin(q * r + 0.44 * np.exp(-20 * x)) + 0.43 * np.sin(q * r * 0.9987))
            * np.exp(-(1.1 + 1.3 * r) * x)
        )
    a += 0.083 * filt(x, 2900) * np.exp(-90 * x)
    add(t, a * v * (1.0 - np.exp(-x * 430)), pan)


def bass(t, k, v):
    x = sec(1.95)
    a = np.sin(2 * np.pi * (hz(k) * x + 2.8 * (1.0 - np.exp(-25 * x)))) + 0.27 * np.sin(
        2 * np.pi * hz(k) * 2 * x
    )
    add(t, (a + 0.18 * filt(x, 150)) * v * np.exp(-3.05 * x) * (1.0 - np.exp(-180 * x)))


def rush(t, amp=0.034, pan=0.45):
    x = sec(2.95)
    y = x - 1.83
    a = filt(x, [280, 1950]) + 0.46 * filt(x, [4900, 9300]) + 0.9 * filt(x, 170)
    add(
        t - 1.83,
        amp * a * np.exp(-(np.abs(y * (1.64 + 0.71 * np.sign(y))) ** 1.6)),
        pan,
    )


chords = [
    [29, 48, 55, 56, 63],
    [25, 48, 53, 56, 65],
    [32, 48, 51, 58, 63],
    [27, 46, 53, 55, 65],
    [29, 48, 55, 56, 63],
    [25, 48, 53, 56, 65],
    [20, 51, 56, 60, 67],
    [27, 46, 53, 55, 65],
]
for n, (k, *chord) in enumerate(chords):
    t = n * 4.0
    for j, q in enumerate(chord):
        voice(t - 1.5 + 0.19 * j, q, 6.55, 0.059, [0.23, 0.71, 0.33, 0.83][j])
    voice(t - 0.8, k + 12, 5.46, 0.119, 0.43)
    for i in range(8):
        at = t + i * 0.5
        if 13.2 < at < 16.5 or at > 30.6:
            continue
        bass(at, k if k >= 25 else k + 12, 0.26 if i % 4 == 0 else 0.1)
        if n in [1, 2, 4, 5, 6, 7]:
            x = sec(0.15)
            add(
                at + 0.25,
                0.016 * filt(x, [6400, 11300]) * np.exp(-45 * x),
                0.7 - 0.4 * (i % 2),
            )
            if i % 2:
                add(at, 0.047 * filt(x, [540, 4600]) * np.exp(-29 * x), 0.5)
    for i, c in enumerate([1, 2, 3, 1, 0, 2, 3, 2, 0, 3, 2, 1, 3, 2, 1, 0]):
        at = t + i * 0.25
        if 12.53 < at < 16.5 or at > 30:
            continue
        if n in [0, 1, 4] and i % 2:
            continue
        tine(
            at,
            chord[c] + (12 if i % 4 == 0 or n == 2 else 0),
            0.099 if i % 4 == 0 else 0.058,
            0.5 + 0.29 * np.cos(i * 2.4),
        )
        if 7.2 < at < 12.6:
            x = sec(0.065)
            add(
                at + 0.125,
                0.034 * np.sin(x * 2 * np.pi * hz(chord[c] + 24)) * np.exp(-x * 60),
                0.5 + 0.32 * np.sin(i * 4.3),
            )
for t in [0.08, 4.32, 7.83, 11.2, 13.98, 17.04, 20.62, 23.82, 26.27, 29.33]:
    rush(t, 0.039 if t in [7.83, 13.98] else 0.021, 0.4 + 0.26 * np.cos(t * 2))
for t, k in [
    (0, 65),
    (2, 72),
    (4, 68),
    (13.98, 65),
    (14.5, 72),
    (15.52, 79),
    (16.5, 77),
    (27.05, 68),
    (28.5, 70),
    (30, 65),
]:
    tine(t, k, 0.17)
for t in [0.0, 7.5, 13.98, 17.5, 23.94, 30.0]:
    bass(t, 29, 0.47)
for channel in range(2):
    x = sec(2.4)
    ir = filt(x, 5600) * np.exp(-2.12 * x) * (1 - np.exp(-x * 41))
    a = fftconvolve(mix.mean(1), ir)[: len(mix)]
    mix[:, channel] += 0.052 * a / (np.std(a) + 0.0001)
x = sec(32)
mix *= np.minimum(1, x * 13)[:, None] * np.clip((32 - x) * 0.64, 0, 1)[:, None]
write("cache/original.wav", sr, (np.tanh(mix) * 30800).astype("int16"))
