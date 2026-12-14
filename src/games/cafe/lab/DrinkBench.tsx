import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import type { CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import IngIcon from '../cook/IngIcon';
import { BenchHead, ResultPanel, Tray, cheerFor, clamp, evaluateDish, reduce, sceneXY, weighQuality, type BenchOutcome } from './benchKit';
import { blend, W } from './CakeArt';
import { GlassView } from './drinkArt';
import { dishName } from './CreationView';
import type { DrinkLook } from './looks';

/* ───────────── the drink station ───────────── */
type Stage = 'cup' | 'base' | 'syrup' | 'ice' | 'mix' | 'top' | 'result';
const STAGES: Stage[] = ['cup', 'base', 'syrup', 'ice', 'mix', 'top'];
export const DRINK_BASES: Record<string, string> = { milk: '#fbf8ff', tea: '#e8c68a', coffee: '#a0704f', matcha: '#a9d88f', soda: '#d6f2ff', cocoa: '#b07a60' };
export const SYRUPS: Record<string, string> = { strawberry: '#ff9fb8', sakura: '#ffc2d6', honey: '#ffd36b', caramel: '#d99a52', vanilla: '#fff1c9', melon: '#8fe39c', peach: '#ffc9a8', yuzu: '#ffe066' };
const TOPS = ['cream', 'tapioca', 'sakura', 'cherry', 'mint', 'strawberry', 'chocolate'];
const POUR_TARGET = 0.78;
const PUMP = 0.06;
const ICE_TARGET: Record<DrinkLook['cup'], number> = { S: 2, M: 3, L: 4 };
const MIX_NEED = 1;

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
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<Stage>('cup');
  const [note, setNote] = useState('');
  const [cup, setCup] = useState<DrinkLook['cup']>('M');
  /* pour */
  const [layers, setLayers] = useState<{ id: string; color: string; h: number }[]>([]);
  const [baseSel, setBaseSel] = useState<string>(recipe?.wants?.find((w) => DRINK_BASES[w]) ?? 'milk');
  const [pouring, setPouring] = useState(false);
  const [spilled, setSpilled] = useState(false);
  /* syrup */
  const [syrups, setSyrups] = useState<{ id: string; pumps: number }[]>([]);
  const [drops, setDrops] = useState<{ key: number; id: string; x: number }[]>([]);
  const dropKey = useRef(0);
  /* ice */
  const [ice, setIce] = useState(0);
  /* mix */
  const [mixWay, setMixWay] = useState<'stir' | 'shake'>('stir');
  const [mixP, setMixP] = useState(0);
  const [mixed, setMixed] = useState<'stir' | 'shake' | null>(null);
  const [layered, setLayered] = useState(false);
  const [fizz, setFizz] = useState(false);
  const [shakeA, setShakeA] = useState(0);
  const gest = useRef<{ a: number; y: number; dir: number; travel: number } | null>(null);
  /* top */
  const [tops, setTops] = useState<string[]>([]);
  const [outcome, setOutcome] = useState<BenchOutcome | null>(null);
  const scores = useRef<Record<string, number>>({});

  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 2000) => chef.say(a, ms, line), [chef]);
  const go = (s: Stage) => { setNote(''); setStage(s); };

  const level = layers.reduce((a, b) => a + b.h, 0);
  const syrupLook = useMemo(() => {
    if (!syrups.length) return null;
    let c = SYRUPS[syrups[0].id];
    let n = syrups[0].pumps;
    for (const s of syrups.slice(1)) { n += s.pumps; c = blend(c, SYRUPS[s.id], s.pumps / n); }
    return { color: c, h: n * PUMP };
  }, [syrups]);
  const pumps = syrups.reduce((a, b) => a + b.pumps, 0);
  const mainBase = layers.length ? [...layers].sort((a, b) => b.h - a.h)[0].id : baseSel;
  const look: DrinkLook = {
    cup,
    base: mainBase,
    layers: layers.map(({ color, h }) => ({ color, h })),
    syrup: syrupLook,
    mixed,
    ice,
    toppings: tops,
    hot: ice === 0 && mainBase !== 'soda',
  };

  /* ── pour: hold to fill ── */
  useEffect(() => {
    if (!pouring) return;
    let raf = 0;
    let last = performance.now();
    let tick = 0;
    const id = baseSel;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setLayers((ls) => {
        const total = ls.reduce((a, b) => a + b.h, 0) + (syrupLook?.h ?? 0);
        const add = dt * 0.32;
        if (total + add >= 1) { setPouring(false); setSpilled(true); sfx('wobble'); }
        const top = ls[ls.length - 1];
        if (top && top.id === id) return [...ls.slice(0, -1), { ...top, h: top.h + add }];
        return [...ls, { id, color: DRINK_BASES[id], h: add }];
      });
      tick += dt;
      if (tick > 0.4) { tick = 0; sfx('pour', { pitch: 0.95 + Math.random() * 0.1 }); }
      raf = requestAnimationFrame(loop);
    };
    sfx('pour');
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pouring]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (spilled) { setNote(D.spill); say('oops', L.yumori.splash, 1600); } }, [spilled]); // eslint-disable-line react-hooks/exhaustive-deps
  const kinds = new Set(layers.map((l) => l.id));
  const canPour = !spilled && level < 1 && (kinds.has(baseSel) || kinds.size < 2);
  const finishPour = () => {
    const dist = Math.abs(level - POUR_TARGET);
    scores.current.pour = spilled ? 0.4 : dist <= 0.06 ? 1 : clamp(1 - (dist - 0.06) * 2.4, 0.4);
    sfx(scores.current.pour >= 0.85 ? 'correct' : 'select');
    go('syrup');
  };

  /* ── syrup: each drop is a pump ── */
  const pumpSyrup = (id: string, at: { x: number; y: number } | null) => {
    if (!syrups.some((s) => s.id === id) && syrups.length >= 2) { sfx('wrong'); setNote(D.maxSyrups); return; }
    setSyrups((ss) => {
      const has = ss.find((s) => s.id === id);
      return has ? ss.map((s) => (s.id === id ? { ...s, pumps: s.pumps + 1 } : s)) : [...ss, { id, pumps: 1 }];
    });
    const n = pumps + 1;
    setNote(n >= 4 ? D.tooSweet : '');
    sfx('drop', { pitch: 1.1 + Math.random() * 0.2 });
    const key = ++dropKey.current;
    setDrops((d) => [...d, { key, id, x: at ? clamp(at.x, 120, 180) : 150 }]);
    window.setTimeout(() => setDrops((d) => d.filter((k) => k.key !== key)), 700);
    if (n === 1) say('look', L.yumori.taste, 1400);
  };
  const sweetScore = () => (pumps === 0 ? 0.85 : pumps <= 3 ? 1 : pumps === 4 ? 0.7 : 0.5);

  /* ── ice ── */
  const addIce = () => {
    if (ice >= 6) return;
    setIce((n) => n + 1);
    sfx('crunch', { pitch: 1.3 + Math.random() * 0.3 });
    const key = ++dropKey.current;
    setDrops((d) => [...d, { key, id: 'ice', x: 125 + Math.random() * 50 }]);
    window.setTimeout(() => setDrops((d) => d.filter((k) => k.key !== key)), 700);
  };
  const iceScore = () => (ice === 0 ? 0.9 : clamp(1 - Math.abs(ice - ICE_TARGET[cup]) * 0.2, 0.4));

  /* ── mix: stir in circles or shake up and down ── */
  const bump = (amount: number, way: 'stir' | 'shake') => {
    setMixP((p) => {
      const n = Math.min(MIX_NEED, p + amount);
      if (Math.floor(n * 6) > Math.floor(p * 6)) sfx(way === 'stir' ? 'bubble' : 'rustle', { pitch: 0.9 + n * 0.3 });
      if (n >= MIX_NEED && p < MIX_NEED) window.setTimeout(() => doneMixing(way), 200);
      return n;
    });
  };
  const doneMixing = (way: 'stir' | 'shake') => {
    setMixed(way);
    if (way === 'shake' && kinds.has('soda')) {
      setFizz(true);
      setNote(D.fizz);
      sfx('pop');
      say('oops', D.fizz, 2000);
      scores.current.mix = 0.55;
    } else {
      scores.current.mix = 1;
      sfx('correct');
      say('cheer', L.yumori.deco, 1200);
    }
    window.setTimeout(() => go('top'), reduce ? 300 : 900);
  };
  const mixMove = (e: React.PointerEvent) => {
    if (stage !== 'mix' || mixed || !e.buttons) return;
    const p = sceneXY(e, stageRef.current);
    const g = gest.current;
    if (!g) { gest.current = { a: Math.atan2(p.y - 140, p.x - 150), y: p.y, dir: 0, travel: 0 }; return; }
    if (mixWay === 'stir') {
      const a = Math.atan2(p.y - 140, p.x - 150);
      let da = a - g.a;
      if (da > Math.PI) da -= Math.PI * 2;
      if (da < -Math.PI) da += Math.PI * 2;
      g.a = a;
      bump(Math.abs(da) / (Math.PI * 2 * 3), 'stir');
    } else {
      const dy = p.y - g.y;
      g.y = p.y;
      const dir = Math.sign(dy);
      g.travel += Math.abs(dy);
      setShakeA((s) => s + dy * 0.08);
      if (dir && dir !== g.dir && g.travel > 14) { g.dir = dir; g.travel = 0; bump(1 / 10, 'shake'); }
      else if (dir && !g.dir) g.dir = dir;
    }
  };
  useEffect(() => { if (stage === 'mix') say('stir', L.yumori.mix, 1500); }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── toppings ── */
  const toggleTop = (id: string) => {
    if (tops.includes(id)) { setTops((x) => x.filter((y) => y !== id)); sfx('remove'); return; }
    if (tops.length >= 3) { sfx('wrong'); setNote(L.decorate.full); return; }
    setNote('');
    setTops((x) => [...x, id]);
    sfx('place', { pitch: 0.9 + Math.random() * 0.3 });
  };

  /* ── result ── */
  const finish = () => {
    const baseIds = [...kinds];
    const syrupIds = syrups.map((s) => s.id);
    const tasteIngs = [...baseIds, ...syrupIds, ...(ice ? ['ice'] : []), ...tops];
    const ev = evaluateDish(store, 'drink', tasteIngs, recipe, mode);
    const top = tops.length ? 1 : 0.8;
    if (scores.current.mix === undefined) scores.current.mix = layered ? 0.9 : 0.8;
    const sweet = sweetScore();
    const q = weighQuality([[0.22, scores.current.pour ?? 0.6], [0.14, sweet], [0.14, iceScore()], [0.16, scores.current.mix], [0.12, top], [0.22, ev.h.score]], ev.matchesOrder);
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'drink',
      special: ev.special?.id,
      flavors: ev.flavors,
      ings: [...new Set(tasteIngs)],
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
      drink: { ...look, layers: look.layers.map((l) => ({ color: l.color, h: Math.round(l.h * 100) / 100 })) },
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
      {stage !== 'result' && (
        <div
          className={`bench-stage drink-stage stage-${stage}`}
          ref={stageRef}
          onPointerDown={(e) => { if (stage === 'mix') { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); gest.current = null; } }}
          onPointerMove={mixMove}
          onPointerUp={() => { gest.current = null; }}
        >
          <motion.div className="drink-glass" animate={fizz && !reduce ? { y: [0, -3, 0] } : {}} transition={{ repeat: 2, duration: 0.25 }}>
            <GlassView look={look} pourColor={pouring ? DRINK_BASES[baseSel] : null} shake={mixWay === 'shake' && stage === 'mix' ? shakeA : 0} />
          </motion.div>
          <AnimatePresence>
            {drops.map((d) => (
              <motion.span
                key={d.key}
                className="bench-drop"
                style={{ left: `${(d.x / W) * 100}%` }}
                initial={{ top: '0%', opacity: 1, rotate: -15 }}
                animate={{ top: '40%', opacity: [1, 1, 0], rotate: 25 }}
                transition={{ duration: reduce ? 0.2 : 0.6, ease: 'easeIn' }}
              >
                {d.id === 'ice' ? <IngIcon id="ice" size="100%" /> : <span className="drink-syrup-drop" style={{ background: SYRUPS[d.id] }} />}
              </motion.span>
            ))}
          </AnimatePresence>
          {fizz && !reduce && <span className="drink-fizz" aria-hidden>{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</span>}
        </div>
      )}

      <div className="bench-controls bench-enter" key={stage}>
        {stage === 'cup' && (
          <>
            <p className="cook-hint">{D.cup}</p>
            <div className="chip-row" role="radiogroup">
              {(['S', 'M', 'L'] as const).map((s) => (
                <button key={s} role="radio" aria-checked={cup === s} className={`chip ${cup === s ? 'on' : ''}`} onClick={() => { setCup(s); sfx('select'); }}>
                  {s} · {D.sizes[s]}
                </button>
              ))}
            </div>
            <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('base'); }}>{D.next} ▸</button>
          </>
        )}

        {stage === 'base' && (
          <>
            <p className="cook-hint">{D.base}</p>
            <div className="chip-row bench-creams" role="radiogroup">
              {Object.keys(DRINK_BASES).map((b) => (
                <button key={b} role="radio" aria-checked={baseSel === b} disabled={pouring || (!kinds.has(b) && kinds.size >= 2)} className={`chip sm ${baseSel === b ? 'on' : ''}`} onClick={() => { setBaseSel(b); sfx('select'); }}>
                  <span className="bench-dot" style={{ background: DRINK_BASES[b] }} /> {L.drinkBase[b]}
                </button>
              ))}
            </div>
            <div className="bench-row">
              <button
                className="btn btn-primary grow"
                disabled={!canPour}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setPouring(true); }}
                onPointerUp={() => setPouring(false)}
                onPointerCancel={() => setPouring(false)}
                onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setPouring(true); } }}
                onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') setPouring(false); }}
              >
                {D.pour}
              </button>
              <button className="btn" disabled={level < 0.2 || pouring} onClick={finishPour}>{D.enough}</button>
            </div>
          </>
        )}

        {stage === 'syrup' && (
          <>
            <p className="cook-hint">{D.syrup}</p>
            <Tray items={Object.keys(SYRUPS)} onDrop={pumpSyrup} target={stageRef} label={labels.syrup} mark={(id) => { const s = syrups.find((x) => x.id === id); return s ? <b className="bench-check">×{s.pumps}</b> : null; }} />
            <div className="bench-row">
              <small className="muted-text">{D.pumps(pumps)}</small>
              <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('ice'); }}>{pumps ? D.next : D.skip} ▸</button>
            </div>
          </>
        )}

        {stage === 'ice' && (
          <>
            <p className="cook-hint">{D.ice(ICE_TARGET[cup])}</p>
            <div className="bench-row">
              <button className="btn grow" disabled={ice >= 6} onClick={addIce}>🧊 + </button>
              <small className="muted-text">{D.cubes(ice)}</small>
              {ice > 0 && <button className="btn btn-ghost sm" onClick={() => { setIce((n) => Math.max(0, n - 1)); sfx('remove'); }}>−</button>}
            </div>
            <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('mix'); }}>{D.next} ▸</button>
          </>
        )}

        {stage === 'mix' && (
          <>
            <p className="cook-hint">{D.mix}</p>
            <div className="chip-row" role="radiogroup">
              {(['stir', 'shake'] as const).map((w) => (
                <button key={w} role="radio" aria-checked={mixWay === w} disabled={!!mixed} className={`chip ${mixWay === w ? 'on' : ''}`} onClick={() => { setMixWay(w); setMixP(0); sfx('select'); }}>
                  {w === 'stir' ? '🥄' : '🫨'} {D[w]}
                </button>
              ))}
            </div>
            <div className="cook-progress"><span style={{ width: `${(mixP / MIX_NEED) * 100}%` }} /></div>
            <div className="bench-row">
              <button className="btn grow" disabled={!!mixed} onClick={() => { if (mixWay === 'shake') setShakeA((s) => s + 6); bump(1 / 8, mixWay); }}>{mixWay === 'stir' ? `🥄 ${D.stir}` : `🫨 ${D.shake}`}</button>
              <button className="btn btn-ghost" disabled={!!mixed || mixP > 0} onClick={() => { setLayered(true); scores.current.mix = 0.9; sfx('select'); go('top'); }}>{D.layered}</button>
            </div>
          </>
        )}

        {stage === 'top' && (
          <>
            <p className="cook-hint">{D.top}</p>
            <Tray items={TOPS} onDrop={(id) => toggleTop(id)} target={stageRef} label={labels.top} mark={(id) => tops.includes(id) && <b className="bench-check">✓</b>} />
            <button className="btn btn-primary" onClick={finish}>{D.finish} ✨</button>
          </>
        )}

        {stage === 'result' && outcome && (
          <ResultPanel
            view={<div className="bench-stage drink-stage big"><GlassView look={outcome.creation.drink!} /></div>}
            name={dishName(t, outcome.creation)}
            outcome={outcome}
            scores={[['pour', scores.current.pour ?? 0.6], ['sweet', sweetScore()], ['ice', iceScore()], ['mix', scores.current.mix ?? 0.8], ['top', tops.length ? 1 : 0.8], ['harmony', outcome.harmony.score]]}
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
