# GRIMM MARÃ: The Cursed Bestiary

Jogo de luta e ação 2D com lendas brasileiras em fantasia sombria, feito para tablet Android e navegador.

> **Comece por [`STATUS.md`](./STATUS.md):** é o documento vivo, com o que existe hoje, as decisões e o que falta. A história oficial está em [`docs/LORE.md`](./docs/LORE.md).

## O que tem

- **4 lutadores:** Curupira, Caboclo d'Água, Cuca e Ceifador Espectral, cada um com ataque, dois especiais e ULT próprios.
- **Horda:** 7 biomas, cada um com uma regra que muda a luta, e a Horda Infinita com cartas de bênção.
- **Arcade, 1x1, 2x2, Boss Rush e Treino.** Até 4 pessoas, com toque, teclado ou controle.
- **Níveis, evolução dos golpes, estrelas, troféus** e código de backup do progresso.
- Português e inglês.

## Como rodar

| Comando | Para quê |
|---|---|
| `npm install` e `npm run dev` | abrir no navegador |
| `npm test` | todos os testes (`npm test -- golpes` roda uma suíte só) |
| `npm run prova` | conferir que uma arrumação no código não mudou a luta |
| `npm run analise -- horda` | medir o equilíbrio com robôs (`duelo`, `equipe`, `infinita`, `cartas`) |
| `npm run build` | versão principal; o APK sai no GitHub Actions |
| `npm run build:y8` | pacote compacto para Y8 e itch.io |

## Onde fica cada coisa

| Pasta | O que tem |
|---|---|
| `src/engine/` | a luta: `combatEngine.ts` (regras), `fighterRenderer.ts` (desenho), `vfxSystem.ts` (efeitos), `hudSnapshot.ts` (placar), `saveManager.ts` (progresso) |
| `src/modes/` | ondas da Horda, resultado, equilíbrio e inteligência da CPU |
| `src/data/` | números: lutadores, golpes, biomas, bênçãos. Para equilibrar, comece aqui |
| `src/scenes/` e `src/components/` | telas |
| `src/styles/` | visual das telas, um arquivo por tela |
| `tests/` | testes, robôs e análises |

A luta anda sempre a 60 passos por segundo, em 640×360 lógicos (16:9), com motor próprio em React, TypeScript e Canvas. Os quadros por segundo no tablet ainda não foram medidos: o painel de desempenho, nas configurações, mostra o valor real.
