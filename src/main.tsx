import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/pixel-arcade.css';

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

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
