import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles/y2k-hardware.css';

// Prevent pinch-zoom & browser gesture hijack on Android / touch devices
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener(
  'touchmove',
  (e) => {
    if (e.touches.length > 1) e.preventDefault();
  },
  { passive: false }
);

// Attempt landscape orientation lock when running as installed fullscreen PWA
if (typeof screen !== 'undefined' && 'orientation' in screen) {
  const orientation = screen.orientation as ScreenOrientation & {
    lock?: (orientation: string) => Promise<void>;
  };
  orientation.lock?.('landscape').catch(() => {});
}

// Register offline-first PWA Service Worker
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(() => {});
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
