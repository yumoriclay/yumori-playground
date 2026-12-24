import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { IconLock, IconStar } from '../../components/Icons';
import { openSpecial, SpecialTag } from '../../components/SpecialLock';
import { ArtIcon } from '../../assets/art/art';
import { hasExtra } from '../../data/specials';
import { BASKETS, BasketSvg } from './baskets';
import { Sky, TRAIL_ART, itemKey, itemsOf, lookOf, ownsCatcherItem, type CatcherItem, type SkyId } from './skyData';
import './catcher.css';

export function TrailThumb({ id, size = 54 }: { id: string; size?: number }) {
  const art = TRAIL_ART[id] ?? [];
  if (!art.length) return <span className="sc-trail-none" style={{ fontSize: size * 0.5 }}>–</span>;
  return (
    <span className="sc-trail-thumb" style={{ width: size, height: size * 0.8 }} aria-hidden="true">
      {[0, 1, 2].map((i) => <ArtIcon key={i} id={art[i % art.length]} size={size * (0.32 + i * 0.12)} />)}
    </span>
  );
}

/** Basket, trail and sky, plus Yumori's Dress Up outfit. */
export default function CatcherStudio() {
  const { t, progress, update, sfx, spendStars, balance, pushToast } = useApp();
  const T = t.catcher;
  const [tab, setTab] = useState<'basket' | 'trail' | 'sky'>('basket');
  const [buy, setBuy] = useState<CatcherItem | null>(null);
  const look = lookOf(progress);
  const basket = progress.catcher.basket;

  const setLook = (next: Partial<ReturnType<typeof lookOf>>) => update((p) => ({ ...p, catcher: { ...p.catcher, look: { ...p.catcher.look, ...next } } }));
  const name = (i: CatcherItem) => T.sky.items[i.slot][i.id];
  const thumb = (i: CatcherItem, size: number) => (i.slot === 'trail' ? <TrailThumb id={i.id} size={size} /> : <span className="sc-sky-thumb" style={{ width: size, height: size * 1.1 }}><Sky id={i.id as SkyId} /></span>);

  const tap = (i: CatcherItem) => {
    if (ownsCatcherItem(progress, i)) {
      sfx(i.slot === 'sky' ? 'switch' : 'equip');
      setLook({ [i.slot]: i.id });
    } else if (i.special) openSpecial({ pack: i.special, label: name(i), art: thumb(i, 100) });
    else if (i.journey) {
      sfx('wrong');
      pushToast({ kind: 'info', text: T.sky.needWin, art: 'cloud' });
    } else {
      sfx('select');
      setBuy(i);
    }
  };

  const confirmBuy = () => {
    if (!buy) return;
    setBuy(null);
    if (ownsCatcherItem(progress, buy)) return;
    if (!spendStars(buy.cost)) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.dress.notEnough, art: 'star' });
      return;
    }
    sfx('unlock');
    const key = itemKey(buy);
    update((p) => ({ ...p, catcher: { ...p.catcher, owned: [...new Set([...(p.catcher.owned ?? []), key])], look: { ...p.catcher.look, [buy.slot]: buy.id } } }));
  };

  return (
    <section className="sc-studio card" aria-label={T.sky.studio}>
      <div className="sc-studio-head">
        <h2 className="section-title">{T.sky.studio}</h2>
        <span className="sc-balance"><IconStar size={16} /> {balance}</span>
      </div>
      <button
        className="sc-outfit"
        role="switch"
        aria-checked={look.outfit}
        onClick={() => { sfx('switch'); setLook({ outfit: !look.outfit }); }}
      >
        <span><b>{T.sky.outfit}</b><small>{progress.dress.favorite ? T.sky.outfitHint : T.sky.outfitNone}</small></span>
        <i className={look.outfit ? 'on' : ''} />
      </button>
      <div className="chip-row" role="tablist" aria-label={T.sky.studio}>
        {(['basket', 'trail', 'sky'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => { sfx('tap'); setTab(k); }}>{T.sky.tabs[k]}</button>
        ))}
      </div>
      {tab === 'sky' && <p className="muted-text small">{T.sky.skyNote}</p>}
      <div className="sc-baskets" key={tab}>
        {tab === 'basket'
          ? BASKETS.map((b) => {
              const open = b.special ? hasExtra(progress, `basket:${b.id}`) : progress.catcher.best >= b.need;
              return (
                <button
                  key={b.id}
                  className={`sc-basket ${basket === b.id ? 'on' : ''} ${open ? '' : 'locked'}`}
                  onClick={() => {
                    if (!open) {
                      if (b.special) return openSpecial({ pack: b.special, label: T.basketNames[b.id], art: <BasketSvg id={b.id} size={120} /> });
                      pushToast({ kind: 'info', text: T.basketNeed(b.need), art: 'basket' });
                      return sfx('wrong');
                    }
                    sfx('equip');
                    update((p) => ({ ...p, catcher: { ...p.catcher, basket: b.id } }));
                  }}
                  aria-pressed={basket === b.id}
                  aria-label={`${T.basketNames[b.id]}${open ? '' : b.special ? ` — ${t.special.exclusive}` : ` — ${T.basketNeed(b.need)}`}`}
                >
                  <BasketSvg id={b.id} size={64} />
                  <small>{open ? T.basketNames[b.id] : b.special ? <SpecialTag pack={b.special} /> : <><IconLock size={12} /> {b.need}</>}</small>
                </button>
              );
            })
          : itemsOf(tab).map((i) => {
              const open = ownsCatcherItem(progress, i);
              return (
                <button key={i.id} className={`sc-basket sc-item ${look[tab] === i.id ? 'on' : ''} ${open || i.cost ? '' : 'locked'}`} onClick={() => tap(i)} aria-pressed={look[tab] === i.id} aria-label={open ? name(i) : `${name(i)} — ${i.special ? t.special.exclusive : i.journey ? T.sky.needWin : `${i.cost} ${t.common.stars}`}`}>
                  <span className="sc-item-art">{thumb(i, 56)}</span>
                  <small>{name(i)}</small>
                  {!open && <span className="sc-price">{i.special ? <SpecialTag pack={i.special} /> : i.journey ? <><IconLock size={11} /> {T.sky.name}</> : <><IconStar size={13} /> {i.cost}</>}</span>}
                </button>
              );
            })}
      </div>
      <Modal open={!!buy} onClose={() => setBuy(null)} labelledBy="sky-buy-title">
        {buy && (
          <div className="buy-sheet">
            {thumb(buy, 120)}
            <h2 id="sky-buy-title" className="modal-title">{name(buy)}</h2>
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
