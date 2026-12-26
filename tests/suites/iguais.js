/** Luta entre duas pessoas: os dois lados seguem as mesmas regras. Roda dentro da página. */
import { criarLuta, PASSO, semear } from '../lib/robos.js';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];
const passar = (e, n, cb) => { for (let i = 0; i < n; i++) { e.fixedUpdate(PASSO); cb?.(i); } };

/** Dois lutadores de pessoas, frente a frente, já no meio do round e sem cristais. */
function pessoas({ p1Id = 'curupira', p2Id = p1Id, dist = 44, ...resto } = {}) {
  semear(7);
  const e = criarLuta({ p1Id, p2Id, opponentType: 'p2', ...resto });
  if (e.config.opponentType !== 'p2') e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  e.fightRoundPhase = 'fighting';
  e.vfx.crystals = [];
  const [eu, rival] = [e.p1, e.enemies[0]];
  eu.x = -dist / 2;
  rival.x = dist / 2;
  return [e, eu, rival];
}
const juntos = (e, acao) => { e.triggerAction('p1', acao); e.triggerAction('p2', acao); };
const perdeu = (a) => a.maxHp - a.hp;

/** Comandos sorteados de uma pessoa, sempre os mesmos para a mesma semente. `lado` espelha o direcional. */
function roteiro(semente) {
  let s = semente;
  const sorte = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const plano = [];
  for (let f = 0; f < 60 * 90; f += 4 + Math.floor(sorte() * 14)) plano.push({ f, tipo: sorte(), dir: sorte(), tempo: 2 + Math.floor(sorte() * 24) });
  return (e, quem, lado, eu, rival) => {
    let i = 0;
    const soltar = [];
    return (f) => {
      while (soltar.length && soltar[0].f <= f) soltar.shift().acao();
      for (; plano[i] && plano[i].f <= f; i++) {
        const { tipo, dir, tempo } = plano[i];
        // Na maior parte do tempo vai para cima do outro, para haver troca de golpes
        const alvo = Math.sign(rival.x - eu.x) || lado;
        e.setMoveX(quem, dir < 0.7 ? alvo : dir < 0.85 ? -alvo : 0);
        const segurar = (fn) => { fn(true); soltar.push({ f: f + tempo, acao: () => fn(false) }); soltar.sort((a, b) => a.f - b.f); };
        if (tipo < 0.42) segurar((h) => e.setAttackHold(quem, h));
        else if (tipo < 0.52) e.triggerAction(quem, 'dash');
        else if (tipo < 0.6) e.triggerAction(quem, 'jump');
        else if (tipo < 0.68) e.triggerAction(quem, 'throw');
        else if (tipo < 0.78) segurar((h) => e.setBlockHold(quem, h));
        else if (tipo < 0.94) segurar((h) => e.setSpecialHold(quem, Math.floor(dir * 3), h));
      }
    };
  };
}

export default {
  'golpes no mesmo quadro acertam os dois'(ok) {
    for (const id of LENDAS) {
      const [e, eu, rival] = pessoas({ p1Id: id });
      juntos(e, 'attack');
      passar(e, 40);
      ok(perdeu(eu) > 0 && perdeu(eu) === perdeu(rival), `${id}: P1 perdeu ${perdeu(eu)} e P2 perdeu ${perdeu(rival)}`);
      ok(Math.abs(eu.energy - rival.energy) < 0.01, `${id}: energia ${eu.energy} e ${rival.energy}`);
    }
  },
  'os dois com pouca vida no mesmo quadro: DOUBLE K.O.'(ok) {
    const [e, eu, rival] = pessoas();
    eu.hp = rival.hp = 5;
    juntos(e, 'attack');
    for (let i = 0; i < 90 && e.fightRoundPhase === 'fighting'; i++) passar(e, 1);
    ok(/DOUBLE/.test(e.fightBannerTitle), `${e.fightBannerTitle}: vida ${eu.hp} e ${rival.hp}`);
    ok(e.p1RoundWins === e.p2RoundWins, `${e.p1RoundWins} a ${e.p2RoundWins}`);
  },
  'PERFECT! vale para quem venceu sem apanhar, dos dois lados'(ok) {
    for (const [opponentType, vence, espera] of [['p2', 'p1', true], ['p2', 'p2', true], ['cpu', 'p2', false]]) {
      const [e, eu, rival] = pessoas({ opponentType });
      e.p1HurtThisRound = false;
      const [forte, fraco] = vence === 'p1' ? [eu, rival] : [rival, eu];
      fraco.hp = 5;
      if (opponentType === 'cpu') e.startBasicAttack(forte);
      else e.triggerAction(vence, 'attack');
      for (let i = 0; i < 90 && e.fightRoundPhase === 'fighting'; i++) passar(e, 1);
      ok(/PERFECT/.test(e.fightBannerTitle) === espera, `${opponentType}, vence ${vence}: ${e.fightBannerTitle}`);
    }
    const [e, eu, rival] = pessoas();
    e.applyDamageImpact(eu, rival, 40, 0, 0, 5, 'attack', '#fff', false, false);
    passar(e, 30);
    eu.hp = 5;
    e.triggerAction('p2', 'attack');
    for (let i = 0; i < 90 && e.fightRoundPhase === 'fighting'; i++) passar(e, 1);
    ok(e.fightBannerTitle === 'K.O.!', `P2 apanhou antes de vencer: ${e.fightBannerTitle}`);
  },
  'dupla 2x2 com pessoas dos dois lados segue a mesma regra'(ok) {
    const squad = [{ characterId: 'musg', palette: 'original', team: 'p1' }, { characterId: 'musg', palette: 'original', team: 'p2' }];
    // Com o segundo da dupla do P2 nas mãos de uma pessoa, a luta já é entre pessoas
    for (const opponentType of ['p2', 'cpu']) {
      const [e, eu, rival] = pessoas({ squad, opponentType, dist: 400 });
      const [a, b] = e.squad.map((m) => m.actor);
      // Sem um controle ligado, a CPU assumiria os parceiros
      e.pollPads = () => false;
      for (const m of e.squad) m.cpu = false;
      e.startFightRound(2);
      e.fightRoundPhase = 'fighting';
      e.vfx.crystals = [];
      ok([eu, rival, a, b].every((x) => x.energy === 35), `${opponentType}: energia ${[eu, rival, a, b].map((x) => x.energy)}`);
      [a.x, b.x] = [-22, 22];
      e.triggerAction('p3', 'attack');
      e.triggerAction('p4', 'attack');
      passar(e, 40);
      ok(perdeu(a) > 0 && perdeu(a) === perdeu(b), `${opponentType}: perderam ${perdeu(a)} e ${perdeu(b)}`);
      // Esquiva perfeita: câmera lenta para as duas pessoas
      for (const [vaga, outra, foge, bate] of [['p3', 'p4', a, b], ['p4', 'p3', b, a]]) {
        passar(e, 120);
        [a.x, b.x] = [-30, 30];
        e.triggerAction(outra, 'attack');
        passar(e, 3);
        e.slowMoTimer = 0;
        ok(bate.state === 'attack', `${vaga}: o outro não atacou (${bate.state})`);
        e.triggerAction(vaga, 'dash');
        e.fixedUpdate(PASSO);
        ok(foge.state === 'dash' && e.slowMoTimer > 0, `${opponentType} ${vaga}: ${foge.state}, câmera lenta ${e.slowMoTimer}`);
      }
    }
  },
  'especiais no mesmo quadro saem os dois'(ok) {
    for (const id of LENDAS) for (const idx of [0, 1, 2]) {
      const [e, eu, rival] = pessoas({ p1Id: id, dist: 60 });
      eu.maxHp = eu.hp = rival.maxHp = rival.hp = 5000;
      juntos(e, `special${idx + 1}`);
      passar(e, 200);
      ok(perdeu(eu) === perdeu(rival), `${id} ${idx + 1}: P1 perdeu ${perdeu(eu)} e P2 perdeu ${perdeu(rival)}`);
    }
  },
  'investida da Cuca no mesmo quadro de outro golpe: o lado não decide'(ok) {
    // Uma investida de verdade, no último quadro, e o quadro em que o soco sai
    const [m, dona] = pessoas({ p1Id: 'cuca', dist: 700 });
    m.setActorState(dona, 'special2', true);
    for (let i = 0; i < 90 && !dona.activeDashRush; i++) passar(m, 1);
    const investida = () => ({ ...dona.activeDashRush, remaining: 0.001, hitCooldowns: new Map() });
    const [n, quemSoca] = pessoas({ p1Id: 'cuca', dist: 700 });
    let sai = 0;
    for (n.triggerAction('p1', 'attack'); sai < 40 && !quemSoca.stateTriggerFired; sai++) passar(n, 1);
    const medir = (quem, golpe) => {
      const [e, eu, rival] = pessoas({ p1Id: 'cuca', dist: 700 });
      const [a, b] = quem === 'p1' ? [eu, rival] : [rival, eu];
      if (golpe === 'soco') e.triggerAction(b === eu ? 'p1' : 'p2', 'attack');
      passar(e, sai - 1);
      a.activeDashRush = investida();
      if (golpe === 'investida') b.activeDashRush = investida();
      [eu.x, rival.x, eu.facing, rival.facing, eu.vx, rival.vx] = [-20, 20, 1, -1, 0, 0];
      passar(e, 1);
      const v = (x) => `perdeu ${perdeu(x)} vx ${Math.round(x.vx * (x === eu ? 1 : -1))} energia ${x.energy.toFixed(1)} ${x.state}`;
      return { a: v(a), b: v(b), explosoes: e.vfx.beams.length };
    };
    const duas = medir('p1', 'investida');
    ok(duas.a === duas.b && duas.explosoes === 2, `as duas juntas: P1 ${duas.a} | P2 ${duas.b} | ${duas.explosoes} explosões`);
    const [x, y] = [medir('p1', 'soco'), medir('p2', 'soco')];
    ok(JSON.stringify(x) === JSON.stringify(y), `contra o soco: Cuca no P1 ${JSON.stringify(x)}, no P2 ${JSON.stringify(y)}`);
    ok(/perdeu [1-9]/.test(x.a) && /perdeu [1-9]/.test(x.b), `ninguém trocou golpe: ${x.a} | ${x.b}`);
  },
  'soco e agarrão no mesmo quadro: o soco ganha, de qualquer lado'(ok) {
    for (const quemAgarra of ['p1', 'p2']) {
      const [e, eu, rival] = pessoas({ dist: 36 });
      const [agarra, soca] = quemAgarra === 'p1' ? [eu, rival] : [rival, eu];
      e.triggerAction(quemAgarra === 'p1' ? 'p2' : 'p1', 'attack');
      // O agarrão sai no 5º quadro: começa quando faltam 5 para o soco acertar
      let quadro = 0;
      for (const [c, a, r] = pessoas({ dist: 300 }); quadro < 40 && !a.stateTriggerFired; quadro++) { if (quadro === 0) c.triggerAction('p1', 'attack'); passar(c, 1); }
      for (let i = 1; i <= quadro - 5; i++) passar(e, 1);
      e.triggerAction(quemAgarra, 'throw');
      passar(e, 1);
      ok(agarra.throwStartupFrames > 0, `${quemAgarra}: o agarrão não começou (${agarra.state})`);
      passar(e, 12);
      ok(perdeu(agarra) > 0 && perdeu(soca) === 0, `${quemAgarra} agarrou: perdeu ${perdeu(agarra)}, quem socou perdeu ${perdeu(soca)}`);
    }
  },
  'os dois agarram juntos: ninguém perde vida nem fica aberto'(ok) {
    const [e, eu, rival] = pessoas({ dist: 36 });
    juntos(e, 'throw');
    passar(e, 12);
    ok(perdeu(eu) === 0 && perdeu(rival) === 0, `perderam ${perdeu(eu)} e ${perdeu(rival)}`);
    ok(eu.throwWhiffFrames === 0 && rival.throwWhiffFrames === 0, `abertos por ${eu.throwWhiffFrames} e ${rival.throwWhiffFrames}`);
  },
  'os dois começam cada round com a mesma energia'(ok) {
    const [e, eu, rival] = pessoas();
    for (const round of [1, 2]) {
      e.startFightRound(round);
      ok(eu.energy === rival.energy, `round ${round}: ${eu.energy} e ${rival.energy}`);
    }
    const [c, voce, cpu] = pessoas({ opponentType: 'cpu' });
    c.startFightRound(2);
    ok(voce.energy === 35 && cpu.energy === 25, `contra a CPU mudou: ${voce.energy} e ${cpu.energy}`);
  },
  'o P2 pega item do chão; a CPU continua sem pegar'(ok) {
    for (const [opponentType, pega] of [['p2', true], ['cpu', false]]) {
      const [e, , rival] = pessoas({ opponentType, dist: 300 });
      rival.hp = 500;
      e.vfx.spawnLootDrop(rival.x, 'health_heart');
      passar(e, 60);
      ok(rival.hp > 500 === pega, `${opponentType}: vida ${rival.hp}`);
    }
  },
  'cristal: o soco do P2 quebra, e o prêmio vai para quem quebrou'(ok) {
    for (const quem of ['p1', 'p2']) for (const golpe of ['attack', 'tiro']) {
      const [e, eu, rival] = pessoas({ dist: 400 });
      const [dono, outro] = quem === 'p1' ? [eu, rival] : [rival, eu];
      dono.energy = outro.energy = 10;
      e.vfx.spawnCrystal(dono.x + dono.facing * 40, 'cooldown_reset');
      e.vfx.crystals[0].hp = 1;
      if (golpe === 'attack') e.triggerAction(quem, 'attack');
      else e.vfx.projectiles.push({ ...tiro(e, dono), x: dono.x + dono.facing * 40 });
      passar(e, 30);
      ok(e.vfx.crystals.length === 0, `${quem} ${golpe}: o cristal não quebrou`);
      ok(dono.energy > 40 && outro.energy < 20, `${quem} ${golpe}: quebrou e ficou com ${dono.energy.toFixed(0)}, o outro com ${outro.energy.toFixed(0)}`);
    }
  },
  'a lava do cenário mira nos dois'(ok) {
    const [e, eu, rival] = pessoas({ dist: 400, fightTheme: 'gothic_oasis' });
    e.fixedUpdate(PASSO);
    const perto = { p1: 0, p2: 0 };
    const antes = e.vfx.spawnEruption;
    e.vfx.spawnEruption = (x) => { perto[Math.abs(x - eu.x) < Math.abs(x - rival.x) ? 'p1' : 'p2'] += 1; };
    for (let i = 0; i < 60; i++) { e.eruptionTimer = 0; e.fixedUpdate(PASSO); }
    e.vfx.spawnEruption = antes;
    ok(perto.p1 > 15 && perto.p2 > 15, `mirou ${perto.p1} vezes no P1 e ${perto.p2} no P2`);
  },
  'tiro duplo da Musg: a ordem dos dois tiros segue o olhar, não o lado da tela'(ok) {
    const ordem = (olha) => {
      const [e, eu, rival] = pessoas({ p1Id: 'musg', dist: 300 });
      eu.facing = olha;
      rival.x = eu.x + olha * 300;
      e.executeSkillModules(eu, e.moveOf(eu, 0), 100);
      return e.vfx.projectiles.map((p) => Math.sign(p.vx) * olha).join();
    };
    ok(ordem(1).includes('-1') && ordem(1) === ordem(-1), `para a direita ${ordem(1)}, para a esquerda ${ordem(-1)}`);
  },
  'espelho: a mesma luta com os lados trocados dá o mesmo resultado'(ok) {
    let golpes = 0;
    for (const K of [0, 2000, 5000, 10555, 11777, 12555]) for (const [n, a] of LENDAS.entries()) for (const b of LENDAS) {
      const lutar = (trocado) => {
        const [e, eu, rival] = pessoas({ p1Id: trocado ? b : a, p2Id: trocado ? a : b, dist: 230 });
        e.dice.combat = e.vfx.random = () => 0.5;
        e.startFightRound(1);
        e.vfx.crystals = [];
        const [A, B] = trocado ? [rival, eu] : [eu, rival];
        const [ra, rb] = [roteiro(100 + n * 7 + K), roteiro(900 + n * 13 + K)];
        const [ja, jb] = [ra(e, trocado ? 'p2' : 'p1', trocado ? -1 : 1, A, B), rb(e, trocado ? 'p1' : 'p2', trocado ? 1 : -1, B, A)];
        const fotos = [];
        let anda = 0;
        for (let f = 0; f < 60 * 80 && e.fightRoundPhase !== 'match_over'; f++) {
          if (e.fightRoundPhase === 'fighting') { ja(anda); jb(anda); anda += 1; }
          e.vfx.crystals = [];
          e.fixedUpdate(PASSO);
          fotos.push([A, B].map((x) => `${x.state} vida ${x.hp} energia ${x.energy.toFixed(1)} x ${(x.x * (trocado ? -1 : 1)).toFixed(1)} vx ${(x.vx * (trocado ? -1 : 1)).toFixed(0)} y ${x.y.toFixed(0)} olha ${x.facing * (trocado ? -1 : 1)}`).join(' | '));
        }
        golpes += perdeu(A) + perdeu(B);
        return fotos;
      };
      const [normal, trocada] = [lutar(false), lutar(true)];
      const f = normal.findIndex((x, i) => x !== trocada[i]);
      ok(f < 0 && normal.length === trocada.length, `${a} x ${b} (${K}): diferente no quadro ${f}\n        antes:   ${normal[f - 1]}\n        normal:  ${normal[f]}\n        trocada: ${trocada[f]}`);
    }
    ok(golpes > 1000, 'ninguém se acertou: o teste não prova nada');
  },
};

/** Um projétil de verdade: solta o especial de tiro da Curupira e copia o que saiu. */
function tiro(e, dono) {
  const [c, eu] = pessoas({ p1Id: 'curupira', dist: 400 });
  for (const sp of ['special1', 'special2']) {
    c.triggerAction('p1', sp);
    for (let i = 0; i < 60; i++) { passar(c, 1); if (c.vfx.projectiles.length) break; }
    if (c.vfx.projectiles.length) break;
    passar(c, 60);
  }
  const p = c.vfx.projectiles[0];
  void eu;
  return { ...p, hitUids: new Set(), team: dono.team, ownerUid: dono.uid, damage: 50 };
}
