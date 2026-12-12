import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { audio } from '../services/audio';
import { ArtIcon } from '../assets/art/art';
import { IconMusic, IconSound } from './Icons';
import type { AudioCategory } from '../services/progress';

const ROWS: { cat: AudioCategory; icon: 'music' | 'sound' | string }[] = [
  { cat: 'music', icon: 'music' },
  { cat: 'character', icon: 'mushroom' },
  { cat: 'sfx', icon: 'sound' },
  { cat: 'ambient', icon: 'cloud' },
];

/** Four independent sound channels, each with a switch and a volume slider. */
export default function SoundMixer() {
  const { t, settings, setChannel, setVolume, resetAudio, sfx, voice, pushToast } = useApp();

  const preview = (cat: AudioCategory) => {
    if (cat === 'sfx') sfx('pop');
    else if (cat === 'character') voice('happy');
    else if (cat === 'ambient') audio.setAmbient('cozy');
  };

  return (
    <section className="card settings-card mixer" aria-labelledby="mixer-title">
      <h2 id="mixer-title" className="card-title"><IconSound size={24} /> {t.mixer.title}</h2>
      {ROWS.map(({ cat, icon }) => {
        const on = settings[cat];
        const vol = settings.volume[cat];
        const label = t.mixer[cat];
        return (
          <div key={cat} className={`mixer-row ${on ? '' : 'off'}`}>
            <div className="setting-row">
              <span className="setting-label">
                {icon === 'music' ? <IconMusic size={22} /> : icon === 'sound' ? <IconSound size={22} /> : <ArtIcon id={icon} size={24} />}
                {label}
              </span>
              <button
                role="switch"
                aria-checked={on}
                aria-label={label}
                className={`switch ${on ? 'on' : ''}`}
                onClick={() => {
                  setChannel(cat, !on);
                  if (!on) window.setTimeout(() => preview(cat), 60);
                }}
              >
                <motion.span layout className="knob" transition={{ type: 'spring', stiffness: 500, damping: 30 }} />
              </button>
            </div>
            <input
              type="range"
              className="volume"
              min={0}
              max={100}
              step={5}
              value={Math.round(vol * 100)}
              disabled={!on}
              aria-label={t.mixer.volume(label)}
              style={{ ['--v' as string]: `${vol * 100}%` }}
              onChange={(e) => setVolume(cat, Number(e.target.value) / 100)}
              onPointerUp={() => preview(cat)}
              onKeyUp={() => preview(cat)}
            />
          </div>
        );
      })}
      <p className="muted-text">{t.mixer.hint}</p>
      <button
        className="btn btn-soft btn-small"
        onClick={() => {
          resetAudio();
          pushToast({ kind: 'info', text: t.mixer.resetDone, art: 'musicNote' });
        }}
      >
        {t.mixer.reset}
      </button>
    </section>
  );
}
