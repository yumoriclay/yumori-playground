import { useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import { RECIPES, type CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { CafeChef, type ChefAct } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import IngIcon from '../cook/IngIcon';
import { Topping, W, H } from './CakeArt';
import { comboKey, findSpecial, flavorIngs, harmony, qualityLabel, type Harmony, type Special } from './flavors';

/* Shared pieces for every hands-on station (cake, drinks, desserts, onigiri). */

export const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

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
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
  const name = (id: string) => labelOf?.(id) ?? t.cafe2.ing[id] ?? id;
  const end = (e: React.PointerEvent, cancel = false) => {
    const s = start.current;
    start.current = null;
    setGhost(null);
    if (!s || cancel || disabled) return;
    if (!s.moved) return onDrop(s.id, null);
    const r = target.current?.getBoundingClientRect();
    if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) onDrop(s.id, sceneXY(e, target.current));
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
            if (s.moved) setGhost({ id, x: e.clientX, y: e.clientY });
          }}
          onPointerUp={(e) => end(e)}
          onPointerCancel={(e) => end(e, true)}
          onClick={(e) => { if (e.detail === 0 && !disabled) onDrop(id, null); }}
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
          <li key={s} className={i < ix || current === 'result' ? 'done' : i === ix ? 'now' : ''}>{labels[s] ?? s}</li>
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
  return (
    <div className="bench-result">
      {view}
      <h3 className="bench-name">{name}</h3>
      <div className="bench-tags">
        <span className={`bench-q q-${ql}`}>{L.result.quality[ql]}</span>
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
