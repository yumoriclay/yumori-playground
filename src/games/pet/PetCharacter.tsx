import { memo, useEffect, useRef, type ReactNode, type PointerEvent as RPE } from 'react';
import type { PetBody } from './petBody';
import { ailLayers } from './ClinicArt';
import type { AilId } from './clinic';
import type { Suds } from './house';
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
  | { kind: 'carryEnd' };

export const FACE: Record<PetMood, Expression> = {
  idle: 'idle', happy: 'happy', veryHappy: 'sparkle', shy: 'shy', curious: 'curious', sleepy: 'sleepy', sleeping: 'asleep',
  waking: 'yawn', hungry: 'hungry', sad: 'sad', grumpy: 'grumpy', excited: 'excited', dizzy: 'dizzy', surprised: 'surprised',
  loved: 'love', eating: 'chew', drinking: 'cozy', playing: 'laugh', sneezing: 'sneeze', laughing: 'laugh', fainted: 'fainted',
  recovering: 'sparkle', relaxed: 'cozy', carried: 'giggle', pinched: 'blush', yawning: 'yawn', waving: 'happy',
  stretching: 'yawn', sitting: 'cozy', scratching: 'curious', walking: 'idle', dancing: 'happy', sour: 'sour',
  opening: 'aah', brushing: 'brush', shivering: 'sour', bouncing: 'excited', swinging: 'laugh', listening: 'cozy',
};

const spring = { type: 'spring' as const, stiffness: 170, damping: 15 };
/** poses on top of the physics body (jumps, steps, arms and breath live in petBody) */
const REST = { rotate: 0, scaleX: 1, scaleY: 1, y: 0 };
const pose = (o: TargetAndTransition, transition: TargetAndTransition['transition'] = spring): TargetAndTransition => ({ ...REST, ...o, transition });
const ANIM: Record<PetMood, TargetAndTransition> = {
  idle: pose({}), happy: pose({}), veryHappy: pose({ rotate: [0, -5, 5, -3, 3, 0] }, { duration: 1.2 }), excited: pose({ rotate: [0, -4, 4, -4, 4, 0] }, { duration: 1 }),
  laughing: pose({ rotate: [0, -5, 5, -5, 5, -3, 3, 0], scaleY: [1, 0.96, 1, 0.96, 1, 0.97, 1, 1] }, { duration: 0.95 }),
  playing: pose({ rotate: [0, -8, 8, -8, 8, 0] }, { duration: 1 }), surprised: pose({}), curious: pose({ rotate: 9 }),
  scratching: pose({ rotate: 6 }), shy: pose({ rotate: -7, y: 2, scaleY: 0.97 }),
  pinched: pose({ scaleX: [1, 1.14, 0.95, 1.06, 1], scaleY: [1, 0.9, 1.04, 0.98, 1] }, { duration: 0.6 }),
  loved: pose({ rotate: [0, 4, 0, -4, 0] }, { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }),
  relaxed: pose({ rotate: -4, y: 3, scaleY: 0.97, scaleX: 1.02 }, { duration: 1.2 }), listening: pose({ rotate: 3 }, { duration: 1 }),
  sitting: pose({ y: 8, scaleY: 0.9, scaleX: 1.06 }), sleepy: pose({ rotate: [-2, -6, -2], y: 3, scaleY: 0.97 }, { duration: 3, repeat: Infinity, ease: 'easeInOut' }),
  sleeping: pose({ rotate: -8, scaleY: 0.96, scaleX: 1.02 }, { duration: 0.8 }),
  waking: pose({ rotate: [-8, 0, 0], scaleY: [0.96, 1.1, 1], scaleX: [1, 0.94, 1] }, { duration: 1.3 }),
  stretching: pose({ scaleY: [1, 1.14, 1.14, 1], scaleX: [1, 0.92, 0.92, 1] }, { duration: 1.3 }),
  yawning: pose({ scaleY: [1, 1.07, 1.07, 1], rotate: [0, -4, -4, 0] }, { duration: 1.3 }),
  hungry: pose({ rotate: [0, -3, 3, 0] }, { duration: 2.2, repeat: Infinity }), sad: pose({ rotate: -3, y: 4, scaleY: 0.96 }, { duration: 1.2 }),
  grumpy: pose({ rotate: [0, -3, 0], scaleX: 1.03, scaleY: 0.97 }, { duration: 1 }),
  dizzy: pose({ rotate: [-9, 9, -9] }, { duration: 0.9, repeat: Infinity, ease: 'easeInOut' }),
  fainted: pose({ rotate: -74, y: -30, scaleY: 0.96 }, { type: 'spring', stiffness: 60, damping: 9 }),
  recovering: pose({ y: [-30, -10, 0, 0, 0], rotate: [-74, -20, 6, -3, 0], scaleY: [0.95, 0.92, 1.06, 1, 1] }, { duration: 1 }),
  eating: pose({}), opening: pose({ rotate: -3, scaleY: 1.03 }), brushing: pose({ rotate: -3 }),
  drinking: pose({ rotate: [0, -9, -9, 0] }, { duration: 0.6 }),
  sneezing: pose({ scaleY: [1, 1.08, 1.1, 0.86, 1], rotate: [0, -4, -7, 13, 0] }, { duration: 0.9, times: [0, 0.3, 0.6, 0.75, 1] }),
  carried: pose({ scaleY: 1.04 }), waving: pose({ rotate: -3 }), walking: pose({}), bouncing: pose({}), swinging: pose({}), shivering: pose({ scaleX: 0.97 }),
  sour: pose({ scaleX: [1, 0.9, 1.05, 0.95, 1], scaleY: [1, 1.08, 0.95, 1.03, 1], rotate: [0, -5, 5, -3, 0] }, { duration: 0.8 }),
  dancing: pose({ rotate: [0, -13, 0, 13, 0] }, { duration: 1.5, repeat: 1, ease: 'easeInOut' }),
};
/** a real little jump for some moods: speed, and how many bounces follow */
const LEAP: Partial<Record<PetMood, [number, number]>> = {
  happy: [330, 1], veryHappy: [470, 2], excited: [400, 2], surprised: [300, 0], playing: [330, 1], dancing: [260, 3], sour: [240, 0],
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
  body: PetBody;
  mood: PetMood;
  bump: number;
  size: number;
  tilt: number;
  /** 0..100 — below ~45 Yumori looks a little messy */
  clean: number;
  suds: Suds[];
  wet: number;
  mess: number;
  clothes: { over?: ReactNode; hat?: ReactNode; under?: ReactNode };
  ail: AilId | null;
  plaster: number | null;
  /** Yumori may jump about (standing free, not in the tub or in bed) */
  free: boolean;
  onGesture: (g: Gesture) => void;
  ariaLabel: string;
}

function PetCharacter({ body, mood, bump, size, tilt, clean, suds, wet, mess, clothes, ail, plaster, free, onGesture, ariaLabel }: Props) {
  const reduced = useReducedMotion();
  const controls = useAnimationControls();
  const svgWrap = useRef<HTMLDivElement>(null);
  const g = useRef<{
    id: number; zone: Zone; x0: number; y0: number; lx: number; ly: number; t0: number; path: number; strokePath: number;
    rev: number; dir: number; mode: 'none' | 'hold' | 'hand' | 'tilt' | 'carry' | 'stroke'; timer: number;
  } | null>(null);
  const freeRef = useRef(free);
  freeRef.current = free;

  useEffect(() => {
    body.mood = mood;
    if (reduced) {
      void controls.start({ ...REST, ...(mood === 'fainted' ? { rotate: -40 } : {}), transition: { duration: 0 } });
      return;
    }
    void controls.start(ANIM[mood]);
    const jump = LEAP[mood];
    if (jump && freeRef.current && body.mode === 'stand') {
      let left = jump[1];
      body.onLand = () => (left-- > 0 ? jump[0] * 0.72 : 0);
      body.leap(jump[0]);
    }
    if (mood === 'laughing' || mood === 'pinched' || mood === 'eating') body.squash(1.3);
  }, [mood, bump, controls, reduced, body]);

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
    const dur = performance.now() - c.t0;
    if (c.mode === 'hold') onGesture({ kind: 'holdEnd', zone: c.zone });
    else if (c.mode === 'hand') onGesture({ kind: 'handEnd' });
    else if (c.mode === 'carry') onGesture({ kind: 'carryEnd' });
    else if (c.mode === 'tilt') onGesture({ kind: 'tiltEnd' });
    else if (c.mode === 'none' && !cancelled && dur < 450 && c.path < 12) onGesture({ kind: 'tap', zone: c.zone });
  };

  // a few soft smudges when Yumori needs a bath
  const smudges = clean < 45 ? Math.min(4, Math.ceil((45 - clean) / 9)) : 0;
  const foam = (list: Suds[]) => list.map((b) => (
    <g key={b.id} className="pet-sud"><circle cx={b.x} cy={b.y} r={b.r} fill="#fff" stroke="#cfe6f5" strokeWidth={2} /><circle cx={b.x - b.r * 0.3} cy={b.y - b.r * 0.35} r={b.r * 0.24} fill="#dff1ff" /></g>
  ));
  const capSuds = suds.filter((b) => b.cap);
  const bodySuds = suds.filter((b) => !b.cap);
  const sick = ailLayers(ail, plaster);
  const over = (
    <>
      {smudges > 0 && (
        <g opacity={0.5}>
          {[[70, 190, 7], [128, 184, 6], [148, 132, 5], [56, 128, 5]].slice(0, smudges).map(([x, y, r], i) => (
            <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.7} fill="#b08a76" />
          ))}
        </g>
      )}
      {clothes.over}
      {sick.over}
      {mess > 0 && (
        <g className="pet-mess" fill="#ff9fb4" stroke="#6b4a5a" strokeWidth={1.500}>
          {[[78, 170, 5], [124, 171, 6], [70, 160, 3.500], [131, 160, 3.500], [86, 177, 3], [115, 178, 4]].slice(0, mess * 2).map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={i % 2 ? '#fff3c4' : '#ff9fb4'} />)}
        </g>
      )}
      {foam(bodySuds)}
      {wet > 12 && (
        <g fill="#a8dff5" stroke="#6b4a5a" strokeWidth={1.500}>
          {[[66, 124], [136, 172], [92, 184], [146, 128], [58, 166], [118, 190]].slice(0, Math.ceil(wet / 17)).map(([x, y], i) => <path key={i} className="pet-wetdrop" style={{ animationDelay: `${i * 0.35}s` }} d={`M${x} ${y} c-6 9 -5 13 0 13 c5 0 6 -4 0 -13Z`} />)}
        </g>
      )}
    </>
  );
  const hat = <>{clothes.hat}{sick.hat}{foam(capSuds)}</>;

  return (
    <div ref={(el) => { body.pos = el; }} className={`pet-pos ${free ? 'front' : ''}`} style={{ width: size, marginLeft: -size / 2 }}>
      <div ref={(el) => { body.turn = el; }} className="pet-turn">
        <div
          ref={svgWrap}
          className="pet-char"
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={(e) => end(e, false)}
          onPointerCancel={(e) => end(e, true)}
          onLostPointerCapture={(e) => end(e, true)}
          onContextMenu={(e) => e.preventDefault()}
          role="img"
          aria-label={ariaLabel}
        >
          <motion.div animate={{ rotate: tilt * 14 }} transition={{ type: 'spring', stiffness: 200, damping: 14 }} style={{ transformOrigin: '50% 93%' }}>
            <motion.div animate={controls} style={{ transformOrigin: '50% 92%' }}>
              <div ref={(el) => { body.squashEl = el; }} className="pet-squash">
                <Yumori expression={FACE[mood]} size={size} alive={false} under={clothes.under} over={over} hat={hat} />
              </div>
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
      </div>
    </div>
  );
}

export default memo(PetCharacter);
