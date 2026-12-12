import { memo, useEffect, useRef, type PointerEvent as RPE } from 'react';
import { motion, useAnimationControls, useReducedMotion, type TargetAndTransition } from 'framer-motion';
import Yumori, { type Expression } from '../../components/Yumori';
import type { PetMood } from './usePetBrain';

export type Zone = 'head' | 'cheek' | 'hand' | 'belly' | 'body';

export type Gesture =
  | { kind: 'tap'; zone: Zone }
  | { kind: 'holdStart'; zone: Zone }
  | { kind: 'holdEnd'; zone: Zone }
  | { kind: 'handStart' }
  | { kind: 'handEnd' }
  | { kind: 'stroke'; zone: Zone }
  | { kind: 'tilt'; amount: number }
  | { kind: 'tiltEnd' }
  | { kind: 'carryStart' }
  | { kind: 'carryMove'; clientX: number; clientY: number }
  | { kind: 'carryEnd' }
  | { kind: 'rub'; clientX: number; clientY: number; dist: number };

export const FACE: Record<PetMood, Expression> = {
  idle: 'idle', happy: 'happy', veryHappy: 'sparkle', shy: 'shy', curious: 'curious', sleepy: 'sleepy', sleeping: 'asleep',
  waking: 'yawn', hungry: 'hungry', sad: 'sad', grumpy: 'grumpy', excited: 'excited', dizzy: 'dizzy', surprised: 'surprised',
  loved: 'love', eating: 'chew', drinking: 'cozy', playing: 'laugh', sneezing: 'sneeze', laughing: 'laugh', fainted: 'fainted',
  recovering: 'sparkle', relaxed: 'cozy', carried: 'giggle', pinched: 'blush', yawning: 'yawn', waving: 'happy',
  stretching: 'yawn', sitting: 'cozy', scratching: 'curious', walking: 'idle', dancing: 'happy', sour: 'sour',
};

const spring = { type: 'spring' as const, stiffness: 170, damping: 15 };
const ANIM: Record<PetMood, TargetAndTransition> = {
  idle: { y: 0, rotate: 0, scaleX: 1, scaleY: 1, transition: spring },
  happy: { y: [0, -26, 0, -8, 0], scaleY: [1, 0.9, 1.06, 0.97, 1], scaleX: [1, 1.06, 0.96, 1.02, 1], rotate: 0, transition: { duration: 0.75 } },
  veryHappy: { y: [0, -34, 0, -22, 0, -10, 0], scaleY: [1, 0.88, 1.08, 0.9, 1.05, 0.95, 1], rotate: [0, -6, 6, -4, 4, 0, 0], transition: { duration: 1.2 } },
  excited: { y: [0, -24, 0, -24, 0, -18, 0], scaleY: [1, 0.88, 1.05, 0.88, 1.05, 0.9, 1], rotate: [0, -4, 4, -4, 4, 0, 0], transition: { duration: 1 } },
  laughing: { rotate: [0, -6, 6, -5, 5, -3, 3, 0], y: [0, -6, 0, -6, 0, -4, 0, 0], transition: { duration: 0.9 } },
  playing: { rotate: [0, -8, 8, -8, 8, 0], y: [0, -12, 0, -12, 0, 0], transition: { duration: 1 } },
  surprised: { y: [0, -18, 0], scaleY: [1, 1.1, 1], scaleX: [1, 0.94, 1], rotate: 0, transition: { duration: 0.45 } },
  curious: { rotate: 9, y: 0, scaleX: 1, scaleY: 1, transition: spring },
  scratching: { rotate: [6, 10, 6, 10, 6], y: 0, transition: { duration: 1.2 } },
  shy: { rotate: -7, y: 2, scaleY: 0.97, transition: spring },
  pinched: { scaleX: [1, 1.14, 0.95, 1.06, 1], scaleY: [1, 0.9, 1.04, 0.98, 1], rotate: 0, y: 0, transition: { duration: 0.6 } },
  loved: { scale: [1, 1.06, 1, 1.05, 1], rotate: [0, 3, 0, 3, 0], y: 0, transition: { duration: 1.6, repeat: Infinity } },
  relaxed: { rotate: -4, y: 3, scaleY: 0.97, scaleX: 1.02, transition: { duration: 1.2 } },
  sitting: { y: 8, scaleY: 0.9, scaleX: 1.06, rotate: 0, transition: spring },
  sleepy: { rotate: -4, y: 4, scaleY: 0.97, transition: { duration: 1.4 } },
  sleeping: { rotate: -10, y: [10, 13, 10], scaleY: [0.95, 0.92, 0.95], scaleX: 1.02, transition: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' } },
  waking: { rotate: [-10, 0, 0, 0], y: [10, 0, -4, 0], scaleY: [0.95, 1, 1.12, 1], scaleX: [1, 1, 0.93, 1], transition: { duration: 1.4 } },
  stretching: { scaleY: [1, 1.14, 1.14, 1], scaleX: [1, 0.92, 0.92, 1], y: [0, -6, -6, 0], rotate: 0, transition: { duration: 1.3 } },
  yawning: { scaleY: [1, 1.06, 1], rotate: [0, -3, 0], y: 0, transition: { duration: 1.2 } },
  hungry: { rotate: [0, -3, 3, 0], y: 0, transition: { duration: 2.2, repeat: Infinity } },
  sad: { rotate: -3, y: 4, scaleY: 0.96, transition: { duration: 1.2 } },
  grumpy: { rotate: [0, -2, 0], scaleX: 1.03, scaleY: 0.97, y: 2, transition: { duration: 1 } },
  dizzy: { rotate: [-9, 9, -9], y: 0, transition: { duration: 0.65, repeat: Infinity, ease: 'easeInOut' } },
  fainted: { rotate: -26, y: 20, scaleY: 0.88, scaleX: 1.08, transition: { type: 'spring', stiffness: 80, damping: 11 } },
  recovering: { rotate: [-20, 0, -6, 6, 0], y: [16, -10, 0, 0, 0], scaleY: [0.9, 1.06, 1, 1, 1], scaleX: [1.06, 0.96, 1, 1, 1], transition: { duration: 1 } },
  eating: { scaleY: [1, 0.94, 1, 0.94, 1, 0.94, 1], scaleX: [1, 1.04, 1, 1.04, 1, 1.04, 1], rotate: 0, y: 0, transition: { duration: 1.3 } },
  drinking: { rotate: [0, -8, -8, 0], y: [0, -3, -3, 0], transition: { duration: 1.3 } },
  sneezing: { scaleY: [1, 1.08, 1.1, 0.86, 1], rotate: [0, -4, -6, 10, 0], y: [0, -2, -4, 6, 0], transition: { duration: 0.9, times: [0, 0.3, 0.6, 0.75, 1] } },
  carried: { rotate: [-6, 6, -6], y: 0, scaleY: 1.04, transition: { duration: 0.8, repeat: Infinity } },
  waving: { rotate: [0, 3, 0], y: [0, -6, 0], transition: { duration: 0.8 } },
  walking: { y: [0, -10, 0, -10, 0], rotate: [0, -4, 0, 4, 0], transition: { duration: 0.8 } },
  sour: { scaleX: [1, 0.9, 1.05, 0.95, 1], scaleY: [1, 1.08, 0.95, 1.03, 1], rotate: [0, -5, 5, -3, 0], y: 0, transition: { duration: 0.8 } },
  dancing: { rotate: [0, -14, 14, -14, 14, 0], y: [0, -16, 0, -16, 0, 0], scaleY: [1, 1.05, 0.95, 1.05, 0.95, 1], transition: { duration: 1.4 } },
};

/** where on Yumori (in the 200×220 drawing) a point is */
function zoneAt(vx: number, vy: number): Zone {
  const near = (x: number, y: number, r: number) => (vx - x) ** 2 + (vy - y) ** 2 < r * r;
  if (near(40, 162, 19) || near(160, 160, 19)) return 'hand';
  if (near(62, 156, 18) || near(138, 156, 18)) return 'cheek';
  if (vy < 112) return 'head';
  if (vy >= 164 && vx > 54 && vx < 146) return 'belly';
  return 'body';
}

interface Props {
  mood: PetMood;
  bump: number;
  size: number;
  look?: { x: number; y: number };
  tilt: number;
  /** 0..100 — below ~45 Yumori looks a little messy */
  clean: number;
  bathing?: boolean;
  onGesture: (g: Gesture) => void;
  ariaLabel: string;
}

function PetCharacter({ mood, bump, size, look, tilt, clean, bathing, onGesture, ariaLabel }: Props) {
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  const svgWrap = useRef<HTMLDivElement>(null);
  const g = useRef<{
    id: number; zone: Zone; x0: number; y0: number; lx: number; ly: number; t0: number; path: number; strokePath: number;
    rev: number; dir: number; mode: 'none' | 'hold' | 'hand' | 'tilt' | 'carry' | 'stroke'; timer: number;
  } | null>(null);

  useEffect(() => {
    if (reduced) {
      void controls.start(mood === 'fainted' || mood === 'sleeping' ? { rotate: -12, y: 10, transition: { duration: 0 } } : { rotate: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1, transition: { duration: 0 } });
      return;
    }
    void controls.start(ANIM[mood]);
  }, [mood, bump, controls, reduced]);

  const toView = (cx: number, cy: number) => {
    const svg = svgWrap.current?.querySelector('svg');
    const r = svg?.getBoundingClientRect();
    if (!r) return { vx: 100, vy: 150 };
    return { vx: ((cx - r.left) / r.width) * 200, vy: ((cy - r.top) / r.height) * 220 };
  };

  const down = (e: RPE<HTMLDivElement>) => {
    if (g.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const { vx, vy } = toView(e.clientX, e.clientY);
    const zone = zoneAt(vx, vy);
    const st = { id: e.pointerId, zone, x0: e.clientX, y0: e.clientY, lx: e.clientX, ly: e.clientY, t0: performance.now(), path: 0, strokePath: 0, rev: 0, dir: 0, mode: 'none' as const, timer: 0 };
    g.current = st;
    if (bathing) return;
    st.timer = window.setTimeout(() => {
      const c = g.current;
      if (!c || c.mode !== 'none' || c.path > 12) return;
      if (c.zone === 'hand') {
        c.mode = 'hand';
        onGesture({ kind: 'handStart' });
      } else {
        c.mode = 'hold';
        onGesture({ kind: 'holdStart', zone: c.zone });
      }
    }, 450);
  };

  const move = (e: RPE<HTMLDivElement>) => {
    const c = g.current;
    if (!c || c.id !== e.pointerId) return;
    const dx = e.clientX - c.lx;
    const dy = e.clientY - c.ly;
    const d = Math.hypot(dx, dy);
    c.lx = e.clientX;
    c.ly = e.clientY;
    c.path += d;
    if (bathing) {
      if (d > 2) onGesture({ kind: 'rub', clientX: e.clientX, clientY: e.clientY, dist: d });
      return;
    }
    if (Math.abs(dx) > 3) {
      const s = Math.sign(dx);
      if (c.dir && s !== c.dir) c.rev++;
      c.dir = s;
    }
    if (c.mode === 'hold' || c.mode === 'hand') {
      if (c.path > 40) {
        // moved away while holding: let go
        onGesture(c.mode === 'hand' ? { kind: 'handEnd' } : { kind: 'holdEnd', zone: c.zone });
        c.mode = 'stroke';
      }
      return;
    }
    if (c.mode === 'carry') {
      onGesture({ kind: 'carryMove', clientX: e.clientX, clientY: e.clientY });
      return;
    }
    const net = e.clientX - c.x0;
    const netY = e.clientY - c.y0;
    if (c.mode === 'none' && c.path > 12) {
      window.clearTimeout(c.timer);
      if (c.zone === 'head' || c.zone === 'cheek') c.mode = 'tilt';
      else if (Math.hypot(net, netY) > 30 && c.rev < 1) {
        // a steady drag in one direction picks Yumori up
        c.mode = 'carry';
        onGesture({ kind: 'carryStart' });
        onGesture({ kind: 'carryMove', clientX: e.clientX, clientY: e.clientY });
        return;
      } else if (c.rev >= 1 || c.path > 80) c.mode = 'stroke';
      // otherwise: not sure yet, keep watching
    }
    if (c.mode === 'tilt') onGesture({ kind: 'tilt', amount: Math.max(-1, Math.min(1, net / 90)) });
    if ((c.mode === 'tilt' || c.mode === 'stroke') && c.rev >= 1) {
      c.strokePath += d;
      if (c.strokePath > 110) {
        c.strokePath = 0;
        onGesture({ kind: 'stroke', zone: c.zone === 'cheek' ? 'head' : c.zone });
      }
    }
  };

  const end = (e: RPE<HTMLDivElement>, cancelled: boolean) => {
    const c = g.current;
    if (!c || c.id !== e.pointerId) return;
    window.clearTimeout(c.timer);
    g.current = null;
    if (bathing) return;
    const dur = performance.now() - c.t0;
    if (c.mode === 'hold') onGesture({ kind: 'holdEnd', zone: c.zone });
    else if (c.mode === 'hand') onGesture({ kind: 'handEnd' });
    else if (c.mode === 'carry') onGesture({ kind: 'carryEnd' });
    else if (c.mode === 'tilt') onGesture({ kind: 'tiltEnd' });
    else if (c.mode === 'none' && !cancelled && dur < 450 && c.path < 12) onGesture({ kind: 'tap', zone: c.zone });
  };

  // a few soft smudges when Yumori needs a bath
  const smudges = clean < 45 ? Math.min(4, Math.ceil((45 - clean) / 9)) : 0;
  const over = smudges ? (
    <g opacity={0.5} aria-hidden="true">
      {[[70, 190, 7], [128, 184, 6], [148, 132, 5], [56, 128, 5]].slice(0, smudges).map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#b08a76" />
      ))}
    </g>
  ) : undefined;

  return (
    <div
      ref={svgWrap}
      className={`pet-char ${bathing ? 'bathing' : ''}`}
      style={{ width: size }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={(e) => end(e, false)}
      onPointerCancel={(e) => end(e, true)}
      onLostPointerCapture={(e) => end(e, true)}
      onContextMenu={(e) => e.preventDefault()}
      role="img"
      aria-label={ariaLabel}
    >
      <motion.div className="pet-tilt" animate={{ rotate: tilt * 14 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} style={{ transformOrigin: '50% 95%' }}>
        <motion.div animate={controls} style={{ transformOrigin: '50% 92%' }}>
          <Yumori expression={FACE[mood]} size={size} alive={mood !== 'fainted'} wave={mood === 'waving' || mood === 'scratching'} look={look} over={over} />
          {mood === 'dizzy' && (
            <div className="dizzy-ring" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => <span key={i} style={{ animationDelay: `${-i * 0.35}s` }}>★</span>)}
            </div>
          )}
        </motion.div>
      </motion.div>
      {(mood === 'sleeping' || mood === 'sleepy') && (
        <div className="sleep-zs" aria-hidden="true">
          {[0, 1, 2].map((i) => <span key={i} style={{ animationDelay: `${i * 0.9}s` }}>z</span>)}
        </div>
      )}
    </div>
  );
}

export default memo(PetCharacter);
