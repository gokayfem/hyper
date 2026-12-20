import sys, numpy as np, cv2
from pathlib import Path

root = Path(sys.argv[1])
for n, i in [("stone", 19), ("breccia", 1), ("leaf", 16), ("ice", 9), ("wet", 15)]:
    for k in ["BaseColor", "Normal"]:
        if k == "Normal" and i == 1 or k == "BaseColor" and i == 9:
            continue
        p = next(root.glob("%02d-*" % i)) / (k + ".png")
        a = cv2.imread(str(p))
        a = cv2.resize(a, (1024, 1024), interpolation=cv2.INTER_AREA)
        print(n, k, a.mean((0, 1)), a.std((0, 1)))
        cv2.imwrite(
            "docs/assets/" + n + ("" if k == "BaseColor" else "N") + ".jpg",
            a,
            [cv2.IMWRITE_JPEG_QUALITY, 95],
        )
rng = np.random.default_rng(124)
a = np.zeros((1024, 1024, 3))
for i in range(9):
    m = 4 * (2**i)
    b = rng.standard_normal((m, m, 3))
    b = np.pad(b, ((2, 2), (2, 2), (0, 0)), mode="wrap")
    scale = 1024 // m
    a += (
        cv2.resize(b, (scale * (m + 4),) * 2, interpolation=cv2.INTER_CUBIC)[
            scale * 2 : scale * 2 + 1024, scale * 2 : scale * 2 + 1024, :
        ]
        * np.array([0.60, 0.85, 1.0]) ** i
    )
cv2.imwrite(
    "docs/assets/noise.png",
    np.clip(a / a.std((0, 1)) * 41 + 127, 0, 255).astype("uint8"),
)
