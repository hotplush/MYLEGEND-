/** Todos os modos começam, têm luta e terminam sem travar. */
import { criarLuta, ELENCO, jogar, PASSO, ROBOS, saveManager, semear } from '../lib/robos.js';

const sadio = (a) => Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(a.hp) && Math.abs(a.x) < 700;
const vigiar = (ok) => (e, f) => {
  if (f % 30) return;
  const ruim = [e.p1, ...e.allies, ...e.enemies].find((a) => !sadio(a));
  ok(!ruim, `${ruim?.uid} fora da arena ou com número inválido no quadro ${f}`);
};

export default {
  'luta 1x1 termina com todos os lutadores'(ok) {
    ELENCO.forEach((p1Id, i) => {
      const m = jogar({ p1Id, p2Id: ELENCO[(i + 2) % 5], semente: 9 + i, maxSeg: 300, aoQuadro: vigiar(ok) });
      ok(m.fim, `${p1Id} não terminou em ${m.seg.toFixed(0)} s`);
    });
  },
  'arcade termina nas 3 dificuldades'(ok) {
    for (const difficulty of ['normal', 'hard', 'insane']) {
      const m = jogar({ mode: 'arcade', p1Id: 'musg', p2Id: 'cuca', difficulty, semente: 3, maxSeg: 300, aoQuadro: vigiar(ok) });
      ok(m.fim, `${difficulty} não terminou`);
    }
  },
  'os 7 biomas da Horda terminam'(ok) {
    for (let b = 0; b < 7; b++) {
      saveManager.getSave().campaign.selected = b;
      const m = jogar({ mode: 'horde', p1Id: ELENCO[b % 5], semente: 40 + b, maxSeg: 300, nivel: 2 + b, aoQuadro: vigiar(ok) });
      ok(m.fim, `bioma ${b + 1} não terminou (onda ${m.onda})`);
    }
  },
  'boss rush termina'(ok) {
    const m = jogar({ mode: 'boss_rush', p1Id: 'curupira', semente: 5, maxSeg: 400, aoQuadro: vigiar(ok) });
    ok(m.fim, `não terminou (onda ${m.onda})`);
  },
  'treino: o boneco apanha e a luta não acaba'(ok) {
    semear(2);
    const e = criarLuta({ mode: 'training', p1Id: 'cuca', p2Id: 'musg' });
    const agir = ROBOS.apertador();
    let dano = 0;
    let hp = e.enemies[0].hp;
    for (let f = 0; f < 1200; f++) {
      agir(e, f, 'p1', e.p1);
      e.fixedUpdate(PASSO);
      if (e.enemies[0].hp < hp) dano += hp - e.enemies[0].hp;
      hp = e.enemies[0].hp;
    }
    ok(dano > 0 && !e.outcome, `dano ${dano}, acabou: ${Boolean(e.outcome)}`);
  },
};
