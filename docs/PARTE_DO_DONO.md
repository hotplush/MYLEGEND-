# Sua parte: tudo o que o jogo espera de você

**Lista única e sempre atualizada** do que só o dono pode fazer. Cada entrega que precise de você entra aqui no mesmo envio. Atualizada em `2026-12-26`, versão 2.7.2.

- `[ ]` falta · `[x]` feito. Responda por áudio ou texto, com o número: "A3: ficou bom".
- **Nada aqui para a programação do jogo principal.** Só o modo história espera as respostas da parte C.

## A. Testar no tablet (o que eu não consigo sentir daqui)

Instale o APK novo **por cima** do antigo, sem desinstalar: é assim que o progresso fica.

- [ ] **A1. O progresso continuou?** Depois de atualizar, confira nível, estrelas e recordes. Antes, por segurança, guarde o código em Configurações → CÓPIA DO PROGRESSO.
- [ ] **A2. Desempenho.** Configurações → TELA & UI → PAINEL DE DESEMPENHO. Jogue uns 10 minutos (Horda e 1x1), toque em COPIAR RELATÓRIO no resultado e cole na conversa. É o item mais útil da lista: decide se é preciso otimizar e onde.
- [ ] **A3. Energia (2.5.0).** O tempo de segurar o especial está bom? Dá tempo de ver ESCAPAR e apertar? O 1x1 Normal ficou fácil demais?
- [ ] **A4. Parry e pulo (2.4.1).** O tempo da defesa na hora certa está justo? A altura do pulo está boa?
- [ ] **A5. Combate aéreo.** Pulo + ataque levanta o inimigo; baixo + ataque no ar desce batendo. Sai fácil no toque?
- [ ] **A6. Horda Infinita.** Dá vontade de jogar de novo? Alguma bênção é forte ou fraca demais?
- [ ] **A7. Duas pessoas (2.5.1).** Se tiver controle ou teclado, jogue 1x1 contra alguém. Bater junto tira vida dos dois? Parece justo dos dois lados?
- [ ] **A8. Agarrão na Horda (2.5.2).** Ele agora dá um passo e pega quem está ao alcance do golpe comum. Contra o escudo do bioma 4, ficou fácil de usar? O passo parece natural ou "puxa" demais?
- [ ] **A9. Cancelar a ULT (2.5.2).** Aperte a ULT e, antes de ela sair, o Dash. O botão volta em meio segundo. Se era a ULT forte, a barra também volta, mas o tempo é curto: depois que ela fica forte, sai em 0,1 a 0,3 s. Dá para perceber que voltou?
- [ ] **A10. Cada lenda do seu jeito (2.6.0).** Jogue uma luta com cada uma, só com o ataque comum e segurando o ataque. O Ceifador parece pesado, ou só lento? O Curupira parece rápido? Dá para sentir o Caboclo puxar e a Cuca recuar? Qual delas ainda está sem graça?
- [ ] **A11. Lança do Curupira (2.6.0).** Ela agora para no primeiro inimigo e prende, em vez de atravessar todos. Dá tempo de correr até ele? Prefere assim?
- [ ] **A12. Uma regra por bioma (2.7.0).** Jogue os 7 biomas da Horda. Dá tempo de ler o aviso no começo? Cada lugar parece diferente? Alguma regra irrita (a água do 02, os três jatos do 03, o piso que some no 05)?
- [ ] **A13. Virar rápido (2.7.2).** Apanhando de um lado, puxe para o outro e bata. Vira na hora? O joystick agora acompanha o dedo: parece natural ou "escorrega"?
- [ ] **A14. Treino (2.7.2).** Deixe a Cuca derrubar você: volta sozinho com a vida cheia? O botão REINICIAR também resolve?
- [ ] **A15. Evoluir golpes (2.7.2).** O botão agora está no rodapé da escolha de lutador (Horda) e no fim da partida quando sobra ponto. Achou fácil?
- [ ] **A16. Modo desenvolvedor (2.7.2).** Tela inicial → engrenagem → 5 toques em CONFIGURAÇÕES → senha. Saia por lá mesmo e confira que o seu progresso voltou.

**Já testado por você:** a 2.7.1, em 26/12. Virar era lento, o treino congelava ao cair e o botão de evoluir não aparecia: os três corrigidos na 2.7.2.

## B. Decidir

- [x] **B1. ULT cancelada.** Respondido em 26/12: Dash e agarrão cancelam, e o que foi gasto volta. Feito na 2.5.2, para os três especiais.
- [ ] **B2. Biomas 01, 03, 04 e 06** (o 02 é o contrário, veja B10) estão fáceis para quem joga só, e a Horda Normal ficou um pouco mais fácil na 2.6.0. Deixo mais difíceis?
- [ ] **B3. Repositório público.** Hoje qualquer pessoa vê o código e a arte, e não há licença. Fechar antes de vender o jogo?
- [ ] **B4. Freemium.** O que é grátis e o que é pago? Posso montar uma proposta para você aprovar.
- [ ] **B5. Nomes dos estilos (2.6.0).** São meus, provisórios: CEIFA LONGA (Ceifador), CORRENTEZA (Caboclo), FÚRIA DA ONÇA (Curupira), GARRA E FEITIÇO (Cuca). Os golpes carregados: CEIFADA, JATO e TROMBA D’ÁGUA, PISADA, FEITIÇO. Quer trocar algum?
- [ ] **B6. Regras dos biomas no 1x1.** Hoje valem só na Horda. Quer também no 1x1, talvez como opção de arena?
- [ ] **B7. Nomes das regras (2.7.0).** São meus, provisórios: CRISTAL VIVO, ÁGUA NEGRA, JATOS DE FOGO, CRISTAL EXPLOSIVO, PISO FALSO, CERCO DE FOGO, CRISTAL INCERTO. Quer trocar algum?
- [ ] **B8. Preparar o aplicativo para a loja (etapa 11, a última da auditoria).** A Play Store exige uma base mais nova do que a do jogo. Posso atualizar, mas é a única etapa que mexe em como o app guarda o progresso, então só fecha com você: guardar o código de CÓPIA DO PROGRESSO, instalar por cima e conferir. Faço agora ou só perto de publicar?
- [ ] **B9. Arquivo sem uso.** Sobrou um arquivo de molduras antigas que nenhuma tela usa (`GothicChrome.tsx`). Posso apagar? Continua guardado no histórico do projeto.
- [ ] **B10. Bioma 02 difícil demais.** Você parou nele, e as medições concordam: o robô que joga bem vence 98% no bioma 01, 56% no 02 e 100% no 03. Deixo o 02 mais leve?
- [ ] **B11. Dificuldade escondida (2.7.2).** Tirei a escolha da tela, como você pediu. Quer que Difícil e Insano voltem como prêmio para quem vencer o bioma 07, ou somem de vez?
- [ ] **B12. Antes de vender:** tirar o modo desenvolvedor. A senha está no código, que hoje é público. Eu tiro; aqui é só para não esquecermos.

## C. História do capítulo 1 (Corpo-Seco)

O modo história só começa com estas respostas. Uma frase para cada basta.

- [ ] **C1.** Quem o jogador controla, e quem é a dupla dele?
- [ ] **C2.** O Ceifador e o Caranguejo aparecem no capítulo? Com que papel?
- [ ] **C3.** Quem propõe a aposta, já que os deuses só observam?
- [ ] **C4.** Quais são os 6 lugares, em ordem, e o que acontece em cada um?
- [ ] **C5.** Contra quem se luta antes do Corpo-Seco?
- [ ] **C6.** O que o jogador protege na fase de defesa?
- [ ] **C7.** Como o Corpo-Seco luta, e a chuva volta no final?

## D. Artes e sons

Lista própria, com o caminho exato de cada arquivo: [`SPRITES_DO_DONO.md`](./SPRITES_DO_DONO.md). Na 2.6.0, o ataque do **Curupira** virou o mais urgente: ele tem uma pose só para os 3 golpes. Depois: as 3 poses no ar de **um** lutador, depois a pose de defesa dos 4.

## E. Mais para a frente (nada a fazer agora)

- [ ] **E1. Conta de desenvolvedor na Play Store**, quando o jogo estiver perto de sair. Antes disso eu preciso atualizar a base do aplicativo, que a loja exige mais nova.
- [ ] **E2. Origem das artes e sons.** Um documento dizendo com que ferramenta cada arte foi feita e que você pode usá-la para vender. Eu monto o modelo; só você sabe as respostas.
- [ ] **E3. Itch.io e Y8.** Avise quando achar que a evolução já merece uma versão nova lá.
