/** A luta tem sorteio próprio: a mesma semente e os mesmos comandos dão sempre a mesma luta. Roda dentro da página. */
import { criarLuta, PASSO } from '../lib/robos.js';
import { saveManager } from '/src/engine/saveManager.ts';

const MODOS = {
  '1x1': { mode: 'fight', difficulty: 'hard', p1Id: 'cuca', p2Id: 'soul_reaper', fightTheme: 'gothic_oasis' },
  'dupla 2x2': { mode: 'fight', p1Id: 'musg', p2Id: 'curupira', squad: [{ characterId: 'cuca', team: 'p1' }, { characterId: 'soul_reaper', team: 'p2' }] },
  'Horda em 2': { mode: 'horde', p1Id: 'curupira', squad: [{ characterId: 'musg', team: 'p1' }] },
  'Horda Infinita': { mode: 'horde', endless: true, p1Id: 'soul_reaper' },
  'Boss Rush': { mode: 'boss_rush', p1Id: 'cuca' },
};
const dado = (semente) => { let s = semente; return () => (s = (s * 48271) % 2147483647) / 2147483647; };

/** Joga com comandos sempre iguais e resume cada quadro num número só. `fora` é a semente do que não é a luta. */
function gravar(config, { seed = 5, fora = 1, desenhar = 0, seg = 40, leve = false } = {}) {
  const save = saveManager.exportBackup();
  Math.random = dado(fora);
  const e = criarLuta({ ...config, seed });
  if (leve) { e.setLowFxMode(true); e.setScreenShakeEnabled(false); }
  const mao = dado(99);
  const fita = [];
  for (let f = 0; f < seg * 60 && !e.outcome; f++) {
    if (e.stageManager.pendingStageUpgrade) e.applyHordeUpgrade(e.offers[Math.floor(mao() * e.offers.length)].id);
    if (f % 5 === 0) {
      const alvo = e.enemies.find((a) => a.state !== 'death');
      const r = mao();
      e.setMoveX('p1', alvo && r < 0.8 ? Math.sign(alvo.x - e.p1.x) : 0);
      const acao = mao();
      e.triggerAction('p1', acao < 0.6 ? 'attack' : acao < 0.7 ? 'jump' : acao < 0.8 ? 'dash' : `special${1 + Math.floor(mao() * 3)}`);
    }
    e.fixedUpdate(PASSO);
    if (desenhar && f % desenhar === 0) e.renderFrame();
    let n = 7;
    for (const a of [e.p1, ...e.allies, ...e.enemies]) for (const v of [a.x, a.y, a.hp, a.energy, a.frameIndex, a.state.length]) n = (n * 31 + Math.round(v * 1000)) % 4294967291;
    for (const d of e.vfx.lootDrops) n = (n * 31 + Math.round(d.x * 1000)) % 4294967291;
    fita.push(n);
  }
  saveManager.importBackup(save);
  return fita;
}
const separa = (a, b) => { const i = a.findIndex((n, k) => n !== b[k]); return i < 0 && a.length === b.length ? -1 : i < 0 ? a.length : i; };

export default {
  'desenhar todo quadro, metade ou nenhum dá a mesma luta'(ok) {
    // Desenhar aqui é lento: 11 s de luta bastam para erupção, itens e troca de golpes
    for (const nome of ['1x1', 'Horda em 2', 'Horda Infinita']) {
      const base = gravar(MODOS[nome], { seg: 11 });
      ok(base.length > 600, `${nome}: só ${base.length} quadros`);
      for (const desenhar of [1, 2]) {
        const q = separa(base, gravar(MODOS[nome], { desenhar, seg: 11 }));
        ok(q < 0, `${nome}, desenhando 1 a cada ${desenhar}: a luta muda no quadro ${q}`);
      }
    }
  },
  'a mesma semente repete a luta; outra semente dá outra'(ok) {
    for (const [nome, config] of Object.entries(MODOS)) {
      const base = gravar(config);
      const igual = separa(base, gravar(config, { fora: 12345 }));
      ok(igual < 0, `${nome}: com a mesma semente muda no quadro ${igual}`);
      ok(separa(base, gravar(config, { seed: 6 })) >= 0, `${nome}: outra semente deu a mesma luta`);
    }
  },
  'Modo Leve e tremor desligado não mudam a luta'(ok) {
    for (const [nome, config] of Object.entries(MODOS)) {
      const q = separa(gravar(config), gravar(config, { leve: true }));
      ok(q < 0, `${nome}: muda no quadro ${q}`);
    }
  },
  'sem semente escolhida, cada luta é diferente'(ok) {
    Math.random = dado(1);
    const [a, b] = [criarLuta({}), criarLuta({})];
    ok(Number.isInteger(a.seed) && a.seed !== b.seed, `sementes ${a.seed} e ${b.seed}`);
  },
};
