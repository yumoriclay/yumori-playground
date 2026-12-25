import { useId, useState, type PointerEvent as RPE, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { ArtIcon } from '../../assets/art/art';
import { PajamaIcon, ToolArt } from './HouseArt';
import { ROOMS, roomFor, type RoomId, type ToolId } from './house';
import type { NeedId, PetFood } from './petData';

/** a snack with real bites taken out of it (drinks just get lower) */
export function Bitten({ food, bites, size = 60 }: { food: PetFood; bites: number; size?: number }) {
  const id = useId();
  const drink = food.cat === 'drink';
  if (drink) return <span style={{ display: 'block', lineHeight: 0, transform: bites ? `rotate(${-10 * bites}deg)` : undefined }}><ArtIcon id={food.art} size={size} /></span>;
  const HOLES = [[[14, 6, 13], [30, 10, 12]], [[46, 14, 14], [60, 22, 13], [8, 24, 13]], [[22, 34, 15], [40, 40, 13]]];
  return (
    <svg width={size} height={size} viewBox="0 0 60 60" overflow="visible" aria-hidden="true">
      <mask id={id}><rect x={-10} y={-10} width={80} height={80} fill="#fff" />{HOLES.slice(0, bites).flat().map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#000" />)}</mask>
      <g mask={`url(#${id})`}><ArtIcon id={food.art} size={60} /></g>
    </svg>
  );
}

/** a shelf of things to hold: drag one over Yumori, or tap it and it works by itself */
export function ToolShelf({ tools, tip, active, onGrab, next, children }: {
  /** the tool that helps right now gets a soft glow */
  next?: ToolId; tools: ToolId[]; tip: string; active: ToolId | null; onGrab: (id: ToolId, e: RPE<HTMLButtonElement> | null, from: DOMRect) => void; children?: ReactNode;
}) {
  const { t } = useApp();
  return (
    <motion.section className="hs-bar" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <p className="hs-tip" aria-live="polite">{tip}</p>
      <div className="hs-tools">
        {tools.map((id) => (
          <button key={id} type="button" className={`hs-tool ${active === id ? 'on' : ''} ${next === id ? 'next' : ''}`} aria-label={t.house.tools[id]}
            onPointerDown={(e) => { e.preventDefault(); onGrab(id, e, e.currentTarget.getBoundingClientRect()); }}
            onClick={(e) => { if (e.detail === 0) onGrab(id, null, e.currentTarget.getBoundingClientRect()); }}>
            <ToolArt id={id} size={44} />
            <small>{t.house.tools[id]}</small>
          </button>
        ))}
        {children}
      </div>
    </motion.section>
  );
}

export interface BedState { pajama: boolean; story: boolean; blanket: boolean; dark: boolean; asleep: boolean; cozy: number }
export function BedBar({ s, onDo }: { s: BedState; onDo: (id: 'pajama' | 'story' | 'blanket' | 'light' | 'sleep') => void }) {
  const { t } = useApp();
  const B = t.house.bed;
  const items: [Parameters<typeof onDo>[0], ReactNode, string, boolean][] = [
    ['pajama', <PajamaIcon key="p" size={42} />, s.pajama ? B.pajamaOff : B.pajama, s.pajama],
    ['story', <ArtIcon key="s" id="memoryBook" size={40} />, B.story, s.story],
    ['blanket', <ToolArt key="b" id="blanket" size={42} />, B.blanket, s.blanket],
    ['light', <ArtIcon key="l" id="lamp" size={40} />, s.dark ? B.lightOn : B.lightOff, s.dark],
    ['sleep', <ArtIcon key="z" id={s.asleep ? 'sun' : 'moon'} size={40} />, s.asleep ? B.wake : B.sleep, false],
  ];
  return (
    <motion.section className="hs-bar" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <p className="hs-tip">{s.asleep ? t.pet.asleepHint : t.house.hints.bed} <b>{B.cozy(s.cozy)}</b></p>
      <div className="hs-tools">
        {items.map(([id, art, label, on]) => (
          <button key={id} type="button" className={`hs-tool ${on ? 'done' : ''}`} aria-pressed={id === 'sleep' ? undefined : on} disabled={s.asleep && (id === 'pajama' || id === 'story')} onClick={() => onDo(id)}>
            {art}<small>{label}</small>
          </button>
        ))}
      </div>
    </motion.section>
  );
}

export function StoryCard({ index, onPage, onEnd, onClose }: { index: number; onPage: (n: number) => void; onEnd: () => void; onClose: () => void }) {
  const { t, sfx } = useApp();
  const [title, pages] = t.house.stories[index % t.house.stories.length];
  const [p, setP] = useState(0);
  const last = p === pages.length - 1;
  return (
    <motion.section className="hs-story" role="dialog" aria-label={title} initial={{ y: 40, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: 40, opacity: 0 }}>
      <button type="button" className="hs-story-x" onClick={onClose} aria-label={t.common.close}>×</button>
      <strong>{title}</strong>
      <motion.p key={p} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} aria-live="polite">{pages[p]}</motion.p>
      <div className="hs-story-foot">
        <span aria-hidden="true">{pages.map((_, i) => <i key={i} className={i <= p ? 'on' : ''} />)}</span>
        <button type="button" className="btn btn-small btn-primary" onClick={() => { sfx('slide'); if (last) onEnd(); else { setP(p + 1); onPage(p + 1); } }}>{last ? t.house.storyEnd : t.house.storyNext}</button>
      </div>
    </motion.section>
  );
}

/** what Yumori is thinking about; tapping goes there */
export function Thought({ need, food, onGo }: { need: NeedId | 'clinic' | null; food: string | null; onGo: () => void }) {
  const { t } = useApp();
  const room: RoomId = need === 'clinic' ? 'clinic' : need ? roomFor(need) : 'kitchen';
  return (
    <motion.button type="button" className="pet-wish" onClick={onGo} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
      aria-label={food ? `${t.pet.wishLabel} ${t.pet.food.names[food] ?? food}` : t.house.goTo(t.house.rooms[room])}>
      <ArtIcon id={food ?? ROOMS.find((r) => r.id === room)!.art} size={36} />
    </motion.button>
  );
}
