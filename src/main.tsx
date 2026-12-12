import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles/global.css';
import './styles/world.css';
import './styles/special.css';
import './hooks/useInstall'; // capture the install prompt as early as possible
import { AppProvider } from './context/AppContext';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  import('virtual:pwa-register').then(({ registerSW }) =>
    registerSW({
      immediate: true,
      // look for a new version whenever the app is opened again, and every 30 minutes
      onRegisteredSW(_url, reg) {
        if (!reg) return;
        const check = () => {
          if (!document.hidden && navigator.onLine) reg.update().catch(() => {});
        };
        document.addEventListener('visibilitychange', check);
        window.addEventListener('focus', check);
        window.setInterval(check, 30 * 60 * 1000);
      },
    }),
  );
}
