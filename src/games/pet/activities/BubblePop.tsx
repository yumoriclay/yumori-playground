import { useEffect, useRef, useState } from 'react';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import type { ActivityProps } from './ActivityShell';

const TIME = 25;
type B = { id: number; x: number; s: number; d: number; gold: boolean; popped?: boolean };

/** Bubble Pop: Yumori blows bubbles, tap them before they float away. */
export default function BubblePop({ onFinish }: ActivityProps) {
  const { t, sfx, voice } = useApp();
  const [bubbles, setBubbles] = useState<B[]>([]);
  const [left, setLeft] = useState(TIME);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const nid = useRef(1);
  const done = useRef(false);

  useEffect(() => {
    const spawn = window.setInterval(() => {
      setBubbles((b) => [
        ...b.filter((x) => !x.popped).slice(-14),
        { id: nid.current++, x: 15 + Math.random() * 70, s: 44 + Math.random() * 30, d: 3.6 + Math.random() * 1.8, gold: Math.random() < 0.1 },
      ]);
      sfx('bubble');
    }, 650);
    const clock = window.setInterval(() => setLeft((l) => l - 1), 1000);
    return () => {
      window.clearInterval(spawn);
      window.clearInterval(clock);
    };
  }, [sfx]);

  useEffect(() => {
    if (left <= 0 && !done.current) {
      done.current = true;
      onFinish(scoreRef.current, 30);
    }
  }, [left, onFinish]);

  const pop = (b: B) => {
    if (b.popped) return;
    const add = b.gold ? 3 : 1;
    scoreRef.current += add;
    setScore(scoreRef.current);
    sfx(b.gold ? 'sparkle' : 'pop', { pitch: 0.9 + Math.random() * 0.3 });
    if (b.gold) voice('happy');
    setBubbles((all) => all.map((x) => (x.id === b.id ? { ...x, popped: true } : x)));
    window.setTimeout(() => setBubbles((all) => all.filter((x) => x.id !== b.id)), 260);
  };

  return (
    <div className="act-bubbles">
      <p className="act-round">⏱ {t.pet.play.timeLeft(Math.max(0, left))} · ★ {score}</p>
      <div className="act-field">
        {bubbles.map((b) => (
          <button
            key={b.id}
            className={`act-bubble ${b.gold ? 'gold' : ''} ${b.popped ? 'popped' : ''}`}
            style={{ left: `${b.x}%`, width: b.s, height: b.s, animationDuration: `${b.d}s` }}
            onPointerDown={() => pop(b)}
            onAnimationEnd={() => setBubbles((all) => all.filter((x) => x.id !== b.id))}
            aria-label="bubble"
          />
        ))}
        <div className="act-bubble-yumori">
          <Yumori expression="cozy" size={120} />
        </div>
      </div>
    </div>
  );
}
