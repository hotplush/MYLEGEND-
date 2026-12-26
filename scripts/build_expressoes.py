#!/usr/bin/env python3
"""Recorta as folhas de expressões (3 colunas x 2 linhas, fundo transparente) em retratos WebP.

Uso: python3 scripts/build_expressoes.py <id_do_personagem> <folha.png>
Ordem das células: calmo, serio, furia / sorriso, dor, aura.
Saída: docs/arte/expressoes/<id>_<expressao>.webp (fora do jogo; copiar para public/ui/ quando for usar)
"""
import sys
from pathlib import Path

from PIL import Image

EXPRESSOES = ["calmo", "serio", "furia", "sorriso", "dor", "aura"]
TAMANHO = 640
SAIDA = Path(__file__).resolve().parent.parent / "docs/arte/expressoes"


def main() -> None:
    char_id, folha = sys.argv[1], Image.open(sys.argv[2])
    if folha.mode != "RGBA" or folha.getextrema()[3][0] > 0:
        raise SystemExit("A folha precisa ter fundo transparente (PNG RGBA).")
    w, h = folha.width / 3, folha.height / 2
    SAIDA.mkdir(parents=True, exist_ok=True)
    for i, nome in enumerate(EXPRESSOES):
        col, lin = i % 3, i // 3
        celula = folha.crop((round(col * w), round(lin * h), round((col + 1) * w), round((lin + 1) * h)))
        # A célula inteira é mantida para o rosto não pular ao trocar de expressão
        celula = celula.resize((TAMANHO, round(TAMANHO * h / w)), Image.LANCZOS)
        celula.save(SAIDA / f"{char_id}_{nome}.webp", quality=82, method=6)


if __name__ == "__main__":
    main()
