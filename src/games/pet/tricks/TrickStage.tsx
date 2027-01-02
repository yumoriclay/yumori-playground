import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type PointerEvent as RPE, type ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Yumori, { type Expression } from '../../../components/Yumori';
import { TrickActor } from './actor';
import { GUIDE, readGesture, type GestureId, type TrickId } from './trickData';

export interface StageHandle { play: (id: TrickId, how: 0 | 1 | 2, grade?: number) => number; left: () => number; face: (e: Expression) => void; burst: (s: string, n: number) => void }

export type Clothes = { over?: ReactNode; hat?: ReactNode; under?: ReactNode };

const HOLD = 520;

/** a small drawing of a finger movement */
export function Glyph({ id, size = 30 }: { id: GestureId; size?: number }) {
  const dot = id === 'tap' || id === 'hold';
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="tk-glyph">
      {id === 'hold' && <circle cx={50} cy={50} r={34} fill="none" strokeWidth={9} strokeDasharray="14 12" />}
      {id === 'tap' && <path d="M50 14 V26 M50 74 V86 M14 50 H26 M74 50 H86" strokeWidth={9} />}
      {dot ? <circle cx={50} cy={50} r={15} className="dot" /> : <path d={GUIDE[id]} fill="none" strokeWidth={11} />}
      {id === 'up' && <path d="M30 40 L50 18 L70 40" fill="none" strokeWidth={11} />}
      {id === 'down' && <path d="M30 60 L50 82 L70 60" fill="none" strokeWidth={11} />}
      {id === 'side' && <path d="M62 30 L84 50 L62 70" fill="none" strokeWidth={11} />}
      {id === 'vee' && <path d="M46 38 L63 22 L78 40" fill="none" strokeWidth={9} />}
      {id === 'circle' && <path d="M34 8 L50 20 L36 34" fill="none" strokeWidth={9} />}
    </svg>
  );
}

/** Yumori in the spotlight; the whole area reads finger movements. */
const TrickStage = forwardRef<StageHandle, { clothes: Clothes; guide: GestureId | null; label: string; onGesture: (g: GestureId | null) => void; children?: ReactNode }>(
  function TrickStage({ clothes, guide, label, onGesture, children }, ref) {
    const { sfx, voice } = useApp();
    const calm = !!useReducedMotion();
    const root = useRef<HTMLDivElement>(null);
    const line = useRef<SVGPolylineElement>(null);
    const actor = useRef<TrickActor | null>(null);
    const [face, setFace] = useState<Expression>('happy');
    const [bits, setBits] = useState<{ id: number; s: string; x: number; y: number; d: number }[]>([]);
    const n = useRef(0);
    const pr = useRef<{ id: number; t: number; pts: { x: number; y: number }[]; timer: number } | null>(null);
    const fx = useRef({ sfx, voice, onGesture });
    fx.current = { sfx, voice, onGesture };

    const burst = (s: string, count: number) => {
      const add = Array.from({ length: count }, (_, i) => ({ id: ++n.current, s, x: 50 + (i - (count - 1) / 2) * 13 + (Math.random() - 0.5) * 8, y: 20 + Math.random() * 22, d: Math.random() * 0.15 }));
      setBits((b) => [...b.slice(-14), ...add]);
      window.setTimeout(() => setBits((b) => b.filter((q) => !add.includes(q))), 1300);
    };

    useEffect(() => {
      if (!root.current) return;
      const a = new TrickActor(root.current, calm, {
        face: setFace, sfx: (s) => fx.current.sfx(s), voice: (v) => fx.current.voice(v), pop: (s) => burst(s, 3),
      });
      actor.current = a;
      return () => { a.destroy(); window.clearTimeout(pr.current?.timer); };
    }, [calm]);

    useImperativeHandle(ref, () => ({
      play: (id, how, grade) => actor.current?.play(id, how, grade) ?? 0,
      left: () => actor.current?.left ?? 0,
      face: setFace,
      burst,
    }), []);

    const draw = () => line.current?.setAttribute('points', (pr.current?.pts ?? []).slice(-60).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
    const at = (e: RPE) => { const r = root.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const down = (e: RPE<HTMLDivElement>) => {
      if (pr.current) return;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      const p = { id: e.pointerId, t: performance.now(), pts: [at(e)], timer: 0 };
      p.timer = window.setTimeout(() => {
        // a finger that stays put is a movement of its own
        if (pr.current !== p || p.pts.some((q) => Math.hypot(q.x - p.pts[0].x, q.y - p.pts[0].y) > 12)) return;
        pr.current = null;
        draw();
        fx.current.onGesture('hold');
      }, HOLD);
      pr.current = p;
      draw();
    };
    const move = (e: RPE) => {
      const p = pr.current;
      if (!p || p.id !== e.pointerId) return;
      const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
      const r = root.current!.getBoundingClientRect();
      if (all.length) all.forEach((q) => p.pts.push({ x: q.clientX - r.left, y: q.clientY - r.top }));
      else p.pts.push(at(e));
      draw();
    };
    const up = (e: RPE, cancel = false) => {
      const p = pr.current;
      if (!p || p.id !== e.pointerId) return;
      window.clearTimeout(p.timer);
      pr.current = null;
      if (!cancel) fx.current.onGesture(readGesture(p.pts, performance.now() - p.t));
      draw();
    };

    return (
      <div ref={root} className="tk-stage" onPointerDown={down} onPointerMove={move} onPointerUp={(e) => up(e)} onPointerCancel={(e) => up(e, true)} onContextMenu={(e) => e.preventDefault()} role="img" aria-label={label}>
        <div className="tk-spot" aria-hidden="true" />
        <div className="tk-floor" aria-hidden="true" />
        {children}
        <div className="tk-actor" aria-hidden="true">
          <div className="tk-shadow" />
          <div className="tk-body">
            <Yumori expression={face} size="100%" alive={false} under={clothes.under} over={clothes.over} hat={(
              <>
                {clothes.hat}
                <g className="tk-ball" opacity={0}><circle r={20} fill="#9fdcf0" stroke="#6b4a5a" strokeWidth={4} /><path d="M-19 -5 Q0 6 19 -5 M-15 13 Q0 22 15 13" fill="none" stroke="#fff" strokeWidth={5} /><circle cx={-7} cy={-9} r={4} fill="#fff" /></g>
              </>
            )} />
          </div>
        </div>
        {guide && (
          <svg className="tk-guide" viewBox="0 0 100 100" aria-hidden="true" key={guide}>
            <path d={GUIDE[guide]} className={guide === 'tap' || guide === 'hold' ? 'press' : ''} />
            <circle r={6} className={guide === 'tap' ? 'tapping' : guide === 'hold' ? 'holding' : ''} cx={guide === 'tap' || guide === 'hold' ? 50 : undefined} cy={guide === 'tap' || guide === 'hold' ? 50 : undefined}>
              {guide !== 'tap' && guide !== 'hold' && <animateMotion path={GUIDE[guide]} dur={guide === 'zigzag' || guide === 'circle' ? '2.2s' : '1.5s'} repeatCount="indefinite" keyPoints="0;1;1" keyTimes="0;0.75;1" calcMode="linear" />}
            </circle>
          </svg>
        )}
        <svg className="tk-trail" aria-hidden="true"><polyline ref={line} /></svg>
        <div className="tk-bits" aria-hidden="true">{bits.map((b) => <span key={b.id} style={{ left: `${b.x}%`, top: `${b.y}%`, animationDelay: `${b.d}s` }}>{b.s}</span>)}</div>
      </div>
    );
  },
);
export default TrickStage;
