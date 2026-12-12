import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import WinScreen from '../../components/WinScreen';
import StarRow from '../../components/StarRow';
import Yumori from '../../components/Yumori';
import { ArtIcon, STAR_PATH } from '../../assets/art/art';
import { IconBulb, IconLock, IconStar } from '../../components/Icons';
import { H, MAX_HINTS, Place, SCENES, W, hintRating, type Scene } from './scenes';
import './stars.css';

function SceneSelect({ onPick }: { onPick: (i: number) => void }) {
  const { t, progress } = useApp();
  return (
    <div className="scene-select">
      <p className="hint-text">{t.stars.howTo}</p>
      <div className="scene-grid">
        {SCENES.map((s, i) => {
          const rec = progress.stars.scenes[s.id];
          const unlocked = i === 0 || !!progress.stars.scenes[SCENES[i - 1].id]?.done;
          return (
            <motion.button
              key={s.id}
              className={`scene-card ${unlocked ? '' : 'locked'}`}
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
              </svg>
              <span className="scene-card-label">
                <strong>{t.stars.scenes[s.id]}</strong>
                {unlocked ? (
                  rec?.done ? <StarRow value={rec.best} size={14} animate={false} /> : <small>{s.stars.length} ★</small>
                ) : (
                  <small className="lock-line"><IconLock size={14} /> {t.collection.locked}</small>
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

function Play({ scene, onExit, onNext }: { scene: Scene; onExit: () => void; onNext: (() => void) | null }) {
  const { t, sfx, update, awardStars, track } = useApp();
  const [found, setFound] = useState<number[]>([]);
  const [hints, setHints] = useState(0);
  const [hinted, setHinted] = useState<number | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [won, setWon] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const bid = useRef(0);
  const total = scene.stars.length;
  const left = total - found.length;

  useEffect(() => {
    if (hinted === null) return;
    const id = window.setTimeout(() => setHinted(null), 2600);
    return () => window.clearTimeout(id);
  }, [hinted]);

  const addBurst = (x: number, y: number, miss = false) => {
    const id = bid.current++;
    setBursts((b) => [...b.slice(-6), { id, x, y, miss }]);
    window.setTimeout(() => setBursts((b) => b.filter((q) => q.id !== id)), 900);
  };

  const tapStar = (i: number) => {
    if (found.includes(i) || won !== null) return;
    const s = scene.stars[i];
    sfx('star');
    window.setTimeout(() => sfx('sparkle'), 90);
    addBurst(s.x, s.y);
    track('findStar');
    if (hinted === i) setHinted(null);
    const next = [...found, i];
    setFound(next);
    if (next.length === total) {
      const rating = hintRating(hints);
      update((p) => {
        const prev = p.stars.scenes[scene.id];
        return { ...p, stars: { scenes: { ...p.stars.scenes, [scene.id]: { done: true, best: Math.max(rating, prev?.best ?? 0) } } } };
      });
      awardStars(rating);
      window.setTimeout(() => setWon(rating), 900);
    }
  };

  const miss = (e: RPE<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg || (e.target as Element).closest('.hit')) return;
    const m = svg.getScreenCTM();
    if (!m) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    addBurst(pt.x, pt.y, true);
    sfx('tap');
  };

  const useHint = () => {
    if (hints >= MAX_HINTS || won !== null) return;
    const remaining = scene.stars.map((_, i) => i).filter((i) => !found.includes(i));
    if (!remaining.length) return;
    sfx('hint');
    setHints((h) => h + 1);
    setHinted(remaining[Math.floor(Math.random() * remaining.length)]);
  };

  return (
    <div className="game-screen stars-game">
      <GameHeader title={t.stars.scenes[scene.id]} onBack={onExit}>
        <span className="star-counter" aria-live="polite">
          {scene.stars.map((_, i) => (
            <motion.span key={i} className={i < found.length ? 'on' : ''} animate={i === found.length - 1 ? { scale: [1, 1.6, 1] } : {}}>
              <IconStar size={16} />
            </motion.span>
          ))}
        </span>
        <span className="stat"><b>{t.stars.remaining(left)}</b></span>
        <button className="btn btn-small btn-hint" onClick={useHint} disabled={hints >= MAX_HINTS || !left}>
          <IconBulb size={16} /> {hints >= MAX_HINTS ? t.stars.noHints : t.stars.hintsLeft(MAX_HINTS - hints)}
        </button>
      </GameHeader>

      <div className="scene-wrap">
        <motion.svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="scene-svg"
          onPointerDown={miss}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          role="img"
          aria-label={t.stars.scenes[scene.id]}
        >
          <scene.bg />
          {scene.back.map((p, k) => <Place key={`b${k}`} p={p} />)}
          {scene.stars.map((s, i) => {
            const isFound = found.includes(i);
            return (
              <g key={`s${i}`} transform={`translate(${s.x} ${s.y}) rotate(${s.rot ?? 0})`}>
                <g className={`hidden-star ${isFound ? 'found' : ''}`} style={{ animationDelay: `${(i % 5) * 0.6}s` }}>
                  <path d={STAR_PATH} transform={`scale(${s.r / 30})`} fill={isFound ? '#ffd34d' : scene.starColor} stroke="#6b4a5a" strokeWidth={isFound ? 6 : 4} strokeLinejoin="round" />
                </g>
              </g>
            );
          })}
          {scene.front.map((p, k) => <Place key={`f${k}`} p={p} />)}
          {/* found glow + hint rings drawn above everything */}
          {found.map((i) => {
            const s = scene.stars[i];
            return (
              <g key={`g${i}`} transform={`translate(${s.x} ${s.y})`} className="found-glow" pointerEvents="none">
                <circle r={s.r * 1.9} fill="#fff6b0" opacity={0.55} />
                <path d={STAR_PATH} transform={`scale(${(s.r * 1.25) / 30}) rotate(${s.rot ?? 0})`} fill="#ffd34d" stroke="#6b4a5a" strokeWidth={4} strokeLinejoin="round" />
              </g>
            );
          })}
          {hinted !== null && (
            <g transform={`translate(${scene.stars[hinted].x} ${scene.stars[hinted].y})`} pointerEvents="none">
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
          {scene.stars.map((s, i) =>
            found.includes(i) ? null : (
              <circle
                key={`h${i}`}
                className="hit"
                cx={s.x}
                cy={s.y}
                r={Math.max(22, s.r * 2)}
                fill="transparent"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  tapStar(i);
                }}
              />
            ),
          )}
        </motion.svg>
        <div className="scene-yumori" aria-hidden="true">
          <AnimatePresence mode="wait">
            <motion.div key={found.length} initial={{ y: 6, scale: 0.9 }} animate={{ y: 0, scale: 1 }}>
              <Yumori expression={found.length ? (left === 0 ? 'sparkle' : 'happy') : 'idle'} size={58} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <WinScreen
        open={won !== null}
        title={t.stars.winTitle}
        body={t.stars.winBody}
        stars={won ?? 0}
        earned={won ?? 0}
        extra={<div className="win-thumb"><ArtIcon id={scene.thumb} size={44} /> {t.stars.scenes[scene.id]}</div>}
        primary={onNext ? { label: t.stars.nextScene, onClick: onNext } : { label: t.common.menu, onClick: onExit }}
        secondary={{ label: t.stars.chooseScene, onClick: onExit }}
      />
    </div>
  );
}

export default function FindStars() {
  const { t, sfx, markPlayed } = useApp();
  const [idx, setIdx] = useState<number | null>(null);
  if (idx === null) {
    return (
      <div className="game-screen">
        <GameHeader title={t.games.stars.name} onBack={() => navigate('/game/stars')} />
        <SceneSelect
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
  return (
    <Play
      key={scene.id}
      scene={scene}
      onExit={() => setIdx(null)}
      onNext={idx < SCENES.length - 1 ? () => setIdx(idx + 1) : null}
    />
  );
}
