/**
 * Prova de que uma arrumação no código NÃO mudou a luta.   npm run prova            contra o último commit
 *                                                         npm run prova -- 4f87058  contra outra versão
 * Joga as mesmas 34 partidas (mesma semente, mesmos botões) nas duas versões e compara, quadro a quadro,
 * os lutadores, o placar, o resultado e o desenho. Serve para dividir arquivos; mudou a luta de propósito, vai acusar.
 */
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = resolve(fileURLToPath(new URL('..', import.meta.url)));
const versao = process.argv[2] ?? 'HEAD';

const E = ['curupira', 'musg', 'soul_reaper', 'cuca'];
const parceiro = (characterId, team = 'p1') => ({ characterId, team, palette: 'original' });
/** `desenha`: compara a tela a cada tantos quadros. `fim`: aos 60% do tempo, um lado cai. */
const casos = E.flatMap((p1Id, i) => {
  const [a, b, c] = [1, 2, 3].map((n) => E[(i + n) % 4]);
  return [
    [`1x1 ${p1Id}`, { c: { mode: 'fight', p1Id, p2Id: a, difficulty: 'hard', fightTheme: ['gothic_oasis', 'crimson_citadel', 'sunset_abyss', 'gothic_castle'][i] }, desenha: 97 }],
    [`2x2 ${p1Id}`, { c: { mode: 'fight', p1Id, p2Id: b, squad: [parceiro(c), parceiro(a, 'p2')] } }],
    [`boss rush ${p1Id}`, { c: { mode: 'boss_rush', p1Id }, desenha: i === 0 ? 131 : 0 }],
    [`treino ${p1Id}`, { c: { mode: 'training', p1Id, p2Id: a }, seg: 10 }],
    [`infinita ${p1Id}`, { c: { mode: 'horde', endless: true, p1Id }, seg: 40, fim: i % 2 ? 'perde' : 'vence' }],
  ];
});
for (let bioma = 0; bioma < 7; bioma++) {
  for (const fim of ['vence', 'perde']) {
    const squad = bioma % 2 && fim === 'perde' ? [parceiro(E[(bioma + 1) % 4])] : undefined;
    const c = { mode: 'horde', p1Id: E[bioma % 4], difficulty: ['normal', 'hard', 'insane'][bioma % 3], squad };
    casos.push([`bioma ${bioma + 1} ${fim}`, { bioma, fim, c, desenha: fim === 'vence' ? 113 : 0 }]);
  }
}

/** Roda dentro da página. */
async function jogar(caso) {
  const { criarLuta, PASSO, saveManager } = window.R;
  window.SAVE ??= saveManager.exportBackup();
  const dado = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
  const soma = (t) => { let n = 7; for (let i = 0; i < t.length; i++) n = (n * 31 + t.charCodeAt(i)) >>> 0; return n; };
  const relogios = [performance.now.bind(performance), Date.now];

  const partida = ({ c, bioma, fim, desenha, seg = 30 }) => {
    let relogio = 0;
    performance.now = () => relogio;
    Date.now = () => 1.7e12 + relogio;
    Math.random = dado(77);
    const mao = dado(99);
    saveManager.importBackup(window.SAVE);
    const { campaign } = saveManager.getSave();
    if (bioma !== undefined) campaign.selected = bioma;
    campaign.xp[c.p1Id] = 900;

    const lutadores = [], placar = [], desenhos = [], fins = [];
    const e = criarLuta({ ...c, seed: 4242, onSnapshot: (s) => { placar.push(soma(JSON.stringify(s))); if (s.outcome) fins.push(JSON.stringify(s.outcome)); } });
    const derrubar = (quem) => { for (const a of quem) if (a.state !== 'death') { a.hp = 0; e.handleActorDeath(a, 60); } };
    const jogada = () => {
      const alvo = e.enemies.find((x) => x.state !== 'death');
      e.setMoveX('p1', alvo && mao() < 0.8 ? Math.sign(alvo.x - e.p1.x) : 0);
      const k = mao();
      if (k < 0.45) e.triggerAction('p1', 'attack');
      else if (k < 0.62) e.setAttackHold('p1', k < 0.55);
      else if (k < 0.7) e.triggerAction('p1', 'jump');
      else if (k < 0.78) e.triggerAction('p1', 'dash');
      else if (k < 0.82) e.triggerAction('p1', 'throw');
      else if (k < 0.92) e.setBlockHold('p1', k < 0.87);
      else e.triggerAction('p1', `special${1 + Math.floor(mao() * 3)}`);
    };
    for (let f = 0; f < seg * 60 + 600 && !e.outcome; f++) {
      if (e.stageManager.pendingStageUpgrade && e.offers.length) e.applyHordeUpgrade(e.offers[Math.floor(mao() * e.offers.length)].id);
      if (f % 5 === 0) jogada();
      if (f < 900 && c.mode === 'horde') e.p1.hp = Math.max(e.p1.hp, 200);
      if (fim && f > seg * 36 && f % 20 === 0) derrubar(fim === 'vence' ? e.enemies : [e.p1, ...e.allies]);
      relogio += 1000 / 60;
      e.fixedUpdate(PASSO);
      if (desenha && f % desenha === 0) {
        e.renderFrame();
        const g = e.canvas.getContext('2d').getImageData(0, 0, e.canvas.width, e.canvas.height).data;
        let n = 7;
        for (let i = 0; i < g.length; i += 4) n = (Math.imul(n, 31) + ((g[i] << 16) | (g[i + 1] << 8) | g[i + 2])) >>> 0;
        desenhos.push(n);
      }
      const campos = (a) => Object.entries(a).filter(([k]) => k !== 'activeDashRush' && k !== 'swing').sort(([m], [n]) => (m < n ? -1 : 1));
      lutadores.push(soma(JSON.stringify([e.p1, ...e.allies, ...e.enemies].map(campos))));
    }
    // Tela de resultado com e sem recorde, com e sem estrela
    if (c.mode === 'horde') {
      for (const [venceu, pontos, vida, combo] of [[true, 90000, 0.8, 4], [true, 95000, 0.2, 40], [false, 100, 0, 3], [true, 80000, 1, 50]]) {
        e.matchSeconds -= 3;
        e.p1.hp = e.p1.maxHp * vida;
        e.p1MaxCombo = combo;
        e.hordeKillXp += 400;
        fins.push(JSON.stringify(e.hordeOutcomeInfo(venceu, pontos)));
      }
    }
    fins.push(JSON.stringify(saveManager.getSave().campaign));
    [performance.now, Date.now] = relogios;
    return { lutadores, placar, desenhos, resultado: fins };
  };

  // Com desenho, a primeira vez só serve para as imagens carregarem
  if (caso.desenha) {
    partida(caso);
    for (let t = 0; t < 100 && window.IMAGENS.some((im) => im.src && !im.complete); t++) await new Promise((r) => setTimeout(r, 50));
    await new Promise((r) => setTimeout(r, 100));
  }
  return partida(caso);
}

async function rodar(raiz) {
  const { abrir, naArena } = await import(pathToFileURL(join(raiz, 'tests/lib/navegador.mjs')).href);
  const { url, pagina, fechar } = await abrir(raiz);
  const tudo = {};
  // A divisão entre as páginas é fixa: o desenho guarda coisas de uma partida para a outra
  await Promise.all([0, 1, 2, 3].map(async (vez) => {
    const p = await pagina();
    await p.addInitScript(() => {
      window.IMAGENS = [];
      const Original = window.Image;
      window.Image = function (...a) { const im = new Original(...a); window.IMAGENS.push(im); return im; };
      window.Image.prototype = Original.prototype;
    });
    for (const [nome, caso] of casos.filter((_, i) => i % 4 === vez)) tudo[nome] = await naArena(p, url, jogar, caso);
  }));
  await fechar();
  return tudo;
}

const antiga = mkdtempSync(join(tmpdir(), 'prova-'));
let ruins = 0, quadros = 0, telas = 0;
try {
  execSync(`git archive "${versao}" | tar -x -C "${antiga}"`, { cwd: AQUI, stdio: ['ignore', 'ignore', 'inherit'] });
  symlinkSync(join(AQUI, 'node_modules'), join(antiga, 'node_modules'));
  const antes = await rodar(antiga);
  const depois = await rodar(AQUI);
  for (const [nome] of casos) {
    quadros += antes[nome].lutadores.length;
    telas += antes[nome].desenhos.length;
    for (const [parte, a] of Object.entries(antes[nome])) {
      const b = depois[nome][parte];
      const i = a.findIndex((v, n) => v !== b[n]);
      if (i < 0 && a.length === b.length) continue;
      ruins++;
      console.log(`✗ ${nome}: ${parte} mudou no nº ${i < 0 ? a.length : i}${parte === 'resultado' ? `\n    antes  ${a[i]}\n    depois ${b[i]}` : ''}`);
    }
  }
} finally {
  rmSync(antiga, { recursive: true, force: true });
}
console.log(`${casos.length} partidas, ${quadros} quadros e ${telas} desenhos contra ${versao}: ${ruins ? `${ruins} diferenças` : 'tudo igual'}`);
process.exit(ruins ? 1 : 0);
