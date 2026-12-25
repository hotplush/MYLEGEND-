/** Até 4 jogadores: Horda em equipe e luta 2x2, com CPU ou controle em cada vaga. */
import { ELENCO, criarLuta, jogar, PASSO, ROBOS, saveManager, semear } from '../lib/robos.js';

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
