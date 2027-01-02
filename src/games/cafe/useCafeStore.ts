import { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { loadCafe, saveCafe, unlockedRecipes, type CafeSave, type Creation, type DayResult, type OrderLog } from './cafeSave';
import type { PartyPage } from './party/partyData';
import { RECIPES, masteryOf, recipeById } from './cafeRecipes';
import { CAFE_ACHIEVEMENTS, GUESTS, UPGRADES, levelFromXp, shopItem, type ChapterId, type ShopCat } from './cafeWorld';

/**
 * Café state: its own save, persisted on every change (debounced), with
 * helpers for coins, orders, purchases, story and achievements.
 */
export function useCafeStore() {
  const app = useApp();
  const { t, pushToast, sfx, update, track } = app;
  const [cafe, setCafe] = useState<CafeSave>(() => loadCafe(app.progress));
  const ref = useRef(cafe);
  ref.current = cafe;
  const saveTimer = useRef(0);

  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => saveCafe(ref.current), 250);
  }, [cafe]);
  useEffect(() => {
    const flush = () => saveCafe(ref.current);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, []);

  const set = useCallback((fn: (s: CafeSave) => CafeSave) => {
    setCafe((s) => {
      const n = fn(s);
      ref.current = n;
      return n;
    });
  }, []);

  const toastQueue = useRef(0);
  const toast = useCallback(
    (text: string, sub: string, art: string, sound: 'sparkle' | 'tada' | 'badge' | 'unlock' | 'coin' = 'sparkle') => {
      const delay = toastQueue.current;
      toastQueue.current += 700;
      window.setTimeout(() => {
        toastQueue.current = Math.max(0, toastQueue.current - 700);
        sfx(sound);
        pushToast({ kind: 'info', text, sub, art });
      }, 300 + delay);
    },
    [pushToast, sfx],
  );

  const lvl = levelFromXp(cafe.xp);

  /** coins can never go below zero: false (and nothing changes) if there are not enough */
  const spend = useCallback(
    (n: number) => {
      if (ref.current.coins < n) return false;
      set((s) => ({ ...s, coins: Math.max(0, s.coins - n) }));
      return true;
    },
    [set],
  );

  const buy = useCallback(
    (id: string) => {
      const it = shopItem(id);
      if (!it || ref.current.owned.includes(id)) return false;
      if (!spend(it.price)) return false;
      set((s) => ({
        ...s,
        owned: [...s.owned, id],
        placed: { ...s.placed, [it.cat]: id },
        counters: { ...s.counters, bought: s.counters.bought + 1 },
      }));
      return true;
    },
    [set, spend],
  );

  const place = useCallback(
    (cat: ShopCat, id: string | null) => set((s) => ({ ...s, placed: { ...s.placed, [cat]: id } })),
    [set],
  );

  const buyUpgrade = useCallback(
    (id: string) => {
      const u = UPGRADES.find((x) => x.id === id);
      if (!u || ref.current.upgrades.includes(id)) return false;
      if (!spend(u.price)) return false;
      set((s) => {
        const extra = id === 'terrace' ? { owned: [...new Set([...s.owned, 'odTerrace'])], placed: { ...s.placed, outdoor: 'odTerrace' } } : {};
        return { ...s, upgrades: [...s.upgrades, id], ...extra };
      });
      return true;
    },
    [set, spend],
  );

  const seeStory = useCallback((id: string) => set((s) => (s.story[id] ? s : { ...s, story: { ...s.story, [id]: Date.now() } })), [set]);

  /** a guest's visit begins */
  const visit = useCallback(
    (guest: string) => {
      const g = ref.current.guests[guest];
      const visits = (g?.visits ?? 0) + 1;
      set((s) => ({ ...s, guests: { ...s.guests, [guest]: { ...g, visits, happy: g?.happy ?? 0, last: Date.now(), knowsFav: g?.knowsFav ?? false } } }));
      return visits;
    },
    [set],
  );

  /** a guest's story gift (recipe) */
  const gift = useCallback(
    (recipe: string) => {
      if (ref.current.gifts.includes(recipe)) return;
      set((s) => ({ ...s, gifts: [...s.gifts, recipe] }));
      toast(t.cafe2.newRecipe, t.cafe2.recipes[recipe]?.[0] ?? recipe, recipeById(recipe)?.art ?? 'chefHat', 'unlock');
    },
    [set, t, toast],
  );

  /** one plate served (or a guest who left) */
  const recordOrder = useCallback(
    (o: OrderLog & { favorite: boolean; repDelta: number; xp: number; cost: number; tastes?: string[] }) => {
      const before = ref.current.recipes[o.recipe];
      const wasMastery = masteryOf(before?.perfect ?? 0);
      set((s) => {
        const r = s.recipes[o.recipe] ?? { cooked: 0, perfect: 0, best: 0 };
        const recipes = o.left ? s.recipes : { ...s.recipes, [o.recipe]: { cooked: r.cooked + 1, perfect: r.perfect + (o.stars === 3 ? 1 : 0), best: Math.max(r.best, o.stars) } };
        const g = s.guests[o.guest];
        const guests = g ? { ...s.guests, [o.guest]: { ...g, happy: g.happy + (o.stars >= 2 && !o.left ? 1 : 0), knowsFav: g.knowsFav || o.favorite, ...(o.tastes?.length ? { tastes: [...new Set([...(g.tastes ?? []), ...o.tastes])] } : {}) } } : s.guests;
        const earned = Math.max(0, o.coins + o.tip - o.cost);
        return {
          ...s,
          recipes,
          guests,
          coins: s.coins + earned,
          coinsEarned: s.coinsEarned + earned,
          rep: Math.max(0, Math.min(100, s.rep + o.repDelta)),
          xp: s.xp + o.xp,
          counters: {
            ...s.counters,
            orders: s.counters.orders + (o.left ? 0 : 1),
            perfect: s.counters.perfect + (o.stars === 3 && !o.left ? 1 : 0),
            tips: s.counters.tips + (o.tip > 0 ? 1 : 0),
            left: s.counters.left + (o.left ? 1 : 0),
          },
          totals: { sales: s.totals.sales + o.coins, tips: s.totals.tips + o.tip, costs: s.totals.costs + o.cost },
          log: [...s.log, { day: o.day, guest: o.guest, recipe: o.recipe, stars: o.stars, coins: o.coins, tip: o.tip, left: o.left }].slice(-30),
        };
      });
      if (!o.left) {
        const after = masteryOf((before?.perfect ?? 0) + (o.stars === 3 ? 1 : 0));
        if (after > wasMastery) toast(t.cafe2.masteryUp(after), t.cafe2.recipes[o.recipe]?.[0] ?? o.recipe, recipeById(o.recipe)?.art ?? 'chefHat', 'badge');
        // keep the playground's own café numbers in step (badges, missions, collection)
        update((p) => ({
          ...p,
          cafe: {
            ...p.cafe,
            served: p.cafe.served + 1,
            perfect: p.cafe.perfect + (o.stars === 3 ? 1 : 0),
            cafeStars: p.cafe.cafeStars + o.stars,
            customers: p.cafe.customers.includes(o.guest) ? p.cafe.customers : [...p.cafe.customers, o.guest],
            recipes: p.cafe.recipes.includes(o.recipe) ? p.cafe.recipes : [...p.cafe.recipes, o.recipe],
            happy: p.cafe.happy + (o.stars >= 2 ? 1 : 0),
          },
        }));
        track('cafe', 1);
      }
    },
    [set, t, toast, track, update],
  );

  const endDay = useCallback(
    (r: DayResult, auto: number) => {
      set((s) => ({
        ...s,
        day: s.day + 1,
        history: [...s.history, r].slice(-14),
        counters: {
          ...s.counters,
          days: s.counters.days + 1,
          perfectDays: s.counters.perfectDays + (r.served > 0 && r.stars === r.maxStars ? 1 : 0),
          autoCooks: s.counters.autoCooks + auto,
        },
      }));
      update((p) => ({ ...p, cafe: { ...p.cafe, shifts: p.cafe.shifts + 1, bestShift: Math.max(p.cafe.bestShift, r.stars) } }));
    },
    [set, update],
  );

  // level-ups give coins; achievements give coins
  const lastLevel = useRef(lvl.level);
  useEffect(() => {
    if (lvl.level > lastLevel.current) {
      const n = lvl.level;
      const fresh = RECIPES.filter((r) => 'level' in r.unlock && r.unlock.level === n);
      const guests = GUESTS.filter((g) => g.level === n);
      toast(t.cafe2.levelUp(n), t.cafe2.coinsGot(20), 'chefHat', 'tada');
      fresh.forEach((r) => toast(t.cafe2.newRecipe, t.cafe2.recipes[r.id]?.[0] ?? r.id, r.art, 'unlock'));
      guests.forEach((g) => toast(t.cafe2.newGuest, t.cafe2.guests[g.id]?.name ?? g.id, g.art, 'unlock'));
      set((s) => ({ ...s, coins: s.coins + 20, coinsEarned: s.coinsEarned + 20 }));
    }
    lastLevel.current = lvl.level;
  }, [lvl.level, set, t, toast]);

  const mastered = Object.values(cafe.recipes).filter((r) => masteryOf(r.perfect) >= 3).length;
  useEffect(() => {
    const ctx = {
      counters: cafe.counters,
      recipes: Object.keys(cafe.recipes).length,
      guests: Object.keys(cafe.guests).length,
      maxVisits: Math.max(0, ...Object.values(cafe.guests).map((g) => g.visits)),
      earned: cafe.coinsEarned,
      owned: cafe.owned.filter((o) => (shopItem(o)?.price ?? 0) > 0).length,
      level: lvl.level,
      mastered,
      parties: cafe.party.done,
    };
    const done = CAFE_ACHIEVEMENTS.filter((a) => !cafe.achievements[a.id] && a.value(ctx) >= a.goal);
    if (!done.length) return;
    let coins = 0;
    done.forEach((a) => (coins += a.coins));
    set((s) => {
      const achievements = { ...s.achievements };
      done.forEach((a) => (achievements[a.id] = Date.now()));
      return { ...s, achievements, coins: s.coins + coins, coinsEarned: s.coinsEarned + coins };
    });
    done.forEach((a) => toast(t.cafe2.awardGot, `${t.cafe2.awards[a.id]?.[0] ?? a.id} · +${a.coins}`, a.art, 'badge'));
  }, [cafe, lvl.level, mastered, set, t, toast]);

  const recipes = unlockedRecipes(cafe, lvl.level);

  /** remember a flavour combination; returns true the first time it is made */
  const discover = useCallback(
    (key: string, coins = 0) => {
      if (ref.current.discoveries[key]) return false;
      set((s) => ({ ...s, discoveries: { ...s.discoveries, [key]: Date.now() }, coins: s.coins + coins, coinsEarned: s.coinsEarned + coins }));
      return true;
    },
    [set],
  );
  const saveCreation = useCallback(
    (c: Creation) => set((s) => {
      const list = [c, ...s.creations.filter((x) => x.id !== c.id)];
      // over the limit, the oldest non-favourite goes first
      while (list.length > 30) {
        const i = list.map((x) => !x.fav).lastIndexOf(true);
        list.splice(i >= 0 ? i : list.length - 1, 1);
      }
      return { ...s, creations: list };
    }),
    [set],
  );
  const removeCreation = useCallback((id: string) => set((s) => ({ ...s, creations: s.creations.filter((x) => x.id !== id) })), [set]);
  const toggleFav = useCallback((id: string) => set((s) => ({ ...s, creations: s.creations.map((x) => (x.id === id ? { ...x, fav: !x.fav } : x)) })), [set]);

  /** party orders: the next letter, a cake waiting for its candles, a finished party */
  const nextLetter = useCallback(() => set((s) => ({ ...s, party: { ...s.party, at: s.party.at + 1 } })), [set]);
  const holdCake = useCallback((c: Creation) => set((s) => ({ ...s, party: { ...s.party, cake: c } })), [set]);
  const finishParty = useCallback(
    (p: PartyPage, coins: number, xp: number, starDay?: string) => set((s) => ({
      ...s,
      coins: s.coins + coins,
      coinsEarned: s.coinsEarned + coins,
      xp: s.xp + xp,
      party: { at: s.party.at + 1, done: s.party.done + 1, album: [p, ...s.party.album].slice(0, 24), starDay: starDay ?? s.party.starDay },
    })),
    [set],
  );

  return { nextLetter, holdCake, finishParty, cafe, set, lvl, recipes, spend, buy, place, buyUpgrade, seeStory, visit, gift, recordOrder, endDay, toast, mastered, discover, saveCreation, removeCreation, toggleFav };
}

export type CafeStore = ReturnType<typeof useCafeStore>;
export type Chapter = ChapterId;
