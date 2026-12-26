/** Ajuste fino do combate (2.5.2): cancelar especial, categoria do golpe, poça no chão e agarrão na Horda. */
import { CHARACTERS_DB, criarLuta, PASSO, semear } from '../lib/robos.js';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];
const passar = (e, n, cb) => { for (let i = 0; i < n; i++) { e.fixedUpdate(PASSO); cb?.(i); } };

function duelo({ p1Id = 'curupira', p2Id = 'soul_reaper', dist = 44, ...resto } = {}) {
  semear(7);
  const e = criarLuta({ p1Id, p2Id, ...resto });
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  e.fightRoundPhase = 'fighting';
  e.vfx.crystals = [];
  // Na Horda, os especiais abrem por nível
  e.specialLockLevel = () => 0;
  if (e.isWaveMode()) {
    e.stageManager.tickSpawn = () => null;
    e.stageManager.checkWaveProgression = () => ({ advanced: false });
    e.enemies = [e.createActor('m1', p2Id, 'p2', dist, -1, true)];
  }
  const rival = e.enemies[0];
  e.p1.x = 0;
  rival.x = dist;
  e.p1.facing = 1;
  rival.facing = -1;
  return [e, e.p1, rival];
}
/** A ULT e o golpe forte param a tela um instante: espera a luta voltar a andar. */
const descongelar = (e) => { for (let i = 0; i < 40 && e.hitstopFrames > 0; i++) passar(e, 1); };
/** Começa o especial `idx` e para antes de ele sair. Forte: segura o botão com a barra cheia, como quem joga. */
function preparar(e, eu, idx, forte = false) {
  if (forte) {
    eu.energy = 100;
    e.setSpecialHold('p1', idx, true);
    for (let i = 0; i < 40 && eu.energy > 5; i++) passar(e, 1);
    e.setSpecialHold('p1', idx, false);
  } else {
    e.triggerAction('p1', `special${idx + 1}`);
    passar(e, 3);
  }
  descongelar(e);
}
const buffs = (a) => a.statuses.filter((s) => s.remaining > 0).map((s) => s.type).sort().join();

export default {
  'especial cancelado antes de sair volta: recarga, e nada de bônus de graça'(ok) {
    for (const p1Id of LENDAS) for (const idx of [0, 1, 2]) for (const botao of ['dash', 'throw']) {
      const caso = `${p1Id} ${idx + 1} ${botao}`;
      const [e, eu] = duelo({ p1Id, dist: 300 });
      preparar(e, eu, idx);
      ok(eu.state === `special${idx + 1}` && !eu.stateTriggerFired && eu.specialCooldowns[idx] > 1, `${caso}: não estava preparando (${eu.state})`);
      e.triggerAction('p1', botao);
      passar(e, 1);
      ok(!eu.state.startsWith('special'), `${caso}: não cancelou (${eu.state})`);
      ok(eu.specialCooldowns[idx] <= 0.5, `${caso}: recarga ${eu.specialCooldowns[idx].toFixed(1)} s`);
      ok(buffs(eu) === '' && eu.superArmorFrames === 0, `${caso}: ficou com ${buffs(eu)} e armadura ${eu.superArmorFrames}`);
      passar(e, 50);
      e.triggerAction('p1', `special${idx + 1}`);
      passar(e, 2);
      ok(eu.state === `special${idx + 1}`, `${caso}: não deu para usar de novo (${eu.state})`);
    }
  },
  'especial forte cancelado antes de sair devolve a barra'(ok) {
    for (const p1Id of LENDAS) for (const botao of ['dash', 'throw']) {
      const [e, eu, rival] = duelo({ p1Id, dist: 300 });
      preparar(e, eu, 2, true);
      ok(eu.energy < 5 && eu.state === 'special3' && !eu.stateTriggerFired, `${p1Id}: não ficou forte (${eu.energy} ${eu.state})`);
      e.triggerAction('p1', botao);
      passar(e, 1);
      ok(eu.energy >= 99 && eu.specialCooldowns[2] <= 0.5, `${p1Id} ${botao}: barra ${eu.energy}, recarga ${eu.specialCooldowns[2]}`);
      // O próximo, com toque curto, sai normal: não gasta a barra nem herda a força do cancelado
      passar(e, 50);
      let forte = null;
      const original = e.executeSkillModules.bind(e);
      e.executeSkillModules = (a, m, d, f) => { if (a === eu) forte = f; original(a, m, d, f); };
      e.triggerAction('p1', 'special3');
      passar(e, 90);
      ok(forte === false && eu.energy >= 99, `${p1Id} ${botao}: o seguinte saiu forte=${forte}, barra ${eu.energy}, rival ${rival.hp}`);
    }
  },
  'depois que o golpe saiu, ou se levou golpe, nada volta'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu] = duelo({ p1Id, dist: 300 });
      e.triggerAction('p1', 'special3');
      for (let i = 0; i < 60 && !eu.stateTriggerFired; i++) passar(e, 1);
      ok(eu.state === 'special3' && eu.stateTriggerFired, `${p1Id}: a ULT não saiu`);
      e.triggerAction('p1', 'dash');
      passar(e, 1);
      ok(eu.specialCooldowns[2] > 3, `${p1Id}: usou a ULT e a recarga voltou (${eu.specialCooldowns[2]})`);
      const [f, meu, rival] = duelo({ p1Id, dist: 44 });
      f.triggerAction('p1', 'special1');
      passar(f, 3);
      meu.statuses = [];
      meu.superArmorFrames = 0;
      f.applyDamageImpact(rival, meu, 60, -80, 0, 12, 'attack', '#FFFFFF', false);
      ok(meu.state === 'hit', `${p1Id}: não levou o golpe (${meu.state})`);
      passar(f, 25);
      f.triggerAction('p1', 'dash');
      passar(f, 1);
      ok(meu.specialCooldowns[0] > 1, `${p1Id}: apanhou e a recarga voltou (${meu.specialCooldowns[0]})`);
    }
  },
  'cancelar não tira a armadura que veio de um item'(ok) {
    for (const antes of [3, 0.6]) {
      const [e, eu] = duelo({ p1Id: 'curupira', dist: 300 });
      const idx = CHARACTERS_DB.curupira.specials.findIndex((s) => s.modules?.some((m) => m.kind === 'status_effect' && m.effect === 'superArmor'));
      e.applyStatus(eu, 'superArmor', antes);
      // Outro efeito qualquer, só para saber quanto tempo de luta passou
      e.applyStatus(eu, 'burn', 9, 0);
      preparar(e, eu, idx);
      e.triggerAction('p1', 'dash');
      passar(e, 1);
      const resto = antes - (9 - eu.statuses.find((s) => s.type === 'burn').remaining);
      const armadura = eu.statuses.find((s) => s.type === 'superArmor')?.remaining ?? 0;
      ok(Math.abs(armadura - resto) < 0.05, `item de ${antes} s: sobrou ${armadura.toFixed(2)} s, deveria ${resto.toFixed(2)}`);
      ok(Math.abs(eu.superArmorFrames / 60 - resto) < 0.05, `item de ${antes} s: ${eu.superArmorFrames} quadros, deveria ${Math.round(resto * 60)}`);
    }
  },
  'o golpe tem a mesma categoria de perto, de longe e depois que o lutador já mudou de ação'(ok) {
    let deLonge = 0;
    for (const p1Id of LENDAS) for (const idx of [0, 1, 2]) for (const dist of [50, 120, 220, 300]) {
      const [e, eu, rival] = duelo({ p1Id, dist });
      rival.maxHp = rival.hp = 9000;
      const vistos = new Set();
      const original = e.applyDamageImpact.bind(e);
      e.applyDamageImpact = (quem, alvo, ...r) => {
        // Poça no chão não é o golpe: não conta
        if (quem === eu && !r[9]) { vistos.add(r[4]); if (eu.state !== `special${idx + 1}`) deLonge += 1; }
        original(quem, alvo, ...r);
      };
      e.triggerAction('p1', `special${idx + 1}`);
      passar(e, 150);
      ok([...vistos].every((c) => c === `special${idx + 1}`), `${p1Id} ${idx + 1} a ${dist} px contou como ${[...vistos]}`);
    }
    ok(deLonge > 5, `só ${deLonge} golpes acertaram depois do fim da ação: o teste não prova nada`);
  },
  'poça no chão: DEF não atordoa o dono, e o rival não se solta de ninguém'(ok) {
    const [e, eu, rival] = duelo({ dist: 400 });
    e.vfx.spawnGroundHazard(rival.uid, 'p2', eu.x, 'thorns', 60, 4, 40, 0.6, '#3BFF6F', '#FFFFFF');
    let tiques = 0;
    for (let i = 0; i < 200; i++) {
      // Aperta DEF no instante de cada tique
      if (e.vfx.hazards[0]?.tickTimer <= PASSO * 1.5) { eu.parryWindowFrames = 3; tiques += 1; }
      passar(e, 1);
      ok(rival.state !== 'hit' && !e.hasStatus(rival, 'stun'), `quadro ${i}: o dono da poça ficou ${rival.state}`);
      if (rival.state === 'hit') break;
    }
    ok(tiques >= 5 && eu.hp < eu.maxHp, `${tiques} tiques, vida ${eu.hp}`);

    const [f, dono, cpu] = duelo({ dist: 400 });
    f.vfx.spawnGroundHazard(dono.uid, 'p1', cpu.x, 'thorns', 60, 6, 40, 0.6, '#3BFF6F', '#FFFFFF');
    let soltou = 0;
    const bf = f.breakFree.bind(f);
    f.breakFree = (...a) => { soltou += 1; bf(...a); };
    passar(f, 340, () => { if (cpu.state === 'hit') soltou += 1; });
    ok(cpu.hp < cpu.maxHp && soltou === 0, `vida ${cpu.hp}, reagiu ${soltou} vezes`);
  },
  'na Horda o agarrão alcança quem o golpe alcança; no 1x1 continua curto'(ok) {
    for (const p1Id of LENDAS) {
      for (const p2Id of ['bucha', 'guarda_lamina', 'bruto']) for (const dist of [30, 60, 90]) {
        const [e, eu, mob] = duelo({ mode: 'horde', p1Id, p2Id, dist });
        mob.maxHp = mob.hp = 900;
        mob.isBlocking = p2Id === 'guarda_lamina';
        e.triggerAction('p1', 'throw');
        let perto = 0;
        for (let i = 0; i < 12 && mob.hp === 900; i++) { passar(e, 1); perto = Math.abs(mob.x - eu.x); }
        ok(mob.hp < 900, `${p1Id} não agarrou ${p2Id} a ${dist} px`);
        ok(perto <= 62, `${p1Id} agarrou ${p2Id} de longe, a ${Math.round(perto)} px`);
        const x = eu.x;
        passar(e, 30);
        ok(Math.abs(eu.x - x) < 25, `${p1Id} deslizou ${Math.round(eu.x - x)} px depois de agarrar`);
      }
      const [e, , mob] = duelo({ mode: 'horde', p1Id, p2Id: 'bucha', dist: 150 });
      const hp = mob.hp;
      e.triggerAction('p1', 'throw');
      passar(e, 12);
      ok(mob.hp === hp, `${p1Id} agarrou a 150 px na Horda`);
      const [f, , rival] = duelo({ p1Id, dist: 80 });
      f.triggerAction('p1', 'throw');
      passar(f, 12);
      ok(rival.hp === rival.maxHp, `${p1Id} agarrou a 80 px no 1x1`);
    }
  },
};
