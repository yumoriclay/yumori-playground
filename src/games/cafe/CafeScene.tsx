import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, type TargetAndTransition } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Yumori, { type Expression } from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { guestById, shopItem, type ShopCat } from './cafeWorld';

const O = '#6b4a5a';

/* ───────────── the café room, dressed with what the player placed ───────────── */
export function CafeScene({ placed, children, chef, seated = [], terrace, className = '' }: {
  placed: Partial<Record<ShopCat, string | null>>;
  children?: ReactNode;
  chef?: ReactNode;
  seated?: string[];
  terrace?: boolean;
  className?: string;
}) {
  const sw = (cat: ShopCat, i = 0, d = '#fff') => shopItem(placed[cat] ?? '')?.swatch?.[i] ?? d;
  const art = (cat: ShopCat) => {
    const it = shopItem(placed[cat] ?? '');
    return it?.art ?? null;
  };
  const awning = sw('outdoor', 0, '#ffb3c8');
  const win = placed.windows ?? 'wnPlain';
  return (
    <div className={`cafe2-scene wp-${placed.wallpaper ?? 'wpCream'} fl-${placed.floor ?? 'flWood'} ${className}`}>
      <div className="c2-wall" style={{ background: `linear-gradient(180deg, ${sw('wallpaper', 0, '#fff3e0')}, ${sw('wallpaper', 1, '#ffe8d6')})` }} />
      <div className="c2-awning" style={{ background: `repeating-linear-gradient(90deg, ${awning} 0 22px, #fff 22px 44px)` }} />
      <span className="c2-sign">Yumori Café</span>
      <div className={`c2-window ${win}`}>
        {win === 'wnPlain' ? <ArtIcon id="window" size={74} /> : (
          <span className="c2-round-window">
            <span className="c2-cloud" />
            {win === 'wnFlower' && <span className="c2-flowerbox"><ArtIcon id="tulip" size={22} /><ArtIcon id="daisy" size={22} /><ArtIcon id="tulip" size={22} /></span>}
          </span>
        )}
      </div>
      {art('lighting') && <span className={`c2-light ${placed.lighting}`}><ArtIcon id={art('lighting')!} size={placed.lighting === 'lgFairy' ? 150 : 44} /></span>}
      {art('shelves') && <span className="c2-shelf"><ArtIcon id={art('shelves')!} size={58} /></span>}
      {art('decorations') && <span className="c2-decor"><ArtIcon id={art('decorations')!} size={42} /></span>}
      {art('seasonal') && <span className="c2-season"><ArtIcon id={art('seasonal')!} size={34} /></span>}
      <div className="c2-floor" style={{ background: `linear-gradient(180deg, ${sw('floor', 0, '#f3c98b')}, ${sw('floor', 1, '#e9b26b')})` }} />
      {art('plants') && <span className="c2-plant"><ArtIcon id={art('plants')!} size={placed.plants === 'plSakura' ? 84 : 56} /></span>}
      {placed.outdoor === 'odLantern' && <span className="c2-lantern"><ArtIcon id="stoneLantern" size={46} /></span>}
      {terrace && <span className="c2-terrace"><ArtIcon id="bench" size={58} /><ArtIcon id="flower" size={26} /></span>}

      {[0, 1].map((k) => (
        <div key={k} className={`c2-table t${k}`}>
          <svg viewBox="0 0 100 70" aria-hidden>
            <rect x={8} y={26} width={16} height={34} rx={6} fill={sw('chairs', 0, '#d99a5e')} stroke={O} strokeWidth={3} />
            <rect x={76} y={26} width={16} height={34} rx={6} fill={sw('chairs', 0, '#d99a5e')} stroke={O} strokeWidth={3} />
            <rect x={46} y={34} width={8} height={30} fill={sw('tables', 1, '#c98b4f')} stroke={O} strokeWidth={3} />
            <ellipse cx={50} cy={32} rx={32} ry={9} fill={sw('tables', 0, '#e3a96a')} stroke={O} strokeWidth={3} />
            {placed.tables === 'tbMushroom' && [36, 50, 64].map((x) => <circle key={x} cx={x} cy={31} r={2.6} fill="#fff" />)}
          </svg>
          <AnimatePresence>
            {seated[k] && (
              <motion.span key={seated[k] + k} className="c2-seated" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }}>
                <ArtIcon id={guestById(seated[k])?.art ?? 'bunny'} size={44} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      ))}

      <div className="c2-counter" style={{ background: `linear-gradient(180deg, ${sw('counter', 0, '#f6d39c')}, ${sw('counter', 1, '#e9b26b')})` }}>
        {art('flowers') && <span className="c2-vase"><ArtIcon id={art('flowers')!} size={34} /></span>}
        <span className="c2-cake"><ArtIcon id="cake" size={30} /></span>
      </div>
      {chef && <div className="c2-chef">{chef}</div>}
      {children}
    </div>
  );
}

/* ───────────── Yumori the chef ───────────── */
export type ChefAct = 'idle' | 'stir' | 'carry' | 'heavy' | 'flour' | 'taste' | 'nap' | 'oops' | 'dance' | 'cheer' | 'look' | 'cook';

const FACE: Record<ChefAct, Expression> = {
  idle: 'happy', stir: 'cozy', carry: 'happy', heavy: 'surprised', flour: 'sneeze', taste: 'yum', nap: 'asleep',
  oops: 'blush', dance: 'excited', cheer: 'sparkle', look: 'curious', cook: 'cozy',
};

export const CHEF_HAT = <path d="M70 26 C 62 0 86 -8 100 4 C 114 -8 138 0 130 26 Z" fill="#fff" stroke={O} strokeWidth={4} />;

function props(act: ChefAct) {
  switch (act) {
    case 'stir':
    case 'cook':
      return (
        <g>
          <path d="M150 200 L196 200 C 194 222 152 222 150 200Z" fill="#fff" stroke={O} strokeWidth={4} />
          <path d="M166 170 L178 204" stroke="#c98b4f" strokeWidth={6} strokeLinecap="round" />
        </g>
      );
    case 'carry':
    case 'heavy':
      return (
        <g transform={act === 'heavy' ? 'rotate(-8 100 40)' : undefined}>
          <ellipse cx={100} cy={46} rx={48} ry={9} fill="#fff" stroke={O} strokeWidth={4} />
          <path d="M76 44 C 76 20 124 20 124 44Z" fill={act === 'heavy' ? '#ffc2d6' : '#ffe08f'} stroke={O} strokeWidth={4} />
          {act === 'heavy' && <path d="M84 24 C 84 6 116 6 116 24Z" fill="#fff3e0" stroke={O} strokeWidth={4} />}
        </g>
      );
    case 'flour':
      return <g opacity={0.85}>{[[60, 120], [80, 104], [130, 110], [150, 128], [104, 96]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={9 - (i % 3) * 2} fill="#fff" />)}</g>;
    case 'taste':
      return <ellipse cx={118} cy={170} rx={7} ry={5} fill="#fff" stroke={O} strokeWidth={2} />;
    case 'oops':
      return <g><circle cx={160} cy={200} r={10} fill="#a8ecb0" stroke={O} strokeWidth={3} /><text x={170} y={176} fontSize={28}>💦</text></g>;
    default:
      return null;
  }
}

export function useChef() {
  const [act, setAct] = useState<ChefAct>('idle');
  const [line, setLine] = useState('');
  const until = useRef(0);
  const timer = useRef(0);
  const say = useCallback((a: ChefAct, ms = 1800, l = '') => {
    window.clearTimeout(timer.current);
    until.current = performance.now() + ms;
    setAct(a);
    setLine(l);
    timer.current = window.setTimeout(() => {
      setAct('idle');
      setLine('');
    }, ms);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return { act, line, say, busyUntil: until };
}

const MOTION: Partial<Record<ChefAct, TargetAndTransition>> = {
  stir: { rotate: [-3, 3, -3] },
  cook: { rotate: [-3, 3, -3] },
  carry: { y: [0, -4, 0] },
  heavy: { rotate: [-6, 4, -6], x: [-3, 3, -3] },
  dance: { rotate: [-12, 12, -12], y: [0, -14, 0] },
  cheer: { y: [0, -18, 0], scale: [1, 1.06, 1] },
  nap: { scaleY: [1, 0.96, 1] },
  look: { rotate: [0, -8, 8, 0] },
  flour: { x: [0, -6, 6, 0] },
  oops: { rotate: [0, -6, 0] },
};

export function CafeChef({ act, line, size = 96 }: { act: ChefAct; line?: string; size?: number }) {
  return (
    <div className={`cafe-chef act-${act}`}>
      <motion.div key={act} animate={MOTION[act] ?? { y: [0, -3, 0] }} transition={{ duration: act === 'dance' ? 0.5 : act === 'nap' ? 2.6 : 1.1, repeat: Infinity, ease: 'easeInOut' }}>
        <Yumori expression={FACE[act]} size={size} alive={act === 'idle'} hat={CHEF_HAT} over={props(act)} />
      </motion.div>
      {act === 'nap' && <span className="chef-z" aria-hidden>z<b>z</b></span>}
      <AnimatePresence>
        {line && (
          <motion.span key={line} className="chef-line" initial={{ opacity: 0, y: 6, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }}>{line}</motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ───────────── short story scenes ───────────── */
export type StoryLine = [speaker: string, text: string];

export function StoryDialog({ lines, onDone, title }: { lines: StoryLine[] | null; onDone: () => void; title?: string }) {
  const { t, sfx } = useApp();
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [lines]);
  if (!lines || !lines.length) return null;
  const [who, text] = lines[Math.min(i, lines.length - 1)];
  const next = () => {
    sfx('tap');
    if (i + 1 >= lines.length) onDone();
    else setI(i + 1);
  };
  const g = guestById(who);
  return (
    <div className="story-root" role="dialog" aria-label={title ?? t.cafe2.storyTitle}>
      <motion.div className="story-card" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        {title && <span className="card-kicker">{title}</span>}
        <div className="story-row">
          <span className="story-face">
            {who === 'yumori' ? <Yumori expression="happy" size={64} hat={CHEF_HAT} /> : g ? <ArtIcon id={g.art} size={60} /> : <ArtIcon id="mapScroll" size={56} />}
          </span>
          <div>
            <strong>{who === 'yumori' ? 'Yumori' : g ? t.cafe2.guests[who]?.name : t.cafe2.narrator}</strong>
            <AnimatePresence mode="wait">
              <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>{text}</motion.p>
            </AnimatePresence>
          </div>
        </div>
        <div className="story-actions">
          <button className="btn btn-ghost" onClick={onDone}>{t.cafe2.skip}</button>
          <button className="btn btn-primary" onClick={next} autoFocus>{i + 1 >= lines.length ? t.cafe2.ok : t.cafe2.next} ▸</button>
        </div>
      </motion.div>
    </div>
  );
}
