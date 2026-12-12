import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import { IconBack } from '../../../components/Icons';
import { ACTIVITIES, type ActivityId } from '../petData';

export interface ActivityProps {
  /** report the final score (0..max) */
  onFinish: (score: number, max: number) => void;
}

export function activityReward(id: ActivityId, score: number, max: number) {
  const def = ACTIVITIES.find((a) => a.id === id)!;
  const r = max > 0 ? Math.max(0, Math.min(1, score / max)) : 1;
  return { xp: Math.round(def.xp * (0.5 + r * 0.5)), care: Math.max(1, Math.round(def.care * (0.4 + r * 0.6))) };
}

/** Frame around every mini activity: title, quit, and a friendly result card. */
export default function ActivityShell({
  id, best, children, onClose, onDone,
}: {
  id: ActivityId;
  best: number;
  children: (finish: (score: number, max: number) => void, round: number) => ReactNode;
  onClose: () => void;
  /** called once per finished round with the reward that was given */
  onDone: (score: number, max: number) => void;
}) {
  const { t, sfx } = useApp();
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<{ score: number; max: number } | null>(null);

  const finish = (score: number, max: number) => {
    if (result) return;
    setResult({ score, max });
    sfx('win');
    onDone(score, max);
  };
  const reward = result ? activityReward(id, result.score, result.max) : null;

  return (
    <motion.div className="pet-activity" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 30 }} role="dialog" aria-label={t.pet.play.names[id]}>
      <header className="pet-act-head">
        <button className="icon-btn sm" onClick={() => { sfx('tap'); onClose(); }} aria-label={t.pet.play.back}>
          <IconBack size={18} />
        </button>
        <h2>{t.pet.play.names[id]}</h2>
        <span className="pet-act-best">{best > 0 ? t.pet.play.best(best) : ''}</span>
      </header>
      <p className="pet-act-desc">{t.pet.play.desc[id]}</p>
      <div className="pet-act-stage">
        {!result && children(finish, round)}
        {result && reward && (
          <motion.div className="pet-act-result" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 16 }}>
            <Yumori expression={result.score >= result.max * 0.6 ? 'sparkle' : 'happy'} size={120} />
            <h3>{result.score >= result.max * 0.3 ? t.pet.play.result : t.pet.play.resultSoft}</h3>
            <p className="pet-act-score">{t.pet.play.score(result.score)}</p>
            <p className="pet-act-reward">{t.pet.play.reward(reward.xp, reward.care)}</p>
            <div className="pet-act-actions">
              <button className="btn btn-primary" onClick={() => { sfx('start'); setResult(null); setRound((r) => r + 1); }}>{t.pet.play.again}</button>
              <button className="btn btn-soft" onClick={() => { sfx('tap'); onClose(); }}>{t.pet.play.back}</button>
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
