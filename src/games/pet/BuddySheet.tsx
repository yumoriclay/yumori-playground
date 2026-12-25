import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import { AccArt, BuddyArt } from './FarmArt';
import { ACCS, BUDDIES, CROPS, LOVE_STEPS, TRUST, hearts, type AccId, type BuddyId, type CropId, type FarmSave } from './farm';

const MAX = 12;

/** the companions' page: who comes along, a snack from the harvest, something pretty to wear */
export function BuddySheet({ open, farm, onClose, onActive, onName, onFeed, onAcc }: {
  open: boolean; farm: FarmSave; onClose: () => void; onActive: (id: BuddyId | null) => void; onName: (id: BuddyId, name: string) => void; onFeed: (id: BuddyId, crop: CropId) => void; onAcc: (id: BuddyId, acc: AccId | null) => void;
}) {
  const { t, sfx } = useApp();
  const F = t.house.farm;
  const [tab, setTab] = useState<BuddyId>('bunny');
  const [bite, setBite] = useState(0);
  useEffect(() => { if (open) setTab(farm.active ?? 'bunny'); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const b = farm.buddies[tab];
  const n = b ? hearts(b.love) : 0;
  const have = CROPS.filter((c) => (farm.stock[c.id] ?? 0) > 0);
  return (
    <Modal open={open} onClose={onClose} className="pet-sheet buddy-sheet" labelledBy="buddy-title">
      <h2 id="buddy-title" className="modal-title">{F.palsTitle}</h2>
      <div className="chip-row pet-room-tabs" role="tablist">
        {BUDDIES.map((x) => <button key={x.id} role="tab" aria-selected={tab === x.id} className={`chip sm ${tab === x.id ? 'on' : ''}`} onClick={() => { sfx('switch'); setTab(x.id); }}>{farm.buddies[x.id]?.name ?? F.kinds[x.id]}</button>)}
      </div>
      <motion.div key={`${tab}${bite}`} className="buddy-face" initial={{ scaleY: 0.9, scaleX: 1.08 }} animate={{ scaleX: 1, scaleY: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 9 }}><BuddyArt id={tab} acc={b?.acc ?? null} shape={!b} /></motion.div>
      {!b ? <p className="modal-body">{F.meetHow[tab]} {farm.trust[tab] > 0 && <b>♥ {farm.trust[tab]}/{TRUST}</b>}</p> : (
        <>
          <p className="buddy-hearts" aria-label={F.heartsLabel(n)}>{LOVE_STEPS.map((_, i) => <i key={i} className={i < n ? 'on' : ''}>♥</i>)}</p>
          <label className="buddy-name"><span>{F.name}</span><input key={tab} defaultValue={b.name} maxLength={MAX} onBlur={(e) => { const v = e.target.value.trim(); if (v) onName(tab, v); else e.target.value = b.name; }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
          <h3>{F.feedTitle(F.crops[BUDDIES.find((x) => x.id === tab)!.fav])}</h3>
          {have.length ? <div className="buddy-row">{have.map((c) => <button key={c.id} type="button" className="buddy-opt" aria-label={`${F.crops[c.id]} ×${farm.stock[c.id]}`} onClick={() => { setBite(bite + 1); onFeed(tab, c.id); }}><ArtIcon id={c.art} size={40} /><small>×{farm.stock[c.id]}</small></button>)}</div> : <p className="wd-more">{F.noHarvest}</p>}
          <h3>{F.dress}</h3>
          <div className="buddy-row">
            <button type="button" className={`buddy-opt ${!b.acc ? 'on' : ''}`} aria-pressed={!b.acc} aria-label={t.pet.room.none} onClick={() => { sfx('remove'); onAcc(tab, null); }}><span className="pet-none">∅</span></button>
            {ACCS.map((a) => <button key={a.id} type="button" disabled={n < a.hearts} className={`buddy-opt ${b.acc === a.id ? 'on' : ''}`} aria-pressed={b.acc === a.id} aria-label={`${F.accs[a.id]}${n < a.hearts ? `, ♥ ${a.hearts}` : ''}`} onClick={() => { sfx('equip'); onAcc(tab, a.id); }}><AccArt id={a.id} />{n < a.hearts && <small><IconLock size={10} /> ♥{a.hearts}</small>}</button>)}
          </div>
        </>
      )}
      <div className="modal-actions">
        {b && <button className="btn btn-soft" onClick={() => { sfx('tap'); onActive(farm.active === tab ? null : tab); }}>{farm.active === tab ? F.rest : F.come}</button>}
        <button className="btn btn-primary" onClick={onClose}>{t.common.done}</button>
      </div>
    </Modal>
  );
}

export function MeetBuddy({ id, onDone }: { id: BuddyId | null; onDone: (id: BuddyId, name: string) => void }) {
  const { t, sfx } = useApp();
  const F = t.house.farm;
  const names = BUDDIES.find((b) => b.id === id)?.names ?? [''];
  const [name, setName] = useState('');
  useEffect(() => setName(names[0]), [id]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = () => id && onDone(id, name.trim().slice(0, MAX) || names[0]);
  return (
    <Modal open={!!id} onClose={done} className="pet-sheet buddy-sheet" labelledBy="meet-title">
      <h2 id="meet-title" className="modal-title">{id ? F.newPal[id] : ''}</h2>
      {id && <motion.div className="buddy-face big" initial={{ y: -60, scale: 0.6 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 10 }}><BuddyArt id={id} /></motion.div>}
      <label className="buddy-name"><span>{F.giveName}</span><input value={name} maxLength={MAX} onChange={(e) => setName(e.target.value)} /></label>
      <div className="chip-row">{names.map((n) => <button key={n} type="button" className={`chip sm ${name === n ? 'on' : ''}`} onClick={() => { sfx('tap'); setName(n); }}>{n}</button>)}</div>
      <div className="modal-actions"><button className="btn btn-primary" onClick={done}>{F.welcome}</button></div>
    </Modal>
  );
}
