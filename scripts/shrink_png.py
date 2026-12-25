#!/usr/bin/env python3
"""Deixa os PNG do pacote mais leves, sem mexer nos originais do repositório.

Uso: python3 scripts/shrink_png.py dist

Cada PNG vira uma versão de 256 cores e é comparado com o original, já com a transparência
aplicada. Só troca se ficar menor e se a diferença for pequena; senão, o original continua.
"""
import io
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

# Diferença média (0 a 255) aceita. Acima de ~8 começam a aparecer faixas de cor em degradês.
MAX_ERROR = 7.0


def flat(img: Image.Image) -> Image.Image:
    """O que o jogador vê: a imagem sobre um fundo escuro, como na arena."""
    base = Image.new("RGBA", img.size, (24, 18, 36, 255))
    return Image.alpha_composite(base, img.convert("RGBA")).convert("RGB")


def visible_error(a: Image.Image, b: Image.Image) -> float:
    """Erro médio só onde há desenho; o fundo vazio esconderia o estrago."""
    mask = a.convert("RGBA").getchannel("A").point(lambda v: 255 if v > 8 else 0)
    if not mask.getbbox():
        return 0.0
    rms = ImageStat.Stat(ImageChops.difference(flat(a), flat(b)), mask).rms
    return sum(rms) / len(rms)


def shrink(path: Path) -> tuple[int, int, bool]:
    before = path.stat().st_size
    with Image.open(path) as src:
        img = src.convert("RGBA")
    small = img.quantize(colors=256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    buf = io.BytesIO()
    small.save(buf, "PNG", optimize=True)
    if buf.tell() >= before or visible_error(img, small) > MAX_ERROR:
        return before, before, False
    path.write_bytes(buf.getvalue())
    return before, buf.tell(), True


def main() -> None:
    if len(sys.argv) != 2 or not Path(sys.argv[1]).is_dir():
        sys.exit("Uso: python3 scripts/shrink_png.py <pasta do build>")
    if Path(sys.argv[1]).resolve() == Path(__file__).resolve().parent.parent / "public":
        sys.exit("Rode na pasta do build (dist), nunca em public: os originais ficam no repositório.")
    files = sorted(Path(sys.argv[1]).rglob("*.png"))
    with ProcessPoolExecutor(max_workers=os.cpu_count()) as pool:
        results = list(pool.map(shrink, files))
    before = sum(r[0] for r in results) / 1e6
    after = sum(r[1] for r in results) / 1e6
    kept = [str(f) for f, r in zip(files, results) if not r[2]]
    print(f"PNG: {before:.1f} MB -> {after:.1f} MB ({len(files) - len(kept)} de {len(files)} trocados)")
    if kept:
        print("Mantidos como estavam:", ", ".join(Path(k).name for k in kept[:20]))


if __name__ == "__main__":
    main()
