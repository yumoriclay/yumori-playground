import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import GameHeader from '../../../components/GameHeader';
import { ConfirmModal } from '../../../components/Modal';
import type { CafeStore } from '../useCafeStore';
import KitchenStation from '../kitchen/KitchenStation';
import { KITCHEN, PREP } from '../kitchen/menu';
import type { CafeRecipe } from '../cafeRecipes';
import CakeBench from './CakeBench';
import DrinkBench from './DrinkBench';
import DessertBench from './DessertBench';
import RiceBench from './RiceBench';
import CreationView, { dishName } from './CreationView';
import { SPECIALS as ALL, qualityLabel, type Special } from './flavors';
/** seasonal specials live in the recipe book's Seasonal page */
const SPECIALS = ALL.filter((s) => !s.event);

export type Station = 'cake' | 'drink' | 'dessert' | 'japanese';
export const BENCH = { cake: CakeBench, drink: DrinkBench, dessert: DessertBench, japanese: RiceBench };
/** the station a special is made at */
export const stationOf = (kind: Special['kind']): Station => (kind === 'pancake' ? 'dessert' : kind);

/** a station opened for free practice (from the test kitchen or the recipe book) */
export function StationOverlay({ station, recipe, store, onDone }: { station: Station | null; recipe?: CafeRecipe; store: CafeStore; onDone: () => void }) {
  const { sfx } = useApp();
  const [prepped, setPrepped] = useState<number | null>(null);
  const steps = recipe && (KITCHEN[recipe.id] ?? (prepped === null ? PREP[recipe.id] : undefined));
  if (recipe && steps) {
    const whole = !!KITCHEN[recipe.id];
    return (
      <div className="cook-overlay solo">
        <KitchenStation recipe={recipe} steps={steps} upgrades={store.cafe.upgrades} practice prep={!whole} onFinish={(q) => { if (whole) { onDone(); sfx('confirm'); } else setPrepped(q); }} onCancel={() => { onDone(); sfx('select'); }} />
      </div>
    );
  }
  const Bench = BENCH[station ?? 'cake'];
  return (
    <div className="cook-overlay solo">
      <Bench mode="free" recipe={recipe} store={store} onFinish={() => { onDone(); sfx('confirm'); }} onCancel={() => { onDone(); sfx('select'); }} />
    </div>
  );
}
const ICON: Record<Station, string> = { cake: '🎂', drink: '🥤', dessert: '🥞', japanese: '🍙' };
/** which special kinds each station can discover */
const KINDS: Record<Station, Special['kind'][]> = { cake: ['cake'], drink: ['drink'], dessert: ['pancake', 'dessert'], japanese: ['japanese'] };

/**
 * Yumori's test kitchen: no guests and no timer. Cook freely at any station,
 * discover special combinations and keep the creations you like.
 */
export default function TestKitchen({ store, onBack }: { store: CafeStore; onBack: () => void }) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const [station, setStation] = useState<Station | null>(null);
  const [tab, setTab] = useState<Station>('cake');
  const [round, setRound] = useState(0);
  const [removing, setRemoving] = useState<string | null>(null);
  const { cafe } = store;
  const label: Record<Station, string> = { cake: L.kitchen.bakeCake, drink: L.kitchen.makeDrink, dessert: L.kitchen.makeDessert, japanese: L.kitchen.makeRice };
  const specials = SPECIALS.filter((s) => KINDS[tab].includes(s.kind));
  const found = (s: Special) => !!cafe.discoveries[`special:${s.id}`];
  const allFound = SPECIALS.filter(found).length;

  if (station) return <StationOverlay key={round} station={station} store={store} onDone={() => setStation(null)} />;

  return (
    <div className="game-screen lab-home">
      <GameHeader title={L.kitchen.title} onBack={onBack} />
      <div className="lab-body">
        <p className="muted-text center">{L.kitchen.intro}</p>
        <div className="lab-stations">
          {(Object.keys(BENCH) as Station[]).map((s) => (
            <motion.button key={s} className="lab-station" whileTap={{ scale: 0.95 }} onClick={() => { sfx('start'); setRound((r) => r + 1); setStation(s); setTab(s); }}>
              <span aria-hidden>{ICON[s]}</span>
              <strong>{label[s]}</strong>
            </motion.button>
          ))}
        </div>

        <h3 className="lab-h">{L.kitchen.discoveries(allFound, SPECIALS.length)}</h3>
        <div className="chip-row" role="tablist">
          {(Object.keys(BENCH) as Station[]).map((s) => {
            const list = SPECIALS.filter((x) => KINDS[s].includes(x.kind));
            return (
              <button key={s} role="tab" aria-selected={tab === s} className={`chip sm ${tab === s ? 'on' : ''}`} onClick={() => { setTab(s); sfx('select'); }}>
                {ICON[s]} {list.filter(found).length}/{list.length}
              </button>
            );
          })}
        </div>
        <div className="lab-specials">
          {specials.map((s) => (
            <span key={s.id} className={`lab-special ${found(s) ? 'on' : ''}`}>
              {found(s) ? `✨ ${L.specials[s.id]}` : L.kitchen.hidden}
            </span>
          ))}
        </div>

        <h3 className="lab-h">{L.kitchen.creations}</h3>
        {cafe.creations.length === 0 ? (
          <p className="muted-text center">{L.kitchen.empty}</p>
        ) : (
          <div className="lab-gallery">
            {cafe.creations.map((c) => (
              <div key={c.id} className="lab-card">
                <CreationView c={c} />
                <button className={`lab-fav ${c.fav ? 'on' : ''}`} aria-pressed={!!c.fav} aria-label={c.fav ? L.book.unfav : L.book.fav} onClick={() => { store.toggleFav(c.id); sfx(c.fav ? 'remove' : 'happy'); }}>♥</button>
                <strong>{dishName(t, c)}</strong>
                <small className={`bench-q q-${qualityLabel(c.quality)}`}>{L.result.quality[qualityLabel(c.quality)]}</small>
                <button className="btn btn-ghost sm" onClick={() => setRemoving(c.id)}>{L.kitchen.remove}</button>
              </div>
            ))}
          </div>
        )}
      </div>
      <ConfirmModal
        open={!!removing}
        title={L.kitchen.remove}
        body={removing ? dishName(t, cafe.creations.find((c) => c.id === removing)!) : ''}
        confirmLabel={L.kitchen.remove}
        cancelLabel={t.common.cancel}
        onConfirm={() => { if (removing) store.removeCreation(removing); setRemoving(null); sfx('remove'); }}
        onCancel={() => setRemoving(null)}
        danger
      />
    </div>
  );
}
