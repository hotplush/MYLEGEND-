/** Cada especial sai, causa dano e só acerta onde aparece. */
import { ELENCO } from '../lib/robos.js';
import { medirGolpe } from '../lib/golpes.js';

const CHAO = 304;
/** Pixels que o desenho pode ficar longe do corpo de quem levou dano */
const FOLGA = 14;
const testes = {};
for (const id of [...ELENCO, 'reaper_boss']) {
  testes[`${id}: especiais acertam onde aparecem`] = (ok) => {
    for (const i of [0, 1, 2]) {
      let dano = 0;
      for (const d of [-120, -80, -45, 30, 60, 90, 120, 150, 180, 220, 260, 300]) {
        const m = medirGolpe(id, i, d, CHAO);
        dano += m.dano;
        ok(m.falta <= FOLGA, `SP${i + 1} a ${d}: dano a ${m.falta} px do desenho`);
      }
      ok(dano > 0, `SP${i + 1} não causou dano em nenhuma distância`);
    }
  };
}
for (const id of ['soul_reaper', 'musg', 'curupira', 'cuca']) {
  testes[`${id}: golpes evoluídos também acertam onde aparecem`] = (ok) => {
    for (const i of [0, 1, 2]) for (const d of [-120, -45, 60, 120, 180, 260]) {
      const m = medirGolpe(id, i, d, CHAO, 'fight', 3);
      ok(m.falta <= FOLGA, `SP${i + 1} a ${d}: dano a ${m.falta} px do desenho`);
    }
  };
}
export default testes;
