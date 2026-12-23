#!/usr/bin/env python3
"""
Compact HTML5 Build Packager for Web Game Portals (Y8, itch.io, CrazyGames).
Runs after `VITE_BUILD_TARGET=y8 vite build --outDir dist-y8`:
- Removes PWA-only files (`service-worker.js`, `manifest.json`) that interfere with portal iframes
- Optimizes RGBA PNG spritesheets (crisp 256-color indexed RGBA + zlib level 9, preserving exact filenames & alpha)
- Optimizes JPG backgrounds/tiles (quality=82, progressive)
- Creates `release/grimm-mara-y8.zip` ready for direct upload
"""
import os
import re
import zipfile
from pathlib import Path
from PIL import Image

DIST_DIR = Path("dist-y8")
RELEASE_DIR = Path("release")
ZIP_PATH = RELEASE_DIR / "grimm-mara-y8.zip"


def optimize_png(path: Path) -> tuple[int, int]:
    before = path.stat().st_size
    if before < 16_000:
        return before, before
    try:
        im = Image.open(path)
        rgba = im.convert("RGBA")
        # 256-color FastOctree preserves crisp pixel clusters and smooth alpha
        quant = rgba.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE)
        tmp = path.with_suffix(".opt.png")
        quant.save(tmp, format="PNG", optimize=True, compress_level=9)
        after = tmp.stat().st_size
        if after < before:
            os.replace(tmp, path)
            return before, after
        tmp.unlink(missing_ok=True)
    except Exception:
        pass
    return before, before


def optimize_jpg(path: Path) -> tuple[int, int]:
    before = path.stat().st_size
    if before < 24_000:
        return before, before
    try:
        im = Image.open(path).convert("RGB")
        tmp = path.with_suffix(".opt.jpg")
        im.save(tmp, format="JPEG", quality=82, optimize=True, progressive=True)
        after = tmp.stat().st_size
        if after < before:
            os.replace(tmp, path)
            return before, after
        tmp.unlink(missing_ok=True)
    except Exception:
        pass
    return before, before


def main() -> None:
    if not DIST_DIR.exists():
        raise SystemExit("dist-y8/ not found. Run vite build --outDir dist-y8 first.")

    # Remove PWA files not suitable for sandboxed HTML5 portal iframes
    for pwa_file in ("service-worker.js", "manifest.json"):
        target = DIST_DIR / pwa_file
        if target.exists():
            target.unlink()

    # O link do manifesto daria 404 no portal, já que o arquivo saiu acima
    index = DIST_DIR / "index.html"
    html = index.read_text(encoding="utf-8")
    index.write_text(re.sub(r'\s*<link rel="manifest"[^>]*>', "", html), encoding="utf-8")

    png_before = png_after = 0
    jpg_before = jpg_after = 0

    for p in sorted(DIST_DIR.rglob("*")):
        if not p.is_file():
            continue
        ext = p.suffix.lower()
        if ext == ".png":
            b, a = optimize_png(p)
            png_before += b
            png_after += a
        elif ext in (".jpg", ".jpeg"):
            b, a = optimize_jpg(p)
            jpg_before += b
            jpg_after += a

    RELEASE_DIR.mkdir(parents=True, exist_ok=True)
    total_raw = 0
    file_count = 0
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for p in sorted(DIST_DIR.rglob("*")):
            if p.is_file():
                rel = p.relative_to(DIST_DIR)
                zf.write(p, arcname=str(rel))
                total_raw += p.stat().st_size
                file_count += 1

    zip_mb = ZIP_PATH.stat().st_size / (1024 * 1024)
    print(f"PNG optimization : {png_before/1024/1024:.2f} MB -> {png_after/1024/1024:.2f} MB")
    print(f"JPG optimization : {jpg_before/1024/1024:.2f} MB -> {jpg_after/1024/1024:.2f} MB")
    print(f"dist-y8/ total   : {total_raw/1024/1024:.2f} MB ({file_count} files)")
    print(f"Y8 ZIP package   : {ZIP_PATH} ({zip_mb:.2f} MB)")


if __name__ == "__main__":
    main()
