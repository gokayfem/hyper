"""Pack 8 H3 Max reels into 24 shots on 16 GPU texture layers."""

from pathlib import Path

import cv2
import numpy as np

site = Path("../docs/cube") if Path("../docs/cube").is_dir() else Path("docs")
d = site / "films"
d.mkdir(parents=True, exist_ok=True)
# Leave out handle frames at the actual editorial cuts (97, 94, 95, 95).
for i, (offsets, cut) in enumerate(
    zip([(3, 100), (3, 100), (3, 100), (3, 100)], [97, 94, 95, 95])
):
    video = cv2.VideoCapture(f"raw/{i}.mp4")
    frames = []
    while True:
        ok, frame = video.read()
        if not ok:
            break
        frames.append(frame)
    assert len(frames) == 192 and round(video.get(cv2.CAP_PROP_FPS)) == 24
    for j, a in enumerate(offsets):
        clip = frames[a : a + 88]
        assert len(clip) == 88 and (a > cut or a + 88 <= cut)
        # Normalise gently per shot. The two scales use the same grade.
        number = i * 2 + j
        roll = [1.034, 1.01, 1.03, 1.12, 1.06, 1.06, 1.065, 1.025][number]
        lut = np.clip(
            (np.arange(256.0) - 80) * 1.043 * roll + 80 + (roll - 1) * 65, 0, 255
        ).astype("uint8")
        for size, level, quality in [(256, "full", 92), (128, "lite", 88)]:
            tiles = [
                cv2.LUT(cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA), lut)
                for im in clip
            ]
            grid = np.vstack([np.hstack(tiles[k : k + 8]) for k in range(0, 88, 8)])
            cv2.imwrite(
                str(d / f"{level}{number}.jpg"),
                grid,
                [cv2.IMWRITE_JPEG_QUALITY, quality, cv2.IMWRITE_JPEG_OPTIMIZE, 1],
            )
        print(number, np.mean(grid, (0, 1)).astype(int))
# Two extra shots per array layer. Keep every other pixel aligned to the same
# power-of-two mip grid. Each 44-frame segment samples its own cut at ~16fps.
for i, cuts in enumerate(
    [
        [0, 72, 146, 219, 294],
        [0, 72, 146, 216, 294],
        [0, 72, 146, 217, 294],
        [0, 72, 147, 220, 294],
    ],
    4,
):
    video = cv2.VideoCapture(f"raw/{i}.mp4")
    frames = []
    while True:
        ok, frame = video.read()
        if not ok:
            break
        frames.append(cv2.resize(frame, (256, 256), interpolation=cv2.INTER_AREA))
    assert len(frames) == 294
    for j in range(2):
        batch = []
        for k in (j * 2, j * 2 + 1):
            for t in np.linspace(cuts[k] + 3, cuts[k + 1] - 4, 44):
                n = int(t)
                batch.append(
                    cv2.addWeighted(frames[n], n + 1 - t, frames[n + 1], t - n, 0)
                )
        number = i * 2 + j
        for size, level, quality in [(256, "full", 92), (128, "lite", 88)]:
            tiles = [
                cv2.resize(im, (size, size), interpolation=cv2.INTER_AREA)
                for im in batch
            ]
            grid = np.vstack([np.hstack(tiles[k : k + 8]) for k in range(0, 88, 8)])
            cv2.imwrite(
                str(d / f"{level}{number}.jpg"),
                grid,
                [cv2.IMWRITE_JPEG_QUALITY, quality, cv2.IMWRITE_JPEG_OPTIMIZE, 1],
            )
