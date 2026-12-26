---
name: grimm-direcao-visual
description: Direção de arte de efeitos visuais (VFX) e de cenas de diálogo do Grimm Marã. Use sempre que for criar, mudar ou revisar efeito de golpe, especial, projétil, feixe, explosão, área de dano, aviso de ataque (telegraph), cor de habilidade, partícula, sprite ou tira de VFX, ou a caixa de diálogo do modo história e arcade, mesmo que o pedido diga só "o golpe está feio", "não dá para ver o que acertou" ou "quero mais imersão".
---

# Direção visual do Grimm Marã

Base: resumo do **LoL VFX Style Guide** (Riot Games) em 10 telas de `@tacogelistiriyor`, enviado pelo dono em 25/12/2026. As páginas citadas abaixo são as do guia original, conforme o resumo. O documento original não foi lido: se precisar de detalhe que não está aqui, diga isso em vez de completar.

A ideia central: **o efeito informa antes de enfeitar.** Quem joga precisa saber onde olhar, o que vai acertar, o quanto é perigoso e quando passou. Numa tela de tablet, com horda, isso decide se o golpe parece forte ou só bagunça.

## Os 8 princípios

| # | Princípio | Regra | No Grimm Marã |
|---|---|---|---|
| 1 | Uma peça principal (p. 6-7) | Cada efeito tem um elemento brilhante e nítido; o resto fica apagado e só dá o tema. | Numa área de dano, o principal é a **borda**. Faíscas e fumaça com menos alfa. |
| 2 | Tamanho real (p. 8-9) | O desenho cobre exatamente a área que causa dano: nem menos, nem mais. | Desenhar a partir do mesmo número da colisão (`radius`, `range`, `width` do módulo), somando `hurtBonus` quando valer. Fumaça menor que o `radius` engana. |
| 3 | Brilho proporcional à importância (p. 10-11) | Quanto mais o golpe pesa na luta, maior, mais claro e mais vivo. | Ataque comum < SP1 < SP2 < ULT/Overdrive. O golpe comum nunca pode competir com o especial. |
| 4 | Centro brilhante (p. 13-15) | O ponto mais claro é onde o dano é maior. Sem branco puro nem preto puro. | Os cenários são escuros: centro claro e colorido. Branco chapado parece interface. |
| 5 | Cores opostas (p. 21) | Vermelho-verde, amarelo-roxo, laranja-azul: uma domina, a outra fica apagada. | Vale para `primaryColor` e `secondaryColor` do golpe. |
| 6 | Cor diz o tipo (p. 19-24) | A cor conta que tipo de poder é. | Ver tabela de cores abaixo. |
| 7 | Forma simples (p. 28, 30) | Desenhado à mão, poucos detalhes, silhueta clara. Nada de fotografia. Golpe rápido ganha rastro borrado na direção do movimento. | Vale para sprites novos gerados por IA: pedir formas chapadas e legíveis a ~100 px. |
| 8 | Avisa, acerta, some (p. 32-36) | Aviso, depois o pico, depois um fim curto e apagado. | Aviso: `telegraph` (inimigos) e `telegraphTimer` (erupções). O resto do efeito não pode tampar o próximo golpe. |

## Cores por tipo (do resumo, adaptadas ao elenco)

O guia usa: vazio = roxo escuro; veneno = verde; cura = verde claro e amarelo; gelo = azul claro; pólvora = amarelo, vermelho e marrom; arcano = azul, ciano e roxo; sombra = verde-água; celestial = amarelo, laranja e rosa; natureza = verde e amarelo.

Antes de trocar a cor de um lutador, leia as cores atuais em `src/data/charactersDb.ts` e a paleta escolhida (`tintForPalette`): o efeito segue a paleta do jogador. Não mude a identidade de um personagem sem o dono pedir.

## Checklist antes de entregar um efeito

1. O olho sabe onde olhar primeiro?
2. Acerta só onde aparece?
3. É tão chamativo quanto é importante?
4. O ponto mais claro é o centro do perigo?
5. Se há cores opostas, uma está apagada?
6. A cor conta que poder é?
7. A forma é simples?
8. Avisa antes e some rápido?

Ao revisar, responda item por item, com o que foi visto na tela. O que não der para ver, diga que não testou.

## Onde mexer

- `src/engine/vfxSystem.ts`: projéteis, feixes, áreas, erupções, faíscas (`spawnSpecialVfx`, `spawnGroundHazard`, `spawnEruption`, `spawnHitspark`).
- `src/engine/combatEngine.ts`: `executeSkillModules` (quadro em que o golpe sai), super flash, tremor, pausa de impacto.
- `src/data/charactersDb.ts`: cores, módulos, tamanhos, `triggerFrame` e `telegraph`.
- O som de cada especial (`scripts/build_sfx.py`) é cronometrado pelo quadro do impacto. Mudou o tempo do efeito, ajuste o som junto.

Limites: o jogo roda em tablet e também em pacote compacto (< 22 MB). Respeite `lowFxMode`, não crie canvas novo por quadro e use WebP para arte nova.

## Conferir na tela

Capture o efeito no navegador sobre um cenário escuro e um claro, com inimigos em volta, e compare o desenho com a área de dano. Uma captura parada não mostra ritmo: peça ao dono para sentir o tempo no tablet.

## Diálogo

Para a caixa de diálogo (modo história e arcade), leia `references/caixa-de-dialogo.md`.
