import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { getQuery, navigate } from '../../hooks/useHashRoute';
import { formatTime, useTimer } from '../../hooks/useTimer';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { IconLock, IconRefresh } from '../../components/Icons';
import { GRID, PUZZLES, puzzleRating, unlockedCount, type PuzzleDef, type PuzzleLevel } from './puzzles';
import { PSIZE, PuzzlePicture } from './PuzzleArt';
import LiveViewer, { LiveScene } from './LivePicture';
import { buzz } from '../../services/buzz';
import './puzzle.css';

const PAD = 0.26;

/* ---------------- jigsaw geometry ---------------- */

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** one edge from (x0,y0) to (x1,y1); sign 1 = knob outwards, -1 = inwards, 0 = flat */
function edge(x0: number, y0: number, x1: number, y1: number, sign: number) {
  if (!sign) return `L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  const dx = x1 - x0, dy = y1 - y0;
  const L = Math.hypot(dx, dy);
  const ux = dx / L, uy = dy / L;
  const nx = uy * sign, ny = -ux * sign; // outward normal for a clockwise path
  const p = (a: number, b: number) => `${(x0 + ux * L * a + nx * L * b).toFixed(1)} ${(y0 + uy * L * a + ny * L * b).toFixed(1)}`;
  return `L${p(0.37, 0)} C${p(0.41, 0.1)} ${p(0.28, 0.25)} ${p(0.5, 0.25)} C${p(0.72, 0.25)} ${p(0.59, 0.1)} ${p(0.63, 0)} L${p(1, 0)}`;
}

function piecePath(r: number, c: number, n: number, H: number[][], V: number[][]) {
  const s = PSIZE / n;
  const x = c * s, y = r * s;
  const top = r === 0 ? 0 : -H[r - 1][c];
  const right = c === n - 1 ? 0 : V[r][c];
  const bottom = r === n - 1 ? 0 : H[r][c];
  const left = c === 0 ? 0 : -V[r][c - 1];
  return `M${x} ${y} ${edge(x, y, x + s, y, top)} ${edge(x + s, y, x + s, y + s, right)} ${edge(x + s, y + s, x, y + s, bottom)} ${edge(x, y + s, x, y, left)}Z`;
}

interface Piece {
  i: number;
  r: number;
  c: number;
  path: string;
}

function makePuzzle(n: number, seed: number) {
  const rand = rng(seed);
  const H = Array.from({ length: n - 1 }, () => Array.from({ length: n }, () => (rand() < 0.5 ? 1 : -1)));
  const V = Array.from({ length: n }, () => Array.from({ length: n - 1 }, () => (rand() < 0.5 ? 1 : -1)));
  const pieces: Piece[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) pieces.push({ i: r * n + c, r, c, path: piecePath(r, c, n, H, V) });
  const order = pieces.map((p) => p.i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return { pieces, order };
}

/* ---------------- piece view ---------------- */

function PieceView({ p, n, px, rot = 0 }: { p: Piece; n: number; px: number; rot?: number }) {
  const s = PSIZE / n;
  const vb = `${p.c * s - PAD * s} ${p.r * s - PAD * s} ${s * (1 + 2 * PAD)} ${s * (1 + 2 * PAD)}`;
  const full = px * (1 + 2 * PAD);
  return (
    <svg viewBox={vb} width={full} height={full} className="pz-piece-svg" aria-hidden="true" style={rot ? { transform: `rotate(${rot * 90}deg)` } : undefined}>
      <g clipPath={`url(#pz-clip-${p.i})`}>
        <use href="#pz-picture" />
      </g>
      <path d={p.path} fill="none" stroke="#fff" strokeWidth={s * 0.05} opacity={0.9} />
      <path d={p.path} fill="none" stroke="#6b4a5a" strokeOpacity={0.35} strokeWidth={s * 0.018} />
    </svg>
  );
}

/* ---------------- board ---------------- */

interface BoardProps {
  pic: PuzzleDef;
  level: PuzzleLevel;
  /** challenges: pieces start turned / no faint picture on the board */
  spin: boolean;
  blind: boolean;
  onExit: () => void;
  onAgain: () => void;
  onNext: (() => void) | null;
}

function Board({ pic, level, spin, blind, onExit, onAgain, onNext }: BoardProps) {
  const { t, sfx, update, awardStars, track, progress } = useApp();
  const calm = !!useReducedMotion();
  const n = GRID[level];
  const [{ pieces, order }] = useState(() => makePuzzle(n, Date.now()));
  // spinning pieces: every piece starts turned (never upright), tap ⟳ to turn it
  const [rot, setRot] = useState<number[]>(() => pieces.map(() => (spin ? 1 + Math.floor(Math.random() * 3) : 0)));
  const [edgesFirst, setEdgesFirst] = useState(false);
  const [streakPop, setStreakPop] = useState<{ k: number; n: number } | null>(null);
  const streak = useRef({ n: 0, at: 0 });
  const [turnHint, setTurnHint] = useState(false);
  const [placed, setPlaced] = useState<Set<number>>(() => new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const [wiggle, setWiggle] = useState<number | null>(null);
  const [started, setStarted] = useState(false);
  const [won, setWon] = useState<null | { stars: number; earned: number; best: boolean }>(null);
  const [complete, setComplete] = useState(false);
  const [result, setResult] = useState<null | { stars: number; earned: number; best: boolean }>(null);
  const [alive, setAlive] = useState(false);
  useEffect(() => {
    if (!result) return;
    // a wave runs through the pieces, then the picture wakes up
    if (!calm) boardRef.current?.querySelectorAll<SVGGElement>('.pz-placed').forEach((g) => {
      const i = Number(g.dataset.p);
      g.animate([{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.05)' }, { transform: 'none' }], { duration: 420, delay: (Math.floor(i / n) + (i % n)) * 75, easing: 'ease-in-out' });
    });
    const id = window.setTimeout(() => { setAlive(true); sfx('tada'); }, calm ? 500 : 1500);
    return () => window.clearTimeout(id);
  }, [result, calm, n, sfx]);
  const [leave, setLeave] = useState(false);
  const [seconds] = useTimer(started && !complete);
  const boardRef = useRef<HTMLDivElement>(null);
  const [boardPx, setBoardPx] = useState(320);
  const lastSlide = useRef(0);
  const finished = useRef(false);

  useLayoutEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoardPx(el.clientWidth));
    ro.observe(el);
    setBoardPx(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const cellPx = boardPx / n;
  const trayPx = Math.min(cellPx * 0.78, n === 5 ? 50 : 70);

  const tryPlace = useCallback(
    (i: number, bx: number, by: number) => {
      // bx/by: picture coordinates of the piece centre
      const p = pieces[i];
      const s = PSIZE / n;
      const cx = (p.c + 0.5) * s, cy = (p.r + 0.5) * s;
      const inside = bx >= -s * 0.3 && by >= -s * 0.3 && bx <= PSIZE + s * 0.3 && by <= PSIZE + s * 0.3;
      if (Math.hypot(bx - cx, by - cy) < s * 0.55) {
        if (rot[i] % 4 !== 0) {
          // right spot, but the piece is still turned
          sfx('wrong');
          setWiggle(i);
          setSelected(i);
          setTurnHint(true);
          window.setTimeout(() => setWiggle(null), 450);
          return false;
        }
        sfx('snap');
        buzz(18);
        // the neighbours feel the click
        if (!calm) for (const k of [i - n, i + n, p.c > 0 ? i - 1 : -1, p.c < n - 1 ? i + 1 : -1]) {
          boardRef.current?.querySelector(`[data-p="${k}"]`)?.animate([{ transform: 'none' }, { transform: 'scale(1.045)' }, { transform: 'none' }], { duration: 260, delay: 60 });
        }
        // quick placements in a row make a little streak
        const now = performance.now();
        streak.current = { n: now - streak.current.at < 4000 ? streak.current.n + 1 : 1, at: now };
        if (streak.current.n >= 3) {
          setStreakPop({ k: now, n: streak.current.n });
          window.setTimeout(() => sfx('combo'), 120);
        }
        setPlaced((set) => new Set(set).add(i));
        setSelected(null);
        return true;
      }
      if (inside) {
        sfx('wrong');
        setWiggle(i);
        window.setTimeout(() => setWiggle(null), 450);
      }
      return false;
    },
    [n, pieces, sfx, rot, calm],
  );

  const turn = (i: number) => {
    sfx('slide');
    setTurnHint(false);
    setRot((r) => r.map((v, k) => (k === i ? (v + 1) % 4 : v)));
  };

  useEffect(() => {
    if (!streakPop) return;
    const id = window.setTimeout(() => setStreakPop(null), 1100);
    return () => window.clearTimeout(id);
  }, [streakPop]);

  // pointer dragging: the piece trails the finger, leans into the movement and clicks home
  const hand = useRef({ x: 0, y: 0, tx: 0, ty: 0, tilt: 0, scale: 1, ts: 1, raf: 0 });
  const ghost = useRef<HTMLDivElement>(null);
  const hover = useRef<SVGRectElement>(null);
  const pending = useRef<(() => void) | null>(null);
  useEffect(() => {
    const h = hand.current;
    return () => { cancelAnimationFrame(h.raf); pending.current = null; };
  }, []);

  const paint = useCallback(() => {
    const h = hand.current;
    const ease = calm ? 1 : 0.42;
    const vx = h.tx - h.x;
    h.x += vx * ease;
    h.y += (h.ty - h.y) * ease;
    h.tilt += ((calm ? 0 : Math.max(-16, Math.min(16, vx * 0.7))) - h.tilt) * 0.25;
    h.scale += (h.ts - h.scale) * 0.3;
    if (ghost.current) ghost.current.style.transform = `translate(${h.x}px, ${h.y}px) translate(-50%, -50%) rotate(${h.tilt.toFixed(2)}deg) scale(${h.scale.toFixed(3)})`;
    h.raf = requestAnimationFrame(paint);
  }, [calm]);

  const showHover = (bx: number, by: number, on: boolean) => {
    const s = PSIZE / n;
    const c = Math.floor(bx / s), r = Math.floor(by / s);
    const el = hover.current;
    if (!el) return;
    const inside = on && c >= 0 && r >= 0 && c < n && r < n;
    el.style.opacity = inside ? '1' : '0';
    if (inside) { el.setAttribute('x', String(c * s + 2)); el.setAttribute('y', String(r * s + 2)); }
  };

  const onPieceDown = (e: RPE<HTMLButtonElement>, i: number) => {
    pending.current?.(); // a quick second grab: finish the last move first
    if (placed.has(i) || complete) return;
    e.preventDefault();
    const tray = e.currentTarget;
    const lift = e.pointerType === 'touch' ? 34 : 12; // stay visible above a finger
    setStarted(true);
    sfx('pickup');
    buzz(8);
    const h = hand.current;
    const from = tray.getBoundingClientRect();
    Object.assign(h, { x: from.left + from.width / 2, y: from.top + from.height / 2, tx: e.clientX, ty: e.clientY - lift, tilt: 0, scale: trayPx / cellPx, ts: 1.1 });
    cancelAnimationFrame(h.raf);
    h.raf = requestAnimationFrame(paint);
    setDrag(i);
    const startX = e.clientX, startY = e.clientY, id = e.pointerId;
    let moved = false;
    const at = (ev: PointerEvent) => {
      const rect = boardRef.current!.getBoundingClientRect();
      return { rect, bx: ((ev.clientX - rect.left) / rect.width) * PSIZE, by: ((ev.clientY - lift - rect.top) / rect.height) * PSIZE };
    };
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) moved = true;
      h.tx = ev.clientX;
      h.ty = ev.clientY - lift;
      if (!moved || !boardRef.current) return;
      const { bx, by } = at(ev);
      showHover(bx, by, true);
      const now = performance.now();
      if (now - lastSlide.current > 160) {
        lastSlide.current = now;
        sfx('slide');
      }
    };
    const settle = (x: number, y: number, scale: number, ms: number, done?: () => void) => {
      h.tx = x; h.ty = y; h.ts = scale;
      const end = () => {
        window.clearTimeout(timer);
        pending.current = null;
        cancelAnimationFrame(h.raf);
        setDrag(null);
        done?.();
      };
      const timer = window.setTimeout(() => pending.current?.(), calm ? 0 : ms);
      pending.current = end;
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      showHover(0, 0, false);
      if (!boardRef.current) return;
      const home = tray.getBoundingClientRect();
      const back = () => settle(home.left + home.width / 2, home.top + home.height / 2, trayPx / cellPx, 190);
      if (!moved) {
        // a tap selects the piece (tap a spot on the board to put it there)
        settle(home.left + home.width / 2, home.top + home.height / 2, trayPx / cellPx, 90);
        setSelected((s) => (s === i ? null : i));
        sfx('select');
        return;
      }
      if (ev.type === 'pointercancel') return back();
      const { rect, bx, by } = at(ev);
      const s = PSIZE / n;
      const cx = (pieces[i].c + 0.5) * s, cy = (pieces[i].r + 0.5) * s;
      if (rot[i] % 4 === 0 && Math.hypot(bx - cx, by - cy) < s * 0.55) {
        settle(rect.left + (cx / PSIZE) * rect.width, rect.top + (cy / PSIZE) * rect.height, 1, 130, () => tryPlace(i, bx, by));
        return;
      }
      tryPlace(i, bx, by);
      back();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  const onCell = (r: number, c: number) => {
    if (selected === null) return;
    const s = PSIZE / n;
    tryPlace(selected, (c + 0.5) * s, (r + 0.5) * s);
  };

  // completion
  useEffect(() => {
    if (placed.size !== pieces.length || finished.current) return;
    finished.current = true;
    setComplete(true);
    sfx('sparkle');
    const stars = puzzleRating(level, seconds);
    const key = `${pic.id}:${level}`;
    const prev = progress.puzzle.best[key];
    const isBest = !prev || seconds < prev;
    const first = !progress.puzzle.done.includes(pic.id);
    const bonus = (spin ? 1 : 0) + (blind ? 1 : 0);
    const earned = stars + (first ? 1 : 0) + bonus;
    update((p) => ({
      ...p,
      puzzle: {
        ...p.puzzle,
        spinDone: (p.puzzle.spinDone ?? 0) + (spin ? 1 : 0),
        blindDone: (p.puzzle.blindDone ?? 0) + (blind ? 1 : 0),
        done: p.puzzle.done.includes(pic.id) ? p.puzzle.done : [...p.puzzle.done, pic.id],
        best: { ...p.puzzle.best, [key]: Math.min(p.puzzle.best[key] ?? Infinity, seconds) },
        hardDone: p.puzzle.hardDone + (level === 'hard' ? 1 : 0),
        completions: p.puzzle.completions + 1,
      },
    }));
    awardStars(earned);
    track('puzzle');
    setResult({ stars, earned, best: isBest && !!prev });
  }, [placed, pieces.length, level, seconds, pic.id, progress.puzzle, update, awardStars, track, sfx, spin, blind]);

  const left = pieces.length - placed.size;
  const isEdge = (i: number) => pieces[i].r === 0 || pieces[i].c === 0 || pieces[i].r === n - 1 || pieces[i].c === n - 1;
  const trayPieces = order.filter((i) => !placed.has(i)).sort((a, b) => (edgesFirst ? Number(isEdge(b)) - Number(isEdge(a)) : 0));

  return (
    <div className="game-screen puzzle-game">
      <GameHeader title={t.games.puzzle.name} onBack={() => (started && !complete ? setLeave(true) : onExit())}>
        <span className="stat"><small>{t.common.time}</small><b>{formatTime(seconds)}</b></span>
        <span className="stat"><small>{t.puzzle.left}</small><b>{left}</b></span>
        <button className="icon-btn sm" onClick={() => { sfx('whoosh'); onAgain(); }} aria-label={t.memory.restart}><IconRefresh size={18} /></button>
      </GameHeader>

      {/* the picture and every piece outline, defined once */}
      <svg width={0} height={0} style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <g id="pz-picture"><PuzzlePicture id={pic.id} /></g>
          {pieces.map((p) => (
            <clipPath key={p.i} id={`pz-clip-${p.i}`}><path d={p.path} /></clipPath>
          ))}
        </defs>
      </svg>

      {alive ? <LiveScene id={pic.id} action={{ label: t.puzzle.live.done, onClick: () => setWon(result) }} /> : <>
      {(spin || blind) && (
        <div className="pz-challenges">
          {spin && <span>⟳ {t.puzzle.spin}</span>}
          {blind && <span>◌ {t.puzzle.blind}</span>}
        </div>
      )}
      <div className={`pz-board ${complete ? 'complete' : ''} lvl-${level} ${blind ? 'blind' : ''}`} ref={boardRef}>
        <AnimatePresence>
          {streakPop && (
            <motion.div key={streakPop.k} className="pz-streak" initial={{ opacity: 0, y: 8, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}>
              ✦ {t.puzzle.streak(streakPop.n)}
            </motion.div>
          )}
        </AnimatePresence>
        <svg viewBox={`0 0 ${PSIZE} ${PSIZE}`} className="pz-board-svg" aria-hidden="true">
          <rect width={PSIZE} height={PSIZE} fill="#fff8ef" />
          <g className="pz-ghost"><use href="#pz-picture" /></g>
          {pieces.map((p) => (
            <path key={p.i} d={p.path} className="pz-slot" />
          ))}
          {pieces.filter((p) => placed.has(p.i)).map((p) => (
            <g key={p.i} className="pz-placed" data-p={p.i}>
              <g clipPath={`url(#pz-clip-${p.i})`}><use href="#pz-picture" /></g>
              <path d={p.path} className="pz-seam" />
              <path d={p.path} className="pz-click" />
            </g>
          ))}
          <rect ref={hover} className="pz-hover" width={PSIZE / n - 4} height={PSIZE / n - 4} rx={8} />
          {complete && <rect className="pz-shine" x={-PSIZE} y={0} width={PSIZE * 0.6} height={PSIZE} fill="url(#pz-shine-grad)" />}
          <defs>
            <linearGradient id="pz-shine-grad" x1="0" x2="1">
              <stop offset="0" stopColor="#fff" stopOpacity={0} />
              <stop offset="0.5" stopColor="#fff" stopOpacity={0.7} />
              <stop offset="1" stopColor="#fff" stopOpacity={0} />
            </linearGradient>
          </defs>
        </svg>
        {/* tap targets for tap-to-place (also keyboard friendly) */}
        {selected !== null && (
          <div className="pz-cells" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
            {Array.from({ length: n * n }, (_, k) => (
              <button key={k} className="pz-cell" onClick={() => onCell(Math.floor(k / n), k % n)} aria-label={`${t.puzzle.spot} ${Math.floor(k / n) + 1}-${(k % n) + 1}`} />
            ))}
          </div>
        )}
      </div>

      <div className="pz-tools">
        <p className="pz-hint">{turnHint ? t.puzzle.turnFirst : selected !== null ? t.puzzle.tapSpot : spin ? t.puzzle.spinHint : t.puzzle.dragHint}</p>
        {spin && selected !== null && !placed.has(selected) && (
          <button className="btn btn-small btn-soft pz-turn" onClick={() => turn(selected)}>⟳ {t.puzzle.turn}</button>
        )}
        <button className={`btn btn-small btn-soft ${edgesFirst ? 'on' : ''}`} aria-pressed={edgesFirst} onClick={() => { sfx('switch'); setEdgesFirst((v) => !v); }}>
          ▦ {t.puzzle.edgesFirst}
        </button>
      </div>

      <div className="pz-tray" role="list">
        {trayPieces.map((i) => (
          <motion.button
            key={i}
            layout
            role="listitem"
            className={`pz-tray-piece ${selected === i ? 'selected' : ''} ${drag === i ? 'lifted' : ''} ${wiggle === i ? 'wiggle' : ''}`}
            onPointerDown={(e) => onPieceDown(e, i)}
            onKeyDown={(e) => {
              if (spin && (e.key === 'r' || e.key === 'R')) {
                e.preventDefault();
                turn(i);
                return;
              }
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setStarted(true);
                setSelected((s) => (s === i ? null : i));
                sfx('select');
              }
            }}
            aria-label={t.puzzle.piece(i + 1)}
            aria-pressed={selected === i}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 24 }}
          >
            <PieceView p={pieces[i]} n={n} px={trayPx} rot={rot[i]} />
          </motion.button>
        ))}
        {!trayPieces.length && !complete && <span className="muted-text">…</span>}
      </div>

      {drag !== null && (
        <div ref={ghost} className="pz-drag" style={{ width: cellPx * (1 + 2 * PAD), height: cellPx * (1 + 2 * PAD), transform: `translate(${hand.current.x}px, ${hand.current.y}px) translate(-50%, -50%) scale(${hand.current.scale})` }}>
          <PieceView p={pieces[drag]} n={n} px={cellPx} rot={rot[drag]} />
        </div>
      )}
      </>}

      <WinScreen
        open={!!won}
        title={t.puzzle.winTitle}
        body={t.puzzle.winBody(formatTime(seconds))}
        stars={won?.stars}
        earned={won?.earned}
        expression="sparkle"
        extra={
          won && (won.best || spin || blind) ? (
            <ul className="memory-extras">
              {won.best && <li className="new-best">{t.memory.newBest}</li>}
              {spin && <li className="gold-line">⟳ {t.puzzle.spinBonus}</li>}
              {blind && <li className="gold-line">◌ {t.puzzle.blindBonus}</li>}
            </ul>
          ) : undefined
        }
        primary={onNext ? { label: t.puzzle.nextPicture, onClick: onNext } : { label: t.common.playAgain, onClick: onAgain }}
        secondary={{ label: t.puzzle.gallery, onClick: onExit }}
      />
      <ConfirmModal
        open={leave}
        title={t.common.leaveTitle}
        body={t.common.leaveBody}
        confirmLabel={t.common.leave}
        cancelLabel={t.common.stay}
        onCancel={() => setLeave(false)}
        onConfirm={onExit}
      />
    </div>
  );
}

/* ---------------- menu & gallery ---------------- */

export default function PuzzleHouse() {
  const { t, progress, sfx, markPlayed } = useApp();
  const q = getQuery('d') as PuzzleLevel | null;
  const [level, setLevel] = useState<PuzzleLevel>(q && q in GRID ? q : 'easy');
  const [pic, setPic] = useState<PuzzleDef | null>(null);
  const [view, setView] = useState<PuzzleDef | null>(null);
  const [round, setRound] = useState(0);
  const [spin, setSpin] = useState(false);
  const [blind, setBlind] = useState(false);
  const open = unlockedCount(progress.puzzle.done);

  const start = (p: PuzzleDef) => {
    sfx('start');
    markPlayed('puzzle');
    setPic(p);
    setRound((r) => r + 1);
  };

  const nextPic = useMemo(() => {
    if (!pic) return null;
    const idx = PUZZLES.findIndex((p) => p.id === pic.id);
    const nxt = PUZZLES[idx + 1];
    return nxt && idx + 1 < unlockedCount([...progress.puzzle.done, pic.id]) ? nxt : null;
  }, [pic, progress.puzzle.done]);

  if (view) return <LiveViewer key={view.id} id={view.id} onBack={() => setView(null)} onPlay={() => { start(view); setView(null); }} />;

  if (pic) {
    return (
      <Board
        key={`${pic.id}-${level}-${round}`}
        pic={pic}
        level={level}
        spin={spin}
        blind={blind}
        onExit={() => setPic(null)}
        onAgain={() => setRound((r) => r + 1)}
        onNext={nextPic ? () => start(nextPic) : null}
      />
    );
  }

  return (
    <div className="game-screen">
      <GameHeader title={t.games.puzzle.name} onBack={() => navigate('/game/puzzle')} />
      <div className="pz-menu">
        <div className="pz-menu-head">
          <Yumori expression="curious" size={84} />
          <div>
            <h2>{t.puzzle.choose}</h2>
            <p className="muted-text">{t.puzzle.galleryCount(progress.puzzle.done.length, PUZZLES.length)}</p>
          </div>
        </div>
        <div className="segmented wide" role="radiogroup" aria-label={t.hub.difficulty}>
          {(Object.keys(GRID) as PuzzleLevel[]).map((l) => (
            <button key={l} role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => { sfx('switch'); setLevel(l); }}>
              {t.hub.levels[l]} <small>{GRID[l] * GRID[l]}</small>
            </button>
          ))}
        </div>
        <div className="pz-challenge-row">
          <label className="rp-practice">
            <input type="checkbox" checked={spin} onChange={(e) => { sfx('switch'); setSpin(e.target.checked); }} />
            <span><strong>⟳ {t.puzzle.spin} <em>+1 ★</em></strong><small>{t.puzzle.spinDesc}</small></span>
          </label>
          <label className="rp-practice">
            <input type="checkbox" checked={blind} onChange={(e) => { sfx('switch'); setBlind(e.target.checked); }} />
            <span><strong>◌ {t.puzzle.blind} <em>+1 ★</em></strong><small>{t.puzzle.blindDesc}</small></span>
          </label>
        </div>
        <div className="pz-gallery">
          {PUZZLES.map((p, i) => {
            const unlocked = i < open;
            const done = progress.puzzle.done.includes(p.id);
            const best = progress.puzzle.best[`${p.id}:${level}`];
            return (
              <div key={p.id} className="pz-spot">
              <motion.button
                className={`pz-frame ${unlocked ? '' : 'locked'} ${done ? 'done' : ''}`}
                onClick={() => (unlocked ? start(p) : sfx('wrong'))}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                whileTap={{ scale: 0.95 }}
                aria-label={`${t.puzzle.pictures[p.id]}${unlocked ? '' : ` — ${t.collection.locked}`}`}
              >
                <svg viewBox={`0 0 ${PSIZE} ${PSIZE}`} aria-hidden="true">
                  {unlocked ? <PuzzlePicture id={p.id} /> : <rect width={PSIZE} height={PSIZE} fill="#efe8f8" />}
                </svg>
                {!unlocked && <span className="pz-lock"><IconLock size={26} /></span>}
                <span className="pz-frame-name">
                  {t.puzzle.pictures[p.id]}
                  {best !== undefined && <small> · {formatTime(best)}</small>}
                </span>
                {done && <span className="pz-done">✓</span>}
              </motion.button>
              {done && (
                <button className="pz-enter" onClick={() => { sfx('open'); setView(p); }}>
                  ✨ {t.puzzle.live.enter} <small>{t.puzzle.live.short(progress.puzzle.secrets?.[p.id]?.length ?? 0)}</small>
                </button>
              )}
              </div>
            );
          })}
        </div>
        <p className="muted-text center">{t.puzzle.unlockHint}</p>
      </div>
    </div>
  );
}
