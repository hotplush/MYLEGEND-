# GRIMM MARÃ (MYLEGEND V2) — 32-Bit Pixel Art Action Fighter (640×360 @ 60 FPS)

> **[VER STATUS E ESCOPO ATUAL DO PROJETO (`STATUS.md`)](./STATUS.md)** — Documento vivo atualizado a cada mudança grande com checklist de assets pendentes, builds HTML5 (Y8) / Android APK e protocolo de colaboração (Antigravity + Claude).

Jogo de ação 2D estilo *League of Stickman* em **32-Bit Pixel Art** travado a **60 FPS reais (Fixed Timestep)** com resolução lógica **640×360 (16:9 letterbox)**, **Modo Horda (Fases & Chefes)** e **Modo Fight (1x1 Equilibrado — CPU ou P2 Local)**.

## 5 Sistemas Principais

1. **Renderização Pixel-Perfect (`640×360` 32-Bit):**
   - `<canvas>` lógico fixo `640×360` escalado em 16:9 com barras pretas, `image-rendering: pixelated`, `ctx.imageSmoothingEnabled = false` a cada frame e coordenadas arredondadas (`Math.round`).
   - UI retrô 32-bit com fontes `'Press Start 2P'` / `'Pixelify Sans'`, bordas sólidas `2px`, sombras duras `3px 3px 0px #000`, zero `border-radius` e botão **`CRT: ON/OFF`** com scanlines sutis.
2. **Loop Travado a 60 FPS Reais (`FIXED_STEP = 1000 / 60`):**
   - Acumulador com clamp `deltaTime <= 100ms` (funciona idêntico em telas 60Hz, 120Hz e 144Hz).
   - Cadência de quadros independente por estado: `idle` 7 FPS, `walk` 10 FPS, `run` 14 FPS, `jump` 10 FPS, `attack` 18 FPS, `dash` 16 FPS, `special1/2/3` 16 FPS, `hit/death` 10 FPS.
3. **Pipeline de Fichas (`src/engine/spriteNormalizer.ts`):**
   - Grade multi-linha `cols x rows` (`{ src, cols, rows, frames, fps, loop, triggerFrame }`).
   - Chroma-Key inteligente amostrando o pixel `(0, 0)` (verde `#00FF00` / magenta `#FF00FF`) com despill de halos.
   - Auto-Scale pela região central do tronco (`hero = 72px`, `boss = 88px`, `minion = 52px`; `death` herda escala do `idle`).
   - Ancoragem automática no chão (`footY` + `centerX`).
4. **Combate Action-RPG & Raios/Projéteis Desacoplados (`src/engine/vfxSystem.ts`):**
   - Locomoção `walk` → `run`, `jump`, combo `attack`, `dash` com pós-imagem pixelada, i-frames e cancelamento de ataque, e 3 Especiais com cooldowns independentes.
   - Feixes longos (`BeamVFX`) e projéteis renderizados diretamente no Canvas no `triggerFrame`, hitstop exato de 3 frames, screen shake inteiro e flash branco sólido de 2 frames.
5. **Modos Horda (`src/modes/stageManager.ts`) & Fight 1x1 (`src/modes/fightBalancer.ts`):**
   - `STAGES = [...]` declarativo com 3 fases, ondas mistas e chefes.
   - `FightBalancer` com HP normalizado (`1000`), combo scaling e limite de hitstun/knockback contra combos infinitos, jogável contra CPU reativa ou P2 Local.

## Como adicionar novos personagens
Basta adicionar uma nova entrada em [`CHARACTERS_DB`](src/data/charactersDb.ts) especificando `sizeTier` (`'hero' | 'boss' | 'minion'`) e suas fichas em `sheets`.
