# ESOTERIC BATTLE — Checklist Permanente de Assets Pendentes

> Este documento centraliza tudo o que falta produzir no **Nano Banana** (artes estáticas), **Google Flow** (spritesheets animados) e **Áudio** para deixar o jogo 100% polido sem precisar inventar novos personagens.
> Conforme cada arquivo for enviado para o repositório, marque `[x]` e eu conecto no código (e no cache offline do `public/service-worker.js`).

> [!IMPORTANT]
> **Atenção à branch do GitHub!**
> Todo o código atual da **v2 (ESOTERIC BATTLE)** está na branch **`mylegend-v2`** (PR #1 aberto). A branch `main` ainda aponta para a versão antiga.
> **Envie os novos arquivos na branch `mylegend-v2`** (ou só envie para `main` depois de aceitar/mergear o PR #1).

---

## Lote A — Top 5 Atual (Em Produção Agora)

### 1. Drops da Arena (Loot Drops)
*Pasta:* `public/sprites/stage/` · *Ferramenta:* Nano Banana (PNG transparente) ou Flow (`4×1` `#00FF00`)
- [ ] `public/sprites/stage/drop_heart.png` — Coração / Relíquia Rubi de Cura (`health_heart`)
- [ ] `public/sprites/stage/drop_energy.png` — Orbe Dourado-Ciano de Recarga (`energy_orb`)

### 2. Hitsparks Universais de Combate (`4×1` no Google Flow, `#00FF00`)
*Pasta:* `public/sprites/vfx/`
- [ ] `public/sprites/vfx/hitspark_light.png` — Faísca de golpe leve
- [ ] `public/sprites/vfx/hitspark_heavy.png` — Explosão de golpe pesado / carregado
- [ ] `public/sprites/vfx/hitspark_parry.png` — Clarão ciano-dourado de Parry (defesa perfeita)
- [ ] `public/sprites/vfx/hitspark_guard_crush.png` — Estilhaço roxo/vermelho de Quebra de Guarda

### 3. Curupira — Névoa da Ultimate + Lança Ritual
*Pasta:* `public/sprites/curupira/`
- [ ] `public/sprites/curupira/curupira_fog.png` — Textura de névoa mística tileável da Ultimate (Nano Banana, PNG transparente)
- [ ] `public/sprites/curupira/curupira_vfx_spear.png` — Lança Ritual `4×1` (Flow, `#00FF00`) — *substitui o placeholder atual de 534 bytes*

### 4. 3 Cartas de Upgrade da Horda (Intervalo entre Fases)
*Pasta:* `public/ui/cards/` · *Ferramenta:* Nano Banana (3:4, sem texto na arte)
- [ ] `public/ui/cards/card_power_surge.png` — **Fúria Rubi** (+25% dano)
- [ ] `public/ui/cards/card_swift_flow.png` — **Fluxo Arcano** (-20% recarga / +15% velocidade)
- [ ] `public/ui/cards/card_vital_heart.png` — **Coração Ancestral** (+220 HP máximo / cura total)

### 5. Logo Oficial & Banners de Combate (Nano Banana, PNG transparente)
*Pastas:* `public/ui/` e `public/ui/banners/`
- [ ] `public/ui/logo_esoteric_battle.png` — Logo oficial `ESOTERIC BATTLE` para a tela título
- [ ] `public/ui/banners/banner_fight.png` — Banner `FIGHT!`
- [ ] `public/ui/banners/banner_ko.png` — Banner `K.O.!`
- [ ] `public/ui/banners/banner_perfect.png` — Banner `PERFECT!`
- [ ] `public/ui/banners/banner_boss_warning.png` — Banner `WARNING: BOSS`

---

## Lote B — Mapas, Cristais, Plataformas e Vozes (Prompts Já Gerados)

### 1. 4 Cenários de Arena (800×450 JPG · 16:9 · Chão plano nos 18% inferiores)
*Pasta:* `public/backgrounds/`
- [ ] `public/backgrounds/crimson_citadel.jpg` — Cidadela Carmesim (hoje só procedural)
- [ ] `public/backgrounds/crystal_cavern.jpg` — Caverna de Cristais (hoje só procedural)
- [ ] `public/backgrounds/sunset_abyss.jpg` — Abismo Crepuscular (hoje só procedural)
- [ ] `public/backgrounds/enchanted_igapo.jpg` — **Igapó Assombrado** (tema novo do folclore brasileiro — Curupira & Musg)

### 2. Cristais Flutuantes & Plataformas da Arena
*Pasta:* `public/sprites/stage/` · *Ferramenta:* Nano Banana (PNG transparente)
- [ ] `public/sprites/stage/crystal_heal.png` — Cristal de Cura (2:3) *(já plugado no código via fallback opcional)*
- [ ] `public/sprites/stage/crystal_cooldown.png` — Cristal de Recarga (2:3) *(já plugado no código via fallback opcional)*
- [ ] `public/sprites/stage/platform.png` — Plataforma flutuante genérica (4:1, topo reto) *(já plugado no código)*
- [ ] *(Opcionais)* `public/sprites/stage/platform_<arenaTheme>.png` — Versões temáticas por mapa (`gothic_castle`, `gothic_jungle`, `gothic_oasis`, `crimson_citadel`, `crystal_cavern`, `sunset_abyss`, `enchanted_igapo`)

### 3. Kit de Vozes Beta (12 arquivos MP3 mono curtos, 64–96 kbps)
*Pasta:* `public/audio/voice/`
- [ ] **Neon Crab:** `neon_crab_intro.mp3`, `neon_crab_win.mp3`, `neon_crab_lose.mp3`
- [ ] **Curupira:** `curupira_intro.mp3`, `curupira_win.mp3`, `curupira_lose.mp3`
- [ ] **Soul Reaper:** `soul_reaper_intro.mp3`, `soul_reaper_win.mp3`, `soul_reaper_lose.mp3`
- [ ] **Musg:** `musg_intro.mp3`, `musg_win.mp3`, `musg_lose.mp3`

---

## Lote C — Próxima Leva (Guardado para Depois)

### 1. Efeitos de Combate e Arena Restantes
- [ ] `public/sprites/vfx/dust_dash.png` — Poeira de arrancada/corrida (`4×1` Flow)
- [ ] `public/sprites/vfx/dust_land.png` — Poeira de salto e aterrissagem no chão (`4×1` Flow)
- [ ] `public/sprites/stage/decal_crack.png` — Rachadura permanente/temporária no piso após impacto pesado (Nano Banana, PNG transparente)
- [ ] `public/sprites/stage/decal_scorch.png` — Marca de queimadura/plasma no piso (Nano Banana, PNG transparente)
- [ ] `public/sprites/stage/stage_eruption_vfx.png` — Pilar de erupção de lava da arena (`4×1` Flow)

### 2. Peças Faltando nos 4 Personagens Atuais
- [ ] **Neon Crab (`public/sprites/crab/`):**
  - [ ] `crab_portrait.png` — Retrato para HUD/Seleção (Nano Banana)
  - [ ] `crab_vfx_sp1.png` — VFX próprio para **Crescente Plasma** (`special1`, `4×1` Flow)
  - [ ] `crab_vfx_sp2.png` — VFX próprio para **Impacto Abissal** (`special2`, `4×1` Flow)
  - [ ] *(Opcional)* Folhas extras de movimento: `walk`, `jump`, `block`, `heavy`
- [ ] **Curupira (`public/sprites/curupira/`):**
  - [ ] `curupira_vfx_sp1.png` — VFX próprio para **Empurrão da Mata** (`special1`, `4×1` Flow)
  - [ ] *(Opcional)* Folhas extras de movimento: `walk`, `jump`, `dash`, `block`, `heavy`
- [ ] **Musg (`public/sprites/musg/`):**
  - [ ] `musg_vfx_sp1.png` — VFX próprio para **Socão Mutante** (`special1`, `4×1` Flow)
  - [ ] `musg_vfx_sp3.png` — VFX exclusivo para **Chuva de Lodo** (`special3`), diferenciando de `special2` (`musg_vfx_sludge.png`)
  - [ ] *(Opcional)* Folhas extras de movimento: `walk`, `jump`, `dash`, `block`, `heavy`

### 3. Telas, Clashes, Brasões & Apresentação
- [ ] **4 Clashes 16:9 faltando em `public/vs/`:**
  - [ ] `clash_curupira_vs_soul_reaper.jpg`
  - [ ] `clash_curupira_vs_musg.jpg`
  - [ ] `clash_curupira_vs_neon_crab.jpg`
  - [ ] `clash_musg_vs_neon_crab.jpg`
- [ ] **3 Brasões dos Lotes Temáticos (`public/ui/crests/`):**
  - [ ] `crest_abyss_forge.png` (Lote 01 · Abismo Neon)
  - [ ] `crest_cyber_arcane.png` (Lote 02 · Cyber-Arcano)
  - [ ] `crest_stellar_ruins.png` (Lote 03 · Ruínas Estelares)
- [ ] **4 Ilustrações de Final / Vitória (`public/endings/`):**
  - [ ] `ending_neon_crab.jpg`
  - [ ] `ending_curupira.jpg`
  - [ ] `ending_soul_reaper.jpg`
  - [ ] `ending_musg.jpg`
- [ ] **Chefe & Paralaxe:**
  - [ ] `public/vs/boss_obsidian_titan.png` — Retrato / card do aviso de Boss `Titã Obsidiano`
  - [ ] `public/backgrounds/fg_<arenaTheme>.png` — Silhuetas de primeiro plano (parallax `1.34×`) recortadas para substituir blocos escuros inferiores
- [ ] **Drops Extras Opcionais da Horda (`public/sprites/stage/`):**
  - [ ] `drop_shield.png` (Escudo Arcano)
  - [ ] `drop_rage.png` (Orbe Rubi de Fúria)
  - [ ] `drop_star.png` (Fragmento Estelar de pontuação)

### 4. Expansão de Áudio & Campanha (Sem Personagem Novo)
- [ ] **BGMs próprias para as novas arenas (`public/audio/bgm/`):**
  - [ ] `crimson_citadel.mp3`
  - [ ] `crystal_cavern.mp3`
  - [ ] `sunset_abyss.mp3`
  - [ ] `enchanted_igapo.mp3`
- [ ] **Narrador de Arena (`public/audio/announcer/`):** `round_1.mp3`, `round_2.mp3`, `final_round.mp3`, `fight.mp3`, `ko.mp3`, `perfect.mp3`, `you_win.mp3`
- [ ] **Modo Horda — Fases 4 a 6:** ligar as novas arenas na sequência da campanha em `src/modes/stageManager.ts` (assim que os cenários do Lote B chegarem)
