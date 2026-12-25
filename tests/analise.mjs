/**
 * Análise de equilíbrio: robôs de vários estilos enfrentam a CPU. Não aprova nem reprova, só mede.
 *   npm run analise            (tudo)      npm run analise -- duelo | horda | arcade
 */
import { abrir, naArena } from './lib/navegador.mjs';

const quais = process.argv.slice(2);
const quer = (n) => quais.length === 0 || quais.includes(n);
const { url, pagina, fechar } = await abrir();
const tarefas = [];
const DIFS = ['normal', 'hard', 'insane'];

if (quer('duelo')) {
  for (const dif of DIFS) {
    tarefas.push(async () => {
      const p = await pagina();
      const r = await naArena(p, url, async (dif) => {
        const { jogar, media, ELENCO } = window.R;
        const saida = {};
        for (const robo of ['apertador', 'agarrador', 'pulador', 'distante', 'tartaruga', 'repetidor', 'isca', 'bom']) {
          const l = [];
          for (const [i, p1Id] of ELENCO.entries())
            for (const [k, p2Id] of ELENCO.entries()) l.push(jogar({ robo, p1Id, p2Id, difficulty: dif, semente: 31 + i * 7 + k * 113 }));
          const v = (c) => +media(l, c).toFixed(2);
          saida[`${dif} ${robo}`] = {
            'jogador vence %': Math.round(100 * v('venceu')),
            'seg': Math.round(v('seg')),
            'dano feito/levado': +(media(l, 'danoFeito') / Math.max(1, media(l, 'danoLevado'))).toFixed(2),
            'CPU acerta %': Math.round((100 * media(l, 'acertosCpu')) / media(l, 'golpesCpu')),
            'golpes/min': Math.round((60 * media(l, 'golpesCpu')) / media(l, 'seg')),
            'esp.': v('especiaisCpu'), 'defesa': v('defesasCpu'), 'dash': v('dashCpu'), 'agarrão': v('agarraoCpu'), 'pulo': v('pulosCpu'),
            'parada %': Math.round((100 * media(l, 'ocioCpu')) / media(l, 'quadros')),
          };
        }
        return saida;
      }, dif);
      console.log(`\n== 1x1 / Arcade · ${dif} (25 lutas por linha)`); console.table(r); if (p.erros.length) console.log(p.erros);
    });
  }
}
if (quer('horda')) {
  for (const dif of DIFS) {
    tarefas.push(async () => {
      const p = await pagina();
      const r = await naArena(p, url, async (dif) => {
        const { jogar, media, saveManager } = window.R;
        const saida = {};
        for (let b = 0; b < 7; b++) for (const robo of ['apertador', 'bom']) {
          saveManager.getSave().campaign.selected = b;
          const l = [];
          for (const p1Id of ['curupira', 'soul_reaper', 'musg', 'cuca']) for (const semente of [5, 77, 901, 4242]) l.push(jogar({ mode: 'horde', robo, p1Id, difficulty: dif, semente, maxSeg: 240, nivel: Math.min(10, 1 + b + { normal: 0, hard: 2, insane: 4 }[dif]) }));
          saida[`${dif} bioma ${b + 1} ${robo}`] = {
            'vence %': Math.round(100 * media(l, 'venceu')), 'vida no fim %': Math.round(100 * media(l, 'vida')), 'dano levado': Math.round(media(l, 'danoLevado')),
            'onda': +media(l, 'onda').toFixed(1), 'seg': Math.round(media(l, 'seg')), 'combo': Math.round(media(l, 'combo')), 'terminou %': Math.round(100 * media(l, 'fim')),
          };
        }
        return saida;
      }, dif);
      console.log(`\n== Horda · ${dif} (16 partidas por linha)`); console.table(r); if (p.erros.length) console.log(p.erros);
    });
  }
}
const t0 = Date.now();
const fim = await Promise.allSettled(tarefas.map((t) => t()));
fim.forEach((r) => r.reason && console.error(r.reason));
console.log(`(${Math.round((Date.now() - t0) / 1000)} s)`);
await fechar();
