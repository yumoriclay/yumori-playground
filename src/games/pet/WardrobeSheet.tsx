import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import { DRESS_ITEMS, OutfitLayers, SLOTS, type Slot } from '../dress/outfit';
import { ownsItem } from '../dress/shop';
import { tintKey } from '../dress/dye';
import { clothesLayers } from './clothes';
import type { PetSave } from './petSave';
import { WEAR, ownsWear, type Wear } from './wear';

type Tab = 'home' | Slot;

/** Yumori's wardrobe: clothes that belong to the house, plus every piece already owned in Dress Up */
export default function WardrobeSheet({ open, pet, level, onClose, onWear, onItem, onFavorite, onBuy }: {
  open: boolean; pet: PetSave; level: number; onClose: () => void;
  onWear: (id: string | null) => void;
  onItem: (slot: Slot, id: string | null, tint: string | null) => void;
  onFavorite: () => void;
  onBuy: (key: string, cost: number) => boolean;
}) {
  const { t, sfx, progress } = useApp();
  const W = t.house.wardrobe;
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<Tab>('home');
  const [note, setNote] = useState('');
  const h = pet.house;
  const layers = clothesLayers(h, 'all');
  const tints = progress.dress.tints ?? {};

  const pickWear = (w: Wear) => {
    if (h.wear === w.id) { sfx('remove'); setNote(''); onWear(null); return; }
    if (!ownsWear(w, pet.owned, pet.counters.cures ?? 0)) {
      if (w.cures || (w.level && w.level > level) || !onBuy(`wear:${w.id}`, w.cost)) {
        sfx('wrong');
        setNote(w.cures ? W.byCures(pet.counters.cures ?? 0, w.cures) : w.level && w.level > level ? t.pet.room.level(w.level) : W.needMore(w.cost - pet.care));
        return;
      }
    }
    sfx('rustle');
    setNote(W.does[w.id] ?? '');
    onWear(w.id);
  };

  return (
    <Modal open={open} onClose={onClose} className="pet-sheet pet-wardrobe" labelledBy="pet-wear-title">
      <h2 id="pet-wear-title" className="modal-title">{W.title}</h2>
      <div className="wd-closet">
        <div className="wd-in">
          <span className="wd-rail" aria-hidden="true" />
          <motion.div key={`${h.wear}-${JSON.stringify(h.outfit)}`} initial={reduced ? false : { scaleX: 0.86, scaleY: 1.08 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 12 }}>
            <Yumori expression="happy" size={118} alive={false} {...layers} />
          </motion.div>
        </div>
        {!reduced && <><motion.i className="wd-door l" initial={{ rotateY: 0 }} animate={{ rotateY: -105 }} transition={{ delay: 0.25, duration: 0.7 }} /><motion.i className="wd-door r" initial={{ rotateY: 0 }} animate={{ rotateY: 105 }} transition={{ delay: 0.25, duration: 0.7 }} /></>}
      </div>
      <p className="wd-note" aria-live="polite">{note || <><ArtIcon id="heart" size={16} /> {pet.care} {t.pet.careShort}</>}</p>
      <div className="chip-row pet-room-tabs" role="tablist">
        {(['home', ...SLOTS] as Tab[]).map((x) => (
          <button key={x} role="tab" aria-selected={tab === x} className={`chip sm ${tab === x ? 'on' : ''}`} onClick={() => { sfx('switch'); setTab(x); setNote(''); }}>{x === 'home' ? W.home : t.dress.slots[x]}</button>
        ))}
      </div>
      <div className="pet-room-grid">
        {tab === 'home' ? WEAR.map((w) => {
          const owned = ownsWear(w, pet.owned, pet.counters.cures ?? 0);
          const low = !owned && !!w.level && w.level > level;
          return (
            <button key={w.id} className={`pet-room-opt ${h.wear === w.id ? 'on' : ''} ${low || (!owned && w.cures) ? 'locked' : ''}`} aria-pressed={h.wear === w.id} aria-label={`${W.names[w.id]}${owned ? '' : w.cures ? `, ${W.byCures(pet.counters.cures ?? 0, w.cures)}` : `, ♥ ${w.cost}`}`} onClick={() => pickWear(w)}>
              <Yumori expression="idle" size={58} alive={false} over={w.over} hat={w.hat} />
              <small>{W.names[w.id]}</small>
              {!owned && <span className="pet-room-price">{w.cures ? <><IconLock size={11} /> {pet.counters.cures ?? 0}/{w.cures}</> : low ? <><IconLock size={11} /> {t.pet.room.level(w.level!)}</> : <>♥ {w.cost}</>}</span>}
            </button>
          );
        }) : (
          <>
            <button className={`pet-room-opt ${!h.outfit[tab] ? 'on' : ''}`} aria-pressed={!h.outfit[tab]} onClick={() => { sfx('remove'); onItem(tab, null, null); }}><span className="pet-room-opt-art"><span className="pet-none">∅</span></span><small>{t.pet.room.none}</small></button>
            {DRESS_ITEMS.filter((i) => i.slot === tab && ownsItem(progress, i)).map((i) => (
              <button key={i.id} className={`pet-room-opt ${h.outfit[tab] === i.id ? 'on' : ''}`} aria-pressed={h.outfit[tab] === i.id} onClick={() => { sfx('equip'); setNote(''); onItem(tab, i.id, tints[i.id] ?? null); }}>
                <Yumori expression="idle" size={58} alive={false} {...OutfitLayers({ [i.slot]: i.id, [tintKey(i.slot)]: tints[i.id] ?? null })} />
                <small>{t.dress.items[i.id]}</small>
              </button>
            ))}
          </>
        )}
      </div>
      {tab !== 'home' && <p className="wd-more">{W.more}</p>}
      <div className="modal-actions">
        {progress.dress.favorite && <button className="btn btn-soft" onClick={() => { sfx('rustle'); setNote(''); onFavorite(); }}>{W.favorite}</button>}
        <button className="btn btn-primary" onClick={onClose}>{t.common.done}</button>
      </div>
    </Modal>
  );
}
