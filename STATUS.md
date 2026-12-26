# STATUS DO PROJETO — GRIMM MARÃ (MYLEGEND V2)

> **Fonte única de verdade para o escopo atual e sincronização entre agentes (Antigravity + Claude).**
> **Regra obrigatória:** Sempre ler este arquivo antes de mexer no repositório e atualizar as seções abaixo a cada mudança grande (features, assets integrados, builds, refactors ou remoção de sistemas).

- **Última atualização:** `2026-12-26`
- **Branch ativa de desenvolvimento:** `mylegend-v2` (única linha de desenvolvimento; ver "Branches" abaixo)
- **Último agente a editar:** `Claude`
- **O que depende do dono** (testes, decisões, história, lojas): [`docs/PARTE_DO_DONO.md`](./docs/PARTE_DO_DONO.md), lista única, atualizada a cada entrega
- **Lore oficial:** [`docs/LORE.md`](./docs/LORE.md) (deuses Tragédia e Comédia, receptáculos, núcleos)
- **Skills de jogo para os agentes:** 20 selecionadas em `.claude/skills/` (não entram nas builds). Guia de instalação para PC no Google Drive do dono, pasta **Programação no PC**
- **Status das Builds CI (GitHub Actions):**
  - `Build HTML5 Compact (Y8 / Portals)` (`.github/workflows/build-html5-y8.yml`) → **VERDE** · Pacote `grimm-mara-html5-y8.zip`: **18.76 MB**
  - `Android APK Builder (Capacitor)` (`.github/workflows/android-apk.yml`) → **VERDE** · APK: **28 MB** (antes 52)
  - `Testes do jogo` (`.github/workflows/testes.yml`) → **VERDE** · 216 testes

---

## 0. Branches (conferir ANTES de qualquer mudança)

- O jogo já se ramificou mais de uma vez. Antes de editar: `git fetch origin`, listar as branches por data e conferir se alguma tem commits que faltam na `mylegend-v2`. Se tiver, avisar o dono e juntar antes de começar.
- `mylegend-v2` = **desenvolvimento** (o produto; alvo futuro: Steam e Play Store). Os pacotes do itch.io e do Y8 são versões compactas dela, para divulgação (`npm run build:y8`). **Só atualizar esses pacotes quando o dono pedir.**
- `2026-12-25`: `claude/focused-hamilton-rrkc2a` (Horda em 7 biomas, inimigos novos, banners HD, inglês, itch/Y8) foi juntada na `mylegend-v2`. Antes disso, o APK `2.3` enviado em 25/12 saiu de uma base antiga de 23/12.
- O sistema isométrico (`hotplush/grimm-mara-iso`) é separado e não entra neste jogo.

---

## 1. Estratégia Atual (Dual Track)

1. **Track A — Build HTML5 Compacta (Y8 / Portais Web):**
   - Objetivo: publicar rapidamente uma versão polida e leve (**alvo < 22 MB** no ZIP) na Y8 e portais HTML5, alimentando microatualizações a partir do projeto principal.
   - Comando: `npm run build:y8` (gera `dist-y8/` + `release/grimm-mara-y8.zip` via `scripts/build_y8.py`).
   - Desativa automaticamente o `service-worker.js` em `src/main.tsx` (`VITE_BUILD_TARGET=y8`) para evitar conflito em iframes da Y8.
2. **Track B — Jogo Principal (Evolução Completa + Android APK):**
   - Objetivo: continuar evoluindo o jogo completo (novos chefes, mini-inimigos, sistemas, modos e APK Capacitor para Galaxy Tab S9 FE).
   - Comando: `npm run build` / `npm run cap:sync`.

---

## 2. Estado Atual do Elenco, Inimigos & Chefes

### Jogáveis Ativos (4 Lendas — `PLAYABLE_CHARACTERS`)
| ID (`CharacterId`) | Nome | Pasta de Sprites | Status Atual |
|---|---|---|---|
| `soul_reaper` | Ceifador Espectral | `public/sprites/v2/ceifador/` | V2 HD · Escala travada e calibrada (`targetHeight: 94`, `scaleOverride` em `run/dash/attack/heavy`) |
| `musg` | Caboclo d'Água | `public/sprites/v2/caboclo/` | V2 HD · ID `musg` preservado para compatibilidade de saves |
| `curupira` | Curupira | `public/sprites/v2/curupira/` | V2 HD · `01_idle`, `02_walk`, `03_run` e `04_jump` reais integrados (8×1 / 6×1) |
| `cuca` | Cuca | `public/sprites/v2/cuca/` | V2 HD · Completa (falta corrigir `04_jump` e `07_heavy`) |

### Inimigos & Chefe Final (Temporários até criação dos inimigos novos)
| ID (`CharacterId`) | Papel | Altura Lógica | Sprites Usados |
|---|---|---|---|
| `neon_crab` | **Chefe intermediário** (Arcade luta 4 · chefe da Horda fase 4 · Boss Rush II) — fora da seleção até o sprite novo (lançamento posterior) | `88px` | `public/sprites/crab/` |
| `crab_drone` | Micro-inimigo Horda (Pequeno) | `44px` | `public/sprites/crab/` |
| `crab_medium` | Inimigo Horda (Médio) | `62px` | `public/sprites/crab/` |
| `crab_giant` | Inimigo Horda / Mini-Chefe (Grande) | `82px` | `public/sprites/crab/` |
| `reaper_boss` | **Chefe Final** (Arcade / Horda / Boss Rush) | `88px` | `public/sprites/reaper/` (Antigo Ceifador V1 multi-quadro + 3 VFX) |
| `bucha` | Horda: bando — Fraco, ataca em grupo | `70px` | `public/sprites/v2/inimigos/bucha/` |
| `corredor` | Horda: investida (Avançador) — Dash com aviso | `66px` | `public/sprites/v2/inimigos/corredor/` |
| `atirador` | Horda: distância — Tiro devolvível com Parry | `72px` | `public/sprites/v2/inimigos/atirador/` |
| `guarda_lamina` | Horda: escudeiro — Bloqueia só de frente (falta arte de defesa) | `78px` | `public/sprites/v2/inimigos/guarda_lamina/` |
| `bruto` | Horda: pesado — Golpe avisado (420 ms) e guarda quebrável | `92px` | `public/sprites/v2/inimigos/bruto/` |
| `urubu` | Horda: voador — Mergulho | `74px` | `public/sprites/v2/inimigos/urubu/` |

### Removidos Permanentemente (NÃO reintroduzir)
- `lava_knight` (Cavaleiro estático) e `public/sprites/lava-knight.png`
- `obsidian_titan` (Chefe estático) e `public/sprites/bosses/`
- Sprites V1 antigos: `public/sprites/musg/`, `public/sprites/curupira/`, `public/sprites/neon-crab.png`
- GIFs/Tiles V1 antigos: `gif_curupira.gif`, `gif_musg.gif`, `gif_soul_reaper.gif`, `gif_neon_crab.gif`, `tile_curupira.jpg`, `tile_musg.jpg`, `tile_soul_reaper.jpg`
- UI morta & lixo de raiz: `public/ui/logo_esoteric_battle.png`, `public/ui/banners/`, `apk/`, `android-ci/`

---

## 3. O que JÁ foi Concluído (Sprint de Polimento Y8)

- [x] **Limpeza completa do repositório e `public/`** (82 MB → 41 MB bruto; `service-worker.js` v15 sincronizado com 0 links quebrados).
- [x] **Compactação dos 9 BGMs (`public/audio/bgm/*.mp3`):** removidas capas embutidas e reencodados em loop suave 64 kbps (`27.19 MB → 4.57 MB`).
- [x] **Modo Versus em WebP animado:** `gif_neon_crab.gif` (4.56 MB) convertido para `public/vs/vs_neon_crab.webp` (933 KB).
- [x] **Nova Tela de Seleção (`SelectScene.tsx` + `06-selecao.css`):** centro trocado de `<PixelPortrait />` para **Banner vertical 4:5 HD** (`public/ui/banners_select/<id>.webp`) em Solo e **2 banners 4:5 lado a lado com VS** no Fight 1×1 (com espelhamento automático do P2).
- [x] **Correção de escala do Ceifador V2 (`spriteNormalizer.ts` + `charactersDb.ts`):** travamento de escala para `preserveUniformScale` + `scaleOverride` por estado.
- [x] **Mitigação automática de VFX cortados (`featherClippedVfxEdges` em `spriteNormalizer.ts`):** suaviza cortes retos no teto/laterais dos VFX sem alterar quadros limpos + explosão radial de partículas no fim da vassoura da Cuca (`combatEngine.ts`).
- [x] **Pipeline HTML5 Y8 (`scripts/build_y8.py` + `build-html5-y8.yml`):** gera ZIP otimizado de **15.93 MB** pronto para upload.
- [x] **Pack de correções dos lutadores (Claude):** 12 fichas/VFX com fundo verde removido, quadros separados sem vazamento e escala igual às fichas existentes + 4 banners 4:5 HD (720×900). ZIP Y8 local: **16.79 MB**.
- [x] **Caranguejo Neon virou vilão (Claude):** `playable: false`, IA multi-fase, 88px. Para relançar como lutador: `playable: true` em `charactersDb.ts`, devolver o ID em `expansionPacks.ts` e rever `targetHeight` (era 62), `aiProfile` e `isBoss`.

- [x] **Horda etapa 1 — Selva Gótica (Claude, 2026-12-23):** 3 ondas (24 inimigos), bênção entre ondas, barra de vida nos inimigos, borda vermelha ao levar dano, progresso da onda e resultado com tempo e combo. **Todos os números ficam em `src/data/hordeConfig.ts`.** Biomas 02–07 estão na lista sem ondas ("em breve"). ZIP Y8 local: **18.29 MB**.
- [x] **Horda etapa 2 — Estrelas e recordes (Claude, 2026-12-23):** 3 metas por bioma (vencer, 50% de vida, combo de 20) em `hordeConfig.ts`; cada estrela fica guardada e soma entre partidas; melhor tempo e score no save (`campaign.records`); aviso de meta de combo durante a luta; derrota mostra onda e inimigos que faltavam. Saves antigos são preservados.
- [x] **Horda etapa 3 — Mapa dos 7 biomas (Claude, 2026-12-23):** `src/scenes/HordeMapScene.tsx` (Título → Mapa → Lutador → Luta). Resultado com PRÓXIMA FASE / REFAZER / MAPA e aviso de lutador liberado e bioma aberto. Bioma 02 (Igapó) com ondas **provisórias**, que serão ajustadas na etapa 5; libera o Caboclo. Biomas 03–07 "em breve".
- [x] **Textos da luta na fonte Cinzel** (antes Press Start 2P), sem sobrepor frases, em todos os modos.
- [x] **Aviso de troféu virou faixa fina no rodapé** e só aparece na luta e no resultado, sem cobrir título, pausa ou botões.
- [x] **Horda etapa 4 — XP e nível por lutador (Claude, 2026-12-23), só na Horda:** números em `HORDE_LEVELS` (`src/data/hordeConfig.ts`), provisórios. Nível máx. 10; SP1 no 1, SP2 no 3, ULT no 5; vida e ataque com ganho decrescente (nível 10: +18% e +14%). XP salvo em `campaign.xp`, entregue no fim da luta (vitória ou derrota). Nível visível no HUD, na seleção e no resultado.
- [x] **Horda etapa 5 — Biomas 02 a 06 (Claude, 2026-12-23):** um desafio por bioma (02 voadores, 03 fogo cruzado e erupções, 04 escudos, 05 Brutos, 06 todos), líder maior no fim, dica no mapa (`tip`). Números em `src/data/hordeConfig.ts`. Caranguejos fora até o sprite novo. Bioma 07 segue "em breve".
- [x] **Só o Curupira começa livre na Horda:** Caboclo no 02, Cuca no 05, Ceifador no 07 (que ainda não abre). Retratos com cadeado no mapa e no resultado. Outros modos continuam livres.
- [x] **Abertura leve no APK:** tela de início só com a arte de fundo (sem canvas nem sprites). Sprites carregados por luta (`src/data/battleCast.ts` + `spriteNormalizer.prepare`) na tela VS. **Não voltar a usar um "preloadAll".** Música: só a faixa em uso. Service worker desligado no app nativo.
- [ ] **Arte da tela de início em alta (pendente, do dono):** `public/ui/title/title_bg.webp`, 2400×1080, até 500 KB, lado esquerdo escuro e livre para o menu. Os fundos atuais têm só 800×450. Depois: os 7 fundos em 1600×900.
- [ ] **Legibilidade (adiado pelo dono):** nomes dos golpes na luta (6,5 px), textos da seleção (7–9 px), pausa (39 px) e abas de lote abaixo do ideal de 11 px / 44 px.
- [x] **Lutador preso por bioma vale só na Horda** (`unlocks` em `hordeConfig.ts`: Caboclo 02, Cuca 05, Ceifador 07). Enquanto o bioma não tiver ondas, o lutador fica livre.
- [x] **Lote 01 = Lendas do Brasil** (4 lutadores + Caipora e Corpo Seco em breve); Lotes 02 e 03 bloqueados.
- [x] **Correção no Boss Rush/Horda:** chefe que entrava sozinho na onda era dado como vencido no mesmo quadro.
- [ ] Testar toque, desempenho e APK no aparelho real.

---

### 2026-12-23 · Peso dos golpes e limpeza do cenário antigo (Claude)
- [x] **Só bater não ganha mais** no Difícil e no Insano: `HIT_WEIGHT` em `src/modes/fightBalancer.ts` (repetir a sequência comum perde dano, o rival reage e empurra, escapa de agarrão repetido e bate mais forte). Especial, agarrão, golpe carregado e dash zeram a repetição. Não vale para inimigo comum, Treino nem P2 local.
- [x] **Normal também endurecido:** a CPU agora defende um pouco e revida, sem esquivar (`AI_SKILLS.normal`).
- [x] Ceifador do bioma 07 com mais vida e dano (`HORDE_BOSS`); desafiantes do 02 e 05 com mais vida.
- [x] **Cenário procedural da beta removido** de `pixelArenaRenderer.ts` (−630 linhas): era montado a cada luta por baixo das artes atuais e aparecia no início enquanto a arte carregava. Agora só o cenário da luta é carregado, durante o VS. **Não reintroduzir.**
- [x] Som: pedidos repetidos da mesma música dividem um só carregamento.

---

### 2026-12-23 · Inglês e tela de VS da Horda (Claude)
- [x] **Jogo em inglês e português.** O texto em português fica no código dentro de `t('...')` (ou t`...${valor}`); o inglês fica em `src/i18n/en.ts`. Abre no idioma do aparelho e troca em Configurações › Tela & UI. **Todo texto novo na tela precisa de `t()` e de uma entrada em `en.ts`.** Vozes gravadas não mudam.
- [x] **Tela de VS da Horda:** biomas sem desafiante (01, 03, 04, 06) mostram os próprios inimigos no cenário, não mais o Ceifador antigo com etiqueta BOSS.

---

## 3.1 Versão 2.3 — 1ª atualização: peso do combate (`2026-12-25`, Claude)

- [x] Congelamento no impacto maior (4 a 9 quadros), tremor de tela corrigido (a força não voltava a zero) e reação visual no alvo (achata, inclina, vibra).
- [x] Hitbox corpo a corpo soma a largura do alvo (`HURT_BONUS` em `combatEngine.ts`); `reaper_boss.attackRange` 76 → 62.
- [x] **Só Horda/Boss Rush:** inimigo comum fica preso no combo (≥22 quadros), é arremessado no 3º golpe e na morte.
- [x] **Só Horda/Boss Rush:** golpe básico avança até o alvo e vira para quem está colado nas costas (quando o direcional está solto).
- [x] **Só Horda:** inimigos surgem 38% mais rápido, até 7 na tela (Boss Rush mantém o ritmo). O bando em dobro foi retirado em 25/12.
- [x] Ataque básico de Ceifador, Caboclo e Cuca de 18 para 22 fps.
- [ ] Teste do dono no Galaxy Tab: sensação e dificuldade. Em teste automático a fase 1 ficou bem mais fácil.
- [x] Som: efeitos trocados por gravações CC0 do Kenney (82 arquivos `.ogg` em `public/audio/sfx/`), com um som próprio para cada um dos 27 golpes especiais e um para cada um dos 6 inimigos novos da Horda. Para ajustar, editar `scripts/build_sfx.py` e gerar de novo. O sintetizador continua só como reserva se um arquivo não carregar. Não usar Sonniss/GDC no repositório: ele é público.
- [ ] Teste de ouvido do dono no Galaxy Tab (volumes e timbre de cada especial).
- Trilhas, vozes e narrador não mudaram.
- [x] **Horda mais difícil** (25/12): sem giro automático para as costas, sem bucha em dobro, atordoamento longo só no finalizador. Robô só atacando (40 partidas, onda 1, bioma 01): 44% de vida perdida (antes 0%, lançamento 77%). Quem se vira para o inimigo quase não perde vida, como no lançamento. Se ainda estiver fácil, o próximo ajuste é reduzir o avanço automático.
- [x] Skill `grimm-direcao-visual` (resumo do LoL VFX Style Guide + referência da caixa de diálogo pedida pelo dono).
- [x] Área desenhada = área de dano nos especiais (ver 3.2). Os outros itens da skill ainda não foram revisados golpe a golpe.
- [x] **Retratos de busto retirados do Arcade e do 1x1** (25/12): o dono testou e achou comprimido, sem profundidade e fora do foco do jogo. **Não recolocar retratos ou conversas nos modos de luta.** Ficam só para a campanha / futuro modo história.
- [ ] Guardado para o modo história: cena `StoryDialogueBox` (cena `arcade_story`, sem nenhum caminho até ela) e expressões em `docs/arte/expressoes/`, fora do pacote do jogo.
- [ ] O dono vai fazer os personagens de **corpo inteiro**, recortados, e mostrar como quer usar. Esperar por ele antes de mexer nessas telas.
- [ ] **Play Store:** o dono quer uma versão **freemium** do jogo. Modelo ainda não definido.

---

## 3.2 Base: testes, save, golpes, IA e equipe (`2026-12-25`, Claude)

- [x] **Testes automáticos** em `tests/` (`npm test`, 41 testes, perto de 40 s): combate, golpes, modos, equipe, IA, save, telas e arquivos. Rodam no motor de verdade, com robôs jogando, e também no GitHub a cada envio (`.github/workflows/testes.yml`). `npm run analise` só mede o equilíbrio.
- [x] **Cópia do progresso:** Configurações › Tela & UI › CÓPIA DO PROGRESSO (guardar ou restaurar por código de texto). O jogo também guarda sozinho a última cópia boa e volta para ela se o save principal estragar.
- [x] **Golpes acertam onde aparecem.** Nos especiais em área e nos raios, desenho e dano saem do mesmo número (`burstReach` e `beamReach` em `vfxSystem.ts`). Antes o dano chegava a 62 px além do desenho; agora no máximo 12. O alcance para a frente quase não mudou; o SP3 do Ceifador, da Cuca e o SP2 do Crab pegam menos para trás. **Ao criar golpe novo, use o mesmo caminho: o teste `golpes` reprova se o desenho não encostar.** Faísca de acerto sai no corpo atingido, não no meio do caminho.
- [x] **Rival do 1x1 (`src/modes/duelBrain.ts`):** vê com atraso, lembra o que o jogador repete, recua para atrair, pune golpe errado, defende, agarra quem só defende e revida depois de defender. Fica parado 9 a 18% do tempo (antes 26 a 40%). A dificuldade média ficou igual no teste com robôs; o que mudou foi o jeito de lutar. Dano da CPU no duelo baixou para 1,3 / 1,4 / 1,55.
- [x] **Horda (`src/modes/hordeDirector.ts`):** os inimigos atacam por turnos e cercam pelos dois lados.
- [x] **Chefes da Horda** com menos vida e dano (`HORDE_BOSS`, `HORDE_CHALLENGE`): o salto de dificuldade nos biomas 02, 05 e 07 era grande demais.
- [x] **Até 4 lutadores:** Horda em equipe de 2 a 4 e luta 2x2, escolhidos na tela de lutador. Cada controle ligado assume um parceiro; sem controle, a CPU joga. Quem cai volta na onda seguinte (`SQUAD_RULES` em `combatEngine.ts`).
- [x] **APK mais leve:** `scripts/shrink_png.py` reduz os PNG só dentro do pacote (51 → 26 MB). Os originais não mudam.
- [x] Corrigidos: partida da Horda que nunca terminava quando o roubo de vida curava o jogador já caído; luta que não acabava com morte por veneno ou fogo; emenda visível no cenário da frente quando a câmera anda.

### Análise da campanha (Horda e Arcade)
Robôs, não pessoas: servem para comparar, não para dizer a dificuldade exata. "Bom" = reage em 0,25 s; "apertador" = só aperta ataque.

| Horda, vitórias do robô bom | 01 | 02 | 03 | 04 | 05 | 06 | 07 |
|---|---|---|---|---|---|---|---|
| Normal | 100% | 63% | 100% | 100% | 81% | 100% | 25% |
| Difícil | 100% | 63% | 100% | 100% | 69% | 100% | 0% |
| Insano | 88% | 19% | 81% | 100% | 19% | 88% | 6% |

- [ ] **Biomas 01, 03, 04 e 06 estão fáceis:** até o apertador vence 94 a 100% das vezes. O desafio vem só do lutador no fim dos biomas 02, 05 e 07.
- [ ] **Bioma 07 no Difícil e no Insano** quase não foi vencido pelos robôs (nível de lutador abaixo do 10). Precisa de teste do dono antes de mexer mais.
- **Arcade** usa o mesmo rival do 1x1: o robô bom vence 60% no Normal, 20% no Difícil e 8% no Insano; o apertador, 0%.
- **Equipe vale a pena:** todas as partidas terminaram e 4 lutadores custam cerca de 12% a mais de desenho por quadro. A Horda ficava fácil com 4; resolvido na seção 3.3.
- [ ] Testar no Galaxy Tab: equipe com controles Bluetooth de verdade, desempenho com 4 lutadores e a sensação do novo rival.

---

## 3.3 Dificuldade por equipe, acerto com vários e evolução (`2026-12-25`, Claude)

- [x] **A Horda cresce com a equipe** (`HORDE_TEAM` em `hordeConfig.ts`): número de inimigos, vida, vida do chefe, dano, quantos cabem na tela e quantos atacam juntos. Vale igual para parceiro humano ou CPU. O XP não se multiplica com os inimigos a mais. **Jogando sozinho nada mudou.**

| Vitórias dos robôs (12 partidas cada) | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Normal, bioma 05 | 75% | 100% | 100% | 100% |
| Normal, bioma 07 (antes) | 42% | 92% | 92% | 100% |
| Normal, bioma 07 (agora) | 33% | 42% | 42% | 58% |
| Difícil, bioma 07 (agora) | 8% | 8% | – | 0% |

- [x] **Acerto com vários jogadores:** o golpe acerta igual em qualquer vaga, a área acerta cada um uma vez só e a equipe não se machuca (testado). Corrigido:
  - A pausa de impacto congela só quem bateu e quem apanhou. Antes parava a partida inteira: 25 a 30% do tempo com 4 lutadores, agora 1 a 5%. Sozinho e no 1x1 continua como era.
  - O combo da tela, a estrela de combo, os troféus e o tutorial contam só o P1 (antes somavam a equipe).
  - Projétil teleguiado segue o inimigo mais perto à frente, não o primeiro da lista.
  - Agarrão de inimigo usa a força do inimigo, não o bônus de dano do jogador.
  - Cristal recarrega a equipe toda; coração cai se qualquer um estiver ferido; erupção do cenário mira em qualquer um.
  - Vibração vai para o controle de quem bateu ou apanhou. Parceiros da CPU se dividem entre os inimigos e não param a tela no especial.
- [x] **Evolução dos golpes** (`src/data/skillEvolution.ts`, tela `SkillEvolution.tsx`): na Horda, botão EVOLUIR ao lado do nível. 4 trilhas por lutador (ataque e carga, SP1, SP2, ULT), 3 passos cada, custo 1, 1 e 2. Pontos: 1 por nível e 1 a cada 3 estrelas; nível 10 com todas as estrelas completa tudo. Devolver pontos é grátis. Save antigo abre normal e já recebe os pontos dos níveis que tem.
  - **Para acrescentar um passo ou mudar um valor**, edite as listas `TRACKS` e `SKILL_RULES`. O tamanho do desenho e do dano muda junto; o teste `golpes` confere também os golpes evoluídos.
  - Medição no Insano, bioma 05, nível 10: sozinho vence 8% sem evoluir e 33% completo; com 4, 58% e 100%.
  - Só vale na Horda. 1x1, Arcade e Boss Rush continuam sem evolução, para a luta ser justa.
- [ ] Testar no Galaxy Tab: a dificuldade com pessoas de verdade em cada vaga, a vibração por controle e a sensação da pausa de impacto em equipe.

---

## 3.4 Save e versão prontos para virar aplicativo (`2026-12-25`, Claude)

- [x] **O progresso fica em dois lugares no APK:** navegador interno e área de dados do app (`@capacitor/preferences`, em `src/platform/nativeSave.ts`). Cada gravação tem um número (`rev`); ao abrir, vale a mais nova. Site, itch.io e Y8 seguem como eram.
- [x] **Nada é apagado em silêncio:** save de versão mais nova não é regravado; save ilegível fica guardado em `..._damaged`; se não der para gravar, o menu avisa (`SaveNotice.tsx`).
- [x] **Menos gravação no meio da luta:** parry, quebra de defesa e recorde de combo gravam juntos a cada 2 s, e na hora se o app sair da tela.
- [x] **Saves de verdade de 5 versões** (14/12 até a de evolução) em `tests/fixtures/saves`: todos abrem com o progresso inteiro. **Ao lançar versão nova, acrescente um save dela.**
- [x] **Lutador novo salva sozinho:** a lista de ids sai de `charactersDb.ts` (antes era uma segunda lista, fácil de esquecer).
- [x] **Número do app cresce a cada APK** (`versionCode`): não dá para instalar uma versão antiga por cima da nova. A versão mostrada vem do `package.json` (2.3.0).
- **Regras para não quebrar o progresso:** não mude o id de lutador; bioma, trilha de evolução e baú novos entram sempre no FIM da lista; se mudar custo ou quantidade de passos e os pontos não fecharem, o jogo devolve os pontos daquele lutador.
- [ ] Decidir antes da Play Store: o id do app (`com.hotplush.mylegend`) não muda depois de publicado; e a chave de assinatura da loja, que é outra. Como a chave muda, quem joga o APK de teste precisa levar o progresso pelo código (GUARDAR / RESTAURAR).
- [ ] Freemium: compra e item pago não podem depender deste save, que fica no aparelho e pode ser editado. Use a confirmação da própria Play Store.
- [ ] Conferir no Galaxy Tab: atualizar por cima do APK atual e ver o progresso no lugar. A cópia do app foi testada com um aparelho simulado, não num Android de verdade.

---

## 3.5 Auditoria: o que falta e onde ampliar (`2026-12-25`, Claude)

Medido com o robô bom no Normal, só tempo de luta (sem menus). Nada disto foi implementado; a ordem é sugestão e espera a escolha do dono.

- **Pouco conteúdo na Horda:** os 7 biomas somam 5 a 8 min de luta (7 a 9 partidas) e o nível 10 chega em 9 a 11 min (13 a 15 partidas). Depois disso não há motivo para voltar.
- **Bênçãos entre ondas:** são só 3, sempre as mesmas, e todas mudam só número (`HORDE_UPGRADES`).
- ~~**Energia sem decisão**~~ (feito, ver 3.9): todo especial tem `energyCost`, mas o motor nunca cobra. A barra enche sozinha e o OVERDRIVE sai no próximo especial, sem o jogador escolher.
- **Combate só no chão:** lançar inimigo para cima (`melee_launcher`) existe no motor, mas só os caranguejos usam. O ataque no ar é o mesmo do chão.
- **Arenas parecidas:** plataformas e 2 cristais em todas; armadilha (erupção) só nos biomas 03 e 06.
- **Conquistas:** 10, nenhuma sobre equipe, evolução ou dificuldade.

Ordem sugerida, sem sprite novo: 1) Horda Infinita com bênçãos que mudam os golpes · 2) combate aéreo · 3) energia com escolha · 4) regra própria por bioma e líderes com poder · 5) golpe em dupla e levantar parceiro caído · 6) conquistas e desafio do dia.

---

## 3.6 Horda Infinita, bênçãos e combate aéreo (`2026-12-25`, Claude)

Tudo com a arte que já existe. O que é provisório está em [`docs/SPRITES_DO_DONO.md`](./docs/SPRITES_DO_DONO.md).

- [x] **14 bênçãos** (`src/data/blessings.ts`): entre as ondas saem 3 sorteadas, 1 de números e 2 que mudam os golpes (dash de fogo, onda no 3º golpe, inimigo que explode...). Sobem de nível se repetidas. Valem para a equipe, na campanha e na infinita. Lista do que você tem fica na pausa.
- [x] **Horda Infinita** (última parada do mapa; abre ao concluir o bioma 03): ondas sorteadas (`endlessStage` em `hordeConfig.ts`), desafiante a cada 5, cenário muda a cada 5. Recorde e XP salvos a cada onda. Não é um modo novo no motor: é `mode: 'horde'` com `endless: true`.
- [x] **Combate aéreo** (`AIR` em `combatEngine.ts`), sem botão novo: atacar logo depois de pular levanta o inimigo; continuar atacando segura os dois no alto (até 4 acertos); baixo ou DEF + ataque no ar = mergulho, com área e com recuo se errar. Bruto e Guarda-Lâmina não sobem. No 1x1 o rival pode se recuperar no ar.
- [x] Corrigido: fogo e poças no chão não dão mais pausa de impacto na tela a cada tique.
- [x] Medido contra a versão anterior: 1x1 igual (150 lutas por linha). Campanha, biomas 02 e 05: até 10 pontos menos para quem escolhe carta ao acaso; bioma 07 igual. Infinita no Normal: jogador simulado bom cai entre as ondas 11 e 19, em 4 a 6 minutos.
- [x] Análises novas: `npm run analise -- infinita` e `npm run analise -- cartas` (quanto vale cada bênção).
- [ ] Falta sentir no tablet: tempo do pulo + ataque, puxar o direcional para baixo + ATK, e se a infinita cansa ou prende.
- [ ] Próximas da auditoria: ~~energia com escolha~~ (feito, ver 3.9), regra por bioma e líderes com poder, golpe em dupla.

---

## 3.7 Correções de combate da auditoria do código, versão 2.4.1 (`2026-12-25`, Claude)

Uma auditoria externa pediu a inspeção do código da 2.4.0. Os 6 erros da lista "corrigir imediatamente" foram corrigidos; cada um tem um teste que falhava antes (`tests/suites/correcoes.js`). O save não mudou.

- [x] **Parry só para quem pode se defender.** DEF apertado apanhando, atacando ou no Dash abria a janela de parry. Agora só abre com o lutador solto, e atacar fecha a janela. Segurar DEF enquanto apanha continua defendendo assim que solta.
- [x] **Golpe cancela o agarrão** que ainda está na preparação. A armadura continua segurando.
- [x] **Investida da Cuca** termina no Dash, ao ser agarrada, ao levar parry e na troca de round. Sem interrupção, segue igual, com a explosão no fim. Parry na investida não deixa mais queimadura.
- [x] **PERFECT** só para quem não perdeu vida no round, mesmo que tenha se curado. Troféus já ganhos ficam.
- [x] **Pulo:** um ou dois toques dão a mesma altura (55 a 61 px). A tolerância para pular depois de sair da beirada continua.
- [x] **Relíquia que revive** apaga queimadura, veneno e lentidão.
- [x] **1x1 recalibrado:** o parry por acaso ajudava também quem joga bem, e sem ele o 1x1 Normal cairia de 56% para 43%. O ataque comum do rival foi de 1,3 para 1,1 no Normal e de 1,4 para 1,2 no Difícil (`HIT_WEIGHT.duelDamage`). Insano igual.

| Vitórias do robô (300 lutas; Horda, 200) | 2.4.0 | 2.4.1 |
|---|---|---|
| 1x1 Normal, joga bem | 53% | 53% |
| 1x1 Normal, joga bem e aperta DEF ao apanhar | 67% | 57% |
| 1x1 Difícil, joga bem | 26% | 20% |
| 1x1 Difícil, joga bem e aperta DEF ao apanhar | 37% | 24% |
| Horda bioma 02, Normal / Difícil | 63% / 47% | 60% / 38% |
| Horda bioma 05, Normal / Difícil | 89% / 49% | 85% / 41% |
| Horda bioma 07, Normal / Difícil | 30% / 3% | 27% / 3% |

- [ ] Sentir no tablet: o tempo do parry e o pulo.
- [x] **Próximas da auditoria, nesta ordem:** ~~painel de desempenho e registro de falhas~~ (feito, ver 3.8); ~~energia com escolha~~ (feito, ver 3.9); ~~P1 e P2 iguais na luta entre duas pessoas~~ (feito, ver 3.10); ~~alcance do agarrão na Horda~~ (feito, ver 3.11).
- [x] **Decisão do dono (26/12):** Dash e agarrão podem cancelar uma ULT que ainda não saiu, e o que foi gasto volta (ver 3.11).
- [ ] **Antes da Play Store:** o Capacitor 6 do projeto mira o Android 14 (API 34) e a loja já exige API 36. Subir para o Capacitor 8 numa entrega só para isso.

---

## 3.8 Painel de desempenho e registro de falhas, versão 2.4.2 (`2026-12-25`, Claude)

Itens T6 e T7 da auditoria. Não muda a luta nem o progresso salvo (o save só ganhou a opção `perfPanel`, desligada).

- [x] **Painel na luta** (Configurações → TELA & UI → PAINEL DE DESEMPENHO, também na pausa): quadros por segundo, pior quadro dos últimos 5 s, tempo de lógica e de desenho, inimigos, efeitos e memória das imagens preparadas. Não recebe toque. No resultado aparece um resumo com COPIAR RELATÓRIO.
- [x] **A medição fica sempre ligada**, mesmo com o painel desligado (custa três leituras de relógio por quadro), e guarda as últimas 10 lutas com mais de 5 s. Pausa e carregamento não contam. `src/engine/perfMeter.ts`.
- [x] **Registro das últimas 20 falhas** no aparelho, fora do save: hora, versão, tela, modo, mensagem e arquivo:linha. Erro repetido vira uma linha com contagem. Endereços e e-mails são tirados do texto. Nada é enviado sozinho. `src/platform/diagnostics.ts`.
- [x] **Jogo que fecha sozinho no meio da luta** é percebido na abertura seguinte. Ir para outro aplicativo ou fechar o jogo não conta.
- [x] **Tela de erro no lugar da tela preta**, com VOLTAR AO INÍCIO e COPIAR RELATÓRIO (`CrashScreen.tsx`). Vale para erro ao desenhar tela e para o jogo que não carrega.
- [x] **Um erro num quadro não congela mais a luta:** é anotado e a luta segue. Com 30 quadros seguidos com erro, a luta para e aparece a tela de erro.
- [x] A versão do `package.json` agora entra no jogo (`__APP_VERSION__`, em `vite.config.ts`).
- Lógica e desenho medem o processador. Se o quadro demora muito e os dois números são baixos, o peso está na placa de vídeo.
- [ ] **Dono:** ligar o painel, jogar uns 10 minutos no tablet (Horda e 1x1) e mandar o relatório. É ele que decide se é preciso otimizar e onde.

---

## 3.9 Energia com escolha, versão 2.5.0 (`2026-12-25`, Claude)

A barra de energia não gasta mais sozinha. Quem joga decide entre bater mais forte ou guardar para escapar. Números em `ENERGY`, no começo de `src/engine/combatEngine.ts`. O save não mudou.

- [x] **Especial forte:** com a barra cheia, segurar o botão do especial (0,22 s) gasta a barra toda. Dano 40% maior, quebra a defesa e a recarga fica 22% menor. O golpe sai na hora do toque; se o botão continuar apertado, ele vira forte antes de acertar. **Toque curto é o especial normal e não gasta nada.** Levar golpe antes de virar forte não gasta a barra.
- [x] **Escapar:** apertar Dash enquanto apanha, com metade da barra, gasta 50, solta o lutador e empurra quem está a até 110 px. Não tira vida. Funciona com o Dash em recarga. Não vale com a guarda quebrada nem atordoado por parry, e apertar antes do golpe chegar não conta.
- [x] **Na tela:** marca de metade na barra, aviso SEGURE O ESPECIAL com a barra cheia, botão do Dash aceso com ESCAPAR acima dele, e as duas regras na LISTA DE GOLPES. Na equipe, cada pessoa vê a própria energia embaixo da vida, em cima do lutador.
- [x] Vale para toque, teclado (P1 e P2) e controle (P1 a P4). O P2 humano agora tem o mesmo bônus do P1.
- [x] **CPU:** o rival continua usando a barra cheia sozinho, sem o dano extra, e continua com a recuperação dele. Parceiro da CPU usa a versão forte sozinho.
- [x] Testes: `tests/suites/energia.js` (20) e um de tela em 844×390 e 1152×720.

| Vitórias do robô que joga bem (1x1: 96 lutas; Horda: 112 nos 7 biomas) | 2.4.2 | 2.5.0 usando a energia | 2.5.0 sem usar |
|---|---|---|---|
| 1x1 Normal | 47% | 58% | 41% |
| 1x1 Difícil | 16% | 22% | 20% |
| Horda Normal | 80% | 81% | 79% |
| Horda Difícil | 67% | 71% | 70% |

Com essa quantidade de lutas, diferença de até uns 10 pontos pode ser acaso.

- [ ] Sentir no tablet: se 0,22 s é bom para segurar, se dá tempo de ver ESCAPAR e apertar, e se o 1x1 Normal ficou fácil demais.
- [x] Um ULT forte cancelado por Dash ou agarrão devolve também a barra (2.5.2, ver 3.11).

---

## 3.10 P1 e P2 iguais na luta entre pessoas, versão 2.5.1 (`2026-12-26`, Claude)

Itens N6 e N7 da auditoria. Vale só quando há pessoa nos dois lados (`isHumanDuel()` em `src/engine/combatEngine.ts`): 1x1 contra P2 e dupla 2x2 com alguém na equipe do P2. **A luta contra a CPU não mudou.** O save não mudou.

- [x] **Golpes no mesmo quadro acertam os dois.** O motor move o P1 primeiro, e ele ganhava toda troca. Agora os golpes do quadro esperam todos se moverem (`strike` e `resolveStrikes`). Se os dois caem juntos, é DOUBLE K.O. Soco e agarrão juntos: o soco ganha, de qualquer lado.
- [x] **Mesma energia no começo do round:** 35 para os dois (o P2 tinha 25).
- [x] **O cenário trata os dois igual:** o P2 pega itens, quebra cristal com golpe e ganha o prêmio do cristal que quebrou; a lava mira em qualquer um dos dois (antes, só no P1). Dois em cima do mesmo item: fica com quem está mais perto.
- [x] **Detalhes que a auditoria não citava:** esquiva perfeita e ESCAPAR não dependem mais de quem o motor lê primeiro; empurrão sem direção ia sempre para a direita; roubo de vida entra no fim do quadro; pausa do impacto e comando guardado durante a pausa iguais; PERFECT! também aparece para o P2.
- [x] Testes: `tests/suites/iguais.js` (12). O principal é o **espelho**: as 16 combinações das 4 lendas, com os mesmos comandos sorteados, jogadas de novo com os lados trocados, têm de dar a mesma luta, quadro a quadro. Mexeu em golpe, energia ou item? Se só um lado mudar, ele acusa.
- [x] Conferido contra a 2.5.0: 24 lutas contra a CPU com a mesma semente (1x1 Normal e Difícil, 2x2, Arcade, Horda só e em 3) deram exatamente o mesmo resultado, quadro a quadro.
- [x] **Teste que falhava às vezes no GitHub** (`cada controle move só o seu lutador`): dependia de qual teste rodava antes, porque o último aparelho usado ficava na página. `tests/run.mjs` agora limpa isso antes de cada teste.
- [ ] A conferir na equipe com controles: a mesma lembrança existe no jogo (`p1OnPad`). Se um parceiro mexer no controle entre o último toque do P1 e o começo da luta, o 1º controle pode ir para o P1. Visto no código, não reproduzido.
- [ ] Jogar com duas pessoas de verdade (item A7 de `docs/PARTE_DO_DONO.md`).

---

## 3.11 Ajuste fino do combate, versão 2.5.2 (`2026-12-26`, Claude)

Itens N8, N9, N11 e N12 da auditoria. Suíte nova: `ajuste` (7 testes; 6 falham na 2.5.1).

- [x] **Especial cancelado volta (N8, decisão do dono).** Dash ou agarrão antes de o golpe sair devolve a recarga (sobra 0,5 s, `CAST_CANCEL_SEC`, para não piscar a tela sem parar) e a barra, se era o forte. A armadura e os bônus que o golpe deu saem junto; os que vieram de item ficam. Vale para os três especiais. Depois que o golpe saiu, ou se o lutador apanhou, nada volta. Tudo em `refundCast`.
- [x] **Golpe guarda de onde nasceu (N9).** Projétil, feixe e área levam `moveId`. Antes o motor olhava o que o lutador fazia na hora do acerto: um SP1 podia contar como ULT.
- [x] **Poça no chão não é golpe (N11).** `fromGround`: DEF não dá parry nela (nem atordoa o dono de longe), e ela não conta para a REAÇÃO do rival nem para o limite de sequência. O dano é o mesmo.
- [x] **Agarrão na Horda (N12).** Para quem joga, dá um passo até quem está a até 92 px (`THROW_STEP_RANGE`, mais o corpo dos grandes) e pega de perto. O 1x1 continua com o alcance curto.
- [x] **Tiro duplo da Musg:** saía sempre primeiro o da esquerda da tela, e isso mudava para onde o rival voava. Agora a ordem segue o olhar. Já era assim na 2.5.1; o teste do espelho pegou.
- **Medido antes e depois** (robôs, 64 lutas ou 84 partidas por linha; diferença de até uns 10 pontos pode ser acaso): quem joga bem vence 53% → 58% no 1x1 Normal, 19% → 20% no Difícil, 83% → 81% na Horda Normal e 70% → 75% na Difícil. Quem só agarra vence 37% → 37% na Horda Normal. Quem abusa de cancelar a ULT vence o mesmo que quem não abusa.
- [ ] **Não testado no tablet:** o passo do agarrão e a volta do botão da ULT (A8 e A9 em `docs/PARTE_DO_DONO.md`).

---

## 3.12 Identidade dos golpes, versão 2.6.0 (`2026-12-26`, Claude)

Antes, o ataque comum e o carregado das 4 lendas eram o mesmo golpe com outra roupa (42 quadros por sequência, dano 65 a 71, alcance 64 a 68). Agora cada lenda tem o seu jeito, descrito em **um arquivo só: `src/data/attackStyles.ts`**. Inimigos e chefes usam o `BASE_STYLE`, com os números antigos. O save não mudou.

| Lenda | Estilo | Sequência | Segurar o ataque |
|---|---|---|---|
| Ceifador | CEIFA LONGA | lento, pesado, o maior alcance; a ponta (24 px) dá +15% | ceifada, a mais forte de todas |
| Caboclo | CORRENTEZA | pega frente **e costas**; os dois primeiros puxam, o terceiro joga longe | jato que empurra, com mais armadura |
| Curupira | FÚRIA DA ONÇA | o mais rápido e o mais curto, avança a cada golpe | pisada que levanta dos dois lados |
| Cuca | GARRA E FEITIÇO | arranha duas vezes e recua no terceiro | feitiço de longe |

- [x] **O corte vale enquanto aparece** (`swing`, `clip.until`), uma vez por inimigo. Antes valia um quadro só. Quem esquiva no meio dele não leva depois.
- [x] **Rastro próprio** para cada um dos 16 golpes (`drawAttackTrail` em `src/engine/energyVfx.ts`), do tamanho exato do dano. Som com tom próprio (`pitch`).
- [x] **Especiais que repetiam função:** a **lança do Curupira** (SP2) para no primeiro inimigo e prende por 0,65 s, em vez de atravessar como a onda (SP1); as **erupções do Ceifador** (SP2) batiam mais que o Ultimate dele (273 contra 232) e baixaram de 146 para 104 de base; o **escudo do Caboclo** (SP1) também passava do Ultimate, baixou de 126 para 104 e agora **apaga tiros inimigos** (`erasesShots`). Há um teste: nenhum especial comum passa de 90% do Ultimate.
- [x] **Evolução da lança:** o passo "quebra a defesa e queima" virou "quebra a defesa e prende 50% mais tempo". Quem já comprou fica com o efeito novo.
- [x] **CPU:** não entra mais no meio de um corte que ainda vale (`estaAberto` em `src/modes/duelBrain.ts`), e percebe golpes repetidos da mesma sequência.
- [x] **Telas:** a aba ATK da seleção explica o estilo; a LISTA DE GOLPES da pausa também, com o texto da lenda no fim (ele saiu da aba ATK). Em tela baixa, o botão LUTA 1X1 / EQUIPE não fica mais em cima do texto.
- [x] **Erro antigo achado pelo espelho:** dois golpes no mesmo quadro, um deles com parry, davam pausa de impacto diferente conforme o lado. Agora vale sempre a maior.
- [x] O robô `bom` dos testes aperta no ritmo de cada lutador.
- [x] Testes: suíte `identidade` (17; 10 dos 13 primeiros falham na 2.5.2) e um de tela em 1152×720 e 844×390.

| Vitórias por lenda, antes → depois | 1x1 Normal | 1x1 Difícil | Horda Normal | Horda Difícil | Na mão da CPU |
|---|---|---|---|---|---|
| Curupira | 56 → 56% | 17 → 16% | 82 → 75% | 64 → 64% | 42 → 69% |
| Ceifador | 78 → 67% | 31 → 27% | 89 → 100% | 75 → 79% | 79 → 52% |
| Caboclo | 50 → 48% | 9 → 16% | 71 → 96% | 68 → 71% | 69 → 57% |
| Cuca | 41 → 73% | 14 → 25% | 75 → 93% | 86 → 75% | 62 → 59% |

São 64 lutas (1x1) ou 28 partidas (Horda) por casa: diferença de até uns 15 pontos pode ser acaso. A Horda Normal ficou um pouco mais fácil no conjunto (79% → 91%).

- [ ] **Não testado no tablet:** o peso e o ritmo de cada lenda (A10 em `docs/PARTE_DO_DONO.md`).

---

## 3.13 Sorteio com semente, versão 2.6.1 (`2026-12-26`, Claude)

Achado N10 da auditoria: o desenho gastava números do mesmo sorteio da luta, então desenhar mais ou menos quadros mudava o resultado. Nada muda na tela.

- [x] **Três sorteios só da luta** (`src/engine/dice.ts`): `horde` (ondas e cartas), `combat` (erupções, itens, alvos) e `ai` (CPU). Faísca, tremor, cenário, som e menus continuam no `Math.random`. **Regra:** sorteio que muda o resultado usa `this.dice`; o que é só visual, não.
- [x] **`config.seed`**: com a mesma semente e os mesmos comandos, a luta se repete. Sem ela, cada luta sorteia a sua (`engine.seed`). É a base para repetição, desafio diário e jogo online, que **não** existem ainda.
- [x] **Achado pelo teste novo: o Modo Leve mudava a luta.** O Ultimate saía sem os 7 quadros de pausa de impacto. Agora a pausa e o som valem nos dois modos; só o clarão some no Leve.
- [x] Testes: suíte `sorteio` (4; todos falham na 2.6.0) em 1x1, dupla 2x2, Horda em 2, Horda Infinita e Boss Rush.

---

## 3.14 Regra própria por bioma, versão 2.7.0 (`2026-12-26`, Claude)

Cada bioma da Horda muda **uma** coisa na luta. Dados em `src/data/stageRules.ts`, quem executa é `src/engine/biomeRules.ts`. Vale na Horda e na Horda Infinita (troca com o cenário). No 1x1, treino e Boss Rush a arena continua como em `stageHazards.ts`. O save não mudou.

| Bioma | Regra | O que acontece |
|---|---|---|
| 01 Selva | CRISTAL VIVO | cristal quebrado brota de novo em 8 s |
| 02 Igapó | ÁGUA NEGRA | a água sobe onde alguém está e atrasa todos que pisam (55% da velocidade), inimigos também |
| 03 Oásis | JATOS DE FOGO | três jatos seguidos onde você está: andar escapa, parar não |
| 04 Caverna | CRISTAL EXPLOSIVO | quebrado, estoura e abre a defesa dos escudos por perto; volta em 8 s |
| 05 Cidadela | PISO FALSO | as plataformas somem uma de cada vez, piscando 1,2 s antes |
| 06 Abismo | CERCO DE FOGO | o fogo sobe dos dois lados: parar no meio escapa, correr não (o contrário do Oásis) |
| 07 Castelo | CRISTAL INCERTO | o cristal alterna entre cura e recarga a cada 4 s |

- [x] A regra aparece no mapa e no aviso da primeira onda (4 s). A dica do tutorial espera o aviso sair.
- [x] **Erro antigo corrigido: lentidão não fazia nada em inimigo da CPU.** Valia só para quem joga. Poça do Caboclo e bênçãos que esfriam agora atrasam de verdade. Quando duas lentidões se somam, vale a mais forte (antes, a mais fraca).
- [x] Testes: suíte `biomas` (13) e um de tela em 1152×720 e 844×390. Total do projeto: 198.
- [x] **Equilíbrio (16 partidas por linha, antes → depois):** quase igual. Vitórias do robô `bom` no Normal: 02 69 → 75%, 05 88 → 94%, 07 50 → 56%, demais 100%. O Oásis tira mais vida (87 → 76% no fim). Diferença de até uns 20 pontos pode ser acaso.
- [ ] **Não testado no tablet:** se dá tempo de ler o aviso e reagir (A12 em `docs/PARTE_DO_DONO.md`).

---

## 3.15 Casa arrumada, versão 2.7.1 (`2026-12-26`, Claude)

Etapas 9 e 10 da auditoria, mais os documentos antigos (T8). **Nada muda para quem joga.**

- [x] **Motor dividido:** `combatEngine.ts` caiu de 5.427 para 4.735 linhas. Saíram `fighterRenderer.ts` (desenho dos lutadores), `hudSnapshot.ts` (placar), `actorFactory.ts` (criar e reiniciar lutador), `combatRules.ts` (números usados por mais de um arquivo) e `modes/hordeResult.ts` (tela de resultado). A entrada de inimigos virou `spawnMob`, `mobMaxHp` e `enterNextWave`.
- [x] **`npm run prova -- <versão>`:** joga 34 partidas iguais nas duas versões (51.969 quadros, 202 desenhos) e compara lutadores, placar, resultado e desenho. **Use sempre que dividir arquivo.** Deu tudo igual contra a 2.7.0. Além dela, 1.164 desenhos de 19 estados visuais, todos iguais.
- [x] **CSS limpo:** saíram 276 classes que nenhuma tela usava. De 10.149 para 6.868 linhas; no jogo, de 172 para 114 kB. Agora é um arquivo por tela em `src/styles/`, juntados por `index.css`. **A ordem dos `@import` importa.**
- [x] Conferido em 196 estados de tela: o estilo calculado de cada elemento é o mesmo. Um teste novo acusa classe sem uso.
- [x] README refeito; documentos antigos marcados como históricos.
- [ ] `src/components/pixel-ui/GothicChrome.tsx` (525 linhas) não é usado por nenhuma tela, e `02-chrome.css` existe quase só por causa dele. Não apaguei: não estava na auditoria.
- [ ] Próximas divisões do motor, quando houver motivo: `fixedUpdate` (400 linhas), `updateActor` (357) e `applyDamageImpact` (340).
- [ ] **Etapa 11 (Capacitor 8 e loja) não começou:** precisa do dono instalar por cima e conferir o save, e da decisão sobre a chave de assinatura (B8).

---

## 3.16 Virar rápido, modo desenvolvedor e botão de evoluir, versão 2.7.2 (`2026-12-26`, Claude)

Primeiro teste do dono no tablet (2.7.1). Tudo aqui saiu do que ele contou.

- [x] **Virar e bater:** o golpe era decidido antes de o lutador virar, então direção + ATK batia para o lado antigo. Agora ele vira primeiro (ataque, carregado, especiais e agarrão), e depois de acertar dá para virar no meio do fim da animação. Golpe que ainda não saiu continua preso, de propósito. Vale para quem joga; a CPU não mudou.
- [x] **Joystick:** o centro acompanha o dedo na horizontal (`src/engine/touchStick.ts`), então voltar uns 35 px já vira. A área de toque ficou maior que o desenho. A direção segurada continua valendo quando o round troca.
- [x] **Treino:** cair volta sozinho com tudo cheio; botão REINICIAR na barra (`restartTraining`).
- [x] **EVOLUIR GOLPES** foi para o rodapé da seleção de lutador da Horda e também aparece no resultado quando há ponto sobrando.
- [x] **Dificuldade escondida do jogador:** todos jogam no Normal. Motor, saves e XP dos outros níveis continuam prontos; a escolha só aparece no modo desenvolvedor.
- [x] **Modo desenvolvedor:** Configurações na tela inicial → 5 toques no título → senha → tudo aberto. O progresso de verdade fica guardado em `saveManager.real`: enquanto o modo está ligado, só as configurações são gravadas, e a CÓPIA DO PROGRESSO leva o save real. Não existe nos pacotes itch.io/Y8 (`DEV_MODE_AVAILABLE`). **Tirar antes de publicar na loja:** o repositório é público e a senha está no código (`DevModeRow.tsx`).
- [x] **P1 e P2 iguais, de novo:** o teste do espelho achou três trocas em que o lado decidia (já existiam antes): investida da vassoura contra golpe comum, contra outra investida ou especial, e golpe aéreo trocado. A ordem do quadro agora é especiais, investidas, golpes, agarrões. 1.024 lutas espelhadas sem diferença.
- [x] Testes: suítes novas `controle` e `dev`, 3 testes de tela. `PARTE=1/3 npm test -- telas` roda as telas em partes.
- [x] Equilíbrio (Horda Normal, 64 partidas por linha): igual ou um pouco melhor para quem joga.
- [ ] **O bioma 02 é um degrau fora da curva:** o robô bom vence 56% (98% no 01, 100% no 03, 73% no chefe final). Já era assim. Decisão B10.
- [ ] Sentir o joystick no tablet: só foi testado com toques simulados.

---

## 4. Pendências de Assets (parte do dono)

**Lista única: [`docs/SPRITES_DO_DONO.md`](./docs/SPRITES_DO_DONO.md).** Toda mudança que precise de arte nova entra lá, no mesmo envio. Ao integrar um arquivo: ajustar `cols/rows/frames` em `src/data/charactersDb.ts` (ou `src/data/fighterMedia.ts`) e marcar `[x]`. O teste `arquivos` acusa arte que chegou e não foi marcada.

---

## 5. Decisões em Aberto / Próximos Passos

- **2026-12-23 · Claude · Revisão para a 1ª publicação no portal (Y8):**
  - [x] Ceifador mais forte a pedido do dono: vida ×1,3 e dano crescente por fase (`HORDE_BOSS`).
  - [x] Todas as fontes agora são locais (nada é buscado fora do jogo) e o link do manifesto sai do pacote do portal.
  - [x] Setas e espaço não rolam a página do portal; o som para quando o jogo sai da tela; aviso "Vire o aparelho" na vertical.
  - [x] Pacote testado dentro de iframe, inclusive com o salvamento bloqueado.
  - [ ] Jogo só em português: decidir se terá inglês para o portal.
- **2026-12-23 · Claude · Assinatura fixa do APK de teste:** `signing/debug.keystore` (chave pública, só para testes; **não usar na Play Store**). O CI confere a assinatura. APKs feitos antes disso precisam ser desinstalados uma vez.
- **2026-12-23 · Claude · Etapa 7, equilíbrio, baús e dificuldades:**
  - [x] 3 baús no mapa (6, 12 e 18 estrelas), cada um com uma relíquia permanente só da Horda (`HORDE_CHESTS`, `HORDE_RELICS`): mais cura entre ondas, recarga 15% menor, uma volta da derrota por fase.
  - [x] Difícil dá +35% de XP e Insano +75% (`HORDE_DIFFICULTIES`); a maior dificuldade vencida fica marcada em cada bioma (estrela roxa = Difícil, vermelha = Insano).
  - [x] Ceifador solta um coração a cada fase; Difícil e Insano defendem e revidam mais.
  - [ ] Equilíbrio medido só com jogador simulado: falta confirmar em aparelho real.
  - [ ] Arte do baú e das relíquias é provisória (`ChestIcon.tsx`).
- **2026-12-23 · Claude · Etapa 6, desafios e dificuldade:**
  - [x] Bioma 07: 2 ondas + Ceifador (`soul_reaper`) em 3 fases (60% e 30% de vida), com reforços (`HORDE_BOSS`) e barra própria no HUD.
  - [x] **Desafio (sistema temporário):** nos biomas 02, 05 e 07 o lutador a liberar entra depois das ondas; só libera quem o vencer (`HORDE_CHALLENGE`).
  - [x] Trava de lutador vale em **todos os modos** para quem joga (`isFighterUnlocked`); no 1x1 a CPU pode ser qualquer rival.
  - [x] Prêmios em tela cheia antes do resultado, um por vez (`RewardReveal.tsx`).
  - [x] Defesa da CPU por dificuldade (`AI_SKILLS` em `src/modes/aiProfiles.ts`): Normal não esquiva; Difícil esquiva e defende; Insano lê golpes repetidos, faz parry e revida.
- **Horda (plano aprovado pelo dono, uma etapa por vez):** 1) Selva Gótica completa ✔ · 2) estrelas, tempo e recorde ✔ · 3) mapa dos 7 biomas ✔ · 4) XP, nível por lutador e golpes por nível (só na Horda) ✔ · 5) biomas 02–06 ✔ · 6) bioma 07 com o Ceifador em 3 fases ✔ · 7) equilíbrio, baú e dificuldades ✔. O Titã de Obsidiana do mapa de referência foi trocado pelo Ceifador.
- **Lançamento Y8:** decidir se o primeiro release da Y8 sai com todos os modos (Fight 1×1, Arcade, Horda, Treino) ou focado primeiro em Fight 1×1 / Arcade sem sistema de fases.
- **Futuro elenco de inimigos e Chefe Final definitivo:** substituir `reaper_boss` e as variações de Caranguejo quando os novos chefes/mini-inimigos exclusivos forem criados.
- **Modo história:** liberado pelo dono em `2026-12-25` e estrutura aprovada: capítulo Corpo-Seco, 6 pontos no mapa da caatinga (`hotplush/grimm-mara-iso`, pasta `exportados`): condição, defesa, dupla, aposta dos deuses, condição difícil, chefe que muda a arena. Falta implementar; perguntas de lore em aberto (não inventar).
- **Inimigos atuais:** serão todos refeitos com sprites novos.
- **Cuca extras:** adicionar vozes em `public/audio/voice/cuca_{intro,win,lose}.mp3` e arte de final `public/endings/ending_cuca.jpg`.

---

### Arte nova de dois inimigos (Claude, 2026-12-24)
- [x] `corredor` agora é um lobo-guará (era o rato verde) e `guarda_lamina` é um Mapinguari de facão (era o ciclope de chifres). Mesmos nomes de arquivo, vida, dano e tempo de aviso do golpe.
- [x] Variação de cor por bioma refeita para o pelo laranja: lobo cinza na Cidadela e no Castelo, avermelhado no Abismo.
- [ ] `guarda_lamina_01_idle.png` é provisório: respiração feita a partir do 1º quadro da caminhada. Falta a folha "parado" (4 quadros).

### Última revisão antes da 1ª publicação (Claude, 2026-12-24)
- [x] Corrigido: lutador derrotado ficava todo branco e a tela tremia durante o K.O. inteiro (1x1, Arcade, chefes).
- [x] Efeito de tela dos especiais desenhado em metade do tamanho e um quadro sim, outro não: mesmo visual, menos travadas.
- [x] Testado em simulação: 117 lutas completas, 1.080 toques aleatórios, todos os modos no pacote do portal, sem erro.
- [x] Música para também quando o jogo perde o foco (regra do Y8: `docs.y8.com/studio/game-requirements/`); um toque devolve o som.
- [x] Mídia do Y8 (`docs.y8.com/studio/media/`): prints só de luta, sem menu; vídeo é gravação contínua (`trailer/codigo-exemplo/video-y8.cjs`), **não** o trailer, que seria recusado.
- [x] Anúncios do Y8 (24/12, Claude): SDK entra só no `release/grimm-mara-y8.zip` (`scripts/build_y8.py`). Pedido apenas ao tocar em Próxima fase/Próxima luta/Revanche (`src/platform/adBreak.ts`); sem anúncio, o jogo segue. APK e itch.io não têm SDK.
- [x] `npm run build:y8` agora gera **dois** ZIPs: `grimm-mara-y8.zip` (só Y8) e `grimm-mara-itch.zip` (itch.io e outros portais).
- [ ] Ver um anúncio real na prévia do Y8 (aqui só foi possível simular).
- [ ] Falta confirmar em aparelho real e dentro dos sites (itch.io e Y8).

### Trailer de lançamento (Claude, 2026-12-24)
- [x] Versão 2: 54 s, 1920×1080 a 60 fps, PT e EN, com lutas coreografadas (golpe, dano, reação e finalização).
- [x] Versão vertical: 31 s, 1080×1920 a 60 fps, PT e EN (`trailer/codigo-exemplo/vertical.html`).
- [x] Roteiro cena por cena, storyboard e vídeo de exemplo (43 s) em [`trailer/`](./trailer/ROTEIRO-TRAILER.md). Fora de `public/`: não entra no ZIP dos portais nem no APK.
- [ ] Opcional: acabamento extra do trailer (Antigravity). Não alterar o jogo.

## 6. Protocolo de Colaboração Multi-Agente (Antigravity + Claude)

1. **Antes de iniciar trabalho:** ler `STATUS.md` + `git log -n 5 --oneline` na branch `mylegend-v2`.
2. **Ao integrar novos sprites/VFX:** sempre verificar as dimensões reais (`cols × rows`) da imagem antes de atualizar `src/data/charactersDb.ts` e sincronizar `public/service-worker.js` se novos caminhos forem criados.
3. **Ao finalizar mudanças grandes:**
   - Validar `npx tsc --noEmit`, `npm run build` e `npm run build:y8` (ou conferir o CI verde no GitHub Actions).
   - Atualizar este `STATUS.md` (data, último agente, checkboxes concluídos, novos números de tamanho de build e novas pendências).
   - Fazer commits descritivos em `mylegend-v2`.
