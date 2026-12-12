import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { gameById, type GameId } from '../data/games';
import { BADGES } from '../data/badges';
import { useHashRoute, navigate } from '../hooks/useHashRoute';
import { ArtIcon } from '../assets/art/art';
import { gameStat } from '../components/GameCard';
import StarRow from '../components/StarRow';
import { IconBack, IconLock } from '../components/Icons';

export default function GameDetail() {
  const route = useHashRoute();
  const id = route.slice(6) as GameId;
  const game = gameById(id)!;
  const { t, progress, sfx } = useApp();
  const info = t.games[id];
  const how = t.howTo[id];
  const stat = gameStat(id, progress, t);
  const [level, setLevel] = useState<string | null>(game.levels ? game.levels[0] : null);
  const badges = BADGES.filter((b) => game.badges.includes(b.id));

  const play = () => {
    sfx('start');
    navigate(level ? `${game.path}?d=${level}` : game.path);
  };

  return (
    <div className="page game-detail">
      <button className="icon-btn detail-back" onClick={() => navigate('/explore')} aria-label={t.common.back}>
        <IconBack size={22} />
      </button>
      <motion.section className="detail-hero" style={{ background: game.bg }} initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 22 }}>
        <motion.span className="dh-a" animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 3 }}>
          <ArtIcon id={game.art[0]} size={110} />
        </motion.span>
        <motion.span className="dh-b" animate={{ y: [0, -4, 0], rotate: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 3.6, delay: 0.4 }}>
          <ArtIcon id={game.art[1]} size={64} />
        </motion.span>
        <div className="dh-tags">
          <span className="cat-tag">{t.hub.categories[game.category]}</span>
          <span className="cat-tag soft">{t.world2.places[game.location].name}</span>
        </div>
        <h1>{info.name}</h1>
        <p>{info.intro}</p>
      </motion.section>

      <section className="card">
        <h2 className="card-title">{t.hub.howToPlay}</h2>
        <ol className="how-list">
          {how.map((step, i) => (
            <motion.li key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }}>
              <span className="how-num">{i + 1}</span>
              {step}
            </motion.li>
          ))}
        </ol>
      </section>

      {game.levels && (
        <section className="card">
          <h2 className="card-title">{t.hub.difficulty}</h2>
          <div className="segmented wide" role="radiogroup" aria-label={t.hub.difficulty}>
            {game.levels.map((l) => (
              <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => { sfx('switch'); setLevel(l); }}>
                {t.hub.levels[l as 'easy']}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="card detail-stats">
        <div>
          <small>{t.hub.personalBest}</small>
          {!stat.played ? <b>{t.hub.notYet}</b> : stat.stars !== null ? <StarRow value={stat.stars} size={22} animate={false} /> : <b>{stat.label}: {stat.text}</b>}
        </div>
        {game.collection && (
          <button className="btn btn-soft btn-small" onClick={() => { sfx('tap'); navigate(`/collection?tab=treasures&c=${game.collection}`); }}>
            {t.hub.seeCollection} ▸
          </button>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">{t.hub.achievements}</h2>
        <div className="detail-badges">
          {badges.map((b) => {
            const got = !!progress.badges[b.id];
            const pr = b.progress?.(progress);
            return (
              <div key={b.id} className={`detail-badge ${got ? 'got' : 'locked'}`}>
                <span className="db-art" style={got ? { background: `radial-gradient(circle at 50% 35%, #fff, ${b.color})` } : undefined}>
                  <ArtIcon id={b.art} size={34} />
                  {!got && <span className="badge-lock"><IconLock size={12} /></span>}
                </span>
                <span className="db-text">
                  <strong>{t.badges[b.id].name}</strong>
                  <small>{t.badges[b.id].desc}</small>
                  {!got && pr && (
                    <span className="mini-progress" aria-label={`${pr[0]} / ${pr[1]}`}>
                      <span style={{ width: `${(pr[0] / pr[1]) * 100}%` }} />
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      <div className="detail-play">
        <motion.button className="btn btn-primary btn-big" onClick={play} whileTap={{ scale: 0.95 }} animate={{ scale: [1, 1.03, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
          {t.common.play} ▸
        </motion.button>
      </div>
    </div>
  );
}
