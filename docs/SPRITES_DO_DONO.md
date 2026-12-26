# Sua parte: sprites e artes

**Lista única e sempre atualizada** do que só você pode fazer. A cada mudança no jogo que precise de arte nova, a linha entra aqui no mesmo envio. Conferida arquivo por arquivo em `2026-12-26`.

- `[ ]` falta · `[x]` chegou e está ligado no jogo.
- **Nada aqui trava o jogo:** cada item já funciona com arte emprestada (a coluna "Hoje usa" diz qual).
- Mandou o arquivo com o nome certo? Os testes avisam que ele chegou e falta ligar.

## Como mandar

| Regra | Valor |
|---|---|
| Fundo | transparente de verdade (PNG), sem verde nem xadrez |
| Folha | quadros do mesmo tamanho, em grade (`4×2` = 4 colunas e 2 linhas) |
| Altura do quadro | lutador perto de 230 px, igual às folhas atuais |
| Lado | virado para o mesmo lado das folhas atuais do personagem |
| Cuidado | nada pode encostar na borda do quadro: vira corte ou mão solta |

## 1. Novo: combate aéreo (4 lutadores)

São os golpes criados agora. É o que mais muda a sensação do jogo.

| Pose | Quadros | O que mostra | Hoje usa |
|---|---|---|---|
| `12_launch` | `4×2` (8) | golpe de baixo para cima, saindo do chão; acerta no 4º quadro | ataque comum |
| `13_air_attack` | `4×2` (8) | corpo no ar, pernas recolhidas, golpe rápido; acerta no 4º | ataque comum (parece em pé no ar) |
| `14_dive` | `3×2` (6) | 2 armando no alto, 2 caindo, 2 do impacto agachado | golpe pesado |

- [ ] `public/sprites/v2/ceifador/ceifador_12_launch.png`
- [ ] `public/sprites/v2/ceifador/ceifador_13_air_attack.png`
- [ ] `public/sprites/v2/ceifador/ceifador_14_dive.png`
- [ ] `public/sprites/v2/caboclo/caboclo_12_launch.png`
- [ ] `public/sprites/v2/caboclo/caboclo_13_air_attack.png`
- [ ] `public/sprites/v2/caboclo/caboclo_14_dive.png`
- [ ] `public/sprites/v2/curupira/curupira_12_launch.png`
- [ ] `public/sprites/v2/curupira/curupira_13_air_attack.png`
- [ ] `public/sprites/v2/curupira/curupira_14_dive.png`
- [ ] `public/sprites/v2/cuca/cuca_12_launch.png`
- [ ] `public/sprites/v2/cuca/cuca_13_air_attack.png`
- [ ] `public/sprites/v2/cuca/cuca_14_dive.png`

## 2. Novo: cartas de bênção

Imagem 3:4 (384×512), no estilo das 3 prontas, **sem texto**: o jogo escreve o nome. Hoje as 11 novas usam as 3 antigas com outra cor.

- [x] `public/ui/cards/card_power_surge.png` · Fúria Rubi
- [x] `public/ui/cards/card_swift_flow.png` · Fluxo Arcano
- [x] `public/ui/cards/card_vital_heart.png` · Coração Ancestral
- [ ] `public/ui/cards/card_fire_trail.png` · Rastro de Fogo (o dash deixa fogo) · laranja
- [ ] `public/ui/cards/card_ground_shock.png` · Abalo (o chão explode) · âmbar
- [ ] `public/ui/cards/card_cutting_wave.png` · Onda Cortante (lâmina de energia) · azul claro
- [ ] `public/ui/cards/card_venom.png` · Golpe Venenoso · verde
- [ ] `public/ui/cards/card_chill.png` · Toque Gelado · azul gelo
- [ ] `public/ui/cards/card_last_blast.png` · Explosão Final (inimigo derrotado explode) · laranja
- [ ] `public/ui/cards/card_thirst.png` · Sede (golpe devolve vida) · vermelho
- [ ] `public/ui/cards/card_riposte.png` · Contragolpe (parry explode) · ciano
- [ ] `public/ui/cards/card_sky_hunter.png` · Caçador do Ar · lilás
- [ ] `public/ui/cards/card_mercy.png` · Golpe Final (inimigo quase caindo) · rosa
- [ ] `public/ui/cards/card_catalyst.png` · Combustão (dano em quem queima) · dourado

## 3. Lutadores: poses que faltam

Pose de defesa: os 4 usam a pose parada. Uma folha `4×1` (4 quadros) resolve.

- [ ] `public/sprites/v2/ceifador/ceifador_15_block.png`
- [ ] `public/sprites/v2/caboclo/caboclo_15_block.png`
- [ ] `public/sprites/v2/curupira/curupira_15_block.png`
- [ ] `public/sprites/v2/cuca/cuca_15_block.png`

Golpes que hoje repetem a animação de outro:

- [ ] `public/sprites/v2/curupira/curupira_06_attack.png` · **o mais urgente desde a 2.6.0** · combo de garras `4×2`: 1 a 3 garra descendo, 4 e 5 garra subindo, 6 a 8 as duas cruzadas · hoje usa um pedaço do Ultimate, e os 3 golpes têm a mesma pose (só o rastro muda)
- [ ] `public/sprites/v2/curupira/curupira_07_heavy.png` · golpe carregado `4×2`: **pisada** no chão com fogo dos dois lados · hoje usa o 1º especial
- [ ] `public/sprites/v2/caboclo/caboclo_09_special2.png` · Fogo Fátuo `4×2` · hoje usa o golpe pesado

## 4. Consertar folhas que já existem

O arquivo existe, mas tem defeito. Mande com o mesmo nome.

- [ ] **Conserto:** `public/sprites/v2/curupira/curupira_10_special3.png` · corte na borda direita, quadros 7 e 8
- [ ] **Conserto:** `public/sprites/v2/cuca/cuca_07_heavy.png` · mão e perna vazando, quadros 4 a 6
- [ ] **Conserto:** `public/sprites/v2/cuca/cuca_04_jump.png` · mão solta no quadro 5
- [ ] **Conserto:** `public/sprites/v2/caboclo/caboclo_07_heavy.png` · respingos vazando, quadros 4 a 6
- [ ] **Conserto:** `docs/arte/expressoes/` · as 24 expressões têm diferenças entre si (você já apontou). Só para o modo história

## 5. Inimigos definitivos

Todos serão refeitos. O motor já está pronto: manter os mesmos nomes de arquivo troca a arte sem mexer no código. Para cada um: parado `2×2`, andar `4×2`, ataque `4×2` (com um quadro claro de "vou bater" antes do golpe), apanhar e cair `4×2`.

- [ ] **Refazer:** `public/sprites/v2/inimigos/bucha/` · bando
- [ ] **Refazer:** `public/sprites/v2/inimigos/corredor/` · investida
- [ ] **Refazer:** `public/sprites/v2/inimigos/atirador/` · ataca de longe (e o projétil)
- [ ] **Refazer:** `public/sprites/v2/inimigos/urubu/` · voa
- [ ] **Refazer:** `public/sprites/v2/inimigos/guarda_lamina/` · bloqueia (falta a pose de defesa; a parada é provisória)
- [ ] **Refazer:** `public/sprites/v2/inimigos/bruto/` · pesado

**Pose nova que todos os leves ganham:** agora eles são levantados no ar. Se puder, inclua 2 quadros "caindo de costas" na folha de apanhar.

## 6. Telas

- [ ] `public/vs/vs_ceifador.webp` · WebP animado 640×360, só para o 1x1
- [ ] `public/vs/vs_cuca.webp` · idem
- [ ] `public/vs/vs_curupira.webp` · idem
- [ ] `public/vs/vs_caboclo.webp` · idem
- [ ] `public/endings/ending_cuca.jpg` · final do Arcade, 960×540
- [ ] **Refazer:** `public/ui/banners_select/neon_crab.webp` · banner 4:5 (720×900); o atual tem 480×600
- [ ] Baú e 3 relíquias do mapa da Horda · hoje são desenho simples feito por código

**Cenário (sem pressa).** Os cristais e a água agora fazem parte da regra de cada bioma e são desenho simples feito por código:

- [ ] `public/sprites/stage/crystal_heal.png` · cristal rosa, 1 quadro, 80×80
- [ ] `public/sprites/stage/crystal_cooldown.png` · cristal azul, 1 quadro, 80×80
- [ ] `public/sprites/stage/igapo_agua.png` · água negra subindo no chão, vista de lado, folha `4×1`, cada quadro 420×60

## 7. Modo história (quando você decidir)

- [ ] Personagens de corpo inteiro, recortados, para as cenas
- [ ] Corpo-Seco: folhas de luta e corpo inteiro

## 8. Som (não é sprite, mas também é sua)

- [ ] `public/audio/voice/cuca_intro.mp3`
- [ ] `public/audio/voice/cuca_win.mp3`
- [ ] `public/audio/voice/cuca_lose.mp3`

## Por onde começar

1. **Um lutador completo no ar** (as 3 poses do item 1). Com um só já dá para sentir e ajustar antes de fazer os outros.
2. Defesa dos 4 lutadores (item 3).
3. Cartas de bênção (item 2): são imagens paradas, as mais rápidas de fazer.
