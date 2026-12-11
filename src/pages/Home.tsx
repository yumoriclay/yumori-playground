import { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Yumori, { type Expression } from '../components/Yumori';
import { ArtIcon } from '../assets/art/art';
import { GAMES } from '../data/games';
import GameCard from '../components/GameCard';
import { MESSAGES, messageOfTheDay } from '../data/messages';
import { navigate } from '../hooks/useHashRoute';
import { todayKey } from '../services/progress';
import { InstallBanner } from '../components/Install';
import { BADGES } from '../data/badges';
import { IconStar } from '../components/Icons';

const TAP_EXPR: Expression[] = ['happy', 'giggle', 'wink', 'love', 'surprised', 'blush', 'sparkle'];

function greeting(t: ReturnType<typeof useApp>['t']) {
  const h = new Date().getHours();
  if (h < 11) return t.home.greetMorning;
  if (h < 15) return t.home.greetAfternoon;
  if (h < 19) return t.home.greetEvening;
  return t.home.greetNight;
}

export default function Home() {
  const { t, lang, progress, update, awardStars, sfx } = useApp();
  const [expr, setExpr] = useState<Expression>('idle');
  const [line, setLine] = useState<string | null>(null);
  const [hearts, setHearts] = useState<number[]>([]);
  const timer = useRef<number>(0);
  const heartId = useRef(0);

  const poke = useCallback(() => {
    const e = TAP_EXPR[Math.floor(Math.random() * TAP_EXPR.length)];
    setExpr(e);
    const lines = t.home.hiLines;
    setLine(lines[Math.floor(Math.random() * lines.length)]);
    sfx(e === 'giggle' ? 'giggle' : 'boing');
    const id = heartId.current++;
    setHearts((h) => [...h.slice(-5), id]);
    window.setTimeout(() => setHearts((h) => h.filter((x) => x !== id)), 1400);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setExpr('idle');
      setLine(null);
    }, 2200);
  }, [t, sfx]);

  const giftReady = progress.daily.lastGift !== todayKey();
  const [giftOpening, setGiftOpening] = useState(false);
  const openGift = () => {
    if (!giftReady || giftOpening) return;
    setGiftOpening(true);
    sfx('open');
    window.setTimeout(() => {
      sfx('sparkle');
      awardStars(1);
      update((p) => ({ ...p, daily: { lastGift: todayKey() } }));
      setGiftOpening(false);
    }, 700);
  };

  const motd = MESSAGES[messageOfTheDay()];
  const badgeCount = Object.keys(progress.badges).length;

  return (
    <div className="page home">
      <section className="hero">
        <motion.p className="hero-greet" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
          {greeting(t)}
        </motion.p>
        <motion.h1 className="hero-title" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.05 }}>
          {t.world}
        </motion.h1>
        <p className="hero-tagline">{t.tagline}</p>

        <div className="hero-stage">
          <span className="hero-deco d1"><ArtIcon id="mushroomLav" size={54} /></span>
          <span className="hero-deco d2"><ArtIcon id="tulip" size={46} /></span>
          <span className="hero-deco d3"><ArtIcon id="sparkle" size={30} /></span>
          <span className="hero-deco d4"><ArtIcon id="butterfly" size={40} /></span>
          <AnimatePresence>
            {line && (
              <motion.div key={line} className="speech" initial={{ opacity: 0, y: 10, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                {line}
              </motion.div>
            )}
          </AnimatePresence>
          <motion.button
            className="yumori-btn"
            onClick={poke}
            aria-label={t.home.tapYumori}
            whileTap={{ scale: 0.92, rotate: -3 }}
            animate={expr !== 'idle' ? { y: [0, -18, 0] } : { y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <Yumori expression={expr} size={176} wave={expr === 'idle'} />
          </motion.button>
          {hearts.map((h) => (
            <motion.span
              key={h}
              className="float-heart"
              initial={{ y: 0, opacity: 1, x: 0, scale: 0.6 }}
              animate={{ y: -120, opacity: 0, x: (h % 2 ? 1 : -1) * (20 + (h % 3) * 14), scale: 1.2 }}
              transition={{ duration: 1.3, ease: 'easeOut' }}
            >
              ♥
            </motion.span>
          ))}
        </div>
        <p className="hint-text">{t.home.tapYumori}</p>
      </section>

      <div className="stat-row">
        <button className="stat-chip" onClick={() => navigate('/collection')}>
          <IconStar size={26} />
          <span><b>{progress.totalStarsEarned}</b><small>{t.home.yourStars}</small></span>
        </button>
        <button className="stat-chip" onClick={() => navigate('/collection')}>
          <ArtIcon id="heart" size={28} />
          <span><b>{badgeCount}/{BADGES.length}</b><small>{t.home.badges}</small></span>
        </button>
      </div>

      <InstallBanner />

      <motion.section className={`gift-card ${giftReady ? 'ready' : ''}`} layout>
        <motion.button
          className="gift-box"
          onClick={openGift}
          disabled={!giftReady}
          aria-label={t.home.dailyGiftOpen}
          animate={giftOpening ? { rotate: [0, -12, 12, -8, 8, 0], scale: [1, 1.15, 1] } : giftReady ? { y: [0, -4, 0] } : {}}
          transition={giftOpening ? { duration: 0.7 } : { repeat: Infinity, duration: 1.8 }}
        >
          <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
            <rect x="10" y="26" width="44" height="30" rx="5" fill={giftReady ? '#ffc2d6' : '#e9e4f2'} stroke="#6b4a5a" strokeWidth="2.5" />
            <rect x="6" y="18" width="52" height="12" rx="4" fill={giftReady ? '#ff9fbd' : '#d8d2e6'} stroke="#6b4a5a" strokeWidth="2.5" />
            <rect x="28" y="18" width="8" height="38" fill={giftReady ? '#ffe27a' : '#fff'} stroke="#6b4a5a" strokeWidth="2" />
            <path d="M32 18 C 20 4 12 14 22 18 M32 18 C 44 4 52 14 42 18" fill="none" stroke="#6b4a5a" strokeWidth="2.5" />
          </svg>
        </motion.button>
        <div className="gift-text">
          {giftReady ? (
            <>
              <strong>{t.home.dailyGift}</strong>
              <span>{t.home.dailyGiftBody}</span>
              <button className="btn btn-small btn-primary" onClick={openGift}>{t.home.dailyGiftOpen}</button>
            </>
          ) : (
            <span>{t.home.dailyGiftDone}</span>
          )}
        </div>
      </motion.section>

      <section>
        <div className="section-head">
          <h2>{t.home.letsPlay}</h2>
          <button className="link-btn" onClick={() => navigate('/explore')}>{t.home.allGames} ▸</button>
        </div>
        <div className="carousel">
          {GAMES.map((g, i) => (
            <GameCard key={g.id} game={g} compact index={i} />
          ))}
        </div>
      </section>

      <section className="motd card" onClick={() => navigate('/messages')} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && navigate('/messages')}>
        <div className="motd-art"><ArtIcon id={motd.art} size={56} /></div>
        <div>
          <h2 className="card-kicker">{t.home.todayMessage}</h2>
          <p className="motd-text">“{motd[lang]}”</p>
          <span className="link-btn">{t.home.moreMessages} ▸</span>
        </div>
      </section>
    </div>
  );
}
