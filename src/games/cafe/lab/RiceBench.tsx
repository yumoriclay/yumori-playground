import { useCallback, useMemo, useRef, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import type { CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import type { KStep } from '../kitchen';
import KitchenStage from '../kitchen/KitchenStage';
import { Oni } from '../kitchen/onigiri';
import { BenchHead, ResultPanel, cheerFor, evaluateDish, weighQuality, type BenchOutcome } from './benchKit';
import { RiceView } from './riceArt';
import { dishName } from './CreationView';
import type { RiceLook } from './looks';

/* ───────────── the onigiri station ───────────── */
type Stage = 'rice' | 'filling' | 'shape' | 'grill' | 'wrap' | 'garnish' | 'result';
const STAGES: Stage[] = ['rice', 'filling', 'shape', 'grill', 'wrap', 'garnish'];
const FILLINGS = ['salmon', 'mushroom', 'cheese', 'redBean', 'egg'];

export default function RiceBench({ mode, recipe, store, onFinish, onCancel }: {
  mode: 'order' | 'free';
  recipe?: CafeRecipe;
  store: CafeStore;
  onFinish: (o: BenchOutcome) => void;
  onCancel?: () => void;
}) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const R = L.rice;
  const chef = useChef();
  const [stage, setStage] = useState<Stage>('rice');
  /* the one onigiri every stage works on */
  const [oni] = useState(() => new Oni());
  const [outcome, setOutcome] = useState<BenchOutcome | null>(null);
  const scores = useRef<Record<string, number>>({});

  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 1800) => chef.say(a, ms, line), [chef]);
  const step = useMemo<KStep | null>(() => {
    switch (stage) {
      case 'rice': return { k: 'scoopRice', oni };
      case 'filling': return { k: 'fillRice', oni, kinds: FILLINGS.map((f) => [f, L.fillings[f]]) };
      case 'shape': return { k: 'pressRice', oni };
      case 'grill': return { k: 'grillRice', oni };
      case 'wrap': return { k: 'nori', oni };
      case 'garnish': return { k: 'sesame', oni };
      default: return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const next = (q: number) => {
    scores.current[stage] = q;
    if (stage === 'rice') { if (oni.sticky) say('oops', R.sticky, 1600); }
    else if (stage === 'filling') say('look', L.yumori.taste, 1400);
    else if (stage === 'shape') { sfx('correct'); if (q > 0.9) say('cheer', L.result.quality.perfect, 1200); }
    else if (stage === 'grill' && Math.max(...oni.sides) >= 1) say('oops', L.yumori.burnt, 1600);
    if (stage === 'garnish') { finish(); return; }
    sfx('confirm');
    setStage(STAGES[STAGES.indexOf(stage) + 1]);
  };

  /* ── result ── */
  const finish = () => {
    const fills = oni.fill.map((f) => f.id);
    const { nori, shape } = oni;
    const S = { rice: 0.6, filling: 0.5, grill: 1, ...scores.current };
    const round = (n: number) => Math.round(n * 100) / 100;
    const look: RiceLook = { shape: round(shape), filling: fills[0] ?? null, grilled: round(oni.grilled), sauce: oni.sauce, nori, sesame: Math.min(40, oni.seeds.length / 2), scoops: oni.scoops, seeds: oni.seeds.slice(0, 80) };
    const tasteIngs = [...fills, ...(nori ? ['nori'] : [])];
    const ev = evaluateDish(store, 'japanese', tasteIngs, recipe, mode);
    const wrapS = nori ? 1 : 0.8;
    const q = weighQuality([[0.14, S.rice], [0.14, S.filling], [0.24, shape || 0.3], [0.14, S.grill], [0.12, wrapS], [0.22, ev.h.score]], ev.matchesOrder);
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'japanese',
      special: ev.special?.id,
      flavors: ev.flavors.length ? ev.flavors : fills,
      ings: [...new Set(['rice', ...tasteIngs])],
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
      rice: look,
    };
    const o: BenchOutcome = { quality: q, creation, key: ev.key, special: ev.special?.id, newDiscovery: ev.isNew, newSpecial: ev.isNew && !!ev.special, harmony: ev.h, matchesOrder: ev.matchesOrder, bonus: ev.bonus, unlocks: ev.unlocks };
    setOutcome(o);
    setStage('result');
    sfx('tada');
    cheerFor(o, say, sfx, L.yumori);
  };

  return (
    <div className="bench" role="dialog" aria-label={L.riceStages[stage]}>
      <BenchHead stages={STAGES} current={stage} labels={L.riceStages} chef={chef} />
      {step && <KitchenStage key={stage} step={step} upgrades={store.cafe.upgrades} onDone={next} compact />}

      <div className="bench-controls bench-enter" key={`c-${stage}`}>
        {stage === 'result' && outcome && (
          <ResultPanel
            view={<RiceView look={outcome.creation.rice!} className="big" />}
            name={dishName(t, outcome.creation)}
            outcome={outcome}
            scores={[['rice', scores.current.rice], ['shape', oni.shape], ['grill', scores.current.grill], ['wrap', oni.nori ? 1 : 0.8], ['harmony', outcome.harmony.score]]}
            mode={mode}
            store={store}
            onFinish={onFinish}
          />
        )}
        {onCancel && stage !== 'result' && <button className="cook-cancel" onClick={onCancel}>{L.cancel}</button>}
      </div>
    </div>
  );
}
