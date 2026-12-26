/** Resposta do controle (2.7.2): virar de lado no meio da luta e o treino que não trava. */
import { criarLuta, PASSO, semear } from '../lib/robos.js';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];
const passar = (e, n, cb) => { for (let i = 0; i < n; i++) { e.fixedUpdate(PASSO); cb?.(i); } };

function luta({ p1Id = 'curupira', dist = 300, ...resto } = {}) {
  semear(7);
  const e = criarLuta({ p1Id, ...resto });
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  e.fightRoundPhase = 'fighting';
  e.vfx.crystals = [];
  e.specialLockLevel = () => 0;
  e.p1.x = 0;
  e.enemies[0].x = dist;
  e.p1.facing = 1;
  return [e, e.p1, e.enemies[0]];
}
/** Quadros até `pronto()`; 99 = não aconteceu. */
function ate(e, pronto, porQuadro) {
  for (let f = 1; f < 99; f++) {
    porQuadro?.(f);
    passar(e, 1);
    if (pronto()) return f;
  }
  return 99;
}

/** Passa o dedo pelos pontos (em pixels, a partir do centro) e devolve o último lado lido. Raio 40, zona morta 0,22. */
async function dedo(...pontos) {
  const { readStickX, stickDir } = await import('/src/engine/touchStick.ts');
  let centro = 0;
  let lado = 0;
  for (const x of pontos) {
    const r = readStickX(centro, x, 40);
    centro = r.anchorX;
    lado = stickDir(r.normX, 0.22);
  }
  return lado;
}

export default {
  async 'direcional: voltar o dedo um pouco já vira, por mais longe que ele tenha ido'(ok) {
    for (const longe of [40, 80, 200]) {
      ok((await dedo(-longe)) === -1, `${longe}: não foi para a esquerda`);
      ok((await dedo(-longe, -longe + 34)) === 1, `${longe}: voltar 34 px não virou`);
      ok((await dedo(longe, longe - 34)) === -1, `${longe}: voltar 34 px para a esquerda não virou`);
      ok((await dedo(-longe, -longe + 8)) === -1, `${longe}: um tremor de 8 px mudou o lado`);
    }
    ok((await dedo(0)) === 0 && (await dedo(5)) === 0, 'o centro não é neutro');
  },
  'golpe apertado junto com a direção sai para o lado novo'(ok) {
    for (const p1Id of LENDAS) for (const botao of ['attack', 'special1', 'special2', 'special3', 'throw']) {
      const [e, eu] = luta({ p1Id });
      passar(e, 2);
      e.setMoveX('p1', -1);
      e.triggerAction('p1', botao);
      passar(e, 1);
      ok(eu.facing === -1 && eu.state !== 'walk', `${p1Id} ${botao}: saiu para ${eu.facing} (${eu.state})`);
    }
  },
  'golpe carregado sai para o lado novo'(ok) {
    const [e, eu] = luta();
    e.setAttackHold('p1', true);
    passar(e, 60);
    e.setMoveX('p1', -1);
    e.setAttackHold('p1', false);
    passar(e, 1);
    ok(eu.state === 'heavy' && eu.facing === -1, `${eu.state} para ${eu.facing}`);
  },
  'batendo sem parar, mudar a direção vira já no golpe seguinte'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu] = luta({ p1Id });
      e.setMoveX('p1', 1);
      passar(e, 30, (i) => { if (i % 6 === 0) e.triggerAction('p1', 'attack'); });
      e.setMoveX('p1', -1);
      const f = ate(e, () => eu.facing === -1 && eu.state === 'attack', (i) => { if (i % 6 === 0) e.triggerAction('p1', 'attack'); });
      ok(f <= 24, `${p1Id}: ${f} quadros até bater para o outro lado`);
    }
  },
  'depois que o golpe já acertou, dá para virar e andar sem esperar o fim da animação'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu] = luta({ p1Id });
      e.triggerAction('p1', 'attack');
      passar(e, 2);
      e.setMoveX('p1', -1);
      let bateu = 0;
      const f = ate(e, () => eu.facing === -1 && eu.vx < 0, () => { if (!bateu && eu.stateTriggerFired) bateu = 1; });
      ok(bateu && f <= 18, `${p1Id}: ${f} quadros preso no golpe (saiu: ${bateu})`);
    }
  },
  'virar no meio do golpe não engole o golpe'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu, rival] = luta({ p1Id, dist: 40 });
      const vida = rival.hp;
      e.triggerAction('p1', 'attack');
      passar(e, 1);
      e.setMoveX('p1', -1);
      passar(e, 40);
      ok(rival.hp < vida, `${p1Id}: o golpe sumiu`);
      ok(eu.facing === -1, `${p1Id}: não virou`);
    }
  },
  'round novo com o dedo já no direcional: o lutador anda'(ok) {
    const [e, eu, rival] = luta({ dist: 200 });
    e.setMoveX('p1', 1);
    rival.hp = 0;
    e.handleActorDeath(rival, 100);
    passar(e, 1);
    for (let i = 0; i < 900 && !(e.fightRoundNumber === 2 && e.fightRoundPhase === 'fighting'); i++) passar(e, 1);
    const x = eu.x;
    passar(e, 20);
    ok(e.fightRoundNumber === 2 && eu.x > x + 10, `round ${e.fightRoundNumber}, andou ${(eu.x - x).toFixed(0)}`);
  },
  'treino: quem morre volta sozinho, inteiro, e o boneco também'(ok) {
    const [e, eu, boneco] = luta({ mode: 'training', p2Id: 'cuca', dist: 60 });
    e.setAttackHold('p1', true);
    passar(e, 20);
    eu.hp = 0;
    e.handleActorDeath(eu, 100);
    boneco.hp = 50;
    passar(e, 30);
    ok(eu.state === 'death', 'a queda nem apareceu');
    passar(e, 120);
    ok(eu.state !== 'death' && eu.hp === eu.maxHp, `continuou ${eu.state} com ${eu.hp} de vida`);
    ok(boneco.hp === boneco.maxHp, `boneco com ${boneco.hp}`);
    e.setAttackHold('p1', false);
    passar(e, 30);
    const x = eu.x;
    e.setMoveX('p1', -1);
    passar(e, 20);
    ok(eu.x < x - 10, 'voltou, mas não anda');
  },
  'treino: o botão REINICIAR deixa tudo como no começo'(ok) {
    const [e, eu, boneco] = luta({ mode: 'training', p2Id: 'cuca', dist: 60 });
    const [vidaEu, vidaB] = [eu.maxHp, boneco.maxHp];
    eu.hp = 10; boneco.hp = 10; eu.x = 250; eu.specialCooldowns = [5, 5, 5]; e.trainingTotalDamage = 900;
    e.restartTraining();
    ok(eu.hp === vidaEu && boneco.hp === vidaB && eu.x < boneco.x && e.trainingTotalDamage === 0 && eu.specialCooldowns.every((c) => c === 0), JSON.stringify([eu.hp, boneco.hp, eu.x, e.trainingTotalDamage, eu.specialCooldowns]));
  },
};
