/** Cada lenda luta do seu jeito: ritmo, alcance, área e função de cada golpe. Roda dentro da página. */
import { estaAberto } from '/src/modes/duelBrain.ts';
import { attackStyleOf, newSwing } from '/src/data/attackStyles.ts';
import { criarLuta, PASSO, semear } from '../lib/robos.js';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];

/** Lutador e um rival parado, no meio do round, sem nada em volta. */
function frente(p1Id, dist, { p2Id = 'curupira', ...resto } = {}) {
  semear(7);
  const e = criarLuta({ p1Id, p2Id, ...resto });
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  if (e.config.mode === 'fight') e.fightRoundPhase = 'fighting';
  e.vfx.crystals = [];
  const [eu, alvo] = [e.p1, e.enemies[0]];
  eu.x = 0;
  eu.facing = 1;
  alvo.x = dist;
  alvo.maxHp = alvo.hp = alvo.trailHp = 1e6;
  return [e, eu, alvo];
}
const passar = (e, n, cb) => { for (let i = 0; i < n; i++) { e.fixedUpdate(PASSO); if (cb?.(i)) return i; } return n; };
const perdeu = (a) => a.maxHp - a.hp;

/** Dano do 1º golpe com o alvo parado a `dist`; negativo = nas costas. */
function primeiro(id, dist, opcoes) {
  const [e, eu, alvo] = frente(id, dist, opcoes);
  // Sem o avanço do corpo: mede só o tamanho do golpe
  e.triggerAction('p1', 'attack');
  passar(e, 30, () => { eu.x = 0; eu.vx = 0; if (!perdeu(alvo)) alvo.x = dist; return perdeu(alvo) > 0; });
  return perdeu(alvo);
}
const alcance = (id) => { let d = 30; while (d < 200 && primeiro(id, d)) d += 2; return d - 2; };

/** Aperta ataque sem parar e anota quando sai cada golpe. */
function sequencia(id, dist = 40) {
  const [e, eu, alvo] = frente(id, dist, { p2Id: 'soul_reaper' });
  const golpes = [];
  let antes = 0;
  passar(e, 150, (f) => {
    e.triggerAction('p1', 'attack');
    alvo.hitstunChainCount = 0;
    if (perdeu(alvo) > antes) golpes.push({ f, dano: perdeu(alvo) - antes, passo: eu.comboStep });
    antes = perdeu(alvo);
    return golpes.length >= 4;
  });
  return golpes;
}

/** Dano total de um especial, com o rival parado a `dist` no quadro em que ele sai. */
function especial(id, i, dist) {
  const [e, eu, alvo] = frente(id, dist);
  eu.energy = 100;
  let antes = 0;
  let soma = 0;
  e.triggerAction('p1', `special${i + 1}`);
  passar(e, 150, () => {
    alvo.hitstunChainCount = 0;
    // Queimadura e veneno (poucos pontos por vez) ficam de fora
    if (perdeu(alvo) - antes > 40) soma += perdeu(alvo) - antes;
    antes = perdeu(alvo);
  });
  return soma;
}

/** Segura e solta o ataque: golpe carregado inteiro, com alvos parados em `lugares`. */
function carregado(id, lugares) {
  return lugares.map((dist) => {
    const [e, eu, alvo] = frente(id, dist);
    eu.chargeTime = 0;
    e.startChargedAttack(eu, true);
    let alto = 0;
    passar(e, 45, () => { if (!perdeu(alvo)) { eu.x = 0; alvo.x = dist; } alto = Math.min(alto, alvo.y); });
    return { dist, dano: perdeu(alvo), alto: -alto, longe: alvo.x - dist };
  });
}

export default {
  'cada lenda tem o seu alcance: a foice é a mais longa e o Curupira o mais curto'(ok) {
    const a = Object.fromEntries(LENDAS.map((id) => [id, alcance(id)]));
    const txt = JSON.stringify(a);
    ok(LENDAS.every((id) => id === 'soul_reaper' || a.soul_reaper >= a[id] + 12), `foice sem vantagem: ${txt}`);
    ok(LENDAS.every((id) => id === 'curupira' || a.curupira <= a[id] - 4), `Curupira não é o mais curto: ${txt}`);
  },
  'cada lenda tem o seu ritmo: Curupira é o mais rápido e o Ceifador o mais lento e pesado'(ok) {
    const s = Object.fromEntries(LENDAS.map((id) => [id, sequencia(id)]));
    const tempo = (id) => s[id][2].f - s[id][0].f;
    const forca = (id) => s[id][0].dano;
    const txt = LENDAS.map((id) => `${id} ${tempo(id)}q ${forca(id)}`).join(', ');
    ok(LENDAS.every((id) => id === 'curupira' || tempo('curupira') <= tempo(id) - 6), `Curupira não é o mais rápido: ${txt}`);
    ok(LENDAS.every((id) => id === 'soul_reaper' || tempo('soul_reaper') >= tempo(id) + 6), `Ceifador não é o mais lento: ${txt}`);
    ok(LENDAS.every((id) => id === 'soul_reaper' || forca('soul_reaper') >= forca(id) * 1.12), `Ceifador não é o mais pesado: ${txt}`);
  },
  'a ponta da foice corta mais fundo que o cabo'(ok) {
    const longe = alcance('soul_reaper');
    const [perto, ponta] = [primeiro('soul_reaper', 34), primeiro('soul_reaper', longe - 4)];
    ok(ponta >= perto * 1.12, `perto ${perto}, na ponta ${ponta}`);
  },
  'só a correnteza do Caboclo acerta quem está nas costas'(ok) {
    for (const id of LENDAS) {
      const dano = primeiro(id, -36);
      ok(id === 'musg' ? dano > 0 : dano === 0, `${id}: ${dano} de dano nas costas`);
    }
  },
  'a correnteza puxa nos dois primeiros golpes e o terceiro joga longe'(ok) {
    for (const lado of [1, -1]) {
      const [e, eu, alvo] = frente('musg', 40 * lado);
      let antes = 0;
      const saltos = [];
      for (let n = 0; n < 3; n++) {
        alvo.x = eu.x + 40 * lado;
        alvo.vx = 0;
        alvo.hitstunChainCount = 0;
        e.triggerAction('p1', 'attack');
        passar(e, 40, () => perdeu(alvo) > antes);
        antes = perdeu(alvo);
        const x = Math.abs(alvo.x - eu.x);
        passar(e, 14);
        saltos.push(Math.round(Math.abs(alvo.x - eu.x) - x));
        eu.vx = 0;
        passar(e, 6);
      }
      ok(saltos[0] < 0 && saltos[1] < 0, `lado ${lado}: não puxou ${saltos}`);
      ok(saltos[2] > 15, `lado ${lado}: o terceiro não jogou longe ${saltos}`);
    }
  },
  'a Cuca arranha e recua: termina a sequência longe do rival'(ok) {
    const fim = Object.fromEntries(LENDAS.map((id) => {
      const [e, eu, alvo] = frente(id, 44);
      let golpes = 0;
      let antes = 0;
      passar(e, 150, () => {
        if (golpes < 3) e.triggerAction('p1', 'attack');
        alvo.hitstunChainCount = 0;
        if (perdeu(alvo) > antes) golpes += 1;
        antes = perdeu(alvo);
        return golpes >= 3;
      });
      const x = eu.x;
      passar(e, 20);
      return [id, Math.round(eu.x - x)];
    }));
    ok(fim.cuca <= -18, `Cuca não recuou: ${JSON.stringify(fim)}`);
    ok(LENDAS.every((id) => id === 'cuca' || fim[id] >= 0), `outro lutador recuou: ${JSON.stringify(fim)}`);
  },
  'o golpe vale enquanto o corte aparece, uma vez por inimigo'(ok) {
    for (const id of LENDAS) {
      const [e, eu, alvo] = frente(id, 300);
      e.triggerAction('p1', 'attack');
      passar(e, 40, () => eu.stateTriggerFired);
      ok(perdeu(alvo) === 0, `${id}: acertou de longe`);
      passar(e, 1);
      // Entrou no corte um instante depois de ele sair
      alvo.x = eu.x + 40;
      passar(e, 1);
      const dano = perdeu(alvo);
      ok(dano > 0, `${id}: o corte passou por dentro de quem entrou nele`);
      alvo.vx = 0;
      passar(e, 6, () => { alvo.x = eu.x + 40; });
      ok(perdeu(alvo) === dano, `${id}: acertou duas vezes no mesmo golpe`);
      // Depois que o corte some, encostar não machuca
      const [e2, eu2, tarde] = frente(id, 300);
      e2.triggerAction('p1', 'attack');
      passar(e2, 60, () => eu2.state === 'attack' && eu2.stateTriggerFired);
      passar(e2, 10);
      tarde.x = eu2.x + 40;
      passar(e2, 6);
      ok(perdeu(tarde) === 0, `${id}: machucou depois do corte`);
    }
  },
  'quem atravessa o corte com a esquiva não leva o golpe quando ela acaba'(ok) {
    for (const id of LENDAS) {
      const [e, eu, alvo] = frente(id, 40);
      e.triggerAction('p1', 'attack');
      passar(e, 40, () => { alvo.invulnFrames = 2; alvo.x = eu.x + 40; return eu.stateTriggerFired; });
      alvo.invulnFrames = 0;
      passar(e, 8, () => { alvo.x = eu.x + 40; });
      ok(perdeu(alvo) === 0, `${id}: acertou quem esquivou`);
    }
  },
  'quem não tem estilo próprio continua batendo num quadro só'(ok) {
    for (const id of ['neon_crab', 'reaper_boss']) {
      const [e, eu, alvo] = frente(id, 300);
      e.triggerAction('p1', 'attack');
      passar(e, 40, () => eu.stateTriggerFired);
      alvo.x = eu.x + 40;
      passar(e, 6);
      ok(perdeu(alvo) === 0, `${id}: acertou depois do quadro do golpe`);
      ok(primeiro(id, 40) > 0, `${id}: não acertou de perto`);
    }
  },
  'cada golpe carregado tem uma função'(ok) {
    const c = Object.fromEntries(LENDAS.map((id) => [id, carregado(id, [-60, 45, 70, 110])]));
    const txt = JSON.stringify(c);
    const bate = (id, i) => c[id][i].dano > 0;
    ok(LENDAS.every((id) => bate(id, 1)), `algum não acerta de perto: ${txt}`);
    ok(LENDAS.every((id) => bate(id, 0) === (id === 'curupira')), `só a pisada do Curupira pega dos dois lados: ${txt}`);
    ok(LENDAS.every((id) => id === 'curupira' || c.curupira[1].alto >= c[id][1].alto + 12), `a pisada devia levantar mais: ${txt}`);
    ok(LENDAS.every((id) => bate(id, 3) === (id === 'cuca')), `só o feitiço da Cuca vai longe: ${txt}`);
    ok(LENDAS.every((id) => id === 'musg' || c.musg[1].longe >= c[id][1].longe + 15), `a tromba d'água devia empurrar mais: ${txt}`);
    ok(LENDAS.every((id) => id === 'soul_reaper' || c.soul_reaper[1].dano >= c[id][1].dano * 1.1), `a ceifada devia doer mais: ${txt}`);
  },
  'dentro da sequência, cada golpe deixa um rastro diferente do outro'(ok) {
    const tela = Object.assign(document.createElement('canvas'), { width: 640, height: 360 }).getContext('2d', { willReadFrequently: true });
    for (const id of LENDAS) {
      const [e, eu, alvo] = frente(id, 300);
      const fotos = [];
      for (const golpe of attackStyleOf(id).steps) {
        eu.comboStep = attackStyleOf(id).steps.indexOf(golpe);
        e.executeMeleeAttack(eu, newSwing(golpe));
        const v = e.vfx;
        const [rastro] = v.trails.splice(0);
        Object.assign(v, { floats: [], hitsparks: [], particles: [], trails: [rastro] });
        tela.clearRect(0, 0, 640, 360);
        v.render(tela, Math.round(eu.x));
        v.trails = [];
        fotos.push(tela.getImageData(320, 200, 120, 130).data.filter((_, i) => i % 4 === 3).map((n) => (n > 60 ? 1 : 0)));
      }
      ok(perdeu(alvo) === 0, `${id}: não era para acertar`);
      for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) {
        let [junto, uniao] = [0, 0];
        fotos[a].forEach((n, i) => { junto += n & fotos[b][i]; uniao += n | fotos[b][i]; });
        ok(uniao > 100 && junto / uniao < 0.7, `${id}: golpes ${a + 1} e ${b + 1} têm ${Math.round((100 * junto) / uniao)}% do desenho igual`);
      }
    }
  },
  'o rastro do golpe vai até onde ele acerta'(ok) {
    const tela = Object.assign(document.createElement('canvas'), { width: 640, height: 360 }).getContext('2d', { willReadFrequently: true });
    /** Até onde vai o desenho do golpe a partir do lutador, para a frente e para trás */
    const desenho = (e, eu) => {
      const v = e.vfx;
      const guarda = { floats: v.floats, hitsparks: v.hitsparks, particles: v.particles };
      Object.assign(v, { floats: [], hitsparks: [], particles: [] });
      tela.clearRect(0, 0, 640, 360);
      v.render(tela, Math.round(eu.x));
      Object.assign(v, guarda);
      const d = tela.getImageData(0, 220, 640, 90).data;
      let [a, b] = [0, 0];
      for (let x = 0; x < 640; x++) for (let y = 0; y < 90; y++) if (d[(y * 640 + x) * 4 + 3] > 60) { a = Math.min(a, x - 320); b = Math.max(b, x - 320); }
      return [a, b];
    };
    for (const id of LENDAS) for (const tipo of ['comum', 'carregado']) {
      const mede = (dist) => {
        const [e, eu, alvo] = frente(id, dist);
        if (tipo === 'comum') e.triggerAction('p1', 'attack');
        else e.startChargedAttack(eu, true);
        let [a, b] = [0, 0];
        passar(e, 40, () => {
          if (!perdeu(alvo)) { eu.x = 0; eu.vx = 0; alvo.x = dist; }
          const [x, y] = desenho(e, eu);
          a = Math.min(a, x); b = Math.max(b, y);
        });
        return { dano: perdeu(alvo), a, b };
      };
      let frenteMax = 30;
      while (frenteMax < 200 && mede(frenteMax).dano) frenteMax += 4;
      let trasMax = 0;
      while (trasMax < 200 && mede(-trasMax - 4).dano) trasMax += 4;
      const { a, b } = mede(40);
      // 18 px: metade do corpo de quem apanha
      ok(Math.abs(b + 18 - (frenteMax - 4)) <= 14, `${id} ${tipo}: desenho até ${b}, acerta até ${frenteMax - 4}`);
      if (trasMax > 20) ok(Math.abs(-a + 18 - trasMax) <= 14, `${id} ${tipo}: desenho atrás até ${-a}, acerta até ${trasMax}`);
    }
  },
  'o rival da CPU não corre para dentro de um corte que ainda vale'(ok) {
    for (const id of LENDAS) {
      const [e, eu] = frente(id, 300);
      e.triggerAction('p1', 'attack');
      passar(e, 40, () => eu.stateTriggerFired);
      ok(!estaAberto(eu), `${id}: a CPU acha que já pode entrar no meio do corte`);
      passar(e, 60, () => !eu.swing?.live);
      ok(estaAberto(eu), `${id}: a CPU não percebe que o golpe acabou`);
    }
  },
  'na Horda o avanço automático para na distância certa de cada um'(ok) {
    for (const id of LENDAS) {
      semear(7);
      const e = criarLuta({ mode: 'horde', p1Id: id });
      e.stageManager.tickSpawn = () => null;
      e.stageManager.checkWaveProgression = () => ({ advanced: false });
      e.runModularAI = () => {};
      const eu = e.p1;
      const m = e.createActor('m1', 'crab_medium', 'p2', 100, -1, false);
      e.enemies = [m];
      eu.x = 0;
      eu.facing = 1;
      m.maxHp = m.hp = 1e6;
      e.triggerAction('p1', 'attack');
      passar(e, 30, () => { if (m.hp === 1e6) { m.x = 100; m.vx = 0; } });
      ok(m.hp < 1e6, `${id}: não alcançou a 100 px (parou a ${Math.round(100 - eu.x)})`);
    }
  },
  'a lança do Curupira finca o primeiro da fila; a onda atravessa todos'(ok) {
    const fila = (i) => {
      const [e, eu, perto] = frente('curupira', 120);
      const fundo = e.createActor('m2', 'soul_reaper', 'p2', 190, -1, false);
      fundo.maxHp = fundo.hp = fundo.trailHp = 1e6;
      e.enemies.push(fundo);
      eu.energy = 0;
      e.triggerAction('p1', `special${i + 1}`);
      let preso = 0;
      passar(e, 110, () => { if (perdeu(perto) && (perto.hitstunFrames > 0 || e.hasStatus(perto, 'stun'))) preso += 1; });
      return { perto: perdeu(perto), fundo: perdeu(fundo), preso };
    };
    const [onda, lanca] = [fila(0), fila(1)];
    const txt = JSON.stringify({ onda, lanca });
    ok(onda.perto > 0 && onda.fundo > 0, `a onda devia atravessar: ${txt}`);
    ok(lanca.perto > 0 && lanca.fundo === 0, `a lança devia parar no primeiro: ${txt}`);
    ok(lanca.preso >= 34 && lanca.preso >= onda.preso + 12, `a lança devia prender: ${txt}`);
  },
  'nenhum especial comum bate mais que o Ultimate do mesmo lutador'(ok) {
    for (const id of LENDAS) {
      const melhor = (i) => Math.max(...[45, 90, 130].map((d) => especial(id, i, d)));
      const [sp1, sp2, ult] = [melhor(0), melhor(1), melhor(2)];
      ok(Math.max(sp1, sp2) <= ult * 0.9, `${id}: SP1 ${sp1}, SP2 ${sp2}, Ultimate ${ult}`);
    }
  },
  'o escudo do Caboclo apaga os tiros inimigos em volta, e só os inimigos'(ok) {
    const [e, eu, alvo] = frente('musg', 260);
    e.triggerAction('p1', 'special1');
    passar(e, 60, () => eu.stateTriggerFired);
    e.vfx.projectiles = [];
    e.vfx.spawnBlessingWave(alvo, 90, '#FFFFFF');
    const [tiro] = e.vfx.projectiles;
    Object.assign(tiro, { x: eu.x + 70, vx: -60 });
    e.vfx.spawnBlessingWave(eu, 90, '#FFFFFF');
    const meu = e.vfx.projectiles[1];
    passar(e, 12);
    ok(!e.vfx.projectiles.includes(tiro), 'o tiro inimigo passou pelo escudo');
    ok(e.vfx.projectiles.includes(meu), 'apagou o próprio tiro');
    ok(perdeu(eu) === 0, `o Caboclo perdeu ${perdeu(eu)}`);
  },
};
