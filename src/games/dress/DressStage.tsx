import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Yumori, { type Expression } from '../../components/Yumori';
import { buzz } from '../../services/buzz';
import { OutfitLayers, SLOTS, type Slot } from './outfit';
import { tintKey } from './dye';
import { sparkle, useModel } from './model';

type Look = Record<string, string | null>;
const changed = (a: Look, b: Look): Slot[] => SLOTS.filter((s) => (a[s] ?? null) !== (b[s] ?? null));

/** Yumori on the fitting-room stage: swing it, twirl it, and it changes clothes in a spin. */
export default function DressStage({ outfit, pose, onTap }: { outfit: Look; pose: Expression; onTap: () => void }) {
  const { t, sfx, voice } = useApp();
  const calm = !!useReducedMotion();
  const [shown, setShown] = useState<Look>(outfit);
  const [magic, setMagic] = useState(0);
  const [face, setFace] = useState<Expression | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const model = useModel(body, calm);
  const target = useRef(outfit), now = useRef(outfit);
  const put = (l: Look) => { now.current = l; setShown(l); };

  // clothes picked during a playful twirl go on when it ends
  const catchUp = () => put(target.current);

  useEffect(() => {
    target.current = outfit;
    const m = model.current, diff = changed(now.current, outfit);
    if (!m || !diff.length) { if (now.current !== outfit) { put(outfit); if (m) m.squash(-3); } return; }
    if (m.spinning) return; // the turn that is going on will pick this up
    const many = diff.length > 1;
    if (many && !calm) { setMagic((x) => x + 1); sfx('whoosh'); }
    m.spin(many ? 3 : 1, (i, of) => {
      const left = changed(now.current, target.current);
      if (!left.length) return;
      const take = left.slice(0, Math.ceil(left.length / Math.max(1, of - i - (many ? 1 : 0))));
      const next = { ...now.current };
      take.forEach((s) => { next[s] = target.current[s] ?? null; next[tintKey(s)] = target.current[tintKey(s)] ?? null; });
      put(next);
      if (many) sfx('pop', { pitch: 0.85 + i * 0.1 });
    }, () => {
      put(target.current);
      m.squash(-4);
      if (!calm) sparkle(box.current, many ? 18 : 8);
      if (many) { sfx('sparkle'); setMagic(0); }
    });
  }, [outfit, calm, model, sfx]);

  const press = useRef<{ id: number; x: number; lx: number; lt: number; v: number; moved: boolean } | null>(null);
  const down = (e: RPE) => {
    if (press.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { id: e.pointerId, x: e.clientX, lx: e.clientX, lt: performance.now(), v: 0, moved: false };
  };
  const move = (e: RPE) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    const n = performance.now(), dt = Math.max(1, n - p.lt);
    p.v = p.v * 0.5 + ((e.clientX - p.lx) / dt) * 500;
    p.lx = e.clientX; p.lt = n;
    if (!p.moved && Math.abs(e.clientX - p.x) > 6) { p.moved = true; setFace('laugh'); }
    if (p.moved) model.current?.drag(e.clientX - p.x);
  };
  const up = (e: RPE) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    setFace(null);
    const m = model.current;
    if (!m) return;
    if (p.moved) {
      const v = performance.now() - p.lt > 120 ? 0 : p.v;
      if (m.release(e.type === 'pointercancel' ? 0 : v, catchUp)) { sfx('whoosh'); voice('laugh'); buzz(12); }
    } else { m.jump(); sfx('boing'); onTap(); }
  };

  return (
    <div className="ds-model-box" ref={box}>
      {magic > 0 && (
        <svg key={magic} className="ds-swirl" viewBox="0 0 240 260" aria-hidden="true">
          {[0, 1, 2].map((i) => <ellipse key={i} cx={120} cy={70 + i * 62} rx={92 - i * 6} ry={20} pathLength={100} style={{ animationDelay: `${i * 0.14}s`, stroke: ['#ffd34d', '#ff9fbd', '#b59ce8'][i] }} />)}
        </svg>
      )}
      <div
        ref={body}
        className="ds-model"
        role="button"
        tabIndex={0}
        aria-label={t.dress.tapYumori}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); model.current?.jump(); onTap(); }
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (!model.current?.spinning) { model.current?.spin(2, undefined, catchUp); sfx('whoosh'); } }
        }}
      >
        <Yumori expression={face ?? pose} size={190} wave {...OutfitLayers(shown)} />
      </div>
    </div>
  );
}
