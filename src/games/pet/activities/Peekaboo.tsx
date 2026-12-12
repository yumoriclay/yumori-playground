import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import type { ActivityProps } from './ActivityShell';

const ROUNDS = 5;
const stroke = { stroke: '#6b4a5a', strokeWidth: 4, strokeLinejoin: 'round' as const };

/** Little hands over Yumori's eyes (drawn on top of the mascot). */
const HANDS = (
  <g>
    <ellipse cx="72" cy="140" rx="20" ry="15" fill="#fff4e3" {...stroke} transform="rotate(-12 72 140)" />
    <ellipse cx="128" cy="140" rx="20" ry="15" fill="#fff4e3" {...stroke} transform="rotate(12 128 140)" />
  </g>
);

/** Peekaboo: tap in the short moment Yumori peeks out. */
export default function Peekaboo({ onFinish }: ActivityProps) {
  const { t, sfx, voice } = useApp();
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'hide' | 'peek' | 'yay' | 'missed'>('hide');
  const [msg, setMsg] = useState<string>(t.pet.play.peekWait);
  const score = useRef(0);
  const timer = useRef(0);
  const peekAt = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    window.clearTimeout(timer.current);
    if (phase === 'hide') {
      setMsg(t.pet.play.peekWait);
      timer.current = window.setTimeout(() => {
        setPhase('peek');
        peekAt.current = performance.now();
        sfx('pop');
      }, 1100 + Math.random() * 2400);
    } else if (phase === 'peek') {
      timer.current = window.setTimeout(() => {
        setPhase('missed');
        voice('giggleSleep');
      }, 1100);
    } else {
      timer.current = window.setTimeout(() => {
        if (round >= ROUNDS) onFinish(score.current, ROUNDS);
        else {
          setRound((r) => r + 1);
          setPhase('hide');
        }
      }, 1100);
    }
  }, [phase, round, onFinish, sfx, voice, t]);

  const tap = () => {
    if (phase === 'hide') {
      setMsg(t.pet.play.peekEarly);
      voice('shy');
      return;
    }
    if (phase !== 'peek') return;
    score.current += 1;
    setMsg(t.pet.play.peekNow);
    voice('laugh');
    sfx('bubble');
    setPhase('yay');
  };

  const face = phase === 'peek' ? 'surprised' : phase === 'yay' ? 'laugh' : phase === 'missed' ? 'giggle' : 'happy';
  return (
    <div className="act-peek" onPointerDown={tap} role="button" tabIndex={0} aria-label={t.pet.play.peekNow} onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && tap()}>
      <p className="act-round">{t.pet.play.round(round, ROUNDS)} · ★ {score.current}</p>
      <motion.div animate={phase === 'peek' ? { y: [0, -16, 0], scale: [1, 1.08, 1] } : phase === 'yay' ? { rotate: [0, -8, 8, 0] } : { y: [0, 3, 0] }} transition={phase === 'hide' ? { repeat: Infinity, duration: 1.2 } : { duration: 0.45 }}>
        <Yumori expression={face} size={170} over={phase === 'hide' ? HANDS : undefined} />
      </motion.div>
      <AnimatePresence mode="wait">
        <motion.p key={msg + phase} className={`act-msg ${phase === 'yay' ? 'good' : ''}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {phase === 'peek' ? t.pet.play.peekNow : msg}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
