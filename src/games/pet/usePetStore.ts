import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { loadPet, savePet, settleNeeds, type PetSave } from './petSave';
import { FAVORITES, MEMORIES, PET_ACHIEVEMENTS, levelFromXp, type NeedId, type PetCounters } from './petData';

const clamp = (v: number) => Math.max(0, Math.min(100, v));

/**
 * Yumori's Home state: its own save, persisted on every change (debounced),
 * plus helpers for rewards, memories and achievements.
 */
export function usePetStore() {
  const app = useApp();
  const { t, pushToast, sfx } = app;
  const [pet, setPet] = useState<PetSave>(() => settleNeeds(loadPet(app.progress)));
  const ref = useRef(pet);
  ref.current = pet;
  const saveTimer = useRef(0);

  // persist (debounced) and once more on leave
  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => savePet(ref.current), 250);
  }, [pet]);
  useEffect(() => {
    const flush = () => savePet({ ...ref.current, updatedAt: Date.now() });
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, []);

  const mutate = useCallback((fn: (s: PetSave) => PetSave) => setPet((s) => fn(s)), []);

  /** gentle passage of time while the page is open */
  useEffect(() => {
    const id = window.setInterval(() => setPet((s) => settleNeeds(s)), 20000);
    return () => window.clearInterval(id);
  }, []);

  const toastQueue = useRef(0);
  const toast = useCallback(
    (text: string, sub: string, art: string, sound: 'sparkle' | 'tada' | 'badge' | 'unlock' = 'sparkle') => {
      const delay = toastQueue.current;
      toastQueue.current += 700;
      window.setTimeout(() => {
        toastQueue.current = Math.max(0, toastQueue.current - 700);
        sfx(sound);
        pushToast({ kind: 'info', text, sub, art });
      }, 350 + delay);
    },
    [pushToast, sfx],
  );

  const remember = useCallback(
    (id: string) => {
      if (ref.current.memories[id]) return false;
      const def = MEMORIES.find((m) => m.id === id);
      if (!def) return false;
      setPet((s) => (s.memories[id] ? s : { ...s, memories: { ...s.memories, [id]: Date.now() }, xp: s.xp + 5 }));
      ref.current = { ...ref.current, memories: { ...ref.current.memories, [id]: Date.now() } };
      toast(t.pet.book.newMemory, t.pet.book.memories[id]?.[0] ?? id, def.art);
      return true;
    },
    [t, toast],
  );

  /** add xp / care / needs in one go */
  const gain = useCallback((g: { xp?: number; care?: number; needs?: Partial<Record<NeedId, number>> }) => {
    setPet((s) => {
      const needs = { ...s.needs };
      if (g.needs) (Object.keys(g.needs) as NeedId[]).forEach((k) => (needs[k] = clamp(needs[k] + (g.needs![k] ?? 0))));
      const care = Math.max(0, s.care + (g.care ?? 0));
      return { ...s, needs, xp: s.xp + Math.max(0, g.xp ?? 0), care, careEarned: s.careEarned + Math.max(0, g.care ?? 0), updatedAt: Date.now() };
    });
  }, []);

  const count = useCallback((k: keyof PetCounters, n = 1) => {
    setPet((s) => ({ ...s, counters: { ...s.counters, [k]: (s.counters[k] ?? 0) + n } }));
  }, []);

  /** spend care points; false (and nothing changes) if there are not enough */
  const spend = useCallback((n: number) => {
    if (ref.current.care < n) return false;
    setPet((s) => ({ ...s, care: Math.max(0, s.care - n) }));
    ref.current = { ...ref.current, care: ref.current.care - n };
    return true;
  }, []);

  // level-ups, memories for levels, achievements — derived checks after every change
  const lvl = levelFromXp(pet.xp);
  const lastLevel = useRef(lvl.level);
  useEffect(() => {
    if (lvl.level > lastLevel.current) {
      const n = lvl.level;
      toast(t.pet.levelUp(n), t.pet.careGot(5), 'ribbon', 'tada');
      setPet((s) => ({ ...s, care: s.care + 5, careEarned: s.careEarned + 5 }));
      if (n >= 5) remember('level5');
      if (n >= 10) remember('level10');
    }
    lastLevel.current = lvl.level;
  }, [lvl.level, remember, t, toast]);

  useEffect(() => {
    if (pet.favorites.length >= FAVORITES.length) remember('allFavorites');
    const ctx = { counters: pet.counters, foods: pet.foods, favorites: pet.favorites, owned: pet.owned.filter((o) => o.startsWith('decor:')), clothes: pet.owned.filter((o) => o.startsWith('wear:')).length, memories: Object.keys(pet.memories).length, level: lvl.level };
    const done = PET_ACHIEVEMENTS.filter((a) => !pet.achievements[a.id] && a.value(ctx) >= a.goal);
    if (!done.length) return;
    setPet((s) => {
      const achievements = { ...s.achievements };
      let care = 0;
      done.forEach((a) => {
        if (!achievements[a.id]) {
          achievements[a.id] = Date.now();
          care += a.care;
        }
      });
      return { ...s, achievements, care: s.care + care, careEarned: s.careEarned + care };
    });
    done.forEach((a) => toast(`${t.pet.goalDone} ${t.pet.book.goals[a.id][0]}`, t.pet.careGot(a.care), a.art, 'badge'));
  }, [pet.counters, pet.foods, pet.favorites, pet.owned, pet.memories, pet.achievements, lvl.level, remember, t, toast]);

  return { pet, ref, mutate, gain, count, spend, remember, toast, level: lvl };
}

export type PetStore = ReturnType<typeof usePetStore>;
