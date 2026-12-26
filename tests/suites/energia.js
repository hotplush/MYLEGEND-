/** Energia com escolha: barra cheia vira especial forte (segurar) ou metade dela vira escape. Roda dentro da página. */
import { CHARACTERS_DB, criarLuta, jogar, PASSO, saveManager, semear } from '../lib/robos.js';

const LENDAS = ['soul_reaper', 'musg', 'curupira', 'cuca'];
const passar = (e, n, cb) => { for (let i = 0; i < n; i++) { e.fixedUpdate(PASSO); cb?.(i); } };
const emEspecial = (a) => a.state.startsWith('special');

/** Dois lutadores parados, um de frente para o outro, já no meio do round. */
function duelo({ p1Id = 'curupira', p2Id = 'soul_reaper', dist = 44, energia = 100, ...resto } = {}) {
  semear(7);
  const e = criarLuta({ p1Id, p2Id, ...resto });
  e.runModularAI = () => {};
  e.eruptionTimer = 1e9;
  e.fightRoundPhase = 'fighting';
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
  e.p1.energy = energia;
  return [e, e.p1, rival];
}
const bater = (e, quem, alvo, quadros = 24) => e.applyDamageImpact(quem, alvo, 60, quem.facing * 80, 0, quadros, 'attack', '#FFFFFF', false);
/** Aperta, segura `quadros` e solta. */
const segurar = (e, idx, quadros, j = 'p1') => { e.setSpecialHold(j, idx, true); passar(e, quadros); e.setSpecialHold(j, idx, false); };
/** Espera sair do congelamento do golpe, ainda preso. */
const apanhando = (e, quem, alvo) => { bater(e, quem, alvo); passar(e, 8); };

export default {
  'toque no especial com a barra cheia sai na hora, normal, e não gasta'(ok) {
    const quadroDoGolpe = (p1Id, idx, energia) => {
      const [e, eu] = duelo({ p1Id, dist: 300, energia });
      e.setSpecialHold('p1', idx, true);
      let saiu = -1;
      passar(e, 60, (i) => {
        if (i === 1) ok(eu.state === `special${idx + 1}`, `${p1Id} ${idx + 1}: ficou em ${eu.state}`);
        if (i === 5) e.setSpecialHold('p1', idx, false);
        if (saiu < 0 && eu.stateTriggerFired) saiu = i;
      });
      ok(energia < 100 || eu.energy === 100, `${p1Id} ${idx + 1}: gastou, ficou com ${eu.energy}`);
      return saiu;
    };
    for (const p1Id of LENDAS) for (const idx of [0, 1, 2]) {
      const [cheia, vazia] = [quadroDoGolpe(p1Id, idx, 100), quadroDoGolpe(p1Id, idx, 40)];
      ok(cheia > 0 && cheia === vazia, `${p1Id} ${idx + 1}: acertaria no quadro ${cheia} com a barra cheia e no ${vazia} sem`);
    }
  },
  'segurar o especial com a barra cheia deixa o golpe forte e gasta a barra toda'(ok) {
    for (const p1Id of LENDAS) for (const idx of [0, 1, 2]) {
      const [e, eu] = duelo({ p1Id, dist: 300 });
      e.setSpecialHold('p1', idx, true);
      passar(e, 10);
      ok(eu.state === `special${idx + 1}` && eu.energy === 100, `${p1Id} ${idx + 1}: antes da hora, ${eu.state} com ${eu.energy}`);
      passar(e, 5);
      ok(eu.state === `special${idx + 1}` && eu.energy < 5, `${p1Id} ${idx + 1}: ${eu.state} com ${eu.energy}`);
      e.setSpecialHold('p1', idx, false);
      let saiu = 0;
      let antes = eu.state;
      passar(e, 120, () => { if (emEspecial(eu) && antes !== eu.state) saiu += 1; antes = eu.state; });
      ok(saiu === 0 && !emEspecial(eu), `${p1Id} ${idx + 1}: repetiu ao soltar`);
    }
  },
  'segurar sem a barra cheia dá o golpe normal, sem demora'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu] = duelo({ p1Id, dist: 300, energia: 90 });
      e.setSpecialHold('p1', 0, true);
      let saiu = -1;
      passar(e, 30, (i) => { if (saiu < 0 && eu.stateTriggerFired) saiu = i; });
      ok(saiu > 0 && saiu <= 17 && eu.energy >= 90, `${p1Id}: golpe no quadro ${saiu}, energia ${eu.energy}`);
    }
  },
  'a versão forte tira 40% a mais'(ok) {
    const dano = (p1Id, idx, quadros) => {
      const [e, , rival] = duelo({ p1Id, dist: 60 });
      rival.maxHp = rival.hp = 1e6;
      segurar(e, idx, quadros);
      // Só o primeiro golpe: nos seguintes o rival já voou para lugares diferentes
      let tirou = 0;
      passar(e, 150, () => { if (!tirou) tirou = 1e6 - rival.hp; });
      return tirou;
    };
    for (const p1Id of LENDAS) for (const idx of [0, 1]) {
      const normal = dano(p1Id, idx, 4);
      const forte = dano(p1Id, idx, 16);
      ok(normal > 0 && Math.abs(forte / normal - 1.4) < 0.06, `${p1Id} ${idx + 1}: ${normal} e ${forte}`);
    }
  },
  'a versão forte quebra a defesa; a normal não'(ok) {
    const contraDefesa = (p1Id, idx, quadros) => {
      // Contra outra pessoa: o rival da CPU se solta sozinho e esconderia o resultado
      const [e, , rival] = duelo({ p1Id, dist: 60, opponentType: 'p2' });
      rival.maxHp = rival.hp = 1e6;
      let caiu = false;
      e.setSpecialHold('p1', idx, true);
      passar(e, 90, (i) => {
        if (i === quadros) e.setSpecialHold('p1', idx, false);
        if (rival.hitstunFrames <= 0 && !caiu) e.setBlockHold('p2', true); else caiu = true;
      });
      return caiu;
    };
    let comuns = 0;
    for (const p1Id of LENDAS) for (const idx of [0, 1]) {
      ok(contraDefesa(p1Id, idx, 16), `${p1Id} ${idx + 1}: o rival defendeu a versão forte`);
      const move = CHARACTERS_DB[p1Id].specials[idx];
      if (move.armorBreak || move.modules?.some((m) => m.armorBreak)) continue; // já quebra sem gastar
      comuns += 1;
      ok(!contraDefesa(p1Id, idx, 4), `${p1Id} ${idx + 1}: a versão normal quebrou a defesa`);
    }
    ok(comuns > 0, 'nenhum especial comum para comparar');
  },
  'apanhar enquanto segura cancela o golpe sem gastar a barra'(ok) {
    const [e, eu, rival] = duelo();
    e.setSpecialHold('p1', 0, true);
    passar(e, 8);
    bater(e, rival, eu, 20);
    passar(e, 80);
    ok(!emEspecial(eu) && eu.energy === 100, `${eu.state} com ${eu.energy}`);
  },
  'pausar esquece o especial que estava sendo segurado'(ok) {
    const [e, eu] = duelo({ dist: 300 });
    e.setSpecialHold('p1', 0, true);
    passar(e, 5);
    e.setPaused(true);
    e.setSpecialHold('p1', 0, false);
    e.setPaused(false);
    passar(e, 60);
    ok(!emEspecial(eu) && eu.energy === 100, `${eu.state} com ${eu.energy}`);
  },
  'especial em recarga ou trancado não sai nem gasta a barra ao segurar'(ok) {
    const [e, eu] = duelo({ dist: 300 });
    eu.specialCooldowns[0] = 1;
    segurar(e, 0, 40);
    passar(e, 60);
    ok(!emEspecial(eu) && eu.energy === 100, `recarga: ${eu.state} com ${eu.energy}`);
    const [h, heroi] = duelo({ mode: 'horde', p2Id: 'bucha', dist: 300 });
    ok(h.specialLockLevel(2) > 0, 'o 3º especial devia estar trancado no nível 1');
    segurar(h, 2, 40);
    ok(!emEspecial(heroi) && heroi.energy === 100, `trancado: ${heroi.state} com ${heroi.energy}`);
  },
  'Dash apanhando gasta metade da barra, solta o lutador e empurra sem tirar vida'(ok) {
    for (const p1Id of LENDAS) {
      const [e, eu, rival] = duelo({ p1Id, energia: 60 });
      apanhando(e, rival, eu);
      const antes = eu.energy;
      const vida = rival.hp;
      ok(eu.hitstunFrames > 6, `${p1Id}: já estava solto`);
      e.triggerAction('p1', 'dash');
      passar(e, 2);
      ok(eu.hitstunFrames === 0 && eu.state !== 'hit', `${p1Id}: continuou preso em ${eu.state}`);
      ok(Math.abs(antes - 50 - eu.energy) < 1, `${p1Id}: energia foi de ${antes} para ${eu.energy}`);
      ok(rival.hp === vida, `${p1Id}: tirou ${vida - rival.hp} de vida`);
      passar(e, 14);
      ok(Math.abs(rival.x - eu.x) > 60, `${p1Id}: o rival ficou a ${Math.round(Math.abs(rival.x - eu.x))}`);
    }
  },
  'o escape interrompe o combo: o golpe seguinte não entra'(ok) {
    const [e, eu, rival] = duelo({ energia: 60 });
    apanhando(e, rival, eu);
    e.startBasicAttack(rival);
    e.triggerAction('p1', 'dash');
    passar(e, 2);
    const hp = eu.hp;
    passar(e, 24);
    ok(eu.hp === hp, `perdeu ${hp - eu.hp}`);
  },
  'sem metade da barra o Dash não escapa'(ok) {
    const [e, eu, rival] = duelo({ energia: 20 });
    apanhando(e, rival, eu);
    const antes = eu.energy;
    e.triggerAction('p1', 'dash');
    passar(e, 2);
    ok(eu.hitstunFrames > 0 && eu.energy >= antes, `preso ${eu.hitstunFrames}, energia ${antes} para ${eu.energy}`);
  },
  'Dash apertado antes do golpe não vira escape'(ok) {
    const [e, eu, rival] = duelo({ energia: 80 });
    eu.dashCooldown = 1;
    e.triggerAction('p1', 'dash');
    passar(e, 2);
    apanhando(e, rival, eu);
    ok(eu.hitstunFrames > 0 && eu.energy > 80, `preso ${eu.hitstunFrames}, energia ${eu.energy}`);
  },
  'com a defesa quebrada ou atordoado não dá para escapar'(ok) {
    for (const caso of ['guarda', 'atordoado']) {
      const [e, eu] = duelo({ energia: 100 });
      if (caso === 'guarda') { eu.guardCrushFrames = 45; eu.hitstunFrames = 45; e.setActorState(eu, 'hit', true); } else e.applyStatus(eu, 'stun', 0.65);
      passar(e, 4);
      e.triggerAction('p1', 'dash');
      passar(e, 3);
      ok(eu.hitstunFrames > 0 && eu.energy === 100, `${caso}: preso ${eu.hitstunFrames}, energia ${eu.energy}`);
    }
  },
  'no fim do atordoamento o Dash comum sai sozinho e não gasta a barra'(ok) {
    const [e, eu, rival] = duelo({ energia: 80 });
    bater(e, rival, eu, 20);
    for (let i = 0; i < 60 && eu.hitstunFrames !== 3; i++) passar(e, 1);
    const antes = eu.energy;
    e.triggerAction('p1', 'dash');
    passar(e, 6);
    ok(eu.state === 'dash' && eu.energy >= antes, `${eu.state}, energia ${antes} para ${eu.energy}`);
  },
  'na Horda o escape empurra quem está perto, dos dois lados, e não quem está longe'(ok) {
    const [e, eu, mob] = duelo({ mode: 'horde', p2Id: 'bucha', dist: 40, energia: 80 });
    const atras = e.createActor('m2', 'bucha', 'p2', -40, 1, true);
    const longe = e.createActor('m3', 'bucha', 'p2', 260, -1, true);
    e.enemies.push(atras, longe);
    apanhando(e, mob, eu);
    const x = [mob.x, atras.x, longe.x];
    e.triggerAction('p1', 'dash');
    passar(e, 16);
    ok(mob.x > x[0] + 15 && atras.x < x[1] - 15, `andaram ${Math.round(mob.x - x[0])} e ${Math.round(atras.x - x[1])}`);
    ok(Math.abs(longe.x - x[2]) < 2, `o de longe andou ${longe.x - x[2]}`);
  },
  'na luta entre duas pessoas o P2 tem o mesmo especial forte e o mesmo escape'(ok) {
    const [e, eu, rival] = duelo({ opponentType: 'p2', dist: 300 });
    rival.energy = 100;
    segurar(e, 0, 16, 'p2');
    ok(rival.state === 'special1' && rival.energy < 5, `forte: ${rival.state} com ${rival.energy}`);
    const [e2, eu2, rival2] = duelo({ opponentType: 'p2' });
    rival2.energy = 60;
    apanhando(e2, eu2, rival2);
    e2.triggerAction('p2', 'dash');
    passar(e2, 2);
    ok(rival2.hitstunFrames === 0 && rival2.energy < 30, `escape: preso ${rival2.hitstunFrames}, energia ${rival2.energy}`);
    const tirou = (j) => {
      const [l] = duelo({ opponentType: 'p2', p2Id: 'curupira', dist: 60 });
      const [quem, alvo] = j === 'p1' ? [l.p1, l.enemies[0]] : [l.enemies[0], l.p1];
      quem.energy = 100;
      alvo.maxHp = alvo.hp = 1e6;
      segurar(l, 0, 16, j);
      let t = 0;
      passar(l, 150, () => { if (!t) t = 1e6 - alvo.hp; });
      return t;
    };
    ok(tirou('p1') === tirou('p2') && tirou('p2') > 0, `P1 tira ${tirou('p1')}, P2 tira ${tirou('p2')}`);
  },
  'a CPU continua gastando a barra cheia sozinha e nunca usa o escape de quem joga'(ok) {
    let gastou = 0;
    let escapou = 0;
    let antes = 0;
    jogar({
      robo: 'apertador', difficulty: 'normal', semente: 5, maxSeg: 60,
      aoQuadro: (e) => {
        const cpu = e.enemies[0];
        if (antes === 100 && cpu.energy < 20 && emEspecial(cpu)) gastou += 1;
        if (antes - cpu.energy > 45 && antes - cpu.energy < 55) escapou += 1;
        antes = cpu.energy;
      },
    });
    ok(gastou > 0 && escapou === 0, `gastou ${gastou} vezes, escapou ${escapou}`);
  },
  'a tela sabe quando dá para escapar e quando segurar o especial'(ok) {
    let foto;
    const [e, eu, rival] = duelo({ energia: 60, onSnapshot: (s) => { foto = s; } });
    e.emitSnapshot();
    ok(!foto.p1.escapeReady && !foto.p1.overdriveReady, 'avisou sem precisar');
    apanhando(e, rival, eu);
    e.emitSnapshot();
    ok(foto.p1.escapeReady, 'não avisou que dá para escapar');
    eu.energy = 30;
    e.emitSnapshot();
    ok(!foto.p1.escapeReady, 'avisou sem energia');
    eu.energy = 100;
    e.emitSnapshot();
    ok(foto.p1.overdriveReady, 'não avisou a barra cheia');
  },
  'na equipe cada pessoa vê a própria energia, com a marca de metade; a CPU não mostra'(ok) {
    const e = criarLuta({ mode: 'horde', p1Id: 'curupira', squad: ['musg', 'cuca'].map((characterId) => ({ characterId, palette: 'original', team: 'p1' })) });
    passar(e, 2);
    e.squad[0].cpu = false;
    e.squad[1].cpu = true;
    // Desenha a luta de verdade e anota os retângulos que ficam em cima deste lutador
    const barras = (actor, energia) => {
      actor.energy = energia;
      const linhas = [], pintar = e.ctx.fillRect, centro = Math.round(actor.x - Math.round(e.cameraX) + 320);
      e.ctx.fillRect = function (x, y, w, h) { if (h === 2 && x >= centro - 20 && x <= centro + 20) linhas.push({ cor: String(this.fillStyle).toUpperCase(), x, w, h }); pintar.call(this, x, y, w, h); };
      e.renderFrame();
      delete e.ctx.fillRect;
      return linhas;
    };
    const [pessoa, cpu] = e.squad.map((m) => m.actor);
    [e.p1.x, pessoa.x, cpu.x] = [0, -120, 120];
    const cheia = barras(pessoa, 100), meia = barras(pessoa, 50), daCpu = barras(cpu, 100);
    const azul = (l) => l.find((b) => b.cor === '#4BD9FF' || b.cor === '#FFE047')?.w ?? 0;
    ok(azul(cheia) === 40 && azul(meia) === 20, `energia: cheia ${azul(cheia)}, meia ${azul(meia)}`);
    ok(cheia.some((b) => b.w === 1), 'sem a marca de metade');
    ok(azul(daCpu) === 0, 'a CPU mostrou energia');
  },
  'controle: segurar o botão do especial solta a versão forte e o toque não gasta'(ok) {
    const [especial1] = saveManager.getSave().preferences.gamepadMap.special1;
    const controle = { index: 0, id: 'teste', connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    const apertar = (sim) => { controle.buttons[especial1] = { pressed: sim, value: +sim }; };
    navigator.getGamepads = () => [controle];
    for (const [quadros, gasta] of [[17, true], [5, false]]) {
      const [e, eu] = duelo({ dist: 300 });
      delete e.pollGamepadSlot; // volta a ler os controles
      passar(e, 2);
      apertar(true);
      passar(e, quadros);
      apertar(false);
      passar(e, 3);
      ok(eu.state === 'special1' && (gasta ? eu.energy < 5 : eu.energy === 100), `${quadros} quadros: ${eu.state} com ${eu.energy}`);
    }
    navigator.getGamepads = () => [];
  },
};
