import type { PerfSummary } from '../engine/perfMeter';

/**
 * Registro de falhas e de desempenho. Fica só neste aparelho, separado do progresso, e sai daqui
 * apenas quando a pessoa toca em COPIAR RELATÓRIO. Não guarda nome, e-mail nem localização.
 * Nada aqui pode quebrar o jogo: sem armazenamento, segue só na memória.
 */
export const DIAG_KEYS = {
  failures: 'grimm_mara_failures',
  fights: 'grimm_mara_fights',
  running: 'grimm_mara_running',
};
const MAX_FAILURES = 20;
const MAX_FIGHTS = 10;
const MAX_MESSAGE = 300;
const MAX_STACK_LINES = 6;

export interface Failure {
  at: string;
  version: string;
  screen: string;
  mode: string;
  message: string;
  stack: string;
  times: number;
}

export interface FightPerf extends PerfSummary {
  at: string;
  version: string;
  fight: string;
  imageMb: number;
  lowFx: boolean;
}

let failures: Failure[] = [];
let fights: FightPerf[] = [];
let screen = 'abertura';
let mode = '';
let fighting = false;
/** O mesmo erro pode chegar por dois caminhos (React e janela). */
const seen = new WeakSet<object>();

function readList<T>(key: string, isValid: (x: Partial<T>) => boolean): T[] {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return Array.isArray(list) ? list.filter((x) => x && typeof x === 'object' && isValid(x)) : [];
  } catch {
    return [];
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // sem espaço ou bloqueado: continua na memória
  }
}

/** Relê o que está gravado no aparelho. */
export function reloadDiagnostics(): void {
  failures = readList<Failure>(
    DIAG_KEYS.failures,
    (f) => typeof f.message === 'string' && typeof f.at === 'string' && typeof f.times === 'number'
  );
  fights = readList<FightPerf>(DIAG_KEYS.fights, (f) => typeof f.fight === 'string' && typeof f.avgFps === 'number');
}

export const getFailures = (): readonly Failure[] => failures;
export const getFights = (): readonly FightPerf[] => fights;

export function fightLabel(gameMode: string, endless: boolean, difficulty: string, p1: string, p2: string): string {
  const rival = gameMode === 'horde' || gameMode === 'boss_rush' ? '' : ` x ${p2}`;
  return `${gameMode}${endless ? ' infinita' : ''} · ${difficulty} · ${p1}${rival}`;
}

/** Onde a pessoa está: vai junto com a próxima falha. */
export function setFailureContext(nextScreen: string, nextMode: string): void {
  screen = nextScreen;
  mode = nextMode;
}

/** Tira endereços (fica só o nome do arquivo e a linha) e e-mails. */
function clean(text: string): string {
  return text
    .replace(/\b[a-z][a-z+.-]*:\/\/[^\s)'"]+/gi, (url) => {
      const line = /(?::\d+){1,2}$/.exec(url)?.[0] ?? '';
      const path = url.slice(0, url.length - line.length).split(/[?#]/)[0];
      return (path.split('/').pop() || 'página') + line;
    })
    .replace(/[^\s@<>]+@[^\s@<>]+\.[a-z]+/gi, '(e-mail)');
}

function describe(error: unknown): { message: string; stack: string } {
  try {
    if (error instanceof Error) {
      const lines = (error.stack ?? '').split('\n').filter((l) => /^\s*at |@.*:\d+/.test(l));
      return {
        message: clean(`${error.name}: ${error.message}`).slice(0, MAX_MESSAGE),
        stack: lines.slice(0, MAX_STACK_LINES).map((l) => clean(l.trim()).slice(0, 160)).join('\n'),
      };
    }
    const text = typeof error === 'object' && error !== null ? JSON.stringify(error) : String(error);
    return { message: clean(text).slice(0, MAX_MESSAGE), stack: '' };
  } catch {
    return { message: 'erro sem descrição', stack: '' };
  }
}

function addFailure(entry: Omit<Failure, 'at' | 'version' | 'times'>): void {
  const same = failures.find((f) => f.message === entry.message && f.version === __APP_VERSION__);
  const times = (same?.times ?? 0) + 1;
  const next: Failure = { at: new Date().toISOString(), version: __APP_VERSION__, ...entry, times };
  failures = [next, ...failures.filter((f) => f !== same)].slice(0, MAX_FAILURES);
  // Um erro que se repete a cada quadro não pode gravar 60 vezes por segundo: 1, 2, 4, 8...
  if ((times & (times - 1)) === 0) write(DIAG_KEYS.failures, failures);
}

export function recordFailure(error: unknown): void {
  if (typeof error === 'object' && error !== null) {
    if (seen.has(error)) return;
    seen.add(error);
  }
  addFailure({ screen, mode, ...describe(error) });
}

export function saveFight(fight: string, perf: PerfSummary, imageMb: number, lowFx: boolean): void {
  fights = [...fights, { at: new Date().toISOString(), version: __APP_VERSION__, fight, ...perf, imageMb, lowFx }].slice(-MAX_FIGHTS);
  write(DIAG_KEYS.fights, fights);
}

/**
 * Marca que há uma luta na tela. Se o aparelho derrubar o jogo, nenhum erro é avisado: a marca fica
 * para trás e a próxima abertura a encontra. Sair da tela apaga a marca, então fechar o jogo pela
 * lista de aplicativos não conta.
 */
export function watchFight(on: boolean): void {
  fighting = on;
  write(DIAG_KEYS.running, on ? { screen, mode } : null);
}

export function checkLastRun(): void {
  let left: { screen?: unknown; mode?: unknown } | null = null;
  try {
    left = JSON.parse(window.localStorage.getItem(DIAG_KEYS.running) ?? 'null');
  } catch {
    // marca ilegível: só apaga
  }
  write(DIAG_KEYS.running, null);
  if (!left || typeof left.screen !== 'string') return;
  addFailure({
    screen: left.screen,
    mode: String(left.mode ?? ''),
    message: 'O jogo fechou no meio da luta (travou ou foi encerrado)',
    stack: '',
  });
}

/** Chamado uma vez, antes de o jogo carregar. */
export function installDiagnostics(): void {
  reloadDiagnostics();
  checkLastRun();
  window.addEventListener('error', (e) => recordFailure(e.error ?? e.message));
  window.addEventListener('unhandledrejection', (e) => recordFailure(e.reason));
  window.addEventListener('pagehide', () => write(DIAG_KEYS.running, null));
  document.addEventListener('visibilitychange', () => {
    if (fighting) write(DIAG_KEYS.running, document.hidden ? null : { screen, mode });
  });
}

/** 2026-12-25 14:03, na hora do aparelho */
function localTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '?';
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
}

const num = (n: unknown, digits = 0): string => (typeof n === 'number' && Number.isFinite(n) ? n.toFixed(digits) : '?');

/** Texto para quem conserta o jogo. Fica em português, seja qual for o idioma da tela. */
export function buildReport(): string {
  const ua = navigator.userAgent;
  const system = /Android [\d.]+|Windows|Mac OS X|Linux|iPhone OS [\d_]+/.exec(ua)?.[0] ?? '?';
  const browser = /Chrome\/\d+|Firefox\/\d+|Version\/\d+/.exec(ua)?.[0] ?? '?';
  return [
    'GRIMM MARÃ · RELATÓRIO DO JOGO',
    `versão ${__APP_VERSION__} · ${localTime(new Date().toISOString())}`,
    `tela ${window.innerWidth}x${window.innerHeight} (${num(window.devicePixelRatio, 2)}x) · ${system} · ${browser} · ${navigator.hardwareConcurrency ?? '?'} núcleos`,
    '',
    `ÚLTIMAS LUTAS (${fights.length})`,
    ...fights.map(
      (f) =>
        `${localTime(f.at)} · v${f.version} · ${f.fight}${f.lowFx ? ' · modo leve' : ''}\n` +
        `  ${num(f.seconds)} s · média ${num(f.avgFps)} q/s · 5% piores ${num(f.p95Ms)} ms · pior ${num(f.worstMs)} ms · travadas ${num(f.slowFrames)}\n` +
        `  lógica ${num(f.logicMs, 1)} ms · desenho ${num(f.drawMs, 1)} ms · até ${num(f.maxEnemies)} inimigos e ${num(f.maxEffects)} efeitos · imagens ${num(f.imageMb)} MB`
    ),
    '',
    `FALHAS (${failures.length})`,
    ...failures.map(
      (f) =>
        `${localTime(f.at)} · v${f.version} · ${f.screen}${f.mode ? ` · ${f.mode}` : ''}${f.times > 1 ? ` · ${f.times} vezes` : ''}\n` +
        `  ${f.message}${f.stack ? `\n  ${f.stack.split('\n').join('\n  ')}` : ''}`
    ),
  ].join('\n');
}
