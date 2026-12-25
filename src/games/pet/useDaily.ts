import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { useApp } from '../../context/AppContext';
import { CROPS } from './farm';
import { GIFTS, GIFT_DECOR, PAGES, STICKERS, dayNum, drawStickers, isDone, rollDay, type DailySave } from './daily';
import type { HouseSave, PetSave } from './petSave';
import type { usePetStore } from './usePetStore';

/** what just came out of a present or a finished request */
export interface Won { key: number; title: string; care: number; stickers: string[]; decor: string[]; crops: [string, number][] }

export function useDaily({ pet, petRef, store, setHouse }: { pet: PetSave; petRef: MutableRefObject<PetSave>; store: ReturnType<typeof usePetStore>; setHouse: (fn: (h: HouseSave) => Partial<HouseSave>) => void }) {
  const { t, sfx } = useApp();
  const { mutate, gain, count, remember } = store;
  const T = t.house.today;
  const d = pet.house.daily;
  const [won, setWon] = useState<Won | null>(null);
  const key = useRef(1);
  const lock = useRef(0);
  const set = useCallback((fn: (d: DailySave) => Partial<DailySave>) => setHouse((h) => ({ daily: { ...h.daily, ...fn(h.daily) } })), [setHouse]);

  // midnight may pass while the page is open
  useEffect(() => {
    const id = window.setInterval(() => {
      const p = petRef.current;
      const pal = Object.keys(p.house.farm.buddies).length > 0;
      if (rollDay(p.house.daily, p.counters, pal) !== p.house.daily) set((q) => rollDay(q, petRef.current.counters, pal));
    }, 20000);
    return () => window.clearInterval(id);
  }, [petRef, set]);

  /** hand out everything in one go; pages that are complete now bring their prize */
  const give = (title: string, o: { care?: number; stickers?: number; decor?: string[]; crops?: [string, number][] }, patch: (q: DailySave) => Partial<DailySave>) => {
    const p = petRef.current;
    const now = p.house.daily;
    const { album, got } = drawStickers(now.album, o.stickers ?? 0);
    const pages = PAGES.filter((q) => !now.pages.includes(q.id) && q.stickers.every((s) => album[s]));
    const decor = [...(o.decor ?? []), ...pages.map((q) => q.prize)];
    const care = (o.care ?? 0) + pages.length * 15 + ((o.stickers ?? 0) - got.length) * 5;
    set((q) => ({ ...patch(q), album, pages: [...now.pages, ...pages.map((x) => x.id)] }));
    if (decor.length) mutate((s) => ({ ...s, owned: [...new Set([...s.owned, ...decor.map((x) => `decor:${x}`)])] }));
    if (o.crops?.length) setHouse((h) => { const stock = { ...h.farm.stock }; o.crops!.forEach(([c, n]) => { stock[c as keyof typeof stock] = (stock[c as keyof typeof stock] ?? 0) + n; }); return { farm: { ...h.farm, stock } }; });
    gain({ xp: 8, care, needs: { happy: 5 } });
    if (got.length) { count('stickers', got.length); remember('firstSticker'); }
    if (pages.length) remember('albumPage');
    if (STICKERS.every((s) => album[s])) remember('albumFull');
    setWon({ key: key.current++, title: pages.length ? T.pageDone(t.house.album.pages[pages[0].id]) : title, care, stickers: got, decor, crops: o.crops ?? [] });
    window.setTimeout(() => sfx(decor.length ? 'special' : 'unlock'), 120);
  };
  /** a double tap must not open two presents */
  const once = () => { const n = Date.now(); if (n - lock.current < 600) return false; lock.current = n; return true; };

  const giftReady = d.giftDay < dayNum();
  const openGift = () => {
    const q = petRef.current.house.daily;
    if (q.giftDay >= dayNum() || !once()) return false;
    const g = GIFTS[q.gifts % GIFTS.length];
    const left = g.big ? GIFT_DECOR.find((x) => !petRef.current.owned.includes(`decor:${x}`)) : undefined;
    const crops = CROPS.filter((c) => g.crops?.[c.id]).map((c) => [c.id, g.crops![c.id]!] as [string, number]);
    give(T.giftOpen, { care: (g.care ?? 0) + (g.big && !left ? 35 : 0), stickers: g.stickers, crops, decor: left ? [left] : [] }, (x) => ({ gifts: x.gifts + 1, giftDay: dayNum() }));
    count('gifts');
    remember('firstGift');
    return true;
  };
  const claim = (i: number) => {
    const q = petRef.current.house.daily;
    const id = q.ids[i];
    if (!id || q.claimed.includes(id) || !isDone(q, i, petRef.current.counters) || !once()) return;
    const last = q.claimed.length === 2;
    give(last ? T.allDone : T.thanks, { care: last ? 15 : 5, stickers: last ? 2 : 1 }, (x) => ({ claimed: [...x.claimed, id] }));
    count('requests');
    if (last) remember('goodListener');
  };
  const collectOwed = () => {
    const n = petRef.current.house.daily.owed;
    if (!n || !once()) return;
    give(T.kept, { care: 5 * n, stickers: n }, () => ({ owed: 0 }));
    count('requests', n);
  };
  const ready = d.ids.filter((id, i) => !d.claimed.includes(id) && isDone(d, i, pet.counters)).length + (d.owed ? 1 : 0);
  return { d, giftReady, ready, won, clearWon: () => setWon(null), openGift, claim, collectOwed };
}
