/** Combate aéreo: levantar, seguir batendo no alto e mergulhar, na Horda e no 1x1. */
import { CHARACTERS_DB, criarLuta, jogar, PASSO, saveManager, semear } from '../lib/robos.js';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];

/** Luta parada com um alvo na frente; `passos` são os botões em cada quadro. */
function cena({ mode = 'horde', p1Id = 'curupira', alvo = 'bucha', longe = 44, vida = 1e5 }) {
  semear(5);
  saveManager.getSave().campaign.selected = 0;
  const e = criarLuta({ mode, p1Id });
  e.runModularAI = () => {};
  e.checkOutcome = () => {};
  e.eruptionTimer = 1e9;
  if (mode === 'horde') {
    e.stageManager.tickSpawn = () => null;
    const a = e.createActor('mob_1', alvo, 'p2', longe, -1, false);
    a.maxHp = a.hp = vida;
    e.enemies = [a];
  } else {
    e.fightRoundPhase = 'fighting';
    e.fightPhaseTimer = 0;
    e.enemies[0].x = longe;
  }
  e.p1.x = 0; e.p1.facing = 1; e.p1.y = 0; e.p1.vy = 0;
  return e;
}
/** Pula, ataca em seguida e continua atacando. Devolve o ponto mais alto de cada um e os acertos. */
function comboNoAr(e, { quadros = 150, atacar = 8 } = {}) {
  const alvo = e.enemies[0];
  let altoAlvo = 0, alto = 0, acertos = 0, noAr = 0, hp = alvo.hp, caiu = -1;
  e.triggerAction('p1', 'jump');
  for (let f = 0; f < quadros; f++) {
    if (f >= 2 && f % atacar === 2) e.triggerAction('p1', 'attack');
    e.fixedUpdate(PASSO);
    alto = Math.min(alto, e.p1.y); altoAlvo = Math.min(altoAlvo, alvo.y);
    if (alvo.hp < hp && e.p1.y < 0) { acertos += 1; hp = alvo.hp; }
    if (e.p1.y < 0) noAr = f; else if (f > 6 && caiu < 0) caiu = f;
  }
  return { alto, altoAlvo, acertos, noAr, caiu };
}

export default {
  'atacar logo depois do pulo levanta o inimigo, com os 4 lutadores'(ok) {
    for (const id of LENDAS) {
      const r = comboNoAr(cena({ p1Id: id }));
      ok(r.altoAlvo < -40, `${id}: inimigo subiu só ${Math.round(-r.altoAlvo)}`);
      ok(r.acertos >= 2, `${id}: acertou ${r.acertos} no ar`);
    }
  },
  'ninguém fica no ar para sempre'(ok) {
    for (const id of LENDAS) for (const atacar of [3, 6, 11]) {
      const r = comboNoAr(cena({ p1Id: id }), { quadros: 420, atacar });
      ok(r.caiu > 0 && r.caiu < 190, `${id}: ficou ${r.caiu} quadros sem pousar`);
      ok(r.alto > -190, `${id}: subiu ${Math.round(-r.alto)}`);
    }
  },
  'inimigo pesado não sobe'(ok) {
    for (const alvo of ['bruto', 'guarda_lamina']) {
      const r = comboNoAr(cena({ alvo }), { quadros: 40 });
      ok(r.altoAlvo > -40, `${alvo} subiu ${Math.round(-r.altoAlvo)}`);
    }
  },
  'mergulho cai, atinge em volta e deixa aberto se errar'(ok) {
    for (const id of LENDAS) for (const botao of ['baixo', 'defesa']) {
      const e = cena({ p1Id: id, longe: 50 });
      const atras = e.createActor('mob_2', 'bucha', 'p2', -50, 1, false);
      const fora = e.createActor('mob_3', 'bucha', 'p2', 190, -1, false);
      for (const a of [atras, fora]) { a.maxHp = a.hp = 1e5; e.enemies.push(a); }
      e.triggerAction('p1', 'jump');
      for (let f = 0; f < 16; f++) e.fixedUpdate(PASSO);
      ok(e.p1.y < -20, `${id}: não pulou`);
      if (botao === 'baixo') e.setDownHold('p1', true); else e.setBlockHold('p1', true);
      e.triggerAction('p1', 'attack');
      let pousou = -1, livre = -1;
      for (let f = 0; f < 90; f++) {
        e.fixedUpdate(PASSO);
        if (f === 3) { e.setDownHold('p1', false); e.setBlockHold('p1', false); }
        if (pousou < 0 && e.p1.y === 0) pousou = f;
        if (pousou >= 0 && livre < 0) { e.triggerAction('p1', 'attack'); if (e.p1.state === 'attack') livre = f; }
      }
      ok(pousou > 4 && pousou < 32, `${id} ${botao}: pousou no quadro ${pousou}`);
      ok(livre - pousou >= 12, `${id} ${botao}: livre ${livre - pousou} quadros depois de cair`);
      ok(e.enemies[0].hp < 1e5 && atras.hp < 1e5, `${id} ${botao}: não atingiu os dois lados`);
      ok(fora.hp === 1e5, `${id} ${botao}: atingiu quem estava fora do desenho`);
    }
  },
  'mergulho interrompido por um golpe não trava o lutador'(ok) {
    const e = cena({});
    e.triggerAction('p1', 'jump');
    for (let f = 0; f < 16; f++) e.fixedUpdate(PASSO);
    e.setDownHold('p1', true);
    e.triggerAction('p1', 'attack');
    for (let f = 0; f < 3; f++) e.fixedUpdate(PASSO);
    ok(e.p1.diving, 'não mergulhou');
    e.applyDamageImpact(e.enemies[0], e.p1, 40, -120, -80, 20, 'special1', '#fff', false);
    for (let f = 0; f < 120; f++) e.fixedUpdate(PASSO);
    ok(!e.p1.diving && e.p1.y === 0 && e.p1.state === 'idle', `ficou em ${e.p1.state}, y ${e.p1.y}`);
  },
  'no 1x1 o rival sobe, mas sempre escapa: sem combo infinito'(ok) {
    for (const id of LENDAS) {
      const e = cena({ mode: 'fight', p1Id: id });
      const vida = e.enemies[0].hp;
      const r = comboNoAr(e, { quadros: 120 });
      ok(r.altoAlvo < -20, `${id}: o rival não subiu`);
      const perdeu = (vida - e.enemies[0].hp) / vida;
      ok(perdeu < 0.3, `${id}: um pulo tirou ${Math.round(perdeu * 100)}% da vida`);
    }
  },
  'só repetir pulo e ataque não vence o 1x1'(ok) {
    let vitorias = 0;
    for (let s = 1; s <= 8; s++) {
      vitorias += jogar({
        mode: 'fight', p1Id: LENDAS[s % 4], p2Id: LENDAS[(s + 1) % 4], semente: s * 37, maxSeg: 150,
        robo: (e, f, j, eu) => {
          const n = e.enemies[0], d = n.x - eu.x;
          e.setMoveX(j, Math.abs(d) > 46 ? Math.sign(d) : 0);
          if (Math.abs(d) < 70 && eu.y === 0 && f % 20 === 0) e.triggerAction(j, 'jump');
          if (eu.y < 0 && f % 7 === 0) e.triggerAction(j, 'attack');
        },
      }).venceu;
    }
    ok(vitorias <= 3, `venceu ${vitorias} de 8 só levantando`);
  },
  'quem voa continua voando depois de apanhar no ar'(ok) {
    const e = cena({ alvo: 'urubu', longe: 40 });
    comboNoAr(e, { quadros: 60 });
    ok(CHARACTERS_DB.urubu.isFlying && Number.isFinite(e.enemies[0].y) && e.enemies[0].y > -260, `urubu em ${e.enemies[0].y}`);
  },
};
