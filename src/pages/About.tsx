import { useState } from 'react';
import SoundMixer from '../components/SoundMixer';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Yumori from '../components/Yumori';
import { ArtIcon } from '../assets/art/art';
import { UpdateCard } from '../components/UpdateBar';
import { InstallCard } from '../components/Install';
import { ConfirmModal } from '../components/Modal';
import { IconGlobe } from '../components/Icons';
import { LANGS, dictionaries } from '../translations';

export default function About() {
  const { t, lang, setLang, resetProgress, pushToast, sfx } = useApp();
  const [confirm, setConfirm] = useState(false);
  const [pose, setPose] = useState(0);
  const poses = ['wink', 'happy', 'cozy', 'sparkle'] as const;

  return (
    <div className="page about">
      <section className="about-hero">
        <motion.button
          className="yumori-btn"
          onClick={() => { setPose((p) => (p + 1) % poses.length); sfx('boing'); }}
          whileTap={{ scale: 0.9 }}
          aria-label="Yumori"
        >
          <Yumori expression={poses[pose]} size={140} wave />
        </motion.button>
        <h1>{t.about.title}</h1>
        <p className="brand-line">{t.brand} · {t.world}</p>
      </section>

      <section className="card story">
        <h2 className="card-title"><ArtIcon id="mushroom" size={30} /> {t.about.storyTitle}</h2>
        <p>{t.about.story}</p>
        <p>{t.about.story2}</p>
        <div className="favs-row">
          {['strawberry', 'teacup', 'moon', 'star'].map((a, i) => (
            <motion.span key={a} animate={{ y: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 2.4, delay: i * 0.3 }}>
              <ArtIcon id={a} size={42} />
            </motion.span>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="card-title"><ArtIcon id="heart" size={28} /> {t.about.brandTitle}</h2>
        <p>{t.about.brand}</p>
        <p className="tagline-quote">“{t.tagline}”</p>
      </section>

      <section className="card settings-card">
        <h2 className="card-title">{t.common.settings}</h2>
        <div className="setting-row">
          <span className="setting-label"><IconGlobe size={22} />{t.settings.language}</span>
          <div className="segmented" role="radiogroup" aria-label={t.settings.language}>
            {LANGS.map((l) => (
              <button key={l} role="radio" aria-checked={lang === l} className={lang === l ? 'on' : ''} onClick={() => { setLang(l); sfx('switch'); }}>
                {dictionaries[l].langName}
              </button>
            ))}
          </div>
        </div>
      </section>

      <SoundMixer />

      <InstallCard />

      <UpdateCard />

      <section className="card">
        <h2 className="card-title"><ArtIcon id="clover" size={28} /> {t.about.privacyTitle}</h2>
        <p>{t.about.privacy}</p>
      </section>

      <section className="card danger-zone">
        <h2 className="card-title">{t.about.resetTitle}</h2>
        <p>{t.about.resetBody}</p>
        <button className="btn btn-danger-soft" onClick={() => setConfirm(true)}>{t.about.resetButton}</button>
      </section>

      <footer className="about-footer">
        <p>{t.about.credits}</p>
        <p>© {new Date().getFullYear()} {t.brand} · {t.about.version} 2.2</p>
      </footer>

      <ConfirmModal
        open={confirm}
        danger
        title={t.about.resetConfirm}
        body={t.about.resetConfirmBody}
        confirmLabel={t.about.resetButton}
        cancelLabel={t.common.cancel}
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          resetProgress();
          setConfirm(false);
          pushToast({ kind: 'info', text: t.about.resetDone, art: 'sparkle' });
        }}
      />
    </div>
  );
}
