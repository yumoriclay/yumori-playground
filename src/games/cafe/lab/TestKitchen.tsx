import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../../context/AppContext';
import GameHeader from '../../../components/GameHeader';
import { ConfirmModal } from '../../../components/Modal';
import type { CafeStore } from '../useCafeStore';
import CakeBench, { cakeName } from './CakeBench';
import { CakeView } from './CakeArt';
import { SPECIALS, qualityLabel } from './flavors';

/**
 * Yumori's test kitchen: no guests and no timer. Bake freely, discover
 * special combinations and keep the creations you like.
 */
export default function TestKitchen({ store, onBack }: { store: CafeStore; onBack: () => void }) {
  const { t, sfx } = useApp();
  const L = t.lab;
  const [baking, setBaking] = useState(false);
  const [round, setRound] = useState(0);
  const [removing, setRemoving] = useState<string | null>(null);
  const { cafe } = store;
  const cakeSpecials = SPECIALS.filter((s) => s.kind === 'cake');
  const found = cakeSpecials.filter((s) => cafe.discoveries[`special:${s.id}`]);

  if (baking) {
    return (
      <div className="cook-overlay solo">
        <CakeBench
          key={round}
          mode="free"
          store={store}
          onFinish={() => { setBaking(false); sfx('confirm'); }}
          onCancel={() => { setBaking(false); sfx('select'); }}
        />
      </div>
    );
  }

  return (
    <div className="game-screen lab-home">
      <GameHeader title={L.kitchen.title} onBack={onBack} />
      <div className="lab-body">
        <p className="muted-text center">{L.kitchen.intro}</p>
        <motion.button className="btn btn-primary btn-big" whileTap={{ scale: 0.96 }} onClick={() => { sfx('start'); setRound((r) => r + 1); setBaking(true); }}>
          🎂 {L.kitchen.bakeCake}
        </motion.button>

        <h3 className="lab-h">{L.kitchen.discoveries(found.length, cakeSpecials.length)}</h3>
        <div className="lab-specials">
          {cakeSpecials.map((s) => {
            const on = !!cafe.discoveries[`special:${s.id}`];
            return (
              <span key={s.id} className={`lab-special ${on ? 'on' : ''}`}>
                {on ? `✨ ${L.specials[s.id]}` : L.kitchen.hidden}
              </span>
            );
          })}
        </div>

        <h3 className="lab-h">{L.kitchen.creations}</h3>
        {cafe.creations.length === 0 ? (
          <p className="muted-text center">{L.kitchen.empty}</p>
        ) : (
          <div className="lab-gallery">
            {cafe.creations.map((c) => (
              <div key={c.id} className="lab-card">
                <CakeView look={{ sponge: c.sponge, cream: c.cream, cells: c.creamCover, swirls: c.swirls, toppings: c.toppings }} />
                <strong>{cakeName(t, c)}</strong>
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
        body={removing ? cakeName(t, cafe.creations.find((c) => c.id === removing)!) : ''}
        confirmLabel={L.kitchen.remove}
        cancelLabel={t.common.cancel}
        onConfirm={() => { if (removing) store.removeCreation(removing); setRemoving(null); sfx('remove'); }}
        onCancel={() => setRemoving(null)}
        danger
      />
    </div>
  );
}
