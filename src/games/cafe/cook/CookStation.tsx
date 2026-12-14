import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import { starsFor, type CafeRecipe, type Step, type Vessel } from '../cafeRecipes';
import { DishReveal, emptyLook, type DishLook } from './CookStage';
import { HeatStep, MixStep, PickStep, PourStep, ShapeStep, TapStep, TopStep, WrapStep } from './steps';

/** the vessel a step happens in */
function vesselOf(step: Step, prev: Vessel): Vessel {
  if (step.t === 'heat') return step.vessel === 'oven' ? 'oven' : prev === 'pot' ? 'pot' : step.vessel;
  return step.vessel;
}

/** move the dish to the next vessel, keeping its colour */
function carry(l: DishLook, v: Vessel): DishLook {
  if (l.vessel === v) return l;
  const fromHeat = l.baked > 0;
  const onPlate = v === 'plate' || v === 'board';
  return {
    ...l,
    vessel: v,
    items: [],
    toppings: [],
    stir: 0,
    fill: onPlate && (fromHeat || l.fill > 0) ? 0.7 : v === 'oven' ? l.fill : 0,
    bits: l.vessel === 'riceBowl' && v === 'board' ? { id: 'rice', n: 3 } : onPlate && l.bits.n ? l.bits : { id: '', n: 0 },
    wrapped: 0,
  };
}

/**
 * The cooking station: runs a recipe's steps one after another, each its own
 * little mechanic, then shows the finished plate with its stars.
 */
export default function CookStation({ recipe, upgrades, onFinish, onCancel }: {
  recipe: CafeRecipe;
  upgrades: string[];
  onFinish: (quality: number) => void;
  onCancel?: () => void;
}) {
  const { t, sfx } = useApp();
  const [i, setI] = useState(0);
  const [look, setLookState] = useState<DishLook>(() => emptyLook(vesselOf(recipe.steps[0], 'bowl')));
  const [scores, setScores] = useState<number[]>([]);
  const [plated, setPlated] = useState(false);
  const [flash, setFlash] = useState<number | null>(null);
  const setLook = useCallback((fn: (l: DishLook) => DishLook) => setLookState(fn), []);
  const step = recipe.steps[i];
  const busy = useRef(false);

  // each new step starts in its own vessel
  useEffect(() => {
    if (!step) return;
    busy.current = false;
    setLookState((l) => carry(l, vesselOf(step, l.vessel)));
  }, [i, step]);

  const done = useCallback(
    (q: number) => {
      if (busy.current) return;
      busy.current = true;
      setFlash(q);
      window.setTimeout(() => setFlash(null), 700);
      setScores((s) => {
        const next = [...s, q];
        if (next.length >= recipe.steps.length) {
          window.setTimeout(() => {
            setPlated(true);
            sfx('tada');
          }, 500);
        } else {
          window.setTimeout(() => setI((x) => x + 1), 500);
        }
        return next;
      });
    },
    [recipe.steps.length, sfx],
  );

  const quality = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const stars = starsFor(quality);
  const props = { look, setLook, done, upgrades };

  return (
    <div className="cook-station" role="dialog" aria-label={t.cafe2.cook.title}>
      <div className="cook-head">
        <div>
          <span className="card-kicker">{t.cafe2.cook.title}</span>
          <strong>{t.cafe2.recipes[recipe.id]?.[0] ?? recipe.id}</strong>
        </div>
        <ol className="cook-dots" aria-label={t.cafe2.cook.progress(Math.min(i + 1, recipe.steps.length), recipe.steps.length)}>
          {recipe.steps.map((s, k) => (
            <li key={k} className={k < scores.length ? (scores[k] >= 0.85 ? 'great' : 'ok') : k === i ? 'now' : ''} title={t.cafe2.cook.stepNames[s.t]} />
          ))}
        </ol>
      </div>

      {!plated && step && (
        <div className="cook-body" key={i}>
          <span className="cook-step-name">{t.cafe2.cook.stepNames[step.t]}</span>
          {step.t === 'pick' && <PickStep step={step} {...props} />}
          {step.t === 'mix' && <MixStep step={step} {...props} />}
          {step.t === 'pour' && <PourStep step={step} {...props} />}
          {step.t === 'heat' && <HeatStep step={step} {...props} />}
          {step.t === 'tap' && <TapStep step={step} {...props} />}
          {step.t === 'shape' && <ShapeStep step={step} {...props} />}
          {step.t === 'wrap' && <WrapStep step={step} {...props} />}
          {step.t === 'top' && <TopStep step={step} {...props} />}
        </div>
      )}

      <AnimatePresence>
        {flash !== null && !plated && (
          <motion.span className={`cook-flash ${flash >= 0.85 ? 'great' : flash >= 0.6 ? 'good' : 'ok'}`} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }}>
            {flash >= 0.85 ? t.cafe2.cook.great : flash >= 0.6 ? t.cafe2.cook.good : t.cafe2.cook.okay}
          </motion.span>
        )}
      </AnimatePresence>

      {plated && (
        <div className="cook-plated">
          <DishReveal art={recipe.art} />
          <div className="plate-stars" aria-label={t.cafe2.starsLabel(stars)}>
            {[1, 2, 3].map((s) => (
              <motion.span key={s} initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.25 * s, type: 'spring', stiffness: 300, damping: 12 }} className={s <= stars ? 'on' : ''}>★</motion.span>
            ))}
          </div>
          <p className="muted-text center">{t.cafe2.cook.plated[stars - 1]}</p>
          <button className="btn btn-primary btn-big" onClick={() => onFinish(quality)}>{t.cafe2.serve} ▸</button>
        </div>
      )}
      {onCancel && !plated && <button className="cook-cancel" onClick={onCancel}>{t.cafe2.cook.cancel}</button>}
    </div>
  );
}
