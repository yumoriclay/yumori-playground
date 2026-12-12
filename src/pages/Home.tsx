import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import LivingYumori from '../components/living/LivingYumori';
import DailyMissions from '../components/DailyMissions';
import { ArtIcon } from '../assets/art/art';
import { MINIGAMES } from '../data/games';
import CoreCards from '../components/CoreCards';
import GameCard from '../components/GameCard';
import { MESSAGES, messageOfTheDay } from '../data/messages';
import { navigate } from '../hooks/useHashRoute';
import { todayKey } from '../services/progress';
import { InstallBanner } from '../components/Install';
import { BADGES } from '../data/badges';
import { IconStar } from '../components/Icons';
import EventCard from '../components/EventCard';
import { activeEvents } from '../data/events';

function greeting(t: ReturnType<typeof useApp>['t']) {
  const h = new Date().getHours();
  if (h < 11) return t.home.greetMorning;
  if (h < 15) return t.home.greetAfternoon;
  if (h < 19) return t.home.greetEvening;
  return t.home.greetNight;
}

export default function Home() {
  const { t, lang, progress, update, awardStars, sfx, balance } = useApp();
  const giftReady = progress.daily.lastGift !== todayKey();
  const [giftOpening, setGiftOpening] = useState(false);
  const openGift = () => {
    if (!giftReady || giftOpening) return;
    setGiftOpening(true);
    sfx('open');
    window.setTimeout(() => {
      sfx('sparkle');
      awardStars(1);
      update((p) => ({ ...p, daily: { ...p.daily, lastGift: todayKey() } }));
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
          <LivingYumori size={176} />
        </div>
        <p className="hint-text">{t.living.holdHint}</p>
      </section>

      <CoreCards />

      <div className="stat-row">
        <button className="stat-chip" onClick={() => navigate('/collection')}>
          <IconStar size={26} />
          <span><b>{balance}</b><small>{t.home.yourStars}</small></span>
        </button>
        <button className="stat-chip" onClick={() => navigate('/collection')}>
          <ArtIcon id="heart" size={28} />
          <span><b>{badgeCount}/{BADGES.length}</b><small>{t.home.badges}</small></span>
        </button>
      </div>

      <InstallBanner />

      {activeEvents().map((run) => (
        <EventCard key={run.instance} run={run} />
      ))}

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

      <button className="card code-card" onClick={() => { sfx('tap'); navigate('/redeem'); }}>
        <motion.span className="code-card-art" animate={{ rotate: [0, -6, 6, 0] }} transition={{ repeat: Infinity, duration: 3.2, repeatDelay: 1.5 }}>
          <ArtIcon id="secretCard" size={52} />
        </motion.span>
        <span className="code-card-text">
          <strong>{t.special.homeCardTitle}</strong>
          <small>{t.special.homeCardBody}</small>
        </span>
        <span className="code-card-go" aria-hidden="true">▸</span>
      </button>

      <DailyMissions />

      <section>
        <div className="section-head">
          <h2>{t.core.minigames}</h2>
          <button className="link-btn" onClick={() => navigate('/explore')}>{t.home.allGames} ▸</button>
        </div>
        <div className="carousel">
          {MINIGAMES.map((g, i) => (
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
