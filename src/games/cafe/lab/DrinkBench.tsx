import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import type { CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import type { KStep } from '../kitchen';
import { Glass } from '../kitchen/bar';
import KitchenStage from '../kitchen/KitchenStage';
import { BenchHead, ResultPanel, cheerFor, evaluateDish, weighQuality, type BenchOutcome } from './benchKit';
import { blend } from './CakeArt';
import { GlassView } from './drinkArt';
import { dishName } from './CreationView';
import type { DrinkLook } from './looks';

/* ───────────── the drink station ───────────── */
type Stage = 'cup' | 'base' | 'syrup' | 'ice' | 'mix' | 'top' | 'result';
const STAGES: Stage[] = ['cup', 'base', 'syrup', 'ice', 'mix', 'top'];
export const DRINK_BASES: Record<string, string> = { milk: '#fbf8ff', tea: '#e8c68a', coffee: '#a0704f', matcha: '#a9d88f', soda: '#d6f2ff', cocoa: '#b07a60' };
export const SYRUPS: Record<string, string> = { strawberry: '#ff9fb8', sakura: '#ffc2d6', honey: '#ffd36b', caramel: '#d99a52', vanilla: '#fff1c9', melon: '#8fe39c', peach: '#ffc9a8', yuzu: '#ffe066' };
const TOPS = ['cream', 'tapioca', 'sakura', 'cherry', 'mint', 'strawberry', 'chocolate'];
const ICE_TARGET: Record<DrinkLook['cup'], number> = { S: 2, M: 3, L: 4 };

export default function DrinkBench({ mode, recipe, store, onFinish, onCancel }: {
  mode: 'order' | 'free';
  recipe?: CafeRecipe;
  store: CafeStore;
  onFinish: (o: BenchOutcome) => void;
  onCancel?: () => void;
}) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const D = L.drink;
  const chef = useChef();
  const [stage, setStage] = useState<Stage>('cup');
  const [note, setNote] = useState('');
  /* the one glass every stage works on */
  const [glass] = useState(() => new Glass());
  const [mixWay, setMixWay] = useState<'stir' | 'shake'>('stir');
  const [outcome, setOutcome] = useState<BenchOutcome | null>(null);
  const scores = useRef<Record<string, number>>({});

  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 2000) => chef.say(a, ms, line), [chef]);
  const go = (s: Stage) => { setNote(''); setStage(s); };

  const step = useMemo<KStep | null>(() => {
    const ings = t.cafe2.ing as Record<string, string>;
    switch (stage) {
      case 'cup': return { k: 'glass', glass, names: D.sizes };
      case 'base': return { k: 'pourBase', glass, start: recipe?.wants?.find((w) => DRINK_BASES[w]) ?? 'milk', kinds: Object.keys(DRINK_BASES).map((b) => [b, DRINK_BASES[b], L.drinkBase[b]]) };
      case 'syrup': return { k: 'syrup', glass, kinds: Object.keys(SYRUPS).map((b) => [b, SYRUPS[b], ings[b] ?? b]) };
      case 'ice': return { k: 'iceBar', glass, want: ICE_TARGET[glass.cup] };
      case 'mix': return mixWay === 'shake' ? { k: 'shake', color: glass.tone, ice: glass.cubes.length > 0 } : { k: 'stirGlass', glass };
      case 'top': return { k: 'topGlass', glass, items: TOPS.map((i) => [i, ings[i] ?? t.kitchen.tops[i] ?? i]) };
      default: return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, mixWay]);
  const next = (q: number) => {
    if (stage === 'cup') go('base');
    else if (stage === 'base') {
      scores.current.pour = q;
      if (glass.spilt) say('oops', L.yumori.splash, 1600);
      sfx(q >= 0.85 ? 'correct' : 'select');
      go('syrup');
    } else if (stage === 'syrup') {
      scores.current.sweet = q;
      if (glass.syrups.length) say('look', L.yumori.taste, 1400);
      sfx('confirm');
      go('ice');
    } else if (stage === 'ice') { scores.current.ice = q; sfx('confirm'); go('mix'); }
    else if (stage === 'mix') {
      glass.mix = 1;
      glass.turn = 0;
      glass.way = mixWay;
      const burst = mixWay === 'shake' && glass.has('soda');
      scores.current.mix = burst ? 0.55 : q;
      if (burst) { glass.fizz = 4; sfx('pop'); say('oops', D.fizz, 2400); } else { sfx('correct'); say('cheer', L.yumori.deco, 1200); }
      go('top');
      if (burst) setNote(D.fizz);
    } else finish();
  };
  useEffect(() => { if (stage === 'mix') say('stir', L.yumori.mix, 1500); }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── result ── */
  const finish = () => {
    const { cup, tops } = glass;
    const ice = glass.cubes.length;
    const main = [...glass.parts].sort((x, y) => y.h - x.h)[0]?.id ?? 'milk';
    const h = glass.syrups.reduce((x, y) => x + y.h, 0);
    let color = glass.syrups[0]?.c ?? '';
    let n = glass.syrups[0]?.h ?? 0;
    for (const x of glass.syrups.slice(1)) { n += x.h; color = blend(color, x.c, x.h / n); }
    const look: DrinkLook = {
      cup, base: main, ice, toppings: [...tops], mixed: glass.way, hot: ice === 0 && main !== 'soda',
      layers: glass.parts.map((l) => ({ color: l.c, h: Math.round(l.h * 100) / 100 })),
      syrup: h ? { color, h: Math.round(h * 100) / 100 } : null,
    };
    const tasteIngs = [...new Set(glass.parts.map((l) => l.id)), ...glass.syrups.map((x) => x.id), ...(ice ? ['ice'] : []), ...tops];
    const ev = evaluateDish(store, 'drink', tasteIngs, recipe, mode);
    const top = tops.length ? 1 : 0.8;
    const { pour = 0.6, sweet = 0.85, ice: cool = 0.9, mix = 0.9 } = scores.current;
    scores.current = { pour, sweet, ice: cool, mix, top };
    const q = weighQuality([[0.22, pour], [0.14, sweet], [0.14, cool], [0.16, mix], [0.12, top], [0.22, ev.h.score]], ev.matchesOrder);
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'drink',
      special: ev.special?.id,
      flavors: ev.flavors,
      ings: [...new Set(tasteIngs)],
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
      drink: look,
    };
    const o: BenchOutcome = { quality: q, creation, key: ev.key, special: ev.special?.id, newDiscovery: ev.isNew, newSpecial: ev.isNew && !!ev.special, harmony: ev.h, matchesOrder: ev.matchesOrder, bonus: ev.bonus, unlocks: ev.unlocks };
    setOutcome(o);
    go('result');
    sfx('tada');
    cheerFor(o, say, sfx, L.yumori);
  };

  const labels = L.drinkStages;
  return (
    <div className="bench" role="dialog" aria-label={labels[stage]}>
      <BenchHead stages={STAGES} current={stage} labels={labels} chef={chef} />
      {stage === 'mix' && (
        <div className="chip-row" role="radiogroup" aria-label={labels.mix}>
          {(['stir', 'shake'] as const).map((w) => (
            <button key={w} role="radio" aria-checked={mixWay === w} className={`chip ${mixWay === w ? 'on' : ''}`} onClick={() => { glass.mix = 0; glass.turn = 0; setMixWay(w); sfx('select'); }}>
              {w === 'stir' ? '🥄' : '🫨'} {D[w]}
            </button>
          ))}
          <button className="chip" onClick={() => { glass.mix = 0; glass.turn = 0; scores.current.mix = 0.9; sfx('select'); go('top'); }}>{D.layered}</button>
        </div>
      )}
      {step && <KitchenStage key={`${stage}${mixWay}`} step={step} upgrades={store.cafe.upgrades} onDone={next} compact />}

      <div className="bench-controls bench-enter" key={`c-${stage}`}>
        {stage === 'result' && outcome && (
          <ResultPanel
            view={<div className="bench-stage drink-stage big"><GlassView look={outcome.creation.drink!} /></div>}
            name={dishName(t, outcome.creation)}
            outcome={outcome}
            scores={[['pour', scores.current.pour], ['sweet', scores.current.sweet], ['ice', scores.current.ice], ['mix', scores.current.mix], ['top', scores.current.top], ['harmony', outcome.harmony.score]]}
            mode={mode}
            store={store}
            onFinish={onFinish}
          />
        )}
        {note && <p className="c2-note" role="status">{note}</p>}
        {onCancel && stage !== 'result' && <button className="cook-cancel" onClick={onCancel}>{L.cancel}</button>}
      </div>
    </div>
  );
}
