import { motion, useReducedMotion } from 'framer-motion';
import { useMemo } from 'react';

const COLORS = ['#ffc2d6', '#ffe27a', '#c9b6f2', '#a9e6c3', '#9ee3e6', '#ff9fbd'];

/** Gentle burst of confetti petals & stars. */
export default function Celebration({ count = 28 }: { count?: number }) {
  const reduce = useReducedMotion();
  const bits = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        x: (Math.random() - 0.5) * 340,
        y: -120 - Math.random() * 220,
        r: Math.random() * 540 - 270,
        c: COLORS[i % COLORS.length],
        star: i % 4 === 0,
        d: Math.random() * 0.25,
        s: 0.7 + Math.random() * 0.7,
      })),
    [count],
  );
  if (reduce) return null;
  return (
    <div className="celebration" aria-hidden="true">
      {bits.map((b) => (
        <motion.span
          key={b.id}
          className={b.star ? 'confetti star' : 'confetti'}
          style={{ background: b.star ? undefined : b.c, color: b.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.2 }}
          animate={{ x: b.x, y: [0, b.y, b.y + 380], opacity: [1, 1, 0], rotate: b.r, scale: b.s }}
          transition={{ duration: 2.2, delay: b.d, ease: [0.2, 0.7, 0.4, 1] }}
        >
          {b.star ? '★' : null}
        </motion.span>
      ))}
    </div>
  );
}
