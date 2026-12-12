import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion, type TargetAndTransition } from 'framer-motion';
import Yumori, { type Expression } from '../Yumori';
import { useApp } from '../../context/AppContext';
import { useYumoriBehavior, type Mood } from './useYumoriBehavior';
import { OutfitLayers } from '../../games/dress/outfit';
import './living.css';

const FACE: Record<Mood, Expression> = {
  idle: 'idle', happy: 'happy', laugh: 'laugh', excited: 'excited', curious: 'curious', shy: 'shy', love: 'love',
  surprised: 'surprised', wink: 'wink', sleepy: 'sleepy', sleeping: 'asleep', dizzy: 'dizzy', fainted: 'fainted',
  waking: 'yawn', recover: 'sparkle',
};

const ANIM: Record<Mood, TargetAndTransition> = {
  idle: { y: 0, x: 0, rotate: 0, scaleX: 1, scaleY: 1, transition: { type: 'spring', stiffness: 160, damping: 16 } },
  happy: { y: [0, -28, 0, -8, 0], scaleY: [1, 0.9, 1.06, 0.97, 1], scaleX: [1, 1.06, 0.96, 1.02, 1], rotate: 0, x: 0, transition: { duration: 0.75, ease: 'easeOut' } },
  wink: { rotate: [0, -6, 0], y: [0, -6, 0], x: 0, transition: { duration: 0.5 } },
  laugh: { rotate: [0, -5, 5, -4, 4, 0], y: [0, -8, 0, -8, 0, 0], x: 0, transition: { duration: 0.8 } },
  excited: { y: [0, -24, 0, -24, 0, -18, 0], scaleY: [1, 0.88, 1.05, 0.88, 1.05, 0.9, 1], rotate: [0, -4, 4, -4, 4, 0, 0], x: 0, transition: { duration: 1.1 } },
  surprised: { y: [0, -18, 0], scale: [1, 1.1, 1], rotate: 0, x: 0, transition: { duration: 0.45 } },
  curious: { rotate: 9, x: 5, y: 0, transition: { type: 'spring', stiffness: 160, damping: 12 } },
  shy: { rotate: -7, x: -9, y: 2, scaleY: 0.97, transition: { type: 'spring', stiffness: 160, damping: 14 } },
  love: { scale: [1, 1.07, 1, 1.05, 1], rotate: 0, x: 0, y: 0, transition: { duration: 0.9 } },
  sleepy: { rotate: -4, y: 4, x: 0, scaleY: 0.97, transition: { duration: 1.4, ease: 'easeInOut' } },
  sleeping: { rotate: -5, x: 0, y: [6, 9, 6], scaleY: [0.97, 0.94, 0.97], transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' } },
  dizzy: { rotate: [-8, 8, -8], x: [-5, 5, -5], y: 0, transition: { duration: 0.65, repeat: Infinity, ease: 'easeInOut' } },
  fainted: { rotate: -80, y: 34, x: -18, scaleY: 1, transition: { type: 'spring', stiffness: 70, damping: 11 } },
  waking: { rotate: [-40, 0, 0, 0], y: [20, 0, -4, 0], scaleY: [1, 1, 1.12, 1], scaleX: [1, 1, 0.93, 1], x: 0, transition: { duration: 1.4, times: [0, 0.35, 0.7, 1] } },
  recover: { rotate: [0, -6, 6, 0], y: [0, -10, 0], x: 0, scaleY: 1, scaleX: 1, transition: { duration: 0.7 } },
};

interface Props {
  size?: number;
  /** show a speech bubble with lines from the translation file */
  speech?: boolean;
  canSleep?: boolean;
  className?: string;
  children?: ReactNode;
}

let particleId = 1;

function LivingYumori({ size = 176, speech = true, canSleep = true, className = '' }: Props) {
  const { t, voice, update, track, progress } = useApp();
  const reduced = useReducedMotion();
  const [line, setLine] = useState<string | null>(null);
  const [particles, setParticles] = useState<{ id: number; kind: 'heart' | 'star' | 'puff' | 'note'; x: number }[]>([]);
  const lineTimer = useRef(0);

  const say = (m: Mood) => {
    if (!speech) return;
    const lines = (t.living.lines as Record<string, string[]>)[m];
    if (!lines?.length) return;
    setLine(lines[Math.floor(Math.random() * lines.length)]);
    window.clearTimeout(lineTimer.current);
    lineTimer.current = window.setTimeout(() => setLine(null), 2200);
  };

  const { mood, look, bump, handlers } = useYumoriBehavior({
    voice,
    say,
    canSleep,
    onHello: () => {
      track('hello');
      update((p) => ({ ...p, yumori: { ...p.yumori, hellos: p.yumori.hellos + 1 } }));
    },
    onDizzy: () => update((p) => ({ ...p, yumori: { ...p.yumori, dizzy: p.yumori.dizzy + 1 } })),
    onNap: () => update((p) => ({ ...p, yumori: { ...p.yumori, naps: p.yumori.naps + 1 } })),
  });

  useEffect(() => () => window.clearTimeout(lineTimer.current), []);

  // particles for the joyful moods
  useEffect(() => {
    const kind = mood === 'love' || mood === 'happy' || mood === 'shy' ? 'heart' : mood === 'excited' || mood === 'laugh' || mood === 'recover' ? 'star' : mood === 'fainted' ? 'puff' : null;
    if (!kind) return;
    const n = mood === 'excited' ? 4 : mood === 'fainted' ? 3 : 2;
    const fresh = Array.from({ length: n }, (_, i) => ({ id: particleId++, kind: kind as 'heart' | 'star' | 'puff', x: (i - (n - 1) / 2) * 34 + (Math.random() * 16 - 8) }));
    setParticles((p) => [...p.slice(-8), ...fresh]);
    const ids = new Set(fresh.map((f) => f.id));
    const id = window.setTimeout(() => setParticles((p) => p.filter((x) => !ids.has(x.id))), 1500);
    return () => window.clearTimeout(id);
  }, [mood, bump]);

  const controls = useAnimationControls();
  useEffect(() => {
    if (reduced) {
      // gentle, motion-free version: only the face changes (fainting = lying still)
      void controls.start(mood === 'fainted' ? { rotate: -80, y: 34, x: -18, transition: { duration: 0 } } : { rotate: 0, y: 0, x: 0, scale: 1, scaleX: 1, scaleY: 1, transition: { duration: 0 } });
      return;
    }
    void controls.start(ANIM[mood]);
  }, [mood, bump, controls, reduced]);

  const outfit = progress.dress.favorite?.items;

  return (
    <div className={`living-yumori ${className} mood-${mood}`} style={{ width: size }}>
      <AnimatePresence>
        {line && (
          <motion.div key={line} className="speech" initial={{ opacity: 0, y: 10, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
            {line}
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        className="yumori-btn living-btn"
        aria-label={t.living.aria}
        {...handlers}
      >
        <motion.div className="living-body" animate={controls} style={{ transformOrigin: '50% 92%' }}>
          <Yumori
            expression={FACE[mood]}
            size={size}
            wave={mood === 'idle'}
            look={look}
            {...(outfit ? OutfitLayers(outfit) : {})}
          />
          {mood === 'dizzy' && (
            <div className="dizzy-ring" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <span key={i} style={{ animationDelay: `${-i * 0.35}s` }}>★</span>)}
            </div>
          )}
        </motion.div>
        {(mood === 'sleeping' || mood === 'sleepy') && (
          <div className="sleep-zs" aria-hidden="true">
            {[0, 1, 2].map((i) => <span key={i} style={{ animationDelay: `${i * 0.9}s` }}>z</span>)}
          </div>
        )}
      </button>
      {particles.map((p) => (
        <motion.span
          key={p.id}
          className={`yu-particle p-${p.kind}`}
          initial={{ y: 0, opacity: 1, x: p.x * 0.3, scale: 0.6 }}
          animate={{ y: p.kind === 'puff' ? -30 : -110, opacity: 0, x: p.x, scale: p.kind === 'puff' ? 1.8 : 1.2 }}
          transition={{ duration: 1.3, ease: 'easeOut' }}
          aria-hidden="true"
        >
          {p.kind === 'heart' ? '♥' : p.kind === 'star' ? '✦' : '☁'}
        </motion.span>
      ))}
      <p className="sr-only" aria-live="polite">{t.living.moods[mood]}</p>
    </div>
  );
}

export default memo(LivingYumori);
