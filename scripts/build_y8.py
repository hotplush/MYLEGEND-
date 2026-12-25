#!/usr/bin/env python3
"""
Compact HTML5 Build Packager for Web Game Portals (Y8, itch.io, CrazyGames).
Runs after `VITE_BUILD_TARGET=y8 vite build --outDir dist-y8`:
- Removes PWA-only files (`service-worker.js`, `manifest.json`) that interfere with portal iframes
- Optimizes RGBA PNG spritesheets (crisp 256-color indexed RGBA + zlib level 9, preserving exact filenames & alpha)
- Optimizes JPG backgrounds/tiles (quality=82, progressive)
- Creates `release/grimm-mara-itch.zip` (sem anúncios, para itch.io e outros portais)
- Creates `release/grimm-mara-y8.zip` (igual, mais o SDK do Y8 no index.html)
"""
import os
import re
import zipfile
from pathlib import Path
from PIL import Image

DIST_DIR = Path("dist-y8")
RELEASE_DIR = Path("release")
ZIP_PATH = RELEASE_DIR / "grimm-mara-y8.zip"
ITCH_ZIP_PATH = RELEASE_DIR / "grimm-mara-itch.zip"

# Trecho da aba "SDK Initialization" do Y8. Os dois códigos são públicos (vão na página do jogo).
# O jogo usa `window.y8Sdk` em src/platform/adBreak.ts.
Y8_SDK_SNIPPET = """
    <script src="https://cdn.y8.com/minimal-sdk/2-0/y8.min.js" async></script>
    <script>
      window.addEventListener("y8sdk.ready", function () {
        var sdk = y8.sdk();
        sdk.init(
          { appId: "6b2c7cf2382b4800e9aa6632", autoLogin: true },
          { gameId: "308415", preloadAdBreaks: "on", sound: "on", onReady: function () {} }
        );
        sdk.onAuth(function () {});
        window.y8Sdk = sdk;
      }, { once: true });
      if (window.y8 && window.y8.emitReadyEvent) window.y8.emitReadyEvent();
    </script>
"""


def write_zip(path: Path, index_html: str) -> tuple[int, int]:
    total_raw = file_count = 0
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for p in sorted(DIST_DIR.rglob("*")):
            if not p.is_file():
                continue
            rel = str(p.relative_to(DIST_DIR))
            if rel == "index.html":
                zf.writestr(rel, index_html)
            else:
                zf.write(p, arcname=rel)
            total_raw += p.stat().st_size
            file_count += 1
    return total_raw, file_count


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
    html = index.read_text(encoding="utf-8")
    write_zip(ITCH_ZIP_PATH, html)
    y8_html = html.replace("</head>", Y8_SDK_SNIPPET + "  </head>", 1)
    if y8_html == html:
        raise SystemExit("index.html sem </head>: o SDK do Y8 não entrou.")
    total_raw, file_count = write_zip(ZIP_PATH, y8_html)

    zip_mb = ZIP_PATH.stat().st_size / (1024 * 1024)
    print(f"PNG optimization : {png_before/1024/1024:.2f} MB -> {png_after/1024/1024:.2f} MB")
    print(f"JPG optimization : {jpg_before/1024/1024:.2f} MB -> {jpg_after/1024/1024:.2f} MB")
    print(f"dist-y8/ total   : {total_raw/1024/1024:.2f} MB ({file_count} files)")
    print(f"Y8 ZIP package   : {ZIP_PATH} ({zip_mb:.2f} MB)")
    print(f"itch.io package  : {ITCH_ZIP_PATH}")


if __name__ == "__main__":
    main()
