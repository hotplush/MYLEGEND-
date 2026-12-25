import React from 'react';
import ReactDOM from 'react-dom/client';
import { CrashGuard, CrashScreen } from './components/pixel-ui/CrashScreen';
import { installDiagnostics, recordFailure } from './platform/diagnostics';
import { openNativeSave } from './platform/nativeSave';
import './styles/pixel-arcade.css';

installDiagnostics();

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false }
);

// No portal o jogo roda dentro de outra página: sem isto, setas e espaço rolariam a página
window.addEventListener('keydown', (e) => {
  const onPage = e.target === document.body;
  if (e.code.startsWith('Arrow') && !(e.target instanceof HTMLInputElement)) e.preventDefault();
  else if (e.code === 'Space' && onPage) e.preventDefault();
});

if (typeof screen !== 'undefined' && 'orientation' in screen) {
  const orientation = screen.orientation as unknown as {
    lock?: (orientation: string) => Promise<void>;
  };
  orientation.lock?.('landscape').catch(() => {});
}

const isNativeApp = Boolean(
  (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  if (isNativeApp) {
    // No APK os arquivos já estão no aparelho: a cópia do navegador só pesava na abertura
    // e podia mostrar a versão antiga depois de atualizar. Não mexe no progresso salvo.
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .then(() => caches.keys())
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith('grimm-mara-pwa')).map((k) => caches.delete(k)))
      )
      .catch(() => {});
  } else if (import.meta.env.VITE_BUILD_TARGET !== 'y8') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {});
    });
  }
}

async function start() {
  if (isNativeApp) {
    await openNativeSave(async () => {
      const { Preferences } = await import('@capacitor/preferences');
      // Objeto simples: o plugin é um Proxy, e uma Promise chamaria `then` nele
      return { get: (o) => Preferences.get(o), set: (o) => Preferences.set(o) };
    });
  }
  // Só agora: o progresso é lido no instante em que o jogo carrega
  const { default: App } = await import('./App');
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <CrashGuard>
        <App />
      </CrashGuard>
    </React.StrictMode>
  );
}
void start().catch((error: unknown) => {
  recordFailure(error);
  ReactDOM.createRoot(document.getElementById('root')!).render(<CrashScreen />);
});
