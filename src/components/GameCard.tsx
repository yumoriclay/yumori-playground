import { motion } from 'framer-motion';
import { ArtIcon } from '../assets/art/art';
import { useApp } from '../context/AppContext';
import { navigate } from '../hooks/useHashRoute';
import type { GameId, GameInfo } from '../data/games';
import type { Progress } from '../services/progress';
import type { Translation } from '../translations';
import { SCENES } from '../games/stars/scenes';
import { PUZZLES } from '../games/puzzle/puzzles';
import { SEEK_LOCATIONS } from '../games/seek/seekData';
import { SONGS } from '../games/rhythm/songs';
import { DRESS_ITEMS } from '../games/dress/outfit';
import { ownsItem } from '../games/dress/shop';
import { ALL_EXPRESSIONS } from './Yumori';
import StarRow from './StarRow';

export interface GameStat {
  label: string;
  stars: number | null;
  text: string | null;
  played: boolean;
}

/** a one-line "best score / progress" summary for every game */
export function gameStat(id: GameId, p: Progress, t: Translation): GameStat {
  const played = p.played.includes(id);
  const s = (label: string, text: string): GameStat => ({ label, stars: null, text, played });
  switch (id) {
    case 'memory': {
      const b = p.memory.best;
      return { label: t.explore.best, stars: Math.max(b.easy?.stars ?? 0, b.normal?.stars ?? 0, b.hard?.stars ?? 0), text: null, played };
    }
    case 'stars': return s(t.explore.progress, `${SCENES.filter((x) => p.stars.scenes[x.id]?.done).length} / ${SCENES.length}`);
    case 'feed': return s(t.collection.expressions, `${p.feed.expressions.length} / ${ALL_EXPRESSIONS.length}`);
    case 'garden': return s(t.collection.gardens, `${p.garden.gardens.length}`);
    case 'puzzle': return s(t.hub.pictures, `${p.puzzle.done.length} / ${PUZZLES.length}`);
    case 'catcher': return s(t.explore.best, `${p.catcher.best}`);
    case 'dress': return s(t.hub.wardrobe, `${DRESS_ITEMS.filter((i) => ownsItem(p, i)).length} / ${DRESS_ITEMS.length}`);
    case 'cafe': return s(t.hub.served, `${p.cafe.served}`);
    case 'room': return s(t.hub.rooms, `${p.room.rooms.length}`);
    case 'stack': return s(t.explore.best, `${p.stack.best}`);
    case 'seek': return s(t.hub.places, `${SEEK_LOCATIONS.filter((l) => (p.seek.cleared[l.id] ?? 0) > 0).length} / ${SEEK_LOCATIONS.length}`);
    case 'rhythm': return s(t.hub.songs, `${p.rhythm.cleared.length} / ${SONGS.length}`);
  }
}

export function useGameProgress(id: GameId) {
  const { progress, t } = useApp();
  return gameStat(id, progress, t);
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
        navigate(compact || game.core ? game.path : `/game/${game.id}`);
      }}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 + Math.min(index, 8) * 0.06, type: 'spring', stiffness: 260, damping: 22 }}
      whileTap={{ scale: 0.96 }}
      whileHover={{ y: -4 }}
      aria-label={`${info.name}. ${info.desc}`}
    >
      <div className="game-card-art">
        <span className="gca-a"><ArtIcon id={game.art[0]} size={compact ? 58 : 72} /></span>
        <span className="gca-b"><ArtIcon id={game.art[1]} size={compact ? 38 : 46} /></span>
      </div>
      <div className="game-card-text">
        {!compact && <span className="cat-tag">{t.hub.categories[game.category]}</span>}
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
