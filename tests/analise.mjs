/**
 * Análise de equilíbrio: robôs de vários estilos enfrentam a CPU. Não aprova nem reprova, só mede.
 *   npm run analise            (tudo)      npm run analise -- duelo | horda | equipe | infinita | cartas
 */
import { abrir, naArena } from './lib/navegador.mjs';

const quais = process.argv.slice(2);
const quer = (n) => quais.length === 0 || quais.includes(n);
const { url, pagina, fechar } = await abrir();
const tarefas = [];
/** Páginas já carregadas, para reaproveitar em vez de abrir outra */
const livres = [];
const equipes = {};
const DIFS = (process.env.DIFS ?? 'normal,hard,insane').split(',');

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
if (quer('equipe')) {
  // De 1 a 4 lutadores, parceiros da CPU. Mostra se a dificuldade acompanha a equipe e se a luta continua fluida
  // Filtros: DIFS=normal BIOMAS=5,7 EQUIPES=1,4 NIVEL=10 EVOLUIR=3
  const NIVEL = +(process.env.NIVEL ?? 0);
  const EVOLUIR = +(process.env.EVOLUIR ?? 0);
  for (const dif of DIFS) for (const b of (process.env.BIOMAS ?? '1,4,5,7').split(',').map((x) => x - 1)) for (const n of (process.env.EQUIPES ?? '1,2,3,4').split(',').map(Number)) {
    tarefas.push(async () => {
      const p = livres.pop() ?? (await pagina());
      const r = await naArena(p, url, async ([dif, b, n, NIVEL, EVOLUIR]) => {
        const { jogar, media, saveManager } = window.R;
        const saida = {};
        const TODOS = ['curupira', 'musg', 'soul_reaper', 'cuca'];
        {
          const l = [];
          for (const [i, p1Id] of TODOS.entries()) for (const semente of [5, 77, 901]) {
            saveManager.getSave().campaign.selected = b;
            if (EVOLUIR) for (const id of TODOS) saveManager.getSave().campaign.skills[id] = [EVOLUIR, EVOLUIR, EVOLUIR, EVOLUIR];
            const squad = [1, 2, 3].slice(0, n - 1).map((k) => ({ characterId: TODOS[(i + k) % 4], palette: 'original', team: 'p1' }));
            const x = { parado: 0, chefe: 0, chefeTonto: 0, quedas: 0 };
            const cairam = new Set();
            const m = jogar({ mode: 'horde', p1Id, difficulty: dif, semente, maxSeg: 240, squad, nivel: NIVEL || Math.min(10, 1 + b + { normal: 0, hard: 2, insane: 4 }[dif]), aoQuadro: (e) => {
              if (e.hitstopFrames > 0) x.parado += 1;
              const c = e.enemies.find((q) => q.isBoss && q.state !== 'death');
              if (c) { x.chefe += 1; if (c.hitstunFrames > 0) x.chefeTonto += 1; }
              for (const h of e.heroes()) { if (h.state !== 'death') cairam.delete(h); else if (!cairam.has(h)) { cairam.add(h); x.quedas += 1; } }
            } });
            m.motor = null;
            l.push({ ...m, ...x });
          }
          saida[`${dif} bioma ${b + 1} · ${n}`] = {
            'vence %': Math.round(100 * media(l, 'venceu')), 'seg': Math.round(media(l, 'seg')), 'quedas': +media(l, 'quedas').toFixed(1),
            'vida P1 %': Math.round(100 * media(l, 'vida')), 'congelado %': Math.round((100 * media(l, 'parado')) / media(l, 'quadros')),
            'chefe preso %': Math.round((100 * media(l, 'chefeTonto')) / Math.max(1, media(l, 'chefe'))), 'terminou %': Math.round(100 * media(l, 'fim')),
          };
        }
        return saida;
      }, [dif, b, n, NIVEL, EVOLUIR]);
      Object.assign(equipes, r); if (p.erros.length) console.log(p.erros.splice(0));
      livres.push(p);
    });
  }
}
/** Horda Infinita: em que onda cada tipo de jogador cai. */
const infinitas = {};
if (quer('infinita')) {
  for (const dif of DIFS) for (const nivel of [1, 5, 10]) for (const robo of ['apertador', 'bom']) {
    tarefas.push(async () => {
      const p = livres.pop() ?? (await pagina());
      Object.assign(infinitas, await naArena(p, url, async ([dif, nivel, robo]) => {
        const { jogar, media } = window.R;
        const ondas = {};
        const l = [];
        for (const p1Id of ['curupira', 'soul_reaper', 'musg', 'cuca']) for (const semente of [5, 77, 901]) {
          const m = jogar({ mode: 'horde', endless: true, robo, p1Id, difficulty: dif, semente, nivel, maxSeg: 1500 });
          (ondas[p1Id] ??= []).push(m.onda);
          m.motor = null;
          l.push(m);
        }
        const o = l.map((m) => m.onda).sort((a, b) => a - b);
        return { [`${dif} nível ${String(nivel).padStart(2)} ${robo}`]: { 'pior': o[0], 'metade cai até': o[o.length >> 1], 'melhor': o.at(-1), 'min': +(media(l, 'seg') / 60).toFixed(1), 'seg/onda': Math.round(media(l, 'seg') / media(l, 'onda')), ...Object.fromEntries(Object.entries(ondas).map(([k, v]) => [k, v.join(' ')])) } };
      }, [dif, nivel, robo]));
      if (p.erros.length) console.log(p.erros.splice(0));
      livres.push(p);
    });
  }
}
/** Quanto vale cada bênção: onda média de quem sempre a escolhe quando ela aparece. */
if (quer('cartas')) {
  const ids = ['nenhuma', 'power_surge', 'swift_flow', 'vital_heart', 'fire_trail', 'ground_shock', 'cutting_wave', 'venom', 'chill', 'last_blast', 'thirst', 'riposte', 'sky_hunter', 'mercy', 'catalyst'];
  for (const id of ids) tarefas.push(async () => {
    const p = livres.pop() ?? (await pagina());
    Object.assign(infinitas, await naArena(p, url, async (id) => {
      const { jogar, media } = window.R;
      const l = [];
      for (const p1Id of ['curupira', 'soul_reaper', 'musg', 'cuca']) for (const semente of [5, 77, 901, 4242]) {
        const m = jogar({ mode: 'horde', endless: true, p1Id, semente, nivel: 5, maxSeg: 1500, carta: (o) => o.find((c) => c.id === id) });
        m.motor = null;
        l.push(m);
      }
      return { [`carta ${id}`]: { 'onda média': +media(l, 'onda').toFixed(1), 'min': +(media(l, 'seg') / 60).toFixed(1) } };
    }, id));
    livres.push(p);
  });
}
const t0 = Date.now();
const fim = [];
await Promise.all([0, 1, 2, 3].map(async () => { while (tarefas.length) fim.push(...(await Promise.allSettled([tarefas.shift()()]))); }));
if (Object.keys(equipes).length) console.table(Object.fromEntries(Object.entries(equipes).sort(([a], [b]) => a.localeCompare(b))));
if (Object.keys(infinitas).length) console.table(Object.fromEntries(Object.entries(infinitas).sort(([a], [b]) => a.localeCompare(b))));
fim.forEach((r) => r.reason && console.error(r.reason));
console.log(`(${Math.round((Date.now() - t0) / 1000)} s)`);
await fechar();
