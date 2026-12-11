# MYLEGEND — Guia Oficial de Criação de Personagens (Google Flow + Pacote `.zip`)

> Use este guia sempre que for criar um novo lutador para qualquer **Lote Temático** (`Lote 01 · Abismo & Forja`, `Lote 02 · Cyber-Arcano`, `Lote 03 · Ruínas Estelares`, etc.). Seguindo esta estrutura, basta você enviar o `.zip` pronto que eu encaixo o lutador no motor em minutos, com **pés cravados no chão, 3 paletas de cor automáticas, Super-Flash, Golpe Carregado e VFX reais do Google Flow**.

---

## 1. Estrutura Ideal da Pasta / `.zip` para Enviar

Compacte uma única pasta com o nome do personagem (sem espaços ou acentos, ex.: `samurai_ciano.zip`):

```text
samurai_ciano.zip
└── samurai_ciano/
    ├── ficha.txt                # Nome, Lote, 3 especiais e estilo de som (modelo abaixo)
    ├── sprites/                 # Animações do CORPO do personagem (sempre olhando para a DIREITA)
    │   ├── 01_idle.png          # 6x1 (6 quadros em 1 linha) — 7 FPS
    │   ├── 02_walk.png          # 6x1 — 10 FPS
    │   ├── 03_run.png           # 6x1 — 14 FPS
    │   ├── 04_jump.png          # 4x1 — 10 FPS (pulo: impulso -> subida -> ápice -> queda)
    │   ├── 05_dash.png          # 4x1 — 16 FPS (avanço rápido horizontal)
    │   ├── 06_attack.png        # 6x1 — 18 FPS (combo básico rápido)
    │   ├── 07_heavy.png         # 6x1 — 14 FPS (opcional: pose do Golpe Carregado / Socão!)
    │   ├── 08_special1.png      # 6x1 — 16 FPS (pose de disparo do Especial 1 [K])
    │   ├── 09_special2.png      # 6x1 — 16 FPS (pose de disparo do Especial 2 [L])
    │   ├── 10_special3_ult.png  # 4x2 (8 quadros em 2 linhas!) — 16 FPS (Ultimate [U])
    │   └── 11_hit_death.png     # 6x1 — 10 FPS (quadros 1-2: hit / quadros 3-6: morte caindo)
    └── vfx/                     # Efeitos de PODERZINHOS SEPARADOS (resolve 100% os cortes!)
        ├── vfx_sp1.png          # 4x1 (projétil, onda de corte, esfera ou rajada do Especial 1)
        ├── vfx_sp2.png          # 1x3 (3 faixas empilhadas para raio longo) OU 4x1 (projétil)
        └── vfx_sp3_ult.png      # 1x3 (raio gigante) OU 4x1 (explosão/pilar da Ultimate)
```

> **Por que separar `sprites/` e `vfx/`?**
> Quando o poder (raio, corte de energia, fogo) é desenhado *dentro* da ficha do personagem, ele bate na borda da célula e fica cortado. Quando você gera o poder separado na pasta `vfx/`, o motor (`PixelVfxSystem`) anima **a sua arte pixelada real do Google Flow** saindo exatamente da mão/arma do lutador (`muzzleOffsetX / Y`) e cruzando a arena inteira sem nenhum corte!

### Modelo do `ficha.txt` (copie e preencha em 30 segundos)
```text
ID: samurai_ciano
NOME: SAMURAI CIANO
TITULO: LÂMINA DE CRISTAL
QUALIDADE: HERÓI (ou MONSTRO)
LOTE: LOTE 02 · CYBER-ARCANO
ESTILO_DE_LUTA: Ágil / Médio / Pesado
SOM_IMPACTO: neon (plasma/lâmina) ou lava (pesado/fogo/pedra)
COR_PRINCIPAL: #54FFE8
COR_SECUNDARIA: #FF2A9D

ESPECIAL_1 (K): Corte de Fase — [projétil / onda / avanço]
ESPECIAL_2 (L): Raio Prismático — [feixe longo / rajada]
ULTIMATE (U): Julgamento Arcano — [raio gigante / explosão em área]
```

---

## 2. Regras de Ouro no Google Flow (Para o `SpriteNormalizer` Encaixar Perfeito)

1. **Sempre vista lateral 2D pura (`strict 2D side-view fighting game perspective`)**, personagem olhando para a **DIREITA (`facing right`)**.
2. **Fundo sólido verde chroma-key puro `#00FF00`** — sem degradê, sem sombra projetada no chão, sem linhas de grade desenhadas, sem texto ou números.
3. **Containment Lock (Enquadramento Travado):** deixe cerca de **15% de margem verde livre** em cima, embaixo e nos lados de cada quadro para nenhuma espada, garra ou pé ser cortado.
4. **Mesmo tamanho e mesma paleta** em todas as fichas: gere primeiro o **Passo 0 (Base Pixel Art)** a partir da sua arte original e use **essa imagem pixelada aprovada como referência fixa** em todos os prompts seguintes!
5. **Poderes (`special1/2/3`) sem atravessar a borda:** na ficha do personagem, ele faz a pose dramática de carregar e disparar (com um pequeno brilho na mão/arma); o raio ou projétil comprido vai na ficha separada `vfx/`!

---

## 3. Prompts Prontos para Copiar e Colar no Google Flow

### PASSO 0 — Converter sua arte original em Pixel Art 32-Bit (Vista Lateral de Luta)
*Suba a sua imagem/rascunho do personagem como referência no Google Flow e cole:*

```text
Convert this exact character design into a crisp 32-bit retro fighting game pixel art sprite (PS1/SNES arcade fighting style like BlazBlue / Guilty Gear / Darkstalkers). Strict 2D side-view fighting stance, facing right, full body visible from head to feet. Clean pixel clusters, dark crisp exterior pixel outline, rich hue-shifted 16-32 color palette, strong readable silhouette, zero anti-aliasing blur, zero painterly gradients. Solid flat pure neon green background (#00FF00), zero floor shadow, zero text, centered with generous 15% empty green padding around the entire body.
```

---

### PASSO 1 — Template Universal de Ficha `6×1` (Usar com a imagem do Passo 0 como referência!)
*Substitua apenas o trecho `[COLAR AÇÃO AQUI]` pela ação desejada da tabela abaixo:*

```text
Using the exact same 32-bit pixel art character design, colors, proportions, and pixel density from the reference image, create a clean 2D fighting game sprite sheet arranged in a single horizontal row of EXACTLY 6 evenly spaced frames (6 columns x 1 row) from left to right.
FRAMING & CONTAINMENT LOCK: Strict 2D side-view, facing right, consistent character height and aligned foot baseline across all 6 frames, 15% empty margin inside every invisible frame cell so limbs and weapons are never clipped. No grid lines, no borders, no numbers, no floor shadows.
ANIMATION ACTION: [COLAR AÇÃO AQUI]
Solid flat pure neon green chroma-key background (#00FF00). Crisp 32-bit arcade pixel art, zero blur.
```

**Trechos prontos para `[COLAR AÇÃO AQUI]`:**
- **`01_idle.png` (6×1):** `Seamless looping combat idle stance: subtle rhythmic breathing, slight torso bob, knees springy, weapon/claws poised for battle.`
- **`02_walk.png` (6×1):** `Seamless looping tactical forward walk cycle: balanced confident fighting step, arms guarded, feet planting firmly on the same ground baseline.`
- **`03_run.png` (6×1):** `Seamless looping aggressive sprint/run cycle: body leaning forward sharply, fast pumping stride, dynamic motion silhouette.`
- **`06_attack.png` (6×1):** `Fast basic melee strike combo: Frame 1 sharp wind-up anticipation, Frame 2 explosive forward slash/punch extension with short pixel smear arc, Frame 3-4 impact follow-through, Frame 5-6 snappy recovery back to stance.`
- **`07_heavy.png` (6×1 — Golpe Carregado / Socão):** `Heavy charged power punch/smash: Frame 1-2 deep crouched wind-up pulling fist/weapon back with small glowing energy spark on the hand, Frame 3-4 lunging devastating overhead/straight smash impact with crisp impact flare, Frame 5-6 weighty recoil recovery.`
- **`08_special1.png` (6×1):** `Special Attack 1 casting pose: Frame 1-2 dramatic energy gathering stance, Frame 3-4 powerful forward thrust/release pose aimed right with small muzzle flash at the hand/weapon tip (DO NOT draw a long beam touching the frame edge), Frame 5-6 recoil recovery.`
- **`09_special2.png` (6×1):** `Special Attack 2 heavy technique: Frame 1-2 intense crouched charge gathering aura tightly around body, Frame 3-4 explosive forward release/lunge strike aimed right staying fully inside the cell, Frame 5-6 cool recovery.`
- **`11_hit_death.png` (6×1):** `Damage and knockout sequence: Frame 1-2 sharp hitstun recoil leaning backward in pain, Frame 3 staggering collapse, Frame 4 falling backward, Frame 5 hitting the ground, Frame 6 defeated lying flat on the ground baseline.`

---

### PASSO 2 — Template `4×1` (`04_jump.png` e `05_dash.png`)
```text
Using the exact same 32-bit pixel art character design, colors, proportions, and pixel density from the reference image, create a clean 2D fighting game sprite sheet arranged in a single horizontal row of EXACTLY 4 evenly spaced frames (4 columns x 1 row) from left to right.
FRAMING & CONTAINMENT LOCK: Strict 2D side-view, facing right, 15% empty green margin inside every frame cell, no clipped limbs, no grid lines, no floor shadows, no text.
ANIMATION ACTION: [COLAR AÇÃO 4x1 AQUI]
Solid flat pure neon green chroma-key background (#00FF00). Crisp 32-bit arcade pixel art, zero blur.
```
- **`04_jump.png` (4×1):** `4-frame jump cycle: Frame 1 crouched takeoff anticipation, Frame 2 rising upward airborne pose, Frame 3 peak mid-air tucked apex, Frame 4 descending landing preparation.`
- **`05_dash.png` (4×1):** `4-frame high-speed horizontal dash: Frame 1 low coiled launch, Frame 2-3 stretched aerodynamic forward burst sliding horizontally right, Frame 4 sharp braking slide stop.`

---

### PASSO 3 — Template `4×2` (8 Quadros) para a Ultimate (`10_special3_ult.png`)
```text
Using the exact same 32-bit pixel art character design, colors, proportions, and pixel density from the reference image, create an epic 2D fighting game ULTIMATE attack sprite sheet arranged in a clean 4 columns x 2 rows grid (EXACTLY 8 frames total: top row frames 1-4 left to right, bottom row frames 5-8 left to right).
FRAMING & CONTAINMENT LOCK: Strict 2D side-view, facing right, consistent scale and aligned baseline in all 8 cells, 15% empty green margin inside every cell so nothing touches frame edges. No grid lines, no text, no floor shadows.
ANIMATION ACTION: Frames 1-3 dramatic super-charge buildup with crackling energy tight around the body, Frame 4 peak power stance, Frames 5-6 explosive ultimate release pose aimed right with bright muzzle flash at hands/weapon (keep beam/explosion strictly out of cell edges), Frames 7-8 dramatic recoil and return to combat stance.
Solid flat pure neon green chroma-key background (#00FF00). Crisp 32-bit arcade pixel art, zero blur.
```

---

### PASSO 4 — Prompts de PODERZINHOS SEPARADOS (`vfx/`) — O Segredo do Visual de Arcade!

#### A) Feixe / Raio Longo Contínuo (`vfx_sp2.png` ou `vfx_sp3_ult.png` — Grade `1×3`, igual ao raio do Caranguejo!)
```text
32-bit arcade fighting game pixel art VFX sprite sheet ONLY (NO character).
Layout: 3 separate horizontal energy beam variations stacked vertically in 1 column x 3 rows, evenly spaced with clean empty green gaps between rows.
Visual: Intense horizontal [DESCREVA O ELEMENTO: ex. cyan arcane plasma laser / golden solar lightning beam / crimson magma fire torrent] shooting straight from left to right, bright white-hot core, crackling pixel sparks and jagged lightning arcs along the edges, high contrast 32-bit pixel art, zero blur, no grid lines, no text.
Solid flat pure neon green chroma-key background (#00FF00).
```

#### B) Projétil / Onda de Corte / Esfera de Energia (`vfx_sp1.png` — Grade `4×1` horizontal)
```text
32-bit arcade fighting game pixel art VFX sprite sheet ONLY (NO character).
Layout: EXACTLY 4 evenly spaced animation frames in a single horizontal row (4 columns x 1 row) showing a looping flying projectile moving from left to right.
Visual: [DESCREVA O PODER: ex. glowing cyan crescent sword slash wave / spinning dark fire skull orb / jagged pink plasma sawblade], crisp pixel clusters, bright white core with vibrant colored outer glow, 15% green margin around each frame, no grid lines, no text, zero blur.
Solid flat pure neon green chroma-key background (#00FF00).
```

---

## 4. Checklist Rápido Antes de Enviar o `.zip`
- [ ] Todos os sprites olhando para a **direita**?
- [ ] Fundo **verde `#00FF00` liso** sem sombra no chão e sem linhas de grade?
- [ ] Os 3 poderes (`special1/2/3`) têm poses sem corte nas bordas + arquivos separados na pasta `vfx/`?
- [ ] O `ficha.txt` diz o **nome, Lote Temático e descrição dos 3 especiais**?

Pronto! Suba o `.zip` aqui no chat que eu integro o lutador completo no **MYLEGEND**, calibro hitboxes/som/balanceamento e já gero o APK atualizado para o seu **Tab S9 FE**!
