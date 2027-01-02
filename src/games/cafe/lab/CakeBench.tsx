import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useApp } from '../../../context/AppContext';
import { ING, type CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import type { KStep } from '../kitchen';
import KitchenStage from '../kitchen/KitchenStage';
import { BenchHead, ResultPanel, cheerFor, clamp, evaluateDish, weighQuality, type BenchOutcome } from './benchKit';
import { dishName } from './CreationView';
import { paintNode } from '../kitchen/sprites';
import type { Placed } from './toppingArt';
import { CakeSvg, CakeView, SWIRLS, TOP, bakedColor, blend } from './CakeArt';
import type { Frosting } from '../kitchen/frost';

/* ───────────── data for the cake bench ───────────── */
type Stage = 'bowl' | 'mix' | 'mold' | 'oven' | 'cream' | 'decorate' | 'result';
const STAGES: Stage[] = ['bowl', 'mix', 'mold', 'oven', 'cream', 'decorate'];
/** a sponge needs these (amounts) */
const BASE: Record<string, number> = { flour: 2, egg: 2, sugar: 1, milk: 1 };
const EXTRA_BASE = ['butter'];
const BATTER_FLAVORS = ['matcha', 'cocoa', 'strawberry', 'yuzu', 'honey', 'sakura', 'banana', 'vanilla'];
const MAX_FLAVORS = 2;
export const CREAMS: Record<string, { color: string; ing: string }> = {
  vanilla: { color: '#fffaf0', ing: 'vanilla' },
  strawberry: { color: '#ffd0de', ing: 'strawberry' },
  matcha: { color: '#d3ebbd', ing: 'matcha' },
  chocolate: { color: '#c99c84', ing: 'chocolate' },
  sakura: { color: '#ffe1ec', ing: 'sakura' },
};
const TOPPINGS = ['strawberry', 'blueberry', 'cherry', 'banana', 'chocolate', 'redBean', 'yuzu', 'mint', 'sakura', 'sprinkles'];
const MAX_TOPPINGS = 12;
const TIN_TARGET = 0.72;
const BAKE_CENTER = 0.72;

export type CakeOutcome = BenchOutcome;

/**
 * The cake bench: a whole cake made by hand, from cracking eggs to the last
 * strawberry. Used for cake orders and in the test kitchen.
 */
export default function CakeBench({ mode, recipe, store, onFinish, onCancel, note }: {
  mode: 'order' | 'free';
  recipe?: CafeRecipe;
  store: CafeStore;
  onFinish: (o: CakeOutcome) => void;
  onCancel?: () => void;
  /** a reminder pinned above the bench (party orders) */
  note?: (stage: string) => ReactNode;
}) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const chef = useChef();
  const upgrades = store.cafe.upgrades;
  const [stage, setStage] = useState<Stage>('bowl');

  /* bowl */
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [flavors, setFlavors] = useState<string[]>([]);
  const [part, setPart] = useState<'base' | 'egg' | 'flavor'>('base');
  const care = useRef<number[]>([]);
  const sneezed = useRef(false);
  /* mix */
  const mixScore = useRef(0.8);
  /* tin */
  const tinScore = useRef(0);
  /* oven */
  const cameOut = useRef(0);
  const [bake, setBake] = useState(0);
  const bakeScore = useRef(0);
  /* cream */
  const [frost, setFrost] = useState<Frosting>({ cream: 'vanilla', cover: 0, side: 0, pipes: [] });
  const frostRef = useRef(frost);
  const creamScored = useRef(0.2);
  /* decorate */
  const [tops, setTops] = useState<Placed[]>([]);
  const topsRef = useRef<Placed[]>([]);
  /* result */
  const [outcome, setOutcome] = useState<CakeOutcome | null>(null);
  
  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 2200) => chef.say(a, ms, line), [chef]);
  const go = (s: Stage) => {
    setStage(s);
  };

  /* colours */
  const batter = useMemo(() => {
    let c = '#fff3dc';
    for (const f of flavors) c = blend(c, ING[f]?.tint ?? ING[f]?.color ?? c, 0.5);
    if ((counts.egg ?? 0) > 0) c = blend(c, '#ffe9a6', 0.25);
    return c;
  }, [counts.egg, flavors]);
  const sponge = bakedColor(batter, bake);
  const creamColor = CREAMS[frost.cream].color;

  /* ── bowl ── */
  const got = useRef<Record<string, number>>({});
  const bowlStep = useMemo<KStep>(() => {
    if (part === 'egg') return { k: 'crack', n: BASE.egg, base: '#fbf1df' };
    const { egg: _egg, ...need } = BASE;
    const hear = (id: string) => { if (id === 'flour' && !sneezed.current) { sneezed.current = true; say('flour', L.yumori.flour, 2400); } };
    return part === 'base'
      ? { k: 'add', say: 'measure', items: [...Object.keys(need), ...EXTRA_BASE], free: { need, on: hear, out: (c) => { got.current = c; } } }
      : { k: 'add', say: 'flavor', items: BATTER_FLAVORS, base: batter, free: { max: MAX_FLAVORS, help: 'vanilla', out: (c) => { got.current = c; } } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [part]);
  const bowlDone = (q: number) => {
    care.current.push(q);
    sfx('confirm');
    if (part === 'base') { setCounts({ ...got.current }); setPart('egg'); }
    else if (part === 'egg') { setCounts((c) => ({ ...c, egg: BASE.egg })); say('look', L.yumori.egg, 1200); setPart('flavor'); }
    else { setFlavors(Object.keys(got.current)); go('mix'); }
  };
  const bowlScore = () => {
    let s = 1;
    for (const [k, n] of Object.entries(BASE)) s -= Math.abs((counts[k] ?? 0) - n) * 0.12;
    const neat = care.current.length ? care.current.reduce((a, b) => a + b, 0) / care.current.length : 1;
    return clamp(s * (0.6 + 0.4 * neat), 0.3);
  };

  /* ── mix ── */
  // the bowl holds exactly what was tipped in: flour, yolk and every flavour streak
  const mixStep = useMemo<KStep>(() => ({
    k: 'mix', say: 'mix', to: batter, lumps: '#fffaf0',
    eggs: BASE.egg,
    from: ['#fff6e6', '#fffdf8', ...flavors.map((f) => ING[f]?.tint ?? ING[f]?.color ?? '#fff3dc')],
  }), [batter, flavors]);
  useEffect(() => {
    if (stage === 'mix') say('stir', L.yumori.mix, 1600);
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps
  const mixDone = (q: number) => { mixScore.current = q; sfx('correct'); window.setTimeout(() => go('mold'), 700); };

  /* ── tin: the batter leaves the bowl over its lip, on the shared cooking stage ── */
  const tinStep = useMemo<KStep>(() => ({ k: 'fill', vessel: 'tin', layers: [{ c: batter, to: TIN_TARGET }] }), [batter]);
  const tinDone = (q: number) => { tinScore.current = q; sfx(q >= 0.85 ? 'correct' : 'select'); window.setTimeout(() => go('oven'), 600); };

  /* ── oven: the shared oven, at whatever heat the cook likes ── */
  const ovenStep = useMemo<KStep>(() => ({
    k: 'bake', say: 'bakeCake', item: 'cake', n: 1, temp: 172, raw: batter, gold: bakedColor(batter, BAKE_CENTER), free: (d) => { cameOut.current = d; },
  }), [batter]);
  const ovenDone = (q: number) => {
    bakeScore.current = q;
    const d = Math.min(1.05, (cameOut.current / 0.78) * BAKE_CENTER);
    setBake(d);
    if (d >= 1) say('oops', L.yumori.burnt, 2000);
    else if (q >= 0.9) say('dance', L.yumori.golden, 1800);
    window.setTimeout(() => go('cream'), 300);
  };
  useEffect(() => {
    if (stage === 'oven') say('look', L.yumori.oven, 1800);
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── cream ── */
  const piped = frost.pipes.filter((q) => q.s > 0).length;
  const plain = { sponge, cream: creamColor, cells: frost.cover, swirls: 0, side: frost.side, pipes: frost.pipes, toppings: [] };
  const frostStep = useMemo<KStep | null>(() => {
    if (stage !== 'cream') return null;
    const img = `plain:${sponge}`;
    paintNode(img, <CakeSvg look={{ sponge, cream: '#fff6e2', cells: 0, swirls: 0, toppings: [] }} />, 1080, 756);
    return {
      k: 'frost', img, top: TOP, creams: Object.keys(CREAMS).map((c) => [c, CREAMS[c].color, L.creams[c]]),
      out: (f) => { frostRef.current = f; },
      taste: () => say('taste', L.yumori.taste, 2000),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const creamScore = () => creamScored.current;

  /* ── decorate ── */
  const decoStep = useMemo<KStep | null>(() => {
    if (stage !== 'decorate') return null;
    const img = `cake:${JSON.stringify([frost, sponge])}`;
    paintNode(img, <CakeSvg look={plain} />, 1080, 756);
    return {
      k: 'garnish', on: 'cake', base: creamColor, items: TOPPINGS, need: 6,
      back: {
        img, ...TOP, soft: frost.cover > 0 ? creamColor : null, max: MAX_TOPPINGS,
        mounts: SWIRLS.flatMap((p, i) => { const s = frost.pipes[i]?.s ?? 0; return s > 0 ? [{ x: p.x, y: p.y, h: 14 * s, r: 11 }] : []; }),
        out: (l) => { topsRef.current = l; },
        cheer: () => say('cheer', L.yumori.deco, 1400),
      },
    };
    // the cake is finished with cream by now: one picture for the whole step
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  const decorScore = (tops: Placed[]) => {
    const n = tops.length;
    const count = n === 0 ? 0.2 : n < 3 ? 0.6 : n <= 9 ? 1 : 0.8;
    if (!n) return 0.3;
    const mx = tops.reduce((a, b) => a + b.x, 0) / n;
    const my = tops.reduce((a, b) => a + b.y, 0) / n;
    const bal = clamp(1 - Math.hypot((mx - TOP.cx) / TOP.rx, (my - TOP.cy) / TOP.ry) * 1.5);
    const spread = n < 3 ? 0.5 : clamp(tops.reduce((a, b) => a + Math.hypot((b.x - mx) / TOP.rx, (b.y - my) / TOP.ry), 0) / n / 0.45);
    return clamp(0.2 + 0.4 * count + 0.2 * bal + 0.2 * spread);
  };

  /* ── result ── */
  const finish = () => {
    const tops = topsRef.current;
    setTops(tops);
    const ings = [
      ...Object.entries(BASE).map(([k]) => k),
      ...EXTRA_BASE.filter((k) => counts[k]),
      ...flavors,
      CREAMS[frost.cream].ing,
      ...tops.map((x) => x.id).filter((x) => x !== 'sprinkles'),
    ];
    const tasteIngs = [...flavors, ...(frost.cover > 0 || piped ? [CREAMS[frost.cream].ing] : []), ...tops.map((x) => x.id)];
    const ev = evaluateDish(store, 'cake', tasteIngs, recipe, mode);
    const baking = 0.3 * tinScore.current + 0.7 * bakeScore.current;
    const q = weighQuality([[0.12, bowlScore()], [0.16, mixScore.current], [0.24, baking], [0.16, creamScore()], [0.16, decorScore(tops)], [0.16, ev.h.score]], ev.matchesOrder);
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'cake',
      special: ev.special?.id,
      flavors: ev.flavors,
      ings: [...new Set(ings)],
      sponge,
      batter: flavors,
      cream: creamColor,
      creamCover: frost.cover,
      swirls: piped,
      side: frost.side,
      pipes: frost.pipes,
      toppings: tops,
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
    };
    const o: BenchOutcome = { quality: q, creation, key: ev.key, special: ev.special?.id, newDiscovery: ev.isNew, newSpecial: ev.isNew && !!ev.special, harmony: ev.h, matchesOrder: ev.matchesOrder, bonus: ev.bonus, unlocks: ev.unlocks };
    setOutcome(o);
    go('result');
    sfx('tada');
    cheerFor(o, say, sfx, L.yumori);
  };


  /* ───────────── render ───────────── */
  return (
    <div className="bench" role="dialog" aria-label={L.stages[stage]}>
      <BenchHead stages={STAGES} current={stage} labels={L.stages} chef={chef} />
      {note?.(stage)}

      {stage === 'mix' && <KitchenStage step={mixStep} upgrades={upgrades} onDone={mixDone} compact />}
      {stage === 'mold' && <KitchenStage step={tinStep} upgrades={upgrades} onDone={tinDone} compact />}
      {stage === 'oven' && <KitchenStage step={ovenStep} upgrades={upgrades} onDone={ovenDone} compact />}
      {frostStep && <KitchenStage step={frostStep} upgrades={upgrades} onDone={(q) => { creamScored.current = q; setFrost(frostRef.current); sfx('confirm'); go('decorate'); }} compact />}
      {decoStep && <KitchenStage step={decoStep} upgrades={upgrades} onDone={finish} compact />}
      {stage === 'bowl' && <KitchenStage key={part} step={bowlStep} upgrades={upgrades} onDone={bowlDone} compact />}

      {/* controls under the stage */}
      <div className="bench-controls bench-enter" key={`c-${stage}`}>
        {stage === 'result' && outcome && (
          <ResultPanel
            view={<CakeView look={{ sponge: outcome.creation.sponge!, cream: outcome.creation.cream!, cells: outcome.creation.creamCover ?? 1, swirls: outcome.creation.swirls ?? 0, side: outcome.creation.side, pipes: outcome.creation.pipes, toppings: outcome.creation.toppings ?? [] }} className="big" />}
            name={cakeName(t, outcome.creation)}
            outcome={outcome}
            scores={[['bowl', bowlScore()], ['mix', mixScore.current], ['bake', 0.3 * tinScore.current + 0.7 * bakeScore.current], ['cream', creamScore()], ['decor', decorScore(tops)], ['harmony', outcome.harmony.score]]}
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

/** the name of a cake (kept for older imports) */
export const cakeName = (t: ReturnType<typeof useApp>['t'], c: Creation) => dishName(t, c);
