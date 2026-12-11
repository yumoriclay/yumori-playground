import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { useInstall } from '../hooks/useInstall';
import Modal from './Modal';
import { IconIosShare, IconPhone, IconClose } from './Icons';
import Yumori from './Yumori';

export function IosGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useApp();
  return (
    <Modal open={open} onClose={onClose} labelledBy="ios-title">
      <Yumori expression="happy" size={90} />
      <h2 id="ios-title" className="modal-title">{t.about.iosTitle}</h2>
      <ol className="ios-steps">
        {t.about.iosSteps.map((s, i) => (
          <li key={i}>
            <span className="step-num">{i + 1}</span>
            <span>
              {s}
              {i === 1 && <IconIosShare size={20} className="inline-icon" />}
            </span>
          </li>
        ))}
      </ol>
      <div className="modal-actions">
        <button className="btn btn-primary" onClick={onClose}>{t.common.done}</button>
      </div>
    </Modal>
  );
}

/** Small, optional, dismissible banner. Never blocks play. */
export function InstallBanner() {
  const { t, settings, dismissInstall, sfx } = useApp();
  const inst = useInstall();
  const [guide, setGuide] = useState(false);
  const recentlyDismissed = Date.now() - settings.installDismissed < 1000 * 60 * 60 * 24 * 14;
  const show = !inst.standalone && !recentlyDismissed && (inst.canPrompt || inst.ios);
  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.div className="install-banner" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0, marginBottom: 0 }}>
            <IconPhone size={26} />
            <div className="install-text">
              <strong>{t.install.bannerTitle}</strong>
              <span>{t.install.bannerBody}</span>
            </div>
            <button
              className="btn btn-small btn-primary"
              onClick={async () => {
                sfx('tap');
                if (inst.canPrompt) await inst.prompt();
                else setGuide(true);
              }}
            >
              {inst.canPrompt ? t.install.add : t.install.how}
            </button>
            <button className="icon-btn sm ghost" aria-label={t.install.dismiss} onClick={dismissInstall}>
              <IconClose size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <IosGuide open={guide} onClose={() => setGuide(false)} />
    </>
  );
}

export function InstallCard() {
  const { t, sfx } = useApp();
  const inst = useInstall();
  const [guide, setGuide] = useState(false);
  return (
    <section className="card">
      <h2 className="card-title"><IconPhone size={22} /> {t.about.installTitle}</h2>
      {inst.standalone ? (
        <p>{t.about.installed}</p>
      ) : (
        <>
          <p>{t.about.installBody}</p>
          {inst.canPrompt ? (
            <button className="btn btn-primary" onClick={async () => { sfx('tap'); await inst.prompt(); }}>{t.about.installButton}</button>
          ) : inst.ios ? (
            <button className="btn btn-primary" onClick={() => { sfx('tap'); setGuide(true); }}>{t.about.iosTitle}</button>
          ) : (
            <p className="muted-text">{t.about.otherInstall}</p>
          )}
          {!inst.ios && (
            <button className="link-btn" onClick={() => setGuide(true)}>iPhone / iPad?</button>
          )}
        </>
      )}
      <IosGuide open={guide} onClose={() => setGuide(false)} />
    </section>
  );
}
