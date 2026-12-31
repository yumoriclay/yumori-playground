import { lazy, Suspense, useEffect, type ComponentType } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { navigate, useHashRoute } from './hooks/useHashRoute';
import { useOnline } from './hooks/useOnline';
import { useApp } from './context/AppContext';
import TopBar from './components/TopBar';
import PageBoundary from './components/PageBoundary';
import BottomNav from './components/BottomNav';
import Background from './components/Background';
import EventDecor from './components/EventDecor';
import { activeEvents } from './data/events';
import { UpdateBar } from './components/UpdateBar';
import Toasts from './components/Toasts';
import { SpecialLockHost } from './components/SpecialLock';
import Yumori from './components/Yumori';
import Home from './pages/Home';
import Explore from './pages/Explore';
import Collection from './pages/Collection';
import Messages from './pages/Messages';
import About from './pages/About';
import GameDetail from './pages/GameDetail';
import { gameById } from './data/games';

const MemoryGame = lazy(() => import('./games/memory/MemoryGame'));
const FindStars = lazy(() => import('./games/stars/FindStars'));
const Garden = lazy(() => import('./games/garden/Garden'));
const PuzzleHouse = lazy(() => import('./games/puzzle/PuzzleHouse'));
const StarryCatcher = lazy(() => import('./games/catcher/StarryCatcher'));
const DressUp = lazy(() => import('./games/dress/DressUp'));
const Cafe = lazy(() => import('./games/cafe/CafeHome'));
const MyRoom = lazy(() => import('./games/room/MyRoom'));
const SweetStack = lazy(() => import('./games/stack/SweetStack'));
const WhereIsYumori = lazy(() => import('./games/seek/WhereIsYumori'));
const RhythmParade = lazy(() => import('./games/rhythm/RhythmParade'));
const Redeem = lazy(() => import('./pages/Redeem'));
const CardPage = lazy(() => import('./pages/CardPage'));
const PetHome = lazy(() => import('./games/pet/PetHome'));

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
  '/redeem': Redeem,
  '/card': CardPage,
  '/play/memory': MemoryGame,
  '/play/stars': FindStars,
  '/pet': PetHome,
  '/cafe': Cafe,
  '/play/garden': Garden,
  '/play/puzzle': PuzzleHouse,
  '/play/catcher': StarryCatcher,
  '/play/dress': DressUp,
  '/play/room': MyRoom,
  '/play/stack': SweetStack,
  '/play/seek': WhereIsYumori,
  '/play/rhythm': RhythmParade,
};

/** old links (QR cards, bookmarks) to the two core games still work */
const ALIASES: Record<string, string> = { '/play/feed': '/pet', '/play/cafe': '/cafe', '/game/feed': '/pet', '/game/cafe': '/cafe' };

export default function App() {
  const rawRoute = useHashRoute();
  const route = ALIASES[rawRoute] ?? rawRoute;
  const online = useOnline();
  const { t } = useApp();
  const inGame = route.startsWith('/play/') || route === '/pet' || route === '/cafe';
  const season = activeEvents()[0];
  const detail = route.startsWith('/game/') && gameById(route.slice(6)) ? route.slice(6) : null;
  const Page = detail ? GameDetail : PAGES[route] ?? Home;
  const navRoute = detail ? '/explore' : route === '/redeem' ? '/' : route === '/card' ? '/messages' : PAGES[route] ? route : '/';

  useEffect(() => {
    if (ALIASES[rawRoute]) navigate(ALIASES[rawRoute], true);
  }, [rawRoute]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route]);

  return (
    <MotionConfig reducedMotion="user">
      <div className={`app ${inGame ? 'in-game' : ''}`}>
        <Background />
        {!inGame && season && <EventDecor deco={season.def.deco} />}
        {!inGame && <TopBar />}
        <main className="app-main">
          {/* the new page appears right away; a CSS fade-in that can never leave it hidden */}
          <div key={route} className="route route-in">
            <PageBoundary key={route}>
              <Suspense fallback={<Loading />}>
                <Page />
              </Suspense>
            </PageBoundary>
          </div>
        </main>
        {!inGame && <BottomNav route={navRoute} />}
        <AnimatePresence>
          {!online && !inGame && (
            <motion.div className="offline-pill" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}>
              {t.about.offline}
            </motion.div>
          )}
        </AnimatePresence>
        <UpdateBar />
        <Toasts />
        <SpecialLockHost />
      </div>
    </MotionConfig>
  );
}
