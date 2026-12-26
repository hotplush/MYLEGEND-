/** Modo desenvolvedor (2.7.2): tudo aberto para testar, sem encostar no progresso de verdade. */
import { saveManager as s } from '../lib/robos.js';

const CHAVE = 'grimm_mara_save_v2';
const gravado = () => JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];
/** Joga como alguém no começo: 1 bioma vencido e um pouco de XP. */
function comecar() {
  s.leaveDevMode();
  s.recordBiomeClear(0, { stars: [true, false, false], timeSec: 90, score: 10, difficulty: 'normal' });
  s.addHordeXp('curupira', 150);
}

export default {
  'abre tudo: lutadores, biomas, nível máximo e pontos para evoluir'(ok) {
    comecar();
    ok(!s.isDevMode() && !s.isFighterUnlocked('cuca'), 'já começou aberto');
    s.enterDevMode();
    ok(s.isDevMode(), 'não entrou');
    for (const id of LENDAS) {
      ok(s.isFighterUnlocked(id), `${id} fechado`);
      ok([0, 1, 2, 3].every((i) => s.getSkillLock(id, i) === 0) && s.getSkillPoints(id) > 0, `${id}: golpe fechado ou sem pontos`);
    }
    for (let i = 0; i < 7; i++) ok(s.isBiomeOpen(i), `bioma ${i + 1} fechado`);
    ok(s.isEndlessOpen() && s.isLote03Unlocked() && s.isPaletteUnlocked('nebula'), 'infinita, Boss Rush ou cores fechados');
    s.leaveDevMode();
  },
  'nada do que acontece no modo chega ao progresso de verdade'(ok) {
    comecar();
    const antes = JSON.stringify({ ...s.getSave(), rev: 0 });
    s.enterDevMode();
    s.addHordeXp('curupira', 999);
    s.evolveSkill('curupira', 0);
    s.recordArcadeClear('cuca');
    s.recordEndless(50, 99999);
    ok(!gravado().campaign.cleared[5] && gravado().campaign.endless.bestWave === 0, 'gravou por cima do progresso');
    const copia = s.exportBackup();
    s.leaveDevMode();
    ok(!s.isDevMode() && JSON.stringify({ ...s.getSave(), rev: 0 }) === antes, 'o progresso voltou diferente');
    ok(copia === s.exportBackup() || JSON.stringify(JSON.parse(atob(copia.split('.')[3])).campaign) === JSON.stringify(s.getSave().campaign), 'a CÓPIA DO PROGRESSO levou o save de teste');
  },
  'as configurações mudadas no modo continuam valendo depois'(ok) {
    comecar();
    s.enterDevMode();
    s.updatePreferences({ perfPanel: true, bgmVolume: 0.25 });
    s.leaveDevMode();
    ok(s.getSave().preferences.perfPanel && s.getSave().preferences.bgmVolume === 0.25 && gravado().preferences.perfPanel, 'perdeu as configurações');
  },
  'continua ligado ao reabrir o jogo, e restaurar uma cópia desliga'(ok) {
    comecar();
    const copia = s.exportBackup();
    s.enterDevMode();
    ok(localStorage.getItem('grimm_mara_dev') === '1', 'não lembraria ao reabrir');
    ok(s.importBackup(copia).ok && !s.isDevMode() && !s.isFighterUnlocked('cuca'), 'a cópia não entrou no progresso de verdade');
    ok(localStorage.getItem('grimm_mara_dev') === null, 'a marca ficou');
  },
};
