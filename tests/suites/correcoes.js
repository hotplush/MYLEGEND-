/** Erros achados na auditoria da 2.4.0: cada teste repete o caso que falhava. Roda dentro da página. */
import { CHARACTERS_DB, criarLuta, PASSO, saveManager, semear } from '../lib/robos.js';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];
const passar = (e, n, cb) => { for (let i = 0; i < n; i++) { e.fixedUpdate(PASSO); cb?.(i); } };

/** Dois lutadores parados, um de frente para o outro, já no meio do round. */
function duelo({ p1Id = 'curupira', p2Id = 'soul_reaper', dist = 44, ...resto } = {}) {
  semear(7);
  const e = criarLuta({ p1Id, p2Id, ...resto });
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  e.fightRoundPhase = 'fighting';
  if (e.isWaveMode()) {
    e.stageManager.tickSpawn = () => null;
    e.stageManager.checkWaveProgression = () => ({ advanced: false });
    e.enemies = [e.createActor('m1', p2Id, 'p2', dist, -1, true)];
  }
  const rival = e.enemies[0];
  e.p1.x = 0;
  rival.x = dist;
  e.p1.facing = 1;
  rival.facing = -1;
  return [e, e.p1, rival];
}
/** O rival bate agora, no corpo de quem está na frente. */
const bater = (e, quem, alvo, quadros = 12) => e.applyDamageImpact(quem, alvo, 60, quem.facing * 80, 0, quadros, 'attack', '#FFFFFF', false);
const tocarDef = (e) => { e.setBlockHold('p1', true); passar(e, 1); e.setBlockHold('p1', false); };
/** Derruba o rival e espera o motor encerrar o round (a pausa do impacto atrasa alguns quadros). */
const vencerRound = (e, rival) => { rival.hp = 0; for (let i = 0; i < 60 && e.fightRoundPhase === 'fighting'; i++) passar(e, 1); };
const esperarRound2 = (e) => { for (let i = 0; i < 600 && !(e.fightRoundNumber === 2 && e.fightRoundPhase === 'fighting'); i++) passar(e, 1); };

export default {
  'DEF na hora certa continua fazendo parry'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu, rival] = duelo({ p1Id });
      tocarDef(e);
      passar(e, 3);
      bater(e, rival, eu);
      ok(eu.hp === eu.maxHp && rival.state === 'hit', `${p1Id}: perdeu ${eu.maxHp - eu.hp}, rival em ${rival.state}`);
    }
  },
  'DEF apertado enquanto apanha não faz parry'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu, rival] = duelo({ p1Id });
      bater(e, rival, eu, 24);
      passar(e, 8);
      ok(eu.hitstunFrames > 4, `${p1Id}: já estava solto`);
      tocarDef(e);
      const hp = eu.hp;
      bater(e, rival, eu);
      ok(eu.hp < hp, `${p1Id}: não perdeu vida no segundo golpe`);
    }
  },
  'DEF apertado no meio do próprio ataque não faz parry'(ok) {
    for (const golpe of ['attack', 'special1']) {
      const [e, eu, rival] = duelo({ dist: 300 });
      e.triggerAction('p1', golpe);
      passar(e, 4);
      ok(eu.state === golpe, `estava em ${eu.state}`);
      tocarDef(e);
      bater(e, rival, eu);
      ok(eu.hp < eu.maxHp, `${golpe}: não perdeu vida`);
    }
  },
  'DEF e logo em seguida ATK não protege o ataque'(ok) {
    const [e, eu, rival] = duelo({ dist: 300 });
    tocarDef(e);
    e.triggerAction('p1', 'attack');
    passar(e, 2);
    ok(eu.state === 'attack', `estava em ${eu.state}`);
    bater(e, rival, eu);
    ok(eu.hp < eu.maxHp, 'fez parry atacando');
  },
  'segurar DEF enquanto apanha defende assim que solta'(ok) {
    const [e, eu, rival] = duelo();
    bater(e, rival, eu, 12);
    e.setBlockHold('p1', true);
    passar(e, 40);
    const hp = eu.hp;
    bater(e, rival, eu);
    ok(eu.isBlocking && eu.hp < hp && hp - eu.hp < 30, `bloqueando ${eu.isBlocking}, perdeu ${hp - eu.hp}`);
  },
  'golpe na preparação cancela o agarrão, com os 4 lutadores'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu, rival] = duelo({ p1Id });
      e.triggerAction('p1', 'throw');
      passar(e, 2);
      ok(eu.throwStartupFrames > 0, `${p1Id}: o agarrão não começou`);
      bater(e, rival, eu);
      passar(e, 30);
      ok(eu.hp < eu.maxHp && rival.hp === rival.maxHp, `${p1Id}: levou ${eu.maxHp - eu.hp} e ainda causou ${rival.maxHp - rival.hp}`);
    }
  },
  'agarrão sem interrupção continua funcionando, e a armadura segura'(ok) {
    for (const armadura of [0, 60]) {
      const [e, eu, rival] = duelo();
      eu.superArmorFrames = armadura;
      e.triggerAction('p1', 'throw');
      passar(e, 2);
      if (armadura) bater(e, rival, eu);
      passar(e, 20);
      ok(rival.hp === rival.maxHp - 95, `armadura ${armadura}: causou ${rival.maxHp - rival.hp}`);
    }
  },
  'investida da Cuca: Dash encerra o golpe'(ok) {
    const [e, eu] = duelo({ p1Id: 'cuca', dist: 330 });
    e.triggerAction('p1', 'special2');
    passar(e, 14);
    ok(eu.activeDashRush, 'a investida não começou');
    e.triggerAction('p1', 'dash');
    passar(e, 2);
    ok(eu.state === 'dash', `estava em ${eu.state}`);
    passar(e, 14);
    const x = eu.x;
    passar(e, 30);
    ok(!eu.activeDashRush && Math.abs(eu.x - x) < 12, `andou mais ${(eu.x - x).toFixed(0)} sozinha`);
  },
  'investida da Cuca: ser agarrada encerra o golpe'(ok) {
    const [e, eu, rival] = duelo({ p1Id: 'cuca', dist: 330 });
    e.triggerAction('p1', 'special2');
    passar(e, 14);
    rival.x = eu.x + 40;
    e.resolveThrowAttempt(rival);
    const hp = rival.hp;
    passar(e, 50);
    ok(eu.hp < eu.maxHp && rival.hp === hp, `levou ${eu.maxHp - eu.hp}, causou ${hp - rival.hp} depois de agarrada`);
  },
  'investida da Cuca sem interrupção acerta e explode no fim'(ok) {
    const [e, eu, rival] = duelo({ p1Id: 'cuca', dist: 130 });
    const areas = [];
    const original = e.vfx.spawnAnimatedAreaBurst.bind(e.vfx);
    e.vfx.spawnAnimatedAreaBurst = (a) => { areas.push(a.radius); return original(a); };
    e.triggerAction('p1', 'special2');
    passar(e, 90);
    ok(rival.hp < rival.maxHp && areas.length === 1 && !eu.activeDashRush, `causou ${rival.maxHp - rival.hp}, ${areas.length} explosões`);
  },
  'round novo começa sem golpe pendente, com os 4 lutadores e os 3 especiais'(ok) {
    for (const p1Id of LENDAS) {
      for (const golpe of ['special1', 'special2', 'special3']) {
        const [e, eu, rival] = duelo({ p1Id, dist: 250 });
        e.triggerAction('p1', golpe);
        passar(e, 14);
        vencerRound(e, rival);
        esperarRound2(e);
        ok(e.fightRoundNumber === 2, `${p1Id}: o 2º round não começou`);
        const x = eu.x;
        passar(e, 60);
        ok(Math.abs(eu.x - x) < 1 && rival.hp === rival.maxHp, `${p1Id} ${golpe}: andou ${(eu.x - x).toFixed(0)}, causou ${rival.maxHp - rival.hp}`);
      }
    }
  },
  'PERFECT só para quem não perdeu vida no round'(ok) {
    for (const [caso, preparo, deve] of [
      ['sem levar golpe', () => {}, true],
      ['curou o golpe', (e, eu, r) => { bater(e, r, eu); eu.hp = eu.maxHp; }, false],
      ['curou o golpe defendido', (e, eu, r) => { eu.isBlocking = true; bater(e, r, eu); eu.hp = eu.maxHp; }, false],
      ['curou o agarrão', (e, eu, r) => { e.resolveThrowAttempt(r); eu.hp = eu.maxHp; }, false],
      ['curou a queimadura', (e, eu) => { e.applyStatus(eu, 'burn', 1, 10); passar(e, 70); eu.hp = eu.maxHp; }, false],
    ]) {
      const [e, eu, rival] = duelo();
      const antes = saveManager.getSave().perfectRounds;
      preparo(e, eu, rival);
      ok(eu.hp === eu.maxHp, `${caso}: devia estar com a vida cheia`);
      vencerRound(e, rival);
      ok(e.fightRoundPhase === 'round_ko', `${caso}: o round não acabou`);
      ok(e.fightRoundPerfect === deve, `${caso}: perfect ${e.fightRoundPerfect}`);
      ok(saveManager.getSave().perfectRounds - antes === (deve ? 1 : 0), `${caso}: contou para o troféu`);
    }
  },
  'levar golpe num round não tira o PERFECT do seguinte'(ok) {
    const [e, eu, rival] = duelo();
    bater(e, rival, eu);
    vencerRound(e, rival);
    esperarRound2(e);
    vencerRound(e, rival);
    ok(e.fightRoundPerfect, 'o 2º round não foi perfect');
  },
  'um ou dois toques de pulo dão a mesma altura'(ok) {
    for (const p1Id of LENDAS) {
      const alturas = [0, 2, 3, 4, 5, 6].map((espera) => {
        const [e, eu] = duelo({ p1Id, dist: 300 });
        e.triggerAction('p1', 'jump');
        let alto = 0;
        passar(e, 50, (i) => {
          if (espera && i === espera) e.triggerAction('p1', 'jump');
          alto = Math.min(alto, eu.y);
        });
        return Math.round(-alto);
      });
      ok(Math.max(...alturas) - Math.min(...alturas) <= 1, `${CHARACTERS_DB[p1Id].name}: ${alturas.join(', ')} px`);
    }
  },
  'dois toques de pulo não sobem mais com o P2 nem com o parceiro'(ok) {
    const parceiro = [{ characterId: 'curupira', palette: 'original', team: 'p1' }];
    for (const [quem, config] of [['P2', { p2Id: 'curupira', opponentType: 'p2' }], ['parceiro', { mode: 'horde', squad: parceiro }]]) {
      const alturas = [false, true].map((dobro) => {
        const [e, , rival] = duelo({ dist: 300, ...config });
        const vaga = e.squad[0]?.slot ?? 'p2';
        const ator = e.squad[0]?.actor ?? rival;
        ok(e.actorOf(vaga) === ator, `${quem}: vaga ${vaga} errada`);
        // Sem um controle ligado, a CPU assumiria o parceiro
        e.pollPads = () => false;
        if (e.squad[0]) e.squad[0].cpu = false;
        let alto = 0;
        for (let i = 0; i < 50; i++) {
          if (i === 0 || (dobro && i === 4)) e.triggerAction(vaga, 'jump');
          passar(e, 1);
          alto = Math.min(alto, ator.y);
        }
        return Math.round(-alto);
      });
      ok(alturas[0] > 30 && Math.abs(alturas[0] - alturas[1]) <= 1, `${quem}: ${alturas.join(' e ')} px`);
    }
  },
  'ainda dá para pular logo depois de sair da beirada'(ok) {
    const [e, eu] = duelo({ dist: 300 });
    eu.y = -60;
    e.p1CoyoteTimer = 0;
    e.isActorGrounded = (a) => a !== eu || a.y === 0 || a.naBeirada;
    eu.naBeirada = true;
    passar(e, 1);
    eu.naBeirada = false;
    passar(e, 2);
    e.triggerAction('p1', 'jump');
    passar(e, 1);
    ok(eu.vy < -100, `velocidade ${eu.vy.toFixed(0)}`);
  },
  'relíquia que revive apaga o fogo, o veneno e o atordoamento'(ok) {
    const volta = (matar) => {
      const [e, eu, inimigo] = duelo({ mode: 'horde', p1Id: 'curupira', p2Id: 'cuca' });
      e.relics = 3;
      for (const s of ['slow', 'lifesteal', 'poison', 'burn']) e.applyStatus(eu, s, 6, 22);
      matar(e, eu, inimigo);
      ok(e.reviveUsed && eu.hp > 0, 'não voltou');
      const hp = eu.hp;
      e.enemies = [];
      passar(e, 100);
      ok(eu.hp >= hp, `voltou com ${hp} e caiu para ${eu.hp}`);
      ok(eu.statuses.every((s) => s.type === 'lifesteal'), `ficou com ${eu.statuses.map((s) => s.type).join(', ')}`);
    };
    volta((e, eu, m) => { eu.hp = 1; bater(e, m, eu); });
    volta((e, eu) => { eu.hp = 1; passar(e, 60); });
    // Investida com fogo: o golpe que mata não pode acender a queimadura de novo
    volta((e, eu, m) => {
      eu.hp = 1;
      m.x = 40;
      m.facing = -1;
      e.executeSkillModules(m, e.moveOf(m, 1), 200);
      for (let i = 0; i < 20 && !e.reviveUsed; i++) passar(e, 1);
    });
  },
};
