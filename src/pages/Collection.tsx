import { useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { BADGES, type BadgeDef } from '../data/badges';
import { ArtIcon } from '../assets/art/art';
import Yumori, { ALL_EXPRESSIONS } from '../components/Yumori';
import { IconLock, IconStar } from '../components/Icons';
import Modal from '../components/Modal';
import { MESSAGES } from '../data/messages';

export default function Collection() {
  const { t, lang, progress, sfx } = useApp();
  const [open, setOpen] = useState<BadgeDef | null>(null);
  const unlocked = BADGES.filter((b) => progress.badges[b.id]).length;
  const fmt = (ts: number) => new Date(ts).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="page">
      <header className="page-head">
        <ArtIcon id="star" size={64} />
        <div>
          <h1>{t.collection.title}</h1>
          <p>{t.collection.subtitle}</p>
        </div>
      </header>

      <section className="treasure card">
        <div className="treasure-star">
          <motion.span animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }}>
            <IconStar size={54} />
          </motion.span>
          <div>
            <b className="big-num">{progress.totalStarsEarned}</b>
            <small>{t.collection.totalStars}</small>
          </div>
        </div>
        <div className="mini-stats">
          <span><b>{unlocked}</b>/{BADGES.length} {t.home.badges}</span>
          <span><b>{progress.messages.seen.length}</b>/{MESSAGES.length} {t.collection.messages}</span>
          <span><b>{progress.garden.gardens.length}</b> {t.collection.gardens}</span>
        </div>
        <div className="progress-bar" aria-hidden="true">
          <motion.span initial={{ width: 0 }} animate={{ width: `${(unlocked / BADGES.length) * 100}%` }} transition={{ duration: 1, ease: 'easeOut' }} />
        </div>
        <p className="muted-text center">{t.collection.badgesUnlocked(unlocked, BADGES.length)}</p>
      </section>

      <div className="badge-grid">
        {BADGES.map((b, i) => {
          const got = !!progress.badges[b.id];
          return (
            <motion.button
              key={b.id}
              className={`badge ${got ? 'got' : 'locked'}`}
              style={got ? { background: `radial-gradient(circle at 50% 35%, #fff, ${b.color})` } : undefined}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03, type: 'spring', stiffness: 300, damping: 20 }}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                sfx(got ? 'sparkle' : 'tap');
                setOpen(b);
              }}
              aria-label={`${t.badges[b.id].name}${got ? '' : ` — ${t.collection.locked}`}`}
            >
              <span className="badge-art">
                <ArtIcon id={b.art} size={50} />
                {!got && <span className="badge-lock"><IconLock size={18} /></span>}
              </span>
              <span className="badge-name">{t.badges[b.id].name}</span>
            </motion.button>
          );
        })}
      </div>

      <section className="card">
        <h2 className="card-title">{t.collection.expressions} <small>({progress.feed.expressions.length}/{ALL_EXPRESSIONS.length})</small></h2>
        <div className="expr-strip">
          {ALL_EXPRESSIONS.map((e) => {
            const got = progress.feed.expressions.includes(e);
            return (
              <div key={e} className={`expr-cell ${got ? '' : 'locked'}`} title={got ? t.feed.expressions[e] : '?'}>
                <Yumori expression={got ? e : 'idle'} size={48} alive={false} />
                <small>{got ? t.feed.expressions[e] : '?'}</small>
              </div>
            );
          })}
        </div>
      </section>

      <Modal open={!!open} onClose={() => setOpen(null)} labelledBy="badge-title">
        {open && (
          <div className="badge-detail">
            <motion.div
              className={`badge-big ${progress.badges[open.id] ? 'got' : 'locked'}`}
              style={progress.badges[open.id] ? { background: `radial-gradient(circle at 50% 35%, #fff, ${open.color})` } : undefined}
              initial={{ rotateY: 180 }}
              animate={{ rotateY: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 14 }}
            >
              <ArtIcon id={open.art} size={90} />
            </motion.div>
            <h2 id="badge-title" className="modal-title">{t.badges[open.id].name}</h2>
            <p className="modal-body">
              {progress.badges[open.id] ? t.collection.unlockedOn(fmt(progress.badges[open.id])) : `${t.collection.howTo}:`}
            </p>
            <p className="badge-desc">{t.badges[open.id].desc}</p>
            <div className="modal-actions">
              <button className="btn btn-primary" onClick={() => setOpen(null)}>{t.common.close}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
