import type { Kiss } from '../kitchen/frost';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import type { CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import { BenchHead, ResultPanel, cheerFor, clamp, evaluateDish, weighQuality, type BenchOutcome } from './benchKit';
import KitchenStage from '../kitchen/KitchenStage';
import type { KStep } from '../kitchen';
import { paintNode } from '../kitchen/sprites';
import type { Placed } from './toppingArt';
import { CREAMS } from './CakeBench';
import { DessertSvg, DessertView, SURFACE } from './dessertArt';
import { dishName } from './CreationView';
import type { DessertLook } from './looks';

/* ───────────── the dessert station ───────────── */
type Stage = 'base' | 'cream' | 'fruit' | 'sauce' | 'sprinkle' | 'result';
const STAGES: Stage[] = ['base', 'cream', 'fruit', 'sauce', 'sprinkle'];
const FRUITS = ['strawberry', 'blueberry', 'banana', 'cherry', 'peach', 'melon', 'redBean', 'mint'];
export const SAUCES: Record<string, string> = { chocolate: '#7a4a38', caramel: '#d99a52', strawberry: '#ff7f9e', honey: '#f5bf3c', matcha: '#86c06a' };
const SPRINKLES: Record<string, string | null> = { sprinkles: 'sprinkles', cocoa: 'cocoa', sugar: null };
const MAX_CREAM = 8;
const MAX_FRUIT = 9;
const MAX_DOTS = 70;

export default function DessertBench({ mode, recipe, store, onFinish, onCancel }: {
  mode: 'order' | 'free';
  recipe?: CafeRecipe;
  store: CafeStore;
  onFinish: (o: BenchOutcome) => void;
  onCancel?: () => void;
}) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const D = L.dessert;
  const chef = useChef();
  const preset = recipe?.base as DessertLook['base'] | undefined;
  const stages = preset ? STAGES.filter((s) => s !== 'base') : STAGES;
  const [stage, setStage] = useState<Stage>(preset ? 'cream' : 'base');
  const [base, setBase] = useState<DessertLook['base']>(preset ?? 'pancake');
  const [note, setNote] = useState('');
  const [creamKind, setCreamKind] = useState('vanilla');
  const [cream, setCream] = useState<Kiss[]>([]);
  const [fruits, setFruits] = useState<Placed[]>([]);
  const [sauce, setSauce] = useState<string | null>(null);
  const [pts, setPts] = useState<number[]>([]);
  const [thick, setThick] = useState<number[]>([]);
  const [sprinkle, setSprinkle] = useState('sprinkles');
  const [dots, setDots] = useState<number[]>([]);
  const sprinkled = useRef<{ kind: string; dots: number[] }>({ kind: 'sprinkles', dots: [] });
  const [outcome, setOutcome] = useState<BenchOutcome | null>(null);

  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 1800) => chef.say(a, ms, line), [chef]);
  const go = (s: Stage) => { setNote(''); setStage(s); };
  const surf = SURFACE[base];

  const look: DessertLook = {
    base,
    cream,
    creamColor: CREAMS[creamKind].color,
    fruits,
    sauce: sauce && pts.length ? { color: SAUCES[sauce], pts, w: thick } : null,
    sprinkle: dots.length ? { kind: sprinkle, dots } : null,
  };

  /* lengths for scoring */
  const sauceLen = (() => {
    let len = 0;
    for (let i = 2; i < pts.length; i += 2) if (pts[i] >= 0 && pts[i - 2] >= 0) len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    return len;
  })();

  const creamStep = useMemo<KStep | null>(() => {
    if (stage !== 'cream') return null;
    const img = `dessert:${base}`;
    paintNode(img, <DessertSvg look={{ ...look, cream: [], fruits: [] }} />, 1080, 756);
    return {
      k: 'dollop', img, ...surf, max: MAX_CREAM, pick: Object.keys(CREAMS).indexOf(creamKind),
      creams: Object.keys(CREAMS).map((c) => [c, CREAMS[c].color, L.creams[c]]),
      out: (c, l) => { setCreamKind(c); setCream(l); },
      taste: () => say('taste', L.yumori.taste, 1800),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const fruitStep = useMemo<KStep | null>(() => {
    if (stage !== 'fruit') return null;
    const img = `dessert:${base}:${creamKind}:${cream.map((c) => `${c.x}.${c.y}.${c.s}`).join('-')}`;
    paintNode(img, <DessertSvg look={{ ...look, fruits: [] }} />, 1080, 756);
    return {
      k: 'garnish', on: 'plate', base: '#fffaf2', items: FRUITS, need: 5,
      back: {
        img, ...surf, soft: base === 'parfait' ? '#fffaf2' : null, max: MAX_FRUIT,
        mounts: cream.map((c) => ({ x: c.x, y: c.y, h: 17 * (c.s ?? 1), r: 12 })),
        out: (l) => setFruits(l),
        cheer: () => say('cheer', L.yumori.deco, 1300),
      },
    };
    // one picture for the whole step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  /* the dish in layers, so sauce can go under the cream and sprinkles under the fruit */
  const sauceStep = useMemo<KStep | null>(() => {
    if (stage !== 'sauce') return null;
    const u = `layer:plain:${base}`;
    const o = `layer:deco:${JSON.stringify([creamKind, cream, fruits, base])}`;
    paintNode(u, <DessertSvg look={look} only="under" />, 1080, 756);
    paintNode(o, <DessertSvg look={look} only="deco" />, 1080, 756);
    return {
      k: 'sauce', base, surf, under: u, over: o, cream,
      sauces: Object.keys(SAUCES).map((c) => [c, SAUCES[c], D.sauces[c]]),
      out: (c, l, w) => { setSauce(c); setPts(l); setThick(w); },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const sprinkleStep = useMemo<KStep | null>(() => {
    if (stage !== 'sprinkle') return null;
    const key = JSON.stringify([creamKind, cream, sauce, pts, thick, base]);
    const u = `layer:sauced:${key}`, o = `layer:fruit:${JSON.stringify([fruits, base])}`;
    paintNode(u, <DessertSvg look={{ ...look, fruits: [], sprinkle: null }} />, 1080, 756);
    paintNode(o, <DessertSvg look={look} only="fruit" />, 1080, 756);
    return {
      k: 'sprinkle', base, surf, under: u, over: o, cream, max: MAX_DOTS,
      kinds: Object.keys(SPRINKLES).map((c) => [c, D.sprinkles[c]]),
      out: (c, l) => { sprinkled.current = { kind: c, dots: l }; },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const creamScore = () => (cream.length === 0 ? 0.6 : cream.length < 3 ? 0.8 : cream.length <= 6 ? 1 : 0.85);
  const fruitScore = () => {
    const n = fruits.length;
    if (!n) return 0.4;
    const mx = fruits.reduce((a, b) => a + b.x, 0) / n;
    const bal = clamp(1 - Math.abs(mx - surf.cx) / surf.rx * 1.5);
    return clamp((n < 2 ? 0.6 : n <= 7 ? 1 : 0.85) * 0.75 + bal * 0.25);
  };
  const sauceScore = () => (sauceLen === 0 ? 0.8 : sauceLen < 100 ? 0.85 : sauceLen <= 620 ? 1 : 0.85);
  const sprinkleScore = (dots: number[]) => {
    const n = dots.length / 2;
    return n === 0 ? 0.85 : n < 12 ? 0.9 : n <= 60 ? 1 : 0.85;
  };

  const finish = () => {
    const { kind: sprinkle, dots } = sprinkled.current;
    setSprinkle(sprinkle);
    setDots(dots);
    const tasteIngs = [
      ...(base === 'pudding' ? ['custard'] : []),
      ...(cream.length ? ['cream', CREAMS[creamKind].ing] : []),
      ...fruits.map((f) => f.id),
      ...(sauce && pts.length ? [sauce] : []),
      ...(dots.length && SPRINKLES[sprinkle] ? [SPRINKLES[sprinkle]!] : []),
    ];
    const ev = evaluateDish(store, base === 'pancake' ? 'pancake' : 'dessert', tasteIngs, recipe, mode);
    const q = weighQuality([[0.16, creamScore()], [0.22, fruitScore()], [0.16, sauceScore()], [0.12, sprinkleScore(dots)], [0.34, ev.h.score]], ev.matchesOrder);
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'dessert',
      special: ev.special?.id,
      flavors: ev.flavors,
      ings: [...new Set([...(base === 'pancake' ? ['flour', 'egg'] : base === 'parfait' ? ['cream'] : ['custard', 'egg']), ...tasteIngs])],
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
      dessert: { ...look, sprinkle: dots.length ? { kind: sprinkle, dots } : null },
    };
    const o: BenchOutcome = { quality: q, creation, key: ev.key, special: ev.special?.id, newDiscovery: ev.isNew, newSpecial: ev.isNew && !!ev.special, harmony: ev.h, matchesOrder: ev.matchesOrder, bonus: ev.bonus, unlocks: ev.unlocks };
    setOutcome(o);
    go('result');
    sfx('tada');
    cheerFor(o, say, sfx, L.yumori);
  };

  return (
    <div className="bench" role="dialog" aria-label={L.dessertStages[stage]}>
      <BenchHead stages={stages} current={stage} labels={L.dessertStages} chef={chef} />
      {creamStep && <KitchenStage step={creamStep} upgrades={store.cafe.upgrades} onDone={() => { sfx('confirm'); go('fruit'); }} compact />}
      {fruitStep && <KitchenStage step={fruitStep} upgrades={store.cafe.upgrades} onDone={() => { sfx('confirm'); go('sauce'); }} compact />}
      {sauceStep && <KitchenStage step={sauceStep} upgrades={store.cafe.upgrades} onDone={() => { sfx('confirm'); go('sprinkle'); }} compact />}
      {sprinkleStep && <KitchenStage step={sprinkleStep} upgrades={store.cafe.upgrades} onDone={finish} compact />}
      {stage === 'base' && (
        <div className="bench-stage dessert-stage stage-base">
          <DessertSvg look={look} />
        </div>
      )}

      <div className="bench-controls bench-enter" key={stage}>
        {stage === 'base' && (
          <>
            <p className="cook-hint">{D.base}</p>
            <div className="chip-row" role="radiogroup">
              {(['pancake', 'parfait', 'pudding'] as const).map((b) => (
                <button key={b} role="radio" aria-checked={base === b} className={`chip ${base === b ? 'on' : ''}`} onClick={() => { setBase(b); sfx('select'); }}>{D.bases[b]}</button>
              ))}
            </div>
            <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('cream'); }}>{D.next} ▸</button>
          </>
        )}

        {stage === 'result' && outcome && (
          <ResultPanel
            view={<DessertView look={outcome.creation.dessert!} className="big" />}
            name={dishName(t, outcome.creation)}
            outcome={outcome}
            scores={[['cream', creamScore()], ['fruit', fruitScore()], ['sauce', sauceScore()], ['sprinkle', sprinkleScore(dots)], ['harmony', outcome.harmony.score]]}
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
