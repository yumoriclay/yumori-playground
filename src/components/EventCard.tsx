import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { ArtIcon } from '../assets/art/art';
import { IconStar } from './Icons';
import Celebration from './Celebration';
import { SpecialItemArt } from './SpecialItemArt';
import { daysLeft, type ActiveEvent } from '../data/events';
import { grantPack, packById } from '../data/specials';

/** Home banner for a running seasonal event: greeting, days left, star goal and the gift. */
export default function EventCard({ run }: { run: ActiveEvent }) {
  const { t, progress, update, claimReward, sfx, voice, pushToast } = useApp();
  const [party, setParty] = useState(0);
  const pack = packById(run.def.pack)!;
  const got = Math.min(run.def.goal, progress.extras.events[run.instance] ?? 0);
  const key = `event:${run.instance}`;
  const claimed = !!progress.claimed[key];
  const ready = got >= run.def.goal && !claimed;
  const owned = !!progress.extras.packs[pack.id];

  const claim = () => {
    if (!ready) return;
    const had = owned;
    if (!claimReward(key, had ? 5 : pack.stars)) return;
    update((p) => grantPack(p, pack.id));
    sfx('unlock');
    voice('excited');
    setParty((n) => n + 1);
    pushToast({ kind: 'stars', text: had ? t.special.eventAgain : t.special.okBody(t.special.packs[pack.id].name), sub: t.common.starsEarned(had ? 5 : pack.stars), art: pack.art });
  };

  return (
    <motion.section className={`card event-card ev-${run.def.id}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ ['--ev' as string]: pack.color }}>
      <div className="ev-head">
        <motion.span className="ev-art" animate={{ rotate: [0, -8, 8, 0], y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 3.6 }}>
          <ArtIcon id={pack.art} size={54} />
        </motion.span>
        <div className="ev-title">
          <span className="card-kicker">{t.special.eventOn} · {t.special.eventDays(daysLeft(run))}</span>
          <h2>{t.special.eventNames[run.def.id]}</h2>
          <p>{t.special.eventGreets[run.def.id]}</p>
        </div>
      </div>
      <div className="ev-items">
        {pack.items.map((k) => (
          <SpecialItemArt key={k} itemKey={k} size={46} />
        ))}
      </div>
      {claimed ? (
        <p className="ev-done">✿ {t.special.eventDone}</p>
      ) : (
        <>
          <div className="ev-progress" role="progressbar" aria-valuemin={0} aria-valuemax={run.def.goal} aria-valuenow={got}>
            <motion.span initial={false} animate={{ width: `${(got / run.def.goal) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 20 }} />
          </div>
          <p className="ev-goal"><IconStar size={14} /> {t.special.eventGoal(got, run.def.goal)}</p>
          {ready ? (
            <motion.button className="btn btn-primary btn-big" onClick={claim} animate={{ scale: [1, 1.04, 1] }} transition={{ repeat: Infinity, duration: 1.4 }}>
              {t.special.eventClaim} ✨
            </motion.button>
          ) : (
            <p className="muted-text small">{t.special.eventHow}</p>
          )}
        </>
      )}
      {party > 0 && <Celebration key={party} />}
    </motion.section>
  );
}
