import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { OutfitLayers } from '../dress/outfit';
import CatcherGame, { POWERS, POWER_ART, type Mode } from './CatcherGame';
import CloudParty from './CloudParty';
import { GIANTS, GiantIcon, giantOpen, wins, type GiantId } from './giants';
import StarRow from '../../components/StarRow';
import { IconLock } from '../../components/Icons';
import CatcherStudio from './CatcherStudio';
import { BasketSvg } from './baskets';
import { Sky, StormCloudBoss, lookOf } from './skyData';
import './catcher.css';

export default function StarryCatcher() {
  const { t, progress, sfx, voice, markPlayed, pushToast } = useApp();
  const [run, setRun] = useState<{ id: number; mode: Mode } | null>(null);
  const [giant, setGiant] = useState<{ id: GiantId; n: number } | null>(null);
  const c = progress.catcher;
  const T = t.catcher;
  const look = lookOf(progress);

  const start = (mode: Mode) => {
    markPlayed('catcher');
    setRun((r) => ({ id: (r?.id ?? 0) + 1, mode }));
  };

  if (giant) return <CloudParty key={giant.n} id={giant.id} basket={c.basket} onExit={(again) => (again ? setGiant({ ...giant, n: giant.n + 1 }) : setGiant(null))} />;
  if (run) return <CatcherGame key={run.id} basket={c.basket} mode={run.mode} onExit={(again) => (again ? start(run.mode) : setRun(null))} />;

  return (
    <div className="game-screen">
      <GameHeader title={t.games.catcher.name} onBack={() => navigate('/game/catcher')} />
      <div className="sc-menu">
        <motion.div className="sc-menu-hero" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
          <Sky id={look.sky} />
          {GIANTS.filter((g) => wins(progress, g.id)).map((g, i) => (
            <motion.button key={g.id} className={`gc-pal p${i}`} aria-label={T.giants.list[g.id].name} whileTap={{ scale: [1, 0.8, 1.25, 1] }} onClick={() => { sfx('bubble', { pitch: 0.9 + i * 0.12 }); voice('laugh'); }}><GiantIcon g={g} happy size={66} /></motion.button>
          ))}
          <div className="sc-hero-pair">
            <Yumori expression="excited" size={104} {...(look.outfit && progress.dress.favorite ? OutfitLayers(progress.dress.favorite.items) : {})} />
            <BasketSvg id={c.basket} size={120} />
          </div>
        </motion.div>

        <section className="gc-menu">
          <em>{T.sky.isNew}</em>
          <h2>{T.giants.title}</h2>
          <p>{T.giants.desc}</p>
          <div className="gc-list">
            {GIANTS.map((g, i) => {
              const open = giantOpen(progress, i), won = wins(progress, g.id), n = T.giants.list[g.id];
              return (
                <button
                  key={g.id}
                  className={`gc-card ${open ? '' : 'locked'}`}
                  aria-label={open ? n.name : T.giants.locked(T.giants.list[GIANTS[i - 1].id].name)}
                  onClick={() => {
                    if (!open) { sfx('wrong'); pushToast({ kind: 'info', text: T.giants.locked(T.giants.list[GIANTS[i - 1].id].name), art: 'cloud' }); return; }
                    markPlayed('catcher');
                    setGiant({ id: g.id, n: 1 });
                  }}
                >
                  <GiantIcon g={g} happy={won > 0} />
                  <b>{open ? n.name : '???'}</b>
                  {won ? <StarRow value={c.giants![g.id].best} size={16} /> : <small>{open ? n.mood : <IconLock size={14} />}</small>}
                </button>
              );
            })}
          </div>
        </section>

        <button className="sc-mode journey" onClick={() => { sfx('start'); start('journey'); }}>
          <span className="sc-mode-art"><StormCloudBoss mood={c.journey?.wins ? 0 : 5} size={92} /></span>
          <span>
            <b>{T.sky.name} ▸</b>
            <small>{T.sky.desc}</small>
            {!!c.journey?.plays && <small className="sc-mode-best">{T.sky.record(c.journey.best, c.journey.wins)}</small>}
          </span>
        </button>
        <button className="sc-mode classic" onClick={() => { sfx('start'); start('classic'); }}>
          <span className="sc-mode-art"><ArtIcon id="star" size={56} /></span>
          <span>
            <b>{T.sky.classic} ▸</b>
            <small>{T.sky.classicDesc}</small>
            <small className="sc-mode-best">{t.explore.best}: {c.best} · {T.caughtTotal}: {c.totalCaught}</small>
          </span>
        </button>

        <CatcherStudio />

        <div className="sc-legend card">
          {[['star', '+1'], ['starRainbow', '+5'], ['starMoon', '+3'], ['starHeart', '+♥'], ['stormCloud', '−♥']].map(([k, v]) => (
            <span key={k}><ArtIcon id={k} size={32} /><small>{v}</small></span>
          ))}
        </div>
        <div className="sc-legend card powers">
          <b className="sc-legend-title">{T.powersTitle}</b>
          {POWERS.map((k) => (
            <span key={k}><ArtIcon id={POWER_ART[k]} size={30} /><small>{T.powers[k]}</small></span>
          ))}
          <p className="muted-text small">{T.powersHint}</p>
        </div>
      </div>
    </div>
  );
}
