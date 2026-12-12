import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { CATEGORIES, MINIGAMES, type CategoryId } from '../data/games';
import CoreCards from '../components/CoreCards';
import { LOCATIONS, locationUnlocked, worldLevel, type LocationId } from '../data/world';
import GameCard from '../components/GameCard';
import Yumori from '../components/Yumori';
import { ArtIcon } from '../assets/art/art';
import { IconLock, IconStar } from '../components/Icons';

export const LOCATION_GIFT = 3;

export default function Explore() {
  const { t, progress, sfx, claimReward, update, pushToast } = useApp();
  const [cat, setCat] = useState<CategoryId | null>(null);
  const [loc, setLoc] = useState<LocationId | null>(null);
  const lvl = worldLevel(progress.totalStarsEarned);

  const games = useMemo(() => MINIGAMES.filter((g) => (!cat || g.category === cat) && (!loc || g.location === loc)), [cat, loc]);

  const visit = (id: LocationId) => {
    const open = locationUnlocked(progress, id);
    if (!open) {
      sfx('wrong');
      return;
    }
    if (!progress.locations[id]) {
      // first visit to a newly awake place: a one-time gift + keepsake
      if (claimReward(`loc:${id}`, LOCATION_GIFT)) {
        update((p) => ({ ...p, locations: { ...p.locations, [id]: Date.now() } }));
        sfx('unlock');
        const def = LOCATIONS.find((l) => l.id === id)!;
        pushToast({ kind: 'stars', text: t.world2.awake(t.world2.places[id].name), sub: t.common.starsEarned(LOCATION_GIFT), art: def.keepsake });
      }
    } else sfx('select');
    const next = loc === id ? null : id;
    setLoc(next);
  };

  return (
    <div className="page">
      <header className="page-head">
        <motion.div initial={{ rotate: -10, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring' }}>
          <Yumori expression="sparkle" size={70} />
        </motion.div>
        <div>
          <h1>{t.explore.title}</h1>
          <p>{t.explore.subtitle}</p>
        </div>
      </header>

      <section className="world-card card" aria-label={t.world2.mapTitle}>
        <div className="world-level">
          <span className="lvl-badge">{t.world2.level(lvl.level)}</span>
          <div className="progress-bar" aria-hidden="true">
            <motion.span initial={{ width: 0 }} animate={{ width: `${lvl.pct * 100}%` }} transition={{ duration: 0.8 }} />
          </div>
          <small><IconStar size={14} /> {progress.totalStarsEarned} / {lvl.to}</small>
        </div>
        <div className="world-map" role="list">
          {LOCATIONS.map((l, i) => {
            const open = locationUnlocked(progress, l.id);
            const fresh = open && !progress.locations[l.id];
            return (
              <motion.button
                key={l.id}
                role="listitem"
                className={`place ${open ? 'open' : 'locked'} ${loc === l.id ? 'on' : ''} ${fresh ? 'fresh' : ''}`}
                style={{ background: open ? l.bg : undefined }}
                onClick={() => visit(l.id)}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05, type: 'spring', stiffness: 260, damping: 18 }}
                whileTap={{ scale: 0.93 }}
                aria-pressed={loc === l.id}
                aria-label={`${t.world2.places[l.id].name}${open ? '' : ` — ${t.world2.needStars(l.need)}`}`}
              >
                <span className="place-art"><ArtIcon id={l.art} size={44} /></span>
                <span className="place-name">{t.world2.places[l.id].name}</span>
                {!open && <span className="place-lock"><IconLock size={14} /> {l.need}★</span>}
                {fresh && <span className="place-new">{t.world2.newPlace}</span>}
              </motion.button>
            );
          })}
        </div>
        <AnimatePresence mode="wait">
          {loc && (
            <motion.p key={loc} className="place-desc" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {t.world2.places[loc].desc}
            </motion.p>
          )}
        </AnimatePresence>
      </section>

      <CoreCards />

      <div className="section-head minigame-head">
        <h2>{t.core.minigames}</h2>
        <small>{t.core.minigamesHint}</small>
      </div>

      <div className="chip-row" role="tablist" aria-label={t.hub.categoriesLabel}>
        <button role="tab" aria-selected={!cat} className={`chip ${!cat ? 'on' : ''}`} onClick={() => { sfx('switch'); setCat(null); }}>
          {t.hub.all}
        </button>
        {CATEGORIES.filter((c) => MINIGAMES.some((g) => g.category === c.id)).map((c) => (
          <button key={c.id} role="tab" aria-selected={cat === c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => { sfx('switch'); setCat(cat === c.id ? null : c.id); }}>
            <ArtIcon id={c.art} size={20} /> {t.hub.categories[c.id]}
          </button>
        ))}
      </div>

      <motion.div className="game-list" layout>
        {games.map((g, i) => (
          <GameCard key={g.id} game={g} index={i} />
        ))}
        {!games.length && (
          <div className="empty-state">
            <Yumori expression="curious" size={90} />
            <p>{t.hub.noGames}</p>
            <button className="btn btn-soft btn-small" onClick={() => { setCat(null); setLoc(null); }}>{t.hub.all}</button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
