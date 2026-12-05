# -*- coding: utf-8 -*-
"""打包《三岛漫游 / ISLAND DAYS》为解压即玩的 zip。"""
import os
import sys
import zipfile
import hashlib
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# 仅包含游戏运行必需文件；排除 _backup / game-intro / .workbuddy
FILES = [
    "index.html",
    "three.min.js",
    "hi3d-ui.css",
    "使用说明.txt",
    "lib/GLTFLoader.js",
    "lib/SkeletonUtils.js",
    "models/fish-models.js",
    "models/hero-base.jpg",
    "models/hero-normal.jpg",
    "models/hero-rough.jpg",
    "models/hero-tex.js",
    "models/new-hero-model.js",
]

def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def main():
    stamp = datetime.now().strftime("%Y%m%d_%H%M")
    out = os.path.join(ROOT, "三岛漫游_游戏包_%s.zip" % stamp)

    missing = [f for f in FILES if not os.path.isfile(os.path.join(ROOT, f))]
    if missing:
        print("MISSING:", ", ".join(missing))
        sys.exit(1)

    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for f in FILES:
            z.write(os.path.join(ROOT, f), arcname=f)

    with zipfile.ZipFile(out) as z:
        bad = z.testzip()
        if bad:
            print("CORRUPTED:", bad)
            sys.exit(1)
        names = z.namelist()

    print("OUTPUT:", out)
    print("SIZE:", os.path.getsize(out), "bytes")
    print("MD5:", md5(out))
    print("FILES:", len(names))
    for n in names:
        print("  -", n)

if __name__ == "__main__":
    main()
