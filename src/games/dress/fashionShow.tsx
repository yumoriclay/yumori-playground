import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Yumori from '../../components/Yumori';
import Celebration from '../../components/Celebration';
import { ArtIcon } from '../../assets/art/art';
import { OutfitLayers, SLOTS } from './outfit';
import { matchingDye } from './dye';
import { todayKey } from '../../services/progress';

/** Daily fashion-show themes: items that fit the theme, and the backdrops that suit it. */
export const THEMES = [
  { id: 'garden', items: ['flowerCrown', 'sakuraPin', 'flowerLei', 'leafSkirt', 'tulipHand', 'butterflyFriend', 'sakuraBranch'], bgs: ['meadow', 'sakura'] },
  { id: 'party', items: ['partyHat', 'heartGlasses', 'bowtie', 'tutu', 'lollipop', 'balloon', 'bellCollar'], bgs: ['stage'] },
  { id: 'cozy', items: ['beret', 'roundGlasses', 'scarf', 'cozyScarf', 'snowHat', 'teddyHand', 'catEars'], bgs: ['night', 'bakery'] },
  { id: 'sweets', items: ['strawberryHat', 'heartCheeks', 'apron', 'lollipop', 'chefHat', 'clayApron', 'bow'], bgs: ['bakery'] },
  { id: 'starry', items: ['starClip', 'starStickers', 'starBelt', 'starWand', 'cape', 'starCape', 'wizardHat', 'wings'], bgs: ['night', 'stage'] },
  { id: 'royal', items: ['crown', 'royalTiara', 'bowtie', 'cape', 'tutu', 'starWand', 'bow'], bgs: ['stage', 'sakura'] },
] as const;
export type ThemeId = (typeof THEMES)[number]['id'];

export const themeForDay = (day = todayKey()) => THEMES[[...day].reduce((a, c) => (a * 13 + c.charCodeAt(0)) >>> 0, 5) % THEMES.length];

/** three judges: style (how complete the look is), theme (matching pieces), stage (backdrop) */
export function judge(outfit: Record<string, string | null>, theme: (typeof THEMES)[number]) {
  const worn = SLOTS.filter((s) => outfit[s]).length;
  const hits = SLOTS.filter((s) => outfit[s] && (theme.items as readonly string[]).includes(outfit[s]!)).length;
  const bgOk = (theme.bgs as readonly string[]).includes(outfit.bg ?? 'meadow');
  // three pieces in the same dye count as a matching set: one extra heart for style
  const match = matchingDye(outfit, SLOTS);
  const style = Math.max(1, Math.min(5, Math.round(1 + (worn * 4) / 6) + (match ? 1 : 0)));
  const themeScore = Math.max(1, Math.min(5, 1 + Math.round(hits * 1.4)));
  const stage = Math.min(5, (bgOk ? 4 : 2) + (hits >= 2 ? 1 : 0));
  return { scores: [style, themeScore, stage], total: style + themeScore + stage, hits, worn, bgOk, match };
}
export const SHOW_GOAL = 12;

const JUDGES = [
  { art: 'bunny', key: 'style' },
  { art: 'bear', key: 'theme' },
  { art: 'frog', key: 'stage' },
] as const;

export default function FashionShow({
  outfit, bg, onClose,
}: {
  outfit: Record<string, string | null>;
  bg: string;
  onClose: () => void;
}) {
  const { t, sfx, voice, update, claimReward, pushToast } = useApp();
  const theme = themeForDay();
  const result = useRef(judge(outfit, theme)).current;
  const [step, setStep] = useState(0); // 0 walk-in, 1..3 judges, 4 result
  const [rewarded, setRewarded] = useState(false);
  const win = result.total >= SHOW_GOAL;

  useEffect(() => {
    sfx('start');
    const timers = [
      window.setTimeout(() => { setStep(1); sfx('pop'); }, 1500),
      window.setTimeout(() => { setStep(2); sfx('pop'); }, 2200),
      window.setTimeout(() => { setStep(3); sfx('pop'); }, 2900),
      window.setTimeout(() => {
        setStep(4);
        sfx(win ? 'tada' : 'happy');
        voice(win ? 'excited' : 'happy');
        const day = todayKey();
        update((p) => ({
          ...p,
          dress: {
            ...p.dress,
            shows: (p.dress.shows ?? 0) + 1,
            showBest: Math.max(p.dress.showBest ?? 0, result.total),
            showWins: (p.dress.showWins ?? 0) + (win && !p.claimed?.[`dressShow:${day}`] ? 1 : 0),
          },
        }));
        if (win && claimReward(`dressShow:${day}`, 2)) {
          setRewarded(true);
          pushToast({ kind: 'stars', text: t.dress.showStar, sub: t.common.starsEarned(2), art: 'ribbon' });
        }
      }, 3700),
    ];
    return () => timers.forEach((x) => window.clearTimeout(x));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fashion-show" role="dialog" aria-modal="true" aria-label={t.dress.showTitle}>
      <div className="fs-stage" style={{ background: bg }}>
        <div className="fs-lights" aria-hidden="true"><i /><i /><i /></div>
        {step === 4 && win && <Celebration count={30} />}
        <h2 className="fs-theme">✨ {t.dress.themes[theme.id].name}</h2>
        <motion.div
          className="fs-model"
          initial={{ x: '-120%', y: 0 }}
          animate={{ x: 0, y: [0, -14, 0, -14, 0, -10, 0] }}
          transition={{ x: { duration: 1.3, ease: 'easeOut' }, y: { duration: 1.3 } }}
        >
          <Yumori expression={step === 4 ? (win ? 'sparkle' : 'giggle') : step > 0 ? 'wink' : 'happy'} size={170} alive={false} {...OutfitLayers(outfit)} />
        </motion.div>
        <div className="fs-runway" aria-hidden="true" />
      </div>

      <div className="fs-judges">
        {JUDGES.map((j, i) => (
          <div key={j.key} className="fs-judge">
            <ArtIcon id={j.art} size={52} />
            <AnimatePresence>
              {step > i && (
                <motion.div className="fs-card" initial={{ rotateX: 90, y: 10 }} animate={{ rotateX: 0, y: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }}>
                  <b>{'♥'.repeat(result.scores[i])}<span>{'♥'.repeat(5 - result.scores[i])}</span></b>
                  <small>{t.dress.judgeNames[j.key]}</small>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {step === 4 && (
          <motion.div className="fs-result card" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <h3>{win ? t.dress.showWin : t.dress.showTry}</h3>
            <p className="fs-total">{t.dress.showScore(result.total)}</p>
            {result.match && <p className="fs-match">{t.dress.matchSet(t.dress.dyes[result.match])}</p>}
            {rewarded && <p className="fs-reward">+2 ★</p>}
            {!win && <p className="muted-text">{t.dress.showTips(result.hits, result.bgOk)}</p>}
            <button className="btn btn-primary" onClick={() => { sfx('tap'); onClose(); }}>{t.common.done}</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
