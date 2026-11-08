"""
占位素材生成器（开发用，不影响站点运行）。

生成内容：
  src/assets/covers/*.jpg   三首曲子的封面（方形）
  src/assets/art/*.jpg      画廊占位图（竖幅/横幅）
  public/audio/*.wav        三段可播放的合成音频

这些只是让站先"有东西可看"的占位品，之后换成自己的素材时直接替换文件即可。
用法：python scripts/generate-assets.py
"""

from __future__ import annotations

import math
import os
import struct
import wave

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COVERS = os.path.join(ROOT, "src", "assets", "covers")
ART = os.path.join(ROOT, "src", "assets", "art")
AUDIO = os.path.join(ROOT, "public", "audio")

rng = np.random.default_rng(20261102)


def hex_rgb(h: str) -> tuple[float, float, float]:
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4))  # type: ignore


def radial_glow(w: int, h: int, cx: float, cy: float, radius: float, softness: float) -> np.ndarray:
    """归一化的圆形光斑（0~1）"""
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    aspect = w / h
    dx = (xx / w - cx) * aspect
    dy = yy / h - cy
    d = np.sqrt(dx * dx + dy * dy)
    return np.clip(1.0 - (d / radius) ** softness, 0.0, 1.0) ** 2


def make_art(
    w: int,
    h: int,
    stops: list[tuple[str, float]],
    blobs: list[tuple[str, float, float, float]],
) -> Image.Image:
    """竖向渐变底 + 若干彩色光斑 + 颗粒 + 暗角"""
    # 1) 竖向渐变
    ys = np.linspace(0, 1, h).reshape(h, 1)
    canvas = np.zeros((h, w, 3), dtype=np.float32)
    n = len(stops) - 1
    for i in range(n):
        c1, p1 = stops[i]
        c2, p2 = stops[i + 1]
        c1v = np.array(hex_rgb(c1), dtype=np.float32)
        c2v = np.array(hex_rgb(c2), dtype=np.float32)
        seg = ((ys >= p1) & (ys <= p2)).astype(np.float32)[:, :, None]
        t = np.clip((ys - p1) / max(p2 - p1, 1e-6), 0, 1)
        mix = c1v * (1 - t) + c2v * t
        canvas += seg * mix[:, None, :]

    # 2) 光斑（加色混合）
    for color, cx, cy, radius in blobs:
        g = radial_glow(w, h, cx, cy, radius, 1.7)[:, :, None]
        canvas += np.array(hex_rgb(color), dtype=np.float32) * g * 0.55

    # 3) 轻微柔化（低频过渡更自然）
    canvas = np.clip(canvas, 0, 1)
    small = Image.fromarray((canvas ** (1 / 1.15) * 255).astype(np.uint8))
    small = small.resize((max(w // 4, 8), max(h // 4, 8)), Image.BILINEAR).filter(
        ImageFilter.GaussianBlur(1.2)
    )
    canvas = np.asarray(small.resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0

    # 4) 暗角
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx0, cy0 = (xx / w - 0.5) * 2, (yy / h - 0.5) * 2
    vig = np.clip(1.06 - 0.34 * (cx0**2 + cy0**2), 0.35, 1.0)[:, :, None]
    canvas *= vig

    # 5) 胶片颗粒
    grain = rng.normal(0, 0.016, (h, w, 1)).astype(np.float32)
    canvas = np.clip(canvas + grain, 0, 1)

    return Image.fromarray((canvas * 255).astype(np.uint8), mode="RGB")


# ---------------------------------------------------------------- 封面（方形）
COVER_SPECS = [
    (
        "cover-night",
        ["#0a0d1c", "#161a33", "#2a1b3d"],
        [("#ff6b57", 0.72, 0.34, 0.42), ("#4a63b8", 0.26, 0.68, 0.5)],
    ),
    (
        "cover-lantern",
        ["#1a1208", "#2e1e0c", "#3d2a12"],
        [("#ffb454", 0.44, 0.46, 0.38), ("#e07a3f", 0.74, 0.66, 0.34)],
    ),
    (
        "cover-rain",
        ["#0b1418", "#122228", "#1b2f33"],
        [("#7fd4c8", 0.34, 0.6, 0.4), ("#5b7f96", 0.7, 0.3, 0.44)],
    ),
]

# ---------------------------------------------------------------- 画廊占位图
ART_SPECS = [
    ("art-01", 1000, 1400, ["#120f1a", "#221a2e", "#382a44"], [("#e0a86a", 0.4, 0.3, 0.45), ("#7b5ea7", 0.72, 0.74, 0.5)]),
    ("art-02", 1000, 1250, ["#0d1417", "#15262b", "#20403f"], [("#8fd6b4", 0.3, 0.5, 0.42), ("#2f6b6b", 0.75, 0.28, 0.5)]),
    ("art-03", 1000, 1400, ["#1a0e0e", "#2a1414", "#3b1d18"], [("#ff8a5c", 0.6, 0.36, 0.4), ("#a33a2a", 0.28, 0.76, 0.46)]),
    ("art-04", 1000, 1150, ["#0f1013", "#1b1d22", "#2b2f38"], [("#c9c9d4", 0.5, 0.42, 0.36), ("#6a7386", 0.2, 0.7, 0.48)]),
    ("art-05", 1500, 1000, ["#0a1015", "#111d24", "#1a2e37"], [("#5fa8d3", 0.32, 0.44, 0.4), ("#e0a86a", 0.8, 0.66, 0.3)]),
    ("art-06", 1500, 1000, ["#140f14", "#221a24", "#33273a"], [("#d98cc4", 0.44, 0.6, 0.42), ("#4a63b8", 0.78, 0.32, 0.4)]),
    ("art-07", 1000, 1300, ["#101410", "#1a2418", "#26321f"], [("#b9d68f", 0.38, 0.3, 0.4), ("#5f7a3a", 0.7, 0.72, 0.44)]),
    ("art-08", 1000, 1000, ["#0e0e10", "#1a1a1f", "#2a2a33"], [("#e8e6e1", 0.5, 0.5, 0.34)]),
]


def write_jpg(img: Image.Image, path: str, quality: int = 90) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "JPEG", quality=quality, optimize=True, progressive=True)
    print(f"  {os.path.relpath(path, ROOT)}  {os.path.getsize(path) // 1024} KB")


# ---------------------------------------------------------------- 音频
SR = 22050


def envelope(n: int, attack: float, release: float) -> np.ndarray:
    a = max(int(SR * attack), 1)
    r = max(int(SR * release), 1)
    env = np.ones(n, dtype=np.float32)
    env[:a] = np.linspace(0, 1, a) ** 1.6
    env[-r:] = np.linspace(1, 0, r) ** 2.2
    return env


def note(freq: float, dur: float, amp: float, detune: float = 0.0) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n, dtype=np.float32) / SR
    f = freq * (1 + detune)
    wave_ = (
        np.sin(2 * np.pi * f * t) * 0.6
        + np.sin(2 * np.pi * f * 2 * t) * 0.16
        + np.sin(2 * np.pi * f * 3 * t) * 0.06
    )
    # 极慢的颤音，让长音不呆板
    wave_ *= 1 + 0.06 * np.sin(2 * np.pi * 0.18 * t)
    return (wave_ * amp * envelope(n, 0.9, 1.4)).astype(np.float32)


def reverb(x: np.ndarray, mix: float = 0.28, decay: float = 0.42) -> np.ndarray:
    """极简反馈延迟，冒充一点空间感"""
    d = int(SR * 0.09)
    tail = np.zeros_like(x)
    for k in range(1, 6):
        sh = d * k
        if sh >= len(x):
            break
        tail[sh:] += x[:-sh] * (decay**k)
    return x + tail * mix


def track(chords: list[list[float]], root_shift: float, dur_per_chord: float, path: str) -> None:
    total = int(SR * (dur_per_chord * len(chords) + 2.5))
    buf = np.zeros(total, dtype=np.float32)
    pos = 0
    for chord in chords:
        seg = np.zeros(int(SR * dur_per_chord) + int(SR * 2.0), dtype=np.float32)
        for i, f in enumerate(chord):
            v = note(f * (1 + root_shift), dur_per_chord + 1.8, 0.17 / (1 + i * 0.35), detune=(i - 1) * 0.0012)
            seg[: len(v)] += v
        end = min(pos + len(seg), total)
        buf[pos:end] += seg[: end - pos]
        pos += int(SR * dur_per_chord)

    buf = reverb(buf, mix=0.3)
    peak = float(np.max(np.abs(buf))) or 1.0
    buf = (buf / peak * 0.72).astype(np.float32)
    pcm = (buf * 32767).astype("<i2")

    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(pcm.tobytes())
    print(f"  {os.path.relpath(path, ROOT)}  {os.path.getsize(path) // 1024} KB")


# Dm9 / Bbmaj7 / Fmaj7 / Am7 之类，柔和一点
AUDIO_SPECS = [
    ("night-drive", [[146.83, 220.00, 261.63, 329.63], [116.54, 174.61, 220.00, 293.66], [130.81, 196.00, 246.94, 311.13], [146.83, 220.00, 261.63, 349.23]], 0.0, 5.0),
    ("paper-lantern", [[174.61, 261.63, 329.63, 392.00], [196.00, 293.66, 349.23, 440.00], [155.56, 233.08, 311.13, 392.00], [174.61, 261.63, 329.63, 392.00]], 0.0, 5.5),
    ("after-rain", [[130.81, 196.00, 261.63, 392.00], [110.00, 164.81, 220.00, 329.63], [146.83, 220.00, 293.66, 349.23], [123.47, 185.00, 246.94, 369.99]], 0.0, 5.0),
]


def main() -> None:
    print("封面：")
    for name, stops, blobs in COVER_SPECS:
        write_jpg(make_art(1000, 1000, list(zip(stops, [0.0, 0.5, 1.0])), blobs), os.path.join(COVERS, f"{name}.jpg"))

    print("画廊：")
    for name, w, h, stops, blobs in ART_SPECS:
        write_jpg(make_art(w, h, list(zip(stops, [0.0, 0.5, 1.0])), blobs), os.path.join(ART, f"{name}.jpg"))

    print("音频：")
    for name, chords, shift, dur in AUDIO_SPECS:
        track(chords, shift, dur, os.path.join(AUDIO, f"{name}.wav"))


if __name__ == "__main__":
    main()
