/** Até 4 jogadores: Horda em equipe e luta 2x2, com CPU ou controle em cada vaga. */
import { CHARACTERS_DB, ELENCO, criarLuta, jogar, PASSO, ROBOS, saveManager, semear } from '../lib/robos.js';

const time = (n) => ['cuca', 'musg', 'soul_reaper'].slice(0, n).map((characterId) => ({ characterId, palette: 'original', team: 'p1' }));
const dupla = [
  { characterId: 'musg', palette: 'eclipse', team: 'p1' },
  { characterId: 'cuca', palette: 'solar', team: 'p2' },
];
/** Finge `n` controles ligados e devolve os estados para o teste apertar botões. */
function controles(n) {
  const lista = Array.from({ length: n }, (_, index) => ({
    index, id: `teste ${index}`, connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
  }));
  navigator.getGamepads = () => lista;
  return lista;
}
const semControles = () => { navigator.getGamepads = () => []; };

export default {
  'Horda com 2, 3 e 4 termina'(ok) {
    for (const n of [1, 2, 3]) for (const b of [0, 4]) {
      saveManager.getSave().campaign.selected = b;
      const m = jogar({ mode: 'horde', p1Id: 'curupira', semente: 11 + n, maxSeg: 300, nivel: 3 + b, squad: time(n) });
      ok(m.fim, `equipe de ${n + 1} no bioma ${b + 1} não terminou`);
    }
  },
  'luta 2x2 termina e tem 2 de cada lado'(ok) {
    for (let i = 0; i < 4; i++) {
      let lados = '';
      const m = jogar({ p1Id: ELENCO[i], p2Id: 'soul_reaper', semente: 21 + i, maxSeg: 300, squad: dupla, aoQuadro: (e, f) => { if (f === 5) lados = `${1 + e.allies.length}x${e.enemies.length}`; } });
      ok(m.fim, `luta ${i + 1} não terminou`);
      ok(lados === '2x2', `começou ${lados}`);
    }
  },
  'cada controle move só o seu lutador'(ok) {
    semear(4);
    const pads = controles(3);
    saveManager.getSave().campaign.selected = 0;
    const e = criarLuta({ mode: 'horde', p1Id: 'curupira', squad: time(3) });
    delete e.pollGamepadSlot; // volta a ler os controles
    e.runModularAI = () => {};
    e.stageManager.tickSpawn = () => null;
    e.enemies = [];
    for (let i = 0; i < 3; i++) {
      for (const p of pads) p.axes[0] = 0;
      const x0 = e.allies.map((a) => a.x);
      pads[i].axes[0] = 1;
      pads[i].timestamp += 1;
      for (let f = 0; f < 20; f++) e.fixedUpdate(PASSO);
      const andou = e.allies.map((a, k) => a.x - x0[k]);
      ok(andou[i] > 10, `controle ${i + 1} não moveu o parceiro ${i + 2} (${andou.map(Math.round)})`);
      for (const p of pads) p.axes[0] = 0;
      for (let f = 0; f < 30; f++) e.fixedUpdate(PASSO);
    }
    semControles();
  },
  'soltou o controle: a CPU assume o parceiro'(ok) {
    semear(4);
    controles(1);
    saveManager.getSave().campaign.selected = 0;
    const e = criarLuta({ mode: 'horde', p1Id: 'curupira', squad: time(1) });
    delete e.pollGamepadSlot;
    for (let f = 0; f < 60; f++) e.fixedUpdate(PASSO);
    semControles();
    let bateu = false;
    const agir = ROBOS.apertador();
    for (let f = 0; f < 1500 && !bateu; f++) { agir(e, f, 'p1', e.p1); e.fixedUpdate(PASSO); bateu = e.allies[0]?.state === 'attack'; }
    ok(bateu, 'parceiro ficou parado');
  },
  'mais lutadores, mais inimigos, com mais vida e dano'(ok) {
    const medir = (n) => {
      semear(5);
      saveManager.getSave().campaign.selected = 4;
      const e = criarLuta({ mode: 'horde', p1Id: 'curupira', squad: time(n) });
      const total = [0, 1, 2].map((w) => { e.stageManager.loadStage(0, w); return e.stageManager.remainingInQueue; });
      e.stageManager.loadStage(0, 0);
      while (!e.enemies.length) e.fixedUpdate(PASSO);
      const mob = e.enemies[0];
      const hero = e.p1;
      hero.hp = hero.maxHp = 1e5;
      hero.x = mob.x - 20; mob.facing = -1; hero.isBlocking = false; hero.invulnFrames = 0;
      e.allies.forEach((a) => { a.x = mob.x + 400; });
      const hp = hero.hp;
      e.executeMeleeAttack(mob);
      return { total: total.reduce((a, b) => a + b), vida: mob.maxHp, dano: hp - hero.hp };
    };
    const r = [0, 1, 2, 3].map(medir);
    for (const k of ['total', 'vida', 'dano']) for (let i = 1; i < 4; i++) ok(r[i][k] > r[i - 1][k], `${k}: ${r.map((x) => x[k])}`);
  },
  'o golpe acerta igual em qualquer vaga da equipe'(ok) {
    // Mesmo inimigo, mesma distância: o resultado não pode depender de ser P1, P2, P3 ou P4
    for (const id of ['bucha', 'corredor', 'bruto', 'guarda_lamina', 'reaper_boss']) for (const d of [-30, -10, 20, 45, 60, 75, 95]) {
      const danos = [0, 1, 2, 3].map((vaga) => {
        semear(2);
        saveManager.getSave().campaign.selected = 0;
        const e = criarLuta({ mode: 'horde', p1Id: 'musg', squad: ['musg', 'musg', 'musg'].map((characterId) => ({ characterId, palette: 'original', team: 'p1' })) });
        const mob = e.createActor('mob_x', id, 'p2', 0, 1, false);
        e.enemies = [mob];
        const lista = e.heroes();
        lista.forEach((h, i) => { h.x = i === vaga ? d : -400 - i; h.invulnFrames = 0; });
        const hp = lista[vaga].hp;
        e.executeMeleeAttack(mob);
        return hp - lista[vaga].hp;
      });
      ok(new Set(danos).size === 1, `${id} a ${d}px: ${danos}`);
    }
  },
  'um golpe em área acerta os 4 uma vez só, e nunca a própria equipe'(ok) {
    const e = criarLuta({ mode: 'horde', p1Id: 'curupira', squad: time(3) });
    e.runModularAI = () => {};
    e.stageManager.tickSpawn = () => null;
    e.eruptionTimer = 1e9;
    const longe = e.createActor('mob_y', 'bruto', 'p2', 430, -1, false);
    e.enemies = [longe];
    const heroes = e.heroes();
    heroes.forEach((h, i) => { h.x = i * 6; h.invulnFrames = 0; });
    const base = { x: 10, y: -30, facing: 1, radius: 70, duration: 0.5, damage: 50, knockbackX: 0, knockbackY: 0, hitstunFrames: 0, primaryColor: '#fff', secondaryColor: '#fff' };
    let hp = heroes.map((h) => h.hp);
    e.vfx.spawnAnimatedAreaBurst({ ...base, ownerUid: 'mob_y', team: 'p2' });
    for (let f = 0; f < 60; f++) e.fixedUpdate(PASSO);
    const levou = heroes.map((h, i) => hp[i] - h.hp);
    ok(levou.every((x) => x === levou[0] && x > 0), `área inimiga: ${levou}`);
    hp = heroes.map((h) => h.hp);
    e.vfx.spawnAnimatedAreaBurst({ ...base, ownerUid: heroes[1].uid, team: 'p1' });
    e.executeMeleeAttack(heroes[0]);
    for (let f = 0; f < 60; f++) e.fixedUpdate(PASSO);
    ok(heroes.every((h, i) => h.hp >= hp[i]), 'a equipe se acertou');
  },
  'em equipe o impacto não congela a partida toda'(ok) {
    for (const n of [0, 3]) {
      let parado = 0;
      saveManager.getSave().campaign.selected = 3;
      const m = jogar({ mode: 'horde', p1Id: 'curupira', semente: 5, maxSeg: 200, nivel: 4, squad: time(n), aoQuadro: (e) => { if (e.hitstopFrames > 0) parado += 1; } });
      const pct = (100 * parado) / m.quadros;
      ok(pct < 20, `${n + 1} lutador(es): ${pct.toFixed(0)}% do tempo congelado`);
    }
  },
  'combo da tela conta só os golpes do P1'(ok) {
    const e = criarLuta({ mode: 'horde', p1Id: 'curupira', squad: time(1) });
    const mob = e.createActor('mob_x', 'bruto', 'p2', 30, -1, false);
    mob.hp = mob.maxHp = 1e6;
    e.enemies = [mob];
    e.allies[0].x = 0; e.allies[0].facing = 1; e.p1.x = 0; e.p1.facing = 1;
    e.executeMeleeAttack(e.allies[0]);
    ok(e.p1Combo === 0, `parceiro somou ${e.p1Combo}`);
    e.executeMeleeAttack(e.p1);
    ok(e.p1Combo === 1, `P1 somou ${e.p1Combo}`);
  },
  'projétil teleguiado persegue quem está à frente e mais perto'(ok) {
    const e = criarLuta({ mode: 'horde', p1Id: 'musg' });
    e.runModularAI = () => {};
    e.stageManager.tickSpawn = () => null;
    const alvo = (uid, x, y) => { const a = e.createActor(uid, 'urubu', 'p2', x, -1, false); a.y = y; return a; };
    e.enemies = [alvo('atras', -200, 0), alvo('longe', 400, 0), alvo('perto', 150, -90)];
    e.updateActor = () => {};
    e.p1.x = 0; e.p1.facing = 1;
    const hp = e.enemies.map((x) => x.hp);
    e.executeSkillModules(e.p1, CHARACTERS_DB.musg.specials[1], 50);
    for (let f = 0; f < 70 && e.enemies[2].hp === hp[2]; f++) e.fixedUpdate(PASSO);
    ok(e.enemies[2].hp < hp[2], 'não alcançou o inimigo mais perto, no ar');
  },
  'quem cai volta na próxima onda'(ok) {
    saveManager.getSave().campaign.selected = 0;
    let caiu = 0;
    let voltou = false;
    jogar({ mode: 'horde', p1Id: 'curupira', semente: 8, maxSeg: 200, nivel: 6, squad: time(1), aoQuadro: (e, f) => {
      const a = e.allies.find((x) => !x.isSummon);
      if (!a) return;
      if (f === 120) { a.hp = 0; e.handleActorDeath(a, 0); caiu = e.stageManager.waveIndex + 1; }
      if (caiu && a.hp > 0 && a.state !== 'death') voltou = true;
    } });
    ok(caiu > 0 && voltou, `caiu na onda ${caiu}, voltou: ${voltou}`);
  },
};
