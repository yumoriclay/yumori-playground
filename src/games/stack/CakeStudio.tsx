import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import Celebration from '../../components/Celebration';
import { IconLock, IconStar } from '../../components/Icons';
import { openSpecial, SpecialTag } from '../../components/SpecialLock';
import { hasExtra } from '../../data/specials';
import { CakePreview, DESIGNS } from './designs';
import { Jelly } from './jelly';
import { FEEL } from './layerBody';
import { DECO_SLOTS, DecoThumb, SHOW_LAYERS, TowerArt, decoKey, fullLook, ownsDeco, slotItems, type DecoItem, type DecoSlot } from './deco';

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** the preview is alive too: tap it to feel how this kind moves */
function LiveTower({ design, look, label }: { design: string; look: Record<DecoSlot, string>; label: string }) {
  const { sfx } = useApp();
  const calm = !!useReducedMotion();
  const box = useRef<HTMLButtonElement>(null);
  const run = useRef({ raf: 0, side: 1 });
  const wiggle = useCallback(() => {
    if (calm || !box.current) return;
    const r = run.current;
    cancelAnimationFrame(r.raf);
    const j = new Jelly(false, look.kind);
    j.bind([...box.current.querySelectorAll<SVGElement>('[data-jl]')]);
    r.side = -r.side;
    j.shove(r.side * 330);
    j.thump(7);
    const t0 = performance.now();
    let last = t0;
    const go = (now: number) => {
      j.frame((now - last) / 1000);
      last = now;
      if (now - t0 < 3500) r.raf = requestAnimationFrame(go);
      else box.current?.querySelectorAll<SVGElement>('[data-jl]').forEach((e) => { e.style.transform = ''; });
    };
    r.raf = requestAnimationFrame(go);
  }, [calm, look.kind]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false; else wiggle();
    const r = run.current;
    return () => cancelAnimationFrame(r.raf);
  }, [wiggle, look.shape]);
  return <button ref={box} className="stk-live" aria-label={label} onClick={() => { sfx(FEEL[look.kind].sound); wiggle(); }}><TowerArt layers={SHOW_LAYERS} fieldW={300} design={design} look={look} crop={270} /></button>;
}

/** Kind, shape, flavour, cream, sprinkles, topper, plate and place, with a live preview. */
export default function CakeStudio() {
  const { t, progress, update, sfx, spendStars, balance, pushToast } = useApp();
  const T = t.stack;
  const s = progress.stack;
  const look = fullLook(s.look);
  const [tab, setTab] = useState<'cake' | DecoSlot>('kind');
  const [buy, setBuy] = useState<DecoItem | null>(null);
  const [party, setParty] = useState(0);

  const ownsCake = (d: (typeof DESIGNS)[number]) => (d.special ? hasExtra(progress, `cake:${d.id}`) : s.best >= d.need);
  const wear = (d: DecoItem) => update((p) => ({ ...p, stack: { ...p.stack, look: { ...p.stack.look, [d.slot]: d.id } } }));
  const lockText = (d: DecoItem) => (d.best ? T.needBest(d.best) : d.streak ? T.needStreak(d.streak) : t.dress.buyBody(d.cost, balance));

  const tap = (d: DecoItem) => {
    if (ownsDeco(progress, d)) {
      sfx(d.slot === 'kind' ? FEEL[d.id].sound : d.slot === 'topper' ? 'place' : d.slot === 'cream' ? 'bubble' : 'equip');
      wear(d);
    } else if (d.special) {
      openSpecial({ pack: d.special, label: T.deco[d.slot][d.id], art: <DecoThumb item={d} design={s.design} size={110} /> });
    } else if (d.cost) {
      sfx('select');
      setBuy(d);
    } else {
      sfx('wrong');
      pushToast({ kind: 'info', text: lockText(d), art: 'cake' });
    }
  };

  const confirmBuy = () => {
    if (!buy) return;
    setBuy(null);
    const key = decoKey(buy);
    if (ownsDeco(progress, buy)) return;
    if (!spendStars(buy.cost)) {
      sfx('wrong');
      pushToast({ kind: 'info', text: t.dress.notEnough, art: 'star' });
      return;
    }
    sfx('unlock');
    update((p) => ({
      ...p,
      stack: { ...p.stack, look: { ...p.stack.look, [buy.slot]: buy.id }, decoOwned: [...new Set([...(p.stack.decoOwned ?? []), key])] },
    }));
    setParty((x) => x + 1);
  };

  const surprise = () => {
    sfx('sparkle');
    const next = Object.fromEntries(DECO_SLOTS.map((slot) => [slot, pick(slotItems(slot).filter((d) => ownsDeco(progress, d))).id]));
    const design = pick(DESIGNS.filter(ownsCake)).id;
    update((p) => ({ ...p, stack: { ...p.stack, design, look: next } }));
  };

  return (
    <section className="stk-studio card" aria-label={T.studio}>
      {party > 0 && <Celebration key={party} count={20} />}
      <div className="stk-studio-head">
        <div>
          <h2 className="section-title">{T.studio}</h2>
          <small>{T.studioHint}</small>
        </div>
        <span className="stk-balance" aria-label={`${balance} ★`}><IconStar size={16} /> {balance}</span>
      </div>
      <div className="stk-studio-view">
        <LiveTower design={s.design} look={look} label={T.wiggle} />
        <button className="btn btn-soft btn-small" onClick={surprise}>🎲 {T.surprise}</button>
      </div>
      <div className="chip-row" role="tablist" aria-label={T.studio}>
        {(['kind', 'shape', 'cake', ...DECO_SLOTS.slice(2)] as ('cake' | DecoSlot)[]).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} className={`chip ${tab === k ? 'on' : ''}`} onClick={() => { sfx('tap'); setTab(k); }}>
            {T.tabs[k]}
          </button>
        ))}
      </div>
      <div className="sc-baskets" key={tab}>
        {tab === 'cake'
          ? DESIGNS.map((d) => {
              const open = ownsCake(d);
              return (
                <button
                  key={d.id}
                  className={`sc-basket ${s.design === d.id ? 'on' : ''} ${open ? '' : 'locked'}`}
                  onClick={() => {
                    if (!open) {
                      if (d.special) return openSpecial({ pack: d.special, label: T.designNames[d.id], art: <CakePreview design={d.id} size={110} /> });
                      pushToast({ kind: 'info', text: T.needBest(d.need), art: 'cake' });
                      return sfx('wrong');
                    }
                    sfx('equip');
                    update((p) => ({ ...p, stack: { ...p.stack, design: d.id } }));
                  }}
                  aria-pressed={s.design === d.id}
                  aria-label={`${T.designNames[d.id]}${open ? '' : d.special ? ` — ${t.special.exclusive}` : ` — ${T.needBest(d.need)}`}`}
                >
                  <CakePreview design={d.id} size={58} />
                  <small>{open ? T.designNames[d.id] : d.special ? <SpecialTag pack={d.special} /> : <><IconLock size={12} /> {T.layers(d.need)}</>}</small>
                </button>
              );
            })
          : slotItems(tab).map((d) => {
              const open = ownsDeco(progress, d);
              const name = T.deco[d.slot][d.id];
              return (
                <button
                  key={d.id}
                  className={`sc-basket stk-item ${look[tab] === d.id ? 'on' : ''} ${open || d.cost ? '' : 'locked'}`}
                  onClick={() => tap(d)}
                  aria-pressed={look[tab] === d.id}
                  aria-label={open ? name : `${name} — ${d.special ? t.special.exclusive : lockText(d)}`}
                >
                  <span className="stk-item-art"><DecoThumb item={d} design={s.design} size={54} /></span>
                  <small>{name}</small>
                  {d.slot === 'kind' && <em className="stk-feel">{T.feel[d.id]}</em>}
                  {!open && (
                    <span className="stk-item-lock">
                      {d.special ? <SpecialTag pack={d.special} /> : d.cost ? <><IconStar size={13} /> {d.cost}</> : <><IconLock size={11} /> {d.best ? T.layers(d.best) : T.perfects(d.streak!)}</>}
                    </span>
                  )}
                </button>
              );
            })}
      </div>
      <Modal open={!!buy} onClose={() => setBuy(null)} labelledBy="deco-title">
        {buy && (
          <div className="buy-sheet">
            <TowerArt className="stk-buy-art" layers={SHOW_LAYERS} fieldW={300} design={s.design} look={{ ...look, [buy.slot]: buy.id }} crop={270} />
            <h2 id="deco-title" className="modal-title">{T.deco[buy.slot][buy.id]}</h2>
            <p className="modal-body">{lockText(buy)}</p>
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
    </section>
  );
}
