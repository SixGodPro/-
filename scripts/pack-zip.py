"""
把 dist/ 打成 EdgeOne 能识别的 zip。

关键点：ZIP 规范要求路径分隔符是正斜杠 /。
Windows 的 Compress-Archive 写出来的是反斜杠 \，
上传到 Linux 侧的平台会被当成「文件名含非法字符」拒绝。

用法：python scripts/pack-zip.py [输出文件名]
"""

from __future__ import annotations

import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "dist")
OUT = os.path.join(ROOT, sys.argv[1] if len(sys.argv) > 1 else "sixgodpro.zip")


def main() -> None:
    if not os.path.isdir(SRC):
        raise SystemExit("找不到 dist/，先跑 npm run build")

    count = 0
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for root, _dirs, files in os.walk(SRC):
            for name in sorted(files):
                path = os.path.join(root, name)
                arc = os.path.relpath(path, SRC).replace(os.sep, "/")
                zf.write(path, arc)
                count += 1

    size = os.path.getsize(OUT)
    print(f"{os.path.basename(OUT)}  条目 {count} 个  {size / 1024 / 1024:.2f} MB")

    # 自检：确认没有反斜杠
    with zipfile.ZipFile(OUT) as zf:
        bad = [n for n in zf.namelist() if "\\" in n]
    print(f"反斜杠条目: {len(bad)}（应为 0）")
    if bad:
        print("示例:", bad[:3])
        sys.exit(1)


if __name__ == "__main__":
    main()
