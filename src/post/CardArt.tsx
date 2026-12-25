import { stampById } from './stamps';
import { forwardRef, useEffect, useState, type KeyboardEvent, type PointerEvent as RPE } from 'react';
import { useApp } from '../context/AppContext';
import { Art } from '../assets/art/art';
import Yumori, { type Expression } from '../components/Yumori';
import { H, W, cardText, paperOf, type Card, type CardSticker } from './card';

const S = { stroke: '#6b4a5a', strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const at = (id: string, x: number, y: number, s: number, r = 0, o = 1) => <g key={`${id}${x}${y}`} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} opacity={o}><Art id={id} /></g>;
const scatter = (n: number) => Array.from({ length: n }, (_, i) => [(i * 97 + 24) % W, (i * 61 + 18) % H, i] as const);

function PaperArt({ id }: { id: string }) {
  switch (id) {
    case 'gingham': return <g>{Array.from({ length: 8 }, (_, i) => <rect key={i} x={i * 48} width={24} height={H} fill="#8fd9b4" opacity={0.35} />)}{Array.from({ length: 10 }, (_, i) => <rect key={i} y={i * 48} width={W} height={24} fill="#8fd9b4" opacity={0.35} />)}</g>;
    case 'sky': return <g>{at('cloud', 44, 30, 0.55)}{at('cloud', 330, 250, 0.5)}{at('cloud', 22, 330, 0.5)}{at('cloud', 200, 474, 0.6)}</g>;
    case 'lavender': return <g>{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${i * 60 - 240} ${H} L${i * 60} 0`} stroke="#fff" strokeWidth={14} opacity={0.45} />)}</g>;
    case 'berry': return <g>{scatter(30).map(([x, y, i]) => at(i % 3 ? 'strawberry' : 'flower', x, y, 0.2, i * 31))}</g>;
    case 'party': return <g>{scatter(64).map(([x, y, i]) => <rect key={i} x={x} y={y} width={9} height={5} rx={2} fill={['#ff8fb1', '#a9e6d5', '#b7a6f2', '#ffd34d'][i % 4]} transform={`rotate(${i * 37} ${x} ${y})`} />)}</g>;
    case 'sakura': return <g>{scatter(34).map(([x, y, i]) => <path key={i} d="M0 -9 C7 -9 8 0 0 9 C-8 0 -7 -9 0 -9Z" fill="#ffb3cd" opacity={0.75} transform={`translate(${x} ${y}) rotate(${i * 43}) scale(${0.7 + (i % 3) * 0.25})`} />)}</g>;
    case 'night': return <g>{scatter(60).map(([x, y, i]) => <circle key={i} cx={x} cy={y} r={i % 4 ? 1.6 : 3} fill="#fff3b8" />)}{at('moon', 24, 460, 0.5)}{at('star', 340, 330, 0.24)}</g>;
    default: return <g>{scatter(60).map(([x, y, i]) => <circle key={i} cx={x} cy={y} r={i % 2 ? 5 : 7} fill="#fff" opacity={0.75} />)}</g>;
  }
}

const FACE: Record<string, [string, string]> = { friends: ['#f0e8ff', '#cdb8f3'], moments: ['#e3f7ee', '#a8dcc4'], season: ['#e4f2ff', '#a9cdef'], gold: ['#ffe48c', '#d9a62b'] };
export function StampArt({ id }: { id: string }) {
  const [face, edge] = FACE[stampById(id)?.group ?? ''] ?? ['#fff3d9', '#f3c9a0'];
  const gold = id.startsWith('x:');
  const holes = [] as [number, number][];
  for (let i = 0; i <= 5; i++) holes.push([-27 + i * 10.8, -33], [-27 + i * 10.8, 33]);
  for (let i = 0; i <= 6; i++) holes.push([-27, -33 + i * 11], [27, -33 + i * 11]);
  return (
    <g>
      {holes.map(([x, y], i) => <circle key={`o${i}`} cx={x} cy={y + 1} r={5.2} fill="#d9bfd0" />)}
      <rect x={-27} y={-33} width={54} height={66} fill="#fff" />
      {holes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3.8} fill="#fff" />)}
      <rect x={-21} y={-27} width={42} height={54} rx={4} fill={face} stroke={edge} strokeWidth={gold ? 3 : 2} />
      {gold && <><path d="M-21 6 L6 -27 H17 L-21 20Z M-6 27 L21 -6 V6 L4 27Z" fill="#fff6cf" opacity={0.75} /><path d="M-15 -20 h6 M-12 -23 v6 M12 12 h6 M15 9 v6" stroke="#fff" strokeWidth={2} strokeLinecap="round" /></>}
      <g transform="translate(0 -4) scale(.36)"><Art id={gold ? id.slice(2) : id} /></g>
      <path d="M-14 20 H14" stroke={gold ? '#c98a12' : '#e8567f'} strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

export function PictureArt({ id }: { id: string }) {
  if (id.startsWith('y:')) return <g transform="translate(-72 -84)"><Yumori size={144} alive={false} expression={id.slice(2) as Expression} /></g>;
  return <g transform="scale(1.3)"><Art id={id} /></g>;
}

interface Props {
  card: Card;
  className?: string;
  /** editing stickers */
  sel?: number | null;
  onDown?: (i: number, e: RPE<SVGGElement>) => void;
  onMove?: (e: RPE<SVGGElement>) => void;
  onUp?: () => void;
  onKey?: (i: number, e: KeyboardEvent) => void;
}
/** the card itself; writing is drawn apart from the SVG when it is saved as a picture */
const CardArt = forwardRef<SVGSVGElement, Props>(function CardArt({ card, className, sel = null, onDown, onMove, onUp, onKey }, ref) {
  const { t } = useApp();
  const P = t.post;
  const [, ready] = useState(0);
  // measure again once the lettering has loaded
  useEffect(() => { let on = true; document.fonts?.ready.then(() => on && ready(1)).catch(() => undefined); return () => { on = false; }; }, []);
  const paper = paperOf(card.paper);
  const ink = paper.dark ? '#fff8e8' : '#5b4366';
  const g = `cd-${paper.id}`;
  const sticker = (s: CardSticker, i: number) => (
    <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.r}) scale(${s.s})`} {...(onDown ? { onPointerDown: (e: RPE<SVGGElement>) => onDown(i, e), onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp, onKeyDown: (e: KeyboardEvent) => onKey?.(i, e), tabIndex: 0, role: 'button', 'aria-label': P.stickerN(i + 1), style: { cursor: 'grab', outline: 'none' } } : {})} data-sticker={s.id}>
      <circle r={30} fill="#fff" opacity={0} />
      <g transform="scale(.5)"><Art id={s.id} /></g>
      {sel === i && <circle data-ui="" r={31} fill="none" stroke="#ff6f9b" strokeWidth={3 / s.s} strokeDasharray="7 6" />}
    </g>
  );
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" className={className} role={onDown ? 'group' : 'img'} aria-label={`${card.to ? `${P.to} ${card.to}. ` : ''}${card.msg} ${card.from}`}>
      <defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={paper.bg[0]} /><stop offset="1" stopColor={paper.bg[1]} /></linearGradient></defs>
      <rect width={W} height={H} fill={`url(#${g})`} />
      <PaperArt id={paper.id} />
      <rect x={18} y={18} width={W - 36} height={H - 36} rx={24} fill={paper.dark ? '#3c3570' : '#ffffff'} opacity={paper.dark ? 0.72 : 0.84} />
      <rect x={25} y={25} width={W - 50} height={H - 50} rx={19} fill="none" stroke={paper.seal} strokeWidth={2} strokeDasharray="2 7" strokeLinecap="round" opacity={0.65} />
      <g transform="translate(180 146)"><PictureArt id={card.art} /></g>
      <g transform="translate(302 70) rotate(4)"><StampArt id={card.stamp} /></g>
      <g fill="none" stroke={ink} strokeWidth={2} opacity={0.4}><circle cx={270} cy={92} r={19} /><circle cx={270} cy={92} r={13} /><path d="M286 84 q7 -5 14 0 t14 0 M287 92 q7 -5 14 0 t14 0 M286 100 q7 -5 14 0 t14 0" {...{ strokeLinecap: 'round' as const }} /></g>
      <g data-ui="" fill={ink}>
        {cardText(card, { to: P.to, hint: P.hint }).map((r, i) => <text key={i} x={r.x} y={r.y} textAnchor={r.anchor} opacity={r.soft ? 0.5 : 1} style={{ fontFamily: 'var(--display)', fontWeight: 500, fontSize: r.size, whiteSpace: 'pre' }}>{r.text}</text>)}
      </g>
      {card.stickers.map(sticker)}
    </svg>
  );
});
export default CardArt;

/** step: 0 closed, 1 seal breaks, 2 flap up, 3 letter rises */
export function Envelope({ card, step }: { card: Card; step: number }) {
  const p = paperOf(card.paper);
  const [body, flap] = p.env;
  return (
    <div className={`penv s${step}`} aria-hidden="true">
      <svg className="penv-back" viewBox="0 0 300 200"><rect x={3} y={3} width={294} height={194} rx={16} fill={flap} {...S} /></svg>
      <svg className="penv-flap" viewBox="0 0 300 200"><path d="M8 8 Q10 4 16 4 H284 Q290 4 292 8 L160 118 Q150 126 140 118Z" fill={flap} {...S} /></svg>
      <div className="penv-letter"><CardArt card={card} /></div>
      <svg className="penv-front" viewBox="0 0 300 200">
        <path d="M3 14 L132 110 Q150 122 168 110 L297 14 V181 Q297 197 281 197 H19 Q3 197 3 181Z" fill={body} {...S} />
        <path d="M9 191 L122 106 M291 191 L178 106" {...S} strokeWidth={2.4} opacity={0.35} fill="none" />
      </svg>
      <svg className="penv-flap over" viewBox="0 0 300 200"><path d="M8 8 Q10 4 16 4 H284 Q290 4 292 8 L160 118 Q150 126 140 118Z" fill={flap} {...S} /></svg>
      <svg className="penv-seal" viewBox="-40 -40 80 80">
        <defs><clipPath id="seal-l"><path d="M-40 -40 H2 L-6 -14 L6 2 L-5 18 L2 40 H-40Z" /></clipPath><clipPath id="seal-r"><path d="M40 -40 H2 L-6 -14 L6 2 L-5 18 L2 40 H40Z" /></clipPath></defs>
        {['l', 'r'].map((k) => (
          <g key={k} className={`seal-${k}`}><g clipPath={`url(#seal-${k})`}>
            <path d="M0 -31 C10 -36 18 -28 25 -21 C34 -14 31 -5 31 3 C34 13 25 19 20 25 C12 33 5 30 -3 31 C-13 34 -20 26 -26 19 C-33 12 -30 4 -31 -4 C-32 -14 -24 -19 -18 -25 C-12 -32 -7 -29 0 -31Z" fill={p.seal} {...S} />
            <circle r={21} fill="#fff" opacity={0.22} />
            <g transform="scale(.32)"><Art id="mushroom" /></g>
          </g></g>
        ))}
      </svg>
    </div>
  );
}
