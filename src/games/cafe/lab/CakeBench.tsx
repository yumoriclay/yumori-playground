import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import { ING, type CafeRecipe } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { CafeChef, useChef } from '../CafeScene';
import type { CafeStore } from '../useCafeStore';
import IngIcon from '../cook/IngIcon';
import { comboKey, findSpecial, flavorIngs, harmony, qualityLabel, type Harmony } from './flavors';
import { BowlFront, BowlTop, CakeSvg, CakeView, CELLS, H, MoldPour, OvenView, SWIRLS, TOP, Topping, W, bakedColor, blend, onTop } from './CakeArt';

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
const GARNISH = ['mint', 'vanilla'];
const MIX_TURNS = 4;
const TIN_TARGET = 0.72;
const BAKE_CENTER = 0.72;
const ZONE: Record<number, number> = { 150: 0.05, 160: 0.07, 170: 0.09, 180: 0.09, 190: 0.07, 200: 0.05 };
const TEMP_SCORE: Record<number, number> = { 150: 0.85, 160: 0.93, 170: 1, 180: 1, 190: 0.93, 200: 0.85 };

const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const sceneXY = (e: { clientX: number; clientY: number }, el: HTMLElement | null) => {
  const r = el?.getBoundingClientRect();
  if (!r) return { x: 0, y: 0 };
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
};

export interface CakeOutcome {
  quality: number;
  creation: Creation;
  key: string;
  special?: string;
  newDiscovery: boolean;
  newSpecial: boolean;
  harmony: Harmony;
  matchesOrder: boolean;
  bonus: number;
}

/* ───────────── drag from a tray (or tap) ───────────── */
function Tray({ items, onDrop, target, label, disabled, mark }: {
  items: string[];
  onDrop: (id: string, at: { x: number; y: number } | null) => void;
  target: React.RefObject<HTMLDivElement | null>;
  label: string;
  disabled?: boolean;
  mark?: (id: string) => ReactNode;
}) {
  const { t } = useApp();
  const [ghost, setGhost] = useState<{ id: string; x: number; y: number } | null>(null);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | null>(null);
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
          aria-label={t.cafe2.ing[id] ?? id}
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
          <small>{t.cafe2.ing[id] ?? id}</small>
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

/**
 * The cake bench: a whole cake made by hand, from cracking eggs to the last
 * strawberry. Used for cake orders and in the test kitchen.
 */
export default function CakeBench({ mode, recipe, store, onFinish, onCancel }: {
  mode: 'order' | 'free';
  recipe?: CafeRecipe;
  store: CafeStore;
  onFinish: (o: CakeOutcome) => void;
  onCancel?: () => void;
}) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const chef = useChef();
  const upgrades = store.cafe.upgrades;
  const [stage, setStage] = useState<Stage>('bowl');
  const stageRef = useRef<HTMLDivElement>(null);
  const [note, setNote] = useState('');

  /* bowl */
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [flavors, setFlavors] = useState<string[]>([]);
  const [egg, setEgg] = useState(0); // 0 none, 1 on the rim, 2 cracked once
  const [drops, setDrops] = useState<{ key: number; id: string; x: number }[]>([]);
  const [puffs, setPuffs] = useState<number[]>([]);
  const dropKey = useRef(0);
  const sneezed = useRef(false);
  /* mix */
  const [mixP, setMixP] = useState(0);
  const [angle, setAngle] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [spoon, setSpoon] = useState<{ x: number; y: number } | null>(null);
  const [splashes, setSplashes] = useState(0);
  const [splashFx, setSplashFx] = useState(0);
  const mixRef = useRef<{ a: number; t: number; v: number; lastSplash: number } | null>(null);
  const keyStirred = useRef(false);
  /* tin */
  const [tin, setTin] = useState(0);
  const [pouring, setPouring] = useState(false);
  const [spilled, setSpilled] = useState(false);
  const tinScore = useRef(0);
  /* oven */
  const [temp, setTemp] = useState(170);
  const [bake, setBake] = useState(0);
  const [baking, setBaking] = useState<'idle' | 'on' | 'done'>('idle');
  const [bakeTime, setBakeTime] = useState(0);
  const bakeScore = useRef(0);
  const saidGolden = useRef(false);
  /* cream */
  const [cream, setCream] = useState('vanilla');
  const [cells, setCells] = useState<number[]>([]);
  const [swirls, setSwirls] = useState<number[]>([]);
  const [bag, setBag] = useState<{ x: number; y: number } | null>(null);
  const tasted = useRef(false);
  const lastRustle = useRef(0);
  /* decorate */
  const [tops, setTops] = useState<{ key: number; id: string; x: number; y: number }[]>([]);
  const moving = useRef<{ key: number; dx: number; dy: number } | null>(null);
  /* result */
  const [outcome, setOutcome] = useState<CakeOutcome | null>(null);
  const [saved, setSaved] = useState(false);

  const say = useCallback((a: Parameters<typeof chef.say>[0], line: string, ms = 2200) => chef.say(a, ms, line), [chef]);
  const go = (s: Stage) => {
    setNote('');
    setStage(s);
  };

  /* colours */
  const batter = useMemo(() => {
    let c = '#fff3dc';
    for (const f of flavors) c = blend(c, ING[f]?.tint ?? ING[f]?.color ?? c, 0.5);
    if ((counts.egg ?? 0) > 0) c = blend(c, '#ffe9a6', 0.25);
    return c;
  }, [counts.egg, flavors]);
  const bowlLevel = Object.values(counts).reduce((a, b) => a + b, 0) / 7 + flavors.length * 0.05;
  const sponge = bakedColor(batter, bake);
  const creamColor = CREAMS[cream].color;

  /* ── bowl ── */
  const addToBowl = (id: string, at: { x: number; y: number } | null) => {
    if (stage !== 'bowl') return;
    if (egg) { sfx('wrong'); setNote(L.bowl.crack); return; }
    setNote('');
    if (BATTER_FLAVORS.includes(id)) {
      if (!flavors.includes(id) && flavors.length >= MAX_FLAVORS) { sfx('wrong'); setNote(L.bowl.flavorMax); return; }
      if (!flavors.includes(id)) setFlavors((f) => [...f, id]);
    } else if (id === 'egg') {
      sfx('pickup');
      setEgg(1);
      return;
    } else {
      const n = (counts[id] ?? 0) + 1;
      setCounts((c) => ({ ...c, [id]: n }));
      if (BASE[id] && n > BASE[id]) setNote(L.bowl.tooMuch(t.cafe2.ing[id] ?? id));
    }
    const key = ++dropKey.current;
    const x = at ? clamp(at.x, 90, 210) : 120 + Math.random() * 60;
    setDrops((d) => [...d, { key, id, x }]);
    window.setTimeout(() => setDrops((d) => d.filter((k) => k.key !== key)), 800);
    if (id === 'flour' || id === 'sugar' || id === 'cocoa' || id === 'matcha') {
      sfx('whoosh');
      setPuffs((p) => [...p, key]);
      window.setTimeout(() => setPuffs((p) => p.filter((k) => k !== key)), 900);
      if (id === 'flour' && !sneezed.current) { sneezed.current = true; window.setTimeout(() => say('flour', L.yumori.flour, 2400), 350); }
    } else sfx(id === 'milk' || id === 'honey' ? 'pour' : 'drop');
  };
  const crack = () => {
    if (egg === 1) { sfx('crunch'); setEgg(2); setNote(L.bowl.crackAgain); return; }
    sfx('crunch');
    window.setTimeout(() => sfx('drop'), 150);
    setEgg(0);
    setNote('');
    setCounts((c) => ({ ...c, egg: (c.egg ?? 0) + 1 }));
    if ((counts.egg ?? 0) === 0) say('look', L.yumori.egg, 1200);
    const key = ++dropKey.current;
    setDrops((d) => [...d, { key, id: 'yolk', x: 150 }]);
    window.setTimeout(() => setDrops((d) => d.filter((k) => k.key !== key)), 800);
  };
  const baseReady = Object.keys(BASE).every((k) => (counts[k] ?? 0) > 0) && !egg;
  const bowlScore = () => {
    let s = 1;
    for (const [k, n] of Object.entries(BASE)) s -= Math.abs((counts[k] ?? 0) - n) * 0.12;
    return clamp(s, 0.3);
  };

  /* ── mix ── */
  const turns = MIX_TURNS - (upgrades.includes('mixer') ? 1 : 0);
  const mixMove = (e: React.PointerEvent) => {
    if (stage !== 'mix' || mixP >= 1) return;
    const p = sceneXY(e, stageRef.current);
    setSpoon(p);
    const a = Math.atan2(p.y - 105, p.x - 150);
    const now = performance.now();
    const m = mixRef.current;
    if (!m) { mixRef.current = { a, t: now, v: 0, lastSplash: 0 }; return; }
    let da = a - m.a;
    if (da > Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    const dt = Math.max(0.008, (now - m.t) / 1000);
    const v = m.v * 0.7 + (Math.abs(da) / dt) * 0.3;
    m.a = a;
    m.t = now;
    m.v = v;
    setSpeed(v);
    setAngle((x) => x + da);
    if (v > 15) {
      if (now - m.lastSplash > 700) {
        m.lastSplash = now;
        setSplashes((s) => s + 1);
        setSplashFx(now);
        sfx('pop');
        say('oops', L.yumori.splash, 1400);
      }
      return;
    }
    if (v > 2) {
      setMixP((x) => {
        const n = Math.min(1, x + Math.abs(da) / (Math.PI * 2 * turns));
        if (Math.floor(n * 8) > Math.floor(x * 8)) sfx('bubble', { pitch: 0.9 + n * 0.3 });
        return n;
      });
    }
  };
  const stirKey = () => {
    keyStirred.current = true;
    sfx('bubble');
    setAngle((a) => a + Math.PI / 2);
    setMixP((x) => Math.min(1, x + 1 / (turns * 4)));
  };
  useEffect(() => {
    if (stage === 'mix' && mixP === 0) say('stir', L.yumori.mix, 1600);
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (stage !== 'mix' || mixP < 1) return;
    sfx('correct');
    const id = window.setTimeout(() => go('mold'), 700);
    return () => window.clearTimeout(id);
  }, [mixP, stage]); // eslint-disable-line react-hooks/exhaustive-deps
  const mixScore = () => (keyStirred.current && splashes === 0 ? 0.85 : clamp(1 - splashes * 0.12, 0.4));
  // the speed needle settles when the finger rests
  useEffect(() => {
    if (stage !== 'mix') return;
    const id = window.setInterval(() => {
      const m = mixRef.current;
      if (m && performance.now() - m.t > 120) { m.v *= 0.6; setSpeed(m.v); }
    }, 120);
    return () => window.clearInterval(id);
  }, [stage]);

  /* ── tin ── */
  useEffect(() => {
    if (!pouring) return;
    let raf = 0;
    let last = performance.now();
    let tick = 0;
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setTin((l) => {
        const n = l + dt * 0.3;
        if (n >= 1) { setPouring(false); setSpilled(true); sfx('wobble'); return 1; }
        return n;
      });
      tick += dt;
      if (tick > 0.45) { tick = 0; sfx('pour', { pitch: 0.9 }); }
      raf = requestAnimationFrame(loop);
    };
    sfx('pour');
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [pouring, sfx]);
  const finishTin = () => {
    if (tin < 0.15) return;
    setPouring(false);
    const dist = Math.abs(tin - TIN_TARGET);
    tinScore.current = spilled ? 0.35 : dist <= 0.07 ? 1 : clamp(1 - (dist - 0.07) * 2.5, 0.4);
    sfx(tinScore.current >= 0.85 ? 'correct' : 'select');
    window.setTimeout(() => go('oven'), 500);
  };
  useEffect(() => {
    if (spilled) setNote(L.mold.spill);
  }, [spilled, L]);

  /* ── oven ── */
  useEffect(() => {
    if (baking !== 'on') return;
    let raf = 0;
    let last = performance.now();
    const rate = 0.085 * Math.pow(temp / 170, 2.2) * (upgrades.includes('oven') ? 0.92 : 1);
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setBakeTime((x) => x + dt);
      setBake((d) => {
        const n = d + dt * rate;
        if (n >= 1.05) { stopBake(n); return 1.05; }
        return n;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [baking]); // eslint-disable-line react-hooks/exhaustive-deps
  const zone = ZONE[temp] + (upgrades.includes('oven') ? 0.03 : 0);
  const inZone = Math.abs(bake - BAKE_CENTER) <= zone;
  useEffect(() => {
    if (baking === 'on' && inZone && !saidGolden.current) { saidGolden.current = true; sfx('sizzle'); say('cheer', L.yumori.golden, 1600); }
  }, [baking, inZone]); // eslint-disable-line react-hooks/exhaustive-deps
  function stopBake(d = bake) {
    setBaking('done');
    const dist = Math.abs(d - BAKE_CENTER);
    const z = d >= 1 ? 0.3 : dist <= zone ? 1 : clamp(1 - (dist - zone) * 2.2, 0.3);
    bakeScore.current = z * TEMP_SCORE[temp];
    sfx('open');
    if (d >= 1) say('oops', L.yumori.burnt, 2000);
    else if (z >= 0.9) { sfx('tada'); say('dance', L.yumori.golden, 1800); }
    window.setTimeout(() => go('cream'), reduce ? 400 : 1500);
  }
  const ovenState = bake >= 1 ? 'burnt' : bake > BAKE_CENTER + zone ? 'toasty' : inZone ? 'golden' : bake > BAKE_CENTER - zone - 0.12 ? 'almost' : 'raw';
  useEffect(() => {
    if (stage === 'oven' && baking === 'idle') say('look', L.yumori.oven, 1800);
  }, [stage]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── cream ── */
  const creamMove = (e: React.PointerEvent, down = false) => {
    if (stage !== 'cream') return;
    if (!down && e.buttons === 0 && e.pointerType === 'mouse') { setBag(sceneXY(e, stageRef.current)); return; }
    const p = sceneXY(e, stageRef.current);
    setBag(p);
    const r = onTop(p.x, p.y);
    if (r < 0.8) {
      const hit = CELLS.map((c, i) => [i, Math.hypot(c.x - p.x, (c.y - p.y) * 1.4)] as const).filter(([, d]) => d < 24).map(([i]) => i);
      if (hit.some((i) => !cells.includes(i))) {
        setCells((c) => [...new Set([...c, ...hit])]);
        const now = performance.now();
        if (now - lastRustle.current > 260) { lastRustle.current = now; sfx('rustle', { pitch: 1.2 }); }
      }
    } else if (r < 1.2) {
      const i = SWIRLS.findIndex((s) => Math.hypot(s.x - p.x, s.y - p.y) < 16);
      if (i >= 0 && !swirls.includes(i)) {
        setSwirls((s) => [...s, i]);
        sfx('pop', { pitch: 1 + swirls.length * 0.05 });
        if (!tasted.current) { tasted.current = true; say('taste', L.yumori.taste, 2000); }
      }
    }
  };
  const cover = cells.length / CELLS.length;
  const creamReady = cover >= 0.4 || swirls.length >= 4;
  const creamScore = () => clamp(0.55 * Math.min(1, cover / 0.9) + 0.45 * Math.min(1, swirls.length / 8), 0.2);

  /* ── decorate ── */
  const addTopping = (id: string, at: { x: number; y: number } | null) => {
    if (tops.length >= MAX_TOPPINGS) { sfx('wrong'); setNote(L.decorate.full); return; }
    let p = at;
    if (!p) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.7;
      p = { x: TOP.cx + Math.cos(a) * TOP.rx * r, y: TOP.cy + Math.sin(a) * TOP.ry * r };
    }
    if (onTop(p.x, p.y) > 1.05) { sfx('wrong'); return; }
    setNote('');
    sfx('place', { pitch: 0.9 + Math.random() * 0.3 });
    setTops((t0) => [...t0, { key: ++dropKey.current, id, x: p!.x, y: p!.y }]);
    if (tops.length === 2) say('cheer', L.yumori.deco, 1400);
  };
  const decorScore = () => {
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
    const ings = [
      ...Object.entries(BASE).map(([k]) => k),
      ...EXTRA_BASE.filter((k) => counts[k]),
      ...flavors,
      CREAMS[cream].ing,
      ...tops.map((x) => x.id).filter((x) => x !== 'sprinkles'),
    ];
    const tasteIngs = [...flavors, CREAMS[cream].ing, ...tops.map((x) => x.id)];
    const h = harmony([...flavors, ...(cells.length || swirls.length ? [CREAMS[cream].ing] : []), ...tops.map((x) => x.id)]);
    // garnishes (mint) and plain vanilla don't name a cake unless they are all there is
    const named = flavorIngs(tasteIngs);
    const strong = named.filter((f) => !GARNISH.includes(f));
    const fl = strong.length ? strong : named;
    const special = findSpecial('cake', tasteIngs);
    const key = special ? `special:${special.id}` : comboKey('cake', tasteIngs);
    const wants = recipe?.wants ?? [];
    const matchesOrder = mode === 'free' || wants.every((w) => tasteIngs.includes(w));
    const baking = 0.3 * tinScore.current + 0.7 * bakeScore.current;
    let q = 0.12 * bowlScore() + 0.16 * mixScore() + 0.24 * baking + 0.16 * creamScore() + 0.16 * decorScore() + 0.16 * h.score;
    if (!matchesOrder) q *= 0.8;
    q = clamp(q);
    const isNew = !store.cafe.discoveries[key] && (special || fl.length > 0);
    const bonus = isNew ? (special ? 15 : 3) : 0;
    const creation: Creation = {
      id: `c${Date.now().toString(36)}`,
      kind: 'cake',
      special: special?.id,
      flavors: fl,
      ings: [...new Set(ings)],
      sponge,
      cream: creamColor,
      creamCover: cover,
      swirls: swirls.length,
      toppings: tops.map(({ id, x, y }) => ({ id, x: Math.round(x), y: Math.round(y) })),
      quality: q,
      at: Date.now(),
      recipe: recipe?.id,
    };
    const o: CakeOutcome = { quality: q, creation, key, special: special?.id, newDiscovery: !!isNew, newSpecial: !!(isNew && special), harmony: h, matchesOrder, bonus };
    if (isNew) store.discover(key, bonus);
    setOutcome(o);
    go('result');
    sfx('tada');
    window.setTimeout(() => {
      if (o.newSpecial) { sfx('unlock'); say('dance', L.yumori.discovery, 2600); }
      else if (h.clash.length) say('look', L.yumori.weird, 2200);
      else if (q >= 0.92) say('dance', L.yumori.perfect, 2400);
      else say('cheer', L.yumori.deco, 1600);
    }, 500);
  };

  const name = (c: Creation) => cakeName(t, c);
  const stageIx = STAGES.indexOf(stage);

  /* ───────────── render ───────────── */
  return (
    <div className="bench" role="dialog" aria-label={L.stages[stage]}>
      <div className="bench-head">
        <ol className="bench-steps">
          {STAGES.map((s, i) => (
            <li key={s} className={i < stageIx || stage === 'result' ? 'done' : i === stageIx ? 'now' : ''}>{L.stages[s]}</li>
          ))}
        </ol>
        <div className="bench-chef">
          <CafeChef act={chef.act} line={chef.line} size={58} />
        </div>
      </div>

      {stage !== 'result' && (
        <div
          className={`bench-stage stage-${stage}`}
          ref={stageRef}
          onPointerDown={(e) => {
            if (stage === 'mix') { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); mixRef.current = null; mixMove(e); }
            if (stage === 'cream') { (e.target as HTMLElement).setPointerCapture?.(e.pointerId); creamMove(e, true); }
          }}
          onPointerMove={(e) => {
            if (stage === 'mix' && e.buttons) mixMove(e);
            if (stage === 'cream') creamMove(e);
            if (stage === 'decorate' && moving.current) {
              const p = sceneXY(e, stageRef.current);
              const m = moving.current;
              setTops((ts) => ts.map((x) => (x.key === m.key ? { ...x, x: p.x - m.dx, y: p.y - m.dy } : x)));
            }
          }}
          onPointerUp={() => {
            if (stage === 'mix') { mixRef.current = null; setSpoon(null); }
            if (stage === 'decorate' && moving.current) {
              const k = moving.current.key;
              moving.current = null;
              setTops((ts) => {
                const it = ts.find((x) => x.key === k);
                if (it && onTop(it.x, it.y) > 1.25) { sfx('remove'); return ts.filter((x) => x.key !== k); }
                sfx('place');
                return ts.map((x) => (x.key === k ? { ...x, x: clamp(x.x, TOP.cx - TOP.rx, TOP.cx + TOP.rx), y: clamp(x.y, TOP.cy - TOP.ry, TOP.cy + TOP.ry) } : x));
              });
            }
          }}
          onPointerLeave={() => stage === 'cream' && setBag(null)}
        >
          {stage === 'bowl' && (
            <>
              <BowlFront level={bowlLevel} color={batter} />
              <AnimatePresence>
                {drops.map((d) => (
                  <motion.span
                    key={d.key}
                    className="bench-drop"
                    style={{ left: `${(d.x / W) * 100}%` }}
                    initial={{ top: '0%', opacity: 1, rotate: -20, scale: 1 }}
                    animate={{ top: '46%', opacity: [1, 1, 0], rotate: 20, scale: 0.7 }}
                    transition={{ duration: reduce ? 0.2 : 0.7, ease: 'easeIn' }}
                  >
                    {d.id === 'yolk' ? <span className="bench-yolk" /> : <IngIcon id={d.id} size="100%" />}
                  </motion.span>
                ))}
              </AnimatePresence>
              {puffs.map((k) => (
                <span key={k} className="bench-puff" aria-hidden>{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ ['--i' as string]: i }} />)}</span>
              ))}
              {egg > 0 && (
                <motion.button className={`bench-egg ${egg === 2 ? 'cracked' : ''}`} onClick={crack} aria-label={L.bowl.crack} initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                  <IngIcon id="egg" size="100%" />
                  {egg === 2 && <svg className="bench-crack" viewBox="0 0 40 40" aria-hidden><path d="M6 20 L13 16 L18 23 L24 15 L30 22 L35 18" fill="none" stroke="#6b4a5a" strokeWidth={2.5} strokeLinejoin="round" /></svg>}
                </motion.button>
              )}
            </>
          )}

          {stage === 'mix' && (
            <>
              <BowlTop color={batter} angle={angle} lumps={1 - mixP} progress={mixP} />
              {spoon && <span className="bench-spoon" style={{ left: `${(spoon.x / W) * 100}%`, top: `${(spoon.y / H) * 100}%` }} aria-hidden />}
              <AnimatePresence>
                {splashFx > 0 && (
                  <motion.span key={splashFx} className="bench-splash" initial={{ opacity: 1, scale: 0.6 }} animate={{ opacity: 0, scale: 1.4 }} transition={{ duration: 0.6 }} aria-hidden>
                    {Array.from({ length: 6 }, (_, i) => <i key={i} style={{ ['--i' as string]: i, background: batter }} />)}
                  </motion.span>
                )}
              </AnimatePresence>
            </>
          )}

          {stage === 'mold' && <MoldPour level={tin} pouring={pouring} color={batter} target={TIN_TARGET} />}

          {stage === 'oven' && (
            <>
              <OvenView temp={temp} d={bake} running={baking === 'on'} batter={batter} />
              {baking === 'done' && !reduce && <span className="bench-steam" aria-hidden><i /><i /><i /></span>}
            </>
          )}

          {(stage === 'cream' || stage === 'decorate') && (
            <>
              <CakeSvg look={{ sponge, cream: creamColor, cells, swirls, toppings: [] }} showSlots={stage === 'cream'} />
              {tops.map((p) => (
                <motion.span
                  key={p.key}
                  className="bench-topping"
                  style={{ left: `${(p.x / W) * 100}%`, top: `${(p.y / H) * 100}%` }}
                  initial={reduce ? false : { scale: 0, y: -20 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 16 }}
                  onPointerDown={(e) => {
                    if (stage !== 'decorate') return;
                    e.stopPropagation();
                    stageRef.current?.setPointerCapture(e.pointerId);
                    const q = sceneXY(e, stageRef.current);
                    moving.current = { key: p.key, dx: q.x - p.x, dy: q.y - p.y };
                    sfx('pickup');
                  }}
                >
                  <Topping id={p.id} />
                </motion.span>
              ))}
              {stage === 'cream' && bag && <span className="bench-bag" style={{ left: `${(bag.x / W) * 100}%`, top: `${(bag.y / H) * 100}%`, ['--cream' as string]: creamColor }} aria-hidden />}
            </>
          )}
        </div>
      )}

      {/* controls under the stage */}
      <div className="bench-controls">
        {stage === 'bowl' && (
          <>
            <p className="cook-hint">{L.bowl.hint}</p>
            <div className="bench-checklist">
              {Object.entries(BASE).map(([k, n]) => {
                const have = counts[k] ?? 0;
                return (
                  <span key={k} className={have === n ? 'ok' : have > n ? 'over' : ''}>
                    {t.cafe2.ing[k]} {have}/{n}
                  </span>
                );
              })}
            </div>
            <small className="bench-label">{L.bowl.base}</small>
            <Tray items={[...Object.keys(BASE), ...EXTRA_BASE]} onDrop={addToBowl} target={stageRef} label={L.bowl.base} />
            <small className="bench-label">{L.bowl.flavor}</small>
            <Tray items={BATTER_FLAVORS} onDrop={addToBowl} target={stageRef} label={L.bowl.flavor} mark={(id) => flavors.includes(id) && <b className="bench-check">✓</b>} />
            <button className="btn btn-primary" disabled={!baseReady} onClick={() => { sfx('confirm'); go('mix'); }}>{L.bowl.next} ▸</button>
            {!baseReady && !egg && <small className="muted-text center">{L.bowl.missing}</small>}
          </>
        )}

        {stage === 'mix' && (
          <>
            <p className="cook-hint">{L.mix.hint}</p>
            <div className="bench-meter" aria-label={speed > 15 ? L.mix.fast : speed > 2 ? L.mix.good : L.mix.slow}>
              <span className="zone-slow" /><span className="zone-good" /><span className="zone-fast" />
              <i style={{ left: `${clamp(speed / 20) * 100}%` }} />
            </div>
            <div className="bench-row">
              <small className="muted-text">{speed > 15 ? L.mix.fast : speed > 2 ? L.mix.good : L.mix.slow}</small>
              <small className="muted-text">{L.mix.lumps}: {Math.round((1 - mixP) * 100)}%</small>
            </div>
            <div className="cook-progress"><span style={{ width: `${mixP * 100}%` }} /></div>
            <button className="btn btn-ghost" onClick={stirKey}>🥄 {L.mix.stir}</button>
          </>
        )}

        {stage === 'mold' && (
          <>
            <p className="cook-hint">{L.mold.hint}</p>
            <div className="bench-row">
              <button
                className="btn btn-primary grow"
                disabled={spilled || tin >= 1}
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setPouring(true); }}
                onPointerUp={() => setPouring(false)}
                onPointerCancel={() => setPouring(false)}
                onKeyDown={(e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); setPouring(true); } }}
                onKeyUp={(e) => { if (e.key === ' ' || e.key === 'Enter') setPouring(false); }}
              >
                {L.mold.hold}
              </button>
              <button className="btn" disabled={tin < 0.15 || pouring} onClick={finishTin}>{L.mold.enough}</button>
            </div>
          </>
        )}

        {stage === 'oven' && (
          <>
            <p className="cook-hint">{baking === 'idle' ? L.oven.hint : L.oven.state[ovenState]}</p>
            <label className="bench-temp">
              <span>{L.oven.temp}: <b>{temp}°C</b> · <small>{L.oven.tempNote[temp]}</small></span>
              <input type="range" min={150} max={200} step={10} value={temp} disabled={baking !== 'idle'} onChange={(e) => { setTemp(Number(e.target.value)); sfx('switch'); }} />
            </label>
            {baking !== 'idle' && (
              <div className="bench-bake">
                <div className="bench-bakebar">
                  <span className="zone" style={{ left: `${(BAKE_CENTER - zone) * 95}%`, width: `${zone * 2 * 95}%` }} />
                  <i style={{ left: `${clamp(bake / 1.05) * 100}%` }} />
                </div>
                <small className="muted-text">{L.oven.time(Math.round(bakeTime))}</small>
              </div>
            )}
            {baking === 'idle' && <button className="btn btn-primary" onClick={() => { setBaking('on'); sfx('start'); }}>🔥 {L.oven.bake}</button>}
            {baking === 'on' && <button className={`btn btn-primary ${inZone ? 'glowing' : ''}`} onClick={() => stopBake()}>{L.oven.open}</button>}
          </>
        )}

        {stage === 'cream' && (
          <>
            <p className="cook-hint">{L.cream.hint}</p>
            <div className="chip-row bench-creams" role="radiogroup">
              {Object.keys(CREAMS).map((c) => (
                <button key={c} role="radio" aria-checked={cream === c} className={`chip sm ${cream === c ? 'on' : ''}`} onClick={() => { setCream(c); sfx('select'); }}>
                  <span className="bench-dot" style={{ background: CREAMS[c].color }} /> {L.creams[c]}
                </button>
              ))}
            </div>
            <div className="bench-row">
              <small className="muted-text">{L.cream.spread}: {Math.round(cover * 100)}%</small>
              <small className="muted-text">{L.cream.swirls}: {swirls.length}/{SWIRLS.length}</small>
            </div>
            <button className="btn btn-primary" disabled={!creamReady} onClick={() => { sfx('confirm'); go('decorate'); }}>{creamReady ? L.cream.done : L.cream.spread} ▸</button>
          </>
        )}

        {stage === 'decorate' && (
          <>
            <p className="cook-hint">{L.decorate.hint}</p>
            <Tray items={TOPPINGS} onDrop={addTopping} target={stageRef} label={t.cafe2.cook.stepNames.top} />
            <div className="bench-row">
              <small className="muted-text">{L.decorate.count(tops.length)}</small>
              <button className="btn btn-primary" onClick={finish}>{L.decorate.finish} ✨</button>
            </div>
          </>
        )}

        {stage === 'result' && outcome && (
          <div className="bench-result">
            <CakeView look={{ sponge: outcome.creation.sponge, cream: outcome.creation.cream, cells: outcome.creation.creamCover, swirls: outcome.creation.swirls, toppings: outcome.creation.toppings }} className="big" />
            <h3 className="bench-name">{name(outcome.creation)}</h3>
            <div className="bench-tags">
              <span className={`bench-q q-${qualityLabel(outcome.quality)}`}>{L.result.quality[qualityLabel(outcome.quality)]}</span>
              {outcome.newSpecial && <motion.span className="bench-q q-discovery" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.4, type: 'spring' }}>✨ {L.result.discovery}</motion.span>}
              {outcome.newDiscovery && !outcome.newSpecial && <span className="bench-q q-new">{L.result.newCombo}</span>}
            </div>
            {outcome.bonus > 0 && <p className="coin-text center">{L.result.bonus(outcome.bonus)}</p>}
            {!outcome.matchesOrder && <p className="c2-note">{L.result.notOrder}</p>}
            <p className="muted-text center">{L.result.harmonyNote[outcome.harmony.clash.length ? 'clash' : outcome.harmony.good.length >= 2 ? 'great' : 'ok']}</p>
            <ul className="bench-scores">
              {(
                [
                  ['bowl', bowlScore()],
                  ['mix', mixScore()],
                  ['bake', 0.3 * tinScore.current + 0.7 * bakeScore.current],
                  ['cream', creamScore()],
                  ['decor', decorScore()],
                  ['harmony', outcome.harmony.score],
                ] as const
              ).map(([k, v]) => (
                <li key={k}>
                  <small>{L.result.scores[k]}</small>
                  <span className="bar"><motion.i initial={{ width: 0 }} animate={{ width: `${v * 100}%` }} transition={{ duration: 0.6, delay: 0.1 }} /></span>
                </li>
              ))}
            </ul>
            <small className="bench-label">{L.result.used}</small>
            <div className="bench-used">
              {outcome.creation.ings.map((i) => <span key={i} title={t.cafe2.ing[i]}><IngIcon id={i} size={26} /></span>)}
            </div>
            <div className="bench-row wrap">
              <button className="btn" disabled={saved} onClick={() => { store.saveCreation(outcome.creation); setSaved(true); sfx('confirm'); }}>{saved ? `✓ ${L.result.saved}` : `💾 ${L.result.save}`}</button>
              {mode === 'order' ? (
                <button className="btn btn-primary" onClick={() => onFinish(outcome)}>{L.result.serve} ▸</button>
              ) : (
                <button className="btn btn-primary" onClick={() => onFinish(outcome)}>{L.result.done}</button>
              )}
            </div>
          </div>
        )}
        {note && <p className="c2-note" role="status">{note}</p>}
        {onCancel && stage !== 'result' && <button className="cook-cancel" onClick={onCancel}>{L.cancel}</button>}
      </div>
    </div>
  );
}

/** the name of a creation, in the player's language */
export function cakeName(t: ReturnType<typeof useApp>['t'], c: Creation) {
  if (c.special) return t.lab.specials[c.special] ?? c.special;
  if (c.recipe === 'strawberryShortcake' && c.flavors.every((f) => f === 'strawberry')) return t.cafe2.recipes.strawberryShortcake?.[0] ?? 'Shortcake';
  const parts = c.flavors.slice(0, 2).map((f) => t.cafe2.ing[f] ?? f);
  return t.lab.comboName(parts, c.recipe === 'strawberryShortcake' ? t.lab.base.shortcake : t.lab.base.cake);
}
