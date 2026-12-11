import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { GAMES } from '../data/games';
import GameCard from '../components/GameCard';
import Yumori from '../components/Yumori';

export default function Explore() {
  const { t } = useApp();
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
      <div className="game-list">
        {GAMES.map((g, i) => (
          <GameCard key={g.id} game={g} index={i} />
        ))}
      </div>
    </div>
  );
}
