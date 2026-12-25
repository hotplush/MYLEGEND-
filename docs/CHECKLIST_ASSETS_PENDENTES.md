# GRIMM MARÃ (The Cursed Bestiary) — Checklist Permanente de Assets Pendentes

> **Documento antigo, guardado como histórico.** A lista viva do que falta está em [`SPRITES_DO_DONO.md`](./SPRITES_DO_DONO.md).

> Este documento centraliza tudo o que foi integrado nos **Lotes A e B** e o que ainda falta produzir no **Nano Banana** (artes estáticas), **Google Flow** (spritesheets animados) e **Áudio** (**Lote C** e 6 itens pendentes do Lote B).

---

## Lote A — Top 5 Integrados (v3)

### 1. Drops da Arena (Loot Drops)
*Pasta:* `public/sprites/stage/` · *Detecta `1×1` ou `4×1` automaticamente:*
- [x] `public/sprites/stage/drop_heart.png` — Coração / Relíquia Rubi de Cura (`health_heart`, integrado via `drop_heart.png1.png` em `main`)
- [x] `public/sprites/stage/drop_energy.png` — Orbe Dourado-Ciano de Recarga (`energy_orb`, integrado via `drop_energy.png.png` em `main`)

### 2. Hitsparks Universais de Combate (`4×1`, fundo verde removido em RGBA)
*Pasta:* `public/sprites/vfx/`
- [x] `public/sprites/vfx/hitspark_light.png` — Faísca de golpe leve (convertido de `.jpg` + chroma-key)
- [x] `public/sprites/vfx/hitspark_heavy.png` — Explosão de golpe pesado / carregado (convertido de `.jpg` + chroma-key)
- [x] `public/sprites/vfx/hitspark_parry.png` — Clarão ciano-dourado de Parry (convertido de `.jpg` + chroma-key)
- [x] `public/sprites/vfx/hitspark_guard_crush.png` — Estilhaço de Quebra de Guarda (convertido de `.jpg` + chroma-key)

### 3. Curupira — Névoa da Ultimate + Lança Ritual
*Pasta:* `public/sprites/curupira/`
- [x] `public/sprites/curupira/curupira_fog.png` — Névoa contínua tileável da Ultimate (integrado sem blocos verdes)
- [x] `public/sprites/curupira/curupira_vfx_spear.png` — Lança Ritual `4×1` (convertido de `.jpg` + chroma-key, substituiu placeholder de 534B)

### 4. 3 Cartas de Upgrade da Horda (3:4, exibidas entre fases)
*Pasta:* `public/ui/cards/`
- [x] `public/ui/cards/card_power_surge.png` — **Fúria Rubi** (recortada 3:4 do arquivo `.jpg`)
- [x] `public/ui/cards/card_swift_flow.png` — **Fluxo Arcano** (recortada 3:4 do arquivo `.jpg`)
- [x] `public/ui/cards/card_vital_heart.png` — **Coração Ancestral** (recortada 3:4 do arquivo `.jpg`)

### 5. Logo & Banners de Combate
*Pastas:* `public/ui/` e `public/ui/banners/`
- [x] `public/ui/logo_esoteric_battle.png` — Arquivado em disco (não exibido após rebranding para **GRIMM MARÃ**)
- [ ] `public/ui/logo_grimm_mara.png` — *(Opcional)* Logo em PNG para substituir o emblema SVG `TitleLogoEmblem`
- [x] `public/ui/banners/banner_fight.png` — Banner `FIGHT!` conectado no HUD
- [x] `public/ui/banners/banner_ko.png` — Banner `K.O.!` (importado de `banner_ko.pn.png`) conectado no HUD
- [x] `public/ui/banners/banner_perfect.png` — Banner `PERFECT!` conectado no HUD
- [x] `public/ui/banners/banner_boss_warning.png` — Banner `WARNING: BOSS` conectado nas ondas de chefe

---

## Lote B — Mapas, Cristais, Plataformas e Vozes

### 1. 4 Cenários de Arena (`public/backgrounds/`, 640×360+ JPG, chão plano nos 18% inferiores)
*Status atual:* usando fallback procedural rico em `pixelArenaRenderer.ts` até envio das imagens:
- [ ] `public/backgrounds/crimson_citadel.jpg` — Cidadela Carmesim *(ausente em `main`, fallback procedural ativo)*
- [ ] `public/backgrounds/crystal_cavern.jpg` — Caverna de Cristais *(ausente em `main`, fallback procedural ativo)*
- [ ] `public/backgrounds/sunset_abyss.jpg` — Abismo Crepuscular *(ausente em `main`, fallback procedural ativo)*
- [ ] `public/backgrounds/enchanted_igapo.jpg` — **Igapó Assombrado** *(ausente em `main`, fallback procedural ativo)*

### 2. Cristais Flutuantes & Plataformas da Arena (`public/sprites/stage/`)
- [ ] `public/sprites/stage/crystal_heal.png` — Cristal de Cura (2:3) *(ausente em `main`, fallback procedural ativo)*
- [ ] `public/sprites/stage/crystal_cooldown.png` — Cristal de Recarga (2:3) *(ausente em `main`, fallback procedural ativo)*
- [x] `public/sprites/stage/platform.png` — Plataforma flutuante genérica (integrada + fallback)
- [x] `public/sprites/stage/platform_<arenaTheme>.png` — **Todas as 7 versões temáticas integradas**: `gothic_castle`, `gothic_jungle`, `gothic_oasis`, `crimson_citadel`, `crystal_cavern`, `sunset_abyss`, `enchanted_igapo`

### 3. Kit de Vozes Beta (12 arquivos MP3 em `public/audio/voice/`)
- [x] **Neon Crab:** `neon_crab_intro.mp3`, `neon_crab_win.mp3`, `neon_crab_lose.mp3`
- [x] **Curupira:** `curupira_intro.mp3`, `curupira_win.mp3`, `curupira_lose.mp3`
- [x] **Soul Reaper:** `soul_reaper_intro.mp3`, `soul_reaper_win.mp3`, `soul_reaper_lose.mp3`
- [x] **Musg:** `musg_intro.mp3`, `musg_win.mp3`, `musg_lose.mp3`

---

## Lote C — Expansões Futuras (Guardado para Depois)

### 1. Efeitos de Combate e Arena Restantes
- [ ] `public/sprites/vfx/dust_dash.png` — Poeira de arrancada/corrida (`4×1` Flow)
- [ ] `public/sprites/vfx/dust_land.png` — Poeira de salto e aterrissagem (`4×1` Flow)
- [ ] `public/sprites/stage/decal_crack.png` — Rachadura no piso
- [ ] `public/sprites/stage/decal_scorch.png` — Marca de queimadura/plasma
- [ ] `public/sprites/stage/stage_eruption_vfx.png` — Pilar de erupção de lava (`4×1` Flow)

### 2. Peças Faltando nos 4 Personagens Atuais
- [ ] **Neon Crab (`public/sprites/crab/`):** `crab_portrait.png`, `crab_vfx_sp1.png`, `crab_vfx_sp2.png`, movimentos extras
- [ ] **Curupira (`public/sprites/curupira/`):** `curupira_vfx_sp1.png`, movimentos extras
- [ ] **Musg (`public/sprites/musg/`):** `musg_vfx_sp1.png`, `musg_vfx_sp3.png`, movimentos extras

### 3. Telas, Clashes, Brasões & Apresentação
- [ ] 4 Clashes 16:9 faltando em `public/vs/`: `clash_curupira_vs_soul_reaper.jpg`, `clash_curupira_vs_musg.jpg`, `clash_curupira_vs_neon_crab.jpg`, `clash_musg_vs_neon_crab.jpg`
- [ ] 3 Brasões dos Lotes Temáticos (`public/ui/crests/`): `crest_abyss_forge.png`, `crest_cyber_arcane.png`, `crest_stellar_ruins.png`
- [ ] 4 Ilustrações de Final (`public/endings/`): `ending_neon_crab.jpg`, `ending_curupira.jpg`, `ending_soul_reaper.jpg`, `ending_musg.jpg`
- [ ] `public/vs/boss_obsidian_titan.png` + `public/backgrounds/fg_<arenaTheme>.png`
- [ ] Drops extras opcionais: `drop_shield.png`, `drop_rage.png`, `drop_star.png`

### 4. Expansão de Áudio Futura
- [ ] **BGMs próprias para as novas arenas (`public/audio/bgm/`):** `crimson_citadel.mp3`, `crystal_cavern.mp3`, `sunset_abyss.mp3`, `enchanted_igapo.mp3`
- [ ] **UI & Narrador (`public/audio/ui/` e `public/audio/announcer/`):** `round_1..you_win.mp3` e efeitos customizados de menu
- [x] **Modo Horda — 7 Fases:** todos os 7 biomas conectados em sequência em `src/modes/stageManager.ts`
