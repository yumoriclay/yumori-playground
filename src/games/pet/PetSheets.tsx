import { cropOfFood } from './farm';
import { useState, type PointerEvent as RPE } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import {
  ACTIVITIES, DECOR, FAVORITES, FLOORS, FOOD_CATS, MEMORIES, PET_ACHIEVEMENTS, PET_FOODS, SLOTS, WALLS,
  type ActivityId, type FoodCat, type PetFood, type SlotId,
} from './petData';
import type { PetSave } from './petSave';

// ---------------- food tray ----------------

export function FoodTray({
  pet, level, onPick, onDragStart,
}: {
  pet: PetSave;
  level: number;
  onPick: (f: PetFood, from: DOMRect) => void;
  onDragStart: (f: PetFood, e: RPE<HTMLButtonElement>) => void;
}) {
  const { t, sfx } = useApp();
  const [cat, setCat] = useState<FoodCat>('fruit');
  const foods = PET_FOODS.filter((f) => f.cat === cat);
  const [start, setStart] = useState<{ x: number; y: number; id: string } | null>(null);

  return (
    <motion.section className="pet-tray" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} aria-label={t.pet.food.title}>
      <div className="pet-tray-head">
        <div className="pet-tray-cats" role="tablist">
          {FOOD_CATS.map((c) => (
            <button key={c.id} role="tab" aria-selected={cat === c.id} className={`chip sm ${cat === c.id ? 'on' : ''}`} onClick={() => { sfx('switch'); setCat(c.id); }}>
              <ArtIcon id={c.art} size={18} /> {t.pet.food.cats[c.id]}
            </button>
          ))}
        </div>
        <small>{t.pet.food.tried(pet.foods.filter((id) => PET_FOODS.some((f) => f.id === id)).length, PET_FOODS.length)}</small>
      </div>
      <div className="pet-tray-row">
        {foods.map((f) => {
          const crop = f.cat === 'farm' ? cropOfFood(f.id) : null;
          const left = crop ? pet.house.farm.stock[crop.id] ?? 0 : 1;
          const locked = f.level > level || left < 1;
          const fav = pet.favorites.includes(f.id) && FAVORITES.includes(f.id);
          const fresh = !locked && !pet.foods.includes(f.id);
          return (
            <button
              key={f.id}
              className={`pet-food ${locked ? 'locked' : ''}`}
              disabled={locked}
              aria-label={locked ? `${t.pet.food.names[f.id]} — ${crop ? t.house.farm.grow : t.pet.food.locked(f.level)}` : t.pet.food.names[f.id]}
              onPointerDown={(e) => {
                if (locked) return;
                setStart({ x: e.clientX, y: e.clientY, id: f.id });
              }}
              onPointerMove={(e) => {
                if (!start || start.id !== f.id) return;
                if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) {
                  setStart(null);
                  onDragStart(f, e);
                }
              }}
              onPointerUp={() => setStart(null)}
              onPointerCancel={() => setStart(null)}
              onClick={(e) => !locked && onPick(f, (e.currentTarget as HTMLElement).getBoundingClientRect())}
            >
              <span className="pet-food-art"><ArtIcon id={f.art} size={44} /></span>
              <span className="pet-food-name">{t.pet.food.names[f.id]}</span>
              {locked && !crop && <span className="pet-food-lock"><IconLock size={12} /> {t.core.level(f.level)}</span>}
              {crop && left > 0 && <span className="pet-food-tag stock">×{left}</span>}
              {fav && <span className="pet-food-tag fav">♥</span>}
              {fresh && !crop && <span className="pet-food-tag">{t.pet.food.newTag}</span>}
            </button>
          );
        })}
      </div>
      <p className="pet-tray-hint">{cat === 'farm' ? t.house.farm.fridge : t.pet.food.dragHint}</p>
    </motion.section>
  );
}

// ---------------- play menu ----------------

export function PlayMenu({ open, onClose, level, pet, onStart }: { open: boolean; onClose: () => void; level: number; pet: PetSave; onStart: (id: ActivityId) => void }) {
  const { t, sfx } = useApp();
  return (
    <Modal open={open} onClose={onClose} className="pet-sheet" labelledBy="pet-play-title">
      <h2 id="pet-play-title" className="modal-title">{t.pet.play.title}</h2>
      <div className="pet-play-grid">
        {ACTIVITIES.map((a) => {
          const locked = a.level > level;
          const best = pet.activities[a.id]?.best ?? 0;
          return (
            <button key={a.id} className={`pet-play-card ${locked ? 'locked' : ''}`} disabled={locked} onClick={() => { sfx('start'); onStart(a.id); }}>
              <ArtIcon id={a.art} size={46} />
              <strong>{t.pet.play.names[a.id]}</strong>
              <small>{locked ? <><IconLock size={12} /> {t.pet.play.locked(a.level)}</> : best ? t.pet.play.best(best) : t.pet.play.desc[a.id]}</small>
            </button>
          );
        })}
      </div>
      <div className="modal-actions"><button className="btn btn-soft" onClick={onClose}>{t.common.close}</button></div>
    </Modal>
  );
}

// ---------------- room decorating ----------------

type RoomTab = 'paper' | 'floor' | SlotId;

export function RoomSheet({
  open, onClose, pet, level, onFocus, onSet, onBuy,
}: {
  open: boolean;
  onClose: () => void;
  pet: PetSave;
  level: number;
  onFocus: (s: SlotId | null) => void;
  onSet: (tab: RoomTab, id: string | null) => void;
  onBuy: (key: string, cost: number) => boolean;
}) {
  const { t, sfx } = useApp();
  const [tab, setTab] = useState<RoomTab>('paper');
  const tabs: RoomTab[] = ['paper', 'floor', ...SLOTS];
  const pickTab = (x: RoomTab) => {
    sfx('switch');
    setTab(x);
    onFocus(x === 'paper' || x === 'floor' ? null : x);
  };

  type Opt = { id: string | null; art?: string; swatch?: [string, string]; level?: number; cost?: number; key: string };
  const opts: Opt[] =
    tab === 'paper'
      ? WALLS.map((w) => ({ id: w.id, swatch: [w.a, w.b], level: w.level, cost: w.cost, key: `wall:${w.id}` }))
      : tab === 'floor'
        ? FLOORS.map((w) => ({ id: w.id, swatch: [w.a, w.b], level: w.level, cost: w.cost, key: `floor:${w.id}` }))
        : [{ id: null, key: 'none' }, ...DECOR.filter((d) => d.slot === tab).map((d) => ({ id: d.id, art: d.art, level: d.level, cost: d.cost, key: `decor:${d.id}` }))];
  const current = tab === 'paper' ? pet.room.wall : tab === 'floor' ? pet.room.floor : pet.room.slots[tab] ?? null;

  const choose = (o: Opt) => {
    if (o.id === null) {
      onSet(tab, null);
      sfx('remove');
      return;
    }
    const owned = pet.owned.includes(o.key) || (!o.cost && (!o.level || o.level <= level));
    if (!owned) {
      if (o.level && o.level > level) {
        sfx('wrong');
        return;
      }
      if (!onBuy(o.key, o.cost ?? 0)) {
        sfx('wrong');
        return;
      }
    }
    sfx('place');
    onSet(tab, o.id);
  };

  return (
    <Modal open={open} onClose={() => { onFocus(null); onClose(); }} className="pet-sheet pet-room-sheet" labelledBy="pet-room-title">
      <h2 id="pet-room-title" className="modal-title">{t.pet.room.title}</h2>
      <p className="pet-care-line"><ArtIcon id="heart" size={18} /> {pet.care} {t.pet.careShort}</p>
      <div className="chip-row pet-room-tabs" role="tablist">
        {tabs.map((x) => (
          <button key={x} role="tab" aria-selected={tab === x} className={`chip sm ${tab === x ? 'on' : ''}`} onClick={() => pickTab(x)}>
            {x === 'paper' ? t.pet.room.wall : x === 'floor' ? t.pet.room.floor : t.pet.room.slots[x]}
          </button>
        ))}
      </div>
      <div className="pet-room-grid">
        {opts.map((o) => {
          const free = !o.cost && (!o.level || o.level <= level);
          const owned = o.id === null || pet.owned.includes(o.key) || free;
          const levelLocked = !owned && !!o.level && o.level > level;
          const on = current === o.id;
          return (
            <button key={o.key} className={`pet-room-opt ${on ? 'on' : ''} ${levelLocked ? 'locked' : ''}`} onClick={() => choose(o)} aria-pressed={on}
              aria-label={o.id ? t.pet.room.names[o.id] ?? o.id : t.pet.room.none}>
              <span className="pet-room-opt-art">
                {o.swatch ? <span className="pet-swatch" style={{ background: `linear-gradient(${o.swatch[0]}, ${o.swatch[1]})` }} /> : o.art ? <ArtIcon id={o.art} size={46} /> : <span className="pet-none">∅</span>}
              </span>
              <small>{o.id ? t.pet.room.names[o.id] ?? o.id : t.pet.room.none}</small>
              {!owned && (
                <span className="pet-room-price">{levelLocked ? <><IconLock size={11} /> {t.pet.room.level(o.level!)}</> : <>♥ {o.cost}</>}</span>
              )}
            </button>
          );
        })}
      </div>
      <div className="modal-actions"><button className="btn btn-primary" onClick={() => { onFocus(null); onClose(); }}>{t.common.done}</button></div>
    </Modal>
  );
}

// ---------------- memory book ----------------

export function MemoryBook({ open, onClose, pet, level }: { open: boolean; onClose: () => void; pet: PetSave; level: number }) {
  const { t, lang } = useApp();
  const [tab, setTab] = useState<'mem' | 'goals'>('mem');
  const got = MEMORIES.filter((m) => pet.memories[m.id]).length;
  const ctx = { counters: pet.counters, foods: pet.foods, favorites: pet.favorites, owned: pet.owned.filter((o) => o.startsWith('decor:')), clothes: pet.owned.filter((o) => o.startsWith('wear:')).length, memories: Object.keys(pet.memories).length, level };
  const date = (ts: number) => new Date(ts).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <Modal open={open} onClose={onClose} className="pet-sheet pet-book" labelledBy="pet-book-title">
      <div className="pet-book-head">
        <ArtIcon id="memoryBook" size={44} />
        <div>
          <h2 id="pet-book-title" className="modal-title">{t.pet.book.title}</h2>
          <small>{t.pet.book.count(got, MEMORIES.length)}</small>
        </div>
      </div>
      <div className="chip-row" role="tablist">
        <button role="tab" aria-selected={tab === 'mem'} className={`chip sm ${tab === 'mem' ? 'on' : ''}`} onClick={() => setTab('mem')}>{t.pet.book.tabMemories}</button>
        <button role="tab" aria-selected={tab === 'goals'} className={`chip sm ${tab === 'goals' ? 'on' : ''}`} onClick={() => setTab('goals')}>{t.pet.book.tabGoals}</button>
      </div>
      {tab === 'mem' ? (
        <div className="pet-mem-grid">
          {MEMORIES.map((m) => {
            const ts = pet.memories[m.id];
            const [title, desc] = t.pet.book.memories[m.id] ?? [m.id, ''];
            return (
              <div key={m.id} className={`pet-mem ${ts ? 'got' : 'locked'}`}>
                <span className="pet-mem-art">{ts ? <ArtIcon id={m.art} size={40} /> : <span className="pet-mem-sil"><ArtIcon id={m.art} size={40} /></span>}</span>
                <div>
                  <strong>{ts ? title : '???'}</strong>
                  <small>{ts ? desc : m.hidden ? t.pet.book.hidden : t.pet.book.locked}</small>
                  {ts ? <em>{date(ts)}</em> : null}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="pet-goal-list">
          {PET_ACHIEVEMENTS.map((a) => {
            const v = Math.min(a.goal, a.value(ctx));
            const done = !!pet.achievements[a.id];
            const [title, desc] = t.pet.book.goals[a.id];
            return (
              <div key={a.id} className={`pet-goal ${done ? 'done' : ''}`}>
                <ArtIcon id={a.art} size={38} />
                <div className="pet-goal-text">
                  <strong>{title}</strong>
                  <small>{desc}</small>
                  <span className="progress-bar small" aria-hidden="true"><span style={{ width: `${(v / a.goal) * 100}%` }} /></span>
                </div>
                <span className="pet-goal-state">{done ? '✓' : `${v}/${a.goal}`}<small>♥ {a.care}</small></span>
              </div>
            );
          })}
        </div>
      )}
      <div className="modal-actions"><button className="btn btn-soft" onClick={onClose}>{t.common.close}</button></div>
    </Modal>
  );
}
