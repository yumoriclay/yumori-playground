import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import Yumori from '../../components/Yumori';
import { IconLock } from '../../components/Icons';
import './stack.css';

export const DESIGNS = [
  { id: 'strawberry', need: 0, cake: ['#ffd6a8', '#ffe7c4'], cream: '#ffc2d6', top: '#ff8fa8' },
  { id: 'chocolate', need: 10, cake: ['#c99a7a', '#d9ae8a'], cream: '#fff6e9', top: '#ff8fa8' },
  { id: 'matcha', need: 15, cake: ['#bfe6a8', '#d8f5c4'], cream: '#fff', top: '#ff9fbd' },
  { id: 'blueberry', need: 20, cake: ['#d6ccff', '#e7dcff'], cream: '#fff', top: '#8f7bd6' },
  { id: 'lemon', need: 28, cake: ['#fff0a8', '#fff6cc'], cream: '#fff', top: '#ffd34d' },
  { id: 'rainbow', need: 36, cake: ['#ffc2d6', '#ffd6a8', '#fff0a8', '#bfefd8', '#c9e7ff', '#e0d2ff'], cream: '#fff', top: '#ff8fb1' },
];

export const CHALLENGES = [
  { id: 'tiny', goal: 10, width: 0.36, speed: 1, needBest: 8 },
  { id: 'speedy', goal: 12, width: 0.6, speed: 1.6, needBest: 0 },
  { id: 'perfect5', goal: 5, width: 0.6, speed: 1.1, needBest: 0 },
] as const;
type ChallengeId = (typeof CHALLENGES)[number]['id'];
type Mode = 'classic' | ChallengeId;

const LH = 26; // layer height (px)

interface Layer {
  x: number; // left (px)
  w: number;
  k: number;
}

interface Chunk {
  id: number;
  x: number;
  y: number;
  w: number;
  k: number;
  dir: number;
}

function Game({ mode, design, onExit }: { mode: Mode; design: string; onExit: (again?: boolean) => void }) {
  const { t, sfx, voice, update, awardStars, track, progress, claimReward } = useApp();
  const fieldRef = useRef<HTMLDivElement>(null);
  const moverRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(0);
  const [H, setH] = useState(0);
  const [layers, setLayers] = useState<Layer[]>([]);
  const [chunks, setChunks] = useState<Chunk[]>([]);
  const [streak, setStreak] = useState(0);
  const [flash, setFlash] = useState<{ k: number; text: string } | null>(null);
  const [over, setOver] = useState<null | { height: number; best: boolean; earned: number; cleared: boolean; bestStreak: number }>(null);
  const [falling, setFalling] = useState(false);
  const ch = CHALLENGES.find((c) => c.id === mode);
  const d = DESIGNS.find((x) => x.id === design) ?? DESIGNS[0];
  const mv = useRef({ x: 0, dir: 1, w: 0, speed: 0, running: false, bestStreak: 0, streak: 0, ended: false });
  const chunkId = useRef(0);

  useLayoutEffect(() => {
    const el = fieldRef.current!;
    const w = el.clientWidth;
    setW(w);
    setH(el.clientHeight);
    const baseW = w * (ch?.width ?? 0.6);
    setLayers([{ x: (w - baseW) / 2, w: baseW, k: 0 }]);
    mv.current.w = baseW;
    mv.current.x = 0;
    mv.current.speed = w * 0.42 * (ch?.speed ?? 1);
    mv.current.running = true;
  }, [ch]);

  // slider loop (moves the next layer back and forth)
  useEffect(() => {
    if (!W) return;
    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const m = mv.current;
      if (m.running) {
        m.x += m.dir * m.speed * dt;
        if (m.x + m.w > W) {
          m.x = W - m.w;
          m.dir = -1;
        } else if (m.x < 0) {
          m.x = 0;
          m.dir = 1;
        }
        if (moverRef.current) moverRef.current.style.transform = `translateX(${m.x}px)`;
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [W]);

  const end = useCallback(
    (height: number, cleared: boolean) => {
      const m = mv.current;
      if (m.ended) return;
      m.ended = true;
      m.running = false;
      const prevBest = progress.stack.best;
      const best = mode === 'classic' && height > prevBest;
      let earned = Math.floor(height / 5) + (m.bestStreak >= 3 ? 1 : 0) + (best && prevBest > 0 ? 1 : 0) + (height > 0 ? 1 : 0);
      if (cleared && claimReward(`stack:ch:${mode}`, 3)) earned += 3;
      update((p) => ({
        ...p,
        stack: {
          ...p.stack,
          best: mode === 'classic' ? Math.max(p.stack.best, height) : p.stack.best,
          bestStreak: Math.max(p.stack.bestStreak, m.bestStreak),
          plays: p.stack.plays + 1,
          challenges: cleared && !p.stack.challenges.includes(mode) ? [...p.stack.challenges, mode] : p.stack.challenges,
        },
      }));
      awardStars(earned);
      track('stack', height);
      window.setTimeout(() => sfx(cleared || best ? 'record' : 'gameover'), 500);
      window.setTimeout(() => setOver({ height, best, earned, cleared, bestStreak: m.bestStreak }), 1100);
    },
    [awardStars, claimReward, mode, progress.stack.best, sfx, track, update],
  );

  const drop = useCallback(() => {
    const m = mv.current;
    if (!m.running || m.ended || !layers.length) return;
    const top = layers[layers.length - 1];
    const x = m.x, w = m.w;
    const left = Math.max(x, top.x);
    const right = Math.min(x + w, top.x + top.w);
    const overlap = right - left;
    const k = layers.length;
    const yFromBottom = k * LH;
    if (overlap <= 4) {
      // missed: the layer tumbles down
      m.running = false;
      setChunks((c) => [...c, { id: ++chunkId.current, x, y: yFromBottom, w, k, dir: x < top.x ? -1 : 1 }]);
      setFalling(true);
      sfx('collapse');
      voice('surprise');
      end(layers.length - 1, false);
      return;
    }
    const offset = Math.abs(x - top.x);
    const perfect = offset <= Math.max(4, W * 0.012);
    let nx = left, nw = overlap;
    if (perfect) {
      nx = top.x;
      nw = top.w;
      m.streak += 1;
      m.bestStreak = Math.max(m.bestStreak, m.streak);
      // a perfect streak lets the cake grow back a little
      if (m.streak % 3 === 0) {
        const base = W * (ch?.width ?? 0.6);
        const grow = Math.min(base - nw, 10);
        nx -= grow / 2;
        nw += grow;
      }
      sfx('perfect', { pitch: 1 + Math.min(0.6, m.streak * 0.06) } as never);
      if (m.streak >= 3) sfx('combo');
      setFlash({ k, text: m.streak >= 2 ? `${t.stack.perfect} ×${m.streak}` : t.stack.perfect });
    } else {
      m.streak = 0;
      sfx('drop');
      const cutX = x < top.x ? x : right;
      const cutW = w - overlap;
      setChunks((c) => [...c.slice(-6), { id: ++chunkId.current, x: cutX, y: yFromBottom, w: cutW, k, dir: x < top.x ? -1 : 1 }]);
      if (nw < W * 0.12) {
        sfx('wobble');
        setFlash({ k, text: t.stack.wobbly });
      }
    }
    setStreak(m.streak);
    const next = [...layers, { x: nx, w: nw, k }];
    setLayers(next);
    const height = next.length - 1;
    // challenge goals
    if (ch && ((ch.id === 'perfect5' && m.streak >= ch.goal) || (ch.id !== 'perfect5' && height >= ch.goal))) {
      sfx('tada');
      end(height, true);
      return;
    }
    // next slider: same width as the new top, a little faster
    m.w = nw;
    m.speed = Math.min(W * 1.3, m.speed * 1.035);
    m.dir = Math.random() < 0.5 ? 1 : -1;
    m.x = m.dir === 1 ? 0 : W - nw;
    if (nw < 6) {
      m.running = false;
      setFalling(true);
      sfx('collapse');
      end(height, false);
    }
  }, [W, ch, end, layers, sfx, t.stack.perfect, t.stack.wobbly, voice]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        drop();
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [drop]);

  useEffect(() => {
    if (!flash) return;
    const id = window.setTimeout(() => setFlash(null), 700);
    return () => window.clearTimeout(id);
  }, [flash]);

  const height = Math.max(0, layers.length - 1);
  const baseY = 70; // plate position from the bottom
  const camera = Math.max(0, (layers.length + 2) * LH + baseY - H * 0.62);
  const color = (k: number) => d.cake[k % d.cake.length];
  const topW = layers.length ? layers[layers.length - 1].w : 0;
  const wobbly = topW > 0 && topW < W * 0.12;

  return (
    <div className="game-screen stack-game">
      <GameHeader title={t.games.stack.name} onBack={() => onExit()}>
        <span className="stat"><small>{t.stack.height}</small><b>{height}</b></span>
        <span className="stat"><small>{ch ? t.stack.goal : t.explore.best}</small><b>{ch ? (ch.id === 'perfect5' ? `${streak}/${ch.goal}` : `${height}/${ch.goal}`) : Math.max(progress.stack.best, height)}</b></span>
      </GameHeader>
      <div className="stk-field" ref={fieldRef} onPointerDown={(e) => { e.preventDefault(); drop(); }} role="button" tabIndex={0} aria-label={t.stack.aria}>
        <div className="stk-world" style={{ transform: `translateY(${camera}px)` }}>
          <div className={`stk-tower ${wobbly || falling ? 'wobble' : ''}`}>
            <div className="stk-plate" style={{ left: W * 0.12, width: W * 0.76, bottom: baseY - 14 }} />
            {layers.map((l, i) => (
              <div key={i} className={`stk-layer ${i === 0 ? 'base' : ''}`} style={{ left: l.x, width: l.w, bottom: baseY + i * LH, background: color(i), ['--cream' as string]: d.cream }}>
                {i === layers.length - 1 && i > 0 && <span className="stk-cherry" style={{ background: d.top }} />}
              </div>
            ))}
            {mv.current.running && !over && W > 0 && (
              <div ref={moverRef} className="stk-layer moving" style={{ left: 0, width: mv.current.w, bottom: baseY + layers.length * LH, background: color(layers.length), ['--cream' as string]: d.cream }} />
            )}
          </div>
          <AnimatePresence>
            {chunks.map((c) => (
              <motion.div
                key={c.id}
                className="stk-layer chunk"
                style={{ left: c.x, width: c.w, bottom: baseY + c.y, background: color(c.k), ['--cream' as string]: d.cream }}
                initial={{ y: 0, rotate: 0, opacity: 1 }}
                animate={{ y: 420, rotate: c.dir * 50, x: c.dir * 40, opacity: 0 }}
                transition={{ duration: 1.1, ease: 'easeIn' }}
              />
            ))}
          </AnimatePresence>
          {flash && (
            <motion.div key={`${flash.k}-${flash.text}`} className="stk-flash" style={{ bottom: baseY + flash.k * LH + 34 }} initial={{ opacity: 0, y: 10, scale: 0.7 }} animate={{ opacity: 1, y: -10, scale: 1 }}>
              {flash.text}
            </motion.div>
          )}
        </div>
        <div className="stk-yumori"><Yumori expression={falling ? 'surprised' : streak >= 2 ? 'excited' : wobbly ? 'sour' : 'happy'} size={74} alive={false} /></div>
        {height === 0 && !over && <div className="stk-tap">{t.stack.tapHint}</div>}
      </div>

      <WinScreen
        open={!!over}
        title={over?.cleared ? t.stack.challengeDone : over?.best ? t.catcher.newRecord : t.stack.toppled}
        body={over ? t.stack.result(over.height, over.bestStreak) : ''}
        earned={over?.earned}
        expression={over?.cleared || over?.best ? 'sparkle' : 'giggle'}
        primary={{ label: t.common.playAgain, onClick: () => onExit(true) }}
        secondary={{ label: t.common.menu, onClick: () => onExit() }}
      />
    </div>
  );
}

export function CakePreview({ design, size = 70 }: { design: string; size?: number }) {
  const d = DESIGNS.find((x) => x.id === design) ?? DESIGNS[0];
  return (
    <svg viewBox="0 0 80 70" width={size} height={(size * 70) / 80} aria-hidden="true">
      <ellipse cx={40} cy={64} rx={36} ry={5} fill="#fff" stroke="#6b4a5a" strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={12 + i * 4} y={46 - i * 16} width={56 - i * 8} height={16} rx={4} fill={d.cake[i % d.cake.length]} stroke="#6b4a5a" strokeWidth={2} />
          <path d={`M${13 + i * 4} ${49 - i * 16} h${54 - i * 8}`} stroke={d.cream} strokeWidth={4} strokeLinecap="round" />
        </g>
      ))}
      <circle cx={40} cy={10} r={6} fill={d.top} stroke="#6b4a5a" strokeWidth={2} />
    </svg>
  );
}

export default function SweetStack() {
  const { t, progress, update, sfx, markPlayed } = useApp();
  const [mode, setMode] = useState<Mode | null>(null);
  const [round, setRound] = useState(0);
  const s = progress.stack;

  if (mode) {
    return (
      <Game
        key={`${mode}-${round}`}
        mode={mode}
        design={s.design}
        onExit={(again) => {
          if (again) {
            markPlayed('stack');
            setRound((r) => r + 1);
          } else setMode(null);
        }}
      />
    );
  }

  const chOpen = (i: number) => (i === 0 ? s.best >= CHALLENGES[0].needBest : s.challenges.includes(CHALLENGES[i - 1].id));
  const start = (m: Mode) => {
    sfx('start');
    markPlayed('stack');
    setMode(m);
    setRound((r) => r + 1);
  };

  return (
    <div className="game-screen">
      <GameHeader title={t.games.stack.name} onBack={() => navigate('/game/stack')} />
      <div className="stk-menu">
        <motion.div className="stk-hero" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <Yumori expression="yum" size={96} />
          <CakePreview design={s.design} size={110} />
        </motion.div>
        <div className="sc-best card">
          <span>{t.explore.best}: <b>{s.best}</b></span>
          <span>{t.stack.bestStreak}: <b>{s.bestStreak}</b></span>
        </div>
        <button className="btn btn-primary btn-big" onClick={() => start('classic')}>{t.stack.classic} ▸</button>
        <h2 className="section-title">{t.stack.challenges}</h2>
        <div className="stk-challenges">
          {CHALLENGES.map((c, i) => {
            const open = chOpen(i);
            const done = s.challenges.includes(c.id);
            return (
              <button key={c.id} className={`stk-ch ${open ? '' : 'locked'} ${done ? 'done' : ''}`} onClick={() => (open ? start(c.id) : sfx('wrong'))}>
                <strong>{t.stack.ch[c.id].name}</strong>
                <small>{open ? t.stack.ch[c.id].desc : <><IconLock size={12} /> {i === 0 ? t.stack.needBest(c.needBest) : t.stack.needPrev}</>}</small>
                {done && <span className="pz-done">✓</span>}
              </button>
            );
          })}
        </div>
        <h2 className="section-title">{t.stack.designs}</h2>
        <div className="sc-baskets">
          {DESIGNS.map((dd) => {
            const open = s.best >= dd.need;
            return (
              <button
                key={dd.id}
                className={`sc-basket ${s.design === dd.id ? 'on' : ''} ${open ? '' : 'locked'}`}
                onClick={() => {
                  if (!open) return sfx('wrong');
                  sfx('equip');
                  update((p) => ({ ...p, stack: { ...p.stack, design: dd.id } }));
                }}
                aria-pressed={s.design === dd.id}
                aria-label={`${t.stack.designNames[dd.id]}${open ? '' : ` — ${t.stack.needBest(dd.need)}`}`}
              >
                <CakePreview design={dd.id} size={58} />
                <small>{open ? t.stack.designNames[dd.id] : <><IconLock size={12} /> {dd.need}</>}</small>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
