/** Confere os arquivos do projeto, sem abrir o jogo. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { RAIZ } from '../lib/navegador.mjs';

const listar = (pasta) => !existsSync(join(RAIZ, pasta)) ? [] : readdirSync(join(RAIZ, pasta), { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? listar(`${pasta}/${d.name}`) : [`${pasta}/${d.name}`]));
const ler = (f) => readFileSync(join(RAIZ, f), 'utf8');

/** Lê t`...` a partir de `i` e troca cada ${...} por {}, mesmo com outro modelo dentro. */
function chaveDoModelo(s, i) {
  let chave = '';
  while (s[i] !== '`') {
    if (s[i] === '$' && s[i + 1] === '{') {
      let fundo = 1;
      for (i += 2; fundo > 0; i++) fundo += s[i] === '{' ? 1 : s[i] === '}' ? -1 : 0;
      chave += '{}';
    } else chave += s[i++];
  }
  return chave;
}

export default {
  'nada do que foi removido voltou'(ok) {
    const publicos = listar('public');
    for (const ruim of [/lava_knight/, /obsidian_titan/, /^public\/sprites\/(musg|curupira)\//, /^public\/vs\/.*\.gif$/i]) {
      const achou = publicos.filter((f) => ruim.test(f));
      ok(achou.length === 0, `${ruim}: ${achou.slice(0, 3)}`);
    }
    const codigo = listar('src').filter((f) => /\.tsx?$/.test(f) && /lava_knight|obsidian_titan/.test(ler(f)));
    ok(codigo.length === 0, `código ainda cita: ${codigo}`);
  },
  'toda imagem e som citados no código existem'(ok) {
    // Opcionais: o jogo só pede estes dois se alguém ligar em AVAILABLE_STAGE_CRYSTALS
    const opcionais = /crystal_(heal|cooldown)\.png/;
    const faltam = new Set();
    for (const f of listar('src').filter((x) => /\.(tsx?|css)$/.test(x)))
      for (const [, src] of ler(f).matchAll(/['"(]\.?\/((?:sprites|ui|vs|backgrounds|audio)\/[\w./-]+\.(?:png|jpe?g|webp|gif|mp3|ogg|wav|m4a))['")]/g))
        if (!opcionais.test(src) && !existsSync(join(RAIZ, 'public', src))) faltam.add(`${src} (${f})`);
    ok(faltam.size === 0, [...faltam].slice(0, 6).join(', '));
  },
  'todo texto da tela tem tradução'(ok) {
    const en = ler('src/i18n/en.ts');
    const faltam = new Set();
    for (const f of listar('src').filter((x) => /\.tsx?$/.test(x) && !x.includes('i18n/'))) {
      const s = ler(f);
      const chaves = [...s.matchAll(/\bt\(\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\s*\)/g)].map((m) => m[1] ?? m[2]);
      for (const m of s.matchAll(/\bt`/g)) chaves.push(chaveDoModelo(s, m.index + 2));
      for (const bruta of chaves) {
        const chave = bruta.replace(/\\(['"])/g, '$1');
        const formas = [chave, chave.replace(/'/g, "\\'")].flatMap((c) => [`'${c}'`, `"${c}"`, `\n  ${c}:`, `\`${c}\``]);
        if (!formas.some((c) => en.includes(c))) faltam.add(`"${chave.slice(0, 50)}" (${f})`);
      }
    }
    ok(faltam.size === 0, `${faltam.size} sem tradução: ${[...faltam].slice(0, 6).join(', ')}`);
  },
  'a lista de sprites do dono bate com os arquivos'(ok) {
    // Conserto e Refazer são de arquivos que já existem; o resto só é marcado quando chega
    for (const linha of ler('docs/SPRITES_DO_DONO.md').split('\n')) {
      const m = linha.match(/^- \[( |x)\] (\*\*(?:Conserto|Refazer):\*\* )?`([^`]+)`/);
      if (!m) continue;
      const tem = existsSync(join(RAIZ, m[3]));
      if (m[2] || m[1] === 'x') ok(tem, `a lista cita um arquivo que não existe: ${m[3]}`);
      else ok(!tem, `chegou, falta ligar no jogo e marcar [x]: ${m[3]}`);
    }
  },
  'todo estilo do CSS é usado por alguma tela'(ok) {
    const estilos = listar('src/styles').filter((f) => f.endsWith('.css'));
    const codigo = listar('src').filter((f) => /\.tsx?$/.test(f)).map(ler).join('\n');
    const palavras = new Set(codigo.match(/[A-Za-z_][\w-]*/g));
    // Classe montada na hora, como `is-${cor}`: basta o começo aparecer no código
    const comecos = [...codigo.matchAll(/([A-Za-z_][\w-]*-)\$\{/g)].map((m) => m[1]);
    const sobra = new Set();
    for (const f of estilos) {
      const css = ler(f).replace(/\/\*[\s\S]*?\*\/|"[^"]*"|'[^']*'|url\([^)]*\)/g, '');
      for (const [, classe] of css.matchAll(/\.([A-Za-z_][\w-]*)/g))
        if (!palavras.has(classe) && !comecos.some((c) => classe.startsWith(c))) sobra.add(`.${classe} (${f.split('/').pop()})`);
    }
    ok(sobra.size === 0, `${sobra.size} classe(s) que nenhuma tela usa: ${[...sobra].slice(0, 6).join(', ')}`);
    const ordem = ler('src/styles/index.css');
    ok(estilos.every((f) => f.endsWith('/index.css') || ordem.includes(`./${f.split('/').pop()}'`)), 'há arquivo de estilo fora do index.css');
  },
  'nenhum arquivo do jogo passou de 4 MB'(ok) {
    const grandes = listar('public').filter((f) => statSync(join(RAIZ, f)).size > 4 * 1024 * 1024);
    ok(grandes.length === 0, grandes.join(', '));
  },
};
