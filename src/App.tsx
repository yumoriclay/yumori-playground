import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useHashRoute } from './hooks/useHashRoute';
import { useOnline } from './hooks/useOnline';
import { useApp } from './context/AppContext';
import TopBar from './components/TopBar';
import BottomNav from './components/BottomNav';
import Background from './components/Background';
import Toasts from './components/Toasts';
import Yumori from './components/Yumori';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Collection from './pages/Collection';
import Messages from './pages/Messages';
import About from './pages/About';

const MemoryGame = lazy(() => import('./games/memory/MemoryGame'));
const FindStars = lazy(() => import('./games/stars/FindStars'));
const FeedYumori = lazy(() => import('./games/feed/FeedYumori'));
const Garden = lazy(() => import('./games/garden/Garden'));

function Loading() {
  const { t } = useApp();
  return (
    <div className="loading-screen" role="status">
      <Yumori expression="sleepy" size={100} />
      <p>{t.common.loading}</p>
    </div>
  );
}

const PAGES: Record<string, ComponentType> = {
  '/': Home,
  '/explore': Explore,
  '/collection': Collection,
  '/messages': Messages,
  '/about': About,
  '/play/memory': MemoryGame,
  '/play/stars': FindStars,
  '/play/feed': FeedYumori,
  '/play/garden': Garden,
};

export default function App() {
  const route = useHashRoute();
  const online = useOnline();
  const { t } = useApp();
  const inGame = route.startsWith('/play/');
  const Page = PAGES[route] ?? Home;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app ${inGame ? 'in-game' : ''}`}>
        <Background />
        {!inGame && <TopBar />}
        <main className="app-main">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={route}
              className="route"
              initial={{ opacity: 0, y: 14, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.99 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
            >
              <Suspense fallback={<Loading />}>
                <Page />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        {!inGame && <BottomNav route={PAGES[route] ? route : '/'} />}
        <AnimatePresence>
          {!online && !inGame && (
            <motion.div className="offline-pill" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
              {t.about.offline}
            </motion.div>
          )}
        </AnimatePresence>
        <Toasts />
      </div>
    </MotionConfig>
  );
}
