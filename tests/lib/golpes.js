/** Mede, para cada especial e distância, se o desenho do golpe cobre o corpo de quem levou dano. */
import { evolveMoves } from '/src/data/skillEvolution.ts';
import { CHARACTERS_DB, criarLuta, PASSO, semear } from './robos.js';

const LARG = 640;
const ALT = 360;
let tela = null;

/** Quanto do corpo do alvo o efeito desenhado cobre neste quadro, e quanto falta para encostar. */
function cobertura(e, alvo, chao) {
  tela ??= Object.assign(document.createElement('canvas'), { width: LARG, height: ALT }).getContext('2d', { willReadFrequently: true });
  const v = e.vfx;
  // Só o efeito do golpe conta (explosão tem tamanho próprio): faísca de acerto e número aparecem depois do dano
  const guarda = { floats: v.floats, hitsparks: v.hitsparks, particles: v.particles, lootDrops: v.lootDrops };
  Object.assign(v, { floats: [], hitsparks: v.hitsparks.filter((h) => h.size), particles: [], lootDrops: [] });
  tela.clearRect(0, 0, LARG, ALT);
  v.render(tela, Math.round(alvo.x));
  Object.assign(v, guarda);
  const altura = 62;
  const d = tela.getImageData(LARG / 2 - 18, Math.max(0, Math.round(chao + alvo.y - altura)), 36, altura).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] > 60) n += 1;
  // Quantos pixels faltam, na horizontal, do desenho até a borda do corpo
  const y0 = Math.max(0, Math.round(chao + alvo.y - altura));
  const faixa = tela.getImageData(0, y0, LARG, altura).data;
  let falta = LARG;
  for (let x = 0; x < LARG; x++) {
    const dx = Math.max(0, Math.abs(x - LARG / 2) - 18);
    if (dx >= falta) continue;
    for (let y = 0; y < altura; y += 2) if (faixa[(y * LARG + x) * 4 + 3] > 60) { falta = dx; break; }
  }
  return { cob: n / (d.length / 4), falta };
}

export function medirGolpe(id, idx, dist, chao, modo = 'fight', evolucao = 0) {
  semear(11);
  const e = criarLuta({ mode: modo, p1Id: id, p2Id: 'soul_reaper' });
  if (modo === 'fight') e.fightRoundPhase = 'fighting';
  if (evolucao) e.p1.moves = evolveMoves(id, [evolucao, evolucao, evolucao, evolucao]);
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  const alvo = e.enemies[0];
  e.p1.x = dist >= 0 ? -100 : 100;
  e.p1.facing = 1;
  e.p1.energy = 100;
  alvo.x = e.p1.x + dist;
  alvo.maxHp = alvo.hp = alvo.trailHp = 1e6;
  e.triggerAction('p1', `special${idx + 1}`);
  const filme = [];
  let hp = alvo.hp;
  for (let f = 0; f < 150; f++) {
    e.fixedUpdate(PASSO);
    e.allies = e.allies.filter((a) => !a.isSummon);
    filme.push({ f, ...cobertura(e, alvo, chao), dano: hp - alvo.hp, estado: e.p1.state, gap: Math.round(alvo.x - e.p1.x) });
    hp = alvo.hp;
  }
  const acertos = filme.filter((q) => q.dano > 40); // abaixo disso é queimadura ou veneno
  const perto = (q) => filme.slice(Math.max(0, q.f - 2), q.f + 3);
  // Investida com o corpo: quem acerta é o próprio lutador, que não entra nesta medida
  const deLonge = acertos.filter((q) => Math.abs(q.gap) >= 75);
  return {
    acertos: acertos.length,
    /** Maior distância entre o desenho e o corpo de quem levou dano (0 = encostou) */
    falta: Math.max(0, ...deLonge.map((q) => Math.min(...perto(q).map((x) => x.falta)))),
    menorCob: acertos.length ? +Math.min(...acertos.map((q) => Math.max(...perto(q).map((x) => x.cob)))).toFixed(2) : null,
    /** Quadros com o desenho bem em cima do alvo */
    coberto: filme.filter((q) => q.cob > 0.25).length,
    dano: acertos.reduce((s, q) => s + q.dano, 0),
  };
}

export { CHARACTERS_DB };
