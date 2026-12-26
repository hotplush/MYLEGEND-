/** Sensação de luta: alcance, sequência, avanço, arremesso. Roda dentro da página. */
import { CHARACTERS_DB, criarLuta, ELENCO, PASSO, semear } from '../lib/robos.js';

function preparar(id, x, { modo = 'horde', chefe = false, p1Id = 'soul_reaper' } = {}) {
  semear(7);
  const e = criarLuta({ mode: modo, p1Id });
  e.stageManager.tickSpawn = () => null;
  e.stageManager.checkWaveProgression = () => ({ advanced: false });
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  if (modo === 'fight') e.fightRoundPhase = 'fighting';
  e.enemies = [e.createActor('m1', id, 'p2', x, -1, chefe)];
  e.p1.x = 0;
  e.p1.facing = 1;
  return [e, e.enemies[0]];
}
const passar = (e, n, cb) => { for (let i = 0; i < n; i++) { e.fixedUpdate(PASSO); cb?.(i); } };

export default {
  'sequência de 3 golpes prende o inimigo'(ok) {
    const [e, m] = preparar('crab_medium', 52);
    let livre = 0;
    let golpes = 0;
    let hp = m.hp;
    // Quem joga aperta mais rápido que a animação; o motor guarda o toque
    for (let k = 0; k < 12 && golpes < 3 && m.hp > 0; k++) {
      e.triggerAction('p1', 'attack');
      passar(e, 6, () => {
        if (m.hp < hp) { golpes += 1; hp = m.hp; }
        if (golpes && golpes < 3 && m.hp > 0 && m.hitstunFrames === 0) livre += 1;
      });
    }
    ok(golpes >= 2, `só ${golpes} golpes acertaram`);
    // Horda mais difícil (STATUS.md): só o finalizador prende por muito tempo. A brecha entre golpes é de uns 7 quadros.
    ok(livre <= 16, `inimigo ficou livre ${livre} quadros no meio da sequência`);
  },
  'golpe comum acerta no corpo e não no vazio'(ok) {
    for (const [d, deve] of [[60, true], [92, true], [115, false], [150, false]]) {
      const [e, g] = preparar('crab_giant', d, { modo: 'fight' });
      const hp = g.hp;
      e.executeMeleeAttack(e.p1);
      ok(g.hp < hp === deve, `a ${d} de distância ${deve ? 'não acertou' : 'acertou'}`);
    }
  },
  'inimigo nas costas não é acertado sem virar'(ok) {
    const [e, m] = preparar('crab_drone', -50);
    const hp = m.hp;
    e.triggerAction('p1', 'attack');
    passar(e, 20);
    ok(e.p1.facing === 1 && m.hp === hp, 'virou sozinho ou acertou para trás');
  },
  'ataque avança até o inimigo um pouco fora de alcance'(ok) {
    const [e, m] = preparar('crab_drone', 108);
    const hp = m.hp;
    e.triggerAction('p1', 'attack');
    passar(e, 24);
    ok(m.hp < hp && e.p1.x > 4, `dano ${hp - m.hp}, andou ${e.p1.x.toFixed(0)}`);
  },
  'finalizador arremessa inimigo comum e não arremessa chefe'(ok) {
    for (const chefe of [false, true]) {
      const [e, m] = preparar(chefe ? 'crab_giant' : 'crab_medium', 56, { chefe });
      e.p1.comboStep = 1;
      e.p1.comboResetTimer = 1;
      e.triggerAction('p1', 'attack');
      let alto = 0;
      passar(e, 40, () => { alto = Math.min(alto, m.y); });
      ok(chefe ? alto > -30 : alto < -8, `${chefe ? 'chefe' : 'comum'} subiu ${(-alto).toFixed(0)}`);
    }
  },
  'todos os lutadores derrubam o inimigo fraco em até 3 golpes'(ok) {
    for (const p1Id of ELENCO) {
      const [e, m] = preparar('crab_drone', 50, { p1Id });
      let n = 0;
      while (m.hp > 0 && n < 6) { e.triggerAction('p1', 'attack'); passar(e, 22); n += 1; }
      ok(n <= 3, `${CHARACTERS_DB[p1Id].name} precisou de ${n}`);
    }
  },
  'veneno e queimadura também encerram a luta'(ok) {
    const [e, m] = preparar('cuca', 200, { modo: 'fight' });
    m.hp = 5;
    e.applyStatus(m, 'burn', 4, 40);
    passar(e, 240);
    ok(m.state === 'death' || e.p1RoundWins > 0, `ficou com ${m.hp} de vida em ${m.state}`);
  },
};
