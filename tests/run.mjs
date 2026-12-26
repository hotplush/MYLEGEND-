/**
 * Testes do jogo.   npm test            roda tudo (perto de 1 minuto)
 *                   npm test -- save ia  roda só essas suítes
 *                   FOTOS=pasta npm test -- telas   guarda capturas das telas
 *                   PARTE=1/3 npm test -- telas     só um terço das telas, para rodar em partes ao mesmo tempo
 * As suítes `.js` rodam dentro do navegador, no motor de verdade; as `.mjs` rodam aqui fora.
 */
import { readdirSync } from 'node:fs';
import { cpus } from 'node:os';
import { abrir, naArena } from './lib/navegador.mjs';

const todas = readdirSync(new URL('./suites/', import.meta.url)).sort();
const pedidas = process.argv.slice(2);
const suites = todas.filter((f) => !pedidas.length || pedidas.includes(f.replace(/\.m?js$/, '')));
if (!suites.length) {
  console.error(`Nenhuma suíte com esse nome. Existem: ${todas.map((f) => f.replace(/\.m?js$/, '')).join(', ')}`);
  process.exit(2);
}
const inicio = Date.now();
const ambiente = { ...(await abrir()), fotos: process.env.FOTOS };
const resultados = [];

/** Cada teste recebe `ok(condição, mensagem)`; só as falhas são guardadas. */
async function rodarFora(arquivo) {
  const { default: testes } = await import(`./suites/${arquivo}`);
  const [parte, partes] = (process.env.PARTE ?? '1/1').split('/').map(Number);
  const lista = Object.entries(testes).filter((_, i) => i % partes === parte - 1);
  const um = async ([nome, fn]) => {
    const t = Date.now();
    const falhas = [];
    try { await fn((c, m) => c || falhas.push(m), ambiente); } catch (e) { falhas.push(String(e.message ?? e).split('\n')[0]); }
    resultados.push({ suite: arquivo, nome, falhas, ms: Date.now() - t });
  };
  await Promise.all([0, 1].map(async () => { while (lista.length) await um(lista.shift()); }));
}
async function rodarDentro(p, arquivo, nome) {
  const t = Date.now();
  const falhas = await naArena(p, ambiente.url, async ([arquivo, nome]) => {
    // Cada teste começa do save novo, mesmo dividindo a página com outros
    const { saveManager } = window.R;
    window.SAVE_NOVO ??= saveManager.exportBackup();
    saveManager.importBackup(window.SAVE_NOVO);
    // O último aparelho usado decide de quem é o 1º controle: não pode sobrar do teste anterior
    const { inputManager } = await import('/src/engine/inputManager.ts');
    inputManager.setActiveDevice('keyboard');
    const { default: testes } = await import(`/tests/suites/${arquivo}`);
    const falhas = [];
    try { await testes[nome]((c, m) => c || falhas.push(m)); } catch (e) { falhas.push(String(e.stack ?? e).split('\n').slice(0, 2).join(' ')); }
    return falhas;
  }, [arquivo, nome]).catch((e) => [String(e.message).split('\n')[0]]);
  resultados.push({ suite: arquivo, nome, falhas: [...falhas, ...p.erros.splice(0)], ms: Date.now() - t });
}

// Quatro páginas dividem os testes do motor; as telas rodam ao lado, duas de cada vez
const vagas = Math.max(2, Math.min(4, cpus().length));
const paginas = await Promise.all(Array.from({ length: vagas }, () => ambiente.pagina()));
const fila = [];
for (const s of suites.filter((s) => s.endsWith('.js'))) {
  const nomes = await naArena(paginas[0], ambiente.url, async (a) => Object.keys((await import(`/tests/suites/${a}`)).default), s);
  for (const n of nomes) fila.push([s, n]);
}
await Promise.all([
  ...suites.filter((s) => s.endsWith('.mjs')).map(rodarFora),
  ...paginas.map(async (p) => { while (fila.length) await rodarDentro(p, ...fila.shift()); }),
]);
await ambiente.fechar();

let suite = '';
for (const r of resultados.sort((a, b) => a.suite.localeCompare(b.suite))) {
  if (r.suite !== suite) console.log(`\n${(suite = r.suite).replace(/\.m?js$/, '').toUpperCase()}`);
  console.log(`  ${r.falhas.length ? '✗' : '✓'} ${r.nome} (${(r.ms / 1000).toFixed(1)} s)`);
  for (const f of r.falhas.slice(0, 5)) console.log(`      ${f}`);
}
const ruins = resultados.filter((r) => r.falhas.length).length;
console.log(`\n${resultados.length - ruins} de ${resultados.length} passaram em ${Math.round((Date.now() - inicio) / 1000)} s`);
process.exit(ruins ? 1 : 0);
