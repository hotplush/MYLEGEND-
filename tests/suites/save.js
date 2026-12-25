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
};
