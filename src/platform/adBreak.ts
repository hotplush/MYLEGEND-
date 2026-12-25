import { soundEngine } from '../audio/soundEngine';

// O SDK do Y8 só existe no pacote do Y8 (scripts/build_y8.py põe o script no index.html).
// Nas outras versões (APK, itch.io) `window.y8Sdk` não existe e o jogo segue direto.
interface Y8Sdk {
  showAd(options: {
    type: 'next';
    name: string;
    beforeAd: () => void;
    afterAd: () => void;
    adBreakDone: () => void;
  }): Promise<unknown> | undefined;
}

/** Sem resposta do anúncio neste tempo, a luta começa assim mesmo. */
const MAX_WAIT_MS = 2500;
let busy = false;
let silentFails = 0;

export const isAdBreakBusy = () => busy;

/** Intervalo entre lutas: chamar só a partir de um toque do jogador em um botão. */
export function runAfterAdBreak(next: () => void): void {
  if (busy) return;
  const sdk = (window as unknown as { y8Sdk?: Y8Sdk }).y8Sdk;
  // Bloqueador de anúncio: depois de duas esperas sem resposta, não faz o jogador esperar de novo
  if (!sdk || silentFails >= 2) {
    next();
    return;
  }

  busy = true;
  let finished = false;
  let timer = 0;
  const finish = () => {
    window.clearTimeout(timer);
    soundEngine.setAdPlaying(false);
    if (finished) return;
    finished = true;
    busy = false;
    next();
  };
  const answered = () => {
    silentFails = 0;
    finish();
  };
  timer = window.setTimeout(() => {
    silentFails++;
    finish();
  }, MAX_WAIT_MS);

  try {
    void sdk
      .showAd({
        type: 'next',
        name: 'next-fight',
        beforeAd: () => {
          window.clearTimeout(timer);
          soundEngine.setAdPlaying(true);
          // Anúncio atrasado, com a luta já em andamento: usa a pausa automática do jogo
          if (finished) window.dispatchEvent(new Event('blur'));
        },
        afterAd: answered,
        adBreakDone: answered,
      })
      ?.catch(finish);
  } catch {
    finish();
  }
}
