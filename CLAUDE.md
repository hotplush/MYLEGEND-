# CLAUDE.md — Guia de Sincronização do Repositório (`hotplush/MYLEGEND-`)

Este repositório é desenvolvido em conjunto entre o dono do projeto, **Antigravity** e **Claude**.

## Regra Obrigatória
1. **Leia [`STATUS.md`](./STATUS.md) primeiro** antes de propor ou executar qualquer alteração — ele contém o escopo vivo atual, o elenco ativo, os assets pendentes com caminhos exatos, as decisões arquiteturais e o que foi removido permanentemente.
2. **Atualize [`STATUS.md`](./STATUS.md) a cada mudança grande** (novos sprites integrados, ajustes de engine/UI, mudanças de build ou escopo), registrando data, agente e checkboxes atualizados.
3. **Branch ativa:** `mylegend-v2`.
4. **Builds oficiais:**
   - Principal / Android: `npm run build` (CI: `.github/workflows/android-apk.yml`)
   - HTML5 Compacta (Y8 / Portais, alvo < 22 MB): `npm run build:y8` (CI: `.github/workflows/build-html5-y8.yml`)
5. **Nunca reintroduzir** `lava_knight`, `obsidian_titan`, sprites V1 de `musg/` ou `curupira/`, nem GIFs pesados em `public/vs/` (usar **WebP animado** e banners `4:5` em `public/ui/banners_select/`).
6. **Lore:** a história oficial está em [`docs/LORE.md`](./docs/LORE.md). Leia antes de escrever história, diálogo, descrição de personagem ou marketing, e não invente fatos fora dela.
7. **Skills de jogo** ficam em `.claude/skills/` (origem em `.claude/third-party/README.md`). O jogo principal usa motor próprio em React + TypeScript + Canvas: use as skills como referência e **não** migre para Phaser, three.js, Godot ou outro motor sem o dono pedir.
8. **"Salvar para o computador":** quando o dono pedir para salvar algo, levar para o computador ou guardar para quando tiver um PC, grave na pasta **Programação no PC** do Google Drive dele (crie um documento lá; não coloque esse material no repositório).
