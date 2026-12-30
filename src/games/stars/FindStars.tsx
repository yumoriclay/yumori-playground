import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import { formatTime, useTimer } from '../../hooks/useTimer';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import StarRow from '../../components/StarRow';
import Yumori from '../../components/Yumori';
import Modal from '../../components/Modal';
import { KIND, ANIMAL, nudge } from '../../components/alive';
import { Art, ArtIcon, STAR_PATH } from '../../assets/art/art';
import { buzz } from '../../services/buzz';
import { ConstellationIcon, SKY } from './constellations';
import SkyTrace from './SkyTrace';
import { IconBulb, IconLock, IconStar } from '../../components/Icons';
import { H, MAX_HINTS, Place, SCENES, W, hintRating, type HiddenStar, type Placement, type Scene } from './scenes';
import './stars.css';

type Mode = 'day' | 'twilight';

function SceneSelect({ mode, setMode, onPick }: { mode: Mode; setMode: (m: Mode) => void; onPick: (i: number) => void }) {
  const { t, progress, sfx } = useApp();
  const anyDone = SCENES.some((s) => progress.stars.scenes[s.id]?.done);
  const tw = progress.stars.twilight ?? {};
  const sky = progress.stars.sky ?? [];
  const [book, setBook] = useState(false);
  return (
    <div className="scene-select">
      <div className="segmented wide stars-mode" role="radiogroup" aria-label={t.stars.modeLabel}>
        {(['day', 'twilight'] as Mode[]).map((m) => {
          const locked = m === 'twilight' && !anyDone;
          return (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              className={`${mode === m ? "on" : ""} ${locked ? "locked" : ""}`}
              onClick={() => {
                if (locked) { sfx('wrong'); return; }
                sfx('switch');
                setMode(m);
              }}
            >
              {m === 'day' ? `☀ ${t.stars.modeDay}` : `☾ ${t.stars.modeTwilight}`}
            </button>
          );
        })}
      </div>
      <p className="hint-text">{mode === 'twilight' ? t.stars.twilightHow : anyDone ? t.stars.howTo : `${t.stars.howTo} ${t.stars.twilightTease}`}</p>
      <button className="sky-book-btn" onClick={() => { sfx('open'); setBook(true); }}>
        <span className="sky-book-icon"><ConstellationIcon c={SKY[0]} got size={54} /></span>
        <span><strong>{t.stars.sky.book}</strong><small>{t.stars.sky.count(sky.length, SKY.length)}</small></span>
        <b aria-hidden="true">▸</b>
      </button>
      <Modal open={book} labelledBy="sky-book-title" className="sky-book" onClose={() => setBook(false)}>
        <button className="sky-book-x" aria-label={t.stars.sky.close} onClick={() => { sfx('tap'); setBook(false); }}>✕</button>
        <h2 id="sky-book-title">{t.stars.sky.book}</h2>
        <p>{t.stars.sky.bookHint}</p>
        <div className="sky-book-grid">
          {SKY.map((c) => {
            const got = sky.includes(c.id);
            const [scene, when] = c.id.split(':');
            return (
              <div key={c.id} className={got ? 'got' : ''}>
                <ConstellationIcon c={c} got={got} size={104} />
                <strong>{got ? t.stars.sky.names[c.id] : '? ? ?'}</strong>
                <small>{when === 'day' ? '☀' : '☾'} {t.stars.scenes[scene as Scene['id']]}</small>
              </div>
            );
          })}
        </div>
      </Modal>
      <div className="scene-grid">
        {SCENES.map((s, i) => {
          const rec = progress.stars.scenes[s.id];
          const unlocked =
            mode === 'twilight' ? !!rec?.done : i === 0 || !!progress.stars.scenes[SCENES[i - 1].id]?.done;
          const time = mode === 'twilight' ? tw[s.id] : progress.stars.bestTime?.[s.id];
          return (
            <motion.button
              key={s.id}
              className={`scene-card ${unlocked ? '' : 'locked'} ${mode === 'twilight' ? 'twilight' : ''}`}
              disabled={!unlocked}
              onClick={() => onPick(i)}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              whileTap={unlocked ? { scale: 0.95 } : undefined}
              aria-label={`${t.stars.scenes[s.id]}${unlocked ? '' : ` — ${t.stars.locked}`}`}
            >
              <svg viewBox={`0 0 ${W} ${H}`} className="scene-thumb" aria-hidden="true">
                <s.bg />
                {s.back.map((p, k) => <Place key={k} p={p} />)}
                {mode === 'twilight' && <rect width={W} height={H} fill="#1c1640" opacity={0.6} />}
              </svg>
              <span className="scene-card-label">
                <strong>{t.stars.scenes[s.id]}</strong>
                {unlocked ? (
                  mode === 'twilight' ? (
                    <small>{time !== undefined ? `☾ ${formatTime(time)}` : `+2 ★ · ${t.explore.new}`}</small>
                  ) : rec?.done ? (
                    <span className="scene-rec">
                      <StarRow value={rec.best} size={14} animate={false} />
                      {time !== undefined && <small>{formatTime(time)}</small>}
                    </span>
                  ) : (
                    <small>{s.stars.length} ★</small>
                  )
                ) : (
                  <small className="lock-line"><IconLock size={14} /> {mode === 'twilight' ? t.stars.twilightLocked : t.collection.locked}</small>
                )}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

interface Burst { id: number; x: number; y: number; miss?: boolean }
interface Shoot { id: number; y: number; ltr: boolean }

/* ---- pop-up book: layers at different depths, and stars that hide inside things ---- */
const HIDERS = new Set('bush treeRound treeSakura pine mushroomHouse mushroom mushroomLav sunflower cloud stoneLantern cupcake teacup honey milk pudding torii yumoriMini bunny frog'.split(' '));
type Spot = HiddenStar & { inside?: string; /** middle of the thing it hides in */ mid?: number };

/** two stars move into things you can touch; different every time you play */
function hideStars(scene: Scene, count: number): Spot[] {
  const spots: Spot[] = scene.stars.map((s) => ({ ...s }));
  const shuffle = <T,>(l: T[]) => l.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const movers = shuffle(spots.map((_, i) => i)).slice(0, count);
  const stay = spots.filter((_, i) => !movers.includes(i));
  const things = [...scene.back.map((p, i) => ({ p, k: `b${i}` })), ...scene.front.map((p, i) => ({ p, k: `f${i}` }))];
  // reachable: inside the page, its middle not under a star or under something in front
  const free = shuffle(things.filter(({ p, k }) => HIDERS.has(p.art) && p.x > 34 && p.x < W - 34 && p.y > 44 && p.y < H - 34
    && stay.every((s) => Math.hypot(s.x - p.x, s.y - p.y) > 36)
    && things.slice(things.findIndex((x) => x.k === k) + 1).every((o) => Math.hypot(o.p.x - p.x, o.p.y - p.y) > 26 + 18 * (o.p.s ?? 1))));
  movers.forEach((i, m) => {
    const h = free[m];
    if (h) spots[i] = { x: h.p.x, y: Math.max(26, h.p.y - 30 * (h.p.s ?? 1)), r: 12, inside: h.k, mid: h.p.y };
  });
  return spots;
}

function Thing({ p, k, order, depth, calm, onTouch }: { p: Placement; k: string; order: number; depth: number; calm: boolean; onTouch: (k: string, art: string, el: Element) => void }) {
  return (
    <g data-depth={depth}>
      <g transform={`translate(${p.x} ${p.y}) rotate(${p.rot ?? 0}) scale(${(p.flip ? -1 : 1) * (p.s ?? 1)} ${p.s ?? 1})`} opacity={p.o ?? 1}>
        <g className={calm ? '' : 'popup'} style={{ animationDelay: `${0.12 + order * 0.045}s` }}>
          <g className="lp-tap" data-thing={k} onPointerDown={(e) => onTouch(k, p.art, e.currentTarget)}>
            <g className={`lp-${KIND[p.art] ?? 'still'}`} style={{ '--w': `${-(order * 0.83) % 5}s` } as CSSProperties}><Art id={p.art} /></g>
          </g>
        </g>
      </g>
    </g>
  );
}

const LIGHT_R = 74;
const QUICK_MS = 2600;
const MAX_SHOOTING = 2;

function Play({ scene, twilight, onExit, onNext }: { scene: Scene; twilight: boolean; onExit: () => void; onNext: (() => void) | null }) {
  const { t, sfx, voice, update, awardStars, track, claimReward, progress } = useApp();
  const calm = !!useReducedMotion();
  const [spots] = useState(() => hideStars(scene, 2));
  const [ending, setEnding] = useState(false);
  const [bubble, setBubble] = useState<string | null>(t.stars.shyTip);
  const result = useRef<null | { rating: number; time: number; newBest: boolean; caught: number; twBonus: boolean; quick: number; sky: boolean }>(null);
  const cst = SKY.find((c) => c.id === `${scene.id}:${twilight ? 'twilight' : 'day'}`)!;
  const [found, setFound] = useState<number[]>([]);
  const [hints, setHints] = useState(0);
  const [hinted, setHinted] = useState<number | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [won, setWon] = useState<null | { rating: number; time: number; newBest: boolean; caught: number; twBonus: boolean; quick: number; sky: boolean }>(null);
  const [light, setLight] = useState({ x: W / 2, y: H / 2 });
  const [shoot, setShoot] = useState<Shoot | null>(null);
  const [caught, setCaught] = useState(0);
  const [quickPop, setQuickPop] = useState<{ k: number; n: number } | null>(null);
  const [seconds] = useTimer(!ending && won === null);
  const svgRef = useRef<SVGSVGElement>(null);
  const bid = useRef(0);
  const lastFind = useRef(0);
  const chain = useRef(0);
  const bestChain = useRef(0);
  const caughtRef = useRef(0);
  const total = scene.stars.length;
  const left = total - found.length;

  useEffect(() => {
    if (hinted === null) return;
    const id = window.setTimeout(() => setHinted(null), 2600);
    return () => window.clearTimeout(id);
  }, [hinted]);

  useEffect(() => {
    if (!quickPop) return;
    const id = window.setTimeout(() => setQuickPop(null), 1100);
    return () => window.clearTimeout(id);
  }, [quickPop]);

  // shooting stars: a wish flies across the sky now and then
  useEffect(() => {
    if (won !== null || ending || caught >= MAX_SHOOTING) return;
    let alive = true;
    let hide = 0;
    const show = window.setTimeout(() => {
      if (!alive) return;
      setShoot({ id: Date.now(), y: 50 + Math.random() * 120, ltr: Math.random() < 0.5 });
      sfx('twinkle');
      hide = window.setTimeout(() => alive && setShoot(null), 2300);
    }, 7000 + Math.random() * 6000);
    return () => {
      alive = false;
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
    // re-arm after each flight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won, ending, caught, shoot === null]);

  useEffect(() => {
    if (!bubble) return;
    const id = window.setTimeout(() => setBubble(null), 5200);
    return () => window.clearTimeout(id);
  }, [bubble]);

  // the page has depth: near things slide more than far ones
  const lean = useRef({ x: 0, y: 0, tx: 0, ty: 0, touched: 0 });
  useEffect(() => {
    if (calm || ending) return;
    const layers = [...(svgRef.current?.querySelectorAll<SVGGElement>('[data-depth]') ?? [])];
    const l = lean.current;
    let raf = 0;
    const step = (now: number) => {
      if (now - l.touched > 1600) { l.tx = Math.sin(now / 2600) * 0.4; l.ty = Math.cos(now / 3400) * 0.25; }
      l.x += (l.tx - l.x) * 0.07;
      l.y += (l.ty - l.y) * 0.07;
      for (const g of layers) {
        const d = Number(g.dataset.depth);
        g.style.transform = `translate(${(-l.x * 15 * d).toFixed(2)}px, ${(-l.y * 8 * d).toFixed(2)}px)`;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [calm, ending, found.length]);

  // things with a star inside cannot keep still
  const left0 = spots.filter((q, i) => q.inside && !found.includes(i)).map((q) => q.inside!).join(',');
  useEffect(() => {
    if (!left0 || ending) return;
    const keys = left0.split(',');
    let i = 0;
    const id = window.setInterval(() => {
      const el = svgRef.current?.querySelector(`[data-thing="${keys[i++ % keys.length]}"]`);
      el?.animate(calm ? [{ opacity: 1 }, { opacity: 0.6 }, { opacity: 1 }] : [{ transform: 'none' }, { transform: 'rotate(-5deg) scale(1.05,.95)' }, { transform: 'rotate(5deg) scale(.97,1.05)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' });
    }, 2100);
    return () => window.clearInterval(id);
  }, [left0, ending, calm]);

  const toScene = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    const m = svg?.getScreenCTM();
    if (!m) return null;
    return new DOMPoint(clientX, clientY).matrixTransform(m.inverse());
  };

  const addBurst = (x: number, y: number, miss = false) => {
    const id = bid.current++;
    setBursts((b) => [...b.slice(-6), { id, x, y, miss }]);
    window.setTimeout(() => setBursts((b) => b.filter((q) => q.id !== id)), 900);
  };

  const tapStar = (i: number) => {
    if (found.includes(i) || won !== null || ending) return;
    const s = spots[i];
    sfx('star');
    window.setTimeout(() => sfx('sparkle'), 90);
    addBurst(s.x, s.y);
    track('findStar');
    if (hinted === i) setHinted(null);
    // quick eye: stars found in a quick row
    const now = performance.now();
    chain.current = now - lastFind.current < QUICK_MS ? chain.current + 1 : 1;
    lastFind.current = now;
    bestChain.current = Math.max(bestChain.current, chain.current);
    if (chain.current >= 2) {
      setQuickPop({ k: now, n: chain.current });
      window.setTimeout(() => sfx('combo'), 140);
    }
    const next = [...found, i];
    setFound(next);
    if (next.length === total) {
      const rating = hintRating(hints);
      const time = seconds;
      const prevBest = twilight ? progress.stars.twilight?.[scene.id] : progress.stars.bestTime?.[scene.id];
      const newBest = prevBest === undefined || time < prevBest;
      const got = caughtRef.current;
      update((p) => {
        const prev = p.stars.scenes[scene.id];
        const keep = (rec: Record<string, number> | undefined) => {
          const r = rec ?? {};
          return r[scene.id] === undefined || time < r[scene.id] ? { ...r, [scene.id]: time } : r;
        };
        return {
          ...p,
          stars: {
            ...p.stars,
            scenes: { ...p.stars.scenes, [scene.id]: { done: true, best: Math.max(rating, prev?.best ?? 0) } },
            bestTime: twilight ? p.stars.bestTime ?? {} : keep(p.stars.bestTime),
            twilight: twilight ? keep(p.stars.twilight) : p.stars.twilight ?? {},
            shooting: (p.stars.shooting ?? 0) + got,
          },
        };
      });
      awardStars(rating + got);
      const twBonus = twilight ? claimReward(`twilight:${scene.id}`, 2) : false;
      const sky = claimReward(`sky:${cst.id}`, 1);
      update((p) => ((p.stars.sky ?? []).includes(cst.id) ? p : { ...p, stars: { ...p.stars, sky: [...(p.stars.sky ?? []), cst.id] } }));
      result.current = { rating, time, newBest, caught: got, twBonus, quick: bestChain.current, sky };
      setShoot(null);
      window.setTimeout(() => setEnding(true), 900);
    }
  };

  /** everything on the page answers a touch, and some things were hiding a star */
  const onThing = (k: string, art: string, el: Element) => {
    if (won !== null || ending) return;
    if (!calm) nudge(el, art);
    const i = spots.findIndex((q) => q.inside === k);
    if (i >= 0 && !found.includes(i)) {
      setBubble(t.stars.shyFound);
      buzz(20);
      tapStar(i);
      return;
    }
    buzz(6);
    if (art === 'yumoriMini') voice('happy');
    else sfx(ANIMAL.has(art) ? 'boing' : 'pop', { pitch: 0.9 + Math.random() * 0.3 });
  };

  const leanTo = (x: number, y: number) => {
    const l = lean.current;
    l.tx = Math.max(-1, Math.min(1, (x / W) * 2 - 1));
    l.ty = Math.max(-1, Math.min(1, (y / H) * 2 - 1));
    l.touched = performance.now();
  };

  const onDown = (e: RPE<SVGSVGElement>) => {
    const pt = toScene(e.clientX, e.clientY);
    if (!pt) return;
    if (twilight) setLight({ x: pt.x, y: pt.y });
    leanTo(pt.x, pt.y);
    if ((e.target as Element).closest('.hit, [data-thing]')) return;
    addBurst(pt.x, pt.y, true);
    sfx('tap');
  };
  const onMove = (e: RPE<SVGSVGElement>) => {
    // mouse: follow the pointer; touch: follow while the finger is down
    if (e.pointerType !== 'mouse' && e.buttons === 0) return;
    const pt = toScene(e.clientX, e.clientY);
    if (!pt) return;
    leanTo(pt.x, pt.y);
    if (twilight) setLight({ x: pt.x, y: pt.y });
  };

  const catchShoot = (e: RPE<SVGGElement>) => {
    e.stopPropagation();
    if (!shoot || won !== null || ending) return;
    const pt = toScene(e.clientX, e.clientY);
    if (pt) addBurst(pt.x, pt.y);
    sfx('special');
    caughtRef.current += 1;
    setCaught((c) => c + 1);
    setShoot(null);
  };

  const useHint = () => {
    if (hints >= MAX_HINTS || won !== null || ending) return;
    const remaining = scene.stars.map((_, i) => i).filter((i) => !found.includes(i));
    if (!remaining.length) return;
    sfx('hint');
    setHints((h) => h + 1);
    const pick = remaining[Math.floor(Math.random() * remaining.length)];
    setHinted(pick);
    if (twilight) setLight({ x: spots[pick].x, y: spots[pick].mid ?? spots[pick].y });
  };

  return (
    <div className={`game-screen stars-game ${twilight ? 'is-twilight' : ''}`}>
      <GameHeader title={`${twilight ? '☾ ' : ''}${t.stars.scenes[scene.id]}`} onBack={onExit}>
        <span className="star-counter" aria-live="polite">
          {scene.stars.map((_, i) => (
            <motion.span key={i} className={i < found.length ? 'on' : ''} animate={i === found.length - 1 ? { scale: [1, 1.6, 1] } : {}}>
              <IconStar size={16} />
            </motion.span>
          ))}
        </span>
        <span className="stat"><b>{t.stars.remaining(left)}</b></span>
        <span className="stat"><small>{t.common.time}</small><b>{formatTime(seconds)}</b></span>
        <button className="btn btn-small btn-hint" onClick={useHint} disabled={hints >= MAX_HINTS || !left}>
          <IconBulb size={16} /> {hints >= MAX_HINTS ? t.stars.noHints : t.stars.hintsLeft(MAX_HINTS - hints)}
        </button>
      </GameHeader>

      <div className="scene-wrap">
        <motion.svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className={`scene-svg ${twilight ? 'twilight' : ''}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          role="img"
          aria-label={t.stars.scenes[scene.id]}
        >
          <defs>
            <radialGradient id="tw-light">
              <stop offset="0.55" stopColor="#000" />
              <stop offset="1" stopColor="#fff" />
            </radialGradient>
            <mask id="tw-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <rect width={W} height={H} fill="#fff" />
              <circle cx={light.x} cy={light.y} r={LIGHT_R} fill="url(#tw-light)" />
            </mask>
          </defs>
          <g data-depth={0.12}><g transform={`translate(${W / 2} ${H / 2}) scale(1.05) translate(${-W / 2} ${-H / 2})`}><scene.bg /></g></g>
          {scene.back.map((p, k) => <Thing key={`b${k}`} k={`b${k}`} p={p} order={k} depth={0.25 + (0.35 * k) / scene.back.length} calm={calm} onTouch={onThing} />)}
          <g data-depth={0.65}>{spots.map((s, i) => {
            if (s.inside) return null;
            const isFound = found.includes(i);
            return (
              <g key={`s${i}`} transform={`translate(${s.x} ${s.y}) rotate(${s.rot ?? 0})`}>
                <g className={`hidden-star ${isFound ? 'found' : ''}`} style={{ animationDelay: `${(i % 5) * 0.6}s` }}>
                  <path d={STAR_PATH} transform={`scale(${s.r / 30})`} fill={isFound ? '#ffd34d' : scene.starColor} stroke="#6b4a5a" strokeWidth={isFound ? 6 : 4} strokeLinejoin="round" />
                </g>
              </g>
            );
          })}</g>
          {scene.front.map((p, k) => <Thing key={`f${k}`} k={`f${k}`} p={p} order={scene.back.length + k} depth={0.8 + (0.3 * k) / scene.front.length} calm={calm} onTouch={onThing} />)}
          {/* twilight: everything is dark except the little lantern light */}
          {twilight && (
            <g pointerEvents="none">
              <rect width={W} height={H} fill="#140f33" opacity={0.94} mask="url(#tw-mask)" />
              <circle cx={light.x} cy={light.y} r={LIGHT_R} fill="none" stroke="#ffe9a8" strokeOpacity={0.35} strokeWidth={2} />
            </g>
          )}
          {/* found glow + hint rings drawn above everything */}
          <g data-depth={0.65}>
          {found.map((i) => {
            const s = spots[i];
            return (
              <g key={`g${i}`} transform={`translate(${s.x} ${s.y})`} className={s.inside ? 'found-glow hop' : 'found-glow'} pointerEvents="none">
                <circle r={s.r * 1.9} fill="#fff6b0" opacity={0.55} />
                <path d={STAR_PATH} transform={`scale(${(s.r * 1.25) / 30}) rotate(${s.rot ?? 0})`} fill="#ffd34d" stroke="#6b4a5a" strokeWidth={4} strokeLinejoin="round" />
              </g>
            );
          })}
          {hinted !== null && (
            <g transform={`translate(${spots[hinted].x} ${spots[hinted].mid ?? spots[hinted].y})`} pointerEvents="none">
              <circle r={28} className="hint-ring" />
              <circle r={28} className="hint-ring r2" />
            </g>
          )}
          {bursts.map((b) => (
            <g key={b.id} transform={`translate(${b.x} ${b.y})`} pointerEvents="none">
              {b.miss ? (
                <circle r={10} className="miss-ripple" />
              ) : (
                Array.from({ length: 8 }, (_, k) => (
                  <g key={k} transform={`rotate(${k * 45})`}>
                    <circle cx={0} cy={0} r={3.2} className="burst-dot" fill={k % 2 ? '#ff9fbd' : '#ffe27a'} />
                  </g>
                ))
              )}
            </g>
          ))}
          {/* generous invisible tap targets (44px+) */}
          {spots.map((s, i) =>
            found.includes(i) || s.inside ? null : (
              <circle
                key={`h${i}`}
                className="hit"
                cx={s.x}
                cy={s.y}
                r={Math.max(22, s.r * 2)}
                fill="transparent"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  if (twilight) {
                    const pt = toScene(e.clientX, e.clientY);
                    if (pt) setLight({ x: pt.x, y: pt.y });
                  }
                  tapStar(i);
                }}
              />
            ),
          )}
          </g>
          {/* a shooting star: tap it to make a wish */}
          {shoot && (
            <motion.g
              key={shoot.id}
              className="shooting"
              initial={{ x: shoot.ltr ? -60 : W + 60, y: shoot.y }}
              animate={{ x: shoot.ltr ? W + 60 : -60, y: shoot.y + 70 }}
              transition={{ duration: 2.2, ease: 'linear' }}
              onPointerDown={catchShoot}
            >
              <g transform={`rotate(${shoot.ltr ? 12 : 168})`}>
                <path d="M0 0 L-70 -7 L-70 7 Z" fill="url(#shoot-tail)" opacity={0.9} />
              </g>
              <path d={STAR_PATH} transform="scale(0.42)" fill="#fff3a6" stroke="#e0a400" strokeWidth={5} strokeLinejoin="round" />
              <circle r={34} fill="transparent" className="hit" />
            </motion.g>
          )}
          <defs>
            <linearGradient id="shoot-tail" x1="0" x2="-1" y1="0" y2="0" gradientUnits="objectBoundingBox">
              <stop offset="0" stopColor="#fff6c2" />
              <stop offset="1" stopColor="#fff6c2" stopOpacity="0" />
            </linearGradient>
          </defs>
        </motion.svg>
        {ending && <SkyTrace c={cst} from={spots} onDone={() => setWon(result.current)} />}
        <AnimatePresence>
          {bubble && !ending && <motion.div key={bubble} className="stars-bubble" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>{bubble}</motion.div>}
        </AnimatePresence>
        <AnimatePresence>
          {quickPop && (
            <motion.div key={quickPop.k} className="quick-pop" initial={{ y: 10, opacity: 0, scale: 0.7 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ opacity: 0, y: -14 }}>
              ✦ {t.stars.quick(quickPop.n)}
            </motion.div>
          )}
        </AnimatePresence>
        {caught > 0 && (
          <div className="wish-count" aria-label={t.stars.wishes(caught)}>
            <ArtIcon id="starRainbow" size={22} /> ×{caught}
          </div>
        )}
        <div className="scene-yumori" aria-hidden="true">
          <AnimatePresence mode="wait">
            <motion.div key={found.length} initial={{ y: 6, scale: 0.9 }} animate={{ y: 0, scale: 1 }}>
              <Yumori expression={found.length ? (left === 0 ? 'sparkle' : 'happy') : twilight ? 'sleepy' : 'idle'} size={58} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <WinScreen
        open={won !== null}
        title={twilight ? t.stars.twilightWin : t.stars.winTitle}
        body={t.stars.winBody}
        stars={won?.rating ?? 0}
        earned={(won?.sky ? 1 : 0) + (won?.rating ?? 0) + (won?.caught ?? 0) + (won?.twBonus ? 2 : 0)}
        extra={
          won ? (
            <div className="stars-extras">
              <div className="win-thumb"><ArtIcon id={scene.thumb} size={44} /> {t.stars.scenes[scene.id]}</div>
              <ul>
                <li>{t.stars.timeLine(formatTime(won.time))}{won.newBest ? ` · ★ ${t.stars.newBest}` : ''}</li>
                {won.sky && <li className="gold-line">{t.stars.sky.isNew(t.stars.sky.names[cst.id])}</li>}
                {won.quick >= 2 && <li>{t.stars.quickLine(won.quick)}</li>}
                {won.caught > 0 && <li className="gold-line">{t.stars.wishLine(won.caught)}</li>}
                {won.twBonus && <li className="gold-line">{t.stars.twilightBonus}</li>}
              </ul>
            </div>
          ) : undefined
        }
        primary={onNext ? { label: t.stars.nextScene, onClick: onNext } : { label: t.common.menu, onClick: onExit }}
        secondary={{ label: t.stars.chooseScene, onClick: onExit }}
      />
    </div>
  );
}

export default function FindStars() {
  const { t, sfx, markPlayed, progress } = useApp();
  const [idx, setIdx] = useState<number | null>(null);
  const [mode, setMode] = useState<Mode>('day');
  if (idx === null) {
    return (
      <div className="game-screen">
        <GameHeader title={t.games.stars.name} onBack={() => navigate('/game/stars')} />
        <SceneSelect
          mode={mode}
          setMode={setMode}
          onPick={(i) => {
            sfx('pop');
            markPlayed('stars');
            setIdx(i);
          }}
        />
      </div>
    );
  }
  const scene = SCENES[idx];
  const twilight = mode === 'twilight';
  // next scene: in twilight only scenes already cleared in the daytime
  const nextIdx = idx < SCENES.length - 1 && (!twilight || progress.stars.scenes[SCENES[idx + 1].id]?.done) ? idx + 1 : null;
  return (
    <Play
      key={`${scene.id}-${mode}`}
      scene={scene}
      twilight={twilight}
      onExit={() => setIdx(null)}
      onNext={nextIdx !== null ? () => setIdx(nextIdx) : null}
    />
  );
}
