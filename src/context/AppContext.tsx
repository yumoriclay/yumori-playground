import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { dictionaries, type Lang, type Translation } from '../translations';
import {
  defaultProgress, loadProgress, loadSettings, saveProgress, saveSettings,
  type Progress, type Settings,
} from '../services/progress';
import { audio, type SfxName } from '../services/audio';
import { BADGES } from '../data/badges';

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
  dismissInstall: () => void;
  progress: Progress;
  update: (fn: (p: Progress) => Progress) => void;
  awardStars: (n: number) => void;
  markPlayed: (game: string) => void;
  resetProgress: () => void;
  sfx: (n: SfxName) => void;
  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dropToast: (id: number) => void;
}

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  // audio engine boot (waits for first user gesture internally)
  useEffect(() => {
    audio.init(settings.music, settings.sfx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
      const newly = BADGES.filter((b) => !next.badges[b.id] && b.check(next));
      if (newly.length) {
        const now = Date.now();
        next = { ...next, badges: { ...next.badges, ...Object.fromEntries(newly.map((b) => [b.id, now])) } };
      }
      return next;
    });
  }, []);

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
      if (n <= 0) return;
      update((p) => ({ ...p, totalStarsEarned: p.totalStarsEarned + n }));
    },
    [update],
  );

  const markPlayed = useCallback(
    (game: string) => update((p) => (p.played.includes(game) ? p : { ...p, played: [...p.played, game] })),
    [update],
  );

  const resetProgress = useCallback(() => {
    const fresh = defaultProgress();
    prevBadges.current = new Set();
    setProgress(fresh);
    saveProgress(fresh);
  }, []);

  const value = useMemo<AppCtx>(
    () => ({
      lang: settings.lang,
      t,
      setLang: (lang) => setSettings((s) => ({ ...s, lang })),
      settings,
      setMusic: (music) => {
        audio.setMusic(music);
        setSettings((s) => ({ ...s, music }));
      },
      setSfx: (sfx) => {
        audio.setSfx(sfx);
        setSettings((s) => ({ ...s, sfx }));
      },
      dismissInstall: () => setSettings((s) => ({ ...s, installDismissed: Date.now() })),
      progress,
      update,
      awardStars,
      markPlayed,
      resetProgress,
      sfx: (n) => audio.play(n),
      toasts,
      pushToast,
      dropToast,
    }),
    [settings, t, progress, update, awardStars, markPlayed, resetProgress, toasts, pushToast, dropToast],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp outside AppProvider');
  return c;
}
