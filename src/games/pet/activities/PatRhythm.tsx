import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import type { ActivityProps } from './ActivityShell';

const BEATS = 12;
const GAP = 720; // ms between pats
const LEAD = 1400; // ring travel time
type J = { id: number; kind: 'perfect' | 'good' | 'miss' };

/** Head Pat Rhythm: a ring shrinks onto Yumori's cap — pat when it lands. */
export default function PatRhythm({ onFinish }: ActivityProps) {
  const { t, sfx, voice } = useApp();
  const start = useRef(performance.now() + 900);
  const judged = useRef<Set<number>>(new Set());
  const score = useRef(0);
  const [now, setNow] = useState(performance.now());
  const [judge, setJudge] = useState<J | null>(null);
  const [face, setFace] = useState<'idle' | 'happy' | 'sparkle' | 'curious'>('idle');
  const jid = useRef(1);
  const done = useRef(false);
  const ticked = useRef<Set<number>>(new Set());

  const beatAt = (i: number) => start.current + LEAD + i * GAP;

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const n = performance.now();
      setNow(n);
      for (let i = 0; i < BEATS; i++) {
        // soft count-in click as the ring lands
        if (!ticked.current.has(i) && n >= beatAt(i) - 10) {
          ticked.current.add(i);
          sfx('tap', { pitch: 1.4 });
        }
        if (!judged.current.has(i) && n > beatAt(i) + 220) {
          judged.current.add(i);
          setJudge({ id: jid.current++, kind: 'miss' });
          setFace('curious');
        }
      }
      if (!done.current && n > beatAt(BEATS - 1) + 600) {
        done.current = true;
        onFinish(score.current, BEATS * 2);
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pat = () => {
    const n = performance.now();
    let best = -1;
    let bestD = Infinity;
    for (let i = 0; i < BEATS; i++) {
      if (judged.current.has(i)) continue;
      const d = Math.abs(n - beatAt(i));
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    if (best < 0 || bestD > 260) return;
    judged.current.add(best);
    const kind: J['kind'] = bestD < 90 ? 'perfect' : bestD < 190 ? 'good' : 'miss';
    score.current += kind === 'perfect' ? 2 : kind === 'good' ? 1 : 0;
    setJudge({ id: jid.current++, kind });
    setFace(kind === 'perfect' ? 'sparkle' : kind === 'good' ? 'happy' : 'curious');
    if (kind !== 'miss') {
      sfx(kind === 'perfect' ? 'perfect' : 'good');
      if (kind === 'perfect' && Math.random() < 0.35) voice('happy');
    }
  };

  const rings = Array.from({ length: BEATS }, (_, i) => i).filter((i) => !judged.current.has(i) && now > beatAt(i) - LEAD && now < beatAt(i) + 220);
  const beatNo = Math.min(BEATS, judged.current.size);

  return (
    <div className="act-pat" onPointerDown={pat} role="button" tabIndex={0} onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && pat()} aria-label={t.pet.play.names.patRhythm}>
      <p className="act-round">♪ {beatNo}/{BEATS} · ★ {score.current}</p>
      <div className="act-pat-stage">
        <div className="act-pat-target" />
        {rings.map((i) => {
          const p = Math.max(0, Math.min(1.15, 1 - (beatAt(i) - now) / LEAD));
          return <span key={i} className="act-pat-ring" style={{ transform: `translate(-50%, -50%) scale(${3 - p * 2})`, opacity: Math.min(1, p * 2) }} />;
        })}
        <motion.div key={judge?.id} animate={judge && judge.kind !== 'miss' ? { scaleY: [1, 0.88, 1.04, 1] } : {}} transition={{ duration: 0.3 }} style={{ transformOrigin: '50% 95%' }}>
          <Yumori expression={face} size={170} />
        </motion.div>
        <AnimatePresence>
          {judge && (
            <motion.span key={judge.id} className={`act-judge ${judge.kind}`} initial={{ y: 0, opacity: 1, scale: 0.8 }} animate={{ y: -30, opacity: 0, scale: 1.1 }} transition={{ duration: 0.7 }}>
              {judge.kind === 'perfect' ? t.pet.play.patPerfect : judge.kind === 'good' ? t.pet.play.patGood : t.pet.play.patMiss}
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
