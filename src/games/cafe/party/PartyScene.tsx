import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { useApp } from '../../../context/AppContext';
import { Art } from '../../../assets/art/art';
import Yumori from '../../../components/Yumori';
import { guestById } from '../cafeWorld';
import { buzz } from '../../../services/buzz';
import { CakeSvg, TOP, type CakeLook } from '../lab/CakeArt';
import type { Letter } from './partyData';

const O = '#6b4a5a';
const WAX = ['#ffb3cb', '#b9a5ee', '#a5dfc8', '#ffd98a', '#a9cff5'];
/** the cake on the party table: 0.9 of its own drawing */
const K = 0.9, CAKE = { x: 45, y: 206 };
const MID = { x: CAKE.x + TOP.cx * K, y: CAKE.y + TOP.cy * K, rx: TOP.rx * K, ry: TOP.ry * K };
const TALL = 34;
export const MAX_CANDLES = 8;

/** the café only knows most guests by their faces: here they get a body and a party hat [fur, top of the head] */
const BODY: Record<string, [string, number]> = { bunny: ['#ffffff', -6], bear: ['#d9ae8a', -25], kitty: ['#fff4e3', -24], fox: ['#ffb27a', -25], frog: ['#a9e6c3', -11], duck: ['#fff3a8', -23] };
function Pal({ id, i }: { id: string; i: number }) {
  const b = BODY[id], c = WAX[i % 5], line = { stroke: O, strokeWidth: 3, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <g>
      {b && <><path d="M-17 22 C-30 34 -33 70 -33 140 L33 140 C33 70 30 34 17 22 Z" fill={b[0]} {...line} /><path d="M-25 52 C-36 62 -36 82 -26 88 M25 52 C36 62 36 82 26 88" fill="none" {...line} /></>}
      {(id === 'snail' || id === 'cousin') && <path d="M-36 30 Q0 20 36 30 Q42 40 34 46 L30 140 L-30 140 L-34 46 Q-42 40 -36 30 Z" fill={c} {...line} />}
      <Art id={guestById(id)!.art} />
      {b && <path d="M-11 37 L0 42 L11 37 L11 50 L0 45 L-11 50 Z" fill={c} {...line} strokeWidth={2.4} />}
      {b && <g transform={`translate(0 ${b[1]}) rotate(${i % 2 ? 7 : -7})`}><path d="M-11 3 Q0 8 11 3 L0 -25 Z" fill={c} {...line} strokeWidth={2.6} /><path d="M-7 -6 Q0 -2 5 -11" fill="none" stroke="#fff" strokeWidth={3} /><circle cy={-26} r={4.5} fill="#fff" {...line} strokeWidth={2.2} /></g>}
    </g>
  );
}

export interface Candle { x: number; y: number; lit: boolean; /** how much breath it can still take */ life: number }
export type PartyPhase = 'place' | 'light' | 'wish' | 'blow' | 'cheer';

/** the party: put the candles on, light them, make a wish, and help blow them out */
export default function PartyScene({ letter, look, phase, setPhase, candles, setCandles, svgRef }: {
  letter: Letter; look: CakeLook; phase: PartyPhase; setPhase: (p: PartyPhase) => void;
  candles: Candle[]; setCandles: (f: (c: Candle[]) => Candle[]) => void; svgRef: RefObject<SVGSVGElement | null>;
}) {
  const { t, sfx, voice } = useApp();
  const L = t.lab.party;
  const [flame, setFlame] = useState<{ x: number; y: number } | null>(null);
  const [blowing, setBlowing] = useState(false);
  const cs = useRef(candles);
  cs.current = candles;
  const held = useRef(false);

  const at = (e: PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 360, y: ((e.clientY - r.top) / r.height) * 420 };
  };

  const place = (p: { x: number; y: number }) => {
    // tapping a candle takes it off again
    const i = cs.current.findIndex((c) => Math.abs(c.x - p.x) < 9 && p.y < c.y + 6 && p.y > c.y - TALL - 14);
    if (i >= 0) { sfx('remove'); setCandles((l) => l.filter((_, k) => k !== i)); return; }
    const dx = (p.x - MID.x) / MID.rx, dy = (p.y - MID.y) / MID.ry, d = Math.hypot(dx, dy);
    if (d > 1.25) return;
    if (cs.current.length >= MAX_CANDLES) { sfx('wrong'); return; }
    const k = d > 0.8 ? 0.8 / d : 1;
    sfx('place', { pitch: 1.2 + cs.current.length * 0.05 });
    buzz(8);
    setCandles((l) => [...l, { x: MID.x + dx * k * MID.rx, y: MID.y + dy * k * MID.ry, lit: false, life: 1 }]);
  };
  const touchWicks = (p: { x: number; y: number }) => {
    const hit = cs.current.findIndex((c) => !c.lit && Math.hypot(c.x - p.x, c.y - TALL - 4 - p.y) < 15);
    if (hit < 0) return;
    sfx('flame');
    buzz(10);
    const next = cs.current.map((c, i) => (i === hit ? { ...c, lit: true } : c));
    cs.current = next;
    setCandles(() => next);
    if (next.every((c) => c.lit)) { held.current = false; setFlame(null); window.setTimeout(() => setPhase('wish'), 500); }
  };
  // the match head is a little above the finger, so the finger never hides it
  const head = (p: { x: number; y: number }) => ({ x: p.x, y: p.y - 26 });

  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary) return;
    const p = at(e);
    if (phase === 'place') { place(p); return; }
    if (phase !== 'light' && phase !== 'blow') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    held.current = true;
    if (phase === 'light') { setFlame(head(p)); touchWicks(head(p)); }
    else { setBlowing(true); sfx('whoosh'); }
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!held.current || phase !== 'light') return;
    const p = head(at(e));
    setFlame(p);
    touchWicks(p);
  };
  const up = () => { held.current = false; setFlame(null); setBlowing(false); };

  // breath: every flame gives in at its own moment, the nearest to the guest first
  useEffect(() => {
    if (phase !== 'blow' || !blowing) return;
    const id = window.setInterval(() => {
      let out = 0;
      const next = cs.current.map((c, i) => {
        if (!c.lit) return c;
        const life = c.life - 0.05 - 0.012 * ((i * 5) % 4);
        if (life > 0) return { ...c, life };
        out++;
        return { ...c, life: 0, lit: false };
      });
      cs.current = next;
      setCandles(() => next);
      if (out) { sfx('pop', { pitch: 0.9 + Math.random() * 0.3 }); buzz(8); }
      if (next.every((c) => !c.lit)) { window.clearInterval(id); setBlowing(false); held.current = false; window.setTimeout(() => setPhase('cheer'), 450); }
    }, 90);
    return () => window.clearInterval(id);
  }, [phase, blowing, setCandles, setPhase, sfx]);

  const [said, setSaid] = useState(false);
  useEffect(() => {
    if (phase !== 'cheer' || said) return;
    setSaid(true);
    sfx('clapBig');
    voice('happy');
    buzz(30);
  }, [phase, said, sfx, voice]);

  const dark = phase === 'wish' || phase === 'blow';
  const guest = guestById(letter.guest)!;
  const fest = phase === 'cheer';
  const lit = candles.some((c) => c.lit);
  const order = candles.map((c, i) => ({ ...c, i })).sort((a, b) => a.y - b.y);

  return (
    <svg ref={svgRef} viewBox="0 0 360 420" className={`party-svg ph-${phase} ${blowing ? 'blowing' : ''}`} role="img" aria-label={L.hints[phase]}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <defs>
        <linearGradient id="ptWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe6f0" /><stop offset="1" stopColor="#f1e8ff" /></linearGradient>
        <radialGradient id="ptGlow"><stop offset="0" stopColor="#ffe6a0" stopOpacity="0.85" /><stop offset="1" stopColor="#ffcf7a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="360" height="420" fill="url(#ptWall)" />
      {[[30, 120], [330, 100], [180, 70], [90, 60], [270, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} fill="#fff" />)}
      <path d="M-5 14 Q90 66 180 26 T365 18" fill="none" stroke={O} strokeWidth={2.5} />
      {Array.from({ length: 9 }, (_, i) => {
        const x = 20 + i * 40, y = [25, 38, 44, 40, 29, 19, 15, 15, 18][i];
        return <path key={i} d={`M${x - 11} ${y - 2} L${x + 11} ${y - 2} L${x} ${y + 20} Z`} fill={WAX[i % 5]} stroke={O} strokeWidth={2} strokeLinejoin="round" />;
      })}
      {/* friends and the guest of honour, behind the table */}
      {letter.friends.map((id, i) => (
        <g key={id} transform={`translate(${i ? 312 : 48} 196)`}><g className={`pt-pal ${fest ? 'hop' : 'sway'}`} style={{ animationDelay: `${i * 0.18}s` }}><g transform="scale(0.92)"><Pal id={id} i={i + 1} /></g></g></g>
      ))}
      <g transform="translate(180 156)"><g className={`pt-host ${fest ? 'hop' : blowing ? 'puff' : 'sway'}`}><g transform="scale(1.2)"><Pal id={guest.id} i={0} /></g></g></g>
      {/* table */}
      <path d="M-10 318 Q180 290 370 318 L370 430 L-10 430 Z" fill="#fff8ef" stroke={O} strokeWidth={3} />
      <path d="M-10 384 q15 16 30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 t30 0 L380 430 L-10 430 Z" fill="#ffd9e6" />
      <svg x={CAKE.x} y={CAKE.y} width={300 * K} height={210 * K} viewBox="0 0 300 210"><CakeSvg look={look} /></svg>
      {phase === 'place' && <ellipse cx={MID.x} cy={MID.y} rx={MID.rx * 0.86} ry={MID.ry * 0.86} fill="none" stroke="#ff8fb1" strokeWidth={2} strokeDasharray="5 6" className="pt-zone" />}
      <g transform="translate(292 322)"><g className={fest ? 'hop' : ''}><Yumori size={74} expression={fest ? 'excited' : dark ? 'cozy' : 'happy'} alive={false} /></g></g>

      <rect width="360" height="420" fill="#3b2a55" className="pt-dark" opacity={dark ? 0.52 : 0} pointerEvents="none" />
      {dark && lit && <ellipse cx={180} cy={215} rx={190} ry={150} fill="url(#ptGlow)" pointerEvents="none" className="pt-glow" />}

      {order.map((c) => (
        <g key={c.i} transform={`translate(${c.x} ${c.y})`} pointerEvents="none">
          <ellipse cx={0} cy={1} rx={7} ry={3} fill={look.cream} stroke={O} strokeWidth={1.2} />
          <rect x={-3.6} y={-TALL} width={7.2} height={TALL} rx={2.4} fill={WAX[c.i % 5]} stroke={O} strokeWidth={1.8} />
          {[8, 17, 26].map((y) => <path key={y} d={`M-3 ${-y} L3 ${-y - 4}`} stroke="#fff" strokeWidth={2} />)}
          <path d={`M0 ${-TALL} v-5`} stroke={O} strokeWidth={2} strokeLinecap="round" />
          {c.lit ? (
            <g transform={`translate(0 ${-TALL - 4}) rotate(${blowing ? (c.x < 180 ? -38 : 38) * (1.25 - c.life * 0.5) : 0}) scale(${0.55 + 0.45 * c.life})`}>
              <g className="pt-flame" style={{ animationDelay: `${-c.i * 0.13}s` }}>
                <path d="M0 2 C-7 -2 -5 -10 0 -18 C5 -10 7 -2 0 2 Z" fill="#ffb347" stroke="#f08a3c" strokeWidth={1.2} />
                <path d="M0 1 C-3.4 -1 -2.5 -6 0 -10 C2.5 -6 3.4 -1 0 1 Z" fill="#fff3b8" />
              </g>
            </g>
          ) : c.life <= 0 && phase !== 'cheer' ? <path className="pt-smoke" d={`M0 ${-TALL - 8} q-6 -8 0 -15 t0 -15`} fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" /> : null}
        </g>
      ))}
      {phase === 'light' && (
        <g transform={`translate(${flame?.x ?? 62} ${flame?.y ?? 372})`} pointerEvents="none" className={flame ? '' : 'pt-match'}>
          <path d="M0 0 L16 40" stroke="#e5b98a" strokeWidth={6} strokeLinecap="round" /><path d="M0 0 L16 40" stroke={O} strokeWidth={1.2} opacity={0.4} />
          <circle r={4.5} fill="#e8697f" /><path d="M0 4 C-8 -2 -6 -11 0 -20 C6 -11 8 -2 0 4 Z" fill="#ffb347" stroke="#f08a3c" strokeWidth={1.2} />
        </g>
      )}
      {fest && Array.from({ length: 26 }, (_, i) => (
        <rect key={i} className="pt-conf" x={(i * 53) % 350} y={-14} width={7} height={11} rx={2} fill={WAX[i % 5]} style={{ animationDelay: `${(i % 9) * 0.16}s`, ['--r' as string]: `${(i % 2 ? 1 : -1) * (200 + i * 20)}deg` }} />
      ))}
    </svg>
  );
}
