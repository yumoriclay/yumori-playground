import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import Modal from '../components/Modal';
import Yumori from '../components/Yumori';
import { ArtIcon } from '../assets/art/art';
import Breathing from './Breathing';
import { MOODS, MOOD_LETTERS, type Mood } from './letters';

/** the last letter per feeling, only while the app is open: feelings are never saved */
const last: Partial<Record<Mood, number[]>> = {};
function pick(mood: Mood) {
  const all = MOOD_LETTERS[mood].map((_, i) => i);
  let used = last[mood] ?? [];
  if (used.length >= all.length) used = used.slice(-1);
  const pool = all.filter((i) => !used.includes(i));
  const i = pool[Math.floor(Math.random() * pool.length)];
  last[mood] = [...used, i];
  return i;
}

export default function MoodCorner({ onCard }: { onCard: (text: string) => void }) {
  const { t, lang, sfx, voice } = useApp();
  const P = t.post;
  const [now, setNow] = useState<{ mood: Mood; i: number } | null>(null);
  const [breathe, setBreathe] = useState(false);
  const def = MOODS.find((x) => x.id === now?.mood);
  const choose = (mood: Mood) => {
    sfx('rustle');
    window.setTimeout(() => voice(mood === 'happy' || mood === 'excited' ? 'happy' : 'hum'), 300);
    setNow({ mood, i: pick(mood) });
  };
  return (
    <section className="mood card">
      <h2>{P.moodAsk}</h2>
      <div className="mood-row">
        {MOODS.map((x) => <button key={x.id} type="button" onClick={() => choose(x.id)}><span style={{ background: x.bg }}><Yumori expression={x.face} size={46} alive={false} /></span><small>{P.moods[x.id]}</small></button>)}
      </div>
      <button type="button" className="link-btn" onClick={() => { sfx('tap'); setBreathe(true); }}><ArtIcon id="cloud" size={22} /> {P.breathe} ▸</button>
      {createPortal(<>
        <Modal open={!!now} onClose={() => setNow(null)} labelledBy="mood-title" className="mood-reply">
          {now && def && <>
            <div className="mood-yumori" style={{ background: def.bg }}><Yumori expression={def.reply} size={128} /></div>
            <h2 id="mood-title" className="modal-title">{P.moodTitle[now.mood]}</h2>
            <motion.p key={now.i} className="mail-text" initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{MOOD_LETTERS[now.mood][now.i][lang]}</motion.p>
            {def.breathe && <button type="button" className="btn btn-primary" onClick={() => { sfx('tap'); setNow(null); setBreathe(true); }}><ArtIcon id="cloud" size={24} /> {P.breathe}</button>}
            <div className="modal-actions">
              <button type="button" className="btn btn-soft" onClick={() => { sfx('rustle'); setNow({ mood: now.mood, i: pick(now.mood) }); }}>{t.messages.another}</button>
              <button type="button" className={`btn ${def.breathe ? 'btn-soft' : 'btn-primary'}`} onClick={() => { sfx('tap'); setNow(null); }}>{P.thanks}</button>
            </div>
            <button type="button" className="link-btn" onClick={() => { const text = MOOD_LETTERS[now.mood][now.i][lang]; setNow(null); onCard(text); }}>💌 {P.asCard} ▸</button>
            <p className="post-note">{P.moodPrivate}</p>
          </>}
        </Modal>
        {breathe && <Breathing onClose={() => setBreathe(false)} />}
      </>, document.body)}
    </section>
  );
}
