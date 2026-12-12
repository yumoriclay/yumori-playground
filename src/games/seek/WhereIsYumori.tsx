import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import { formatTime, useTimer } from '../../hooks/useTimer';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import { ConfirmModal } from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { Art, ArtIcon } from '../../assets/art/art';
import { IconBulb, IconLock } from '../../components/Icons';
import { SEEK_HINTS, SEEK_LOCATIONS, seekConfig, seekRating, type SeekLocation } from './seekData';
import './seek.css';

const W = 360, H = 480;

interface Thing {
  id: number;
  art: string;
  x: number;
  y: number;
  s: number;
  rot: number;
  flip: boolean;
  target: boolean;
}

function rng(seed: number) {
  let s = seed >>> 0 || 7;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

interface Cover { id: number; art: string; x: number; y: number; s: number; flip: boolean }

/**
 * Build a busy little scene. Big "cover" objects stand in front; most of the
 * wanted things (and always Yumori) peek out from behind one of them, so you
 * have to really look. Every wanted thing stays partly visible, and its tap
 * area sits on top of everything, so a fair tap always counts.
 */
function makeScene(loc: SeekLocation, cleared: number, seed: number) {
  const r = rng(seed);
  const cfg = seekConfig(cleared);
  const coverArts = new Set(loc.covers);
  const pool = loc.pool.filter((a) => !coverArts.has(a));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const targets = pool.slice(0, cfg.targets);
  const others = [...pool.slice(cfg.targets), ...loc.pool.filter((a) => coverArts.has(a))];
  const things: Thing[] = [];
  const covers: Cover[] = [];
  let id = 1;

  // 1. covers, spread over the scene
  for (let i = 0; i < cfg.covers; i++) {
    for (let k = 0; k < 60; k++) {
      const x = 50 + r() * (W - 100);
      const y = 110 + r() * (H - 160);
      if (covers.every((c) => Math.hypot(c.x - x, c.y - y) > 86)) {
        covers.push({ id: id++, art: loc.covers[i % loc.covers.length], x, y, s: 0.95 + r() * 0.35, flip: r() < 0.5 });
        break;
      }
    }
  }

  // 2. wanted things: the first few hide behind covers, peeking out
  const free = [...covers];
  const hideBehind = (art: string, s: number) => {
    if (!free.length) return false;
    const c = free.splice(Math.floor(r() * free.length), 1)[0];
    const half = 50 * c.s;
    // peek out of the top or one side, about half hidden
    const side = art === 'yumoriMini' ? (r() < 0.6 ? 0 : r() < 0.5 ? -1 : 1) : Math.floor(r() * 3) - 1;
    const x = c.x + side * half * (0.62 + r() * 0.12);
    const y = c.y - (side === 0 ? half * (0.62 + r() * 0.1) : half * (0.05 + r() * 0.3));
    things.push({ id: id++, art, x, y, s, rot: (r() - 0.5) * 16, flip: r() < 0.5, target: true });
    return true;
  };
  const placeFree = (art: string, s: number, target: boolean, minD: number) => {
    for (let k = 0; k < 80; k++) {
      const x = 28 + r() * (W - 56);
      const y = 56 + r() * (H - 90);
      if (things.every((t) => Math.hypot(t.x - x, t.y - y) > minD * (target || t.target ? 1 : 0.55))) {
        things.push({ id: id++, art, x, y, s, rot: (r() - 0.5) * 24, flip: r() < 0.5, target });
        return true;
      }
    }
    return false;
  };
  hideBehind('yumoriMini', 0.34) || placeFree('yumoriMini', 0.34, true, 44);
  targets.forEach((a, i) => {
    const s = cfg.targetScale + r() * 0.06;
    if (!(i < cfg.hidden && hideBehind(a, s))) placeFree(a, s, true, 46);
  });

  // 3. lots of clutter, allowed to overlap a little
  for (let i = 0; i < cfg.distractors; i++) placeFree(others[i % others.length], 0.3 + r() * 0.22, false, 30);

  // draw back-to-front by y; covers are drawn on top of the small things
  things.sort((a, b) => a.y - b.y);
  covers.sort((a, b) => a.y - b.y);
  return { things, covers, targets: [...targets, 'yumoriMini'], level: cfg.level, silhouettes: cfg.silhouettes };
}

function Backdrop({ loc }: { loc: SeekLocation }) {
  return (
    <>
      <defs>
        <linearGradient id={`seek-sky-${loc.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={loc.sky[0]} />
          <stop offset="1" stopColor={loc.sky[1]} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#seek-sky-${loc.id})`} />
      {loc.id === 'sky' && Array.from({ length: 30 }, (_, i) => <circle key={i} cx={(i * 83) % W} cy={(i * 47) % 300} r={i % 5 === 0 ? 2 : 1.1} fill="#fff" opacity={0.7} />)}
      {loc.id === 'cozy' || loc.id === 'bakery' ? (
        <>
          <rect y={0} width={W} height={150} fill={loc.sky[0]} />
          {Array.from({ length: 10 }, (_, i) => <rect key={i} x={i * 36} y={0} width={18} height={150} fill="#fff" opacity={0.25} />)}
          <rect y={150} width={W} height={H - 150} fill={loc.ground[0]} />
          {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M0 ${170 + i * 28} H${W}`} stroke={loc.ground[1]} strokeWidth={2} opacity={0.5} />)}
        </>
      ) : (
        <>
          <path d={`M0 170 C 90 130 170 150 240 165 C 300 178 330 150 360 155 L360 480 L0 480Z`} fill={loc.ground[0]} />
          <path d={`M0 300 C 100 270 200 310 360 285 L360 480 L0 480Z`} fill={loc.ground[1]} opacity={0.7} />
        </>
      )}
    </>
  );
}

function Round({ loc, onExit, onNext }: { loc: SeekLocation; onExit: () => void; onNext: () => void }) {
  const { t, sfx, voice, update, awardStars, track, progress } = useApp();
  const cleared = progress.seek.cleared[loc.id] ?? 0;
  const [{ things, covers, targets, level, silhouettes }] = useState(() => makeScene(loc, cleared, Date.now()));
  const [found, setFound] = useState<Set<string>>(() => new Set());
  const [misses, setMisses] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintOn, setHintOn] = useState<string | null>(null);
  const [shake, setShake] = useState<number | null>(null);
  const [won, setWon] = useState<null | { stars: number; earned: number }>(null);
  const [leave, setLeave] = useState(false);
  const done = found.size === targets.length;
  const [seconds] = useTimer(!done);
  const finished = useRef(false);
  const [result, setResult] = useState<null | { stars: number; earned: number }>(null);

  useEffect(() => {
    if (!result) return;
    const id = window.setTimeout(() => setWon(result), 900);
    return () => window.clearTimeout(id);
  }, [result]);

  const tapThing = (th: Thing) => {
    if (done) return;
    if (th.target && !found.has(th.art)) {
      setFound((f) => new Set(f).add(th.art));
      if (th.art === 'yumoriMini') {
        sfx('special');
        voice('laugh');
      } else sfx('found');
      if (hintOn === th.art) setHintOn(null);
      return;
    }
    if (th.target) return;
    sfx('wrong');
    setMisses((m) => m + 1);
    setShake(th.id);
    window.setTimeout(() => setShake(null), 400);
  };

  const useHint = () => {
    if (hints >= SEEK_HINTS || done) return;
    const left = targets.filter((a) => !found.has(a));
    if (!left.length) return;
    sfx('hint');
    setHints((h) => h + 1);
    setHintOn(left[Math.floor(Math.random() * left.length)]);
    window.setTimeout(() => setHintOn(null), 2600);
  };

  useEffect(() => {
    if (!done || finished.current) return;
    finished.current = true;
    const stars = seekRating(seconds, targets.length, misses, hints);
    const first = !progress.seek.cleared[loc.id];
    const earned = stars + (first ? 2 : 0);
    update((p) => ({
      ...p,
      seek: {
        cleared: { ...p.seek.cleared, [loc.id]: (p.seek.cleared[loc.id] ?? 0) + 1 },
        found: [...new Set([...p.seek.found, ...targets.filter((a) => a !== 'yumoriMini')])],
        yumoriFound: p.seek.yumoriFound + 1,
        bestTime: { ...p.seek.bestTime, [loc.id]: Math.min(p.seek.bestTime[loc.id] ?? Infinity, seconds) },
      },
    }));
    awardStars(earned);
    track('hidden', targets.length);
    setResult({ stars, earned });
  }, [done, seconds, targets, misses, hints, loc.id, progress.seek.cleared, update, awardStars, track]);

  const nextIdx = SEEK_LOCATIONS.findIndex((l) => l.id === loc.id) + 1;

  return (
    <div className="game-screen seek-game">
      <GameHeader title={t.games.seek.name} onBack={() => (done ? onExit() : setLeave(true))}>
        <span className="stat"><small>{t.common.time}</small><b>{formatTime(seconds)}</b></span>
        <span className="stat"><small>{t.seek.level}</small><b>{level + 1}</b></span>
        <button className="btn btn-soft btn-small hint-btn" onClick={useHint} disabled={hints >= SEEK_HINTS || done}>
          <IconBulb size={16} /> {SEEK_HINTS - hints}
        </button>
      </GameHeader>

      <div className="seek-targets" role="list" aria-label={t.seek.findThese}>
        {targets.map((a) => (
          <motion.span key={a} data-art={a} role="listitem" className={`seek-target ${found.has(a) ? 'got' : ''} ${a === 'yumoriMini' ? 'yumori' : ''} ${silhouettes && a !== 'yumoriMini' && !found.has(a) ? 'shape' : ''}`} animate={found.has(a) ? { scale: [1, 1.3, 1] } : {}} aria-label={`${a === 'yumoriMini' ? 'Yumori' : t.seek.thing}${found.has(a) ? ' ✓' : ''}`}>
            <ArtIcon id={a} size={34} />
            {found.has(a) && <span className="tick">✓</span>}
          </motion.span>
        ))}
      </div>

      <div className="seek-scene">
        <svg viewBox={`0 0 ${W} ${H}`} className={done ? 'done' : ''}>
          <Backdrop loc={loc} />
          {things.map((th) => {
            const isFound = th.target && found.has(th.art);
            return (
              <g
                key={th.id}
                transform={`translate(${th.x} ${th.y})`}
                className={`seek-thing ${isFound ? 'found' : ''} ${shake === th.id ? 'shake' : ''} ${th.art === 'yumoriMini' ? 'peek' : ''}`}
                onPointerDown={(e) => { e.stopPropagation(); tapThing(th); }}
              >
                <g transform={`rotate(${th.rot}) scale(${th.flip ? -th.s : th.s} ${th.s})`}>
                  {/* animate an inner group so the animation never replaces the size above */}
                  <g className="seek-anim">
                    <Art id={th.art} />
                  </g>
                </g>
                {!th.target && <circle r={18} fill="transparent" />}
              </g>
            );
          })}
          {/* the big things in front: purely scenery, taps go through them */}
          {covers.map((c) => (
            <g key={c.id} transform={`translate(${c.x} ${c.y}) scale(${c.flip ? -c.s : c.s} ${c.s})`} pointerEvents="none" className="seek-cover">
              <Art id={c.art} />
            </g>
          ))}
          {/* found rings, hints and the wanted things' tap areas sit above everything */}
          {things.filter((th) => th.target).map((th) => {
            const isFound = found.has(th.art);
            return (
              <g key={`t${th.id}`} transform={`translate(${th.x} ${th.y})`} data-art={th.art} data-target="1" className="seek-hit">
                {isFound && <circle r={30} className="found-ring" fill="none" stroke="#ff8fb1" strokeWidth={4} pointerEvents="none" />}
                {hintOn === th.art && <circle r={40} className="hint-ring" fill="rgba(255, 246, 176, 0.4)" stroke="#ffd34d" strokeWidth={4} strokeDasharray="8 6" pointerEvents="none" />}
                {!isFound && <circle r={26} fill="transparent" onPointerDown={(e) => { e.stopPropagation(); tapThing(th); }} />}
              </g>
            );
          })}
        </svg>
      </div>
      <p className="muted-text center">{silhouettes ? t.seek.shapesHelp : t.seek.help}</p>

      <WinScreen
        open={!!won}
        title={t.seek.winTitle}
        body={t.seek.winBody(formatTime(seconds), misses)}
        stars={won?.stars}
        earned={won?.earned}
        expression="giggle"
        primary={nextIdx < SEEK_LOCATIONS.length && (progress.seek.cleared[loc.id] ?? 0) >= 1 ? { label: t.seek.nextPlace, onClick: onNext } : { label: t.common.playAgain, onClick: onExit }}
        secondary={{ label: t.common.menu, onClick: onExit }}
      />
      <ConfirmModal open={leave} title={t.common.leaveTitle} body={t.common.leaveBody} confirmLabel={t.common.leave} cancelLabel={t.common.stay} onCancel={() => setLeave(false)} onConfirm={onExit} />
    </div>
  );
}

export default function WhereIsYumori() {
  const { t, progress, sfx, markPlayed } = useApp();
  const [loc, setLoc] = useState<SeekLocation | null>(null);
  const [round, setRound] = useState(0);
  const unlocked = useMemo(() => SEEK_LOCATIONS.map((_, i) => i === 0 || (progress.seek.cleared[SEEK_LOCATIONS[i - 1].id] ?? 0) > 0), [progress.seek.cleared]);

  const start = (l: SeekLocation) => {
    sfx('start');
    markPlayed('seek');
    setLoc(l);
    setRound((r) => r + 1);
  };

  if (loc) {
    const idx = SEEK_LOCATIONS.findIndex((l) => l.id === loc.id);
    return (
      <Round
        key={`${loc.id}-${round}`}
        loc={loc}
        onExit={() => setLoc(null)}
        onNext={() => start(SEEK_LOCATIONS[Math.min(idx + 1, SEEK_LOCATIONS.length - 1)])}
      />
    );
  }

  return (
    <div className="game-screen">
      <GameHeader title={t.games.seek.name} onBack={() => navigate('/game/seek')} />
      <div className="pz-menu">
        <div className="pz-menu-head">
          <Yumori expression="wink" size={84} />
          <div>
            <h2>{t.seek.choose}</h2>
            <p className="muted-text">{t.seek.foundCount(progress.seek.yumoriFound)}</p>
          </div>
        </div>
        <div className="seek-places">
          {SEEK_LOCATIONS.map((l, i) => {
            const open = unlocked[i];
            const c = progress.seek.cleared[l.id] ?? 0;
            return (
              <motion.button
                key={l.id}
                className={`seek-place ${open ? '' : 'locked'}`}
                style={{ background: `linear-gradient(180deg, ${l.sky[0]}, ${l.sky[1]} 55%, ${l.ground[0]} 55%)` }}
                onClick={() => (open ? start(l) : sfx('wrong'))}
                initial={{ opacity: 0, x: -14 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="sp-art">{l.pool.slice(0, 3).map((a) => <ArtIcon key={a} id={a} size={38} />)}</span>
                <span className="sp-text">
                  <strong>{t.world2.places[l.id].name}</strong>
                  <small>{open ? (c ? t.seek.clearedTimes(c, formatTime(progress.seek.bestTime[l.id] ?? 0)) : t.explore.new) : <><IconLock size={12} /> {t.seek.unlockHint}</>}</small>
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
