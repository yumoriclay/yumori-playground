import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import { ArtIcon } from '../../../assets/art/art';
import { CafeChef, useChef, type ChefAct } from '../CafeScene';
import { starsFor, type CafeRecipe } from '../cafeRecipes';
import { buzz, reduce } from '../lab/benchKit';
import KitchenStage from './KitchenStage';
import type { KStep } from './index';

type Medal = 'gold' | 'silver' | 'bronze';
export const medalOf = (q: number): Medal => (q >= 0.85 ? 'gold' : q >= 0.6 ? 'silver' : 'bronze');
const ACT: Partial<Record<KStep['k'], ChefAct>> = { mix: 'stir', whip: 'stir', stove: 'cook', bake: 'look', fry: 'cook', crepe: 'cook', add: 'flour', dust: 'flour', knead: 'stir' };

/**
 * Cook a recipe gesture by gesture. With `prep` it only prepares: the score is
 * handed on to the next station instead of showing the finished plate.
 */
export default function KitchenStation({ recipe, steps, upgrades, onFinish, onCancel, prep, practice }: {
  recipe: CafeRecipe;
  steps: KStep[];
  upgrades: string[];
  onFinish: (quality: number) => void;
  onCancel?: () => void;
  prep?: boolean;
  practice?: boolean;
}) {
  const { t, sfx, voice } = useApp();
  const K = t.kitchen;
  const [i, setI] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const [flash, setFlash] = useState<Medal | null>(null);
  const [plated, setPlated] = useState(false);
  const chef = useChef();
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (f: () => void, ms: number) => { timers.current.push(window.setTimeout(f, ms)); };
  const step = steps[i];
  const label = (s: KStep) => (K.steps[s.say ?? s.k] ?? K.steps[s.k])[0];

  useEffect(() => { if (step) chef.say(ACT[step.k] ?? 'look', 2200, ''); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const done = (q: number) => {
    const next = [...scores, q];
    const m = medalOf(q);
    setScores(next);
    later(() => {
      setFlash(m); buzz(m === 'gold' ? 25 : 12);
      sfx(m === 'gold' ? 'perfect' : m === 'silver' ? 'correct' : 'good');
      chef.say(m === 'gold' ? 'cheer' : m === 'silver' ? 'taste' : 'oops', 1300, K.chef[m][next.length % K.chef[m].length]);
    }, 250);
    later(() => {
      setFlash(null);
      if (next.length < steps.length) { setI((x) => x + 1); return; }
      const all = next.reduce((a, b) => a + b, 0) / next.length;
      if (prep) { onFinish(all); return; }
      setPlated(true); sfx('tada'); if (starsFor(all) === 3) voice('happy');
      chef.say(starsFor(all) === 3 ? 'dance' : 'cheer', 2600, K.plated[starsFor(all) - 1]);
    }, 1350);
  };

  const q = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const stars = starsFor(q);

  return (
    <div className="cook-station kt-station" role="dialog" aria-label={t.cafe2.cook.title}>
      <div className="cook-head">
        <div>
          <span className="card-kicker">{prep ? K.prep : t.cafe2.cook.title}{!plated && ` · ${t.cafe2.cook.progress(Math.min(i + 1, steps.length), steps.length)}`}</span>
          <strong>{t.cafe2.recipes[recipe.id]?.[0] ?? recipe.id}</strong>
        </div>
        <div className="kt-chef"><CafeChef act={chef.act} line={chef.line} size={54} /></div>
      </div>
      <ol className="kt-steps">
        {steps.map((s, k) => <li key={k} className={k < scores.length ? medalOf(scores[k]) : k === i ? 'now' : ''} title={label(s)}><span>{k < scores.length ? '★' : k + 1}</span></li>)}
      </ol>

      {!plated && step && (
        <div className="kt-hold">
          <KitchenStage key={i} step={step} upgrades={upgrades} onDone={done} />
          <AnimatePresence>
            {flash && (
              <motion.div className={`kt-medal ${flash}`} initial={reduce ? { opacity: 0 } : { scale: 0.3, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 15 }}>
                <b aria-hidden>★</b><strong>{K.medal[flash]}</strong>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {plated && (
        <div className="cook-plated kt-plated">
          <div className="kt-dish">
            {stars === 3 && <span className="bench-rays" aria-hidden />}
            <motion.span initial={reduce ? false : { scale: 0.3, y: -50, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 13 }}><ArtIcon id={recipe.art} size={176} /></motion.span>
          </div>
          <div className="plate-stars" role="img" aria-label={t.cafe2.starsLabel(stars)}>
            {[1, 2, 3].map((s) => <motion.span key={s} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.25 * s, type: 'spring', stiffness: 300, damping: 12 }} className={s <= stars ? 'on' : ''}>★</motion.span>)}
          </div>
          <p className="muted-text center">{t.cafe2.cook.plated[stars - 1]}</p>
          <ul className="kt-sum">
            {steps.map((s, k) => <li key={k} className={medalOf(scores[k])}><b aria-hidden>★</b><span>{label(s)}</span><small>{K.medal[medalOf(scores[k])]}</small></li>)}
          </ul>
          <button className="btn btn-primary btn-big" onClick={() => onFinish(q)}>{practice ? t.lab.result.done : `${t.cafe2.serve} ▸`}</button>
        </div>
      )}
      {onCancel && !plated && <button className="cook-cancel" onClick={onCancel}>{practice ? t.common.back : t.cafe2.cook.cancel}</button>}
    </div>
  );
}
