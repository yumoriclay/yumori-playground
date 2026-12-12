import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Yumori from '../../../components/Yumori';
import { ArtIcon } from '../../../assets/art/art';
import type { ActivityProps } from './ActivityShell';

const SPOTS = ['bush', 'toyBox', 'armchair', 'plantPot', 'cushion', 'bookshelf'];
const ROUNDS = 3;

/** Hide and Seek: Yumori hides behind one of the things in the room. */
export default function HideSeek({ onFinish }: ActivityProps) {
  const { t, sfx, voice } = useApp();
  const [round, setRound] = useState(1);
  const [phase, setPhase] = useState<'count' | 'seek' | 'found'>('count');
  const [count, setCount] = useState(3);
  const [spot, setSpot] = useState(() => Math.floor(Math.random() * SPOTS.length));
  const [tried, setTried] = useState<number[]>([]);
  const [rustle, setRustle] = useState(0);
  const [msg, setMsg] = useState('');
  const score = useRef(0);

  // count down, then Yumori is hidden
  useEffect(() => {
    if (phase !== 'count') return;
    if (count <= 0) {
      setPhase('seek');
      setMsg(t.pet.play.seekFind);
      sfx('rustle');
      return;
    }
    const id = window.setTimeout(() => {
      setCount((c) => c - 1);
      sfx('tap', { pitch: 1 + count * 0.1 });
    }, 700);
    return () => window.clearTimeout(id);
  }, [phase, count, sfx, t]);

  // the hiding place rustles now and then (a gentle hint)
  useEffect(() => {
    if (phase !== 'seek') return;
    const id = window.setInterval(() => {
      setRustle((r) => r + 1);
      sfx('rustle', { pitch: 1.2 });
    }, 3200);
    return () => window.clearInterval(id);
  }, [phase, sfx]);

  const pick = (i: number) => {
    if (phase !== 'seek' || tried.includes(i)) return;
    if (i === spot) {
      score.current += Math.max(1, 3 - tried.length);
      setPhase('found');
      setMsg(t.pet.play.seekFound);
      sfx('found');
      voice('laugh');
      window.setTimeout(() => {
        if (round >= ROUNDS) onFinish(score.current, ROUNDS * 3);
        else {
          setRound((r) => r + 1);
          setTried([]);
          setSpot((s) => (s + 1 + Math.floor(Math.random() * (SPOTS.length - 1))) % SPOTS.length);
          setCount(3);
          setPhase('count');
        }
      }, 1500);
    } else {
      setTried((x) => [...x, i]);
      setMsg(t.pet.play.seekNope);
      sfx('miss');
    }
  };

  return (
    <div className="act-seek">
      <p className="act-round">{t.pet.play.round(round, ROUNDS)} · ★ {score.current}</p>
      <div className="act-seek-top">
        {phase === 'count' ? (
          <motion.div key={count} className="act-seek-count" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
            <Yumori expression="wink" size={58} /> <b>{count > 0 ? count : '…'}</b>
          </motion.div>
        ) : (
          <p className="act-msg">{msg}</p>
        )}
      </div>
      <div className="act-seek-grid">
        {SPOTS.map((s, i) => {
          const here = i === spot;
          return (
            <motion.button
              key={s}
              className={`act-spot ${tried.includes(i) ? 'tried' : ''}`}
              onClick={() => pick(i)}
              disabled={phase !== 'seek' || tried.includes(i)}
              animate={tried.includes(i) ? { x: [0, -6, 6, 0] } : {}}
              transition={{ duration: 0.4 }}
              aria-label={t.pet.room.names[s] ?? s}
            >
              {here && phase === 'found' && (
                <motion.span className="act-spot-yumori" initial={{ y: 20, opacity: 0 }} animate={{ y: -26, opacity: 1 }}>
                  <Yumori expression="laugh" size={64} />
                </motion.span>
              )}
              <motion.span
                key={here && phase === 'seek' ? rustle : 'still'}
                className="act-spot-art"
                animate={here && phase === 'seek' && rustle ? { rotate: [0, -7, 7, -4, 0], y: [0, -3, 0] } : {}}
                transition={{ duration: 0.55 }}
              >
                <ArtIcon id={s} size={64} />
              </motion.span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
