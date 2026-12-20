"""Stillwater / a miniature in D for bowed glass, felt keys and water."""

import numpy as np
from scipy import signal as S
from scipy.io.wavfile import write
from pathlib import Path

rng = np.random.default_rng(832)
sr = 48000
N = 36 * sr
master = np.zeros((N, 2), dtype=float)


def put(t, wave, pan=0.5):
    j = int(t * sr)
    if j < 0:
        wave = wave[-j:]
        j = 0
    m = min(len(wave), N - j)
    if m > 0:
        master[j : j + m] += wave[:m, None] * np.sqrt([1 - pan, pan])


def hz(k):
    return 440 * 2 ** ((k - 69) / 12)


def secs(n):
    return np.arange(round(n * sr)) / sr


def mist(x, freq, mode="lowpass"):
    v = S.sosfilt(
        S.butter(3, freq, btype=mode, fs=sr, output="sos"), rng.normal(size=len(x))
    )
    return v / (np.std(v) + 1e-7)


def wire(t, k, amp=0.2, pan=0.5, reverse=False):
    x = secs(4.2 if not reverse else 1.47)
    f = hz(k)
    a = np.zeros_like(x)
    for h, r in enumerate([1, 0.46, 0.19, 0.087, 0.068, 0.042, 0.018], 1):
        ph = x * 2 * np.pi * f * h * (1 + 0.000088 * h * h)
        a += (
            r
            * (np.sin(ph) + 0.51 * np.sin(ph * 1.00145 + 0.2))
            * np.exp(-x * (0.42 + 0.36 * h + 0.001 * f))
        )
    a += 0.105 * mist(x, 1570) * np.exp(-x * 70)
    a *= (1 - np.exp(-x * 311)) * np.minimum(1, (x[-1] - x) * 5)
    put(t - 1.47 if reverse else t, amp * (a[::-1] if reverse else a), pan)


def bow(t, d, k, amp, pan):
    x = secs(d)
    f = hz(k)
    v = (
        2
        * np.pi
        * f
        * (x + 0.000031 * np.sin(30 * x + pan * 3) + 0.00013 * np.sin(3 * x))
    )
    a = 0
    for n in range(1, 8):
        a = (
            a
            + np.sin(v * n + n * 0.34) * n ** (-1.47)
            + 0.57 * np.sin(v * n * 1.0028 + n * 0.68) * n ** (-1.62)
        )
    a += 0.024 * mist(x, 923)
    put(t, a * amp * np.sin(x * np.pi / d) ** 1.27, pan)


def boom(t, vol):
    x = secs(3.9)
    w = np.sin(2 * np.pi * (36.71 * x + 3.6 * (1 - np.exp(-17 * x)))) + 0.23 * mist(
        x, 135
    )
    put(t, w * vol * np.exp(-1.89 * x) * (1 - np.exp(-85 * x)))


def wind(t, f=0.018, pan=0.38):
    x = secs(2.6)
    env = np.exp(-(abs((x - 1.88) * 1.4) ** 2.2))
    put(
        t - 1.88,
        env * (mist(x, [320, 1610], "bandpass") + 0.74 * mist(x, 380)) * f,
        pan,
    )


for t, d, b, mid in [
    (0, 5.5, 38, [45, 53, 57, 64]),
    (5.5, 5.75, 34, [41, 50, 57, 62]),
    (11.25, 5.25, 31, [43, 53, 57, 62]),
    (16.5, 3.67, 38, [45, 53, 64, 69]),
    (20.17, 3.67, 41, [48, 57, 64, 67]),
    (23.84, 2.16, 33, [45, 52, 59, 64]),
    (26, 4.5, 34, [41, 50, 57, 65]),
    (30.5, 5.5, 38, [45, 52, 57, 62]),
]:
    bow(t - 1.3, d + 2.47, b, 0.158, 0.53)
    for i, k in enumerate(mid):
        bow(
            t - 1.07 + 0.15 * i,
            d + 1.86,
            k,
            0.052 + 0.009 * i,
            [0.16, 0.7, 0.28, 0.83][i],
        )
    wire(t + 0.06, b + 12, 0.22, 0.55)
    boom(t, 0.24 if t < 16 else 0.37)
for i, t in enumerate(
    [
        0.14,
        1.3,
        2.82,
        4.16,
        5.5,
        6.83,
        8.05,
        9.92,
        11.25,
        12.46,
        13.56,
        14.61,
        15.53,
        16.51,
    ]
):
    wire(
        t,
        [69, 76, 77, 72, 74, 81, 76, 69, 74, 72, 69, 65, 64, 62][i],
        0.152 if i % 2 == 0 else 0.103,
        0.32 + 0.43 * (i % 2),
    )
for i, t in enumerate(
    [5.5, 11.25, 16.5, 17.73, 19.39, 21.1, 22.82, 24.49, 26, 28.77, 30.5, 32.68]
):
    wind(t, 0.029 if i in [0, 1, 2, 8, 10] else 0.016, 0.72 if i % 2 else 0.32)
    wire(
        t,
        [74, 69, 76, 77, 81, 74, 84, 81, 77, 72, 69, 74][i],
        0.087,
        0.26 + 0.48 * (i % 2),
        True,
    )
for i, k in enumerate(
    [
        62,
        69,
        74,
        76,
        77,
        76,
        69,
        74,
        65,
        72,
        76,
        79,
        81,
        79,
        77,
        76,
        64,
        69,
        71,
        76,
        79,
        76,
        74,
        69,
        65,
        69,
        72,
        74,
        77,
        81,
        84,
        81,
    ]
):
    wire(16.54 + 0.433 * i, k, 0.107 if i % 4 else 0.18, 0.22 + 0.58 * (i % 2))
for i, k in enumerate([62, 69, 76, 81, 86]):
    wire(30.53 + 0.38 * i, k, 0.168, 0.24 + 0.12 * i)
for t in [
    0.32,
    1.05,
    1.8,
    2.49,
    3.35,
    4.62,
    11.49,
    13.42,
    14.56,
    15.9,
    21.81,
    24.4,
    28.8,
    29.61,
    30.22,
]:
    x = secs(0.92)
    put(
        t,
        mist(x, [1170, 7600], "bandpass")
        * np.exp(-7 * x)
        * (1 - np.exp(-43 * x))
        * 0.014,
        0.48,
    )
    for i in range(9):
        k = rng.uniform(450, 2400)
        put(
            t + rng.random() * 0.31,
            np.sin(6.28 * k * (x + 0.79 * x * x)) * np.exp(-40 * x) * 0.008,
            rng.uniform(0.14, 0.86),
        )
for i in range(2):
    x = secs(3.3)
    ir = mist(x, 5400) * np.exp(-x * 1.96) * (1 - np.exp(-38 * x))
    wet = S.fftconvolve(master.mean(1), np.roll(ir, int((0.024 + 0.017 * i) * sr)))[:N]
    master[:, i] += wet / (np.std(wet) + 0.001) * 0.078
    master[:, i] += 0.003 * mist(secs(36), 1640)
x = secs(36)
master *= np.minimum(1, x * 8)[:, None] * np.clip((36 - x) * 0.57, 0, 1)[:, None]
out = np.tanh(0.91 * master)
Path("cache").mkdir(exist_ok=True)
write("cache/score.wav", sr, (out * 31100).astype("int16"))
