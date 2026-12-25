/** Sobe o jogo (Vite) numa porta livre e abre o Chromium. */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

export const RAIZ = fileURLToPath(new URL('../../', import.meta.url));

async function acharPlaywright() {
  try {
    return await import('playwright');
  } catch {
    // Instalado fora do projeto, como no ambiente do Claude
    const global = execSync('npm root -g').toString().trim();
    return createRequire(global + '/')('playwright');
  }
}

export async function abrir(raiz = process.env.RAIZ_DO_JOGO ?? RAIZ) {
  const servidor = await createServer({
    root: raiz,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  });
  await servidor.listen();
  const url = `http://127.0.0.1:${servidor.httpServer.address().port}/`;
  const { chromium } = await acharPlaywright();
  const navegador = await chromium.launch();

  /** Página nova, com save limpo. Junta os erros que o jogo soltar. */
  const pagina = async (opcoes = {}) => {
    const contexto = await navegador.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true, ...opcoes });
    const p = await contexto.newPage();
    p.erros = [];
    p.on('pageerror', (e) => p.erros.push(e.message));
    p.on('response', (r) => r.status() >= 400 && p.erros.push(`${r.status()} ${r.url()}`));
    return p;
  };
  const fechar = async () => {
    await navegador.close();
    await servidor.close();
  };
  return { url, pagina, fechar };
}

/** Roda `fn` dentro da página, com os robôs carregados em `window.R`. */
export async function naArena(p, url, fn, arg) {
  if (!p.arena) {
    await p.goto(url + 'tests/lib/vazia.html');
    await p.evaluate(async () => {
      window.R = await import('/tests/lib/robos.js');
      await window.R.preparar();
    });
    p.arena = true;
  }
  return p.evaluate(fn, arg);
}
