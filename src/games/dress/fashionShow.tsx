import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import Yumori, { type Expression } from '../../components/Yumori';
import Celebration from '../../components/Celebration';
import { Art, ArtIcon } from '../../assets/art/art';
import { saveSvgPhoto } from '../../services/photo';
import { buzz } from '../../services/buzz';
import { sparkle, useModel } from './model';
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
export function judge(outfit: Record<string, string | null>, theme: (typeof THEMES)[number], posed = 0) {
  const worn = SLOTS.filter((s) => outfit[s]).length;
  const hits = SLOTS.filter((s) => outfit[s] && (theme.items as readonly string[]).includes(outfit[s]!)).length;
  const bgOk = (theme.bgs as readonly string[]).includes(outfit.bg ?? 'meadow');
  // three pieces in the same dye count as a matching set: one extra heart for style
  const match = matchingDye(outfit, SLOTS);
  const style = Math.max(1, Math.min(5, Math.round(1 + (worn * 4) / 6) + (match ? 1 : 0)));
  const themeScore = Math.max(1, Math.min(5, 1 + Math.round(hits * 1.4)));
  const stage = Math.min(5, (bgOk ? 4 : 2) + (hits >= 2 ? 1 : 0) + (posed >= 2 ? 1 : 0));
  return { scores: [style, themeScore, stage], total: style + themeScore + stage, hits, worn, bgOk, match };
}
export const SHOW_GOAL = 12;

const JUDGES = [
  { art: 'bunny', key: 'style' },
  { art: 'bear', key: 'theme' },
  { art: 'frog', key: 'stage' },
] as const;

/** the three moments the photographers wait for */
const SHOTS: { e: Expression; tilt: number; x: number }[] = [
  { e: 'wink', tilt: -9, x: -26 },
  { e: 'sparkle', tilt: 9, x: 26 },
  { e: 'love', tilt: -5, x: 0 },
];
const FIRST = 3.1, GAP = 1.55, RING = 1.05, CLOSE = 0.27;
const beatAt = (i: number) => FIRST + i * GAP;
const END = beatAt(2) + 1;

interface Backdrop { bg: string; art: string[] }

/** a printed photo of the show; the big one is also what gets saved */
function Photo({ outfit, shot, bg, refTo }: { outfit: Record<string, string | null>; shot: number; bg: Backdrop; refTo?: React.Ref<SVGSVGElement> }) {
  const s = SHOTS[shot];
  const c = bg.bg.match(/#[0-9a-f]{6}/gi) ?? ['#ffe0ec', '#fff'];
  const floor = c.length > 3;
  return (
    <svg ref={refTo} viewBox="0 0 240 270" className="fs-photo" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id={`fsp-${shot}`} x1="0" y1="0" x2="0" y2="1">{(floor ? c.slice(0, 2) : c).map((x, i, l) => <stop key={i} offset={i / Math.max(1, l.length - 1)} stopColor={x} />)}</linearGradient></defs>
      <rect width={240} height={270} fill={`url(#fsp-${shot})`} />
      {floor && <rect y={196} width={240} height={74} fill={c[2]} />}
      <g transform="translate(36 168) scale(.6)"><Art id={bg.art[0]} /></g>
      <g transform="translate(204 44) scale(.44)"><Art id={bg.art[1]} /></g>
      <g transform={`translate(${120 + s.x * 0.4} 254) rotate(${s.tilt}) translate(-85 -182)`}><Yumori expression={s.e} size={170} alive={false} {...OutfitLayers(outfit)} /></g>
    </svg>
  );
}

export default function FashionShow({
  outfit, bg, onClose,
}: {
  outfit: Record<string, string | null>;
  bg: Backdrop;
  onClose: () => void;
}) {
  const { t, sfx, voice, update, claimReward, pushToast } = useApp();
  const calm = !!useReducedMotion();
  const theme = themeForDay();
  const [result, setResult] = useState(() => judge(outfit, theme));
  const [step, setStep] = useState(0); // 0 runway, 1..3 judges, 4 result
  const [beat, setBeat] = useState<number | null>(null);
  const [mood, setMood] = useState<Expression>('happy');
  const [taken, setTaken] = useState<(boolean | null)[]>([null, null, null]);
  const [flash, setFlash] = useState(0);
  const [pick, setPick] = useState(0);
  const [rewarded, setRewarded] = useState(false);
  const win = result.total >= SHOW_GOAL;
  const body = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const photo = useRef<SVGSVGElement>(null);
  const shots = useRef<(boolean | null)[]>([null, null, null]);
  const clock = useRef(0);

  const snap = (i: number, good: boolean) => {
    if (shots.current[i] !== null) return;
    shots.current[i] = good;
    setTaken([...shots.current]);
    setFlash((x) => x + 1);
    setMood(good ? SHOTS[i].e : 'happy');
    sfx(good ? 'perfect' : 'tap', { pitch: 1 + i * 0.12 });
    if (good) { buzz(16); model.current?.jump(230); if (!calm) sparkle(stage.current, 10); }
  };

  const model = useModel(body, calm, (m, dt) => {
    const was = clock.current, now = (clock.current += dt);
    const at = (s: number) => was < s && now >= s;
    // from the back of the runway to the front, hips swinging
    const k = Math.min(1, now / 2.2), e = 1 - (1 - k) ** 2;
    const swing = calm ? 0 : (1 - k) * 15 + (k < 1 ? 5 : 0);
    if (k < 1) m.base = { x: Math.sin(now * 7) * swing, y: calm ? 0 : -(1 - e) * 92 - Math.abs(Math.sin(now * 7)) * 7, scale: calm ? 1 : 0.42 + 0.58 * e };
    if (at(2.2)) { m.spin(1); m.base = { x: 0, y: 0, scale: 1 }; sfx('whoosh'); }
    for (let i = 0; i < 3; i++) {
      const b = beatAt(i);
      if (at(b - RING)) { setBeat(i); setMood('happy'); m.tilt(SHOTS[i].tilt); }
      if (now > b - RING && now < b + CLOSE + 0.35) m.base = { ...m.base, x: m.base.x + (SHOTS[i].x * (calm ? 0 : 1) - m.base.x) * Math.min(1, dt * 7) };
      if (at(b + CLOSE)) { snap(i, false); setBeat(null); }
      if (at(b + CLOSE + 0.1) && i < 2) { m.tilt(0); m.spin(1); }
    }
    if (at(END - 0.2)) { m.tilt(0); m.base = { x: 0, y: 0, scale: 1 }; }
  });

  const tap = () => {
    if (beat === null) return;
    const i = beat;
    snap(i, Math.abs(clock.current - beatAt(i)) <= CLOSE);
    setBeat(null);
  };

  useEffect(() => {
    sfx('start');
    const timers: number[] = [];
    // the judges wait until the walk is really over, even if the app was put away for a moment
    const wait = window.setInterval(() => {
      if (clock.current < END) return;
      window.clearInterval(wait);
      const posed = shots.current.filter(Boolean).length;
      const res = judge(outfit, theme, posed);
      const won = res.total >= SHOW_GOAL;
      setResult(res);
      setPick(Math.max(0, shots.current.findIndex(Boolean)));
      [1, 2, 3].forEach((n) => timers.push(window.setTimeout(() => { setStep(n); sfx('pop', { pitch: 0.9 + n * 0.1 }); }, n * 550 - 400)));
      timers.push(window.setTimeout(() => {
        setStep(4);
        setMood(won ? 'sparkle' : 'giggle');
        model.current?.jump(300);
        sfx(won ? 'tada' : 'happy');
        voice(won ? 'excited' : 'happy');
        const day = todayKey();
        update((p) => ({
          ...p,
          dress: {
            ...p.dress,
            shows: (p.dress.shows ?? 0) + 1,
            showBest: Math.max(p.dress.showBest ?? 0, res.total),
            showWins: (p.dress.showWins ?? 0) + (won && !p.claimed?.[`dressShow:${day}`] ? 1 : 0),
            poses: (p.dress.poses ?? 0) + posed,
          },
        }));
        if (won && claimReward(`dressShow:${day}`, 2)) {
          setRewarded(true);
          pushToast({ kind: 'stars', text: t.dress.showStar, sub: t.common.starsEarned(2), art: 'ribbon' });
        }
      }, 1900));
    }, 100);
    return () => { window.clearInterval(wait); timers.forEach((x) => window.clearTimeout(x)); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    sfx('tap');
    const copy = photo.current?.cloneNode(true) as SVGSVGElement | undefined;
    if (!copy) return;
    try { await saveSvgPhoto(copy, { w: 240, h: 270, name: t.dress.themes[theme.id].name, fallback: 'yumori-show' }); }
    catch { pushToast({ kind: 'info', text: t.stack.photoFail, art: 'ribbon' }); }
  };

  return (
    <div className="fashion-show" role="dialog" aria-modal="true" aria-label={t.dress.showTitle}>
      <div
        ref={stage}
        className="fs-stage"
        style={{ background: bg.bg }}
        role="button"
        tabIndex={0}
        aria-label={t.dress.poseNow}
        onPointerDown={tap}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); tap(); } }}
      >
        <div className="fs-lights" aria-hidden="true"><i /><i /><i /></div>
        {step === 4 && win && <Celebration count={30} />}
        <h2 className="fs-theme">✨ {t.dress.themes[theme.id].name}</h2>
        <div className="fs-runway" aria-hidden="true" />
        <div className="fs-model"><div ref={body} className="ds-model"><Yumori expression={mood} size={170} alive={false} {...OutfitLayers(outfit)} /></div></div>
        {beat !== null && <div key={beat} className="fs-ring" style={{ animationDuration: `${RING}s` }} aria-hidden="true"><i /></div>}
        {step === 0 && <span className={`fs-say ${beat !== null ? 'on' : ''}`} role="status">{beat !== null ? t.dress.poseNow : t.dress.poseWait}</span>}
        <div className="fs-snaps" aria-hidden="true">{taken.map((x, i) => <i key={i} className={x === null ? '' : x ? 'good' : 'ok'}>{x ? '★' : '📷'}</i>)}</div>
        {flash > 0 && <div key={`f${flash}`} className="fs-flash" aria-hidden="true" />}
      </div>

      <div className="fs-judges">
        {JUDGES.map((j, i) => (
          <div key={j.key} className={`fs-judge ${step > i ? 'cheer' : ''}`}>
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
            {taken.filter(Boolean).length >= 2 && <p className="fs-match">{t.dress.poseBonus}</p>}
            {rewarded && <p className="fs-reward">+2 ★</p>}
            {!win && <p className="muted-text">{t.dress.showTips(result.hits, result.bgOk)}</p>}
            <div className="fs-album">
              {SHOTS.map((_, i) => (
                <button key={i} className={`${pick === i ? 'on' : ''}`} aria-pressed={pick === i} aria-label={t.dress.photoN(i + 1)} onClick={() => { sfx('select'); setPick(i); }}>
                  <Photo outfit={outfit} shot={i} bg={bg} refTo={pick === i ? photo : undefined} />
                  {taken[i] && <em>★</em>}
                </button>
              ))}
            </div>
            <div className="modal-actions">
              <button className="btn btn-soft" onClick={save}>📷 {t.dress.savePhoto}</button>
              <button className="btn btn-primary" onClick={() => { sfx('tap'); onClose(); }}>{t.common.done}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
