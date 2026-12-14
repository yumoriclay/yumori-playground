import { useCallback, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import type { CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import { BenchHead, ResultPanel, Tray, cheerFor, clamp, evaluateDish, reduce, sceneXY, weighQuality, type BenchOutcome } from './benchKit';
import { H, Topping, W } from './CakeArt';
import { CREAMS } from './CakeBench';
import { DessertSvg, DessertView, SURFACE, onSurface } from './dessertArt';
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
  const stageRef = useRef<HTMLDivElement>(null);
  const preset = recipe?.base as DessertLook['base'] | undefined;
  const stages = preset ? STAGES.filter((s) => s !== 'base') : STAGES;
  const [stage, setStage] = useState<Stage>(preset ? 'cream' : 'base');
  const [base, setBase] = useState<DessertLook['base']>(preset ?? 'pancake');
  const [note, setNote] = useState('');
  const [creamKind, setCreamKind] = useState('vanilla');
  const [cream, setCream] = useState<{ x: number; y: number }[]>([]);
  const [fruits, setFruits] = useState<{ key: number; id: string; x: number; y: number }[]>([]);
  const [sauce, setSauce] = useState<string | null>(null);
  const [pts, setPts] = useState<number[]>([]);
  const [sprinkle, setSprinkle] = useState('sprinkles');
  const [dots, setDots] = useState<number[]>([]);
  const [outcome, setOutcome] = useState<BenchOutcome | null>(null);
  const keyN = useRef(0);
  const drag = useRef<{ x: number; dir: number; travel: number; last: number } | null>(null);
  const lastSfx = useRef(0);
  const tasted = useRef(false);

  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 1800) => chef.say(a, ms, line), [chef]);
  const go = (s: Stage) => { setNote(''); setStage(s); };
  const surf = SURFACE[base];

  const look: DessertLook = {
    base,
    cream,
    creamColor: CREAMS[creamKind].color,
    fruits: fruits.map(({ id, x, y }) => ({ id, x: Math.round(x), y: Math.round(y) })),
    sauce: sauce && pts.length ? { color: SAUCES[sauce], pts } : null,
    sprinkle: dots.length ? { kind: sprinkle, dots } : null,
  };

  /* lengths for scoring */
  const sauceLen = (() => {
    let len = 0;
    for (let i = 2; i < pts.length; i += 2) if (pts[i] >= 0 && pts[i - 2] >= 0) len += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]);
    return len;
  })();

  const pipe = (p: { x: number; y: number }) => {
    if (onSurface(base, p.x, p.y) > 1.05) return;
    if (cream.length >= MAX_CREAM) { setNote(L.decorate.full); return; }
    if (cream.some((c) => Math.hypot(c.x - p.x, c.y - p.y) < 18)) return;
    setCream((c) => [...c, { x: Math.round(p.x), y: Math.round(p.y + 8) }]);
    sfx('pop', { pitch: 0.95 + cream.length * 0.05 });
    if (!tasted.current) { tasted.current = true; say('taste', L.yumori.taste, 1800); }
  };
  const addFruit = (id: string, at: { x: number; y: number } | null) => {
    if (fruits.length >= MAX_FRUIT) { sfx('wrong'); setNote(L.decorate.full); return; }
    let p = at;
    if (!p) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.7;
      p = { x: surf.cx + Math.cos(a) * surf.rx * r, y: surf.cy + Math.sin(a) * surf.ry * r };
    }
    if (onSurface(base, p.x, p.y) > 1.1) { sfx('wrong'); return; }
    setNote('');
    setFruits((f) => [...f, { key: ++keyN.current, id, x: p!.x, y: p!.y - 6 }]);
    sfx('place', { pitch: 0.9 + Math.random() * 0.3 });
    if (fruits.length === 2) say('cheer', L.yumori.deco, 1300);
  };

  const down = (e: React.PointerEvent) => {
    const p = sceneXY(e, stageRef.current);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    if (stage === 'cream') pipe(p);
    if (stage === 'sauce' && sauce) {
      if (sauceLen > 700) { setNote(D.tooMuch); return; }
      setPts((q) => [...q, ...(q.length ? [-1, -1] : []), Math.round(p.x), Math.round(p.y)]);
    }
    if (stage === 'sprinkle') drag.current = { x: p.x, dir: 0, travel: 0, last: 0 };
  };
  const move = (e: React.PointerEvent) => {
    if (!e.buttons) return;
    const p = sceneXY(e, stageRef.current);
    if (stage === 'cream') pipe(p);
    if (stage === 'sauce' && sauce && pts.length) {
      const lx = pts[pts.length - 2];
      const ly = pts[pts.length - 1];
      if (Math.hypot(p.x - lx, p.y - ly) < 5) return;
      if (sauceLen > 700) { setNote(D.tooMuch); return; }
      setPts((q) => [...q, Math.round(clamp(p.x, 20, 280)), Math.round(clamp(p.y, 20, 190))]);
      const now = performance.now();
      if (now - lastSfx.current > 300) { lastSfx.current = now; sfx('pour', { pitch: 1.3 }); }
    }
    if (stage === 'sprinkle' && drag.current) {
      const g = drag.current;
      const dx = p.x - g.x;
      g.x = p.x;
      g.travel += Math.abs(dx);
      const dir = Math.sign(dx);
      if (dir && dir !== g.dir && g.travel > 10) { g.dir = dir; g.travel = 0; shake(p.x); }
      else if (dir && !g.dir) g.dir = dir;
    }
  };
  const shake = (x?: number) => {
    if (dots.length / 2 >= MAX_DOTS) { setNote(D.tooMuch); return; }
    const add: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.92;
      const cx = x !== undefined ? clamp(x, surf.cx - surf.rx * 0.8, surf.cx + surf.rx * 0.8) : surf.cx;
      const px = clamp(cx + Math.cos(a) * surf.rx * 0.45 * r, surf.cx - surf.rx * 0.9, surf.cx + surf.rx * 0.9);
      const py = surf.cy + Math.sin(a) * surf.ry * r;
      add.push(Math.round(px), Math.round(py));
    }
    setDots((d) => [...d, ...add]);
    const now = performance.now();
    if (now - lastSfx.current > 160) { lastSfx.current = now; sfx('rustle', { pitch: 1.4 + Math.random() * 0.3 }); }
  };

  const creamScore = () => (cream.length === 0 ? 0.6 : cream.length < 3 ? 0.8 : cream.length <= 6 ? 1 : 0.85);
  const fruitScore = () => {
    const n = fruits.length;
    if (!n) return 0.4;
    const mx = fruits.reduce((a, b) => a + b.x, 0) / n;
    const bal = clamp(1 - Math.abs(mx - surf.cx) / surf.rx * 1.5);
    return clamp((n < 2 ? 0.6 : n <= 7 ? 1 : 0.85) * 0.75 + bal * 0.25);
  };
  const sauceScore = () => (sauceLen === 0 ? 0.8 : sauceLen < 100 ? 0.85 : sauceLen <= 520 ? 1 : 0.65);
  const sprinkleScore = () => {
    const n = dots.length / 2;
    return n === 0 ? 0.85 : n < 12 ? 0.9 : n <= 48 ? 1 : 0.7;
  };

  const finish = () => {
    const tasteIngs = [
      ...(base === 'pudding' ? ['custard'] : []),
      ...(cream.length ? ['cream', CREAMS[creamKind].ing] : []),
      ...fruits.map((f) => f.id),
      ...(sauce && pts.length ? [sauce] : []),
      ...(dots.length && SPRINKLES[sprinkle] ? [SPRINKLES[sprinkle]!] : []),
    ];
    const ev = evaluateDish(store, base === 'pancake' ? 'pancake' : 'dessert', tasteIngs, recipe, mode);
    const q = weighQuality([[0.16, creamScore()], [0.22, fruitScore()], [0.16, sauceScore()], [0.12, sprinkleScore()], [0.34, ev.h.score]], ev.matchesOrder);
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'dessert',
      special: ev.special?.id,
      flavors: ev.flavors,
      ings: [...new Set([...(base === 'pancake' ? ['flour', 'egg'] : base === 'parfait' ? ['cream'] : ['custard', 'egg']), ...tasteIngs])],
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
      dessert: look,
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
      {stage !== 'result' && (
        <div className={`bench-stage dessert-stage stage-${stage}`} ref={stageRef} onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }}>
          <DessertSvg look={look} glow={stage === 'cream' || stage === 'fruit'} />
          {fruits.map((p) => (
            <motion.span
              key={p.key}
              className="bench-topping"
              style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
              initial={reduce ? false : { scale: 0, y: -20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 16 }}
              onPointerDown={(e) => {
                if (stage !== 'fruit') return;
                e.stopPropagation();
                setFruits((f) => f.filter((x) => x.key !== p.key));
                sfx('remove');
              }}
            >
              <Topping id={p.id} />
            </motion.span>
          ))}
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

        {stage === 'cream' && (
          <>
            <p className="cook-hint">{D.cream}</p>
            <div className="chip-row bench-creams" role="radiogroup">
              {Object.keys(CREAMS).map((c) => (
                <button key={c} role="radio" aria-checked={creamKind === c} className={`chip sm ${creamKind === c ? 'on' : ''}`} onClick={() => { setCreamKind(c); sfx('select'); }}>
                  <span className="bench-dot" style={{ background: CREAMS[c].color }} /> {L.creams[c]}
                </button>
              ))}
            </div>
            <div className="bench-row">
              <button className="btn btn-ghost sm" onClick={() => pipe({ x: surf.cx + (Math.random() - 0.5) * surf.rx * 1.2, y: surf.cy + (Math.random() - 0.5) * surf.ry })}>🍦 +</button>
              <small className="muted-text">{cream.length}/{MAX_CREAM}</small>
              {cream.length > 0 && <button className="btn btn-ghost sm" onClick={() => { setCream([]); sfx('remove'); }}>{D.clear}</button>}
            </div>
            <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('fruit'); }}>{cream.length ? D.next : D.skip} ▸</button>
          </>
        )}

        {stage === 'fruit' && (
          <>
            <p className="cook-hint">{D.fruit}</p>
            <Tray items={FRUITS} onDrop={addFruit} target={stageRef} label={L.dessertStages.fruit} />
            <div className="bench-row">
              <small className="muted-text">{L.decorate.count(fruits.length)}</small>
              <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('sauce'); }}>{D.next} ▸</button>
            </div>
          </>
        )}

        {stage === 'sauce' && (
          <>
            <p className="cook-hint">{D.sauce}</p>
            <div className="chip-row bench-creams" role="radiogroup">
              {Object.keys(SAUCES).map((s) => (
                <button key={s} role="radio" aria-checked={sauce === s} className={`chip sm ${sauce === s ? 'on' : ''}`} onClick={() => { if (sauce !== s && pts.length) setPts([]); setSauce(s); sfx('select'); }}>
                  <span className="bench-dot" style={{ background: SAUCES[s] }} /> {D.sauces[s]}
                </button>
              ))}
            </div>
            <div className="bench-row">
              <button className="btn btn-ghost sm" disabled={!sauce} onClick={() => {
                const zig: number[] = [];
                for (let i = 0; i <= 8; i++) zig.push(Math.round(surf.cx - surf.rx * 0.75 + (i * surf.rx * 1.5) / 8), Math.round(surf.cy + (i % 2 ? -1 : 1) * surf.ry * 0.5));
                setPts((q) => [...q, ...(q.length ? [-1, -1] : []), ...zig]);
                sfx('pour', { pitch: 1.3 });
              }}>〰️ +</button>
              {pts.length > 0 && <button className="btn btn-ghost sm" onClick={() => { setPts([]); sfx('remove'); }}>{D.clear}</button>}
            </div>
            <button className="btn btn-primary" onClick={() => { sfx('confirm'); go('sprinkle'); }}>{pts.length ? D.next : D.skip} ▸</button>
          </>
        )}

        {stage === 'sprinkle' && (
          <>
            <p className="cook-hint">{D.sprinkle}</p>
            <div className="chip-row" role="radiogroup">
              {Object.keys(SPRINKLES).map((s) => (
                <button key={s} role="radio" aria-checked={sprinkle === s} className={`chip sm ${sprinkle === s ? 'on' : ''}`} onClick={() => { if (sprinkle !== s) setDots([]); setSprinkle(s); sfx('select'); }}>{D.sprinkles[s]}</button>
              ))}
            </div>
            <div className="bench-row">
              <button className="btn btn-ghost sm" onClick={() => shake()}>🧂 +</button>
              {dots.length > 0 && <button className="btn btn-ghost sm" onClick={() => { setDots([]); sfx('remove'); }}>{D.clear}</button>}
            </div>
            <button className="btn btn-primary" onClick={finish}>{D.finish} ✨</button>
          </>
        )}

        {stage === 'result' && outcome && (
          <ResultPanel
            view={<DessertView look={outcome.creation.dessert!} className="big" />}
            name={dishName(t, outcome.creation)}
            outcome={outcome}
            scores={[['cream', creamScore()], ['fruit', fruitScore()], ['sauce', sauceScore()], ['sprinkle', sprinkleScore()], ['harmony', outcome.harmony.score]]}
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
