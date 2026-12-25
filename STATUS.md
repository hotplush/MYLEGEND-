# STATUS DO PROJETO — GRIMM MARÃ (MYLEGEND V2)

> **Fonte única de verdade para o escopo atual e sincronização entre agentes (Antigravity + Claude).**
> **Regra obrigatória:** Sempre ler este arquivo antes de mexer no repositório e atualizar as seções abaixo a cada mudança grande (features, assets integrados, builds, refactors ou remoção de sistemas).

- **Última atualização:** `2026-12-25`
- **Skills de jogo para os agentes:** 20 selecionadas em `.claude/skills/` (não entram nas builds). Guia de instalação para PC no Google Drive do dono, pasta **Programação no PC**
- **Branch ativa de desenvolvimento:** `mylegend-v2`
- **Último agente a editar:** `Claude`
- **Lore oficial:** [`docs/LORE.md`](./docs/LORE.md) (deuses Tragédia e Comédia, receptáculos, núcleos)
- **Status das Builds CI (GitHub Actions):**
  - `Build HTML5 Compact (Y8 / Portals)` (`.github/workflows/build-html5-y8.yml`) → **VERDE** · Pacote `grimm-mara-html5-y8.zip`: **15.93 MB**
  - `Android APK Builder (Capacitor)` (`.github/workflows/android-apk.yml`) → **VERDE** · APK: **43.08 MB**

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

### Jogáveis Ativos (5 Lendas — `PLAYABLE_CHARACTERS`)
| ID (`CharacterId`) | Nome | Pasta de Sprites | Status Atual |
|---|---|---|---|
| `soul_reaper` | Ceifador Espectral | `public/sprites/v2/ceifador/` | V2 HD · Escala travada e calibrada (`targetHeight: 94`, `scaleOverride` em `run/dash/attack/heavy`) |
| `musg` | Caboclo d'Água | `public/sprites/v2/caboclo/` | V2 HD · ID `musg` preservado para compatibilidade de saves |
| `curupira` | Curupira | `public/sprites/v2/curupira/` | V2 HD · Aguardando `01_idle`, `02_walk`, `03_run` reais (hoje usa workaround estável sem inflar escala) |
| `cuca` | Cuca | `public/sprites/v2/cuca/` | V2 HD · Completa (aguardando correção de cortes em VFX e vazamentos em alguns sheets) |
| `neon_crab` | Caranguejo Neon | `public/sprites/crab/` | V1 multi-quadro mantido intencionalmente (funciona bem e serve de base para a Horda) |

### Inimigos & Chefe Final (Temporários até criação dos inimigos novos)
| ID (`CharacterId`) | Papel | Altura Lógica | Sprites Usados |
|---|---|---|---|
| `crab_drone` | Micro-inimigo Horda (Pequeno) | `44px` | `public/sprites/crab/` |
| `crab_medium` | Inimigo Horda (Médio) | `62px` | `public/sprites/crab/` |
| `crab_giant` | Inimigo Horda / Mini-Chefe (Grande) | `82px` | `public/sprites/crab/` |
| `reaper_boss` | **Chefe Final** (Arcade / Horda / Boss Rush) | `88px` | `public/sprites/reaper/` (Antigo Ceifador V1 multi-quadro + 3 VFX) |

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
- [x] **Nova Tela de Seleção (`SelectScene.tsx` + `pixel-arcade.css`):** centro trocado de `<PixelPortrait />` para **Banner vertical 4:5 HD** (`public/ui/banners_select/<id>.webp`) em Solo e **2 banners 4:5 lado a lado com VS** no Fight 1×1 (com espelhamento automático do P2).
- [x] **Correção de escala do Ceifador V2 (`spriteNormalizer.ts` + `charactersDb.ts`):** travamento de escala para `preserveUniformScale` + `scaleOverride` por estado.
- [x] **Mitigação automática de VFX cortados (`featherClippedVfxEdges` em `spriteNormalizer.ts`):** suaviza cortes retos no teto/laterais dos VFX sem alterar quadros limpos + explosão radial de partículas no fim da vassoura da Cuca (`combatEngine.ts`).
- [x] **Pipeline HTML5 Y8 (`scripts/build_y8.py` + `build-html5-y8.yml`):** gera ZIP otimizado de **15.93 MB** pronto para upload.

---

## 3.1 Versão 2.3 — 1ª atualização: peso do combate (`2026-12-25`, Claude)

- [x] Congelamento no impacto maior (4 a 9 quadros), tremor de tela corrigido (a força não voltava a zero) e reação visual no alvo (achata, inclina, vibra).
- [x] Hitbox corpo a corpo soma a largura do alvo (`HURT_BONUS` em `combatEngine.ts`); `reaper_boss.attackRange` 76 → 62.
- [x] **Só Horda/Boss Rush:** inimigo comum fica preso no combo (≥22 quadros), é arremessado no 3º golpe e na morte.
- [x] **Só Horda/Boss Rush:** golpe básico avança até o alvo e vira para quem está colado nas costas (quando o direcional está solto).
- [x] **Só Horda:** drones em dobro, surgem 38% mais rápido, até 7 na tela (Boss Rush mantém o ritmo).
- [x] Ataque básico de Ceifador, Caboclo e Cuca de 18 para 22 fps.
- [ ] Teste do dono no Galaxy Tab: sensação e dificuldade. Em teste automático a fase 1 ficou bem mais fácil.
- [x] Som: efeitos trocados por gravações CC0 do Kenney (76 arquivos `.ogg` em `public/audio/sfx/`), com um som próprio para cada um dos 27 golpes especiais. Para ajustar, editar `scripts/build_sfx.py` e gerar de novo. O sintetizador continua só como reserva se um arquivo não carregar. Não usar Sonniss/GDC no repositório: ele é público.
- [ ] Teste de ouvido do dono no Galaxy Tab (volumes e timbre de cada especial).
- Trilhas, vozes e narrador não mudaram.

---

## 4. Pendências de Assets (Em Produção pelo Dono do Projeto)

> Quando qualquer arquivo abaixo for substituído/adicionado no repositório, **atualizar o grid `cols/rows/frames` correspondente em `src/data/charactersDb.ts`** (ou `src/data/fighterMedia.ts`) e marcar `[x]` aqui!

### A. VFX com Corte (Prioridade Crítica)
- [ ] `public/sprites/v2/ceifador/ceifador_vfx_sp2.png` — Erupções do Submundo (corrigir corte no teto dos F3–F4; aceitar `6×1` ou `3×2`)
- [ ] `public/sprites/v2/cuca/cuca_vfx_sp2.png` — Explosão Final da Vassoura (substituir corte esquerdo por explosão radial fechada; `6×1` ou `3×2`)
- [ ] `public/sprites/v2/cuca/cuca_vfx_sp3.png` — Impacto da Cauda Colossal (corrigir cortes laterais esq/dir nos F5–F11; `6×2` ou `4×3`)

### B. Sprites de Personagens — Faltando / Vazamento / Idle
- [ ] `public/sprites/v2/curupira/curupira_01_idle.png` — **CRÍTICO:** substituir `1×1` estático por `4×2` (8f) animado
- [ ] `public/sprites/v2/curupira/curupira_03_run.png` — **CRÍTICO:** criar corrida atlética `4×2` (8f) (hoje recicla `05_dash`)
- [ ] `public/sprites/v2/curupira/curupira_02_walk.png` — **ALTA:** criar caminhada `4×2` (8f) (hoje recicla `05_dash`)
- [ ] `public/sprites/v2/curupira/curupira_04_jump.png` — remover mão solta vazando no F6 (`3×2` ou `6×1`)
- [ ] `public/sprites/v2/curupira/curupira_10_special3.png` — corrigir corte na borda direita dos F7–F8 (`4×3` ou `6×2`)
- [ ] `public/sprites/v2/curupira/curupira_06_attack.png` — *(Média)* combo próprio de garras `4×2` (8f)
- [ ] `public/sprites/v2/curupira/curupira_07_heavy.png` — *(Média)* golpe pesado próprio `4×2` (8f)
- [ ] `public/sprites/v2/cuca/cuca_09_special2.png` — **CRÍTICO:** corrigir cabo da vassoura vazando entre F4–F6 (`4×2` ou `8×1`)
- [ ] `public/sprites/v2/cuca/cuca_10_special3.png` — **CRÍTICO:** corrigir corte direito de 100px no F9 (`4×3` ou `6×2`)
- [ ] `public/sprites/v2/cuca/cuca_07_heavy.png` — **ALTA:** remover mão/perna vazando entre F4–F6 (`4×2` ou `8×1`)
- [ ] `public/sprites/v2/cuca/cuca_04_jump.png` — **ALTA:** remover mão solta no F5 (`3×2` ou `6×1`)
- [ ] `public/sprites/v2/cuca/cuca_01_idle.png` — **ALTA:** refazer sem esticar +21px vertical (`4×2` ou `8×1`)
- [ ] `public/sprites/v2/ceifador/ceifador_01_idle.png` — **ALTA:** refazer idle com respiração/movimento natural (`4×2`, 8f)
- [ ] `public/sprites/v2/caboclo/caboclo_01_idle.png` — **ALTA:** refazer sem esticar +30px vertical (`4×2` ou `8×1`)
- [ ] `public/sprites/v2/caboclo/caboclo_07_heavy.png` — *(Média)* limpar respingos vazando entre F4–F6 (`4×2` ou `8×1`)
- [ ] `public/sprites/v2/caboclo/caboclo_09_special2.png` — *(Opcional)* pose exclusiva do Fogo Fátuo (`4×2`, 8f)

### C. Banners 4:5 HD (Seleção) & WebP Animado (Modo Versus)
- [ ] `public/ui/banners_select/ceifador.webp` *(substituir banner provisório atual pela arte 4:5 HD definitiva)*
- [ ] `public/ui/banners_select/cuca.webp` *(substituir banner provisório)*
- [ ] `public/ui/banners_select/curupira.webp` *(substituir banner provisório)*
- [ ] `public/ui/banners_select/caboclo.webp` *(substituir banner provisório)*
- [ ] `public/ui/banners_select/neon_crab.webp` *(substituir banner provisório)*
- [ ] `public/vs/vs_ceifador.webp` *(WebP animado 640×360 → conectar em `FIGHTER_MEDIA.soul_reaper.gifSrc`)*
- [ ] `public/vs/vs_cuca.webp` *(WebP animado 640×360 → conectar em `FIGHTER_MEDIA.cuca.gifSrc`)*
- [ ] `public/vs/vs_curupira.webp` *(WebP animado 640×360 → conectar em `FIGHTER_MEDIA.curupira.gifSrc`)*
- [ ] `public/vs/vs_caboclo.webp` *(WebP animado 640×360 → conectar em `FIGHTER_MEDIA.musg.gifSrc`)*

---

## 5. Decisões em Aberto / Próximos Passos

- **Lançamento Y8:** decidir se o primeiro release da Y8 sai com todos os modos (Fight 1×1, Arcade, Horda, Treino) ou focado primeiro em Fight 1×1 / Arcade sem sistema de fases.
- **Futuro elenco de inimigos e Chefe Final definitivo:** substituir `reaper_boss` e as variações de Caranguejo quando os novos chefes/mini-inimigos exclusivos forem criados.
- **Modo história:** liberado pelo dono em `2026-12-25` e estrutura aprovada: capítulo Corpo-Seco, 6 pontos no mapa da caatinga (`hotplush/grimm-mara-iso`, pasta `exportados`): condição, defesa, dupla, aposta dos deuses, condição difícil, chefe que muda a arena. Falta implementar; perguntas de lore em aberto (não inventar).
- **Inimigos atuais:** serão todos refeitos com sprites novos.
- **Cuca extras:** adicionar vozes em `public/audio/voice/cuca_{intro,win,lose}.mp3` e arte de final `public/endings/ending_cuca.jpg`.

---

## 6. Protocolo de Colaboração Multi-Agente (Antigravity + Claude)

1. **Antes de iniciar trabalho:** ler `STATUS.md` + `git log -n 5 --oneline` na branch `mylegend-v2`.
2. **Ao integrar novos sprites/VFX:** sempre verificar as dimensões reais (`cols × rows`) da imagem antes de atualizar `src/data/charactersDb.ts` e sincronizar `public/service-worker.js` se novos caminhos forem criados.
3. **Ao finalizar mudanças grandes:**
   - Validar `npx tsc --noEmit`, `npm run build` e `npm run build:y8` (ou conferir o CI verde no GitHub Actions).
   - Atualizar este `STATUS.md` (data, último agente, checkboxes concluídos, novos números de tamanho de build e novas pendências).
   - Fazer commits descritivos em `mylegend-v2`.
