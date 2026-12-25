import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { navigate } from '../hooks/useHashRoute';
import { useNotes, waiting } from '../post/notes';
import { unreadMail } from '../post/mail';
import { NavAbout, NavCollection, NavExplore, NavHome, NavMessages } from './Icons';

const TABS = [
  { path: '/', key: 'home', Icon: NavHome },
  { path: '/explore', key: 'explore', Icon: NavExplore },
  { path: '/collection', key: 'collection', Icon: NavCollection },
  { path: '/messages', key: 'messages', Icon: NavMessages },
  { path: '/about', key: 'about', Icon: NavAbout },
] as const;

export default function BottomNav({ route }: { route: string }) {
  const { t, sfx, progress } = useApp();
  const mail = unreadMail(progress.messages.mail).length + waiting(useNotes()).length;
  return (
    <nav className="bottom-nav" aria-label="Main">
      {TABS.map(({ path, key, Icon }) => {
        const active = route === path;
        return (
          <button
            key={path}
            className={`nav-item ${active ? 'active' : ''}`}
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              if (!active) sfx('tap');
              navigate(path);
            }}
          >
            {active && <motion.span layoutId="nav-bubble" className="nav-bubble" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
            <motion.span className="nav-icon" animate={active ? { y: -3, scale: 1.12 } : { y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 400, damping: 18 }}>
              <Icon active={active} />
              {key === 'messages' && mail > 0 && <i className="nav-dot" />}
            </motion.span>
            <span className="nav-label">{t.nav[key]}{key === 'messages' && mail > 0 && <span className="sr-only">, {t.post.mailNew(mail)}</span>}</span>
          </button>
        );
      })}
    </nav>
  );
}
