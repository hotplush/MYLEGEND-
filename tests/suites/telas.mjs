/** Abre o jogo de verdade, toca nos botões e chega na luta e no resultado. */
const TELA = { width: 1280, height: 800 };

async function abrirJogo({ url, pagina }, { lang = 'pt', semVencer = false, tamanho = TELA } = {}) {
  const p = await pagina({ viewport: tamanho });
  await p.goto(`${url}#lang=${lang}`);
  await p.locator('button').first().waitFor({ timeout: 20000 });
  await p.evaluate(async (vencer) => {
    const { saveManager } = await import('/src/engine/saveManager.ts');
    saveManager.isFighterUnlocked = () => true;
    const { PixelCombatEngine: E } = await import('/src/engine/combatEngine.ts');
    const antes = E.prototype.fixedUpdate;
    E.prototype.fixedUpdate = function (dt) {
      window.__e = this;
      if (window.__acabar && !this.outcome && (this.fightRoundPhase === 'fighting' || this.config.mode === 'horde')) {
        for (const a of vencer ? this.enemies : [this.p1, ...this.allies]) if (a.hp > 0) { a.hp = 0; this.handleActorDeath(a, 100); }
      }
      antes.call(this, dt);
    };
  }, !semVencer);
  p.tocar = async (texto) => {
    await p.locator('button', { hasText: texto }).first().click({ timeout: 8000 });
    await p.waitForTimeout(450);
  };
  return p;
}
const IR = {
  arcade: async (p) => { await p.tocar(/arcade/i); await p.tocar('MODO ARCADE'); },
  horde: async (p) => { await p.tocar(/horda/i); await p.tocar('MODO HORDA'); await p.tocar(/JOGAR|ESCOLHER|LUTAR/); },
  fight: async (p) => { await p.tocar(/^\s*FIGHT/); await p.tocar(/versus/i); },
};
async function lutar(p) {
  await p.tocar(/CONFIRMAR/);
  if (!(await p.evaluate(() => Boolean(window.__e)))) await p.locator('button', { hasText: /CONFIRMAR|LUTAR/ }).first().click({ timeout: 1500 }).catch(() => {});
  // A tela de VS espera até 25 s pelos sprites: numa máquina lenta a Horda Infinita passa de 20
  await p.waitForFunction(() => window.__e, null, { timeout: 40000 });
}
async function acabar(p) {
  await p.evaluate(() => { window.__acabar = true; });
  await p.waitForSelector('.gm-outcome-overlay', { timeout: 40000 });
}
/** Botões visíveis que saem da tela. */
const foraDaTela = (p) => p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => {
  const r = b.getBoundingClientRect();
  return r.width > 0 && (r.left < -2 || r.right > innerWidth + 2);
}).map((b) => b.innerText.slice(0, 30)));

const testes = {};
for (const [modo, perder] of [['arcade', false], ['fight', false], ['horde', true]]) {
  testes[`${modo}: do menu até o resultado`] = async (ok, amb) => {
    const p = await abrirJogo(amb, { semVencer: perder });
    await IR[modo](p);
    await lutar(p);
    await acabar(p);
    ok(p.erros.length === 0, p.erros.join(' | '));
  };
}
testes['equipe de 4 e luta 2x2 pela tela'] = async (ok, amb) => {
  await Promise.all([['horde', 3], ['fight', 1]].map(async ([modo, toques]) => {
    const p = await abrirJogo(amb);
    await IR[modo](p);
    for (let i = 0; i < toques; i++) await p.tocar(/SÓ EU|EQUIPE DE|LUTA 1x1/);
    const fora = await foraDaTela(p);
    ok(fora.length === 0, `botões fora da tela: ${fora}`);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/equipe-${modo}.png` });
    await lutar(p);
    await p.waitForTimeout(3500);
    const lados = await p.evaluate(() => [1 + window.__e.allies.filter((a) => !a.isSummon).length, window.__e.enemies.length]);
    ok(lados[0] === toques + 1 && (modo === 'horde' || lados[1] === 2), `entrou com ${lados.join(' x ')}`);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/luta-${modo}.png` });
    await acabar(p);
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['Horda Infinita pela tela: carta, mergulho no toque, resultado e recorde no mapa'] = async (ok, amb) => {
  const p = await abrirJogo(amb, { semVencer: true, tamanho: { width: 844, height: 390 } });
  await p.evaluate(async () => {
    const { saveManager: s } = await import('/src/engine/saveManager.ts');
    for (let i = 0; i < 3; i++) s.recordBiomeClear(i, { stars: [true, false, false], timeSec: 90, score: 1, difficulty: 'normal' });
  });
  await p.tocar(/horda/i); await p.tocar('MODO HORDA'); await p.tocar('HORDA INFINITA'); await p.tocar(/JOGAR/);
  await lutar(p);
  // Um toque na tela para os controles aparecerem; depois pula, puxa o direcional para baixo e ataca
  await p.touchscreen.tap(422, 60);
  await p.locator('.touch-joystick-base').waitFor({ timeout: 8000 });
  await p.evaluate(() => { const e = window.__e; e.p1.maxHp = e.p1.hp = 1e6; const cair = e.landDive; e.landDive = function (a) { window.__mergulhou = true; cair.call(this, a); }; });
  await p.waitForFunction(() => { const e = window.__e; return e.p1.y === 0 && e.p1.hitstunFrames <= 0 && e.enemies.length > 0; }, null, { timeout: 15000 });
  await p.evaluate(() => {
    const base = document.querySelector('.touch-joystick-base');
    const r = base.getBoundingClientRect();
    const ev = (tipo, dy) => base.dispatchEvent(new PointerEvent(tipo, { bubbles: true, pointerId: 7, isPrimary: true, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 + dy }));
    base.setPointerCapture = () => {};
    window.__e.runModularAI = () => {}; // ninguém interrompe o pulo
    ev('pointerdown', -r.height * 0.4);
    setTimeout(() => ev('pointermove', r.height * 0.4), 180);
  });
  await p.waitForFunction(() => window.__e.p1Input.downHeld && window.__e.p1.y < -14, null, { timeout: 6000 });
  await p.evaluate(() => window.__e.triggerAction('p1', 'attack'));
  await p.waitForFunction(() => window.__mergulhou, null, { timeout: 6000 }).catch(() => ok(false, 'direcional para baixo + ataque não mergulhou'));
  // Vence a onda e escolhe uma carta
  await p.evaluate(() => { const e = window.__e; e.stageManager.spawnQueue = []; for (const m of e.enemies) if (m.state !== 'death') { m.hp = 0; e.handleActorDeath(m, 10); } });
  await p.locator('.gm-upgrade-card-btn').nth(2).waitFor({ timeout: 15000 });
  await p.waitForTimeout(400);
  const cabe = await p.evaluate(() => { const [t, ...c] = [document.querySelector('.gm-upgrade-eyebrow'), ...document.querySelectorAll('.gm-upgrade-card-btn')].map((x) => x.getBoundingClientRect()); return t.top >= 0 && c.every((r) => r.bottom <= innerHeight); });
  ok(cabe, 'as cartas não cabem na tela do celular');
  await p.locator('.gm-upgrade-card-btn').nth(1).click();
  await p.waitForFunction(() => window.__e.stageManager.waveIndex === 1 && Object.keys(window.__e.blessings).length === 1, null, { timeout: 5000 });
  await acabar(p);
  ok(/ONDA 2/.test(await p.locator('.gm-outcome-overlay').innerText()), 'o resultado não mostra a onda');
  await p.waitForTimeout(800);
  await p.tocar('MAPA');
  ok(/onda 2/i.test(await p.locator('.gm-map-node.is-endless').innerText()), 'o recorde não aparece no mapa');
  ok(p.erros.length === 0, p.erros.join(' | '));
};
testes['modo desenvolvedor: 5 toques e a senha abrem tudo, sair devolve o progresso'] = async (ok, amb) => {
  await Promise.all([{ width: 1152, height: 720 }, { width: 844, height: 390 }].map(async (tamanho) => {
    const p = await amb.pagina({ viewport: tamanho });
    await p.goto(`${amb.url}#lang=pt`);
    await p.locator('button').first().waitFor({ timeout: 20000 });
    const foto = (nome) => amb.fotos && p.screenshot({ path: `${amb.fotos}/${nome}-${tamanho.width}.png` });
    const ir = async (texto) => { await p.locator('button', { hasText: texto }).first().click({ timeout: 8000 }); await p.waitForTimeout(400); };
    const naSelecao = async () => {
      await ir(/horda/i); await ir('MODO HORDA'); await ir(/JOGAR/);
      const texto = await p.locator('.gm-select-screen, .gm-sel-footer').last().innerText();
      return /NORMAL|DIFÍCIL|INSANO/.test(texto);
    };
    const abertos = () => p.evaluate(async () => { const { saveManager: s } = await import('/src/engine/saveManager.ts'); return ['cuca', 'musg', 'soul_reaper'].filter((c) => s.isFighterUnlocked(c)).length; });
    ok(!(await naSelecao()), 'a dificuldade aparece para o jogador');
    ok(await p.locator('button', { hasText: 'EVOLUIR GOLPES' }).isVisible(), 'sem o botão de evoluir');
    await foto('selecao-sem-dificuldade');
    await p.reload();
    await p.locator('.gm-gear-btn').click();
    for (let i = 0; i < 4; i++) await p.locator('.gm-settings-title').click();
    ok((await p.locator('.gm-dev-key').count()) === 0, 'abriu com 4 toques');
    await p.locator('.gm-settings-title').click();
    await p.locator('.gm-dev-key').fill('1111');
    ok(/Senha errada/.test(await p.locator('.gm-dev-row').innerText()) && (await abertos()) === 0, 'aceitou senha errada');
    await foto('dev-senha');
    await p.locator('.gm-dev-key').fill('2027');
    ok((await abertos()) === 3, 'não abriu os lutadores');
    await foto('dev-ligado');
    ok(await p.evaluate(() => document.querySelector('.gm-settings-done-btn').getBoundingClientRect().bottom <= innerHeight), 'CONCLUIR saiu da tela');
    await ir('CONCLUIR');
    ok(/MODO DESENVOLVEDOR/.test(await p.locator('.gm-title-footer').innerText()), 'a tela inicial não avisa');
    ok(await naSelecao(), 'sem a dificuldade no modo desenvolvedor');
    ok((await foraDaTela(p)).length === 0, 'botão fora da tela');
    await foto('dev-selecao');
    ok(await p.evaluate(() => {
      const r = [...document.querySelectorAll('.gm-sel-footer button')].map((b) => b.getBoundingClientRect()).sort((a, b) => a.left - b.left);
      return r.every((q, i) => i === 0 || q.left >= r[i - 1].right || q.top >= r[i - 1].bottom || q.bottom <= r[i - 1].top);
    }), 'botões do rodapé um em cima do outro');
    // Fechar e abrir: continua ligado
    await p.reload();
    await p.locator('.gm-gear-btn').click();
    ok((await abertos()) === 3, 'desligou ao reabrir');
    await ir('SAIR DO MODO');
    ok((await abertos()) === 0, 'sair não devolveu o progresso');
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['treino pela tela: virar rápido no toque, cair e voltar, REINICIAR'] = async (ok, amb) => {
  const p = await abrirJogo(amb, { tamanho: { width: 1152, height: 720 } });
  await p.tocar(/^\s*FIGHT/); await p.tocar('TREINO');
  await lutar(p);
  await p.touchscreen.tap(576, 300);
  const base = p.locator('.touch-joystick-base');
  await base.waitFor({ timeout: 8000 });
  const r = await base.boundingBox();
  const dedo = (tipo, x, dy = 0) => base.dispatchEvent(tipo, { pointerId: 7, isPrimary: true, bubbles: true, clientX: r.x + r.width / 2 + x, clientY: r.y + r.height / 2 + dy });
  const lado = () => p.evaluate(() => window.__e.p1Input.moveX);
  await dedo('pointerdown', -20);
  await dedo('pointermove', -110);
  ok((await lado()) === -1, 'não foi para a esquerda');
  await dedo('pointermove', -72);
  ok((await lado()) === 1, `voltar 38 px não virou (${await lado()})`);
  if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/treino.png` });
  // Passou o dedo para fora do círculo: o controle não solta
  await dedo('pointermove', 60, 90);
  ok((await lado()) === 1, 'soltou fora do círculo');
  await dedo('pointerup', 60, 90);
  ok((await lado()) === 0, 'não parou ao soltar');
  await p.evaluate(() => { const e = window.__e; e.p1.hp = 0; e.handleActorDeath(e.p1, 100); });
  await p.waitForFunction(() => window.__e.p1.state !== 'death' && window.__e.p1.hp === window.__e.p1.maxHp, null, { timeout: 8000 }).catch(() => ok(false, 'ficou congelado depois de cair'));
  await p.evaluate(() => { window.__e.p1.hp = 100; });
  await p.locator('button', { hasText: 'REINICIAR' }).click();
  ok(await p.evaluate(() => window.__e.p1.hp === window.__e.p1.maxHp), 'REINICIAR não encheu a vida');
  ok((await foraDaTela(p)).length === 0, 'botão fora da tela');
  ok(p.erros.length === 0, p.erros.join(' | '));
};
testes['resultado da Horda leva à evolução dos golpes'] = async (ok, amb) => {
  await Promise.all([{ width: 1152, height: 720 }, { width: 844, height: 390 }].map(async (tamanho) => {
    const p = await abrirJogo(amb, { semVencer: true, tamanho });
    await p.evaluate(async () => { const { saveManager: s } = await import('/src/engine/saveManager.ts'); s.getSave().campaign.xp.curupira = 700; });
    await IR.horde(p);
    await lutar(p);
    await acabar(p);
    await p.waitForTimeout(600);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/resultado-evoluir-${tamanho.width}.png` });
    const cabe = await p.evaluate(() => [...document.querySelectorAll('.gm-outcome-actions button')].every((b) => { const q = b.getBoundingClientRect(); return q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; }));
    ok(cabe, `botões do resultado não cabem em ${tamanho.width}`);
    await p.tocar(/EVOLUIR GOLPES/);
    await p.locator('.gm-evo-buy').nth(1).click();
    ok(await p.evaluate(async () => (await import('/src/engine/saveManager.ts')).saveManager.getSkillRanks('curupira')[1] === 1), 'não evoluiu');
    await p.locator('.gm-evo .gm-sel-back-btn').click();
    ok(await p.locator('.gm-outcome-actions').isVisible(), 'não voltou ao resultado');
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['evoluir um golpe pela tela'] = async (ok, amb) => {
  await Promise.all([{ width: 1280, height: 800 }, { width: 844, height: 390 }].map(async (tamanho) => {
    const p = await abrirJogo(amb, { tamanho });
    await p.evaluate(async () => { const { saveManager: s } = await import('/src/engine/saveManager.ts'); s.getSave().campaign.xp.curupira = 700; });
    await IR.horde(p);
    await p.tocar(/^EVOLUIR/);
    await p.locator('.gm-evo-buy').nth(1).click();
    await p.waitForTimeout(700);
    const r = await p.evaluate(async () => {
      const { saveManager: s } = await import('/src/engine/saveManager.ts');
      // Nada pode transbordar da coluna nem ficar por cima do botão
      const vaza = [...document.querySelectorAll('.gm-evo-track')].filter((c) => {
        const lista = c.querySelector('.gm-evo-steps');
        const fim = Math.max(...[...lista.children].map((li) => li.getBoundingClientRect().bottom));
        return fim > c.querySelector('.gm-evo-buy').getBoundingClientRect().top + 1 || c.getBoundingClientRect().bottom > innerHeight;
      }).length;
      return { ranks: String(s.getSkillRanks('curupira')), vaza };
    });
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/evolucao-${tamanho.width}.png` });
    ok(r.ranks === '0,1,0,0', `gravou ${r.ranks}`);
    ok(r.vaza === 0, `${r.vaza} coluna(s) com texto por cima do botão em ${tamanho.width}x${tamanho.height}`);
    ok((await foraDaTela(p)).length === 0, 'botão fora da tela');
    await p.locator('.gm-evo .gm-sel-back-btn').click();
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['a seleção e a pausa explicam o jeito de lutar de cada lenda'] = async (ok, amb) => {
  await Promise.all([{ width: 1152, height: 720 }, { width: 844, height: 390 }].map(async (tamanho) => {
    const p = await abrirJogo(amb, { tamanho });
    await IR.fight(p);
    const nomes = new Set();
    for (const lenda of ['CEIFADOR', 'CABOCLO', 'CUCA', 'CURUPIRA']) {
      await p.locator(`[role="listbox"] [aria-label^="${lenda}"]`).first().click();
      await p.locator('.gm-sel-skill-tab').first().click();
      await p.waitForTimeout(250);
      const r = await p.evaluate(() => {
        const d = document.querySelector('.gm-sel-skill-desc');
        return { nome: document.querySelector('.gm-sel-skill-name').textContent, texto: d.textContent, corta: d.scrollHeight > d.clientHeight + 1, fora: d.getBoundingClientRect().bottom > innerHeight };
      });
      nomes.add(r.nome);
      ok(/Segure: /.test(r.texto), `${lenda}: não explica o golpe carregado: ${r.texto}`);
      ok(!r.corta && !r.fora, `${lenda}: texto cortado em ${tamanho.width}x${tamanho.height}`);
      if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/estilo-${lenda}-${tamanho.width}.png` });
    }
    // Nenhum botão pode ficar em cima do texto, sozinho ou com parceiro
    const coberto = () => p.evaluate(() => {
      const c = (e) => e.getBoundingClientRect();
      const d = c(document.querySelector('.gm-sel-skill-desc'));
      return [...document.querySelectorAll('.gm-sel-team > *')].filter((b) => { const r = c(b); return r.left < d.right && r.right > d.left && r.top < d.bottom && r.bottom > d.top; }).map((b) => b.innerText);
    });
    ok((await coberto()).length === 0, `em cima do texto em ${tamanho.width}: ${await coberto()}`);
    await p.locator('.gm-sel-team-btn.is-size').click();
    ok((await coberto()).length === 0, `2x2, em cima do texto em ${tamanho.width}: ${await coberto()}`);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/estilo-2x2-${tamanho.width}.png` });
    await p.locator('.gm-sel-team-btn.is-size').click();
    ok(nomes.size === 4, `nomes repetidos: ${[...nomes].join(', ')}`);
    await lutar(p);
    await p.waitForTimeout(400);
    await p.keyboard.press('Escape');
    await p.locator('button', { hasText: /GOLPES/ }).first().click({ timeout: 8000 });
    const lista = await p.locator('.gm-pause-movelist').innerText();
    ok(/Segure: /.test(lista) && /A LENDA/i.test(lista), `pausa não explica o estilo: ${lista.slice(0, 200)}`);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/estilo-pausa-${tamanho.width}.png` });
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['progresso com problema avisa no menu e fecha com um toque'] = async (ok, amb) => {
  const p = await amb.pagina();
  await p.goto(amb.url + 'package.json');
  await p.evaluate(() => localStorage.setItem('grimm_mara_save_v2', '{"version":3}'));
  await p.goto(amb.url);
  const aviso = p.locator('.gm-save-notice');
  await aviso.waitFor();
  if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/aviso-save.png` });
  await aviso.click();
  ok((await aviso.count()) === 0, 'não fechou');
  ok((await p.evaluate(() => localStorage.getItem('grimm_mara_save_v2'))) === '{"version":3}', 'gravou por cima');
  ok(p.erros.length === 0, p.erros.join(' | '));
};
testes['guardar e restaurar o progresso pelas configurações'] = async (ok, amb) => {
  const p = await abrirJogo(amb);
  await p.evaluate(async () => { const { saveManager: s } = await import('/src/engine/saveManager.ts'); s.getSave().campaign.xp.musg = 777; });
  await p.locator('button[aria-label*="onfigura"], button[title*="onfigura"], button:has-text("CONFIGURA")').first().click({ timeout: 8000 });
  await p.waitForTimeout(500);
  await p.tocar(/GUARDAR/);
  const codigo = await p.locator('.gm-save-backup-panel textarea, .gm-save-backup-row textarea, [class*="gm-save-backup"] textarea').first().inputValue();
  ok(codigo.startsWith('GRIMMMARA.2.'), `código estranho: ${codigo.slice(0, 20)}`);
  if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/backup.png` });
  ok(p.erros.length === 0, p.erros.join(' | '));
};
/** Configurações abertas pelo menu inicial. */
const abrirConfig = async (p) => { await p.locator('button[aria-label*="onfigura"], button[title*="onfigura"], button:has-text("CONFIGURA")').first().click({ timeout: 8000 }); await p.locator('.gm-settings-sheet').waitFor(); };
testes['painel de desempenho: desligado de fábrica, liga nas configurações e aparece na luta'] = async (ok, amb) => {
  await Promise.all([{ width: 1152, height: 720 }, { width: 844, height: 390 }].map(async (tamanho) => {
    const p = await abrirJogo(amb, { tamanho });
    const ligado = () => p.evaluate(async () => (await import('/src/engine/saveManager.ts')).saveManager.getSave().preferences.perfPanel);
    ok((await ligado()) === false, `de fábrica: ${await ligado()}`);
    await abrirConfig(p);
    await p.locator('.gm-setting-row', { hasText: 'PAINEL DE DESEMPENHO' }).locator('button').click();
    ok((await ligado()) === true, 'não gravou');
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/config-${tamanho.width}.png` });
    await p.tocar(/CONCLUIR/);
    await IR.horde(p);
    await lutar(p);
    await p.touchscreen.tap(tamanho.width / 2, tamanho.height / 2);
    const painel = p.locator('.gm-perf');
    await painel.waitFor({ timeout: 8000 });
    await p.waitForFunction(() => /\d+ q\/s/.test(document.querySelector('.gm-perf').innerText), null, { timeout: 8000 });
    const texto = await painel.innerText();
    for (const parte of [/pior/i, /lógica/i, /desenho/i, /inimigos/i, /efeitos/i, /imagens/i]) ok(parte.test(texto), `faltou ${parte}: ${texto}`);
    await p.waitForTimeout(2500);
    // Não pode sair da tela, cobrir botão nem receber toque
    const problema = await p.evaluate(() => {
      const r = document.querySelector('.gm-perf').getBoundingClientRect();
      if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) return 'fora da tela';
      if (getComputedStyle(document.querySelector('.gm-perf')).pointerEvents !== 'none') return 'recebe toque';
      const b = [...document.querySelectorAll('.hud-layer button, .touch-joystick-base')].find((x) => { const q = x.getBoundingClientRect(); return q.width > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; });
      return b ? `em cima de "${b.innerText || b.className}"` : '';
    });
    ok(!problema, `${tamanho.width}: ${problema}`);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/painel-${tamanho.width}.png` });
    // Vence as ondas de verdade: carta entre elas, prêmios no fim e o resultado mais cheio de todos
    const resumo = p.locator('.gm-perf-summary');
    await p.evaluate(() => { window.__acabar = true; });
    const fim = Date.now() + 40000;
    while (!(await resumo.count()) && Date.now() < fim) {
      await p.locator('.gm-upgrade-card-btn, .gm-reveal').first().click({ timeout: 700 }).catch(() => {});
      await p.waitForTimeout(200);
    }
    ok(/q\/s/.test(await resumo.innerText({ timeout: 2000 })), 'sem resumo no fim da luta');
    const cabe = await p.evaluate(() => { const r = document.querySelector('.gm-perf-summary').getBoundingClientRect(); const a = document.querySelector('.gm-outcome-actions').getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0 && (r.top >= a.bottom - 1 || r.bottom <= a.top + 1); });
    ok(cabe, `${tamanho.width}: o resumo não cabe na tela`);
    await resumo.locator('button').click();
    await resumo.locator('[role=status]').waitFor({ timeout: 3000 }).catch(() => ok(false, 'não avisou que copiou'));
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/resumo-${tamanho.width}.png` });
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['relatório: conta as falhas e mostra o texto para copiar'] = async (ok, amb) => {
  const p = await abrirJogo(amb);
  await p.evaluate(() => { setTimeout(() => { throw new Error('erro solto'); }); void Promise.reject(new Error('promessa quebrada')); });
  await p.waitForTimeout(300);
  await abrirConfig(p);
  const linha = p.locator('.gm-setting-row', { hasText: 'RELATÓRIO DO JOGO' });
  await linha.locator('button').first().click();
  const texto = await linha.locator('textarea').inputValue({ timeout: 3000 });
  ok(/erro solto/.test(texto) && /promessa quebrada/.test(texto), `faltou falha: ${texto}`);
  ok(/title/.test(texto), `faltou a tela: ${texto}`);
  await p.waitForTimeout(300);
  const visivel = await linha.locator('[role=status]').evaluate((e) => { const r = e.getBoundingClientRect(); const l = e.closest('.gm-settings-scroll').getBoundingClientRect(); return e.innerText.length > 0 && r.top >= l.top && r.bottom <= l.bottom; });
  ok(visivel, 'o aviso de copiado ficou escondido');
  if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/relatorio.png` });
  ok((await foraDaTela(p)).length === 0, 'botão fora da tela');
};
testes['energia pela tela: toque, segurar o especial, ESCAPAR no botão do Dash e teclado'] = async (ok, amb) => {
  await Promise.all([{ width: 844, height: 390 }, { width: 1152, height: 720 }].map(async (tamanho) => {
    const onde = `${tamanho.width}x${tamanho.height}`;
    const p = await abrirJogo(amb, { tamanho });
    await IR.arcade(p);
    await lutar(p);
    await p.touchscreen.tap(tamanho.width / 2, tamanho.height / 2);
    const especial = p.locator('.rad-slot-sp1');
    const dash = p.locator('.rad-slot-dash');
    await especial.waitFor({ timeout: 8000 });
    await p.waitForFunction(() => window.__e.fightRoundPhase === 'fighting', null, { timeout: 20000 });
    await p.evaluate(() => {
      const e = window.__e;
      e.runModularAI = () => {}; // o rival não atrapalha
      e.eruptionTimer = 1e9;
      e.p1.maxHp = e.p1.hp = e.enemies[0].maxHp = e.enemies[0].hp = 1e6;
    });
    const encher = () => p.evaluate(() => { const e = window.__e; e.p1.energy = 100; e.p1.x = -150; e.p1.vx = 0; e.enemies[0].x = 150; e.p1.specialCooldowns = [0, 0, 0]; });
    const livre = () => p.waitForFunction(() => window.__e.p1.state === 'idle', null, { timeout: 8000 });
    const apertar = (onde, tipo) => onde.dispatchEvent(tipo, { pointerId: 5, isPrimary: true, bubbles: true });

    ok((await p.locator('.gm-hud-notch').count()) === 1, `${onde}: a marca de metade devia aparecer só na barra de quem joga`);
    await encher();
    const aviso = p.locator('.gm-hud-status-tag', { hasText: /SEGURE O ESPECIAL/ });
    await aviso.waitFor({ timeout: 4000 });
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/energia-cheia-${onde}.png` });

    // Toque curto: sai o golpe, a barra fica
    await apertar(especial, 'pointerdown');
    await apertar(especial, 'pointerup');
    await p.waitForFunction(() => window.__e.p1.state === 'special1', null, { timeout: 4000 }).catch(() => ok(false, `${onde}: o toque não soltou o especial`));
    await livre();
    ok((await p.evaluate(() => window.__e.p1.energy)) === 100, `${onde}: o toque gastou a barra`);

    // Segurar: a barra vai toda
    await encher();
    await apertar(especial, 'pointerdown');
    await p.waitForFunction(() => window.__e.p1.energy < 10, null, { timeout: 4000 }).catch(() => ok(false, `${onde}: segurar não deixou o especial forte`));
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/energia-forte-${onde}.png` });
    await apertar(especial, 'pointerup');
    await livre();

    // Apanhando com energia: o botão do Dash vira ESCAPAR, mesmo com o Dash em recarga
    await p.evaluate(() => {
      const e = window.__e;
      const [eu, rival] = [e.p1, e.enemies[0]];
      eu.x = 0; rival.x = 44; rival.facing = -1; eu.energy = 70; eu.dashCooldown = 0.9;
      window.__preso = setInterval(() => { if (eu.hitstunFrames < 12) { eu.hitstunFrames = 40; e.setActorState(eu, 'hit', true); } }, 5);
    });
    await dash.filter({ hasText: 'ESCAPAR' }).waitFor({ timeout: 4000 }).catch(() => ok(false, `${onde}: o botão não virou ESCAPAR`));
    // Texto legível: dentro da tela, sem o círculo do botão cortar e sem cair em cima de outro botão
    const cabe = await dash.evaluate((b) => {
      const c = b.getBoundingClientRect();
      const tag = b.querySelector('.rad-sub-tag');
      const r = document.createRange();
      r.selectNodeContents(tag);
      const x = r.getBoundingClientRect();
      const [cx, cy, meio] = [(c.left + c.right) / 2, (c.top + c.bottom) / 2, (x.top + x.bottom) / 2];
      const cortado = getComputedStyle(b).overflow !== 'visible' && [x.left, x.right].some((q) => Math.hypot(q - cx, meio - cy) > c.width / 2);
      const outros = [...document.querySelectorAll('.rad-btn')].filter((o) => o !== b).map((o) => o.getBoundingClientRect());
      const bate = outros.some((o) => x.left < o.right && x.right > o.left && x.top < o.bottom && x.bottom > o.top);
      return !cortado && !bate && x.left >= 0 && x.right <= innerWidth && x.top >= 0 && parseFloat(getComputedStyle(tag).fontSize) >= 9;
    });
    ok(cabe, `${onde}: ESCAPAR cortado, pequeno ou em cima de outro botão`);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/energia-escapar-${onde}.png` });
    await p.evaluate(() => { clearInterval(window.__preso); });
    await apertar(dash, 'pointerdown');
    await p.waitForFunction(() => window.__e.p1.energy < 40 && window.__e.p1.hitstunFrames === 0, null, { timeout: 4000 }).catch(() => ok(false, `${onde}: o botão não escapou`));
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/energia-escapou-${onde}.png` });
    await livre();

    // Teclado: segurar K
    await encher();
    await p.keyboard.down('k');
    await p.waitForFunction(() => window.__e.p1.energy < 10, null, { timeout: 4000 }).catch(() => ok(false, `${onde}: segurar K não deixou forte`));
    await p.keyboard.up('k');
    await livre();
    await encher();
    await p.keyboard.press('k', { delay: 40 });
    await p.waitForFunction(() => window.__e.p1.state === 'special1', null, { timeout: 4000 }).catch(() => ok(false, `${onde}: a tecla K não soltou o especial`));
    await livre();
    ok((await p.evaluate(() => window.__e.p1.energy)) === 100, `${onde}: tocar K gastou a barra`);
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['erro na tela mostra aviso e volta ao início sem perder o progresso'] = async (ok, amb) => {
  const p = await abrirJogo(amb, { tamanho: { width: 844, height: 390 } });
  await p.evaluate(async () => { const { saveManager: s } = await import('/src/engine/saveManager.ts'); s.getSave().campaign.xp.musg = 777; s.updatePreferences({}); });
  await IR.fight(p);
  await lutar(p);
  await p.evaluate(() => { window.__e.fixedUpdate = () => { throw new Error('motor quebrado'); }; });
  const aviso = p.locator('.gm-crash');
  await aviso.waitFor({ timeout: 8000 });
  ok(/progresso/i.test(await aviso.innerText()), await aviso.innerText());
  if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/erro.png` });
  await aviso.locator('button', { hasText: /RELATÓRIO/ }).click();
  const texto = await aviso.locator('textarea').inputValue();
  ok(/motor quebrado/.test(texto) && /combat/.test(texto), `relatório: ${texto}`);
  await aviso.locator('button', { hasText: /VOLTAR/ }).click();
  await p.locator('.gm-crash').waitFor({ state: 'detached', timeout: 8000 });
  await p.locator('button', { hasText: /HORDA/i }).first().waitFor({ timeout: 20000 });
  ok((await p.evaluate(async () => (await import('/src/engine/saveManager.ts')).saveManager.getSave().campaign.xp.musg)) === 777, 'perdeu o progresso');
};
testes['se o jogo não carregar, aparece o aviso em vez de tela preta'] = async (ok, amb) => {
  const p = await amb.pagina({ viewport: { width: 1152, height: 720 } });
  await p.route('**/src/App.tsx*', (r) => r.fulfill({ contentType: 'text/javascript', body: 'throw new Error("arquivo estragado")' }));
  await p.goto(`${amb.url}#lang=pt`);
  await p.locator('.gm-crash').waitFor({ timeout: 10000 });
  ok(/arquivo estragado/.test(await p.evaluate(() => JSON.stringify(localStorage))), 'não anotou');
};
testes['a regra do bioma aparece no mapa e no começo da luta, sem cobrir nada'] = async (ok, amb) => {
  await Promise.all([{ width: 1152, height: 720 }, { width: 844, height: 390 }].map(async (tamanho) => {
    const onde = `${tamanho.width}x${tamanho.height}`;
    const p = await abrirJogo(amb, { tamanho, semVencer: true });
    await p.evaluate(async () => {
      const { saveManager: s } = await import('/src/engine/saveManager.ts');
      for (let i = 0; i < 6; i++) s.recordBiomeClear(i, { stars: [true, true, true], timeSec: 90, score: 12345, difficulty: 'normal' });
      s.getSave().campaign.selected = 5;
    });
    await p.tocar(/horda/i); await p.tocar('MODO HORDA');
    for (let i = 0; i < 7; i++) {
      await p.locator('.gm-map-node:not(.is-endless)').nth(i).click();
      const r = await p.evaluate(() => {
        const [regra, metas, pe] = ['.gm-map-rule', '.gm-map-goals', '.gm-map-foot'].map((q) => document.querySelector(q)?.getBoundingClientRect());
        const nos = [...document.querySelectorAll('.gm-map-node')].map((x) => x.getBoundingClientRect().bottom);
        return regra && { texto: document.querySelector('.gm-map-rule').innerText, cabe: regra.bottom <= innerHeight + 1 && regra.left >= 0 && regra.right <= metas.left + 1, mapa: Math.max(...nos) <= pe.top + 6 };
      });
      ok(r?.texto.length > 25 && r.cabe && r.mapa, `${onde}, bioma ${i + 1}: ${JSON.stringify(r)}`);
      if (amb.fotos && (i === 1 || i === 3)) await p.screenshot({ path: `${amb.fotos}/regra-mapa-${i + 1}-${tamanho.width}.png` });
    }
    await p.locator('.gm-map-node:not(.is-endless)').nth(1).click();
    await p.tocar(/JOGAR/);
    await lutar(p);
    const aviso = p.locator('.gm-ed-banner-regra');
    await aviso.waitFor({ timeout: 8000 });
    const caixa = await aviso.boundingBox();
    ok(/água/i.test(await aviso.innerText()), `${onde}: ${await aviso.innerText()}`);
    ok(caixa.x >= 0 && caixa.x + caixa.width <= tamanho.width && caixa.y + caixa.height < tamanho.height * 0.62, `${onde}: aviso em ${JSON.stringify(caixa)}`);
    if (amb.fotos) await p.screenshot({ path: `${amb.fotos}/regra-luta-${tamanho.width}.png` });
    ok(p.erros.length === 0, p.erros.join(' | '));
  }));
};
testes['menu em inglês não mostra texto em português'] = async (ok, amb) => {
  const p = await abrirJogo(amb, { lang: 'en' });
  const texto = await p.evaluate(() => document.body.innerText);
  const pt = texto.match(/\b(HORDA|LUTADOR|CONFIGURAÇÕES|JOGAR|VOLTAR)\b/g);
  ok(!pt, `achou: ${pt}`);
};
export default testes;
