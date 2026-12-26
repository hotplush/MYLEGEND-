/** Medidor de desempenho e registro de falhas. Roda dentro da página, no motor de verdade. */
import { criarLuta, semear } from '../lib/robos.js';
import { PerfMeter } from '/src/engine/perfMeter.ts';
import * as D from '/src/platform/diagnostics.ts';
import { soundEngine } from '/src/audio/soundEngine.ts';

const limpar = () => { for (const k of Object.values(D.DIAG_KEYS)) localStorage.removeItem(k); D.reloadDiagnostics(); };
const perto = (a, b, folga) => Math.abs(a - b) <= folga;

/** Liga o relógio da luta de verdade (`start`), mas quem dá as batidas é o teste. */
function comRelogio(config, fn) {
  semear(7);
  const raf = window.requestAnimationFrame;
  const agora = performance.now;
  const { startBattleBgm, endBattleBgm, setPaused } = soundEngine;
  let tick = null;
  let t = 1000;
  Object.assign(soundEngine, { startBattleBgm() {}, endBattleBgm() {}, setPaused() {} });
  window.requestAnimationFrame = (cb) => { tick = cb; return 1; };
  performance.now = () => t;
  try {
    const e = criarLuta(config);
    e.start();
    const bater = (ms) => { t += ms; const f = tick; tick = null; f?.(t); };
    return fn(e, bater, () => tick !== null);
  } finally {
    window.requestAnimationFrame = raf;
    performance.now = agora;
    Object.assign(soundEngine, { startBattleBgm, endBattleBgm, setPaused });
  }
}

export default {
  'o medidor conta quadros por segundo, lógica e desenho'(ok) {
    const m = new PerfMeter();
    for (let i = 0; i < 120; i++) m.frame(1000 / 60, 2, 5, 4, 30);
    const s = m.live();
    ok(perto(s.fps, 60, 0.6), `mostrou ${s.fps} quadros por segundo`);
    ok(perto(s.logicMs, 2, 0.01) && perto(s.drawMs, 5, 0.01), `lógica ${s.logicMs}, desenho ${s.drawMs}`);
    ok(s.enemies === 4 && s.effects === 30, `inimigos ${s.enemies}, efeitos ${s.effects}`);
  },
  'o pior quadro some depois de 5 segundos, mas fica no resumo'(ok) {
    const m = new PerfMeter();
    for (let i = 0; i < 60; i++) m.frame(16, 1, 1, 0, 0);
    m.frame(140, 1, 1, 0, 0);
    for (let i = 0; i < 60; i++) m.frame(16, 1, 1, 0, 0);
    ok(m.live().worstMs === 140, `pior: ${m.live().worstMs}`);
    for (let i = 0; i < 400; i++) m.frame(16, 1, 1, 0, 0);
    ok(m.live().worstMs === 16, `ainda mostra ${m.live().worstMs}`);
    const r = m.summary();
    ok(r.worstMs === 140 && r.slowFrames === 1, `resumo: pior ${r.worstMs}, travadas ${r.slowFrames}`);
  },
  'o resumo guarda a média, os 5% piores e os picos'(ok) {
    const m = new PerfMeter();
    for (let i = 0; i < 900; i++) m.frame(16, 1, 4, 2, 10);
    for (let i = 0; i < 100; i++) m.frame(40, 3, 9, 8, 90);
    const r = m.summary();
    ok(perto(r.avgFps, 1000 / 18.4, 0.5), `média ${r.avgFps}`);
    ok(perto(r.p95Ms, 40, 1), `5% piores: ${r.p95Ms}`);
    ok(perto(r.seconds, 18.4, 0.1), `durou ${r.seconds}`);
    ok(r.maxEnemies === 8 && r.maxEffects === 90, `picos ${r.maxEnemies} e ${r.maxEffects}`);
  },
  'a luta mede cada quadro e a pausa não conta'(ok) {
    comRelogio({}, (e, bater) => {
      for (let i = 0; i < 90; i++) bater(20);
      const antes = e.perfStats();
      ok(perto(antes.fps, 50, 1), `mostrou ${antes.fps}`);
      ok(antes.enemies === 1, `inimigos: ${antes.enemies}`);
      ok(antes.imageMb > 5, `memória de imagens: ${antes.imageMb}`);
      e.setPaused(true);
      for (let i = 0; i < 50; i++) bater(300);
      e.setPaused(false);
      bater(20);
      ok(e.perfStats().worstMs === 20, `a pausa virou quadro lento: ${e.perfStats().worstMs}`);
    });
  },
  'sair da luta ou terminar guarda um resumo só'(ok) {
    limpar();
    comRelogio({ p1Id: 'musg' }, (e, bater) => {
      for (let i = 0; i < 400; i++) bater(17);
      e.outcome = { victory: true };
      bater(17);
      bater(17);
      e.stop();
      e.stop();
    });
    comRelogio({}, (e, bater) => { for (let i = 0; i < 400; i++) bater(17); e.stop(); });
    comRelogio({}, (e, bater) => { bater(17); e.stop(); });
    const f = D.getFights();
    ok(f.length === 2, `guardou ${f.length}`);
    ok(/musg/.test(f[0]?.fight), `luta: ${f[0]?.fight}`);
    for (let i = 0; i < 30; i++) D.saveFight('x', new PerfMeter().summary(), 1, false);
    ok(D.getFights().length === 10, `passou de 10: ${D.getFights().length}`);
  },
  'um erro num quadro é anotado e a luta continua'(ok) {
    limpar();
    let quebrou = 0;
    comRelogio({ onCrash: () => { quebrou += 1; } }, (e, bater, viva) => {
      const certo = e.renderFrame;
      const escala = () => { const m = e.ctx.getTransform(); return [m.a, m.e].join(); };
      bater(17);
      const normal = escala();
      e.renderFrame = () => { e.ctx.save(); e.ctx.translate(500, 0); throw new Error('falha de teste'); };
      bater(17);
      e.renderFrame = certo;
      bater(17);
      ok(escala() === normal, `o desenho ficou torto: ${escala()}`);
      ok(viva(), 'o relógio da luta parou');
      ok(quebrou === 0, 'pediu a tela de erro por um quadro só');
      ok(D.getFailures().length === 1 && /falha de teste/.test(D.getFailures()[0].message), JSON.stringify(D.getFailures()));
      e.stop();
    });
  },
  'erro em todo quadro para a luta e pede a tela de erro uma vez'(ok) {
    limpar();
    let pedidos = 0;
    comRelogio({ onCrash: () => { pedidos += 1; } }, (e, bater, viva) => {
      e.fixedUpdate = () => { throw new Error('sempre quebra'); };
      for (let i = 0; i < 200; i++) bater(17);
      ok(pedidos === 1, `pediu ${pedidos} vezes`);
      ok(!viva(), 'continuou rodando');
    });
    ok(D.getFailures().length === 1 && D.getFailures()[0].times > 5, JSON.stringify(D.getFailures().map((f) => f.times)));
  },
  'guarda as últimas 20 falhas com versão, tela e modo'(ok) {
    limpar();
    D.setFailureContext('combat', 'horde · curupira');
    for (let i = 0; i < 25; i++) D.recordFailure(new Error(`falha ${i}`));
    D.reloadDiagnostics();
    const f = D.getFailures();
    ok(f.length === 20, `guardou ${f.length}`);
    ok(f[0].message.includes('falha 24') && f[19].message.includes('falha 5'), `ordem: ${f[0].message} ... ${f[19].message}`);
    ok(/^\d+\.\d+\.\d+/.test(f[0].version), `versão ${f[0].version}`);
    ok(f[0].screen === 'combat' && f[0].mode === 'horde · curupira', `${f[0].screen} ${f[0].mode}`);
    ok(!Number.isNaN(Date.parse(f[0].at)), `hora ${f[0].at}`);
  },
  'falha repetida vira uma linha com contagem'(ok) {
    limpar();
    for (let i = 0; i < 40; i++) D.recordFailure(new Error('igual'));
    D.recordFailure(new Error('outra'));
    const f = D.getFailures();
    ok(f.length === 2 && f[1].times === 40, JSON.stringify(f.map((x) => [x.message, x.times])));
    const mesmo = new Error('mesmo objeto');
    D.recordFailure(mesmo);
    D.recordFailure(mesmo);
    ok(D.getFailures()[0].times === 1, 'contou duas vezes o mesmo erro');
  },
  'o registro aguenta qualquer coisa e armazenamento cheio'(ok) {
    limpar();
    const gravar = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('cheio', 'QuotaExceededError'); };
    try {
      for (const x of [undefined, null, 'texto', 42, { a: 1 }, Object.create(null)]) D.recordFailure(x);
    } finally { Storage.prototype.setItem = gravar; }
    ok(D.getFailures().length >= 5, `anotou ${D.getFailures().length}`);
    for (const lixo of ['{', 'null', '[1,null,{"at":3}]', '{"a":1}']) {
      for (const k of Object.values(D.DIAG_KEYS)) localStorage.setItem(k, lixo);
      D.reloadDiagnostics();
      ok(typeof D.buildReport() === 'string', `quebrou com ${lixo}`);
    }
    limpar();
  },
  'o relatório não leva endereço, e-mail nem o progresso'(ok) {
    limpar();
    const e = new Error('não abriu https://site.com/pasta/musg.png?chave=abc de fulano@exemplo.com');
    e.stack = `Error: x\n    at f (https://localhost/assets/index-ab12.js:10:20)\n${'    at g (linha)\n'.repeat(60)}`;
    D.recordFailure(e);
    D.saveFight('fight · musg x cuca', { avgFps: 58.4, p95Ms: 22, worstMs: 90, slowFrames: 3, seconds: 61, logicMs: 1.2, drawMs: 4.4, maxEnemies: 1, maxEffects: 77 }, 92, false);
    const r = D.buildReport();
    ok(!/https?:|site\.com|localhost|chave=|fulano@/.test(r), r);
    ok(/musg\.png/.test(r) && /index-ab12\.js:10:20/.test(r), `perdeu a pista do erro: ${r}`);
    ok(r.length < 2500, `ficou com ${r.length} letras`);
    ok(/58/.test(r) && /92 MB/.test(r) && /musg x cuca/.test(r), `faltou o desempenho: ${r}`);
    ok(!/GRIMMMARA\.|campaign|"xp"/.test(r), 'levou o progresso');
    limpar();
  },
  'percebe quando o jogo fechou sozinho no meio da luta'(ok) {
    limpar();
    D.setFailureContext('combat', 'horde · cuca');
    D.watchFight(true);
    D.checkLastRun();
    ok(D.getFailures().length === 1 && D.getFailures()[0].mode === 'horde · cuca', JSON.stringify(D.getFailures()));
    D.checkLastRun();
    ok(D.getFailures().length === 1, 'anotou de novo');
    D.watchFight(true);
    D.watchFight(false);
    D.checkLastRun();
    ok(D.getFailures().length === 1, 'anotou uma saída normal');
    limpar();
  },
};
