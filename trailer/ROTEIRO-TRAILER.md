# Grimm Marã — Direção do trailer (para o Antigravity)

**Referência de clima:** trailer de atualização de jogo grande (estilo League of Legends): abertura misteriosa, pancada no logo, menu em movimento, apresentação de cada lutador com nome grande, chefe revelado e chamada final.
**Exemplo pronto:** `exemplo-pt.mp4` (43 s, 1280×720; a versão em inglês está no ZIP). Use como animatic: mantenha a ordem e os tempos, melhore o acabamento.

## Entregas
1. Horizontal 1920×1080, 60 fps, em inglês e em português (43 s).
2. Vertical 1080×1920 para Shorts/Reels/TikTok (20 a 25 s: cenas 2, 3, 6, 8, 9, 10, 12, 13 e 14). Reenquadre no lutador; não só corte as laterais.
3. MP4 H.264, áudio AAC. O trailer fica **fora** do jogo: não colocar o vídeo em `public/`, para não pesar o ZIP dos portais nem o APK.

## Regras
- Não alterar luta, telas nem saves do jogo para gravar o trailer.
- Só mostrar o que existe no jogo. Lutadores: Curupira, Caboclo d'Água, Cuca e Ceifador Espectral.
- Não usar `lava_knight`, `obsidian_titan`, sprites V1, caranguejo, Caipora ou Corpo Seco.
- Não redesenhar os personagens com IA: animar as artes que já existem.
- Mesmos textos nas duas línguas, conforme a tabela.

## Storyboard

| # | Tempo | Imagem | Movimento | Texto PT | Text EN | Som |
|---|---|---|---|---|---|---|
| 1 | 0,0–2,9 | Selva Gótica escura, brasas | Aproximação lenta, surge do preto | O BRASIL TEM SUAS PRÓPRIAS LENDAS | BRAZIL HAS LEGENDS OF ITS OWN | Música baixa subindo |
| 2 | 2,9–5,6 | Close nos olhos do Curupira | Aproximação, olhos pulsam, clarão no fim | E ELAS DESPERTARAM | AND THEY HAVE AWAKENED | Batida grave |
| 3 | 5,6–8,2 | Castelo Arcano + logo | Logo cai com impacto, tela treme | GRIMM MARÃ / THE CURSED BESTIARY | igual | Pancada, música entra forte |
| 4 | 8,2–10,7 | Menu real do jogo | Toque em Campanha, depois em Horda | — | — | Clique em cada toque |
| 5 | 10,7–13,4 | Mapa dos biomas | Câmera abre até mostrar os 7 | 7 BIOMAS AMALDIÇOADOS | 7 CURSED BIOMES | Impacto no texto |
| 6 | 13,4–17,6 | Curupira contra a horda | Câmera segue a ação | SOBREVIVA À HORDA | SURVIVE THE HORDE | Voz "Fight!" |
| 7 | 17,6–19,6 | Seleção de personagem | Troca de lutador a cada 0,5 s | ESCOLHA SUA LENDA | CHOOSE YOUR LEGEND | Um "vupt" por troca |
| 8 | 19,6–22,7 | Curupira: arte 1,5 s, golpe 1,5 s | Arte entra da esquerda; corte seco no golpe | CURUPIRA · Guardião da mata em chamas | CURUPIRA · Guardian of the burning forest | Impacto no golpe |
| 9 | 22,7–25,8 | Caboclo d'Água: arte, golpe | Arte entra da direita | CABOCLO D'ÁGUA · Espírito das águas negras | CABOCLO D'ÁGUA · Spirit of the black waters | Impacto |
| 10 | 25,8–28,9 | Cuca: arte, golpe | Arte entra da esquerda | CUCA · Feiticeira da noite sombria | CUCA · Sorceress of the dark night | Impacto |
| 11 | 28,9–31,6 | Três cortes de luta (0,9 s cada) | Uma palavra por corte | ESQUIVE / DEFENDA / REVIDE | DODGE / GUARD / STRIKE BACK | Um golpe por palavra |
| 12 | 31,6–34,2 | Close no Ceifador, chamas azuis | Aproximação; nome bate em 32,95 s | ELE ESPERA NO TRONO → CEIFADOR ESPECTRAL | HE WAITS ON THE THRONE → SPECTRAL REAPER | Música some e volta na pancada |
| 13 | 34,2–37,8 | Luta contra o chefe, 4 cortes | O mais rápido do trailer | — | — | Voz "Final round", golpes no corte |
| 14 | 37,8–43,0 | Os 4 lutadores em faixas + logo | Faixas de cima e de baixo; logo bate | JOGUE GRÁTIS NO NAVEGADOR · CELULAR · TABLET · PC | PLAY FREE IN YOUR BROWSER · PHONE · TABLET · PC | Última pancada, música some |

## Textos grandes
- Fonte **Cinzel Bold** (`public/fonts/cinzel-latin.woff2`), maiúsculas, espaço largo entre letras. Frases: **Cormorant Garamond itálico**.
- Dourado em degradê `#FFF4C9 → #ECC565 → #A9752C`, sombra preta suave. Sem caixa atrás do texto.
- Entrada: de 170% para 100% em 0,28 s, freando no fim. Depois cresce bem devagar.
- Durante a luta, o texto fica no terço de baixo e nunca cobre os lutadores.
- No máximo um texto grande por vez, na tela por pelo menos 0,9 s.

## Cor de cada lutador (luz, brasas e clarão)
Curupira `#FF503C` · Caboclo d'Água `#5AE678` · Cuca `#F0BE46` · Ceifador `#5ABEFF`

## Onde melhorar em relação ao exemplo
1. **Profundidade:** recortar personagem e fundo em camadas e mover em velocidades diferentes.
2. **Vida nas artes:** penas do Curupira, chamas do Ceifador e fogo da Cuca com movimento leve.
3. **Menu:** gravar a navegação real a 60 fps. O exemplo usa fotos das telas com um toque simulado.
4. **Luta:** regravar em 1080p/60 e escolher golpes mais bonitos, sem barra de vida.
5. **Som:** música própria de trailer, com cortes na batida. Usar só música com licença para uso comercial.

## Material do repositório
- Artes: `public/ui/banners_select/{curupira,caboclo,cuca,ceifador}.webp`
- Cenários: `public/backgrounds/`
- Música e sons: `public/audio/bgm/`, `public/audio/sfx/`, `public/audio/announcer/`

## Nesta pasta
- `exemplo-pt.mp4`: o exemplo em português, em versão leve.
- `storyboard.jpg`: as 14 cenas numa imagem.
- `codigo-exemplo/`: página que desenha o trailer quadro a quadro (`trailer.html`) e scripts de gravação e som. Trocar `/CAMINHO/DA/PASTA-DE-TRABALHO` pela pasta usada.

Só no ZIP `grimm-mara-kit-trailer.zip`, que o Victor tem (57 MB, pesado demais para o repositório): vídeos em qualidade cheia (PT e EN), `clipes-limpos/` com 8 trechos de luta sem números de dano e `telas/` em PT e EN.
