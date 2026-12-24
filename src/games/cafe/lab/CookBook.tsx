import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import Modal from '../../../components/Modal';
import { ArtIcon } from '../../../assets/art/art';
import { IconLock } from '../../../components/Icons';
import { activeEvents } from '../../../data/events';
import { MASTERY, RECIPES, costOf, masteryOf, type CafeRecipe } from '../cafeRecipes';
import { GUESTS } from '../cafeWorld';
import type { CafeStore } from '../useCafeStore';
import { KITCHEN, PREP } from '../kitchen/menu';
import IngIcon from '../cook/IngIcon';
import CreationView, { dishName } from './CreationView';
import { SPECIALS, type Special } from './flavors';
import { stationOf, type Station } from './TestKitchen';

export type BookCat = 'all' | 'patisserie' | 'coffee' | 'cakes' | 'drinks' | 'desserts' | 'bakery' | 'japanese' | 'seasonal' | 'experimental' | 'favorites';
const CATS: BookCat[] = ['all', 'patisserie', 'coffee', 'cakes', 'drinks', 'desserts', 'bakery', 'japanese', 'seasonal', 'experimental', 'favorites'];
const STATION_STEPS: Record<Station, string[]> = {
  cake: ['bowl', 'mix', 'mold', 'oven', 'cream', 'decorate'],
  drink: ['cup', 'base', 'syrup', 'ice', 'mix', 'top'],
  dessert: ['cream', 'fruit', 'sauce', 'sprinkle'],
  japanese: ['rice', 'filling', 'shape', 'grill', 'wrap', 'garnish'],
};
const ICON: Record<Station, string> = { cake: '🎂', drink: '🥤', dessert: '🥞', japanese: '🍙' };

/** which page of the book a café recipe belongs on */
export function bookCat(r: CafeRecipe): BookCat {
  if (r.page) return r.page;
  if (r.bench === 'cake') return 'cakes';
  if (r.kind === 'drink') return 'drinks';
  if (r.kind === 'dessert' || r.base) return 'desserts';
  if (r.kind === 'bake') return 'bakery';
  return 'japanese';
}

const Stars = ({ n }: { n: number }) => <span className="mini-stars" aria-label={`${n}/3`}>{[0, 1, 2].map((i) => <b key={i} className={i < n ? 'on' : ''}>★</b>)}</span>;

/**
 * The café's recipe book: every recipe by category, seasonal and experimental
 * discoveries, and favourite creations. Any of them can be cooked again.
 */
export default function CookBook({ open, onClose, store, onCook }: {
  open: boolean;
  onClose: () => void;
  store: CafeStore;
  onCook: (station: Station | null, recipe?: CafeRecipe) => void;
}) {
  const { t, lang, sfx } = useApp();
  const L = t.lab;
  const B = L.book;
  const [cat, setCat] = useState<BookCat>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const { cafe } = store;
  const unlocked = new Set(store.recipes.map((r) => r.id));
  const found = (s: Special) => cafe.discoveries[`special:${s.id}`];
  const date = (ms: number) => new Date(ms).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const onNow = new Set(activeEvents().map((e) => e.def.id));
  const eventName = (id: string) => t.special?.eventNames?.[id] ?? id;
  const lockText = (r: CafeRecipe) => {
    const base = 'level' in r.unlock ? t.cafe2.unlockLevel(r.unlock.level) : t.cafe2.unlockGuest(t.cafe2.guests[r.unlock.guest]?.name ?? r.unlock.guest, r.unlock.visits);
    return r.discover ? `${base} · ${B.orDiscover}` : base;
  };
  const favGuests = (id: string) => GUESTS.filter((g) => (g.favFood === id || g.favDrink === id) && cafe.guests[g.id]?.knowsFav);
  const toggle = (id: string) => { sfx('tap'); setOpenId((x) => (x === id ? null : id)); };
  const cook = (station: Station | null, recipe?: CafeRecipe) => { sfx('start'); onCook(station, recipe); };

  const recipes = RECIPES.filter((r) => cat === 'all' || bookCat(r) === cat);
  const seasonal = SPECIALS.filter((s) => s.event);
  const experiments = SPECIALS.filter((s) => !s.event);
  const ownCombos = Object.keys(cafe.discoveries).filter((k) => !k.startsWith('special:')).length;
  const favs = cafe.creations.filter((c) => c.fav);
  const count = (c: BookCat) =>
    c === 'seasonal' ? `${seasonal.filter(found).length}/${seasonal.length}`
      : c === 'experimental' ? `${experiments.filter(found).length}/${experiments.length}`
        : c === 'favorites' ? `${favs.length}`
          : `${RECIPES.filter((r) => (c === 'all' || bookCat(r) === c) && unlocked.has(r.id)).length}/${RECIPES.filter((r) => c === 'all' || bookCat(r) === c).length}`;

  /** one discovered (or still secret) special */
  const specialCard = (s: Special) => {
    const when = found(s);
    const st = stationOf(s.kind);
    const expanded = openId === s.id && !!when;
    const season = s.event;
    const canNow = !season || onNow.has(season);
    return (
      <motion.div layout key={s.id} className={`c2-recipe book-special ${when ? '' : 'locked'} ${expanded ? 'open' : ''}`}>
        <button className="book-row" onClick={() => when && toggle(s.id)} aria-expanded={when ? expanded : undefined} disabled={!when}>
          <span className="c2r-art book-emoji" aria-hidden>{when ? ICON[st] : '❔'}</span>
          <span className="c2r-text">
            <strong>{when ? `✨ ${L.specials[s.id]}` : '???'}</strong>
            <small>
              {when ? (season ? B.seasonFound(eventName(season)) : B.discovered(date(when))) : B.hint(s.needs.length, B.station[st])}
            </small>
            {season && !when && <small className={canNow ? 'book-season on' : 'book-season'}>{canNow ? B.seasonOn : B.seasonOff(eventName(season))}</small>}
          </span>
        </button>
        {expanded && (
          <span className="c2r-detail">
            <small className="bench-label">{B.ingredients}</small>
            <span className="c2r-ings">{s.needs.map((i) => <span key={i} title={t.cafe2.ing[i]}><IngIcon id={i} size={28} /><small>{t.cafe2.ing[i]}</small></span>)}</span>
            {canNow && <button className="btn btn-primary sm" onClick={() => cook(st)}>{ICON[st]} {B.makeAgain}</button>}
          </span>
        )}
      </motion.div>
    );
  };

  return (
    <Modal open={open} onClose={onClose} className="cafe-sheet" labelledBy="c2-book">
      <h2 id="c2-book" className="modal-title">{B.title}</h2>
      <div className="chip-row book-tabs" role="tablist">
        {CATS.map((k) => (
          <button key={k} role="tab" aria-selected={cat === k} className={`chip sm ${cat === k ? 'on' : ''}`} onClick={() => { sfx('select'); setCat(k); setOpenId(null); }}>
            {B.cats[k]} <small>{count(k)}</small>
          </button>
        ))}
      </div>

      {cat === 'seasonal' && <div className="c2-recipes">{seasonal.map(specialCard)}</div>}

      {cat === 'experimental' && (
        <>
          <p className="muted-text center">{B.ownCombos(ownCombos)}</p>
          <div className="c2-recipes">{experiments.map(specialCard)}</div>
        </>
      )}

      {cat === 'favorites' && (
        favs.length === 0 ? <p className="muted-text center">{B.favEmpty}</p> : (
          <div className="lab-gallery">
            {favs.map((c) => (
              <div key={c.id} className="lab-card">
                <CreationView c={c} />
                <button className="lab-fav on" aria-pressed aria-label={B.unfav} onClick={() => { store.toggleFav(c.id); sfx('remove'); }}>♥</button>
                <strong>{dishName(t, c)}</strong>
                <span className="c2r-ings small">{c.ings.slice(0, 6).map((i) => <span key={i} title={t.cafe2.ing[i]}><IngIcon id={i} size={20} /></span>)}</span>
                <button className="btn btn-ghost sm" onClick={() => cook(c.kind as Station, RECIPES.find((r) => r.id === c.recipe))}>{B.makeAgain}</button>
              </div>
            ))}
          </div>
        )
      )}

      {!['seasonal', 'experimental', 'favorites'].includes(cat) && (
        <div className="c2-recipes">
          {recipes.map((r) => {
            const got = unlocked.has(r.id);
            const st = cafe.recipes[r.id];
            const m = masteryOf(st?.perfect ?? 0);
            const ings = r.ings;
            const gestures = KITCHEN[r.id] ?? PREP[r.id] ?? [];
            const expanded = openId === r.id && got;
            const station = r.bench as Station | undefined;
            return (
              <motion.div layout key={r.id} className={`c2-recipe ${got ? '' : 'locked'} ${expanded ? 'open' : ''}`}>
                <button className="book-row" onClick={() => got && toggle(r.id)} aria-expanded={got ? expanded : undefined} disabled={!got}>
                  <span className="c2r-art"><ArtIcon id={r.art} size={52} /></span>
                  <span className="c2r-text">
                    <strong>{got ? t.cafe2.recipes[r.id]?.[0] : '???'}</strong>
                    {got ? (
                      <small>
                        {B.cats[bookCat(r)]} · <span className="coin-text">● {r.price}</span> · {'●'.repeat(r.difficulty)}<span className="dim">{'●'.repeat(3 - r.difficulty)}</span>
                        {station && <> · {ICON[station]}</>}
                      </small>
                    ) : (
                      <small><IconLock size={12} /> {lockText(r)}</small>
                    )}
                    {got && <span className="c2r-mastery"><Stars n={m} /> {m >= 3 ? t.cafe2.signature : t.cafe2.masteryNext(st?.perfect ?? 0, MASTERY[Math.min(m, 2)])}</span>}
                  </span>
                </button>
                {expanded && (
                  <span className="c2r-detail">
                    <em>{t.cafe2.recipes[r.id]?.[1]}</em>
                    <small className="bench-label">{B.ingredients}</small>
                    <span className="c2r-ings">{ings.map((i) => <span key={i} title={t.cafe2.ing[i]}><IngIcon id={i} size={28} /><small>{t.cafe2.ing[i]}</small></span>)}</span>
                    <small className="bench-label">{station ? `${B.steps} · ${B.station[station]}` : `${B.steps} · ${B.byHand}`}</small>
                    <ol className="c2r-steps">
                      {gestures.map((s, k) => <li key={`k${k}`}>{(t.kitchen.steps[s.say ?? s.k] ?? t.kitchen.steps[s.k])[0]}</li>)}
                      {station && STATION_STEPS[station].map((k) => <li key={k}>{(station === 'cake' ? L.stages : station === 'drink' ? L.drinkStages : station === 'dessert' ? L.dessertStages : L.riceStages)[k]}</li>)}
                    </ol>
                    <small>{t.cafe2.cooked(st?.cooked ?? 0)} · {t.cafe2.costLine(costOf(r))}</small>
                    {favGuests(r.id).length > 0 && <small className="c2-fav">♥ {favGuests(r.id).map((g) => t.cafe2.guests[g.id]?.name).join(', ')}</small>}
                    <button className="btn btn-primary sm" onClick={() => cook(station ?? null, r)}>{station ? ICON[station] : '🥣'} {B.practice}</button>
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
