import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import { RECIPES, starsFor, type CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { CafeChef, type ChefAct } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import IngIcon from '../cook/IngIcon';
import { Topping, W, H } from './CakeArt';
import { comboKey, findSpecial, flavorIngs, harmony, qualityLabel, type Harmony, type Special } from './flavors';

/* Shared pieces for every hands-on station (cake, drinks, desserts, onigiri). */

export const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** a tiny tap of the phone's vibration motor (ignored where unsupported) */
export const buzz = (ms = 12) => { try { navigator.vibrate?.(ms); } catch { /* not supported */ } };

/** a little burst of sparkles at a screen point, used when something lands */
function Burst({ x, y, id }: { x: number; y: number; id: number }) {
  return (
    <span key={id} className="bench-burst" style={{ left: x, top: y }} aria-hidden>
      {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}
    </span>
  );
}

/** a pointer position in the 300×210 scene box */
export const sceneXY = (e: { clientX: number; clientY: number }, el: HTMLElement | null) => {
  const r = el?.getBoundingClientRect();
  if (!r) return { x: 0, y: 0 };
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
};

export interface BenchOutcome {
  quality: number;
  creation: Creation;
  key: string;
  special?: string;
  newDiscovery: boolean;
  newSpecial: boolean;
  harmony: Harmony;
  matchesOrder: boolean;
  bonus: number;
  /** a café recipe this discovery unlocked */
  unlocks?: string;
}

/** garnishes and plain vanilla don't name a dish unless they are all there is */
const GARNISH = ['mint', 'vanilla', 'ice', 'tapioca'];

/**
 * Judge the flavour of a finished dish: harmony, a special or new combination,
 * whether it is what the guest ordered. Records a discovery (with its bonus).
 */
export function evaluateDish(store: CafeStore, kind: Special['kind'], tasteIngs: string[], recipe: CafeRecipe | undefined, mode: 'order' | 'free') {
  const h = harmony(tasteIngs);
  const named = flavorIngs(tasteIngs);
  const strong = named.filter((f) => !GARNISH.includes(f));
  const flavors = strong.length ? strong : named;
  const special = findSpecial(kind, tasteIngs);
  const key = special ? `special:${special.id}` : comboKey(kind, tasteIngs);
  const matchesOrder = mode === 'free' || (recipe?.wants ?? []).every((w) => tasteIngs.includes(w));
  const isNew = !store.cafe.discoveries[key] && (!!special || flavors.length > 0);
  const bonus = isNew ? (special ? 15 : 3) : 0;
  const had = new Set(store.recipes.map((r) => r.id));
  if (isNew) store.discover(key, bonus);
  const unlocks = isNew && special ? RECIPES.find((r) => r.discover === special.id && !had.has(r.id))?.id : undefined;
  return { h, flavors, special, key, matchesOrder, isNew, bonus, unlocks };
}

/** quality from weighted part scores; not what was ordered costs a fifth */
export const weighQuality = (parts: [number, number][], matches: boolean) =>
  clamp(parts.reduce((a, [w, v]) => a + w * v, 0) / parts.reduce((a, [w]) => a + w, 0) * (matches ? 1 : 0.8));

/* ───────────── drag from a tray (or tap) ───────────── */
export function Tray({ items, onDrop, target, label, disabled, mark, labelOf }: {
  items: string[];
  onDrop: (id: string, at: { x: number; y: number } | null) => void;
  target: React.RefObject<HTMLDivElement | null>;
  label: string;
  disabled?: boolean;
  mark?: (id: string) => ReactNode;
  labelOf?: (id: string) => string;
}) {
  const { t } = useApp();
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const [burst, setBurst] = useState<{ x: number; y: number; id: number } | null>(null);
  const hot = (on: boolean) => target.current?.classList.toggle('drop-ok', on);
  const land = (x: number, y: number) => {
    buzz();
    if (reduce) return;
    setBurst({ x, y, id: Date.now() });
    window.setTimeout(() => setBurst(null), 700);
  };
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const name = (id: string) => labelOf?.(id) ?? t.cafe2.ing[id] ?? id;
  const end = (e: React.PointerEvent, cancel = false) => {
    const s = start.current;
    start.current = null;
    setGhost(null);
    hot(false);
    if (!s || cancel || disabled) return;
    const r = target.current?.getBoundingClientRect();
    if (!s.moved) {
      if (r) land(r.left + r.width / 2, r.top + r.height * 0.45);
      return onDrop(s.id, null);
    }
    if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) {
      land(e.clientX, e.clientY);
      onDrop(s.id, sceneXY(e, target.current));
    }
  };
  return (
    <div className="bench-tray" role="group" aria-label={label}>
      {items.map((id) => (
        <button
          key={id}
          className="bench-ing"
          disabled={disabled}
          aria-label={name(id)}
          onPointerDown={(e) => {
            if (disabled) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            start.current = { id, x: e.clientX, y: e.clientY, moved: false };
          }}
          onPointerMove={(e) => {
            const s = start.current;
            if (!s) return;
            if (!s.moved && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 8) s.moved = true;
            if (s.moved) {
              setGhost({ id, x: e.clientX, y: e.clientY });
              const r = target.current?.getBoundingClientRect();
              hot(!!r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom);
            }
          }}
          onPointerUp={(e) => end(e)}
          onPointerCancel={(e) => end(e, true)}
          onClick={(e) => {
            if (e.detail !== 0 || disabled) return;
            const r = target.current?.getBoundingClientRect();
            if (r) land(r.left + r.width / 2, r.top + r.height * 0.45);
            onDrop(id, null);
          }}
        >
          <span className="bench-ing-art">{id === 'sprinkles' ? <Topping id={id} /> : <IngIcon id={id} size={34} />}</span>
          <small>{name(id)}</small>
          {mark?.(id)}
        </button>
      ))}
      {ghost && (
        <span className="bench-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden>
          {ghost.id === 'sprinkles' ? <Topping id={ghost.id} /> : <IngIcon id={ghost.id} size={52} />}
        </span>
      )}
      {burst && <Burst {...burst} />}
    </div>
  );
}

/** step chips + Yumori the chef */
export function BenchHead({ stages, current, labels, chef }: { stages: string[]; current: string; labels: Record<string, string>; chef: { act: ChefAct; line: string } }) {
  const ix = stages.indexOf(current);
  return (
    <div className="bench-head">
      <ol className="bench-steps">
        {stages.map((s, i) => (
          <li key={s} className={i < ix || current === 'result' ? 'done' : i === ix ? 'now' : ''}>
            {(i < ix || current === 'result') && <b className="bench-tick" aria-hidden>✓</b>}
            {labels[s] ?? s}
          </li>
        ))}
      </ol>
      <div className="bench-chef">
        <CafeChef act={chef.act} line={chef.line} size={58} />
      </div>
    </div>
  );
}

/** the finished-dish screen every station shares */
export function ResultPanel({ view, name, outcome, scores, mode, store, onFinish }: {
  view: ReactNode;
  name: string;
  outcome: BenchOutcome;
  scores: [string, number][];
  mode: 'order' | 'free';
  store: CafeStore;
  onFinish: (o: BenchOutcome) => void;
}) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const [saved, setSaved] = useState(false);
  const ql = qualityLabel(outcome.quality);
  const stars = starsFor(outcome.quality);
  const shine = outcome.newSpecial || ql === 'perfect';
  /* the cloche lifts, then the stars pop in one by one */
  const [lifted, setLifted] = useState(reduce);
  const [shown, setShown] = useState(reduce ? stars : 0);
  useEffect(() => {
    if (reduce) return;
    const ts: number[] = [];
    ts.push(window.setTimeout(() => { setLifted(true); sfx('sparkle'); buzz(18); }, 450));
    for (let i = 0; i < stars; i++) {
      ts.push(window.setTimeout(() => { setShown(i + 1); sfx('star', { pitch: 1 + i * 0.12 }); }, 1000 + i * 260));
    }
    return () => ts.forEach(clearTimeout);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="bench-result">
      <div className={`bench-plate ${lifted ? 'lifted' : ''} ${shine ? 'shine' : ''}`}>
        {shine && <span className="bench-rays" aria-hidden />}
        <div className="bench-plate-dish">{view}</div>
        <span className="bench-plate-base" aria-hidden />
        {!reduce && <span className="bench-cloche" aria-hidden><i /></span>}
        {shine && lifted && !reduce && (
          <span className="bench-confetti" aria-hidden>
            {Array.from({ length: 14 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}
          </span>
        )}
      </div>
      <div className="bench-stars" role="img" aria-label={`${stars} / 3`}>
        {[0, 1, 2].map((i) => (
          <span key={i} className={i < shown ? 'on' : i < stars ? 'wait' : 'off'}>★</span>
        ))}
      </div>
      <h3 className="bench-name">{name}</h3>
      <div className="bench-tags">
        <motion.span className={`bench-q q-${ql}`} initial={reduce ? false : { scale: 2.2, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: -3, opacity: 1 }} transition={{ delay: reduce ? 0 : 0.9, type: 'spring', stiffness: 380, damping: 14 }}>{L.result.quality[ql]}</motion.span>
        {outcome.newSpecial && <motion.span className="bench-q q-discovery" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4, type: 'spring' }}>✨ {L.result.discovery}</motion.span>}
        {outcome.newDiscovery && !outcome.newSpecial && <span className="bench-q q-new">{L.result.newCombo}</span>}
      </div>
      {outcome.bonus > 0 && <p className="coin-text center">{L.result.bonus(outcome.bonus)}</p>}
      {outcome.unlocks && <motion.p className="bench-unlock" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.8, type: 'spring' }}>📖 {L.book.unlocked(t.cafe2.recipes[outcome.unlocks]?.[0] ?? outcome.unlocks)}</motion.p>}
      {!outcome.matchesOrder && <p className="c2-note">{L.result.notOrder}</p>}
      <p className="muted-text center">{L.result.harmonyNote[outcome.harmony.clash.length ? 'clash' : outcome.harmony.good.length >= 2 ? 'great' : 'ok']}</p>
      <ul className="bench-scores">
        {scores.map(([k, v]) => (
          <li key={k}>
            <small>{L.result.scores[k] ?? k}</small>
            <span className="bar"><motion.i initial={{ width: 0 }} animate={{ width: `${clamp(v) * 100}%` }} transition={{ duration: 0.6, delay: 0.1 }} /></span>
          </li>
        ))}
      </ul>
      <small className="bench-label">{L.result.used}</small>
      <div className="bench-used">
        {outcome.creation.ings.map((i) => <span key={i} title={t.cafe2.ing[i]}><IngIcon id={i} size={26} /></span>)}
      </div>
      <div className="bench-row wrap">
        <button className="btn" disabled={saved} onClick={() => { store.saveCreation(outcome.creation); setSaved(true); sfx('confirm'); }}>{saved ? `✓ ${L.result.saved}` : `💾 ${L.result.save}`}</button>
        <button className="btn btn-primary" onClick={() => onFinish(outcome)}>{mode === 'order' ? `${L.result.serve} ▸` : L.result.done}</button>
      </div>
    </div>
  );
}

/** react to a finished dish */
export function cheerFor(o: BenchOutcome, say: (a: ChefAct, line: string, ms?: number) => void, sfx: (n: 'unlock') => void, Y: { discovery: string; weird: string; perfect: string; deco: string }) {
  window.setTimeout(() => {
    if (o.newSpecial) { sfx('unlock'); say('dance', Y.discovery, 2600); }
    else if (o.harmony.clash.length) say('look', Y.weird, 2200);
    else if (o.quality >= 0.92) say('dance', Y.perfect, 2400);
    else say('cheer', Y.deco, 1600);
  }, 500);
}
