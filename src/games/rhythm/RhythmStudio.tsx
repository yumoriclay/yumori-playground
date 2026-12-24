import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { IconLock, IconStar } from '../../components/Icons';
import { openSpecial, SpecialTag } from '../../components/SpecialLock';
import { ArtIcon } from '../../assets/art/art';
import { audio } from '../../services/audio';
import type { InstrumentId } from '../../services/songVoices';
import { Sky, type SkyId } from '../catcher/skyData';
import { strike } from './player';
import { MARCHERS, TRY_NOTES, itemKey, itemsOf, lookOf, ownsRhythmItem, type RhythmItem, type RhythmSlot } from './rhythmData';
import '../catcher/catcher.css';
import './rhythm.css';

export function RhythmThumb({ item, size = 50 }: { item: RhythmItem; size?: number }) {
  const { slot, id } = item;
  if (slot === 'stage') return id === 'song' ? <ArtIcon id="musicNote" size={size} /> : <span className="sc-sky-thumb" style={{ width: size, height: size * 1.1 }}><Sky id={id as SkyId} /></span>;
  if (slot === 'march') return <span className="sc-trail-thumb">{MARCHERS[id].slice(0, 3).map((a) => <ArtIcon key={a} id={a} size={size * 0.46} />)}</span>;
  if (slot === 'note') return <span className="rp-shape" style={{ width: size, height: size }}>{id !== 'candy' && <ArtIcon id={id === 'band' ? 'drum' : id} size={size * 0.66} />}</span>;
  return <ArtIcon id={id} size={size} />;
}

const PADS: RhythmSlot[] = ['pad0', 'pad1', 'pad2'];

/** Choose the band (with sound), the note shape, the stage and who marches. */
export default function RhythmStudio({ onTry }: { onTry: () => void }) {
  const { t, progress, update, sfx, spendStars, balance, pushToast } = useApp();
  const T = t.rhythm;
  const [tab, setTab] = useState<'band' | 'note' | 'stage' | 'march'>('band');
  const [buy, setBuy] = useState<RhythmItem | null>(null);
  const [step, setStep] = useState(0);
  const look = lookOf(progress);

  const name = (i: RhythmItem) => (i.slot.startsWith('pad') ? T.instruments[i.id] : T.items[i.slot][i.id]);
  const setLook = (i: RhythmItem) => update((p) => ({ ...p, rhythm: { ...p.rhythm, look: { ...p.rhythm.look, [i.slot]: i.id } } }));

  /** hear a pad: each tap plays the next note of a little tune */
  const listen = (slot: RhythmSlot, id: string) => {
    onTry();
    audio.songStart(110);
    const lane = Number(slot[3]);
    strike(id as InstrumentId, TRY_NOTES[lane][step % 3], 1, 0.4, step % 2 ? 'high' : 'low');
    setStep((s) => s + 1);
  };

  const tap = (i: RhythmItem) => {
    const pad = i.slot.startsWith('pad');
    if (pad) listen(i.slot, i.id);
    if (ownsRhythmItem(progress, i)) {
      if (!pad) sfx('equip');
      setLook(i);
    } else if (i.special) openSpecial({ pack: i.special, label: name(i), art: <RhythmThumb item={i} size={100} /> });
    else if (i.song) pushToast({ kind: 'info', text: T.clearFor(T.songs[i.song]), art: i.id });
    else {
      if (!pad) sfx('select');
      setBuy(i);
    }
  };

  const confirmBuy = () => {
    if (!buy) return;
    setBuy(null);
    if (ownsRhythmItem(progress, buy)) return;
    if (!spendStars(buy.cost)) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.dress.notEnough, art: 'star' });
      return;
    }
    sfx('unlock');
    const key = itemKey(buy);
    update((p) => ({ ...p, rhythm: { ...p.rhythm, owned: [...new Set([...(p.rhythm.owned ?? []), key])], look: { ...p.rhythm.look, [buy.slot]: buy.id } } }));
  };

  const cell = (i: RhythmItem) => {
    const open = ownsRhythmItem(progress, i);
    return (
      <button
        key={i.id}
        className={`sc-basket sc-item ${look[i.slot] === i.id ? 'on' : ''} ${open || i.cost ? '' : 'locked'}`}
        onClick={() => tap(i)}
        aria-pressed={look[i.slot] === i.id}
        aria-label={open ? name(i) : `${name(i)}: ${i.special ? t.special.exclusive : i.song ? T.clearFor(T.songs[i.song]) : `${i.cost} ${t.common.stars}`}`}
      >
        <span className="sc-item-art"><RhythmThumb item={i} /></span>
        <small>{name(i)}</small>
        {!open && <span className="sc-price">{i.special ? <SpecialTag pack={i.special} /> : i.song ? <><IconLock size={11} /> {T.songs[i.song]}</> : <><IconStar size={13} /> {i.cost}</>}</span>}
      </button>
    );
  };

  return (
    <section className="sc-studio card" aria-label={T.studio}>
      <div className="sc-studio-head">
        <h2 className="section-title">{T.studio}</h2>
        <span className="sc-balance"><IconStar size={16} /> {balance}</span>
      </div>
      <div className="chip-row" role="tablist" aria-label={T.studio}>
        {(['band', 'note', 'stage', 'march'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => { sfx('tap'); setTab(k); }}>{T.tabs[k]}</button>
        ))}
      </div>
      {tab === 'band' ? (
        <>
          <p className="muted-text small">{T.bandHint}</p>
          <div className="rp-pads mini">
            {PADS.map((slot, l) => (
              <button key={slot} className={`rp-pad lane-${l}`} onPointerDown={() => listen(slot, look[slot])} aria-label={T.instruments[look[slot]]}>
                <ArtIcon id={look[slot]} size={46} />
              </button>
            ))}
          </div>
          {PADS.map((slot, l) => (
            <div key={slot}>
              <h3 className={`rp-pad-title lane-${l}`}>{T.padNames[l]}</h3>
              <div className="sc-baskets">{itemsOf(slot).map(cell)}</div>
            </div>
          ))}
        </>
      ) : (
        <div className="sc-baskets" key={tab}>{itemsOf(tab).map(cell)}</div>
      )}
      <Modal open={!!buy} onClose={() => setBuy(null)} labelledBy="band-buy-title">
        {buy && (
          <div className="buy-sheet">
            <RhythmThumb item={buy} size={110} />
            <h2 id="band-buy-title" className="modal-title">{name(buy)}</h2>
            <p className="modal-body">{t.dress.buyBody(buy.cost, balance)}</p>
            <div className="modal-actions">
              <button className="btn btn-soft" onClick={() => setBuy(null)}>{t.common.cancel}</button>
              <button className="btn btn-primary" onClick={confirmBuy} disabled={balance < buy.cost}><IconStar size={16} /> {buy.cost} · {t.dress.buy}</button>
            </div>
            {balance < buy.cost && <p className="muted-text center">{t.dress.earnMore}</p>}
          </div>
        )}
      </Modal>
    </section>
  );
}
