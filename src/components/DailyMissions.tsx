import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { ArtIcon } from '../assets/art/art';
import { MISSION_BONUS, missionValue, missionsFor } from '../data/world';
import { todayKey } from '../services/progress';

/** Three rotating missions a day, with a bonus for finishing all of them. */
export default function DailyMissions() {
  const { t, progress, update, claimReward, sfx, pushToast } = useApp();
  const date = progress.daily.missionDate ?? todayKey();
  const missions = missionsFor(date);
  const claimed = progress.daily.missionClaimed;
  const allClaimed = missions.every((m) => claimed.includes(m.id));

  const claim = (id: string, reward: number) => {
    if (claimed.includes(id)) return;
    if (claimReward(`mission:${date}:${id}`, reward)) {
      sfx('coin');
      pushToast({ kind: 'stars', text: t.common.starsEarned(reward), art: 'star' });
    }
    update((p) => (p.daily.missionClaimed.includes(id) ? p : { ...p, daily: { ...p.daily, missionClaimed: [...p.daily.missionClaimed, id] } }));
  };

  const claimBonus = () => {
    if (progress.daily.bonusClaimed) return;
    if (claimReward(`mission:${date}:bonus`, MISSION_BONUS)) {
      sfx('tada');
      pushToast({ kind: 'stars', text: t.common.starsEarned(MISSION_BONUS), sub: t.missions.allDone, art: 'rainbow' });
    }
    update((p) => ({ ...p, daily: { ...p.daily, bonusClaimed: true } }));
  };

  return (
    <section className="missions card" aria-labelledby="missions-title">
      <h2 id="missions-title" className="card-kicker">{t.missions.title}</h2>
      <ul className="mission-list">
        {missions.map((m, i) => {
          const v = missionValue(progress, m);
          const done = v >= m.goal;
          const got = claimed.includes(m.id);
          return (
            <motion.li key={m.id} className={`mission ${done ? 'done' : ''} ${got ? 'got' : ''}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
              <span className="mission-art"><ArtIcon id={m.art} size={34} /></span>
              <span className="mission-body">
                <span className="mission-name">{t.missions.names[m.id]?.(m.goal)}</span>
                <span className="mini-progress" role="progressbar" aria-valuemin={0} aria-valuemax={m.goal} aria-valuenow={v}>
                  <span style={{ width: `${(v / m.goal) * 100}%` }} />
                </span>
                <small>{v} / {m.goal}</small>
              </span>
              {got ? (
                <span className="mission-done">✓</span>
              ) : (
                <button className={`btn btn-small ${done ? 'btn-primary' : 'btn-soft'}`} disabled={!done} onClick={() => claim(m.id, m.reward)}>
                  {done ? t.missions.claim : `+${m.reward}`}
                </button>
              )}
            </motion.li>
          );
        })}
      </ul>
      <div className="mission-bonus">
        {progress.daily.bonusClaimed ? (
          <span>{t.missions.allDone}</span>
        ) : allClaimed ? (
          <button className="btn btn-primary btn-small" onClick={claimBonus}>{t.missions.bonusClaim} +{MISSION_BONUS}</button>
        ) : (
          <span>{t.missions.bonus(MISSION_BONUS)}</span>
        )}
      </div>
    </section>
  );
}
