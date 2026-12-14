import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import { DECOYS, ING, POUR_TINT, type Step } from '../cafeRecipes';
import CookStage, { spotsFor, type DishLook } from './CookStage';
import IngIcon from './IngIcon';

export interface StepProps<T extends Step['t']> {
  step: Extract<Step, { t: T }>;
  look: DishLook;
  setLook: (fn: (l: DishLook) => DishLook) => void;
  done: (quality: number) => void;
  upgrades: string[];
}

const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function blend(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** the stage with an optional interactive layer on top */
function StageBox({ look, spots, glow, children, onPointerDown, onPointerMove, onPointerUp, boxRef }: {
  look: DishLook;
  spots?: { x: number; y: number }[];
  glow?: number[];
  children?: ReactNode;
  onPointerDown?: (e: React.PointerEvent) => void;
  onPointerMove?: (e: React.PointerEvent) => void;
  onPointerUp?: (e: React.PointerEvent) => void;
  boxRef?: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="cook-stage-wrap" ref={boxRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <CookStage look={look} spots={spots} glow={glow} />
      {children}
    </div>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return <p className="cook-hint">{children}</p>;
}

/* ───────────── pick: add ingredients in order ───────────── */
export function PickStep({ step, look, setLook, done }: StepProps<'pick'>) {
  const { t, sfx } = useApp();
  const [i, setI] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [shake, setShake] = useState('');
  const [idle, setIdle] = useState(false);
  const palette = useMemo(() => {
    const need = [...new Set(step.items)];
    const decoys = DECOYS.filter((d) => !need.includes(d)).sort(() => Math.random() - 0.5).slice(0, Math.max(2, 6 - need.length));
    return [...need, ...decoys].sort(() => Math.random() - 0.5);
  }, [step]);
  useEffect(() => {
    setIdle(false);
    const id = window.setTimeout(() => setIdle(true), 4500);
    return () => window.clearTimeout(id);
  }, [i]);

  const tap = (id: string) => {
    if (i >= step.items.length) return;
    if (id === step.items[i]) {
      const def = ING[id];
      sfx(def?.tint && ['cup', 'glass', 'pot'].includes(step.vessel) && !def.art ? 'pour' : 'pickup');
      setLook((l) => ({
        ...l,
        items: step.vessel === 'cup' ? l.items : [...l.items, id],
        tint: def?.tint ? (l.items.length || l.fill ? blend(l.tint, def.tint, 0.5) : def.tint) : l.tint,
        fill: step.vessel === 'cup' && def?.tint ? Math.max(l.fill, 0.18) : l.fill,
      }));
      const next = i + 1;
      setI(next);
      if (next >= step.items.length) window.setTimeout(() => done(Math.max(0.4, 1 - mistakes * 0.2)), 450);
    } else {
      sfx('wrong');
      setMistakes((m) => m + 1);
      setShake(id);
      setIdle(true);
      window.setTimeout(() => setShake(''), 450);
    }
  };

  return (
    <>
      <StageBox look={look} />
      <div className="pick-order" aria-label={t.cafe2.cook.order}>
        {step.items.map((id, k) => (
          <span key={k} data-ing={id} className={`pick-chip ${k < i ? 'ok' : k === i ? 'next' : ''}`}>
            <IngIcon id={id} size={26} />
            {k < i && <b>✓</b>}
          </span>
        ))}
      </div>
      <Hint>{t.cafe2.cook.pick}</Hint>
      <div className="cook-palette">
        {palette.map((id) => (
          <motion.button
            key={id}
            data-ing={id}
            className={`cook-ing ${shake === id ? 'shake' : ''} ${idle && id === step.items[i] ? 'glow' : ''}`}
            onClick={() => tap(id)}
            whileTap={{ scale: 0.88 }}
            aria-label={t.cafe2.ing[id] ?? id}
          >
            <IngIcon id={id} size={40} />
            <small>{t.cafe2.ing[id] ?? id}</small>
          </motion.button>
        ))}
      </div>
    </>
  );
}

/* ───────────── mix: stir in circles, not too fast ───────────── */
export function MixStep({ step, look, setLook, done, upgrades }: StepProps<'mix'>) {
  const { t, sfx } = useApp();
  const turns = Math.max(1, step.turns - (upgrades.includes('mixer') ? 1 : 0));
  const box = useRef<HTMLDivElement>(null);
  const last = useRef<{ a: number; t: number } | null>(null);
  const total = useRef(0);
  const splashes = useRef(0);
  const lastSplash = useRef(0);
  const lastSound = useRef(0);
  const finished = useRef(false);
  const [progress, setProgress] = useState(0);
  const [warn, setWarn] = useState(false);

  const advance = (rad: number) => {
    if (finished.current) return;
    total.current += rad;
    const p = Math.min(1, total.current / (turns * Math.PI * 2));
    setProgress(p);
    setLook((l) => ({ ...l, stir: (total.current * 180) / Math.PI }));
    const now = performance.now();
    if (now - lastSound.current > 420) {
      lastSound.current = now;
      sfx('bubble', { pitch: 0.8 + Math.random() * 0.4 });
    }
    if (p >= 1) {
      finished.current = true;
      window.setTimeout(() => done(Math.max(0.5, 1 - splashes.current * 0.15)), 300);
    }
  };

  const angle = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height * 0.66), e.clientX - (r.left + r.width / 2));
  };
  const down = (e: React.PointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    last.current = { a: angle(e), t: performance.now() };
  };
  const move = (e: React.PointerEvent) => {
    if (!last.current) return;
    const a = angle(e);
    let d = a - last.current.a;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    const now = performance.now();
    const dt = Math.max(8, now - last.current.t) / 1000;
    last.current = { a, t: now };
    const speed = Math.abs(d) / dt;
    if (speed > 22 && now - lastSplash.current > 800) {
      lastSplash.current = now;
      splashes.current += 1;
      setWarn(true);
      sfx('wobble');
      window.setTimeout(() => setWarn(false), 700);
    }
    advance(Math.abs(d));
  };
  const up = () => (last.current = null);

  const label = step.label ?? 'mix';
  return (
    <>
      <StageBox look={look} boxRef={box} onPointerDown={down} onPointerMove={move} onPointerUp={up}>
        <div className="stir-ring" aria-hidden />
        <motion.div className="stir-spoon" style={{ rotate: look.stir }} aria-hidden>
          <span />
        </motion.div>
        {warn && <motion.span className="cook-pop warn" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>{t.cafe2.cook.tooFast}</motion.span>}
      </StageBox>
      <div className="cook-meter"><span style={{ width: `${progress * 100}%` }} /></div>
      <Hint>{t.cafe2.cook.mix[label]}</Hint>
      <button className="btn btn-soft cook-btn" onClick={() => advance(Math.PI / 2)}>
        🥄 {t.cafe2.cook.stirBtn}
      </button>
    </>
  );
}

/* ───────────── pour: hold to fill up to the line ───────────── */
export function PourStep({ step, look, setLook, done }: StepProps<'pour'>) {
  const { t, sfx } = useApp();
  const [level, setLevel] = useState(look.fill > 0 && step.what !== 'batter' && step.what !== 'egg' ? Math.min(look.fill, step.target - 0.25) : 0);
  const levelRef = useRef(level);
  const holding = useRef(false);
  const raf = useRef(0);
  const lastSound = useRef(0);
  const [poured, setPoured] = useState(false);
  const finished = useRef(false);
  const tint = POUR_TINT[step.what] ?? ING[step.what]?.tint ?? '#ffe7b0';
  const band = 0.07;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  // the colour already in the vessel when pouring starts (milk into matcha stays green-ish)
  const base = useRef<string | null>(look.fill > 0 && ['cup', 'glass'].includes(step.vessel) ? look.tint : null);
  useEffect(() => {
    setLook((l) => ({ ...l, fill: level, tint: base.current ? blend(base.current, tint, 0.45) : tint }));
  }, [level, setLook, tint]);

  const finish = (q: number) => {
    if (finished.current) return;
    finished.current = true;
    holding.current = false;
    cancelAnimationFrame(raf.current);
    window.setTimeout(() => done(q), 350);
  };
  const quality = () => {
    const off = Math.abs(levelRef.current - step.target);
    return off <= band ? 1 : Math.max(0.35, 1 - (off - band) * 3);
  };

  const start = () => {
    if (finished.current) return;
    holding.current = true;
    let prev = performance.now();
    const tick = (now: number) => {
      if (!holding.current) return;
      const dt = (now - prev) / 1000;
      prev = now;
      levelRef.current = Math.min(1.05, levelRef.current + dt * 0.34);
      setLevel(levelRef.current);
      if (now - lastSound.current > 560) {
        lastSound.current = now;
        sfx('pour');
      }
      if (levelRef.current >= 1.02) {
        sfx('wobble');
        finish(0.35);
        return;
      }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const stop = () => {
    if (!holding.current) return;
    holding.current = false;
    cancelAnimationFrame(raf.current);
    setPoured(true);
  };

  const inBand = Math.abs(level - step.target) <= band;
  return (
    <>
      <StageBox look={look}>
        <div className="pour-gauge" data-target={step.target} aria-hidden>
          <span className="pg-band" style={{ bottom: `${(step.target - band) * 100}%`, height: `${band * 200}%` }} />
          <span className="pg-fill" style={{ height: `${Math.min(1, level) * 100}%`, background: tint }} />
          <span className="pg-line" style={{ bottom: `${step.target * 100}%` }} />
        </div>
        {holding.current && !reduce && <motion.span className="pour-stream" style={{ background: tint }} animate={{ scaleY: [0.9, 1.05, 0.9] }} transition={{ duration: 0.3, repeat: Infinity }} />}
      </StageBox>
      <Hint>{t.cafe2.cook.pour(t.cafe2.ing[step.what] ?? step.what)}</Hint>
      <div className="cook-row">
        <button
          className={`btn btn-primary cook-btn hold ${inBand ? 'ok' : ''}`}
          onPointerDown={(e) => { e.preventDefault(); start(); }}
          onPointerUp={stop}
          onPointerLeave={stop}
          onPointerCancel={stop}
          onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }}
          onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
          onContextMenu={(e) => e.preventDefault()}
        >
          {t.cafe2.cook.hold}
        </button>
        <button className="btn btn-soft cook-btn" disabled={!poured || level <= 0} onClick={() => { sfx(inBand ? 'correct' : 'select'); finish(quality()); }}>
          {inBand ? '✓ ' : ''}{t.cafe2.cook.enough}
        </button>
      </div>
    </>
  );
}

/* ───────────── heat: take it out when golden ───────────── */
export function HeatStep({ step, look, setLook, done, upgrades }: StepProps<'heat'>) {
  const { t, sfx } = useApp();
  const wide = upgrades.includes('oven');
  const zone: [number, number] = wide ? [0.5, 0.8] : [0.56, 0.76];
  const [p, setP] = useState(0);
  const pRef = useRef(0);
  const finished = useRef(false);
  const duration = 6.5 / (step.speed ?? 1);

  useEffect(() => {
    sfx(step.vessel === 'pot' ? 'bubble' : step.vessel === 'griddle' ? 'sizzle' : 'whoosh');
    let raf = 0;
    let prev = performance.now();
    let lastSound = prev;
    const tick = (now: number) => {
      const dt = (now - prev) / 1000;
      prev = now;
      pRef.current = Math.min(1, pRef.current + dt / duration);
      setP(pRef.current);
      setLook((l) => ({ ...l, baked: pRef.current, vessel: step.vessel === 'oven' ? 'oven' : l.vessel }));
      if (now - lastSound > 1500 && step.vessel !== 'oven') {
        lastSound = now;
        sfx(step.vessel === 'pot' ? 'bubble' : 'sizzle');
      }
      if (pRef.current >= 1) {
        if (!finished.current) {
          finished.current = true;
          sfx('wobble');
          window.setTimeout(() => done(0.35), 500);
        }
        return;
      }
      if (!finished.current) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [done, duration, setLook, sfx, step.vessel]);

  const take = () => {
    if (finished.current) return;
    finished.current = true;
    const v = pRef.current;
    const q = v >= zone[0] && v <= zone[1] ? 1 : v >= zone[0] - 0.1 && v <= zone[1] + 0.1 ? 0.7 : 0.4;
    sfx(q === 1 ? 'perfect' : q >= 0.7 ? 'correct' : 'select');
    window.setTimeout(() => done(q), 450);
  };

  const state = p < zone[0] - 0.1 ? 'raw' : p < zone[0] ? 'almost' : p <= zone[1] ? 'golden' : 'toasty';
  return (
    <>
      <StageBox look={look}>
        <span className={`heat-tag ${state}`}>{t.cafe2.cook.heatState[state]}</span>
      </StageBox>
      <div className="heat-bar" aria-hidden>
        <span className="hb-zone" style={{ left: `${zone[0] * 100}%`, width: `${(zone[1] - zone[0]) * 100}%` }} />
        <span className="hb-needle" style={{ left: `${p * 100}%` }} />
      </div>
      <Hint>{t.cafe2.cook.heat[step.vessel]}</Hint>
      <button className={`btn btn-primary cook-btn ${state === 'golden' ? 'pulse' : ''}`} onClick={take}>
        {t.cafe2.cook.takeOut}
      </button>
    </>
  );
}

/* ───────────── tap: ice, scoops, chopping ───────────── */
export function TapStep({ step, look, setLook, done }: StepProps<'tap'>) {
  const { t, sfx } = useApp();
  const [n, setN] = useState(0);
  const [chop, setChop] = useState(0);
  const tap = () => {
    if (n >= step.count) return;
    const next = n + 1;
    setN(next);
    setChop((c) => c + 1);
    sfx(step.label === 'chop' ? 'crunch' : step.label === 'ice' ? 'drop' : 'place', { pitch: 0.9 + next * 0.05 });
    setLook((l) => ({ ...l, bits: { id: step.what, n: step.label === 'chop' ? next * 2 : next } }));
    if (next >= step.count) window.setTimeout(() => done(1), 400);
  };
  return (
    <>
      <StageBox look={look}>
        {step.label === 'chop' && (
          <motion.span key={chop} className="chop-knife" initial={{ rotate: -30, y: -20 }} animate={{ rotate: 0, y: 0 }} transition={{ duration: 0.15 }} aria-hidden>🔪</motion.span>
        )}
      </StageBox>
      <Hint>{t.cafe2.cook.tap[step.label](step.count - n)}</Hint>
      <motion.button className="btn btn-primary cook-btn big-tap" whileTap={{ scale: 0.9 }} onClick={tap}>
        <IngIcon id={step.what} size={34} /> {t.cafe2.cook.tapBtn[step.label]}
      </motion.button>
    </>
  );
}

/* ───────────── shape: squeeze in time with the pulse ───────────── */
export function ShapeStep({ step, look, setLook, done }: StepProps<'shape'>) {
  const { t, sfx } = useApp();
  const [n, setN] = useState(0);
  const good = useRef(0);
  const t0 = useRef(performance.now());
  const [ring, setRing] = useState(0.6);
  const [last, setLast] = useState<'' | 'good' | 'soft'>('');
  const period = 1.3;
  useEffect(() => {
    let raf = 0;
    const tick = (now: number) => {
      const ph = ((now - t0.current) / 1000 / period) % 1;
      setRing(0.55 + 0.5 * Math.sin(ph * Math.PI));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  const press = () => {
    if (n >= step.presses) return;
    const ok = ring > 0.9;
    if (ok) good.current += 1;
    setLast(ok ? 'good' : 'soft');
    sfx(ok ? 'boing' : 'pop');
    const next = n + 1;
    setN(next);
    setLook((l) => ({ ...l, shaped: next / step.presses, bits: l.bits.n ? l.bits : { id: 'dough', n: 0 } }));
    if (next >= step.presses) window.setTimeout(() => done(0.5 + (0.5 * good.current) / step.presses), 450);
  };
  return (
    <>
      <StageBox look={look}>
        <div className="shape-target" aria-hidden />
        <div className={`shape-ring ${ring > 0.9 ? 'hit' : ''}`} style={{ transform: `translate(-50%, -50%) scale(${ring})` }} aria-hidden />
        {last && <motion.span key={n} className={`cook-pop ${last}`} initial={{ y: 0, opacity: 1 }} animate={{ y: -24, opacity: 0 }} transition={{ duration: 0.8 }}>{t.cafe2.cook.shapeFeedback[last]}</motion.span>}
      </StageBox>
      <Hint>{t.cafe2.cook.shape}</Hint>
      <motion.button className="btn btn-primary cook-btn big-tap" whileTap={{ scale: 0.9 }} onClick={press}>
        🤲 {t.cafe2.cook.squeeze} ({step.presses - n})
      </motion.button>
    </>
  );
}

/* ───────────── wrap: swipe across ───────────── */
export function WrapStep({ step, look, setLook, done }: StepProps<'wrap'>) {
  const { t, sfx } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);
  const [p, setP] = useState(0);
  const finished = useRef(false);
  useEffect(() => setLook((l) => ({ ...l, wrapKind: step.label })), [setLook, step.label]);
  const set = (v: number) => {
    setP(v);
    setLook((l) => ({ ...l, wrapped: v, wrapKind: step.label }));
  };
  const finish = (q: number) => {
    if (finished.current) return;
    finished.current = true;
    set(1);
    sfx('rustle');
    window.setTimeout(() => done(q), 450);
  };
  return (
    <>
      <StageBox
        look={look}
        boxRef={box}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          startX.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (startX.current === null || finished.current) return;
          const w = box.current!.getBoundingClientRect().width;
          const v = Math.max(0, Math.min(1, (e.clientX - startX.current) / (w * 0.5)));
          set(v);
          if (v >= 1) finish(1);
        }}
        onPointerUp={() => {
          startX.current = null;
          if (!finished.current) set(0);
        }}
      >
        <motion.span className="swipe-hand" aria-hidden animate={reduce ? undefined : { x: [-40, 40], opacity: [0, 1, 0] }} transition={{ duration: 1.4, repeat: Infinity }}>👉</motion.span>
        <div className="swipe-track" aria-hidden><span style={{ width: `${p * 100}%` }} /></div>
      </StageBox>
      <Hint>{t.cafe2.cook.wrap[step.label]}</Hint>
      <button className="btn btn-soft cook-btn" onClick={() => finish(0.95)}>{t.cafe2.cook.wrapBtn}</button>
    </>
  );
}

/* ───────────── top: decorate the glowing spots ───────────── */
export function TopStep({ step, look, setLook, done }: StepProps<'top'>) {
  const { t, sfx } = useApp();
  const spots = useMemo(() => spotsFor(step.vessel, step.spots), [step]);
  const [sel, setSel] = useState(0);
  const finished = useRef(false);
  useEffect(() => {
    setLook((l) => ({ ...l, vessel: step.vessel === 'plate' && !['plate', 'board'].includes(l.vessel) ? 'plate' : l.vessel, fill: l.vessel !== step.vessel && step.vessel === 'plate' ? Math.max(l.fill, 0.7) : l.fill, toppings: [] }));
  }, [setLook, step.vessel]);
  const placed = look.toppings;
  const free = spots.map((_, i) => i).filter((i) => !placed.some((p) => p.spot === i));
  const put = (spot: number) => {
    if (finished.current || placed.some((p) => p.spot === spot)) return;
    const id = step.items[sel];
    sfx('place', { pitch: 0.9 + placed.length * 0.06 });
    const next = [...placed, { spot, id }];
    setLook((l) => ({ ...l, toppings: next }));
    setSel((s) => (s + 1) % step.items.length);
    if (next.length >= spots.length) {
      finished.current = true;
      const used = new Set(next.map((x) => x.id)).size;
      const want = Math.min(step.items.length, spots.length);
      window.setTimeout(() => done(used >= want ? 1 : 0.85), 450);
    }
  };
  return (
    <>
      <StageBox look={look} spots={spots} glow={free}>
        {spots.map((p, i) => (
          <button
            key={i}
            className="top-spot"
            style={{ left: `${(p.x / 200) * 100}%`, top: `${(p.y / 160) * 100}%` }}
            onClick={() => put(i)}
            disabled={!free.includes(i)}
            aria-label={`${t.cafe2.cook.spot} ${i + 1}`}
          />
        ))}
      </StageBox>
      <Hint>{t.cafe2.cook.top}</Hint>
      {step.items.length > 1 && (
        <div className="cook-palette small" role="radiogroup">
          {step.items.map((id, i) => (
            <button key={id + i} role="radio" aria-checked={sel === i} className={`cook-ing ${sel === i ? 'on' : ''}`} onClick={() => { sfx('select'); setSel(i); }}>
              <IngIcon id={id} size={34} />
              <small>{t.cafe2.ing[id] ?? id}</small>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
