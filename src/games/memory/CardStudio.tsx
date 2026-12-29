import { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { IconLock, IconStar } from '../../components/Icons';
import { openSpecial, SpecialTag } from '../../components/SpecialLock';
import { ArtIcon } from '../../assets/art/art';
import { BACKS, COMBO_GOAL, CardBack, GOLDEN_GOAL, backOf, ownsBack, type BackDef } from './backs';
import { DECKS, deckById } from './logic';
import './memory.css';

export function BackThumb({ id, size = 48, deck = 'sweet' }: { id: string; size?: number; deck?: string }) {
  const d = deckById(deck);
  return <span className="cs-card" style={{ width: size, height: (size * 4) / 3, ['--b1' as string]: d.back[0], ['--b2' as string]: d.back[1] }}><CardBack id={id} /></span>;
}

/** Pick the pictures and the card back separately; three live cards show the result. */
export default function CardStudio() {
  const { t, progress, update, sfx, spendStars, balance, pushToast } = useApp();
  const T = t.memory;
  const [tab, setTab] = useState<'deck' | 'back'>('deck');
  const [buy, setBuy] = useState<BackDef | null>(null);
  const deck = deckById(progress.memory.deck);
  const back = backOf(progress);
  const [up, setUp] = useState([true, false, true]);
  // the preview turns to the side that is being chosen
  useEffect(() => { setUp(tab === 'deck' ? [true, false, true] : [false, true, false]); }, [tab]);

  const setBack = (id: string) => update((p) => ({ ...p, memory: { ...p.memory, back: id } }));
  const need = (b: BackDef) => (b.goal === 'adv' ? T.adv.backNeed(b.stage ?? 0) : b.goal === 'hard' ? T.backNeed.hard : b.goal === 'golden' ? T.backNeed.golden(Math.max(1, GOLDEN_GOAL - (progress.memory.golden ?? 0))) : T.backNeed.combo(COMBO_GOAL));

  const tapBack = (b: BackDef) => {
    if (ownsBack(progress, b)) { sfx('equip'); setBack(b.id); } else if (b.special) openSpecial({ pack: b.special, label: T.backs[b.id], art: <BackThumb id={b.id} size={84} /> });
    else if (b.goal) { sfx('wrong'); pushToast({ kind: 'info', text: need(b), art: 'secretCard' }); } else { sfx('select'); setBuy(b); }
  };
  const confirmBuy = () => {
    if (!buy) return;
    setBuy(null);
    if (ownsBack(progress, buy)) return;
    if (!spendStars(buy.cost)) { sfx('wrong'); pushToast({ kind: 'info', text: t.dress.notEnough, art: 'star' }); return; }
    sfx('unlock');
    update((p) => ({ ...p, memory: { ...p.memory, back: buy.id, backs: [...new Set([...(p.memory.backs ?? []), buy.id])] } }));
  };

  return (
    <section className="card-studio card" aria-label={T.studio}>
      <div className="cs-head">
        <h2 className="section-title">{T.studio}</h2>
        <span className="cs-balance"><IconStar size={16} /> {balance}</span>
      </div>
      <div className="cs-preview" style={{ ['--b1' as string]: deck.back[0], ['--b2' as string]: deck.back[1] }}>
        {[1, 2, 5].map((k, i) => (
          <button key={k} className={`mcard ${up[i] ? 'up' : ''}`} aria-label={T.flipPreview} onClick={() => { sfx('flip'); setUp((u) => u.map((x, j) => (j === i ? !x : x))); }}>
            <span className="mcard-inner">
              <span className="mcard-face mcard-back"><CardBack id={back} /></span>
              <span className="mcard-face mcard-front"><ArtIcon id={deck.cards[k]} size="78%" /></span>
            </span>
          </button>
        ))}
      </div>
      <div className="chip-row" role="tablist" aria-label={T.studio}>
        {(['deck', 'back'] as const).map((k) => <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => { sfx('tap'); setTab(k); }}>{T.studioTabs[k]}</button>)}
      </div>
      {tab === 'deck' ? (
        <div className="deck-row" role="radiogroup" aria-label={T.deckTitle}>
          {DECKS.map((d) => {
            const open = progress.memory.wins >= d.need;
            const on = d.id === deck.id;
            return (
              <button
                key={d.id}
                role="radio"
                aria-checked={on}
                className={`deck-chip ${on ? 'on' : ''} ${open ? '' : 'locked'}`}
                style={{ ['--b1' as string]: d.back[0], ['--b2' as string]: d.back[1] }}
                onClick={() => {
                  if (!open) { sfx('wrong'); pushToast({ kind: 'info', text: `${T.decks[d.id]}: ${T.deckNeed(d.need - progress.memory.wins)}`, art: d.art }); return; }
                  sfx('select');
                  setUp([true, false, true]);
                  update((p) => ({ ...p, memory: { ...p.memory, deck: d.id } }));
                }}
              >
                <span className="deck-mini"><ArtIcon id={d.art} size={30} /></span>
                <b>{T.decks[d.id]}</b>
                {!open && <small><IconLock size={11} /> {T.deckNeed(d.need - progress.memory.wins)}</small>}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="deck-row" role="radiogroup" aria-label={T.studioTabs.back}>
          {BACKS.map((b) => {
            const open = ownsBack(progress, b);
            const lock = open ? '' : b.special ? t.special.exclusive : b.goal ? need(b) : `${b.cost} ${t.common.stars}`;
            return (
              <button key={b.id} role="radio" aria-checked={back === b.id} aria-label={lock ? `${T.backs[b.id]} — ${lock}` : T.backs[b.id]} className={`deck-chip ${back === b.id ? 'on' : ''} ${open || b.cost ? '' : 'locked'}`} onClick={() => tapBack(b)}>
                <BackThumb id={b.id} size={48} deck={deck.id} />
                <b>{T.backs[b.id]}</b>
                {!open && <small>{b.special ? <SpecialTag pack={b.special} /> : b.goal ? <><IconLock size={11} /> {b.goal === 'adv' ? T.adv.stage(b.stage ?? 0) : T.goalShort[b.goal]}</> : <><IconStar size={13} /> {b.cost}</>}</small>}
              </button>
            );
          })}
        </div>
      )}
      <Modal open={!!buy} onClose={() => setBuy(null)} labelledBy="back-buy-title">
        {buy && (
          <div className="buy-sheet">
            <BackThumb id={buy.id} size={96} />
            <h2 id="back-buy-title" className="modal-title">{T.backs[buy.id]}</h2>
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
