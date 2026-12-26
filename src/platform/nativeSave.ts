/**
 * No aplicativo, o progresso fica em dois lugares: no navegador interno (localStorage) e na área de
 * dados do próprio app. O Android pode limpar o primeiro para liberar espaço e demora a gravá-lo no
 * disco; o segundo fica até o app ser desinstalado. No site, itch.io e Y8 nada disto roda.
 */
export const SAVE_STORAGE_KEY = 'grimm_mara_save_v2';
/** O que foi lido e não deu para entender, guardado em vez de apagado. */
export const SAVE_DAMAGED_KEY = 'grimm_mara_save_v2_damaged';
/** Se o aparelho não responder, o jogo abre assim mesmo. */
const OPEN_TIMEOUT_MS = 4000;

export interface NativeStore {
  get(options: { key: string }): Promise<{ value: string | null }>;
  set(options: { key: string; value: string }): Promise<void>;
}

let store: NativeStore | null = null;

/** Número da gravação: cresce a cada save. Save de antes desta versão não tem (-1). */
export function readRev(text: string | null): number | null {
  if (!text) return null;
  try {
    const save = JSON.parse(text) as { version?: unknown; rev?: unknown } | null;
    if (!save || typeof save.version !== 'number') return null;
    return typeof save.rev === 'number' && Number.isFinite(save.rev) ? save.rev : -1;
  } catch {
    return null;
  }
}

/** Antes de o jogo abrir: se a cópia do aplicativo estiver mais à frente, ela volta para o lugar. */
export async function openNativeSave(getStore: () => Promise<NativeStore>): Promise<void> {
  store = null;
  try {
    const opening = getStore().then(async (s) => ({ s, value: (await s.get({ key: SAVE_STORAGE_KEY })).value }));
    const late = new Promise<never>((_, fail) => setTimeout(() => fail(new Error('timeout')), OPEN_TIMEOUT_MS));
    const { s, value } = await Promise.race([opening, late]);
    // Só grava lá depois de conseguir ler: assim um erro de leitura nunca vira progresso apagado
    store = s;
    const local = window.localStorage.getItem(SAVE_STORAGE_KEY);
    const localRev = readRev(local);
    const nativeRev = readRev(value);
    if (value && nativeRev !== null && (localRev === null || (localRev >= 0 && nativeRev > localRev))) {
      if (local && localRev === null) window.localStorage.setItem(SAVE_DAMAGED_KEY, local);
      window.localStorage.setItem(SAVE_STORAGE_KEY, value);
    }
  } catch {
    // Sem a cópia do aplicativo o jogo segue só com o navegador interno, como antes
  }
}

/** Grava a cópia do aplicativo. Devolve false se não estamos no app. */
export function writeNativeSave(text: string): boolean {
  if (!store) return false;
  store.set({ key: SAVE_STORAGE_KEY, value: text }).catch(() => {});
  return true;
}
