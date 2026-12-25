/** Horda Infinita e bênçãos: cartas sorteadas, efeito de cada uma, ondas sem fim e recorde salvo. */
import { criarLuta, jogar, PASSO, ROBOS, saveManager, semear } from '../lib/robos.js';
import { BLESSINGS, drawBlessings } from '/src/data/blessings.ts';
import { endlessStage, HORDE_BIOMES, HORDE_ENDLESS } from '/src/data/hordeConfig.ts';
import { getBattleCast } from '/src/data/battleCast.ts';

const forca = (id, nivel = 1) => BLESSINGS.find((b) => b.id === id).power[nivel - 1];
const infinita = (extra = {}) => criarLuta({ mode: 'horde', p1Id: 'curupira', endless: true, ...extra });

/** Arena parada, 3 alvos em volta e a bênção no nível pedido. */
function arena(id, nivel = 0, extra = {}) {
  semear(9);
  const e = infinita(extra);
  e.runModularAI = () => {};
  e.checkOutcome = () => {};
  e.eruptionTimer = 1e9;
  e.stageManager.tickSpawn = () => null;
  if (nivel) e.blessings[id] = nivel;
  e.p1.x = 0; e.p1.facing = 1;
  e.enemies = [44, 110, -60].map((x, i) => { const a = e.createActor(`mob_${i}`, 'bruto', 'p2', x, -1, false); a.maxHp = a.hp = 1e5; return a; });
  return e;
}
const passar = (e, n, cada) => { for (let f = 0; f < n; f++) { cada?.(f); e.fixedUpdate(PASSO); } };
const dano = (e) => e.enemies.map((a) => a.maxHp - a.hp);
const seq = (e, n = 80) => passar(e, n, (f) => { if (f % 6 === 0) e.triggerAction('p1', 'attack'); });
const soma = (l) => l.reduce((a, b) => a + b, 0);

export default {
  'as 3 cartas são diferentes, uma é de números, e carta no máximo não volta'(ok) {
    semear(3);
    const vistas = new Set();
    for (let i = 0; i < 300; i++) {
      const c = drawBlessings({});
      ok(c.length === 3 && new Set(c).size === 3 && c.filter((x) => x.stat).length === 1, `sorteio ${c.map((x) => x.id)}`);
      c.forEach((x) => vistas.add(x.id));
    }
    ok(vistas.size === BLESSINGS.length, `só apareceram ${vistas.size} de ${BLESSINGS.length}`);
    const cheio = Object.fromEntries(BLESSINGS.map((b) => [b.id, b.power.length]));
    ok(drawBlessings(cheio).length === 0, 'ofereceu carta no máximo');
    ok(drawBlessings({ ...cheio, venom: 0 }).length === 1, 'com uma carta só devia oferecer uma');
  },
  'cartas acabaram: a partida segue'(ok) {
    const e = infinita();
    for (const b of BLESSINGS) e.blessings[b.id] = b.power.length;
    e.enemies = [];
    e.stageManager.tickSpawn = () => null;
    e.stageManager.spawnQueue = [];
    passar(e, 200);
    ok(e.stageManager.waveIndex === 1 && !e.stageManager.pendingStageUpgrade, `onda ${e.stageManager.waveIndex + 1}, pausa ${e.stageManager.pendingStageUpgrade}`);
  },
  'cada bênção muda a luta de verdade'(ok) {
    // Rastro de fogo: quem está no chão queima, sem golpe nenhum
    const fogo = (n) => { const e = arena('fire_trail', n); e.triggerAction('p1', 'dash'); passar(e, 120); return soma(dano(e)); };
    ok(fogo(0) === 0 && fogo(1) > 0 && fogo(3) > fogo(1), `fogo ${fogo(0)} ${fogo(1)} ${fogo(3)}`);
    // Abalo atinge também quem está atrás; a onda atinge quem está longe na frente
    const golpe = (id, n) => { const e = arena(id, n); seq(e); return dano(e); };
    const puro = golpe('ground_shock', 0);
    ok(golpe('ground_shock', 1)[0] > puro[0], 'abalo não somou dano');
    ok(puro[1] === 0 && golpe('cutting_wave', 1)[1] > 0, 'a onda não chegou no de longe');
    ok(golpe('venom', 1)[0] > puro[0], 'veneno não somou dano');
    ok(golpe('mercy', 1)[0] === puro[0], 'golpe final valeu com a vida cheia');
    const fraco = (n) => { const e = arena('mercy', n); e.enemies[0].hp = 3e4; seq(e); return 3e4 - e.enemies[0].hp; };
    ok(fraco(1) > fraco(0) * 1.3, `golpe final ${fraco(0)} > ${fraco(1)}`);
    const lento = arena('chill', 1); let ficou = false;
    passar(lento, 80, (f) => { if (f % 6 === 0) lento.triggerAction('p1', 'attack'); ficou ||= lento.hasStatus(lento.enemies[0], 'slow'); });
    ok(ficou, 'toque gelado não deixou lento');
    const queimando = (n) => { const e = arena('catalyst', n); e.applyStatus(e.enemies[0], 'slow', 9, 0.8); seq(e); return dano(e)[0]; };
    ok(queimando(1) > queimando(0) * 1.15, 'combustão não somou dano');
    const sede = arena('thirst', 1); sede.p1.hp = 100; seq(sede);
    ok(sede.p1.hp > 100 && sede.p1.hp < 100 + dano(sede)[0] * (forca('thirst') + 0.02), `sede: vida ${sede.p1.hp}`);
  },
  'explosão final fere os vizinhos e não entra em laço'(ok) {
    const e = arena('last_blast', 3);
    e.enemies = Array.from({ length: 12 }, (_, i) => { const a = e.createActor(`mob_${i}`, 'bucha', 'p2', -110 + i * 20, -1, false); a.maxHp = a.hp = 30; return a; });
    e.applyDamageImpact(e.p1, e.enemies[5], 999, 10, 0, 10, 'attack', '#fff', false);
    passar(e, 240);
    ok(e.enemies.every((a) => a.state === 'death'), `sobraram ${e.enemies.filter((a) => a.state !== 'death').length}`);
    ok(e.stageManager.kills === 12, `contou ${e.stageManager.kills} derrotas`);
  },
  'contragolpe sai no parry'(ok) {
    const e = arena('riposte', 1);
    e.setBlockHold('p1', true);
    passar(e, 2);
    e.applyDamageImpact(e.enemies[0], e.p1, 40, -50, 0, 10, 'attack', '#fff', false);
    passar(e, 40);
    ok(dano(e)[0] > 60 && dano(e)[2] > 60, `dano ${dano(e)}`);
  },
  'caçador do ar vale só para quem está no ar'(ok) {
    const e = arena('sky_hunter', 1);
    e.enemies[0].y = -40;
    const noAr = e.blessedDamage(e.p1, e.enemies[0], 100);
    e.enemies[0].y = 0;
    ok(noAr === 100 * (1 + forca('sky_hunter')) && e.blessedDamage(e.p1, e.enemies[0], 100) === 100, `no ar ${noAr}`);
    ok(e.blessedDamage(e.enemies[0], e.p1, 100) === 100, 'o inimigo ganhou a bênção');
  },
  'bênção vale para a equipe toda e não existe no 1x1'(ok) {
    const e = arena('mercy', 1, { squad: [{ slot: 'p3', characterId: 'cuca', palette: 'original' }] });
    e.enemies[0].hp = 10;
    const colega = e.allies[0];
    ok(colega && e.blessedDamage(colega, e.enemies[0], 100) === 100 * (1 + forca('mercy')), 'o parceiro ficou sem a bênção');
    ok(Object.keys(criarLuta({ mode: 'fight' }).blessings).length === 0, 'bênção no 1x1');
  },
  'ondas crescem, trazem desafiante a cada 5 e nunca vêm vazias'(ok) {
    for (let s = 1; s <= 20; s++) {
      semear(s * 13);
      let vida = 0;
      for (let w = 0; w < 60; w++) {
        const f = endlessStage(w);
        const { enemies } = f.waves[0];
        const chefes = enemies.filter((x) => x.isBoss);
        ok(enemies.length > 0 && enemies.length < 30, `onda ${w + 1}: ${enemies.length} inimigos`);
        ok(chefes.length === (w % 5 === 4 ? 1 : 0), `onda ${w + 1}: ${chefes.length} desafiantes`);
        ok(f.enemyHpMult > vida, `onda ${w + 1} não ficou mais forte`);
        vida = f.enemyHpMult;
      }
    }
    const elenco = getBattleCast('horde', 'curupira', 'cuca', 0, [], true);
    for (const id of [...HORDE_ENDLESS.mobs.map((m) => m.id), ...HORDE_ENDLESS.challengers]) ok(elenco.includes(id), `${id} não carrega antes da luta`);
  },
  'joga a Horda Infinita: passa de onda, muda o cenário e termina quando cai'(ok) {
    for (const [p1Id, semente] of [['curupira', 4], ['soul_reaper', 8]]) {
      const temas = new Set();
      const antes = saveManager.getHordeXp(p1Id);
      // Joga bem e com ajuda até a onda 8; dali em diante larga o controle
      const bom = ROBOS.bom();
      const robo = (e, f, j, eu) => { if (e.stageManager.waveIndex < 7) { eu.hp = eu.maxHp; bom(e, f, j, eu); } else { e.setMoveX(j, 0); e.setBlockHold(j, false); } };
      const r = jogar({ mode: 'horde', endless: true, p1Id, semente, nivel: 4, maxSeg: 700, robo, aoQuadro: (e, f) => { if (f % 60 === 0) temas.add(e.getActiveTheme()); } });
      const nivel4 = saveManager.getHordeXp(p1Id);
      ok(r.fim && !r.venceu && r.onda >= 8, `${p1Id}: parou na onda ${r.onda}, fim ${r.fim}`);
      ok(temas.size >= 2, `${p1Id}: só um cenário`);
      const { endless } = saveManager.getSave().campaign;
      ok(endless.bestWave >= r.onda, `${p1Id}: recorde ${endless.bestWave}, onda ${r.onda}`);
      ok(r.motor.outcome.horde.endless.wave === r.onda && r.motor.outcome.horde.goals.length === 0, 'resultado errado');
      ok(nivel4 > antes && r.motor.outcome.horde.level.gained === r.motor.bankedXp, 'XP do resultado diferente do que foi salvo');
      ok(saveManager.getSave().campaign.cleared.every((c) => !c) && saveManager.getTotalStars() === 0, 'mexeu nos biomas');
    }
  },
  'sair no meio não perde recorde nem XP, e nada conta duas vezes'(ok) {
    const e = infinita();
    e.stageManager.waveIndex = 3;
    e.hordeKillXp = 100;
    e.bankEndless();
    const xp = saveManager.getHordeXp('curupira');
    ok(saveManager.getSave().campaign.endless.bestWave === 4 && xp === 100, `recorde ${saveManager.getSave().campaign.endless.bestWave}, xp ${xp}`);
    e.bankEndless();
    ok(saveManager.getHordeXp('curupira') === 100, 'contou o XP duas vezes');
  },
  'save antigo ganha o recorde zerado e o recorde sobrevive ao backup'(ok) {
    saveManager.recordEndless(12, 9000);
    const copia = saveManager.exportBackup();
    saveManager.recordEndless(20, 1);
    ok(saveManager.getSave().campaign.endless.bestScore === 9000, 'perdeu o melhor score');
    saveManager.importBackup(copia);
    ok(saveManager.getSave().campaign.endless.bestWave === 12, 'recorde não voltou do backup');
    ok(!saveManager.isEndlessOpen(), 'abriu sem concluir o bioma');
    for (let i = 0; i < HORDE_ENDLESS.unlockBiome; i++) saveManager.recordBiomeClear(i, { stars: [true, false, false], timeSec: 60, score: 1, difficulty: 'normal' });
    ok(saveManager.isEndlessOpen(), 'não abriu depois do bioma');
  },
  'a campanha continua igual: bioma termina, dá estrela e sorteia cartas'(ok) {
    const r = jogar({ mode: 'horde', p1Id: 'curupira', semente: 5, nivel: 6, maxSeg: 300 });
    ok(r.venceu, 'não concluiu o bioma 01');
    ok(r.motor.outcome.horde.goals.length === 3 && saveManager.getSave().campaign.cleared[0], 'sem estrelas');
    ok(Object.keys(r.motor.blessings).length > 0, 'ficou sem bênção');
    ok(HORDE_BIOMES.length === 7 && saveManager.getSave().campaign.endless.bestWave === 0, 'gravou recorde infinito na campanha');
  },
};
