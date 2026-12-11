import { motion } from 'framer-motion';
import { IconStar } from './Icons';

export default function StarRow({ value, max = 3, size = 40, animate = true }: { value: number; max?: number; size?: number; animate?: boolean }) {
  return (
    <div className="star-row" aria-label={`${value} / ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <motion.span
          key={i}
          className={i < value ? 'on' : 'off'}
          initial={animate ? { scale: 0, rotate: -60 } : false}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ delay: animate ? 0.3 + i * 0.22 : 0, type: 'spring', stiffness: 300, damping: 12 }}
          style={{ marginTop: i === 1 && max === 3 ? -10 : 0 }}
        >
          <IconStar size={size} />
        </motion.span>
      ))}
    </div>
  );
}
