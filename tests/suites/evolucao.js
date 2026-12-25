/** Evolução dos golpes: cada passo muda algo de verdade, custa o certo e fica salvo. */
import { CHARACTERS_DB, criarLuta, jogar, PASSO, saveManager, semear } from '../lib/robos.js';
import { evolveAttack, evolveMoves, getSkillTracks, nextStepCost, NO_RANKS, spentPoints } from '/src/data/skillEvolution.ts';
import { HORDE_BIOMES, HORDE_LEVELS } from '/src/data/hordeConfig.ts';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];
const xpDoNivel = (n) => { let x = 0; for (let i = 1; i < n; i++) x += HORDE_LEVELS.xpBase + HORDE_LEVELS.xpStep * (i - 1); return x; };
const comNivel = (id, n) => { saveManager.getSave().campaign.xp[id] = xpDoNivel(n); };
const completo = (id) => getSkillTracks(id).map((l) => l.length);

/** Dano total de um especial numa fila de 5 inimigos parados, na Horda, com os passos dados. */
function danoDe(id, idx, ranks) {
  semear(11);
  saveManager.getSave().campaign.skills[id] = ranks;
  comNivel(id, 10);
  saveManager.getSave().campaign.selected = 0;
  const e = criarLuta({ mode: 'horde', p1Id: id });
  e.stageManager.tickSpawn = () => null;
  e.checkOutcome = () => {};
  const lugar = [-60, 50, 110, 180, 260];
  e.p1.x = 0; e.p1.facing = 1;
  e.enemies = lugar.map((x, i) => { const a = e.createActor(`mob_${i}`, 'bruto', 'p2', x, -1, false); a.maxHp = a.hp = 1e6; return a; });
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  e.triggerAction('p1', `special${idx + 1}`);
  for (let f = 0; f < 420; f++) { e.enemies.forEach((a, i) => { a.x = lugar[i]; a.y = 0; }); e.fixedUpdate(PASSO); }
  return e.enemies.reduce((s, a) => s + 1e6 - a.hp, 0);
}

export default {
  'cada passo muda o golpe'(ok) {
    for (const id of LENDAS) getSkillTracks(id).forEach((passos, trilha) => passos.forEach((_, k) => {
      const com = (n) => { const r = [...NO_RANKS]; r[trilha] = n; return JSON.stringify(trilha === 0 ? evolveAttack(id, r) : evolveMoves(id, r)[trilha - 1]); };
      ok(com(k) !== com(k + 1), `${id} trilha ${trilha} passo ${k + 1} não muda nada`);
    }));
  },
  'evoluir não altera o lutador fora da Horda'(ok) {
    const antes = JSON.stringify(CHARACTERS_DB);
    for (const id of LENDAS) { evolveMoves(id, completo(id)); saveManager.getSave().campaign.skills[id] = completo(id); }
    ok(JSON.stringify(CHARACTERS_DB) === antes, 'a ficha original mudou');
    const e = criarLuta({ mode: 'fight', p1Id: 'curupira' });
    ok(!e.p1.moves && !e.p1.attackEvo, 'a evolução entrou no 1x1');
  },
  'golpes completos ficam mais fortes, sem quebrar o jogo, e parecido entre os lutadores'(ok) {
    for (const id of LENDAS) {
      const [a, b] = [NO_RANKS, completo(id)].map((r) => [0, 1, 2].reduce((s, i) => s + danoDe(id, i, r), 0));
      ok(b > a * 1.25 && b < a * 1.9, `${id}: dano dos 3 golpes ${a} > ${b} (${(b / a).toFixed(2)}x)`);
    }
  },
  'golpe carregado evoluído carrega antes e aplica o efeito'(ok) {
    comNivel('curupira', 10);
    const tempo = (r) => {
      saveManager.getSave().campaign.skills.curupira = r;
      semear(3);
      const e = criarLuta({ mode: 'horde', p1Id: 'curupira' });
      e.stageManager.tickSpawn = () => null;
      e.checkOutcome = () => {};
      const alvo = e.createActor('mob_x', 'bruto', 'p2', 45, -1, false);
      alvo.maxHp = alvo.hp = 1e6;
      e.enemies = [alvo];
      e.runModularAI = () => {};
      e.setAttackHold('p1', true);
      let f = 0;
      while (!e.p1.chargeMaxNotified && f < 200) { e.fixedUpdate(PASSO); f++; }
      alvo.x = e.p1.x + 40;
      e.setAttackHold('p1', false);
      let queimou = false;
      for (let k = 0; k < 60; k++) { e.fixedUpdate(PASSO); queimou ||= alvo.statuses.some((s) => s.type === 'burn'); }
      return [f, queimou];
    };
    const [a, semFogo] = tempo([0, 0, 0, 0]);
    const [b, comFogo] = tempo([3, 0, 0, 0]);
    ok(b < a * 0.85, `carga: ${a} quadros sem evoluir, ${b} evoluído`);
    ok(!semFogo && comFogo, `queimou sem evoluir: ${semFogo}, evoluído: ${comFogo}`);
  },
  'pontos: ganha por nível e estrela, gasta e devolve'(ok) {
    const s = saveManager;
    ok(s.getSkillPoints('musg') === 0 && !s.evolveSkill('musg', 0), 'nível 1 já tinha ponto');
    comNivel('musg', 2);
    ok(s.getSkillPoints('musg') === 1, `nível 2 deu ${s.getSkillPoints('musg')}`);
    ok(!s.evolveSkill('musg', 2), 'evoluiu o SP2 antes do nível 3');
    ok(s.evolveSkill('musg', 1) && !s.evolveSkill('musg', 1), 'não gastou o ponto uma vez só');
    s.resetSkills('musg');
    ok(s.getSkillPoints('musg') === 1, 'não devolveu o ponto');
    for (const r of s.getSave().campaign.records) r.stars = [true, true, true];
    comNivel('musg', 10);
    for (let k = 0; k < 40; k++) s.evolveSkill('musg', k % 4);
    ok(String(s.getSkillRanks('musg')) === '3,3,3,3' && s.getSkillPoints('musg') === 0, `no máximo: ${s.getSkillRanks('musg')}, sobram ${s.getSkillPoints('musg')}`);
    ok(nextStepCost('musg', 0, 3) === null, 'trilha cheia ainda tem custo');
    ok(spentPoints([3, 3, 3, 3]) === 9 + Math.floor((HORDE_BIOMES.length * 3) / 3), 'custo total não bate com os pontos do jogo inteiro');
  },
  'evolução entra na cópia do save e save antigo abre'(ok) {
    const s = saveManager;
    comNivel('cuca', 5);
    s.evolveSkill('cuca', 0);
    const codigo = s.exportBackup();
    s.resetSkills('cuca');
    s.importBackup(codigo);
    ok(s.getSkillRanks('cuca')[0] === 1, 'não voltou com o código');
    delete s.getSave().campaign.skills; // save de antes desta versão
    ok(s.importBackup(s.exportBackup()).ok && String(s.getSkillRanks('cuca')) === '0,0,0,0' && s.getSkillPoints('cuca') === 4, 'save antigo não abriu ou perdeu os pontos');
    s.getSave().campaign.skills = { cuca: [3, 3, 3, 3], musg: 'x', curupira: [9, -1, null, 2] };
    s.importBackup(s.exportBackup());
    ok(String(s.getSkillRanks('cuca')) === '0,0,0,0', 'aceitou mais pontos do que existem');
  },
  'Horda termina com tudo evoluído'(ok) {
    for (const id of LENDAS) {
      comNivel(id, 10);
      saveManager.getSave().campaign.skills[id] = completo(id);
      saveManager.getSave().campaign.selected = 4;
      const m = jogar({ mode: 'horde', p1Id: id, semente: 9, maxSeg: 240 });
      ok(m.fim, `${id} não terminou`);
    }
  },
};
