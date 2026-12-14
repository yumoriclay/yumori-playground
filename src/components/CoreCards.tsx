import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { navigate } from '../hooks/useHashRoute';
import { ArtIcon } from '../assets/art/art';
import Yumori from './Yumori';
import { loadJSON } from '../services/storage';
import { levelFromXp } from '../games/pet/petData';
import { levelFromXp as cafeLevelFromXp } from '../games/cafe/cafeWorld';

/** The two core experiences — Yumori's Home and the Café — as big storybook cards. */
export default function CoreCards() {
  const { t, sfx, progress } = useApp();
  const pet = loadJSON<{ xp?: number } | null>('pet', null);
  const petLevel = levelFromXp(pet?.xp ?? 0).level;
  const cafeSave = loadJSON<{ xp?: number } | null>('cafe', null);
  const cafeLevel = cafeSave ? cafeLevelFromXp(cafeSave.xp ?? 0).level : 0;
  const go = (path: string) => {
    sfx('pop');
    navigate(path);
  };
  return (
    <section className="core-cards" aria-label={t.core.kicker}>
      <motion.button
        className="core-card core-pet"
        onClick={() => go('/pet')}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20 }}
        whileTap={{ scale: 0.97 }}
      >
        <span className="core-art">
          <span className="core-deco a"><ArtIcon id="bed" size={54} /></span>
          <span className="core-yumori"><Yumori expression="love" size={78} /></span>
          <span className="core-deco b"><ArtIcon id="strawberry" size={30} /></span>
        </span>
        <span className="core-text">
          <small>{t.core.kicker}</small>
          <strong>{t.core.petTitle}</strong>
          <span>{t.core.petBody}</span>
          <em className="core-chip">{pet ? t.core.level(petLevel) : t.explore.new} · {t.core.open} ▸</em>
        </span>
      </motion.button>
      <motion.button
        className="core-card core-cafe"
        onClick={() => go('/cafe')}
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 240, damping: 20, delay: 0.08 }}
        whileTap={{ scale: 0.97 }}
      >
        <span className="core-art">
          <span className="core-deco a"><ArtIcon id="teacup" size={44} /></span>
          <span className="core-yumori"><Yumori expression="happy" size={78} hat={<path d="M70 26 C 62 0 86 -8 100 4 C 114 -8 138 0 130 26 Z" fill="#fff" stroke="#6b4a5a" strokeWidth={4} />} /></span>
          <span className="core-deco b"><ArtIcon id="cake" size={34} /></span>
        </span>
        <span className="core-text">
          <small>{t.core.kicker}</small>
          <strong>{t.core.cafeTitle}</strong>
          <span>{t.core.cafeBody}</span>
          <em className="core-chip">{cafeLevel ? t.core.level(cafeLevel) : progress.cafe.served > 0 ? `${t.hub.served}: ${progress.cafe.served}` : t.explore.new} · {t.core.open} ▸</em>
        </span>
      </motion.button>
    </section>
  );
}
