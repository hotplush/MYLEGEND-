/** Cada bioma da Horda tem uma regra própria no chão, nos cristais ou nas plataformas. Roda dentro da página. */
import { criarLuta, PASSO } from '../lib/robos.js';
import { saveManager } from '/src/engine/saveManager.ts';
import { HORDE_BIOMES } from '/src/data/hordeConfig.ts';
import { STAGE_RULES } from '/src/data/stageRules.ts';
import { STAGE_HAZARDS } from '/src/data/stageHazards.ts';

const [SELVA, IGAPO, OASIS, CAVERNA, CIDADELA, ABISMO, CASTELO] = [0, 1, 2, 3, 4, 5, 6];
const passar = (e, seg, cb) => { for (let i = 0; i < Math.round(seg * 60); i++) { e.fixedUpdate(PASSO); cb?.(i); } };

/** Horda no bioma pedido, sem inimigos chegando: só o lutador e a regra do lugar. */
function noBioma(b, { p1Id = 'cuca', vazio = true, ...resto } = {}) {
  saveManager.getSave().campaign.selected = b;
  let retrato;
  const e = criarLuta({ mode: 'horde', p1Id, seed: 5, onSnapshot: (s) => { retrato = s; }, ...resto });
  e.ultimoRetrato = () => retrato;
  if (vazio) { e.updateHordeSpawns = () => {}; e.checkOutcome = () => {}; }
  return e;
}
/** Põe um inimigo parado no lugar pedido. */
function inimigo(e, id, x) {
  const a = e.createActor(`alvo${x}`, id, 'p2', x, -1, false);
  a.maxHp = a.hp = a.trailHp = 5000;
  e.enemies.push(a);
  return a;
}
const parados = (e) => { e.runModularAI = () => {}; };
const quebrar = (e, c) => e.vfx.damageCrystalsAt(c.x, 10, 1, 999, (q) => e.handleCrystalBreak(q, 'p1'));
/** Quantas vezes a vida do lutador caiu. */
const apanhou = (e, seg, mover) => {
  let vezes = 0, antes = e.p1.hp;
  passar(e, seg, (i) => { mover?.(i); if (e.p1.hp < antes - 15) vezes += 1; antes = e.p1.hp; });
  return vezes;
};

export default {
  'os 7 biomas têm regra, cada um a sua, com nome e explicação'(ok) {
    const regras = HORDE_BIOMES.map((b) => STAGE_RULES[b.theme]);
    ok(regras.every((r) => r?.name && r.text.length > 20 && r.text.length < 90), regras.map((r) => r?.text?.length).join());
    ok(new Set(regras.map((r) => r.name)).size === 7, 'nome repetido');
  },
  'a regra só vale na Horda: 1x1, treino e Boss Rush ficam como eram'(ok) {
    for (const mode of ['fight', 'training', 'boss_rush']) for (const { theme } of HORDE_BIOMES) {
      const e = criarLuta({ mode, fightTheme: theme, seed: 5 });
      ok(!e.biome, `${mode} em ${theme}`);
    }
    const e = criarLuta({ mode: 'fight', fightTheme: 'crimson_citadel', seed: 5 });
    passar(e, 20, () => ok(e.platforms().length === 2, 'plataforma sumiu no 1x1'));
  },
  'o começo do bioma explica a regra; as outras ondas não repetem'(ok) {
    const e = noBioma(IGAPO, { vazio: false });
    e.emitSnapshot();
    const { rule, bannerTimer } = e.ultimoRetrato().horde;
    ok(rule?.name === STAGE_RULES.enchanted_igapo.name && rule.text === STAGE_RULES.enchanted_igapo.text, JSON.stringify(rule));
    ok(bannerTimer >= 3, `só ${bannerTimer} s para ler`);
    e.stageManager.loadStage(0, 1);
    e.emitSnapshot();
    ok(!e.ultimoRetrato().horde.rule, 'repetiu na onda 2');
  },
  'na Horda Infinita, a regra muda junto com o cenário'(ok) {
    const e = noBioma(SELVA, { endless: true });
    ok(e.biome.rule === STAGE_RULES.gothic_jungle, 'começo');
    e.stageManager.loadStage(0, 5);
    passar(e, 0.1);
    ok(e.biome.rule === STAGE_RULES.crystal_cavern, 'onda 6');
    e.emitSnapshot();
    ok(e.ultimoRetrato().horde.rule?.name === STAGE_RULES.crystal_cavern.name, 'não explicou o cenário novo');
  },
  'lentidão também vale para inimigo da CPU'(ok) {
    const anda = (lento) => {
      const e = noBioma(SELVA);
      const m = inimigo(e, 'bucha', 380);
      e.p1.x = -300;
      passar(e, 0.5);
      const x0 = m.x;
      passar(e, 1, () => lento && e.applyStatus(m, 'slow', 0.3, 0.5));
      return x0 - m.x;
    };
    const [normal, lento] = [anda(false), anda(true)];
    ok(normal > 40 && lento < normal * 0.65 && lento > normal * 0.35, `andou ${normal} e lento ${lento}`);
  },
  '01 Selva: cristal quebrado brota de novo no mesmo lugar'(ok) {
    const e = noBioma(SELVA);
    const [c] = e.vfx.crystals;
    const antes = e.vfx.crystals.length;
    quebrar(e, c);
    passar(e, 3);
    ok(e.vfx.crystals.length === antes - 1, 'voltou cedo demais');
    passar(e, STAGE_RULES.gothic_jungle.crystals.regrow);
    ok(e.vfx.crystals.some((q) => q.x === c.x && q.reward === c.reward && q.hp === q.maxHp), 'não brotou');
    ok(e.vfx.crystals.length === antes, `ficaram ${e.vfx.crystals.length}`);
  },
  '02 Igapó: a água avisa, sobe, atrasa quem pisa e baixa'(ok) {
    const e = noBioma(IGAPO);
    parados(e);
    const { warn, on } = STAGE_RULES.enchanted_igapo.pools;
    let agua;
    for (let i = 0; i < 1200 && !(agua = e.vfx.pools[0]); i++) e.fixedUpdate(PASSO);
    ok(agua, 'a água nunca subiu');
    const dentro = inimigo(e, 'bucha', agua.x + 10);
    const fora = inimigo(e, 'bucha', agua.x + agua.radius + 30);
    const voando = inimigo(e, 'urubu', agua.x - 10);
    voando.y = -60;
    e.p1.x = agua.x;
    const lento = (a) => a.statuses.some((s) => s.type === 'slow' && s.remaining > 0);
    passar(e, warn * 0.6);
    ok(!lento(e.p1) && !lento(dentro), 'atrasou durante o aviso');
    passar(e, warn);
    ok(lento(e.p1) && lento(dentro), 'não atrasou quem está dentro');
    ok(!lento(fora) && !lento(voando), 'atrasou quem está fora ou no alto');
    e.p1.y = -36; e.p1.x = agua.x + 500; passar(e, 0.4);
    ok(!lento(e.p1), 'continuou lento depois de sair');
    ok(e.p1.hp === e.p1.maxHp, 'a água feriu');
    passar(e, on + 0.5);
    ok(!e.vfx.pools.includes(agua), 'não baixou');
  },
  '03 Oásis: três jatos seguidos; quem fica parado apanha, quem anda escapa'(ok) {
    const parado = noBioma(OASIS);
    ok(apanhou(parado, 13) >= 2, 'parado não apanhou');
    const andando = noBioma(OASIS);
    let lado = 1;
    const n = apanhou(andando, 13, () => { if (Math.abs(andando.p1.x) > 330) lado = -Math.sign(andando.p1.x); andando.setMoveX('p1', lado); });
    ok(n === 0, `andando apanhou ${n} vezes`);
    const e = noBioma(OASIS);
    let juntos = 0;
    passar(e, 13, () => { juntos = Math.max(juntos, e.vfx.eruptions.length); });
    ok(juntos >= 2, 'os jatos não vêm em sequência');
  },
  '04 Caverna: o cristal estoura, abre a defesa de quem está perto e não fere quem quebrou'(ok) {
    const e = noBioma(CAVERNA);
    parados(e);
    const [c] = e.vfx.crystals;
    const { radius } = STAGE_RULES.crystal_cavern.crystals.burst;
    const escudo = inimigo(e, 'guarda_lamina', c.x + 60);
    const longe = inimigo(e, 'guarda_lamina', c.x + radius + 60);
    for (const a of [escudo, longe]) { a.isBlocking = true; e.setActorState(a, 'block'); a.aiGuardTimer = 5; }
    e.p1.x = c.x - 20;
    quebrar(e, c);
    passar(e, 0.3);
    ok(escudo.hp < escudo.maxHp && !escudo.isBlocking && escudo.guardCrushFrames > 0, `perto: vida ${escudo.hp}, defesa ${escudo.isBlocking}, tonto ${escudo.guardCrushFrames}`);
    ok(longe.hp === longe.maxHp && longe.isBlocking, 'pegou quem estava longe');
    ok(e.p1.hp === e.p1.maxHp, 'feriu quem quebrou');
    passar(e, STAGE_RULES.crystal_cavern.crystals.regrow + 0.5);
    ok(e.vfx.crystals.some((q) => q.x === c.x), 'não voltou');
  },
  '05 Cidadela: as plataformas somem uma de cada vez, com aviso, e quem está em cima cai'(ok) {
    const e = noBioma(CIDADELA);
    const todas = STAGE_HAZARDS.crimson_citadel.platforms.length;
    let minimo = 99, sumicos = 0, antes = todas, semAviso = 0, avisando = 0;
    passar(e, 30, () => {
      const n = e.platforms().length;
      if (n < antes) { sumicos += 1; if (avisando < 45) semAviso += 1; }
      avisando = e.drawnPlatforms().some((p) => p.warn) ? avisando + 1 : 0;
      minimo = Math.min(minimo, n); antes = n;
    });
    ok(minimo === todas - 1, `chegou a ${minimo} plataformas`);
    ok(sumicos >= 3 && semAviso === 0, `${sumicos} sumiços, ${semAviso} sem aviso de 0,75 s`);
    const q = noBioma(CIDADELA);
    let caiu = false;
    const primeira = STAGE_HAZARDS.crimson_citadel.platforms[0];
    q.p1.x = primeira.x; q.p1.y = primeira.y;
    passar(q, 16, () => { if (q.p1.y === 0) caiu = true; });
    ok(caiu, 'ficou parado no ar');
  },
  '06 Abismo: o fogo fecha os dois lados; parado escapa, correndo apanha'(ok) {
    for (const x of [0, 430, -430]) {
      const e = noBioma(ABISMO);
      const n = apanhou(e, 14, () => { e.p1.x = x; });
      ok(n === 0, `parado em ${x} apanhou ${n} vezes`);
    }
    const e = noBioma(ABISMO);
    let pares = 0;
    passar(e, 14, () => { if (e.vfx.eruptions.length === 2) pares += 1; });
    ok(pares > 0, 'não vieram dois de uma vez');
    const corre = noBioma(ABISMO);
    const n = apanhou(corre, 14, () => { const er = corre.vfx.eruptions[0]; corre.setMoveX('p1', er ? Math.sign(er.x - corre.p1.x) : 0); });
    ok(n >= 1, 'correr para cima do fogo não feriu');
  },
  '07 Castelo: o cristal troca de poder, e a cor diz qual é'(ok) {
    const e = noBioma(CASTELO);
    const [c] = e.vfx.crystals;
    const vistos = [];
    passar(e, STAGE_RULES.gothic_castle.crystals.swap * 2.5, () => { if (vistos.at(-1) !== `${c.reward} ${c.color}`) vistos.push(`${c.reward} ${c.color}`); });
    ok(vistos.length === 3 && vistos[0] === vistos[2] && vistos[0] !== vistos[1], vistos.join(' → '));
  },
  'trocar de onda não deixa cristal, água ou fogo da onda anterior'(ok) {
    for (const b of [SELVA, IGAPO, OASIS, CIDADELA]) {
      const e = noBioma(b);
      if (e.vfx.crystals[0]) quebrar(e, e.vfx.crystals[0]);
      for (let i = 0; i < 700 && !(e.vfx.pools.length || e.vfx.eruptions.length); i++) e.fixedUpdate(PASSO);
      e.leaveUpgrade();
      ok(e.vfx.pools.length === 0 && e.vfx.eruptions.length === 0, `bioma ${b + 1}: sobrou perigo`);
      const n = e.vfx.crystals.length;
      e.vfx.eruptions = [];
      passar(e, 30);
      ok(e.vfx.crystals.length === n, `bioma ${b + 1}: ${e.vfx.crystals.length} cristais em vez de ${n}`);
    }
  },
};
