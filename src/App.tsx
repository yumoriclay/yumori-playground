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
import GameDetail from './pages/GameDetail';
import { audio } from './services/audio';
import { gameById } from './data/games';

const MemoryGame = lazy(() => import('./games/memory/MemoryGame'));
const FindStars = lazy(() => import('./games/stars/FindStars'));
const FeedYumori = lazy(() => import('./games/feed/FeedYumori'));
const Garden = lazy(() => import('./games/garden/Garden'));
const PuzzleHouse = lazy(() => import('./games/puzzle/PuzzleHouse'));
const StarryCatcher = lazy(() => import('./games/catcher/StarryCatcher'));
const DressUp = lazy(() => import('./games/dress/DressUp'));
const Cafe = lazy(() => import('./games/cafe/Cafe'));
const MyRoom = lazy(() => import('./games/room/MyRoom'));
const SweetStack = lazy(() => import('./games/stack/SweetStack'));
const WhereIsYumori = lazy(() => import('./games/seek/WhereIsYumori'));
const RhythmParade = lazy(() => import('./games/rhythm/RhythmParade'));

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
  '/play/puzzle': PuzzleHouse,
  '/play/catcher': StarryCatcher,
  '/play/dress': DressUp,
  '/play/cafe': Cafe,
  '/play/room': MyRoom,
  '/play/stack': SweetStack,
  '/play/seek': WhereIsYumori,
  '/play/rhythm': RhythmParade,
};

/** which soundscape belongs to a route */
function ambientFor(route: string) {
  const id = route.startsWith('/play/') ? route.slice(6) : route.startsWith('/game/') ? route.slice(6) : null;
  const g = id ? gameById(id) : null;
  if (g) return g.location;
  if (route === '/messages') return 'sky';
  if (route === '/about') return 'cozy';
  if (route === '/collection') return 'garden';
  return 'village';
}

export default function App() {
  const route = useHashRoute();
  const online = useOnline();
  const { t } = useApp();
  const inGame = route.startsWith('/play/');
  const detail = route.startsWith('/game/') && gameById(route.slice(6)) ? route.slice(6) : null;
  const Page = detail ? GameDetail : PAGES[route] ?? Home;
  const navRoute = detail ? '/explore' : PAGES[route] ? route : '/';

  useEffect(() => {
    window.scrollTo({ top: 0 });
    audio.setAmbient(ambientFor(route));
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
        {!inGame && <BottomNav route={navRoute} />}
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
