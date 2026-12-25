import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { dictionaries, type Lang, type Translation } from '../translations';
import {
  DEFAULT_VOLUME, defaultProgress, loadProgress, loadSettings, saveProgress, saveSettings, starBalance,
  type AudioCategory, type Progress, type Settings,
} from '../services/progress';
import { audio, type SfxName, type VoiceName } from '../services/audio';
import { loadJSON, removeKey } from '../services/storage';
import { clearNotes } from '../post/notes';
import { deliver } from '../post/mail';
import { activeEvents } from '../data/events';
import { BADGES, BADGE_STARS } from '../data/badges';
import { applyEvent, ensureDaily, type MissionEvent } from '../data/world';

export interface Toast {
  id: number;
  kind: 'badge' | 'info' | 'stars';
  text: string;
  sub?: string;
  art?: string;
}

interface AppCtx {
  lang: Lang;
  t: Translation;
  setLang: (l: Lang) => void;
  settings: Settings;
  setMusic: (on: boolean) => void;
  setSfx: (on: boolean) => void;
  /** turn one audio channel on/off */
  setChannel: (cat: AudioCategory, on: boolean) => void;
  setVolume: (cat: AudioCategory, v: number) => void;
  resetAudio: () => void;
  /** the top-bar speaker: all non-music sound on/off */
  soundsOn: boolean;
  setAllSounds: (on: boolean) => void;
  dismissInstall: () => void;
  progress: Progress;
  /** spendable stars (never negative) */
  balance: number;
  update: (fn: (p: Progress) => Progress) => void;
  awardStars: (n: number) => void;
  /** spend stars in a shop; returns false (and changes nothing) if there are not enough */
  spendStars: (n: number) => boolean;
  /** give a one-time reward; returns false if this key was already claimed */
  claimReward: (key: string, stars: number) => boolean;
  /** feed a gameplay event into today's missions */
  track: (ev: MissionEvent, n?: number) => void;
  markPlayed: (game: string) => void;
  resetProgress: () => void;
  sfx: (n: SfxName, o?: { pitch?: number }) => void;
  voice: (n: VoiceName) => void;
  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dropToast: (id: number) => void;
}

const Ctx = createContext<AppCtx | null>(null);

// stable identities so game loops that list them as dependencies never restart
const playSfx: AppCtx['sfx'] = (n, o) => audio.play(n, o);
const playVoice: AppCtx['voice'] = (n) => audio.voice(n);

/** someone who arrives through a friend's card sees the app in the friend's language */
function firstSettings(): Settings {
  const s = loadSettings();
  const l = /^#\/card\?.*[?&]l=(id|en)\b/.exec(window.location.hash)?.[1] as Lang | undefined;
  return l && loadJSON<unknown>('settings', null) === null ? { ...s, lang: l } : s;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(firstSettings);
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // audio engine boot (waits for first user gesture internally)
  useEffect(() => {
    audio.init(settings);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    audio.apply(settings);
  }, [settings]);

  useEffect(() => {
    saveSettings(settings);
    document.documentElement.lang = settings.lang;
  }, [settings]);

  // debounced progress persistence + flush when the page is hidden/closed
  useEffect(() => {
    const id = window.setTimeout(() => saveProgress(progress), 120);
    return () => window.clearTimeout(id);
  }, [progress]);
  useEffect(() => {
    const flush = () => saveProgress(progressRef.current);
    const vis = () => document.hidden && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', vis);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);

  const toastId = useRef(1);
  const pushToast = useCallback((t: Omit<Toast, 'id'>) => {
    const id = toastId.current++;
    setToasts((ts) => [...ts.slice(-1), { ...t, id }]);
  }, []);
  const dropToast = useCallback((id: number) => setToasts((ts) => ts.filter((x) => x.id !== id)), []);

  // badge unlocking: pure state update, side-effects (toast + sound) below
  const update = useCallback((fn: (p: Progress) => Progress) => {
    setProgress((prev) => {
      let next = fn(prev);
      // achievements can unlock each other (their star gift may complete a star badge), so loop
      for (let guard = 0; guard < 4; guard++) {
        const newly = BADGES.filter((b) => !next.badges[b.id] && b.check(next));
        if (!newly.length) break;
        const now = Date.now();
        next = {
          ...next,
          totalStarsEarned: next.totalStarsEarned + newly.length * BADGE_STARS,
          badges: { ...next.badges, ...Object.fromEntries(newly.map((b) => [b.id, now])) },
        };
      }
      // stars earned while a seasonal event runs count towards its goal
      const gained = next.totalStarsEarned - prev.totalStarsEarned;
      if (gained > 0) {
        const runs = activeEvents();
        if (runs.length) {
          const events = { ...next.extras.events };
          runs.forEach((r) => (events[r.instance] = (events[r.instance] ?? 0) + gained));
          next = { ...next, extras: { ...next.extras, events } };
        }
      }
      return next;
    });
  }, []);

  // count today's visit and roll the daily missions over (refresh-safe: same day = no change)
  useEffect(() => {
    const today = (p0: Progress) => {
      const p = ensureDaily(p0);
      const mail = deliver(p.messages.mail);
      return mail === p.messages.mail ? p : { ...p, messages: { ...p.messages, mail } };
    };
    update(today);
    const vis = () => !document.hidden && update(today);
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [update]);

  const t = dictionaries[settings.lang];
  const prevBadges = useRef(new Set(Object.keys(progress.badges)));
  useEffect(() => {
    const ids = Object.keys(progress.badges);
    const fresh = ids.filter((id) => !prevBadges.current.has(id));
    prevBadges.current = new Set(ids);
    if (!fresh.length) return;
    window.setTimeout(() => {
      audio.play('badge');
      fresh.forEach((id) => {
        const def = BADGES.find((b) => b.id === id);
        pushToast({ kind: 'badge', text: t.common.newBadge, sub: t.badges[id]?.name, art: def?.art });
      });
    }, 900);
  }, [progress.badges, pushToast, t]);

  const awardStars = useCallback(
    (n: number) => {
      if (!(n > 0)) return;
      update((p) => applyEvent({ ...p, totalStarsEarned: p.totalStarsEarned + Math.round(n) }, 'stars', Math.round(n)));
    },
    [update],
  );

  const spendStars = useCallback(
    (n: number) => {
      if (!(n >= 0) || starBalance(progressRef.current) < n) return false;
      // keep the ref in sync immediately so two fast taps cannot overspend
      progressRef.current = { ...progressRef.current, starsSpent: progressRef.current.starsSpent + n };
      update((p) => (starBalance(p) < n ? p : { ...p, starsSpent: p.starsSpent + n }));
      return true;
    },
    [update],
  );

  const claimReward = useCallback(
    (key: string, stars: number) => {
      if (progressRef.current.claimed[key]) return false;
      progressRef.current = { ...progressRef.current, claimed: { ...progressRef.current.claimed, [key]: Date.now() } };
      update((p) => {
        if (p.claimed[key]) return p;
        const next = { ...p, claimed: { ...p.claimed, [key]: Date.now() }, totalStarsEarned: p.totalStarsEarned + Math.max(0, stars) };
        return next;
      });
      return true;
    },
    [update],
  );

  const track = useCallback((ev: MissionEvent, n = 1) => update((p) => applyEvent(p, ev, n)), [update]);

  const markPlayed = useCallback(
    (game: string) =>
      update((p) => {
        const q = applyEvent(p, 'play', 1, game);
        return q.played.includes(game) ? q : { ...q, played: [...q.played, game] };
      }),
    [update],
  );

  const resetProgress = useCallback(() => {
    const fresh = defaultProgress();
    prevBadges.current = new Set();
    setProgress(fresh);
    saveProgress(fresh);
    // the player's own writing goes too, as the question says
    ['notes', 'cards', 'card-draft'].forEach(removeKey);
    clearNotes();
  }, []);

  const value = useMemo<AppCtx>(
    () => ({
      lang: settings.lang,
      t,
      setLang: (lang) => setSettings((s) => ({ ...s, lang })),
      settings,
      setMusic: (music) => setSettings((s) => ({ ...s, music })),
      setSfx: (sfx) => setSettings((s) => ({ ...s, sfx })),
      setChannel: (cat, on) => setSettings((s) => ({ ...s, [cat]: on })),
      setVolume: (cat, v) => setSettings((s) => ({ ...s, volume: { ...s.volume, [cat]: Math.max(0, Math.min(1, v)) } })),
      resetAudio: () => setSettings((s) => ({ ...s, music: true, sfx: true, character: true, volume: { ...DEFAULT_VOLUME } })),
      soundsOn: settings.sfx || settings.character,
      setAllSounds: (on) => setSettings((s) => ({ ...s, sfx: on, character: on })),
      dismissInstall: () => setSettings((s) => ({ ...s, installDismissed: Date.now() })),
      progress,
      balance: starBalance(progress),
      update,
      awardStars,
      spendStars,
      claimReward,
      track,
      markPlayed,
      resetProgress,
      sfx: playSfx,
      voice: playVoice,
      toasts,
      pushToast,
      dropToast,
    }),
    [settings, t, progress, update, awardStars, spendStars, claimReward, track, markPlayed, resetProgress, toasts, pushToast, dropToast],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp outside AppProvider');
  return c;
}
