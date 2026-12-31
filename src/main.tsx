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
import { startUpdater } from './services/updater';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProvider>
      <App />
    </AppProvider>
  </StrictMode>,
);

if (import.meta.env.PROD) startUpdater();
