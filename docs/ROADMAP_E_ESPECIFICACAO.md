# MYLEGEND — Arquitetura Viva, Bíblia de Expansões & Blueprint da Sprint 3

> **Documento antigo, guardado como histórico.** Cita personagens e regras que já saíram do jogo. O estado atual está em [`STATUS.md`](../STATUS.md).

> **Norte Absoluto (Base da Ideia Preservada):**
> Jogo de ação/luta 2D em **32-Bit Pixel Art (640×360, 16:9 letterbox, 60 FPS travados)** com combate tátil, rápido e visceral (estilo *League of Stickman* + *BlazBlue: Cross Tag Battle*), **sem sistemas inchados de RPG/inventário**. Foco total em **sensação de impacto, áudio que estala, visual autoral em Lotes Temáticos e fluidez nativa no Galaxy Tab S9 FE**.

---

## 1. Status Atual do Sistema (Sprints 1, 2 e Upgrade 18-Skills Concluídos)

| Pilar / Skill Aplicada | O que já está vivo no código |
| :--- | :--- |
| **Áudio Visceral 2.0** (`game-audio-designer` + `sound-design-specialist`) | Mixagem com *Master Compressor*, saturação suave para alto-falantes mobile, **Sidechain Bus Ducking** na BGM, impactos em 4 camadas com **síntese FM** + corte de lama (300 Hz) + *round-robin*, **áudio espacial estéreo 2D**, **BGM adaptativa vertical em 3 níveis** e limite de 14 vozes simultâneas (`src/audio/soundEngine.ts`). |
| **Combate & Core Loop** (`core-game-mechanics-designer` + `game-design-philosophy-coach`) | Input Buffer (120 ms), Coyote Time (90 ms), combo `1-2-FINISHER` (`tá-tá-PÁ!`), **Esquiva Perfeita (Just-Evade)** recompensando risco voluntário com +22 Energia e micro Slow-Mo, hitstop escalonado (2f/4f/6f), hitsparks direcionais e Slow-Mo de K.O. (`src/engine/combatEngine.ts`). |
| **Cinema & Corpo** (`game-cinematic-storyboard` + `acting-alfie-allen`) | **Super-Flash Cinematográfico** em Ultimates/Overdrive com barras pixeladas sem quebra espacial, **Boss Intro** com alerta e stinger, e pistas físicas de sobrevivência em HP crítico (<28%). |
| **UI/UX, HUD & Safe-Area** (`game-ui-ux-designer` + `responsive-game-hud-canvas`) | Hierarquia Tier 1 limpa, **Pause Instantâneo** (`II PAUSE` / `Esc` / `P`) com *Retomar* em destaque + controles de BGM/SFX/Vibração/Shake/Modo Leve, alerta diegético de HP crítico e suporte a `env(safe-area-inset-*)`. |
| **Seleção por Lotes Temáticos** (`world-building-bible-concept-art`) | Layout 3 colunas estilo **BlazBlue: Cross Tag Battle**, fileiras declarativas `EXPANSION_PACKS` com banners, 5 slots por lote (`◆` para futuros lutadores com preview de DNA visual) e **Color Select** (`Original`, `Eclipse`, `Solar`) funcionando ao vivo no combate. |
| **Pixel Art, Parallax & Mobile** (`pixel-art-retro-concept-art` + `parallax-depth-specialist` + `mobile-game-engineer`) | **Ordered Bayer Dithering 2×2** no céu, *color cycling* no piso, **parallax multi-eixo (X + Y)** em 7 camadas (`0.08×` até `1.34×`), **cache LRU de paletas (teto 160 entradas)** e **Modo Leve (Bateria)**. |

---

## 2. Mini-Bíblia de Mundo dos Lotes Temáticos (Expansão Modular)

Cada lote funciona como um ecossistema visual e mecânico coerente (4 a 5 lutadores por fileira na tela BBTAG):

### Lote 01 · `ABISMO & FORJA` (`#9E1B5E` / `#FF70C2`) — *Expansão Base*
- **DNA Visual:** Quitina escura com neon rosa-elétrico bioluminescente + ferro obsidiana rachado por magma.
- **Regras do Bioma:** Organismos de pressão abissal e guerreiros moldados em vulcões antigos.
- **Roster Atual (2/5):**
  1. **Caranguejo Neon Rosa** — *Rushdown ágil*, combos rápidos, rajada de plasma rosa (`K/L/U`).
  2. **Cavaleiro Cinza de Lava** — *Bruiser pesado*, grande alcance, ondas de magma em área.
- **Slots `◆` Abertos (3/5):** Ideal para 1 criatura abissal *Zoner/Grappler* nas férias!

### Lote 02 · `CYBER-ARCANO` (`#0E6B78` / `#54FFE8`) — *Em Produção (Férias)*
- **DNA Visual:** Armaduras geométricas de vidro negro, runas ciano gravadas a laser e fios de energia cristalina.
- **Regras do Bioma:** Construtos e duelistas movidos pela energia dos cristais da Fase 2 (`crystal_cavern`).
- **Roster (0/5 `◆`):** Espaço reservado para os primeiros lutadores 100% novos criados no fluxo autoral!

### Lote 03 · `RUÍNAS ESTELARES` (`#4A2B82` / `#FFD166`) — *Em Produção*
- **DNA Visual:** Pedra crepuscular antiga, detalhes dourados, silhuetas etéreas e mantos rasgados sob a Lua Dourada.
- **Regras do Bioma:** Guardiões esquecidos da Cidadela (`crimson_citadel`) que lutam com lâminas lunares e gravidade.

---

## 3. Sprint 3 — Fábrica de Novos Personagens (+3 Lutadores Polidos)

> **Princípio de Produção (`game-producer` + `game-design-philosophy-coach`):**
> *Vertical Slice primeiro — nunca crie 3 personagens pela metade.* Cada lutador entra **1 por vez**, passando pelos **4 Portões de Qualidade (Phase-Gates)** até estar 100% divertido no Tab S9 FE antes de abrir o próximo!

### Fluxo Autoral Oficial (Rascunho → Referências → Flow → Motor)
1. **Portão 1 · Conceito & Anatomia (`creature-design-concept-art` + `acting-alfie-allen`):**
   - Definir **nicho ecológico e esqueleto** (centro de massa, membros, como se move de verdade) + **silhueta única** reconhecível mesmo toda preta em `72px` de altura.
   - Definir **1 Verbo Assinatura** (ex.: *Teleportar atrás do alvo*, *Puxar inimigos com gancho*, *Carregar contra-ataque blindado*) — proibido ser apenas "skin" do Caranguejo ou do Cavaleiro!
   - Definir **paleta limitada (16–32 cores)** com *hue-shifting* (sombras frias, luzes quentes) e contorno consistente (`pixel-art-retro-concept-art`).
2. **Portão 2 · Fichas Pixel-Perfect (`SpriteNormalizer`):**
   - Gerar/desenhar fichas com fundo sólido chroma-key (`#00FF00` ou `#FF00FF`, sem degradê no fundo) nas grades padrão:
     - `idle` (`6×1`, 7 FPS), `walk` (`6×1`, 10 FPS), `run` (`6×1`, 14 FPS), `jump` (`4×1`, 10 FPS)
     - `attack` (`6×1`, 18 FPS), `dash` (`4×1`, 16 FPS)
     - `special1` (`6×1`, 16 FPS), `special2` (`6×1`, 16 FPS), `special3` (**grade `4×2`**, 16 FPS)
     - `hit/death` (`6×1`, 10 FPS)
   - **Regra de Ouro para Raios/Projéteis:** O personagem faz apenas a pose de disparo na ficha; o feixe longo ou projétil é animado em mini-ficha VFX separada (`beamVfxSrc`) ancorada via `muzzleOffsetX / muzzleOffsetY`.
3. **Portão 3 · Registro Declarativo & Áudio Assinatura:**
   - Inserir o novo objeto em `src/data/charactersDb.ts` (`CHARACTERS_DB`).
   - Adicionar o `CharacterId` ao lote correspondente em `src/data/expansionPacks.ts` (`EXPANSION_PACKS`) — a tela BBTAG e as 3 paletas de cor (`Original / Eclipse / Solar`) passam a funcionar automaticamente!
   - Calibrar timbre de impacto (estilo sonoro FM + peso) e balanceamento 1v1 no `FightBalancer`.
4. **Portão 4 · Playtest Real no Galaxy Tab S9 FE (Definition of Done):**
   - Teste de 5 minutos em **Horda** + **Fight 1x1** (incluindo *mirror match*).
   - Verificar: pés cravados no chão em todos os golpes, *Super-Flash* alinhado, zero queda de FPS em 60 FPS travados, e aprovação no *"Teste dos 3 Segundos"* (*"Dá vontade de jogar outra partida?"*).

### Metas Concretas da Sprint 3
- **3.1 — Polimento dos 2 Lutadores Base:** adicionar ficha `run` dedicada do Caranguejo Neon + fichas multi-quadro reais do Cavaleiro Cinza de Lava.
- **3.2 — Lutador #3 (Lote 01 ou Lote 02):** 1º personagem inédito criado do zero no fluxo acima (ex.: *Duelista Cyber-Arcano* ou *Predador Abissal*).
- **3.3 — Lutadores #4 e #5:** completar 5 lutadores jogáveis polidos (1 fileira completa ou 2 lotes povoados), prontos para o **Teaser Trailer de Revelação** (`trailer-promo-storyboard`)!

---

## 4. Sprint 4 — Equalização Final, PCG de Desafios & APK Release
- Balanceamento fino entre os 5 lutadores no `FightBalancer` (matchups justos e divertidos).
- Opcional (sem inchar): **Modo Horda com Seed Determinística (`procedural-content-generation`)** para variações rejogáveis de ondas mantendo sempre um piso alto de qualidade e ritmo.
- Build Release final otimizado para Android (`Galaxy Tab S9 FE` e celulares intermediários).
