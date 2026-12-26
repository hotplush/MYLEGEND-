/** O rival do 1x1 não pode ser bobo nem impossível. Faixas largas: servem para pegar estrago, não para afinar. */
import { ELENCO, jogar, media } from '../lib/robos.js';

function lutas(robo, difficulty, n = 15) {
  return Array.from({ length: n }, (_, i) => jogar({ robo, difficulty, p1Id: ELENCO[i % 5], p2Id: ELENCO[(i * 2 + 1 + Math.floor(i / 5)) % 5], semente: 31 + i * 37, maxSeg: 240 }));
}
export default {
  'apertar botão sem pensar não ganha no Normal'(ok) {
    const l = lutas('apertador', 'normal');
    ok(media(l, 'venceu') <= 0.3, `ganhou ${Math.round(100 * media(l, 'venceu'))}%`);
  },
  'quem joga bem ganha no Normal, mas não sempre'(ok) {
    const v = media(lutas('bom', 'normal', 20), 'venceu');
    ok(v >= 0.3 && v <= 0.95, `ganhou ${Math.round(100 * v)}%`);
  },
  'Insano é mais difícil que o Normal'(ok) {
    const [n, i] = ['normal', 'insane'].map((d) => media(lutas('bom', d, 15), 'vida'));
    ok(i <= n, `vida no fim: Normal ${n.toFixed(2)}, Insano ${i.toFixed(2)}`);
  },
  'o rival defende, esquiva, usa especial e fica pouco parado'(ok) {
    const l = lutas('bom', 'hard', 10);
    for (const c of ['defesasCpu', 'dashCpu', 'especiaisCpu']) ok(media(l, c) > 1, `${c}: ${media(l, c)}`);
    const parada = media(l, 'ocioCpu') / media(l, 'quadros');
    ok(parada < 0.3, `parado ${Math.round(100 * parada)}% do tempo`);
  },
};
