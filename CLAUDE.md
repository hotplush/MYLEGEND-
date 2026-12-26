# CLAUDE.md — Guia de Sincronização do Repositório (`hotplush/MYLEGEND-`)

Este repositório é desenvolvido em conjunto entre o dono do projeto, **Antigravity** e **Claude**.

## Regra Obrigatória
1. **Leia [`STATUS.md`](./STATUS.md) primeiro** antes de propor ou executar qualquer alteração — ele contém o escopo vivo atual, o elenco ativo, os assets pendentes com caminhos exatos, as decisões arquiteturais e o que foi removido permanentemente.
2. **Atualize [`STATUS.md`](./STATUS.md) a cada mudança grande** (novos sprites integrados, ajustes de engine/UI, mudanças de build ou escopo), registrando data, agente e checkboxes atualizados.
3. **Branch ativa:** `mylegend-v2`.
4. **Builds oficiais:**
   - Principal / Android: `npm run build` (CI: `.github/workflows/android-apk.yml`)
   - HTML5 Compacta (Y8 / Portais, alvo < 22 MB): `npm run build:y8` (CI: `.github/workflows/build-html5-y8.yml`)
   - **Testes (rodar antes de enviar qualquer mudança):** `npm test`, perto de 40 s. Uma suíte só: `npm test -- golpes`. Medir equilíbrio: `npm run analise -- duelo`, `horda`, `infinita` ou `cartas`.
5. **Nunca reintroduzir** `lava_knight`, `obsidian_titan`, sprites V1 de `musg/` ou `curupira/`, nem GIFs pesados em `public/vs/` (usar **WebP animado** e banners `4:5` em `public/ui/banners_select/`).
6. **Lore:** a história oficial está em [`docs/LORE.md`](./docs/LORE.md). Leia antes de escrever história, diálogo, descrição de personagem ou marketing, e não invente fatos fora dela.
7. **Skills de jogo** ficam em `.claude/skills/` (origem em `.claude/third-party/README.md`). O jogo principal usa motor próprio em React + TypeScript + Canvas: use as skills como referência e **não** migre para Phaser, three.js, Godot ou outro motor sem o dono pedir.
8. **"Salvar para o computador":** quando o dono pedir para salvar algo, levar para o computador ou guardar para quando tiver um PC, grave na pasta **Programação no PC** do Google Drive dele (crie um documento lá; não coloque esse material no repositório).
9. **Antes de qualquer mudança no jogo, confira a versão.** O dono pediu isso depois de receber um APK feito de uma base antiga (25/12). Rode `git fetch origin`, liste as branches por data (`git for-each-ref --sort=-committerdate refs/remotes`) e veja se alguma tem commits que faltam na `mylegend-v2`. Se tiver, avise e junte antes de editar. `mylegend-v2` é a linha de desenvolvimento; itch.io e Y8 são pacotes gerados dela. Não deixe trabalho parado em outra branch sem avisar.
10. **Desenvolvimento x divulgação.** O jogo principal (`mylegend-v2`) é o produto, pensado para um dia sair na Steam e na Play Store. As versões do itch.io e do Y8 são versões compactas dele, só para divulgar enquanto está em desenvolvimento. **Só gere ou atualize o pacote do itch.io/Y8 quando o dono pedir** (quando ele achar que a evolução já justifica); você pode sugerir.
11. **Efeito visual e diálogo:** antes de criar ou mudar VFX ou a caixa de diálogo, use a skill `grimm-direcao-visual`.
12. **Parte do dono (sprites):** a cada mudança que use arte emprestada ou precise de arte nova, atualize [`docs/SPRITES_DO_DONO.md`](./docs/SPRITES_DO_DONO.md) no mesmo envio (caminho exato, quadros, o que o jogo usa hoje) e diga na resposta o que entrou na lista. Não gere sprites sem o dono pedir.
13. **Tudo o que depende do dono:** a cada entrega, atualize [`docs/PARTE_DO_DONO.md`](./docs/PARTE_DO_DONO.md) no mesmo envio (testes no tablet, decisões, respostas de história, contas e lojas; arte continua na lista da regra 12). Marque `[x]` o que ele já respondeu e diga na resposta final o que entrou na lista. Não deixe pedido só na conversa.
