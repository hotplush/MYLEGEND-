# Manual de Produção & Relatório Completo — ESOTERIC BATTLE

> **Documento antigo, guardado como histórico.** Cita personagens e regras que já saíram do jogo. O estado atual está em [`STATUS.md`](../STATUS.md).

> **Snapshot de Fim de Semana (13–14/12/2026)** · Branch ativa de produção: **`mylegend-v2`** · Engine HTML5 Canvas 32-Bit Pixel Art (`640×360` · 60 FPS fixos) + React 18 + TypeScript 5.6 + Web Audio Híbrido + Android Capacitor 6 APK (Samsung Galaxy Tab S9 FE + PC/Gamepad).

---

## 1. Resumo Executivo — Tudo o que Construímos nos Últimos 2 Dias

1. **Identidade & Arquitetura 32-Bit (`640×360` Pixel-Perfect)**
   - Renomeação oficial para **ESOTERIC BATTLE** em PWA, Android Manifest, Capacitor e telas do jogo.
   - Loop travado a **60 FPS reais** (`FIXED_STEP = 1000/60`), coordenadas inteiras (`Math.round`), `imageSmoothingEnabled = false`, toggle persistente `CRT: ON/OFF`, câmera dinâmica com zoom/zoom-punch e pós-processamento zero-alocação.
   - Cenários com **parallax multicamada** e 3 biomas pixel art em alta estética (`gothic_castle.jpg`, `gothic_jungle.jpg`, `gothic_oasis.jpg`) + 3 arenas procedurais extras (`Cidadela`, `Cristais`, `Abismo`).

2. **Elenco Atual Oficial (4 Lendas Jogáveis · Sem Personagens Genéricos)**
   - **Cavaleiro de Lava (`lava_knight`)** foi **retirado** do elenco jogável, da tela de título, dos Lotes e das ondas da Horda (arquivado internamente como `playable: false` apenas para compatibilidade de dados).
   - **Lote 01 — ABISMO NEON:**
     - **Caranguejo Neon (`neon_crab`)** — Fichas 32-bit, raio de plasma, tile oficial (`tile_neon_crab.jpg`), GIF VS (`gif_neon_crab.gif`), FX exclusivo (`fx_plasma.mp3`).
   - **Lote 02 — CYBER-ARCANO:**
     - **Ceifador Espectral (`soul_reaper`)** — Fichas completas (walk, run, jump, block, heavy, dash, K/L/U), tile (`tile_soul_reaper.jpg`), GIF VS (`gif_soul_reaper.gif`), FX exclusivo (`fx_scythe.mp3`).
     - **Musg (`musg`)** — Monstro de lodo (K: socão ampliado; L: projétil de lodo que prende/lentidão; U: chuva aérea de bombinhas de lodo), tile (`tile_musg.jpg`), GIF VS (`gif_musg.gif`), FX exclusivo (`fx_sludge.mp3`).
     - **Curupira (`curupira`)** — Lenda brasileira com pés virados para trás e mãos/pés laranja (K: empurrão; L: lança reta; U: bomba de fumaça em tela cheia com dano verde), tile (`tile_curupira.jpg`), GIF VS (`gif_curupira.gif`), FX exclusivo (`fx_curupira.mp3`).
   - **Lote 03 — RUÍNAS ESTELARES (Progressivo):**
     - Painel de requisitos e progresso na aba `LOTE 03` da seleção: desbloqueia ao **vencer o Modo Horda** ou **acumular 3 vitórias no Fight 1x1**, liberando as paletas Astrais **ESTELAR** e **NEBULOSA** para todas as lendas!

3. **Combate Competitivo & Game Juice 32-Bit**
   - **Fight 1x1 Melhor de 3 Rounds (Bo3):** Banners animados (`ROUND 1 — FIGHT!`, `K.O.!`, `FINAL ROUND`, `VICTORY`), gemas cristalinas de vitória por round na HUD e reset completo entre rounds.
   - **Defesa, Parry Ciano & Guard Crush:** Barra de Guarda (`0–100`) integrada ao escudo da HUD; Parry no timing de 10 frames restaura `+15` Guarda e atordoa o atacante; zerar a guarda dispara **Guard Crush** (45 frames de atordoamento + estilhaço + sub-bass).
   - **Agarrão (Throw) & Throw Tech:** `Frente + ATK` de perto ou botão dedicado `AGAR`/`H`/`RT` quebra defesa; se ambos agarrarem dentro de 7 frames acontece **Throw Tech** neutro.
   - **Air Tech (Recuperação Aérea):** Pressionar Pulo ou Defesa no ar após hitstun gira 360° com 10 frames de invulnerabilidade.
   - **Golpe Carregado (Estilo Mega Man):** Segurar `ATK` ilumina o sprite em dourado (sem blocos feios ao redor) com Super-Armor e dispara quebra-guarda ao soltar.
   - **Iluminação Aditiva & VFX:** Halos luminosos (`lighter`), reflexo no piso, sombras dinâmicas proporcionais à altura, partículas por bioma, hit-flash branco/ciano de 2 frames, afterimages fantasmas e marcas temporárias (scorch/rachaduras) no chão.

4. **Controles Multiplataforma & UX Android Ergonomia Mobile**
   - **Input Unificado (`inputManager.ts`):** Polling a 60 Hz de Touch, Teclado e Gamepad Bluetooth/USB (P1 e P2), auto-detecção de dispositivo, auto-ocultação dos botões virtuais ao usar teclado/controle, vibração dual-rumble e navegação completa nos menus.
   - **Layout Touch Android (Referência Stickman/Action):**
     - **Esquerda:** Pílula oval deslizante `◀ (●) ▶` (deslize o polegar sem soltar a tela!) + botão circular `▲ PULO` acima.
     - **Direita:** Botão circular gigante `ATK` (com carga integrada) rodeado por arco semicircular de 6 botões (`DEF`, `AGAR`, `SP1`, `SP2`, `ULT`, `DASH`).
   - **Modo Sandbox (Treino Livre):** Agora abre a tela de seleção antes da luta para escolher **Lutador, Paleta e Mapa/Arena** (`Castelo`, `Selva`, `Oásis`, `Cidadela`, `Cristais`, `Abismo`).

5. **Tela VS com GIFs Animados + Espelhamento Automático (`fighterMedia.ts` + `VsScene.tsx`)**
   - Todas as imagens estáticas (`tile_*.jpg` e `clash_*.jpg`) permanecem salvas em `public/vs/`.
   - Na **Seleção de Personagens**, os cards exibem as **Tiles 32-bit** oficiais dos 4 personagens.
   - Na **Tela VS**, o jogo exibe os **GIFs animados** (`gif_*.gif`) frente a frente, com **espelhamento automático (`scaleX(-1)`)**: P1 (esquerda) olha sempre para a direita (`→`) e P2/CPU (direita) espelha automaticamente para olhar para a esquerda (`←`) — nunca de costas um para o outro!

6. **Motor de Áudio Híbrido MP3 + Web Audio (`soundEngine.ts`)**
   - **5 Trilhas MP3 integradas** com crossfade suave e sidechain ducking: `menu.mp3`, `gothic_castle.mp3`, `gothic_jungle.mp3`, `gothic_oasis.mp3` e `victory.mp3`.
   - **9 SFX MP3 integrados** com pan estéreo 2D, pitch round-robin e sub-bass reforçado: `hit_light.mp3`, `hit_heavy.mp3`, `parry.mp3`, `dash.mp3` + 5 FX exclusivos de personagem (`fx_scythe.mp3`, `fx_plasma.mp3`, `fx_sludge.mp3`, `fx_curupira.mp3`, `fx_lava.mp3`).

7. **Persistência Versionada (`saveManager.ts`), Micro-Tutorial & Lista de Golpes**
   - Salvamento seguro em `localStorage` (`v1`): recorde e onda máxima da Horda, vitórias e melhor combo por personagem, volumes BGM/SFX, CRT, escala/opacidade/lado do touch, remapeamento de gamepad, `tutorialCompleted` e desbloqueio do Lote 03 / paletas Astrais.
   - **Micro-Tutorial Interativo** em 4 passos no topo da arena (na 1ª partida ou pelo botão **★ GUIA DE COMBATE** no Pause).
   - **Aba ⚔ LISTA DE GOLPES** no Pause listando automaticamente os golpes e módulos `SKILL_MODULES` do personagem atual com os botões do dispositivo ativo.

---

## 2. Manual Rápido de Produção (Para Quando Você Voltar no Domingo!)

### Capítulo A — Como Adicionar um Novo Personagem (Pipeline Automático `mylegend-character-forge`)
Você já tem a skill **`mylegend-character-forge`** instalada! Basta seguir este fluxo aqui no chat:
1. **Envie seu rascunho/desenho** do personagem + informe:
   - Nome e qual Lote (`LOTE 01`, `LOTE 02` ou `LOTE 03`)
   - Os 3 poderes (`K`, `L`, `U`) e o estilo de combate (`rushdown`, `zoner` ou `bruiser`)
2. **Aprovação do Modelo Conceito:** Eu gero o conceito 32-bit na mesma estética do jogo. Você aprova ou pede ajustes.
3. **Geração das Fichas 4×1 & Integração Plug-and-Play:** Após aprovação, eu gero/normalizo as fichas (`idle`, `run`, `attack`, `special1`, `special2`, `special3`, `hit_death` + `vfx` se houver), removo fundo com chroma-key inteligente e conecto automaticamente em:
   - `src/types/game.ts` (`CharacterId`)
   - `src/data/charactersDb.ts` (stats + `sheets` + `specials` com `SKILL_MODULES`)
   - `src/data/expansionPacks.ts` (Lote correspondente)
   - `src/modes/fightBalancer.ts` (multiplicador de equilíbrio 1x1)
   - `src/data/fighterMedia.ts` (Tile + GIF + orientação automática)
   - `public/service-worker.js` (cache offline PWA/Android)

### Capítulo B — Biblioteca Modular de Habilidades (`SKILL_MODULES`)
Qualquer golpe especial (`special1`, `special2`, `special3`) em `src/data/charactersDb.ts` pode combinar um ou mais blocos sem reescrever a engine:
- `melee_launcher` — Golpe corpo a corpo com `knockup` (combo aéreo) e `armorBreak` (quebra guarda).
- `projectile` — Projétil `straight` (reto), `arc` (arco parabólico) ou `homing` (teleguiado), opcional `piercing`, `count` e `onHitStatus`.
- `beam` — Raio contínuo com `length`, `thickness`, `duration` e sprite VFX opcional.
- `ground_hazard` — Zona no chão (`lava_pool`, `thorns`, `toxic_mist`) com dano por segundo (`dps`) e lentidão (`slowFactor`).
- `status_effect` — Buff (`target: 'self'`) ou Debuff (`target: 'enemy'`): `burn`, `slow`, `stun`, `superArmor`, `lifesteal`, `poison`.
- `summon` — Invoca aliado/totem temporário na arena.
- `screen_smoke` — Bomba de fumaça em tela cheia com névoa texturizada e dano periódico verde.

### Capítulo C — Como Adicionar Novas Músicas e Efeitos Sonoros (`.mp3`)
1. **Pelo GitHub:** Envie na branch **`mylegend-v2`** dentro de `public/audio/bgm/` ou `public/audio/sfx/` (ou envie na `main` e me avise no chat que eu puxo e integro!).
2. **Nomes automáticos reconhecidos pelo `soundEngine.ts`:**
   - **BGM (`public/audio/bgm/`):** `menu.mp3`, `gothic_castle.mp3`, `gothic_jungle.mp3`, `gothic_oasis.mp3`, `victory.mp3`
   - **SFX Combate (`public/audio/sfx/`):** `hit_light.mp3`, `hit_heavy.mp3`, `hit_finisher.mp3`, `charge_release.mp3`, `parry.mp3`, `guard_crush.mp3`, `dash.mp3`, `ko.mp3`
   - **SFX por Personagem (`public/audio/sfx/`):** `fx_scythe.mp3`, `fx_plasma.mp3`, `fx_sludge.mp3`, `fx_curupira.mp3`, `fx_lava.mp3` (para novos personagens, basta adicionar a chave em `EXTERNAL_SFX_KEYS` e no `switch` de `playSpecial` em `src/audio/soundEngine.ts`).

### Capítulo D — Como Adicionar Tiles & GIFs com Espelhamento Automático
1. Salve a imagem estática otimizada (`~960×540` JPG) em `public/vs/tile_<id>.jpg` e o GIF (`640×360`) em `public/vs/gif_<id>.gif`.
2. Registre em `src/data/fighterMedia.ts`:
   ```ts
   novo_heroi: {
     tileSrc: './vs/tile_novo_heroi.jpg',
     gifSrc: './vs/gif_novo_heroi.gif',
     naturalFacing: 'right', // coloque 'left' se a arte original olhar para a esquerda!
   }
   ```
3. Pronto! Tanto a grade de seleção (`SelectScene`) quanto a tela de confronto (`VsScene`) espelham automaticamente o personagem da direita para encarar o da esquerda!

### Capítulo E — Como Gerar e Baixar o APK Android (Galaxy Tab S9 FE)
- Todo push na branch **`mylegend-v2`** dispara automaticamente o workflow **Android APK Builder (Capacitor)** no GitHub Actions (`.github/workflows/build-android-apk.yml`).
- Ele roda `npm run build` (`tsc && vite build`), sincroniza o Capacitor Android em modo **Landscape Imersivo Fullscreen**, compila o APK Debug & Release via Gradle e publica o artefato pronto para download na aba **Actions** do repositório `hotplush/MYLEGEND-` (e eu sempre atualizo o card de download direto aqui no chat!).
