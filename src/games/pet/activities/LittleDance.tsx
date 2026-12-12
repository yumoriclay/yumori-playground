import { useEffect, useRef, useState } from 'react';
import { motion, type TargetAndTransition } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import type { ActivityProps } from './ActivityShell';

type Move = 'left' | 'right' | 'jump' | 'spin';
const MOVES: Move[] = ['left', 'right', 'jump', 'spin'];
const ICON: Record<Move, string> = { left: '◀', right: '▶', jump: '▲', spin: '⟳' };
const PITCH: Record<Move, number> = { left: 0.9, right: 1.12, jump: 1.33, spin: 1.5 };
const ANIM: Record<Move, TargetAndTransition> = {
  left: { x: [0, -46, 0], rotate: [0, -12, 0], transition: { duration: 0.5 } },
  right: { x: [0, 46, 0], rotate: [0, 12, 0], transition: { duration: 0.5 } },
  jump: { y: [0, -50, 0], scaleY: [1, 0.86, 1.08, 1], transition: { duration: 0.5 } },
  spin: { rotate: [0, 360], transition: { duration: 0.55 } },
};
const ROUNDS = 5;

/** Little Dance: Yumori shows a dance, you copy it. Sequences grow each round. */
export default function LittleDance({ onFinish }: ActivityProps) {
  const { t, sfx, voice } = useApp();
  const [seq, setSeq] = useState<Move[]>(() => Array.from({ length: 3 }, () => MOVES[Math.floor(Math.random() * 4)]));
  const [phase, setPhase] = useState<'watch' | 'you' | 'oops' | 'yay'>('watch');
  const [show, setShow] = useState<{ m: Move; n: number } | null>(null);
  const [pos, setPos] = useState(0);
  const [round, setRound] = useState(1);
  const showN = useRef(0);
  const finished = useRef(false);

  // Yumori demonstrates the sequence
  useEffect(() => {
    if (phase !== 'watch') return;
    const ids: number[] = [];
    seq.forEach((m, i) => {
      ids.push(window.setTimeout(() => {
        setShow({ m, n: ++showN.current });
        sfx('good', { pitch: PITCH[m] });
      }, 700 + i * 700));
    });
    ids.push(window.setTimeout(() => {
      setShow(null);
      setPhase('you');
      setPos(0);
    }, 700 + seq.length * 700 + 200));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [phase, seq, sfx]);

  const press = (m: Move) => {
    if (phase !== 'you') return;
    setShow({ m, n: ++showN.current });
    if (m !== seq[pos]) {
      setPhase('oops');
      sfx('miss');
      voice('laugh');
      window.setTimeout(() => {
        if (!finished.current) {
          finished.current = true;
          onFinish(round - 1, ROUNDS);
        }
      }, 1300);
      return;
    }
    sfx('good', { pitch: PITCH[m] });
    if (pos + 1 < seq.length) {
      setPos(pos + 1);
      return;
    }
    // whole sequence copied
    setPhase('yay');
    voice('happy');
    sfx('correct');
    window.setTimeout(() => {
      if (round >= ROUNDS) {
        if (!finished.current) {
          finished.current = true;
          onFinish(ROUNDS, ROUNDS);
        }
        return;
      }
      setRound(round + 1);
      setSeq((s) => [...s, MOVES[Math.floor(Math.random() * 4)]]);
      setPhase('watch');
    }, 1000);
  };

  const label = phase === 'watch' ? t.pet.play.danceWatch : phase === 'you' ? t.pet.play.danceYou : phase === 'oops' ? t.pet.play.danceOops : t.pet.play.patPerfect;

  return (
    <div className="act-dance">
      <p className="act-round">{t.pet.play.round(round, ROUNDS)}</p>
      <p className={`act-msg ${phase === 'you' ? 'good' : ''}`}>{label}</p>
      <div className="act-dance-dots" aria-hidden="true">
        {seq.map((m, i) => (
          <span key={i} className={phase === 'you' && i < pos ? 'on' : ''}>{phase === 'watch' ? '•' : phase === 'you' && i < pos ? ICON[m] : '•'}</span>
        ))}
      </div>
      <div className="act-dance-stage">
        <motion.div key={show?.n ?? 0} animate={show ? ANIM[show.m] : {}} style={{ transformOrigin: '50% 90%' }}>
          <Yumori expression={phase === 'oops' ? 'laugh' : phase === 'yay' ? 'sparkle' : show ? 'happy' : 'idle'} size={150} />
        </motion.div>
      </div>
      <div className="act-dance-pad">
        {MOVES.map((m) => (
          <button key={m} className="act-dance-btn" onClick={() => press(m)} disabled={phase !== 'you'} aria-label={t.pet.play.danceMoves[m]}>
            <span aria-hidden="true">{ICON[m]}</span>
            <small>{t.pet.play.danceMoves[m]}</small>
          </button>
        ))}
      </div>
    </div>
  );
}
