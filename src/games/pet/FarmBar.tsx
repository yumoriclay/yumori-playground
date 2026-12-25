import { useRef, type PointerEvent as RPE } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { IconLock } from '../../components/Icons';
import { ToolArt } from './HouseArt';
import { BuddyArt, SeedBag } from './FarmArt';
import { CROPS, type BuddyId, type CropId } from './farm';

export type Hand = { kind: 'can' } | { kind: 'seed'; crop: CropId };

/** the garden shelf: sweep the can or a seed bag over the beds, or simply tap */
export default function FarmBar({ tip, seed, level, thirstyNow, buddy, onTap, onDrag, onBuddy }: {
  tip: string; seed: CropId; level: number; thirstyNow: boolean; buddy: BuddyId | null;
  onTap: (h: Hand) => void; onDrag: (h: Hand, e: RPE<HTMLElement>) => void; onBuddy: () => void;
}) {
  const { t } = useApp();
  const down = useRef<{ x: number; y: number } | null>(null);
  const drag = (h: Hand) => ({
    onPointerDown: (e: RPE<HTMLButtonElement>) => { down.current = { x: e.clientX, y: e.clientY }; },
    onPointerMove: (e: RPE<HTMLButtonElement>) => {
      if (!down.current || Math.hypot(e.clientX - down.current.x, e.clientY - down.current.y) < 9) return;
      down.current = null;
      // on a touch screen the pointer belongs to the button until it is let go
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      onDrag(h, e);
    },
    onPointerUp: () => { down.current = null; },
    onPointerCancel: () => { down.current = null; },
    onClick: () => onTap(h),
  });
  return (
    <motion.section className="hs-bar" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <p className="hs-tip" aria-live="polite">{tip}</p>
      <div className="hs-tools farm-tools">
        <button type="button" className={`hs-tool ${thirstyNow ? 'next' : ''}`} {...drag({ kind: 'can' })}><ToolArt id="can" size={44} /><small>{t.house.farm.water}</small></button>
        <div className="farm-seeds">
          {CROPS.map((c) => {
            const locked = c.level > level;
            return (
              <button key={c.id} type="button" disabled={locked} aria-pressed={seed === c.id} className={`hs-tool ${seed === c.id ? 'sel' : ''}`} aria-label={`${t.house.farm.seedOf(t.house.farm.crops[c.id])}${locked ? `, ${t.core.level(c.level)}` : ''}`} {...drag({ kind: 'seed', crop: c.id })}>
                <SeedBag crop={c.id} /><small>{locked ? <><IconLock size={10} /> {t.core.level(c.level)}</> : t.house.farm.crops[c.id]}</small>
              </button>
            );
          })}
        </div>
        <button type="button" className="hs-tool" onClick={onBuddy}><span className="farm-pal"><BuddyArt id={buddy ?? 'bunny'} shape={!buddy} /></span><small>{t.house.farm.pals}</small></button>
      </div>
    </motion.section>
  );
}
