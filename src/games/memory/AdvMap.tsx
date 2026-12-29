import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import Modal from '../../components/Modal';
import Yumori from '../../components/Yumori';
import { ArtIcon } from '../../assets/art/art';
import { IconLock } from '../../components/Icons';
import { BackThumb } from './CardStudio';
import { CHAPTERS, FRIENDS, STAGES, type Rule, type Stage } from './advLogic';

export const RULE_ART: Record<Rule, string> = { wind: 'cloud', pairs: 'honey', shadow: 'moon', ice: 'snowflake', triple: 'clover' };
const DECOR: Record<string, string[]> = { meadow: ['tulip', 'treeRound', 'butterfly'], shadow: ['starMoon', 'cloud', 'starHeart'], snow: ['pine', 'snowflake', 'pine'], party: ['balloon', 'cupcake', 'starRainbow'] };
/** the five stops of a chapter, zigzag, in a 340 × 250 picture */
const STOPS: [number, number][] = [[52, 62], [136, 42], [222, 74], [150, 150], [262, 184]];

export default function AdvMap({ onPick, onBack }: { onPick: (s: Stage) => void; onBack: () => void }) {
  const { t, progress, sfx, pushToast } = useApp();
  const T = t.memory.adv;
  const got = progress.memory.adv ?? {};
  const next = STAGES.find((s) => !got[s.n])?.n ?? 0;
  const [look, setLook] = useState<Stage | null>(null);
  const here = useRef<HTMLButtonElement>(null);
  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }); }, []);
  const total = Object.values(got).reduce((a, b) => a + b, 0);
  return (
    <div className="game-screen">
      <GameHeader title={T.title} onBack={onBack}>
        <span className="stat"><small>★</small><b>{total}/{STAGES.length * 3}</b></span>
      </GameHeader>
      <div className="adv-map">
        {CHAPTERS.map((c, ci) => (
          <section key={c} className={`adv-land ${c}`} aria-label={T.chapters[c]}>
            <h2>{T.chapters[c]}</h2>
            <div className="adv-field">
              <svg viewBox="0 0 340 250" aria-hidden="true">
                <path className="adv-path" d="M52 62 C80 40 105 30 136 42 S200 52 222 74 S190 128 150 150 S200 196 262 184" />
              </svg>
              {DECOR[c].map((a, i) => <span key={i} className="adv-decor" style={{ left: `${[4, 80, 22][i]}%`, top: `${[50, 4, 70][i]}%` }}><ArtIcon id={a} size={[52, 44, 46][i]} /></span>)}
              {STOPS.map(([x, y], i) => {
                const s = STAGES[ci * 5 + i];
                const stars = got[s.n];
                const open = !!stars || s.n === next;
                return (
                  <button key={s.n} ref={s.n === next ? here : undefined} data-stage={s.n} className={`adv-stop ${stars ? 'done' : open ? 'now' : 'locked'} ${i === 4 ? 'big' : ''}`} style={{ left: `${(x / 340) * 100}%`, top: `${(y / 250) * 100}%` }}
                    aria-label={`${T.stage(s.n)}${stars ? `, ${stars}/3 ★` : open ? '' : `, ${T.lockedLabel}`}`}
                    onClick={() => { if (open) { sfx('pop'); setLook(s); } else { sfx('wrong'); pushToast({ kind: 'info', text: T.locked(s.n - 1), art: 'key' }); } }}>
                    {open ? s.n : <IconLock size={16} />}
                    {stars ? <span className="adv-stars" aria-hidden="true">{[1, 2, 3].map((k) => <i key={k} className={k <= stars ? 'on' : ''}>★</i>)}</span> : null}
                    {s.n === next && <motion.span className="adv-me" animate={{ y: [0, -5, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}><Yumori expression="happy" size={50} /></motion.span>}
                  </button>
                );
              })}
              <span className="adv-prize"><BackThumb id={`adv-${c}`} size={34} /><small>{got[ci * 5 + 5] ? '✓' : T.prize}</small></span>
            </div>
          </section>
        ))}
        {!next && <p className="adv-all">{T.allDone}</p>}
      </div>

      <Modal open={!!look} onClose={() => setLook(null)} labelledBy="adv-title">
        {look && (
          <div className="adv-intro">
            <h2 id="adv-title" className="modal-title">{T.stage(look.n)}{look.n % 5 === 0 ? ` · ${T.special}` : ''}</h2>
            <ul>
              {look.rules.map((r) => <li key={r}><ArtIcon id={RULE_ART[r]} size={40} /><span><b>{T.rules[r].name}</b><small>{T.rules[r].desc}</small></span></li>)}
            </ul>
            {look.rules.includes('pairs') && <div className="adv-friends" aria-label={T.friends}>{FRIENDS.map(([a, b]) => <span key={a}><ArtIcon id={a} size={26} /><ArtIcon id={b} size={26} /></span>)}</div>}
            <p className="modal-body">{T.goal(look.par[0])}</p>
            <div className="modal-actions">
              <button className="btn btn-soft" onClick={() => setLook(null)}>{t.common.cancel}</button>
              <button className="btn btn-primary" onClick={() => onPick(look)}>{T.start}</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
