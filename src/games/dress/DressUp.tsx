import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import Modal, { ConfirmModal } from '../../components/Modal';
import Celebration from '../../components/Celebration';
import Yumori, { type Expression } from '../../components/Yumori';
import { IconLock, IconStar, IconTrash, IconRefresh, IconHeart } from '../../components/Icons';
import { ArtIcon } from '../../assets/art/art';
import { DRESS_ITEMS, OutfitLayers, SLOTS, type DressItem, type Slot } from './outfit';
import { ownsItem } from './shop';
import { canDye, dyedPieces, DYES, DyePot, ownColor, ownsDye, tintKey, type Dye } from './dye';
import { openSpecial, SpecialTag } from '../../components/SpecialLock';
import { uid, type Outfit } from '../../services/progress';
import FashionShow, { SHOW_GOAL, themeForDay } from './fashionShow';
import { todayKey } from '../../services/progress';
import './dress.css';

export const BACKDROPS = [
  { id: 'meadow', cost: 0, bg: 'linear-gradient(180deg,#cfe8ff 0%,#fff6e6 62%,#bfefd8 62%,#a9e6c3 100%)', art: ['tulip', 'butterfly'] },
  { id: 'sakura', cost: 0, bg: 'linear-gradient(180deg,#ffd6e4 0%,#fff0f6 62%,#ffe0ec 62%,#ffc2d6 100%)', art: ['treeSakura', 'flower'] },
  { id: 'night', cost: 3, bg: 'linear-gradient(180deg,#4f4390 0%,#b8a6e8 62%,#8a9ad0 62%,#7fb3c8 100%)', art: ['moon', 'star'] },
  { id: 'bakery', cost: 3, bg: 'linear-gradient(180deg,#fff3c4 0%,#ffe8d6 62%,#f3c98b 62%,#e9b26b 100%)', art: ['cupcake', 'teacup'] },
  { id: 'stage', cost: 5, bg: 'radial-gradient(circle at 50% 30%,#fff6b0 0%,#ffc2d6 45%,#b59ce8 100%)', art: ['sparkle', 'starRainbow'] },
];

const SLOT_ART: Record<Slot, string> = { hat: 'ribbon', face: 'heart', neck: 'flowerCrown', body: 'flower', hand: 'tulip', back: 'balloon' };
const POSES: Expression[] = ['happy', 'wink', 'sparkle', 'love', 'giggle', 'blush'];

export function OutfitPreview({ outfit, size = 72, expression = 'happy' }: { outfit: Record<string, string | null>; size?: number; expression?: Expression }) {
  const bd = BACKDROPS.find((b) => b.id === outfit.bg) ?? BACKDROPS[0];
  return (
    <div className="outfit-preview" style={{ background: bd.bg }}>
      <Yumori expression={expression} size={size} alive={false} {...OutfitLayers(outfit)} />
    </div>
  );
}

export default function DressUp() {
  const { t, progress, update, sfx, voice, spendStars, balance, track, markPlayed, pushToast } = useApp();
  const [slot, setSlot] = useState<Slot | 'saved' | 'bg'>('hat');
  const [buy, setBuy] = useState<DressItem | { id: string; cost: number; bg: true } | null>(null);
  const [buyDye, setBuyDye] = useState<Dye | null>(null);
  const [locked, setLocked] = useState<DressItem | null>(null);
  const [del, setDel] = useState<Outfit | null>(null);
  const [pose, setPose] = useState<Expression>('happy');
  const [party, setParty] = useState(0);
  const [show, setShow] = useState(false);
  const theme = themeForDay();
  const showDone = !!progress.claimed?.[`dressShow:${todayKey()}`];
  const cur = progress.dress.current;
  const outfit = cur;
  const worn = SLOTS.filter((s) => cur[s]).length;

  useEffect(() => markPlayed('dress'), [markPlayed]);

  const setCur = (next: Record<string, string | null>) => update((p) => ({ ...p, dress: { ...p.dress, current: next } }));

  const tints = progress.dress.tints ?? {};
  // the piece being coloured: whatever Yumori wears in the open tab
  const dyeSlot = slot !== 'saved' && slot !== 'bg' && canDye(cur[slot]) ? slot : null;

  /** dye one slot, or every worn piece, and remember the colour for each piece */
  const paint = (slots: Slot[], dye: string | null) =>
    update((p) => {
      const current = { ...p.dress.current };
      const nextTints = { ...p.dress.tints };
      slots.forEach((s) => {
        const id = current[s];
        if (!id || !canDye(id)) return;
        current[tintKey(s)] = dye;
        if (dye) nextTints[id] = dye;
        else delete nextTints[id];
      });
      return { ...p, dress: { ...p.dress, current, tints: nextTints } };
    });

  const pickDye = (d: Dye | null) => {
    if (!dyeSlot) return;
    if (d && !ownsDye(progress, d)) {
      if (d.special) openSpecial({ pack: d.special, label: t.dress.dyes[d.id], art: <DyePot dye={d} size={110} /> });
      else {
        sfx('select');
        setBuyDye(d);
      }
      return;
    }
    if ((cur[tintKey(dyeSlot)] ?? null) === (d?.id ?? null)) return;
    sfx('pop');
    paint([dyeSlot], d?.id ?? null);
  };

  const confirmDye = () => {
    if (!buyDye || !dyeSlot) return;
    if (!spendStars(buyDye.cost)) {
      sfx('wrong');
      setBuyDye(null);
      return;
    }
    const id = buyDye.id;
    update((p) => ({ ...p, dress: { ...p.dress, owned: p.dress.owned.includes(`dye:${id}`) ? p.dress.owned : [...p.dress.owned, `dye:${id}`] } }));
    paint([dyeSlot], id);
    sfx('unlock');
    voice('excited');
    setParty((x) => x + 1);
    setBuyDye(null);
  };

  const wear = (item: DressItem) => {
    if (!ownsItem(progress, item)) {
      if (item.special) {
        openSpecial({ pack: item.special, label: t.dress.items[item.id], art: <Yumori expression="happy" size={120} alive={false} {...OutfitLayers({ [item.slot]: item.id })} /> });
      } else if (item.badge) {
        sfx('wrong');
        setLocked(item);
      } else {
        sfx('select');
        setBuy(item);
      }
      return;
    }
    const on = cur[item.slot] === item.id;
    setCur({ ...cur, [item.slot]: on ? null : item.id, [tintKey(item.slot)]: on ? null : tints[item.id] ?? null });
    if (on) sfx('remove');
    else {
      sfx(item.slot === 'body' || item.slot === 'neck' || item.slot === 'back' ? 'rustle' : 'equip');
      setPose(POSES[Math.floor(Math.random() * POSES.length)]);
      if (Math.random() < 0.5) voice('happy');
      if (!progress.dress.tried.includes(item.id)) update((p) => ({ ...p, dress: { ...p.dress, tried: [...p.dress.tried, item.id] } }));
      track('dress');
    }
  };

  const confirmBuy = () => {
    if (!buy) return;
    if (!spendStars(buy.cost)) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.dress.notEnough, art: 'star' });
      setBuy(null);
      return;
    }
    sfx('unlock');
    voice('excited');
    if ('bg' in buy) {
      update((p) => ({ ...p, dress: { ...p.dress, owned: [...p.dress.owned, `bg:${buy.id}`], current: { ...p.dress.current, bg: buy.id } } }));
    } else {
      const item = buy;
      update((p) => ({ ...p, dress: { ...p.dress, owned: [...p.dress.owned, item.id], current: { ...p.dress.current, [item.slot]: item.id, [tintKey(item.slot)]: null }, tried: p.dress.tried.includes(item.id) ? p.dress.tried : [...p.dress.tried, item.id] } }));
      track('dress');
    }
    setParty((x) => x + 1);
    setBuy(null);
  };

  const saveOutfit = () => {
    if (!worn) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.dress.wearSomething, art: 'ribbon' });
      return;
    }
    if (progress.dress.saved.length >= 12) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.dress.full, art: 'ribbon' });
      return;
    }
    const o: Outfit = { id: uid(), items: { ...cur }, createdAt: Date.now() };
    update((p) => ({ ...p, dress: { ...p.dress, saved: [o, ...p.dress.saved], favorite: p.dress.favorite ?? o } }));
    sfx('tada');
    voice('excited');
    setPose('sparkle');
    setParty((x) => x + 1);
    pushToast({ kind: 'info', text: t.dress.saved, art: 'ribbon' });
  };

  const bgOwned = (id: string) => (BACKDROPS.find((b) => b.id === id)?.cost ?? 0) === 0 || progress.dress.owned.includes(`bg:${id}`);
  const backdrop = BACKDROPS.find((b) => b.id === cur.bg) ?? BACKDROPS[0];
  const items = slot === 'saved' || slot === 'bg' ? [] : DRESS_ITEMS.filter((i) => i.slot === slot);

  return (
    <div className="game-screen dress-game">
      <GameHeader title={t.games.dress.name} onBack={() => navigate('/game/dress')}>
        <span className="stat"><small>{t.common.stars}</small><b><IconStar size={14} /> {balance}</b></span>
      </GameHeader>

      <div className="dress-stage" style={{ background: backdrop.bg }}>
        <span className="ds-deco a"><ArtIcon id={backdrop.art[0]} size={64} /></span>
        <span className="ds-deco b"><ArtIcon id={backdrop.art[1]} size={44} /></span>
        {party > 0 && <Celebration key={party} />}
        <motion.button
          className="yumori-btn ds-yumori"
          onClick={() => { setPose(POSES[Math.floor(Math.random() * POSES.length)]); voice('laugh'); }}
          whileTap={{ scale: 0.94 }}
          aria-label={t.dress.tapYumori}
          key={JSON.stringify(cur)}
          initial={{ scale: 0.96, rotate: -2 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 12 }}
        >
          <Yumori expression={pose} size={190} wave {...OutfitLayers(outfit)} />
        </motion.button>
        <div className="ds-tools">
          <button className="icon-btn" onClick={() => { sfx('remove'); setCur({ bg: cur.bg ?? null }); setPose('surprised'); }} aria-label={t.dress.reset}><IconRefresh size={20} /></button>
          <button
            className="icon-btn"
            onClick={() => {
              const next: Record<string, string | null> = { bg: cur.bg ?? null };
              const dyes = DYES.filter((d) => ownsDye(progress, d));
              SLOTS.forEach((s) => {
                const owned = DRESS_ITEMS.filter((i) => i.slot === s && ownsItem(progress, i));
                next[s] = owned.length && Math.random() < 0.7 ? owned[Math.floor(Math.random() * owned.length)].id : null;
                next[tintKey(s)] = canDye(next[s]) && Math.random() < 0.6 ? dyes[Math.floor(Math.random() * dyes.length)].id : null;
              });
              setCur(next);
              sfx('rustle');
              voice('surprise');
              setPose('surprised');
            }}
            aria-label={t.dress.random}
          >
            <ArtIcon id="sparkle" size={22} />
          </button>
        </div>
      </div>

      <div className="dress-actions">
        <button className="btn btn-soft" onClick={saveOutfit}><IconHeart size={18} filled /> {t.dress.save}</button>
        <button
          className="btn btn-primary"
          onClick={() => {
            if (!worn) {
              sfx('wrong');
              pushToast({ kind: 'info', text: t.dress.wearSomething, art: 'ribbon' });
              return;
            }
            setShow(true);
          }}
        >
          ✨ {t.dress.showBtn}
        </button>
      </div>
      <div className={`dress-theme card ${showDone ? 'done' : ''}`}>
        <span className="dt-label">{t.dress.todayTheme}</span>
        <strong>{t.dress.themes[theme.id].name}</strong>
        <small>{showDone ? t.dress.showDoneToday : t.dress.themes[theme.id].hint}</small>
        {!showDone && <em>{t.dress.showGoal(SHOW_GOAL)} · +2 ★</em>}
      </div>

      <div className="dress-tabs" role="tablist">
        {SLOTS.map((s) => (
          <button key={s} role="tab" aria-selected={slot === s} className={slot === s ? 'on' : ''} onClick={() => { sfx('switch'); setSlot(s); }}>
            <ArtIcon id={SLOT_ART[s]} size={24} />
            <small>{t.dress.slots[s]}</small>
          </button>
        ))}
        <button role="tab" aria-selected={slot === 'bg'} className={slot === 'bg' ? 'on' : ''} onClick={() => { sfx('switch'); setSlot('bg'); }}>
          <ArtIcon id="cloud" size={24} />
          <small>{t.dress.backdrop}</small>
        </button>
        <button role="tab" aria-selected={slot === 'saved'} className={slot === 'saved' ? 'on' : ''} onClick={() => { sfx('switch'); setSlot('saved'); }}>
          <ArtIcon id="heart" size={24} />
          <small>{t.dress.savedTab} ({progress.dress.saved.length})</small>
        </button>
      </div>

      {dyeSlot && (
        <section className="dye-panel" aria-label={t.dress.dye}>
          <div className="dye-head">
            <b>{t.dress.dye}: {cur[tintKey(dyeSlot)] ? t.dress.dyes[cur[tintKey(dyeSlot)]!] : t.dress.dyeOriginal}</b>
            {cur[tintKey(dyeSlot)] && worn > 1 && (
              <button className="dye-all" onClick={() => { sfx('sparkle'); paint(SLOTS, cur[tintKey(dyeSlot)]!); setPose('sparkle'); }}>✨ {t.dress.dyeAll}</button>
            )}
          </div>
          <div className="dye-row">
            <button className={`dye-dot ${cur[tintKey(dyeSlot)] ? '' : 'on'}`} aria-pressed={!cur[tintKey(dyeSlot)]} aria-label={t.dress.dyeOriginal} onClick={() => pickDye(null)}>
              <i style={{ background: ownColor(cur[dyeSlot]!) }}>↺</i>
            </button>
            {DYES.map((d) => {
              const own = ownsDye(progress, d);
              const on = cur[tintKey(dyeSlot)] === d.id;
              return (
                <button key={d.id} className={`dye-dot ${on ? 'on' : ''} ${own ? '' : 'locked'}`} aria-pressed={on} onClick={() => pickDye(d)} aria-label={`${t.dress.dyes[d.id]}${own ? '' : d.special ? ` — ${t.special.exclusive}` : ` — ${d.cost} ${t.common.stars}`}`}>
                  <i style={{ background: `linear-gradient(135deg, ${d.light} 0 28%, ${d.main} 28%)` }} />
                  {!own && <small>{d.special ? <IconLock size={11} /> : <><IconStar size={11} />{d.cost}</>}</small>}
                </button>
              );
            })}
          </div>
          {worn >= 3 && dyedPieces(cur, SLOTS) < 3 && <p className="dye-tip">{t.dress.dyeTip}</p>}
        </section>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={slot} className="dress-grid" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {items.map((item) => {
            const own = ownsItem(progress, item);
            const on = cur[item.slot] === item.id;
            return (
              <button key={item.id} className={`dress-item ${on ? 'on' : ''} ${own ? '' : 'locked'}`} onClick={() => wear(item)} aria-pressed={on} aria-label={`${t.dress.items[item.id]}${own ? '' : item.special ? ` — ${t.special.exclusive}` : item.badge ? ` — ${t.collection.locked}` : ` — ${item.cost} ${t.common.stars}`}`}>
                <Yumori expression="idle" size={64} alive={false} {...OutfitLayers({ [item.slot]: item.id, [tintKey(item.slot)]: on ? cur[tintKey(item.slot)] : tints[item.id] })} />
                <span className="di-name">{t.dress.items[item.id]}</span>
                {!own && (item.special ? <SpecialTag pack={item.special} /> : item.badge ? <span className="di-tag badge"><IconLock size={12} /></span> : <span className="di-tag"><IconStar size={12} />{item.cost}</span>)}
                {on && <span className="di-check">✓</span>}
                {(theme.items as readonly string[]).includes(item.id) && <span className="di-theme" title={t.dress.themes[theme.id].name}>✨</span>}
              </button>
            );
          })}
          {slot === 'bg' &&
            BACKDROPS.map((b) => {
              const own = bgOwned(b.id);
              const on = (cur.bg ?? 'meadow') === b.id;
              return (
                <button
                  key={b.id}
                  className={`dress-item bg-item ${on ? 'on' : ''} ${own ? '' : 'locked'}`}
                  style={{ background: b.bg }}
                  onClick={() => {
                    if (!own) {
                      sfx('select');
                      setBuy({ id: b.id, cost: b.cost, bg: true });
                      return;
                    }
                    sfx('whoosh');
                    setCur({ ...cur, bg: b.id });
                  }}
                  aria-pressed={on}
                  aria-label={t.dress.backdrops[b.id]}
                >
                  <ArtIcon id={b.art[0]} size={40} />
                  <span className="di-name">{t.dress.backdrops[b.id]}</span>
                  {!own && <span className="di-tag"><IconStar size={12} />{b.cost}</span>}
                  {on && <span className="di-check">✓</span>}
                  {(theme.bgs as readonly string[]).includes(b.id) && <span className="di-theme">✨</span>}
                </button>
              );
            })}
          {slot === 'saved' && !progress.dress.saved.length && (
            <div className="empty-state wide">
              <Yumori expression="curious" size={80} />
              <p>{t.dress.emptySaved}</p>
            </div>
          )}
          {slot === 'saved' &&
            progress.dress.saved.map((o) => {
              const fav = progress.dress.favorite?.id === o.id;
              return (
                <div key={o.id} className={`saved-outfit ${fav ? 'fav' : ''}`}>
                  <button className="so-wear" onClick={() => { sfx('rustle'); setCur({ ...o.items }); setPose('wink'); }} aria-label={t.dress.wear}>
                    <OutfitPreview outfit={o.items} size={70} />
                  </button>
                  <div className="so-tools">
                    <button className={`icon-btn sm ${fav ? '' : 'muted'}`} onClick={() => { sfx('confirm'); update((p) => ({ ...p, dress: { ...p.dress, favorite: o } })); pushToast({ kind: 'info', text: t.dress.favSet, art: 'heart' }); }} aria-pressed={fav} aria-label={t.dress.favorite}>
                      <IconHeart size={16} filled={fav} />
                    </button>
                    <button className="icon-btn sm" onClick={() => { sfx('tap'); setDel(o); }} aria-label={t.common.delete}><IconTrash size={16} /></button>
                  </div>
                </div>
              );
            })}
        </motion.div>
      </AnimatePresence>
      <p className="muted-text center dress-foot">{t.dress.favHint}</p>

      {show && <FashionShow outfit={cur} bg={backdrop.bg} onClose={() => setShow(false)} />}

      <Modal open={!!buy} onClose={() => setBuy(null)} labelledBy="buy-title">
        {buy && (
          <div className="buy-sheet">
            {'bg' in buy ? (
              <div className="outfit-preview big" style={{ background: BACKDROPS.find((b) => b.id === buy.id)?.bg }}><Yumori expression="sparkle" size={110} alive={false} /></div>
            ) : (
              <Yumori expression="sparkle" size={120} alive={false} {...OutfitLayers({ [(buy as DressItem).slot]: buy.id })} />
            )}
            <h2 id="buy-title" className="modal-title">{'bg' in buy ? t.dress.backdrops[buy.id] : t.dress.items[buy.id]}</h2>
            <p className="modal-body">{t.dress.buyBody(buy.cost, balance)}</p>
            <div className="modal-actions">
              <button className="btn btn-soft" onClick={() => setBuy(null)}>{t.common.cancel}</button>
              <button className="btn btn-primary" onClick={confirmBuy} disabled={balance < buy.cost}>
                <IconStar size={16} /> {buy.cost} · {t.dress.buy}
              </button>
            </div>
            {balance < buy.cost && <p className="muted-text center">{t.dress.earnMore}</p>}
          </div>
        )}
      </Modal>
      <Modal open={!!buyDye} onClose={() => setBuyDye(null)} labelledBy="dye-title">
        {buyDye && dyeSlot && (
          <div className="buy-sheet">
            <Yumori expression="sparkle" size={130} alive={false} {...OutfitLayers({ ...cur, [tintKey(dyeSlot)]: buyDye.id })} />
            <h2 id="dye-title" className="modal-title">{t.dress.dyes[buyDye.id]}</h2>
            <p className="modal-body">{t.dress.dyeBuy(buyDye.cost, balance)}</p>
            <div className="modal-actions">
              <button className="btn btn-soft" onClick={() => setBuyDye(null)}>{t.common.cancel}</button>
              <button className="btn btn-primary" onClick={confirmDye} disabled={balance < buyDye.cost}><IconStar size={16} /> {buyDye.cost} · {t.dress.buy}</button>
            </div>
            {balance < buyDye.cost && <p className="muted-text center">{t.dress.earnMore}</p>}
          </div>
        )}
      </Modal>
      <Modal open={!!locked} onClose={() => setLocked(null)} labelledBy="lock-title">
        {locked && (
          <div className="buy-sheet">
            <Yumori expression="wink" size={120} alive={false} {...OutfitLayers({ [locked.slot]: locked.id })} />
            <h2 id="lock-title" className="modal-title">{t.dress.items[locked.id]}</h2>
            <p className="modal-body">{t.dress.badgeNeed(t.badges[locked.badge!]?.name ?? '')}</p>
            <p className="badge-desc">{t.badges[locked.badge!]?.desc}</p>
            <div className="modal-actions"><button className="btn btn-primary" onClick={() => setLocked(null)}>{t.common.close}</button></div>
          </div>
        )}
      </Modal>
      <ConfirmModal
        open={!!del}
        danger
        title={t.dress.deleteTitle}
        body={t.garden.deleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onCancel={() => setDel(null)}
        onConfirm={() => {
          const o = del!;
          update((p) => ({ ...p, dress: { ...p.dress, saved: p.dress.saved.filter((x) => x.id !== o.id), favorite: p.dress.favorite?.id === o.id ? null : p.dress.favorite } }));
          sfx('remove');
          setDel(null);
        }}
      />
    </div>
  );
}
