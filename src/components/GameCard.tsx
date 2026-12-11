import { motion } from 'framer-motion';
import { ArtIcon } from '../assets/art/art';
import { useApp } from '../context/AppContext';
import { navigate } from '../hooks/useHashRoute';
import type { GameInfo } from '../data/games';
import { SCENES } from '../games/stars/scenes';
import { ALL_EXPRESSIONS } from './Yumori';
import StarRow from './StarRow';

export function useGameProgress(id: GameInfo['id']) {
  const { progress, t } = useApp();
  switch (id) {
    case 'memory': {
      const b = progress.memory.best;
      const stars = Math.max(b.easy?.stars ?? 0, b.normal?.stars ?? 0, b.hard?.stars ?? 0);
      return { label: `${t.explore.best}`, stars, text: null as string | null, played: progress.played.includes(id) };
    }
    case 'stars': {
      const done = SCENES.filter((s) => progress.stars.scenes[s.id]?.done).length;
      return { label: t.explore.progress, stars: null, text: `${done} / ${SCENES.length}`, played: progress.played.includes(id) };
    }
    case 'feed':
      return { label: t.collection.expressions, stars: null, text: `${progress.feed.expressions.length} / ${ALL_EXPRESSIONS.length}`, played: progress.played.includes(id) };
    case 'garden':
      return { label: t.collection.gardens, stars: null, text: `${progress.garden.gardens.length}`, played: progress.played.includes(id) };
  }
}

export default function GameCard({ game, compact, index = 0 }: { game: GameInfo; compact?: boolean; index?: number }) {
  const { t, sfx } = useApp();
  const info = t.games[game.id];
  const prog = useGameProgress(game.id);
  return (
    <motion.button
      className={`game-card ${compact ? 'compact' : ''}`}
      style={{ background: game.bg }}
      onClick={() => {
        sfx('pop');
        navigate(game.path);
      }}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 + index * 0.07, type: 'spring', stiffness: 260, damping: 22 }}
      whileTap={{ scale: 0.96 }}
      whileHover={{ y: -4 }}
    >
      <div className="game-card-art">
        <span className="gca-a"><ArtIcon id={game.art[0]} size={compact ? 58 : 72} /></span>
        <span className="gca-b"><ArtIcon id={game.art[1]} size={compact ? 38 : 46} /></span>
      </div>
      <div className="game-card-text">
        <strong>{info.name}</strong>
        {!compact && <span>{info.desc}</span>}
        <span className="game-card-prog">
          {!prog.played ? (
            <em className="new-tag">{t.explore.new}</em>
          ) : prog.stars !== null ? (
            <StarRow value={prog.stars} size={16} animate={false} />
          ) : (
            <>
              {prog.label}: <b>{prog.text}</b>
            </>
          )}
        </span>
      </div>
      {!compact && <span className="play-chip">{t.common.play} ▸</span>}
    </motion.button>
  );
}
