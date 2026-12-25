import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { Art, ArtIcon } from '../../assets/art/art';
import { GIFTS, PAGES, STICKERS, isDone, progressOf, requestById } from './daily';
import { cropById } from './farm';
import { decorById } from './petData';
import type { PetCounters } from './petData';
import type { RoomId } from './house';
import type { useDaily } from './useDaily';

/** a round sticker, drawn without filters so it also survives in photos (centred on 0,0; radius 50) */
export function StickerG({ id, shiny }: { id: string; shiny?: boolean }) {
  return (
    <g>
      <circle r={49} fill="#6b4a5a" opacity={0.16} cy={2} /><circle r={48} fill="#fff" /><circle r={43} fill={shiny ? '#fff3b8' : '#fff0f6'} stroke={shiny ? '#ffd34d' : '#ffd6e4'} strokeWidth={3} />
      <g transform="scale(.72)"><Art id={id} /></g>
      {shiny && [[-32, -30, 1], [34, -24, 0.7], [30, 32, 0.9]].map(([x, y, s]) => <path key={x} d="M0 -11 L3 -3 L11 0 L3 3 L0 11 L-3 3 L-11 0 L-3 -3Z" fill="#fff" stroke="#e9b83a" strokeWidth={2} transform={`translate(${x} ${y}) scale(${s})`} />)}
    </g>
  );
}
export const Sticker = ({ id, shiny, size = 64 }: { id: string; shiny?: boolean; size?: number | string }) => <svg viewBox="-50 -50 100 103" width={size} height={size} aria-hidden="true"><StickerG id={id} shiny={shiny} /></svg>;

export function GiftBox({ size = '100%', open = false }: { size?: number | string; open?: boolean }) {
  const o = { stroke: '#6b4a5a', strokeWidth: 3.5, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 100 104" width={size} height={size} overflow="visible" aria-hidden="true">
      <ellipse cx={50} cy={99} rx={42} ry={4} fill="#6b4a5a" opacity={0.12} />
      <path d="M14 44 H86 V90 C86 96 82 98 78 98 H22 C18 98 14 96 14 90Z" fill="#ffb3cd" {...o} /><path d="M42 44 H58 V98 H42Z" fill="#fff3b8" {...o} />
      <g className="gift-lid" style={open ? { transform: 'translate(20px,-26px) rotate(24deg)' } : undefined}>
        <rect x={8} y={30} width={84} height={18} rx={5} fill="#ff8fb1" {...o} /><path d="M42 30 H58 V48 H42Z" fill="#fff3b8" {...o} />
        <path d="M50 30 C30 30 20 12 32 7 C42 3 50 18 50 30 C50 18 58 3 68 7 C80 12 70 30 50 30Z" fill="#ffe27a" {...o} />
      </g>
    </svg>
  );
}

export type TodayTab = 'today' | 'album';
export default function TodaySheet({ open, tab, setTab, daily, counters, onClose, onGo, onPhoto }: {
  open: boolean; tab: TodayTab; setTab: (t: TodayTab) => void; daily: ReturnType<typeof useDaily>; counters: PetCounters; onClose: () => void; onGo: (r: RoomId) => void; onPhoto: () => void;
}) {
  const { t, sfx } = useApp();
  const T = t.house.today;
  const A = t.house.album;
  const { d, won } = daily;
  const [shake, setShake] = useState(false);
  useEffect(() => { if (!open) daily.clearWon(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const unwrap = () => {
    if (shake || !daily.giftReady) return;
    setShake(true);
    sfx('rustle');
    window.setTimeout(() => { setShake(false); daily.openGift(); }, 650);
  };
  const at = daily.giftReady ? d.gifts % 7 : (d.gifts + 6) % 7;
  const have = STICKERS.filter((s) => d.album[s]).length;
  const what = (i: number) => { const g = GIFTS[i]; return g.big ? 'ribbon' : g.crops ? 'basket' : g.stickers === 2 ? 'starJar' : 'heart'; };
  return (
    <Modal open={open} onClose={onClose} className="pet-sheet today-sheet" labelledBy="today-title">
      <h2 id="today-title" className="modal-title">{tab === 'today' ? T.title : A.title}</h2>
      <div className="chip-row pet-room-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'today'} className={`chip sm ${tab === 'today' ? 'on' : ''}`} onClick={() => { sfx('switch'); setTab('today'); }}>{T.tab}</button>
        <button role="tab" aria-selected={tab === 'album'} className={`chip sm ${tab === 'album' ? 'on' : ''}`} onClick={() => { sfx('switch'); setTab('album'); }}>{A.tab} {have}/{STICKERS.length}</button>
      </div>
      <div aria-live="polite" className="today-live">
        <AnimatePresence mode="wait">
          {won && (
            <motion.div key={won.key} className="today-won" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 16 }}>
              <strong>{won.title}</strong>
              <div>
                {won.stickers.map((s, i) => <motion.span key={s + i} initial={{ scale: 0, rotate: -50 }} animate={{ scale: 1, rotate: i % 2 ? 6 : -6 }} transition={{ type: 'spring', stiffness: 260, damping: 12, delay: 0.15 + i * 0.16 }}><Sticker id={s} shiny={d.album[s] === 2} size={62} /><small>{A.names[s]}</small></motion.span>)}
                {won.decor.map((x) => <span key={x}><ArtIcon id={decorById(x)!.art} size={56} /><small>{t.pet.room.names[x]}</small></span>)}
                {won.crops.map(([c, n]) => <span key={c}><ArtIcon id={cropById(c)!.art} size={48} /><small>×{n}</small></span>)}
                {won.care > 0 && <span><ArtIcon id="heart" size={48} /><small>+{won.care}</small></span>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {tab === 'today' ? (
        <>
          <ol className="gift-track" aria-label={T.trackLabel(d.gifts % 7 || (d.gifts ? 7 : 0))}>
            {GIFTS.map((_, i) => { const done = daily.giftReady ? i < at : i <= at; return <li key={i} className={`${done ? 'done' : ''} ${daily.giftReady && i === at ? 'now' : ''}`}><ArtIcon id={what(i)} size={i === 6 ? 32 : 24} /><small>{done ? '✓' : i + 1}</small></li>; })}
          </ol>
          {daily.giftReady ? (
            <button type="button" className={`gift-btn ${shake ? 'shake' : ''}`} onClick={unwrap}><GiftBox size={92} open={false} /><b>{T.open}</b></button>
          ) : <p className="wd-more">{T.tomorrow}</p>}
          <h3>{T.asks}</h3>
          <ul className="ask-list">
            {d.ids.map((id, i) => {
              const r = requestById(id)!;
              const n = progressOf(d, i, counters);
              const got = d.claimed.includes(id);
              const ok = isDone(d, i, counters);
              return (
                <li key={id} className={got ? 'got' : ok ? 'ok' : ''}>
                  <ArtIcon id={r.art} size={40} />
                  <div><strong>{T.ask[id]}</strong><span className="ask-bar" role="img" aria-label={`${n}/${r.goal}`}><i style={{ width: `${(n / r.goal) * 100}%` }} /></span></div>
                  {got ? <b className="ask-tick">✓</b> : ok ? <button type="button" className="btn btn-primary btn-small" onClick={() => daily.claim(i)}>{T.take}</button> : <button type="button" className="btn btn-soft btn-small" onClick={() => (id === 'photo' ? onPhoto() : onGo(r.room))}>{n}/{r.goal} ›</button>}
                </li>
              );
            })}
          </ul>
          {d.owed > 0 && <button type="button" className="btn btn-primary btn-small" onClick={daily.collectOwed}>{T.owed(d.owed)}</button>}
          <p className="wd-more">{T.calm}</p>
        </>
      ) : (
        <div className="album">
          {PAGES.map((p) => {
            const n = p.stickers.filter((s) => d.album[s]).length;
            return (
              <section key={p.id} className={`album-page pg-${p.id}`}>
                <h3>{A.pages[p.id]} <small>{n}/8</small></h3>
                <div>{p.stickers.map((s) => <span key={s} className={d.album[s] ? '' : 'none'} title={d.album[s] ? A.names[s] : '???'}>{d.album[s] ? <Sticker id={s} shiny={d.album[s] === 2} size="100%" /> : <ArtIcon id={s} size="72%" />}<span className="sr-only">{d.album[s] ? A.names[s] : '???'}</span></span>)}</div>
                <p><ArtIcon id={decorById(p.prize)!.art} size={26} /> {n === 8 ? A.prizeGot(t.pet.room.names[p.prize]) : A.prize(t.pet.room.names[p.prize])}</p>
              </section>
            );
          })}
          <p className="wd-more">{A.how}</p>
        </div>
      )}
      <div className="modal-actions"><button className="btn btn-primary" onClick={onClose}>{t.common.done}</button></div>
    </Modal>
  );
}
