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

`StoryDialogueBox` em `src/components/pixel-ui/StoryDialogueBox.tsx` (estilos `gm-ed-dialogue-*` e `gm-story-*` em `src/styles/pixel-arcade.css`) é usado no Arcade e tem dois retratos pequenos lado a lado. A mudança é de layout: manter PULAR, teclado, controle e toque.

## Pendências

- Retratos grandes recortados (fundo transparente) ainda não existem. Os banners em `public/ui/banners_select/` têm fundo; servem de provisório.
- Falas e rótulos vêm de `docs/LORE.md` ou do dono. Não inventar.
