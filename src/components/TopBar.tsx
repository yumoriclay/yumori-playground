import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { IconMusic, IconSound, IconStar, IconBack } from './Icons';

interface Props {
  onBack?: () => void;
  title?: string;
}

export default function TopBar({ onBack, title }: Props) {
  const { t, lang, setLang, settings, setMusic, setSfx, progress, sfx } = useApp();
  return (
    <header className="topbar">
      <div className="topbar-left">
        {onBack ? (
          <button className="icon-btn" onClick={onBack} aria-label={t.common.back}>
            <IconBack size={22} />
          </button>
        ) : null}
        {title ? (
          <span className="topbar-title">{title}</span>
        ) : (
          <div className="star-pill" aria-label={`${progress.totalStarsEarned} ${t.common.stars}`}>
            <IconStar size={20} />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={progress.totalStarsEarned}
                initial={{ y: -14, opacity: 0, scale: 1.4 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 14, opacity: 0 }}
              >
                {progress.totalStarsEarned}
              </motion.span>
            </AnimatePresence>
          </div>
        )}
      </div>
      <div className="topbar-right">
        <button
          className="lang-toggle"
          onClick={() => {
            setLang(lang === 'en' ? 'id' : 'en');
            sfx('switch');
          }}
          aria-label={`${t.settings.language}: ${t.langName}`}
        >
          <span className={lang === 'en' ? 'on' : ''}>EN</span>
          <span className={lang === 'id' ? 'on' : ''}>ID</span>
        </button>
        <button
          className={`icon-btn ${settings.music ? '' : 'muted'}`}
          onClick={() => {
            setMusic(!settings.music);
            sfx('switch');
          }}
          aria-pressed={settings.music}
          aria-label={`${t.settings.music}: ${settings.music ? t.settings.on : t.settings.off}`}
        >
          <IconMusic size={22} off={!settings.music} />
        </button>
        <button
          className={`icon-btn ${settings.sfx ? '' : 'muted'}`}
          onClick={() => {
            const next = !settings.sfx;
            setSfx(next);
            if (next) window.setTimeout(() => sfx('switch'), 0);
          }}
          aria-pressed={settings.sfx}
          aria-label={`${t.settings.sfx}: ${settings.sfx ? t.settings.on : t.settings.off}`}
        >
          <IconSound size={22} off={!settings.sfx} />
        </button>
      </div>
    </header>
  );
}
