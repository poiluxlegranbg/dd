import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/outfit/wght.css';
import './styles.css';
import App from './App';
import { store } from './lib/store';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Synchronisation avec l'espace Claude quand l'app est ouverte comme artefact.
store.connectClaude();

// Mode hors ligne + installation sur l'écran d'accueil (ignoré là où ce n'est pas permis).
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window.self) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
