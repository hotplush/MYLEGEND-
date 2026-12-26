/**
 * Robôs que jogam de verdade pelo motor da luta, sem tela. Rodam dentro da página (Vite serve este
 * arquivo). Usados pelos testes (`npm test`) e pela análise de equilíbrio (`npm run analise`).
 */
import { spriteNormalizer } from '/src/engine/spriteNormalizer.ts';
import { PixelCombatEngine } from '/src/engine/combatEngine.ts';
import { attackStyleOf } from '/src/data/attackStyles.ts';
import { CHARACTERS_DB } from '/src/data/charactersDb.ts';
import { saveManager } from '/src/engine/saveManager.ts';
import { soundEngine } from '/src/audio/soundEngine.ts';

export { CHARACTERS_DB, PixelCombatEngine, saveManager, spriteNormalizer };
export const PASSO = 1 / 60;
export const ELENCO = ['neon_crab', 'soul_reaper', 'musg', 'curupira', 'cuca'];

let pronto = null;
export function preparar() {
  pronto ??= (async () => {
    await spriteNormalizer.preloadGlobalVfx();
    const todos = Object.keys(CHARACTERS_DB);
    await spriteNormalizer.prepare(todos);
    // Sem as animações o motor usa tempos de reserva e metade dos especiais não sai: a medida mentiria
    const faltam = todos.filter((id) => !spriteNormalizer.isReady([id]));
    // O som sorteia tons com o mesmo Math.random da luta: calado, a mesma semente dá a mesma luta
    for (const k of Object.getOwnPropertyNames(Object.getPrototypeOf(soundEngine))) if (/^play/.test(k)) soundEngine[k] = () => {};
    if (faltam.length) throw new Error(`Sprites que não carregaram: ${faltam.join(', ')}`);
  })();
  return pronto;
}

/** Sorteio repetível: a mesma semente dá sempre a mesma luta. */
export function semear(semente) {
  let s = semente;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
}

let canvas = null;
export function criarLuta(config) {
  canvas ??= document.createElement('canvas');
  const e = new PixelCombatEngine(canvas, {
    mode: 'fight',
    opponentType: 'cpu',
    difficulty: 'normal',
    fightTheme: 'gothic_jungle',
    p1Id: 'curupira',
    p2Id: 'soul_reaper',
    p1Palette: 'original',
    p2Palette: 'original',
    onSnapshot: () => {},
    onRequestPause: () => {},
    ...config,
  });
  e.pollGamepadSlot = () => false;
  return e;
}

const vivos = (e) => e.enemies.filter((x) => x.state !== 'death');
export const maisPerto = (e, eu = e.p1) =>
  vivos(e).sort((a, b) => Math.abs(a.x - eu.x) - Math.abs(b.x - eu.x))[0];
const batendo = (st) => st === 'attack' || st === 'heavy' || st.startsWith('special');

/** O que o robô "vê" chega com atraso, como numa pessoa. */
function comAtraso(quadros) {
  const fila = [];
  return (alvo) => {
    fila.push(alvo ? { x: alvo.x, y: alvo.y, st: alvo.state, bloq: alvo.isBlocking, uid: alvo.uid, atingiu: alvo.stateTriggerFired } : null);
    return fila.length > quadros ? fila.shift() : null;
  };
}

/** Cada robô devolve uma função chamada a cada quadro. `j` é o jogador ('p1'). */
export const ROBOS = {
  /** Vai até o inimigo e aperta ataque sem parar */
  apertador: () => (e, f, j, eu) => {
    const n = maisPerto(e, eu);
    const d = n ? n.x - eu.x : 0;
    e.setMoveX(j, n && (Math.abs(d) > 55 || Math.sign(d) !== eu.facing) ? Math.sign(d) : 0);
    if (f % 9 === 0) e.triggerAction(j, 'attack');
  },
  /** Só agarra */
  agarrador: () => (e, f, j, eu) => {
    const n = maisPerto(e, eu);
    const d = n ? n.x - eu.x : 0;
    e.setMoveX(j, n && Math.abs(d) > 34 ? Math.sign(d) : 0);
    if (n && Math.abs(d) < 50 && f % 12 === 0) e.triggerAction(j, 'throw');
  },
  /** Só entra pulando e batendo */
  pulador: () => (e, f, j, eu) => {
    const n = maisPerto(e, eu);
    const d = n ? n.x - eu.x : 0;
    e.setMoveX(j, n && Math.abs(d) > 40 ? Math.sign(d) : 0);
    if (n && Math.abs(d) < 170 && f % 50 === 0) e.triggerAction(j, 'jump');
    if (eu.y < -14 && Math.abs(d) < 80 && f % 10 === 0) e.triggerAction(j, 'attack');
  },
  /** Foge e solta especial de longe */
  distante: () => (e, f, j, eu) => {
    const n = maisPerto(e, eu);
    const d = n ? n.x - eu.x : 0;
    const perto = Math.abs(d) < 150;
    if (n && perto && f % 40 === 0) e.triggerAction(j, 'dash');
    e.setMoveX(j, n ? (perto ? -Math.sign(d) : Math.sign(d) !== eu.facing ? Math.sign(d) : 0) : 0);
    if (n && !perto && f % 20 === 0) e.triggerAction(j, ['special1', 'special3', 'special2'][(f / 20) % 3]);
  },
  /** Fica na defesa e só bate quando defende */
  tartaruga: () => {
    const ver = comAtraso(12);
    return (e, f, j, eu) => {
      const n = maisPerto(e, eu);
      const v = ver(n);
      const d = n ? n.x - eu.x : 0;
      const defender = Boolean(v) && Math.abs(d) < 150 && !(v.atingiu && batendo(v.st));
      e.setBlockHold(j, defender);
      e.setMoveX(j, !defender && n && Math.sign(d) !== eu.facing ? Math.sign(d) : 0);
      if (!defender && f % 8 === 0 && Math.abs(d) < 80) e.triggerAction(j, 'attack');
    };
  },
  /**
   * Pessoa que joga bem: reage com 0,25 s de atraso, defende e esquiva parte dos golpes, pune erro,
   * fecha a sequência de 3 e varia com especial, agarrão e golpe carregado. Com a barra cheia segura o
   * especial; preso num combo, às vezes gasta metade dela para escapar. `energia: false` ignora a barra.
   */
  bom: ({ atraso = 15, acerto = 0.6, energia = true, forte = energia, escape = energia } = {}) => {
    const ver = comAtraso(atraso);
    let segurando = 0;
    let preso = 0;
    const especial = (e, j, eu, idx) => {
      if (!forte || eu.energy < eu.maxEnergy || eu.specialCooldowns[idx] > 0) return e.triggerAction(j, `special${idx + 1}`);
      e.setSpecialHold(j, idx, true);
      segurando = 18;
    };
    let leu = '';
    let defesa = 0;
    let plano = 0;
    let seq = 0;
    return (e, f, j, eu) => {
      const n = maisPerto(e, eu);
      const v = ver(n);
      if (segurando > 0) {
        segurando -= 1;
        if (segurando === 0) for (const idx of [0, 1, 2]) e.setSpecialHold(j, idx, false);
        // Quem segura o botão continua andando
        const d = v ? v.x - eu.x : 0;
        e.setMoveX(j, v && (Math.abs(d) > 45 || Math.sign(d) !== eu.facing) ? Math.sign(d) : 0);
        if (segurando > 0) return;
      }
      // Reage ao combo com o mesmo atraso de uma pessoa, não ao primeiro golpe
      preso = eu.hitstunFrames > 0 ? preso + 1 : Math.max(0, preso - 4);
      if (escape && preso > atraso * 1.6 && eu.energy >= 50 && f % 6 === 0 && Math.random() < 0.35) e.triggerAction(j, 'dash');
      if (!n || !v) return e.setMoveX(j, 0);
      const d = n.x - eu.x;
      const dist = Math.abs(d);
      const alcance = CHARACTERS_DB[eu.characterId].attackRange;
      // Lê o golpe uma vez só
      const chave = batendo(v.st) && !v.atingiu ? v.uid + v.st : '';
      if (chave && chave !== leu && dist < 165 && Math.random() < acerto) {
        if (Math.random() < 0.3 && eu.dashCooldown <= 0) e.triggerAction(j, 'dash');
        else defesa = 22;
      }
      leu = chave;
      defesa -= 1;
      e.setBlockHold(j, defesa > 0);
      if (defesa > 0) return e.setMoveX(j, 0);
      if (plano > 0) plano -= 1;
      if (dist > alcance * 0.85) {
        e.setMoveX(j, Math.sign(d));
        if (dist < 230 && plano === 0 && f % 6 === 0 && Math.random() < 0.12) {
          especial(e, j, eu, Math.random() < 0.6 ? 0 : 2);
          plano = 40;
        }
        return;
      }
      e.setMoveX(j, Math.sign(d) !== eu.facing ? Math.sign(d) : 0);
      if (plano > 0) return;
      if (v.bloq && dist < 48) {
        e.triggerAction(j, 'throw');
        plano = 34;
      } else {
        if (seq % 4 === 3) especial(e, j, eu, 1);
        else e.triggerAction(j, 'attack');
        seq += 1;
        // Aperta no ritmo do lutador, como quem já o conhece (17 quadros no ritmo comum)
        plano = seq % 4 === 3 ? 20 : Math.ceil(attackStyleOf(eu.characterId).steps[0].cooldown * 60);
      }
    };
  },
  /** Isca: ronda fora do alcance, espera a CPU errar e só então pune. É como gente vence CPU boba. */
  isca: ({ atraso = 13 } = {}) => {
    const ver = comAtraso(atraso);
    let punir = 0;
    let seq = 0;
    return (e, f, j, eu) => {
      const n = maisPerto(e, eu);
      const v = ver(n);
      if (!n || !v) return e.setMoveX(j, 0);
      const d = n.x - eu.x;
      const dist = Math.abs(d);
      if (batendo(v.st) && v.atingiu && dist < 190 && punir <= 0 && eu.hitstunFrames <= 0) { punir = 55; seq = 0; }
      punir -= 1;
      if (punir > 0) {
        e.setMoveX(j, dist > 52 || Math.sign(d) !== eu.facing ? Math.sign(d) : 0);
        if (dist < 78 && f % 6 === 0) e.triggerAction(j, seq++ > 6 ? 'special2' : 'attack');
        return;
      }
      const longe = CHARACTERS_DB[n.characterId].attackRange + 42;
      const parede = Math.abs(eu.x) > 300 && Math.sign(eu.x) === -Math.sign(d);
      if (parede && dist < longe) { if (f % 20 === 0) { e.setMoveX(j, Math.sign(d)); e.triggerAction(j, 'dash'); } return; }
      e.setMoveX(j, dist < longe ? -Math.sign(d) : dist > longe + 40 ? Math.sign(d) : 0);
    };
  },
  /** Repete o mesmo truque: anda para trás e solta o 1º especial assim que recarrega */
  repetidor: () => (e, f, j, eu) => {
    const n = maisPerto(e, eu);
    const d = n ? n.x - eu.x : 0;
    if (eu.specialCooldowns[0] <= 0 && n) {
      e.setMoveX(j, Math.sign(d) !== eu.facing ? Math.sign(d) : 0);
      if (Math.sign(d) === eu.facing) e.triggerAction(j, 'special1');
    } else {
      e.setMoveX(j, n ? -Math.sign(d) : 0);
      if (f % 55 === 0) e.triggerAction(j, 'dash');
    }
  },
  /** Não faz nada */
  parado: () => () => {},
};

/** Joga uma luta até o fim e mede o que aconteceu, dos dois lados. */
export function jogar({ robo = 'bom', opcoes, semente = 1, maxSeg = 180, nivel = 0, aoQuadro, carta, ...config }) {
  semear(semente);
  if (nivel) saveManager.getSave().campaign.xp[config.p1Id] = 1 + (nivel - 1) * 100 + 50 * nivel * (nivel - 1);
  const e = criarLuta(config);
  const agir = typeof robo === 'function' ? robo : ROBOS[robo](opcoes);
  const m = {
    danoFeito: 0, danoLevado: 0, golpesCpu: 0, acertosCpu: 0, especiaisCpu: 0, defesasCpu: 0,
    dashCpu: 0, agarraoCpu: 0, pulosCpu: 0, ocioCpu: 0, quadros: 0, rounds: 0,
  };
  let hpEu = e.p1.hp;
  const antes = new Map();
  let abriu = null;
  for (let f = 0; f < maxSeg * 60; f++) {
    if (e.stageManager.pendingStageUpgrade) e.applyHordeUpgrade((carta?.(e.offers, e) ?? e.offers[Math.floor(Math.random() * e.offers.length)]).id);
    agir(e, f, 'p1', e.p1);
    e.fixedUpdate(PASSO);
    aoQuadro?.(e, f);
    if (e.p1.hp < hpEu) m.danoLevado += hpEu - e.p1.hp;
    hpEu = e.p1.hp;
    for (const cpu of e.enemies) {
      const a = antes.get(cpu.uid) ?? { hp: cpu.hp, st: 'idle', fr: 0 };
      if (cpu.hp < a.hp) m.danoFeito += a.hp - cpu.hp;
      const novo = cpu.state !== a.st || cpu.frameIndex < a.fr;
      if (novo && cpu.state !== 'death') {
        if (cpu.throwStartupFrames > 0) m.agarraoCpu += 1;
        else if (batendo(cpu.state)) {
          m.golpesCpu += 1;
          if (cpu.state.startsWith('special')) m.especiaisCpu += 1;
          abriu = e.p1.hp;
        } else if (cpu.state === 'block' && a.st !== 'block') m.defesasCpu += 1;
        else if (cpu.state === 'dash') m.dashCpu += 1;
        else if (cpu.state === 'jump' && a.st !== 'hit' && a.st !== 'jump') m.pulosCpu += 1;
      }
      if (abriu !== null && e.p1.hp < abriu) { m.acertosCpu += 1; abriu = null; }
      if (cpu.state === 'idle') m.ocioCpu += 1;
      antes.set(cpu.uid, { hp: cpu.hp, st: cpu.state, fr: cpu.frameIndex });
    }
    m.quadros += 1;
    if (e.outcome) break;
  }
  return {
    ...m,
    fim: Boolean(e.outcome),
    venceu: Boolean(e.outcome?.victory),
    seg: m.quadros / 60,
    vida: Math.max(0, e.p1.hp) / e.p1.maxHp,
    combo: e.p1MaxCombo,
    placar: [e.p1RoundWins, e.p2RoundWins],
    onda: e.stageManager.waveIndex + 1,
    motor: e,
  };
}

export const media = (lista, campo) =>
  lista.reduce((t, r) => t + Number(typeof campo === 'function' ? campo(r) : r[campo]), 0) / Math.max(1, lista.length);
