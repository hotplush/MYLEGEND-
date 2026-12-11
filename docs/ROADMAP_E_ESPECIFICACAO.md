# MYLEGEND — Roadmap Vivo & Especificação de Expansões (Lotes Temáticos)

> Documento de referência salvo no repositório para guiar os próximos upgrades de Game Design, Áudio Visceral, +3 Personagens Polidos e a Tela de Seleção por Lotes Temáticos (estilo *BlazBlue: Cross Tag Battle*).

## 1. Tela de Seleção por Lotes Temáticos (Blueprint BBTAG em 640×360)
- **Layout 3 Colunas:**
  - **Esquerda (`156px`):** Destaque grande do lutador `P1` (animação `idle`/arte + nameplate chanfrado na base).
  - **Centro (`328px`):** Carrossel vertical de **Lotes Temáticos (`EXPANSION_PACKS`)**. Cada fileira contém:
    - **Esquerda da fileira (`108px`):** Banner/Logo temático da expansão com cor assinatura.
    - **Direita da fileira (`5 slots × 40px`):** Retratos dos personagens do lote; slots ainda não lançados exibem losangos **`◆`** (indicando futuras adições no lote).
  - **Direita (`156px`):** Destaque grande do lutador `P2 / CPU` (espelhado frente a frente) + nameplate na base.
  - **Base central:** Controles rápidos de **Paleta de Cor (`Color Select`)**, **Dificuldade**, **Modo (CPU / P2)** e **Arena**.
- **Tamanho recomendado por lote:** **4 a 5 personagens por expansão temática** (visualmente equilibrado em `640×360` e viável para produção autoral de alta qualidade).

## 2. Sprints de Polimento (Foco em Fluidez, Som & Peso — Sem RPG Complexo)
1. **Sprint 1 — Áudio Visceral & Game Feel ("Estalo e Euforia"):**
   - Áudio multicamada (estalo agudo + corpo + sub-bass 60Hz + variação de pitch ±8% + escalada pentatônica de combo + suporte a SFX `.ogg` + BGM 32-bit).
   - **Input Buffer (120ms)**, **Hitsparks pixel-art direcionais**, **combo básico 1-2-FINISHER (`tá-tá-PÁ!`)**, **Slow-Motion no K.O./Chefe**, **`muzzleOffset`** por golpe e **Haptics/Vibração leve** no Android.
2. **Sprint 2 — Tela de Seleção por Lotes Temáticos (BBTAG) + `EXPANSION_PACKS`:**
   - Migrar `SelectScene.tsx` para o layout de fileiras por expansão com slots `◆`, carrossel de lotes e seleção de paleta de cor.
3. **Sprint 3 — Polimento dos Lutadores Base + Entrada dos +3 Novos Personagens:**
   - Ficha `run` dedicada do Caranguejo Neon + fichas multi-quadro reais do Cavaleiro de Lava.
   - Integração dos **+3 novos personagens** criados via fluxo *Rascunho → Referências → Flow → Polimento Mecânico* (cada um com mecânica assinatura própria, não apenas skin!).
4. **Sprint 4 — Balanceamento Final & APK Release (Galaxy Tab S9 FE):**
   - Equalização fina dos 5 lutadores no `FightBalancer` + build Android otimizado.
