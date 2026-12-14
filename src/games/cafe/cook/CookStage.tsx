import { memo, type ReactElement } from 'react';
import { motion } from 'framer-motion';
import { ArtIcon } from '../../../assets/art/art';
import type { Vessel } from '../cafeRecipes';
import IngIcon from './IngIcon';

const O = '#6b4a5a';
const S = { stroke: O, strokeWidth: 3, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export interface DishLook {
  vessel: Vessel;
  /** 0..1 liquid / batter level */
  fill: number;
  tint: string;
  /** ingredients dropped in */
  items: string[];
  /** toppings placed on spots */
  toppings: { spot: number; id: string }[];
  /** 0..1 how cooked (colour) */
  baked: number;
  /** rotation of the spoon while stirring */
  stir: number;
  /** a sheet folded over (nori, omelette, mochi, dorayaki top) */
  wrapped: number;
  wrapKind?: 'nori' | 'fold' | 'sandwich' | 'wrap';
  /** shaped (onigiri / cookie dough) */
  shaped: number;
  /** pieces from chopping / scoops / ice */
  bits: { id: string; n: number };
}

export const emptyLook = (vessel: Vessel): DishLook => ({
  vessel, fill: 0, tint: '#ffe7b0', items: [], toppings: [], baked: 0, stir: 0, wrapped: 0, shaped: 0, bits: { id: '', n: 0 },
});

/** where toppings go on each kind of vessel (viewBox 0 0 200 160) */
export function spotsFor(vessel: Vessel, n: number): { x: number; y: number }[] {
  const cupLike = vessel === 'cup' || vessel === 'glass';
  const cx = 100;
  const cy = cupLike ? 46 : vessel === 'plate' ? 92 : 82;
  const rx = cupLike ? 22 : 40;
  if (n === 1) return [{ x: cx, y: cy - (cupLike ? 6 : 8) }];
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI + (Math.PI * (i + 0.5)) / n;
    return { x: cx + Math.cos(a) * rx * (cupLike ? 1 : 1.05), y: cy + Math.sin(a) * (cupLike ? 6 : 16) - 4 };
  });
}

function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** the vessel on the counter with whatever is inside it */
function CookStage({ look, spots, glow }: { look: DishLook; spots?: { x: number; y: number }[]; glow?: number[] }) {
  const { vessel, fill, tint, items, baked } = look;
  const cooked = baked > 0 ? mix(tint, baked > 0.85 ? '#8a5a3c' : '#e0a35c', Math.min(1, baked * 0.95)) : tint;
  const fillTop = (top: number, bottom: number) => bottom - (bottom - top) * Math.max(0, Math.min(1, fill));

  let body: ReactElement;
  switch (vessel) {
    case 'cup': {
      const y = fillTop(40, 128);
      body = (
        <g>
          <path d="M148 64 C 176 60 176 108 146 104" fill="none" {...S} strokeWidth={7} />
          <clipPath id="cs-cup"><path d="M52 40 L148 40 L138 126 Q100 140 62 126Z" /></clipPath>
          <path d="M52 40 L148 40 L138 126 Q100 140 62 126Z" fill="#fff" />
          <g clipPath="url(#cs-cup)">
            <motion.rect x={40} width={120} height={120} fill={cooked} animate={{ y }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
            {fill > 0 && <motion.ellipse cx={100} rx={50} ry={6} fill="none" stroke="rgba(107,74,90,0.35)" strokeWidth={2.5} animate={{ cy: y }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />}
            {look.bits.n > 0 && Array.from({ length: look.bits.n }, (_, i) => (
              <rect key={i} x={70 + (i % 3) * 22} y={Math.max(y - 6, 60) + (i > 2 ? 18 : 0)} width={18} height={18} rx={5} fill="#e6f6ff" opacity={0.9} {...S} strokeWidth={2} />
            ))}
          </g>
          <path d="M52 40 L148 40 L138 126 Q100 140 62 126Z" fill="none" {...S} />
          <ellipse cx={100} cy={146} rx={66} ry={9} fill="#ffe3ec" {...S} />
        </g>
      );
      break;
    }
    case 'glass': {
      const y = fillTop(30, 136);
      body = (
        <g>
          <clipPath id="cs-glass"><path d="M60 26 L140 26 L130 136 Q100 146 70 136Z" /></clipPath>
          <path d="M60 26 L140 26 L130 136 Q100 146 70 136Z" fill="#f2fbff" />
          <g clipPath="url(#cs-glass)">
            <motion.rect x={50} width={100} height={130} fill={cooked} opacity={0.92} animate={{ y }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
            {fill > 0 && <motion.ellipse cx={100} rx={40} ry={5} fill="none" stroke="rgba(107,74,90,0.35)" strokeWidth={2.5} animate={{ cy: y }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />}
            {items.map((id, i) => (
              <rect key={i} x={50} y={128 - (i + 1) * 18} width={100} height={18} fill={layerColor(id)} opacity={0.95} />
            ))}
            {look.bits.n > 0 && Array.from({ length: look.bits.n }, (_, i) => (
              <rect key={`b${i}`} x={72 + (i % 3) * 20} y={70 + Math.floor(i / 3) * 18 + (i % 2) * 6} width={18} height={18} rx={5} fill="#e6f6ff" opacity={0.85} {...S} strokeWidth={2} />
            ))}
          </g>
          <path d="M60 26 L140 26 L130 136 Q100 146 70 136Z" fill="none" {...S} />
          <path d="M70 36 L76 126" stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.7} />
        </g>
      );
      break;
    }
    case 'mold':
    case 'fishMold': {
      const y = fillTop(70, 128);
      const fish = vessel === 'fishMold';
      const shape = fish
        ? 'M36 98 C 50 62 130 62 146 90 L170 72 C 174 92 174 106 170 126 L146 108 C 130 136 50 136 36 98Z'
        : 'M44 70 L156 70 L148 128 L52 128Z';
      body = (
        <g>
          <ellipse cx={100} cy={136} rx={80} ry={10} fill="#e8d9c4" {...S} />
          <clipPath id="cs-mold"><path d={shape} /></clipPath>
          <path d={shape} fill="#d8dbe6" />
          <g clipPath="url(#cs-mold)">
            <motion.rect x={30} width={150} height={90} fill={cooked} animate={{ y: fish ? fillTop(64, 136) : y }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
          </g>
          {items.map((id, i) => <g key={i} transform={`translate(${90 + i * 16} 96)`}><foreignObject x={-14} y={-14} width={28} height={28}><IngIcon id={id} size={28} /></foreignObject></g>)}
          <path d={shape} fill="none" {...S} />
        </g>
      );
      break;
    }
    case 'griddle': {
      const r = 18 + fill * 46;
      body = (
        <g>
          <path d="M160 108 L196 96" {...S} strokeWidth={8} />
          <ellipse cx={100} cy={110} rx={72} ry={26} fill="#5d5566" {...S} />
          <ellipse cx={100} cy={106} rx={64} ry={21} fill="#7a7184" />
          {fill > 0 && <motion.ellipse cx={100} cy={106} animate={{ rx: r, ry: r * 0.34 }} fill={cooked} {...S} strokeWidth={2} />}
          {items.map((id, i) => <g key={i}><foreignObject x={62 + i * 40} y={74} width={36} height={36}><IngIcon id={id} size={36} /></foreignObject></g>)}
        </g>
      );
      break;
    }
    case 'pot': {
      const y = fillTop(70, 132);
      body = (
        <g>
          <rect x={30} y={70} width={14} height={10} rx={4} fill="#c9b6e8" {...S} />
          <rect x={156} y={70} width={14} height={10} rx={4} fill="#c9b6e8" {...S} />
          <clipPath id="cs-pot"><path d="M44 62 L156 62 L150 132 Q100 142 50 132Z" /></clipPath>
          <path d="M44 62 L156 62 L150 132 Q100 142 50 132Z" fill="#efe6ff" />
          <g clipPath="url(#cs-pot)">
            <motion.rect x={40} width={120} height={80} fill={cooked} animate={{ y }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
          </g>
          {items.map((id, i) => <g key={i}><foreignObject x={64 + i * 26} y={Math.min(y, 110) - 18} width={30} height={30}><IngIcon id={id} size={30} /></foreignObject></g>)}
          <path d="M44 62 L156 62 L150 132 Q100 142 50 132Z" fill="none" {...S} />
          {baked > 0.2 && [0, 1, 2].map((i) => (
            <motion.path key={i} d={`M${80 + i * 20} 54 C ${74 + i * 20} 44 ${86 + i * 20} 38 ${80 + i * 20} 28`} fill="none" stroke="#c9b6e8" strokeWidth={3} strokeLinecap="round"
              animate={{ opacity: [0, 0.9, 0], y: [6, -6] }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.4 }} />
          ))}
        </g>
      );
      break;
    }
    case 'board':
    case 'plate':
    case 'riceBowl': {
      const plate = vessel === 'plate';
      const bowl = vessel === 'riceBowl';
      body = (
        <g>
          {bowl ? (
            <g>
              <path d="M40 80 L160 80 C 158 120 132 138 100 138 C 68 138 42 120 40 80Z" fill="#ffe3ec" {...S} />
              {look.bits.n > 0 && <ellipse cx={100} cy={82} rx={Math.min(58, 20 + look.bits.n * 13)} ry={Math.min(18, 6 + look.bits.n * 4)} fill="#fff" {...S} strokeWidth={2} />}
            </g>
          ) : plate ? (
            <ellipse cx={100} cy={112} rx={84} ry={26} fill="#fff" {...S} />
          ) : (
            <g>
              <rect x={22} y={96} width={156} height={34} rx={10} fill="#f3c98b" {...S} />
              <path d="M34 106 L166 106" stroke="#e9b26b" strokeWidth={3} strokeLinecap="round" />
            </g>
          )}
          {/* the food on top */}
          {fill > 0 && !bowl && <ellipse cx={100} cy={plate ? 104 : 96} rx={20 + fill * 30} ry={6 + fill * 8} fill={cooked} opacity={0.95} {...S} strokeWidth={2} />}
          {look.bits.n > 0 && !bowl && (
            look.bits.id === 'rice'
              ? <motion.path animate={{ scale: 1 - look.shaped * 0.12 }} style={{ originX: '100px', originY: '90px' }}
                d={look.shaped > 0.5 ? 'M100 52 C 126 60 140 96 134 106 C 128 116 72 116 66 106 C 60 96 74 60 100 52Z' : 'M60 104 C 58 74 84 62 100 62 C 116 62 142 74 140 104 C 120 112 80 112 60 104Z'}
                fill="#fff" {...S} />
              : Array.from({ length: look.bits.n }, (_, i) => <g key={i}><foreignObject x={52 + (i % 5) * 20} y={82 - (i > 4 ? 14 : 0)} width={26} height={26}><IngIcon id={look.bits.id} size={26} /></foreignObject></g>)
          )}
          {look.shaped > 0 && look.bits.id !== 'rice' && (
            <motion.ellipse cx={100} cy={96} animate={{ rx: 46 - look.shaped * 10, ry: 16 + look.shaped * 4 }} fill={cooked} {...S} strokeWidth={2} />
          )}
          {items.map((id, i) => <g key={i}><foreignObject x={80 + (i - (items.length - 1) / 2) * 30} y={plate ? 80 : 70} width={40} height={40}><IngIcon id={id} size={40} /></foreignObject></g>)}
        </g>
      );
      break;
    }
    case 'oven':
    default: {
      body = (
        <g>
          <rect x={30} y={20} width={140} height={120} rx={18} fill="#ffd9e6" {...S} />
          <rect x={46} y={46} width={108} height={74} rx={12} fill={`rgba(255, ${190 - baked * 60}, 90, ${0.25 + baked * 0.55})`} {...S} />
          <ellipse cx={100} cy={104} rx={36} ry={10} fill={cooked} {...S} strokeWidth={2} />
          <path d={`M66 104 C 66 ${92 - baked * 12} 134 ${92 - baked * 12} 134 104Z`} fill={cooked} {...S} strokeWidth={2} />
          {[60, 100, 140].map((x) => <circle key={x} cx={x} cy={33} r={5} fill="#fff" {...S} strokeWidth={2} />)}
        </g>
      );
    }
  }

  // bowl for mixing — drawn on top of everything else
  const bowlMix = vessel === 'bowl' && (
    <g>
      <clipPath id="cs-bowl"><path d="M28 70 L172 70 C 170 116 140 140 100 140 C 60 140 30 116 28 70Z" /></clipPath>
      <path d="M28 70 L172 70 C 170 116 140 140 100 140 C 60 140 30 116 28 70Z" fill="#fff" />
      <g clipPath="url(#cs-bowl)">
        <motion.rect x={20} width={160} height={90} fill={cooked} animate={{ y: 140 - Math.max(fill, items.length ? 0.25 + items.length * 0.12 : 0) * 70 }} />
        <motion.g animate={{ rotate: look.stir }} style={{ originX: '100px', originY: '110px' }}>
          {look.stir !== 0 && <path d="M70 110 C 80 96 120 96 130 110 C 120 124 80 124 70 110" fill="none" stroke="#fff" strokeWidth={4} opacity={0.6} />}
        </motion.g>
        {items.map((id, i) => <g key={i}><foreignObject x={46 + i * 28} y={86 + (i % 2) * 8} width={32} height={32}><IngIcon id={id} size={32} /></foreignObject></g>)}
      </g>
      <path d="M28 70 L172 70 C 170 116 140 140 100 140 C 60 140 30 116 28 70Z" fill="none" {...S} />
      <ellipse cx={100} cy={70} rx={72} ry={10} fill="none" {...S} />
    </g>
  );

  // wrapping sheet
  const wrapKind = look.wrapKind;
  const wrap = look.wrapped > 0 && (
    <motion.g initial={false} animate={{ opacity: 1 }}>
      {wrapKind === 'nori' && <rect x={86} y={74} width={28} height={36} rx={3} fill="#4f6b52" {...S} strokeWidth={2} transform={`scale(1 ${look.wrapped})`} style={{ transformOrigin: '100px 110px' }} />}
      {wrapKind === 'fold' && <path d={`M54 106 C 60 ${90 - look.wrapped * 24} 140 ${90 - look.wrapped * 24} 146 106Z`} fill="#ffe27a" {...S} strokeWidth={2} />}
      {wrapKind === 'sandwich' && <ellipse cx={100} cy={100 - look.wrapped * 10} rx={52} ry={16} fill="#d99a5e" {...S} strokeWidth={2} />}
      {wrapKind === 'wrap' && <path d={`M58 104 C 58 ${78 - look.wrapped * 10} 142 ${78 - look.wrapped * 10} 142 104 C 122 112 78 112 58 104Z`} fill="#fff3f7" {...S} strokeWidth={2} />}
    </motion.g>
  );

  return (
    <svg className="cook-stage" viewBox="0 0 200 160" aria-hidden>
      {body}
      {bowlMix}
      {wrap}
      {spots?.map((p, i) => {
        const top = look.toppings.find((x) => x.spot === i);
        return top ? (
          <motion.g key={i} initial={{ scale: 0, y: -20 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }} style={{ originX: `${p.x}px`, originY: `${p.y}px` }}>
            <foreignObject x={p.x - 14} y={p.y - 14} width={28} height={28}><IngIcon id={top.id} size={28} /></foreignObject>
          </motion.g>
        ) : glow?.includes(i) ? (
          <motion.circle key={i} cx={p.x} cy={p.y} r={10} fill="#fff6cf" stroke="#ffd36b" strokeWidth={2.5} strokeDasharray="4 3"
            animate={{ scale: [1, 1.25, 1], opacity: [0.7, 1, 0.7] }} transition={{ duration: 1.1, repeat: Infinity }} style={{ originX: `${p.x}px`, originY: `${p.y}px` }} />
        ) : null;
      })}
    </svg>
  );
}

function layerColor(id: string) {
  return ({ cream: '#fffdf8', strawberry: '#ffb3c8', blueberry: '#c3c9f7', peach: '#ffd8c0', redBean: '#b8697a', melon: '#a9f0b4' } as Record<string, string>)[id] ?? '#ffe7b0';
}

export default memo(CookStage);

/** the finished dish, big */
export function DishReveal({ art }: { art: string }) {
  return (
    <motion.div className="dish-reveal" initial={{ scale: 0.3, rotate: -12, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 13 }}>
      <ArtIcon id={art} size={120} />
    </motion.div>
  );
}
