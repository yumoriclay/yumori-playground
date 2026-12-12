import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import { ArtIcon } from '../../../assets/art/art';
import type { ActivityProps } from './ActivityShell';

const TIME = 25;
type S = { id: number; x: number; y: number; v: number; gold: boolean };

/** Catch the Star: slide Yumori left and right, catch stars on its cap. */
export default function CatchStar({ onFinish }: ActivityProps) {
  const { t, sfx, voice } = useApp();
  const field = useRef<HTMLDivElement>(null);
  const px = useRef(50);
  const target = useRef(50);
  const stars = useRef<S[]>([]);
  const [, setFrame] = useState(0);
  const [left, setLeft] = useState(TIME);
  const [score, setScore] = useState(0);
  const [catchFx, setCatchFx] = useState(0);
  const scoreRef = useRef(0);
  const nid = useRef(1);
  const done = useRef(false);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let spawnIn = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      px.current += (target.current - px.current) * Math.min(1, dt * 12);
      spawnIn -= dt;
      if (spawnIn <= 0) {
        spawnIn = 0.55 + Math.random() * 0.4;
        stars.current.push({ id: nid.current++, x: 8 + Math.random() * 84, y: -8, v: 26 + Math.random() * 16, gold: Math.random() < 0.12 });
      }
      const kept: S[] = [];
      for (const s of stars.current) {
        s.y += s.v * dt;
        if (s.y > 72 && s.y < 84 && Math.abs(s.x - px.current) < 11) {
          const add = s.gold ? 3 : 1;
          scoreRef.current += add;
          setScore(scoreRef.current);
          setCatchFx((c) => c + 1);
          sfx(s.gold ? 'sparkle' : 'catch', { pitch: 0.95 + Math.random() * 0.2 });
          if (s.gold) voice('happy');
          continue;
        }
        if (s.y < 104) kept.push(s);
      }
      stars.current = kept;
      setFrame((f) => (f + 1) % 1000000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const clock = window.setInterval(() => setLeft((l) => l - 1), 1000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(clock);
    };
  }, [sfx, voice]);

  useEffect(() => {
    if (left <= 0 && !done.current) {
      done.current = true;
      onFinish(scoreRef.current, 34);
    }
  }, [left, onFinish]);

  const aim = (e: RPE<HTMLDivElement>) => {
    const r = field.current?.getBoundingClientRect();
    if (!r) return;
    target.current = Math.max(8, Math.min(92, ((e.clientX - r.left) / r.width) * 100));
  };

  return (
    <div className="act-catch">
      <p className="act-round">⏱ {t.pet.play.timeLeft(Math.max(0, left))} · ★ {score}</p>
      <div
        ref={field}
        className="act-field act-catch-field"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); aim(e); }}
        onPointerMove={aim}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') target.current = Math.max(8, target.current - 12);
          if (e.key === 'ArrowRight') target.current = Math.min(92, target.current + 12);
        }}
        aria-label={t.pet.play.desc.catch}
      >
        {stars.current.map((s) => (
          <span key={s.id} className="act-star" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
            <ArtIcon id={s.gold ? 'starRainbow' : 'star'} size={s.gold ? 40 : 32} />
          </span>
        ))}
        <div className="act-catcher" style={{ left: `${px.current}%` }}>
          <Yumori key={catchFx} expression={catchFx ? 'happy' : 'idle'} size={86} />
        </div>
      </div>
    </div>
  );
}
