# Caixa de diálogo: referência pedida pelo dono

O dono mandou em 25/12/2026 a captura de uma cena de conversa de outro jogo como sugestão de layout. Use a **disposição**, não a arte: personagem, moldura, fonte e textos são sempre do Grimm Marã. A imagem não está no repositório (arte de terceiros, repositório público).

## Disposição

- **Faixas pretas** finas em cima e embaixo, como cinema.
- **Fundo**: o cenário do lugar, escurecido e sem disputar atenção.
- **Retrato grande** de quem fala, da cintura para cima, à esquerda, ocupando quase toda a altura e passando por cima da caixa. Contorno claro separando do fundo.
- **Placa do nome** presa no canto de cima da caixa: nome grande e, ao lado, um rótulo pequeno (origem ou título).
- **Caixa de texto** escura, semitransparente, na parte de baixo, à direita do retrato. Poucas linhas por vez.
- **Avançar** discreto no canto inferior direito.

## O que já existe

- `StoryDialogueBox` em `src/components/pixel-ui/StoryDialogueBox.tsx`, estilos `gm-talk-*` em `src/styles/pixel-arcade.css`. Aberto pela cena `arcade_story`. O jogador fala pela esquerda e o adversário pela direita, com a arte espelhada.
- Expressões em `public/ui/expressoes/<id>_<expressao>.webp`, lidas por `src/data/fighterExpressions.ts`. Cada fala pode indicar `expression`.
- Quem não tem retrato (Caranguejo Neon, Ceifador Antigo) aparece com o sprite.

## Formato das folhas

- PNG com fundo transparente de verdade, 3 colunas x 2 linhas de células iguais, personagem olhando para a direita.
- Ordem: calmo, sério, fúria / sorriso, dor, aura.
- Mesma escala e cabeça no mesmo ponto em todas as células; nada encostando na lateral da célula.
- Recorte: `python3 scripts/build_expressoes.py <id> <folha.png>`.
- **Corpo inteiro (micro cutscenes, ainda não produzido):** mesmo formato e ordem, com os pés na mesma linha em todas as células.

Falas e rótulos vêm de `docs/LORE.md`, de `charactersDb.ts` ou do dono. Não inventar.
