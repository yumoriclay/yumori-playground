import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { MESSAGES } from '../data/messages';
import { ArtIcon } from '../assets/art/art';
import Yumori from '../components/Yumori';
import { IconHeart, IconShare } from '../components/Icons';
import { getQuery, navigate } from '../hooks/useHashRoute';
import CardStudio from '../post/CardStudio';
import CardBoxView from '../post/CardBoxView';
import Keepsakes from '../post/Keepsakes';
import { newStamps } from '../post/stampRules';
import { stampName } from '../post/stamps';
import { useNotes, waiting } from '../post/notes';
import Mailbox, { LetterModal, SenderFace } from '../post/Mailbox';
import MoodCorner from '../post/MoodCorner';
import { SENDERS, letterOf } from '../post/letters';
import { startCard } from '../post/card';
import '../post/post.css';

type Tab = 'all' | 'fav' | 'mail';
type Desk = 'letters' | 'send' | 'box' | 'keep';
const DESKS: Desk[] = ['letters', 'send', 'box', 'keep'];

export default function Messages() {
  const { t, lang, progress, update, sfx, pushToast } = useApp();
  const [current, setCurrent] = useState<number | null>(null);
  const [opening, setOpening] = useState(false);
  const [tab, setTab] = useState<Tab>('all');
  const { seen, favorites } = progress.messages;
  const [desk, setDesk] = useState<Desk>(() => { const q = getQuery('tab') as Desk; return DESKS.includes(q) ? q : 'letters'; });
  useEffect(() => {
    const on = () => { if (window.location.hash.startsWith('#/messages')) { const q = getQuery('tab') as Desk; setDesk(DESKS.includes(q) ? q : 'letters'); } };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const ready = waiting(useNotes()).length;
  // stamps go into the album here, one notice for all of them
  const told = useRef<string[]>([]);
  useEffect(() => {
    const fresh = newStamps(progress).filter((d) => !told.current.includes(d.id));
    if (!fresh.length) return;
    told.current.push(...fresh.map((d) => d.id));
    const show = fresh.filter((d) => d.group !== 'basic');
    update((p) => ({ ...p, messages: { ...p.messages, stamps: [...new Set([...(p.messages.stamps ?? []), ...fresh.map((d) => d.id)])] } }));
    if (show.length) pushToast({ kind: 'info', text: t.post.stampNew(show.length), sub: show.map((d) => stampName(d, lang)).join(', '), art: 'letter' });
  }, [progress]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (d: Desk) => navigate(d === 'letters' ? '/messages' : `/messages?tab=${d}`, true);
  /** one of Yumori's letters becomes the words on a card */
  const asCard = (text: string) => {
    sfx('rustle');
    startCard({ msg: text });
    go('send');
    window.scrollTo({ top: 0 });
  };

  const pick = () => {
    const unseen = MESSAGES.map((_, i) => i).filter((i) => !seen.includes(i) && i !== current);
    const pool = unseen.length ? unseen : MESSAGES.map((_, i) => i).filter((i) => i !== current);
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const open = () => {
    if (opening) return;
    setOpening(true);
    sfx('open');
    const idx = pick();
    window.setTimeout(() => {
      setCurrent(idx);
      setOpening(false);
      sfx('sparkle');
      update((p) =>
        p.messages.seen.includes(idx) ? p : { ...p, messages: { ...p.messages, seen: [...p.messages.seen, idx] } },
      );
    }, 650);
  };

  const toggleFav = (i: number) => {
    sfx('pop');
    update((p) => {
      const f = p.messages.favorites;
      return { ...p, messages: { ...p.messages, favorites: f.includes(i) ? f.filter((x) => x !== i) : [...f, i] } };
    });
  };

  const share = async (i: number) => {
    const text = `“${MESSAGES[i][lang]}” ${t.messages.from} ✿ ${t.appName}`;
    try {
      if (navigator.share) {
        await navigator.share({ text, title: t.appName });
        return;
      }
      await navigator.clipboard.writeText(text);
      pushToast({ kind: 'info', text: t.messages.copied });
    } catch {
      /* user cancelled */
    }
  };

  const [again, setAgain] = useState<number | null>(null);
  const old = Object.keys(progress.messages.mail?.read ?? {}).map(Number).filter((n) => n >= 0).sort((a, b) => b - a).slice(0, 60);
  const list = (tab === 'fav' ? favorites : seen).slice().reverse();

  return (
    <div className="page">
      <header className="page-head">
        <ArtIcon id="heart" size={60} />
        <div>
          <h1>{t.post.title}</h1>
          <p>{t.post.subtitle}</p>
        </div>
      </header>

      <div className="tabs post-top four" role="tablist" aria-label={t.post.title}>
        {DESKS.map((d) => <button key={d} role="tab" aria-selected={desk === d} className={desk === d ? 'on' : ''} onClick={() => { sfx('switch'); go(d); }}>{d === 'letters' ? t.post.letters : d === 'send' ? t.post.cards : d === 'box' ? t.post.box : t.post.keepTab}{d === 'keep' && ready > 0 && <i className="nav-dot" />}</button>)}
      </div>
      {desk === 'send' && <CardStudio />}
      {desk === 'box' && <CardBoxView onMake={() => go('send')} />}
      {desk === 'keep' && <Keepsakes onStamp={(id) => { sfx('snap'); startCard({ stamp: id }); go('send'); window.scrollTo({ top: 0 }); }} />}
      {desk === 'letters' && <>
      <Mailbox />
      <MoodCorner onCard={asCard} />
      <section className="letter-stage">
        <AnimatePresence mode="wait">
          {current === null ? (
            <motion.button
              key="envelope"
              className="envelope"
              onClick={open}
              aria-label={t.messages.open}
              initial={{ scale: 0.8, opacity: 0 }}
              animate={opening ? { scale: [1, 1.08, 0.9], rotate: [0, -6, 6, 0], opacity: 1 } : { scale: 1, opacity: 1, y: [0, -6, 0] }}
              exit={{ scale: 0.6, opacity: 0, y: 30 }}
              transition={opening ? { duration: 0.6 } : { y: { repeat: Infinity, duration: 2.4 }, default: { type: 'spring' } }}
            >
              <svg viewBox="0 0 200 140" width="220" aria-hidden="true">
                <rect x="10" y="20" width="180" height="110" rx="14" fill="#fff6e9" stroke="#6b4a5a" strokeWidth="4" />
                <motion.path
                  d="M12 26 L100 86 L188 26"
                  fill="#ffe0ec"
                  stroke="#6b4a5a"
                  strokeWidth="4"
                  strokeLinejoin="round"
                  animate={opening ? { d: 'M12 26 L100 -30 L188 26' } : {}}
                  transition={{ duration: 0.45 }}
                />
                <path d="M12 128 L80 76 M188 128 L120 76" stroke="#6b4a5a" strokeWidth="3" opacity="0.4" />
                <path d="M100 98 C 80 84 86 66 100 78 C 114 66 120 84 100 98Z" fill="#ff8fa8" stroke="#6b4a5a" strokeWidth="3" />
              </svg>
              <span className="envelope-label">{t.messages.tapEnvelope}</span>
            </motion.button>
          ) : (
            <motion.article
              key={`m${current}`}
              className="letter"
              initial={{ y: 60, opacity: 0, rotate: -3 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              exit={{ y: -40, opacity: 0, rotate: 3 }}
              transition={{ type: 'spring', stiffness: 220, damping: 20 }}
            >
              <div className="letter-art">
                <ArtIcon id={MESSAGES[current].art} size={64} />
              </div>
              <p className="letter-text">{MESSAGES[current][lang]}</p>
              <p className="letter-from">{t.messages.from}</p>
              <button className="link-btn" onClick={() => asCard(MESSAGES[current][lang])}>💌 {t.post.asCard} ▸</button>
              <div className="letter-actions">
                <button className={`icon-btn ${favorites.includes(current) ? 'fav' : ''}`} onClick={() => toggleFav(current)} aria-pressed={favorites.includes(current)} aria-label={t.messages.favorites}>
                  <IconHeart size={22} filled={favorites.includes(current)} />
                </button>
                <button className="icon-btn" onClick={() => share(current)} aria-label={t.messages.share}>
                  <IconShare size={22} />
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setCurrent(null);
                    window.setTimeout(open, 250);
                  }}
                >
                  {t.messages.another}
                </button>
              </div>
            </motion.article>
          )}
        </AnimatePresence>
        <div className="letter-yumori">
          <Yumori expression={current !== null ? 'happy' : opening ? 'surprised' : 'idle'} size={84} />
        </div>
      </section>

      <p className="muted-text center">{t.messages.discovered(seen.length, MESSAGES.length)}</p>
      <div className="progress-bar" aria-hidden="true">
        <motion.span animate={{ width: `${(seen.length / MESSAGES.length) * 100}%` }} />
      </div>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'all'} className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>
          {t.messages.all} ({seen.length})
        </button>
        <button role="tab" aria-selected={tab === 'fav'} className={tab === 'fav' ? 'on' : ''} onClick={() => setTab('fav')}>
          ♥ {t.messages.favorites} ({favorites.length})
        </button>
        <button role="tab" aria-selected={tab === 'mail'} className={tab === 'mail' ? 'on' : ''} onClick={() => setTab('mail')}>
          {t.post.friends} ({old.length})
        </button>
      </div>

      <LetterModal n={again} onClose={() => setAgain(null)} />
      {tab === 'mail' ? (old.length ? (
        <ul className="message-list mail-list">
          {old.map((n) => { const l = letterOf(n); return <li key={n}><button type="button" onClick={() => { sfx('open'); setAgain(n); }}><SenderFace id={l.from} size={38} /><span><b style={{ color: SENDERS[l.from].ink }}>{SENDERS[l.from].name}</b><small>{l.text[lang]}</small></span></button></li>; })}
        </ul>
      ) : <div className="empty-state"><Yumori expression="curious" size={80} /><p>{t.post.friendsEmpty}</p></div>) : list.length === 0 ? (
        <div className="empty-state">
          <Yumori expression="sleepy" size={80} />
          <p>{tab === 'fav' ? t.messages.emptyFav : t.messages.emptyAll}</p>
        </div>
      ) : (
        <ul className="message-list">
          <AnimatePresence initial={false}>
            {list.map((i) => (
              <motion.li key={i} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }}>
                <ArtIcon id={MESSAGES[i].art} size={36} />
                <p>{MESSAGES[i][lang]}</p>
                <button className={`icon-btn sm ghost ${favorites.includes(i) ? 'fav' : ''}`} onClick={() => toggleFav(i)} aria-pressed={favorites.includes(i)} aria-label={t.messages.favorites}>
                  <IconHeart size={18} filled={favorites.includes(i)} />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      </>}
    </div>
  );
}
