import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { IconMusic, IconSound, IconStar, IconBack } from './Icons';

interface Props {
  onBack?: () => void;
  title?: string;
}

export default function TopBar({ onBack, title }: Props) {
  const { t, lang, setLang, settings, setMusic, soundsOn, setAllSounds, balance, sfx } = useApp();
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
          <div className="star-pill" aria-label={`${balance} ${t.common.stars}`}>
            <IconStar size={20} />
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={balance}
                initial={{ y: -14, opacity: 0, scale: 1.4 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: 14, opacity: 0 }}
              >
                {balance}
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
          className={`icon-btn ${soundsOn ? '' : 'muted'}`}
          onClick={() => {
            const next = !soundsOn;
            setAllSounds(next);
            if (next) window.setTimeout(() => sfx('switch'), 0);
          }}
          aria-pressed={soundsOn}
          aria-label={`${t.mixer.allSounds}: ${soundsOn ? t.settings.on : t.settings.off}`}
        >
          <IconSound size={22} off={!soundsOn} />
        </button>
      </div>
    </header>
  );
}
