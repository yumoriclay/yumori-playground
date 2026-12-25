import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import { itemsOf, tabsOf, type DecorTab } from './decor';
import { FLOORS, WALLS } from './petData';
import type { RoomId } from './house';
import type { PetSave } from './petSave';

type Opt = { key: string; id: string | null | undefined; name: string; art?: string; swatch?: [string, string]; level?: number; cost?: number; from?: 'gift' | 'album' };

/** decorate the room you are looking at: every choice shows at once */
export default function DecorBar({ room, pet, level, onFocus, onSet, onBuy, onHint, onClose }: {
  room: RoomId; pet: PetSave; level: number; onFocus: (slot: string | null) => void; onSet: (room: RoomId, tab: DecorTab, id: string | null | undefined) => void; onBuy: (key: string, cost: number) => boolean; onHint: (text: string) => void; onClose: () => void;
}) {
  const { t, sfx } = useApp();
  const R = t.pet.room;
  const tabs = tabsOf(room);
  const [at, setAt] = useState(tabs[0].id);
  const tab = tabs.find((x) => x.id === at) ?? tabs[0];
  const paper = tab.kind === 'paper' || tab.kind === 'floor';
  useEffect(() => { onFocus(paper ? null : tab.id); }, [room, tab.id, paper]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => onFocus(null), []); // eslint-disable-line react-hooks/exhaustive-deps

  const look = pet.house.looks[room];
  const bed = room === 'bed';
  const own: Opt = { key: 'own', id: undefined, name: t.house.decor.own, art: tab.own === 'rug' ? 'rugRound' : tab.own === 'towel' ? 'ribbon' : tab.own };
  const none: Opt = { key: 'none', id: null, name: R.none };
  const sw = (kind: string, list: typeof WALLS): Opt[] => [...(bed ? [] : [{ key: 'own', id: undefined, name: t.house.decor.own }]), ...list.map((w) => ({ key: `${kind}:${w.id}`, id: w.id, name: R.names[w.id], swatch: [w.a, w.b] as [string, string], level: w.level, cost: w.cost }))];
  const opts: Opt[] = tab.kind === 'paper' ? sw('wall', WALLS) : tab.kind === 'floor' ? sw('floor', FLOORS)
    : [...(tab.own ? [own] : []), none, ...itemsOf(tab.kind).filter((d) => d.id !== tab.own).map((d) => ({ key: `decor:${d.id}`, id: d.id, name: R.names[d.id], art: d.art, level: d.level, cost: d.cost, from: d.from }))];
  const now = tab.kind === 'paper' ? (bed ? pet.room.wall : look?.wall) : tab.kind === 'floor' ? (bed ? pet.room.floor : look?.floor)
    : bed ? pet.room.slots[tab.id as keyof typeof pet.room.slots] ?? null : look?.slots?.[tab.id] === undefined ? (tab.own ? undefined : null) : look.slots[tab.id];

  const has = (o: Opt) => !o.id || pet.owned.includes(o.key) || (!o.cost && !o.from && (!o.level || o.level <= level));
  const choose = (o: Opt) => {
    if (!has(o)) {
      if (o.from) { sfx('hint'); onHint(o.from === 'gift' ? t.house.decor.fromGift : t.house.decor.fromAlbum); return; }
      if (o.level && o.level > level) { sfx('hint'); onHint(t.house.decor.atLevel(o.level)); return; }
      if (!onBuy(o.key, o.cost ?? 0)) return;
    }
    sfx(o.id === null ? 'remove' : 'place');
    onSet(room, tab, o.id);
  };
  return (
    <motion.section className="hs-bar decor-bar" initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
      <div className="decor-top">
        <div className="chip-row" role="tablist" aria-label={R.title}>
          {tabs.map((x) => <button key={x.id} type="button" role="tab" aria-selected={x.id === tab.id} className={`chip sm ${x.id === tab.id ? 'on' : ''}`} onClick={() => { sfx('switch'); setAt(x.id); }}>{x.kind === 'paper' ? R.wall : x.kind === 'floor' ? R.floor : bed ? R.slots[x.id] : t.house.decor.spots[x.id]}</button>)}
        </div>
        <button type="button" className="btn btn-primary btn-small" onClick={onClose}>{t.common.done}</button>
      </div>
      <div className="decor-row" key={`${room}${tab.id}`}>
        {opts.map((o) => {
          const ok = has(o);
          const lv = !ok && !!o.level && o.level > level;
          return (
            <button key={o.key} type="button" aria-pressed={now === o.id} className={`hs-tool ${now === o.id ? 'sel' : ''} ${lv || (!ok && o.from) ? 'far' : ''}`} onClick={() => choose(o)}
              aria-label={`${o.name}${ok ? '' : o.from ? `, ${o.from === 'gift' ? t.house.decor.fromGift : t.house.decor.fromAlbum}` : lv ? `, ${R.level(o.level!)}` : `, ${R.buy(o.cost ?? 0)}`}`}>
              {o.swatch ? <span className="pet-swatch" style={{ background: `linear-gradient(${o.swatch[0]}, ${o.swatch[1]})` }} /> : o.art ? <ArtIcon id={o.art} size={44} /> : <span className="pet-none">{o.id === null ? '∅' : '↺'}</span>}
              <small>{o.name}</small>
              {!ok && <i className="pet-room-price">{o.from ? <ArtIcon id={o.from === 'gift' ? 'ribbon' : 'star'} size={12} /> : lv ? <><IconLock size={10} /> {R.level(o.level!)}</> : <>♥ {o.cost}</>}</i>}
            </button>
          );
        })}
      </div>
    </motion.section>
  );
}
