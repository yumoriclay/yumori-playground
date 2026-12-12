import { memo, useMemo } from 'react';
import { useReducedMotion } from 'framer-motion';
import type { EventDef } from '../data/events';

/**
 * Gentle seasonal particles over the world while an event runs:
 * snow, glowing lanterns, sakura petals or red-white confetti.
 * Pure CSS animation, never blocks taps, and stays still with reduced motion.
 */
function EventDecor({ deco }: { deco: EventDef['deco'] }) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: deco === 'lantern' ? 7 : 16 }, (_, i) => ({
        i,
        left: (i * 61 + 7) % 100,
        delay: -((i * 1.37) % 9),
        dur: 9 + ((i * 3) % 7),
        size: deco === 'lantern' ? 22 + (i % 3) * 6 : 7 + (i % 4) * 3,
        drift: ((i % 5) - 2) * 18,
      })),
    [deco],
  );
  return (
    <div className={`event-decor ${deco} ${reduce ? 'still' : ''}`} aria-hidden="true">
      {bits.map((b) => (
        <span
          key={b.i}
          className={`ev-bit ${deco === 'confetti' ? (b.i % 2 ? 'red' : 'white') : ''}`}
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: deco === 'confetti' ? b.size * 0.55 : b.size,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.dur}s`,
            ['--drift' as string]: `${b.drift}px`,
            top: reduce ? `${(b.i * 37) % 90}%` : undefined,
          }}
        >
          {deco === 'lantern' && (
            <svg viewBox="-12 -16 24 34" width="100%" height="100%">
              <path d="M-5 -12 H5 L7 -8 H-7Z" fill="#e9b84a" />
              <path d="M-8 -8 C -11 2 -10 8 -6 12 H6 C 10 8 11 2 8 -8Z" fill="#5fc4b0" stroke="#6b4a5a" strokeWidth={1.4} />
              <ellipse cy={2} rx={3.5} ry={5} fill="#fff6b0" />
            </svg>
          )}
        </span>
      ))}
    </div>
  );
}

export default memo(EventDecor);
