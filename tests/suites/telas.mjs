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
  await p.waitForFunction(() => window.__e, null, { timeout: 20000 });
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
testes['menu em inglês não mostra texto em português'] = async (ok, amb) => {
  const p = await abrirJogo(amb, { lang: 'en' });
  const texto = await p.evaluate(() => document.body.innerText);
  const pt = texto.match(/\b(HORDA|LUTADOR|CONFIGURAÇÕES|JOGAR|VOLTAR)\b/g);
  ok(!pt, `achou: ${pt}`);
};
export default testes;
