/** O progresso do jogador: guardar, restaurar e sobreviver a arquivo estragado. */
import { saveManager } from '/src/engine/saveManager.ts';

const CHAVE = 'grimm_mara_save_v2';
/** Outra cópia do módulo, como se o jogo tivesse sido fechado e aberto. */
let n = 0;
const reabrir = async () => (await import(/* @vite-ignore */ `/src/engine/saveManager.ts?teste=${n++}`)).saveManager;
const progresso = (s) => {
  s.campaign.xp.curupira = 1234;
  s.campaign.selected = 3;
};
/** Todas as chaves que o jogo gravou, para achar a principal sem adivinhar */
const principal = () => Object.keys(localStorage).find((k) => k.startsWith(CHAVE) && !/backup|before/.test(k)) ?? CHAVE;

const campanha = (ok, m) => {
  const { cleared, chests, selected } = m.getSave().campaign;
  ok(String(cleared) === 'true,true,true,false,false,false,false' && chests === 1 && selected === 2, 'mapa mudou');
  ok(m.getTotalStars() === 7, `${m.getTotalStars()} estrelas`);
  ok(m.getHordeXp('curupira') === 900 && m.getHordeXp('musg') === 160, 'XP mudou');
};
/** Um save de verdade de cada versão, com o que ela já tinha. Ao lançar uma nova, acrescente o dela. */
const VERSOES = {
  '2026-12-14-v1': () => {},
  '2026-12-23-v2-sem-campanha': (ok, m) => ok(m.getSave().totalParries === 1, 'contadores mudaram'),
  '2026-12-24-itch-y8': (ok, m) => { campanha(ok, m); ok(m.getSkillPoints('curupira') > 0, 'não ganhou os pontos dos níveis que já tinha'); },
  '2026-12-25-equipe': campanha,
  '2026-12-25-evolucao': (ok, m) => { campanha(ok, m); ok(String(m.getSkillRanks('curupira')) === '1,2,0,0', `evoluções: ${m.getSkillRanks('curupira')}`); },
  '2026-12-25-infinita': (ok, m) => { campanha(ok, m); ok(m.getSave().campaign.endless.bestWave === 14, 'recorde da infinita mudou'); },
};

export default {
  'código de backup devolve o mesmo progresso'(ok) {
    progresso(saveManager.getSave());
    const codigo = saveManager.exportBackup();
    saveManager.getSave().campaign.xp.curupira = 1;
    const r = saveManager.importBackup(codigo);
    ok(r.ok, `recusou: ${r.error}`);
    ok(saveManager.getSave().campaign.xp.curupira === 1234, 'XP não voltou');
    ok(saveManager.importBackup(codigo.replace(/(.{40})/g, '$1\n')).ok, 'não aceitou o código com quebras de linha');
  },
  'código ruim é recusado sem mexer no progresso'(ok) {
    progresso(saveManager.getSave());
    const codigo = saveManager.exportBackup();
    const casos = {
      invalid: ['', 'oi', 'GRIMMMARA', 'OUTRO.2.abc.def'],
      damaged: [codigo.slice(0, -9), codigo.slice(0, 60) + 'x' + codigo.slice(61)],
      newer: [codigo.replace('.2.', '.9.')],
    };
    for (const [erro, lista] of Object.entries(casos)) for (const c of lista) {
      const r = saveManager.importBackup(c);
      ok(!r.ok && r.error === erro, `"${c.slice(0, 24)}" devolveu ${JSON.stringify(r)}, esperado ${erro}`);
    }
    ok(saveManager.getSave().campaign.xp.curupira === 1234, 'progresso mudou');
  },
  async 'progresso continua depois de fechar e abrir'(ok) {
    progresso(saveManager.getSave());
    saveManager.importBackup(saveManager.exportBackup());
    ok((await reabrir()).getSave().campaign.xp.curupira === 1234, 'XP se perdeu');
  },
  async 'save estragado recupera a cópia boa'(ok) {
    progresso(saveManager.getSave());
    saveManager.importBackup(saveManager.exportBackup());
    await reabrir(); // abrir com save bom guarda a cópia
    const k = principal();
    localStorage.setItem(k, localStorage.getItem(k).slice(0, 80));
    ok((await reabrir()).getSave().campaign.xp.curupira === 1234, 'não recuperou');
  },
  async 'save de toda versão lançada abre com o progresso inteiro'(ok) {
    for (const [arquivo, conferir] of Object.entries(VERSOES)) {
      const { chave, texto } = await (await fetch(`/tests/fixtures/saves/${arquivo}.json`)).json();
      localStorage.clear();
      localStorage.setItem(chave, texto);
      const m = await reabrir();
      const s = m.getSave();
      ok(m.getProblem() === null, `${arquivo}: avisou ${m.getProblem()}`);
      ok(s.hordeHighScore === 4321 && s.totalFightWins === 1 && s.characterStats.soul_reaper.bestCombo === 27, `${arquivo}: recordes mudaram`);
      ok(s.preferences.bgmVolume === 0.4 && s.preferences.tutorialCompleted, `${arquivo}: ajustes mudaram`);
      conferir((c, msg) => ok(c, `${arquivo}: ${msg}`), m);
      // Gravar e abrir de novo não pode perder nada
      const antes = JSON.stringify({ ...s, rev: 0 });
      ok(JSON.stringify({ ...(await reabrir()).getSave(), rev: 0 }) === antes, `${arquivo}: mudou ao gravar e abrir`);
    }
  },
  async 'versão antiga do jogo não apaga progresso de versão mais nova'(ok) {
    const novo = JSON.stringify({ version: 3, rev: 9, segredo: 'x' });
    localStorage.clear();
    localStorage.setItem(CHAVE, novo);
    const m = await reabrir();
    ok(m.getProblem() === 'newer', `aviso: ${m.getProblem()}`);
    m.addHordeXp('curupira', 50);
    m.recordParry(); m.flush();
    ok(localStorage.getItem(CHAVE) === novo, 'gravou por cima');
  },
  async 'save ilegível e sem cópia fica guardado e avisa'(ok) {
    localStorage.clear();
    localStorage.setItem(CHAVE, '{"version":2,"camp');
    const m = await reabrir();
    ok(m.getProblem() === 'damaged', `aviso: ${m.getProblem()}`);
    m.addHordeXp('curupira', 50);
    ok(localStorage.getItem(`${CHAVE}_damaged`) === '{"version":2,"camp', 'jogou fora o arquivo com defeito');
  },
  async 'avisa quando não consegue gravar'(ok) {
    localStorage.clear();
    const m = await reabrir();
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('cheio'); };
    try { m.addHordeXp('curupira', 50); } finally { Storage.prototype.setItem = original; }
    ok(m.getProblem() === 'full', `aviso: ${m.getProblem()}`);
    m.addHordeXp('curupira', 50);
    ok(m.getProblem() === null, 'continuou avisando depois de gravar');
  },
  async 'contadores do meio da luta gravam juntos, e na hora se o app sair da tela'(ok) {
    localStorage.clear();
    const m = await reabrir();
    let gravou = 0;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (...a) { if (a[0] === CHAVE) gravou++; return original.apply(this, a); };
    try {
      for (let i = 2; i < 30; i++) { m.recordCombo('curupira', i); m.recordParry(); }
      ok(gravou === 0, `gravou ${gravou} vezes no meio da luta`);
      window.dispatchEvent(new Event('pagehide'));
      ok(gravou === 1, `ao sair gravou ${gravou}`);
    } finally { Storage.prototype.setItem = original; }
    ok((await reabrir()).getSave().totalParries === 28, 'perdeu contagem');
  },
  async 'aplicativo: o progresso volta se o Android limpar o navegador interno'(ok) {
    const { openNativeSave } = await import('/src/platform/nativeSave.ts');
    const caixa = {};
    const app = { get: async ({ key }) => ({ value: caixa[key] ?? null }), set: async ({ key, value }) => { caixa[key] = value; } };
    const abrir = async (loja = async () => app) => { await openNativeSave(loja); return reabrir(); };
    try {
      localStorage.clear();
      // Quem já jogava: o save antigo passa para a cópia do aplicativo só de abrir
      localStorage.setItem(CHAVE, JSON.stringify({ version: 2, campaign: { xp: { curupira: 500 } } }));
      let m = await abrir();
      ok(JSON.parse(caixa[CHAVE] ?? '{}').campaign?.xp.curupira === 500, 'não copiou o save que já existia');
      m.addHordeXp('curupira', 100);
      const velho = localStorage.getItem(CHAVE);
      m.addHordeXp('curupira', 100);
      localStorage.clear();
      ok((await abrir()).getHordeXp('curupira') === 700, 'limpou o navegador e perdeu');
      localStorage.setItem(CHAVE, velho);
      ok((await abrir()).getHordeXp('curupira') === 700, 'ficou com a cópia atrasada');
      localStorage.setItem(CHAVE, velho.slice(0, 50));
      m = await abrir();
      ok(m.getHordeXp('curupira') === 700, 'save com defeito não recuperou');
      // Restaurar um código antigo vale mesmo com número de gravação menor
      const codigo = m.exportBackup();
      m.addHordeXp('curupira', 1000);
      m.importBackup(codigo);
      ok((await abrir()).getHordeXp('curupira') === 700, 'a cópia do aplicativo desfez o RESTAURAR');
      // Leitura com erro: o jogo abre e não grava por cima do que não leu
      const guardado = caixa[CHAVE];
      localStorage.clear();
      m = await abrir(async () => ({ ...app, get: async () => { throw new Error('falhou'); } }));
      m.addHordeXp('curupira', 5);
      ok(caixa[CHAVE] === guardado, 'gravou por cima sem ter lido');
      ok((await abrir()).getHordeXp('curupira') === 700, 'não voltou depois do erro');
    } finally {
      await openNativeSave(async () => { throw new Error('fora do app'); });
    }
  },
};
