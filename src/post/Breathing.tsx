import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import Yumori from '../components/Yumori';

/** in 4, rest 2, out 6: five rounds make one minute */
const PHASES = [{ id: 'in', s: 4 }, { id: 'hold', s: 2 }, { id: 'out', s: 6 }] as const;
const ROUND = 12;
const ROUNDS = 5;
const READY = 3;

export default function Breathing({ onClose }: { onClose: () => void }) {
  const { t, sfx, voice, update } = useApp();
  const P = t.post;
  const [time, setTime] = useState(-READY);
  const box = useRef<HTMLDivElement>(null);
  const over = time >= ROUND * ROUNDS;
  useEffect(() => {
    if (over) return;
    let prev = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      // time stands still while the page is out of sight
      const d = document.hidden ? 0 : Math.min(0.5, (now - prev) / 1000);
      prev = now;
      setTime((x) => x + d);
    }, 100);
    return () => window.clearInterval(id);
  }, [over]);
  useEffect(() => {
    if (!over) return;
    sfx('sparkle');
    voice('stretch');
    update((p) => ({ ...p, messages: { ...p.messages, breaths: (p.messages.breaths ?? 0) + 1 } }));
  }, [over]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.querySelector('button')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current();
      if (e.key === 'Tab') e.preventDefault();
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); before?.focus?.(); };
  }, []);

  const ready = time < 0;
  let at = ready || over ? 0 : time % ROUND;
  let phase: (typeof PHASES)[number] = PHASES[0];
  for (const p of PHASES) { phase = p; if (at < p.s) break; at -= p.s; }
  const round = Math.min(ROUNDS, Math.floor(Math.max(0, time) / ROUND) + 1);
  const cls = over ? 'done' : ready ? 'ready' : phase.id;
  return (
    <div ref={box} className={`breath ${cls}`} role="dialog" aria-modal="true" aria-labelledby="breath-title">
      <h2 id="breath-title">{over ? P.breathDone : P.breathe}</h2>
      <div className="breath-orb"><i /><i /><i /><div><Yumori expression={over ? 'happy' : phase.id === 'out' && !ready ? 'cozy' : 'happy'} size={150} alive={over} /></div></div>
      <p className="breath-word" aria-live="polite">{over ? P.breathDoneSub : ready ? P.breathReady : P.phase[phase.id]}</p>
      <p className="breath-n" aria-hidden="true">{over ? '' : ready ? Math.ceil(-time) : Math.ceil(phase.s - at)}</p>
      <div className="breath-dots" aria-hidden="true">{Array.from({ length: ROUNDS }, (_, i) => <b key={i} className={over || i < round - 1 ? 'on' : i === round - 1 && !ready ? 'now' : ''} />)}</div>
      <button type="button" className={`btn ${over ? 'btn-primary' : 'btn-soft'}`} onClick={() => { sfx('tap'); onClose(); }}>{over ? t.common.done : P.breathStop}</button>
      {!over && <small>{P.breathHow}</small>}
    </div>
  );
}
