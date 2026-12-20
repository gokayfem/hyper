import sys, time
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from functools import lru_cache

path = Path("/System/Library/Fonts")


def face(name, idx, size):
    try:
        return ImageFont.truetype(str(path / name), size, index=idx)
    except OSError:
        return ImageFont.truetype("DejaVuSans.ttf", size)


serif = face("Supplemental/Baskerville.ttc", 0, 104)
display = face("Avenir Next.ttc", 5, 82)
small = face("Avenir Next.ttc", 2, 37)
cues = [
    (0.0, 3.95, "H Y P E R", "A   F I V E - D I M E N S I O N A L   F I L M"),
    (5.53, 10.7, "Orbit a frozen moment", "X    Y    Z      /      S P A C E"),
    (11.42, 16.45, "Two directions of time", "T      /      T I M E   S L I C E"),
    (16.54, 25.8, "Six worlds, one performance", "W      /      R E A L I T Y"),
    (
        26.21,
        30.42,
        "Intersect the worlds",
        "X    Y    Z    T    W      /      S P A T I A L   B L E N D",
    ),
    (30.82, 35.96, "Nine moments at once", "T      /      T I M E   V O L U M E"),
]


@lru_cache(None)
def tile(i):
    _, _, title, over = cues[i]
    img = Image.new("RGBA", (1800, 504))
    draw = ImageDraw.Draw(img)
    draw.line((172, 213, 228, 213), fill=(255, 213, 153, 255), width=3)
    draw.text((250, 213), over, anchor="lm", fill=(254, 236, 204), font=small)
    draw.text(
        (169, 332),
        title,
        anchor="lm",
        fill=(253, 251, 245),
        font=display if not i else serif,
    )
    data = np.asarray(img.resize((900, 252), Image.Resampling.LANCZOS))
    return data[:, :, :3][:, :, ::-1].copy(), data[:, :, 3].copy()


Y, X = np.ogrid[:300, :1320]
shadow = (
    0.73 * (np.clip((300 - Y) / 300, 0, 1) ** 1.16) * np.clip((1320 - X) / 600, 0, 1)
).astype(np.float32)


def image(n):
    p = Path("cache/frames/%04d.jpg" % n)
    for _ in range(160):
        if p.exists():
            break
        time.sleep(0.5)
    img = cv2.imread(str(p), cv2.IMREAD_REDUCED_COLOR_2)
    for i, (start, end, title, over) in enumerate(cues):
        u = n / 24
        if u < start or u > end:
            continue
        k = np.clip(min((u - start) / 0.4, (end - u) / 0.41), 0, 1)
        k = k * k * (3 - 2 * k)
        if i == 0 and u < 1:
            k = 1.0
        img[-300:, :1320] = img[-300:, :1320] * (1 - k * shadow[::-1, :, None])
        col, a = tile(i)
        alpha = (a.astype("float32") / 255 * k)[:, :, None]
        img[-252:, :900] = img[-252:, :900] * (1.0 - alpha) + col * alpha
    return img


if len(sys.argv) > 1:
    for n in map(int, sys.argv[1:]):
        cv2.imwrite(
            "qa/title%d.jpg" % n,
            cv2.resize(image(n), (960, 540), interpolation=cv2.INTER_AREA),
        )
else:
    for n in range(864):
        sys.stdout.buffer.write(image(n).tobytes())
