import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as RPE } from 'react';
import { useApp } from '../../context/AppContext';
import type { Errand } from './Buddy';
import type { Hand } from './FarmBar';
import { BUDDIES, CROPS, HELPS, TRUST, cropById, emptyPlot, growPlot, hearts, minsLeft, ripe, thirsty, treatFor, visitors, type AccId, type BuddyId, type CropId, type FarmSave, type Plot } from './farm';
import { roomIndex } from './house';
import type { PetBody } from './petBody';
import type { HouseSave, PetSave } from './petSave';
import type { usePetBrain } from './usePetBrain';
import type { usePetStore } from './usePetStore';

export interface Ghost { hand: Hand; x: number; y: number; pouring: boolean }
interface Ctx {
  pet: PetSave;
  petRef: MutableRefObject<PetSave>;
  store: ReturnType<typeof usePetStore>;
  brain: ReturnType<typeof usePetBrain>;
  body: PetBody;
  roomRef: MutableRefObject<number>;
  setHouse: (fn: (h: HouseSave) => Partial<HouseSave>) => void;
  say: (key: string, chance?: number) => void;
  sayText: (text: string) => void;
  emit: (kind: 'heart' | 'star' | 'flower', n: number, spread?: number) => void;
  every: (key: string, ms: number) => boolean;
}
const FARM = roomIndex('farm');
/** where each bed stands in the picture: centre and bottom */
export const BEDS = [0.14, 0.34, 0.54].flatMap((x) => [{ x, b: 37 }]).concat([0.14, 0.34, 0.54].map((x) => ({ x, b: 13 })));

/** everything that happens in the vegetable garden, and with the companions */
export function useFarm({ pet, petRef, store, brain, body, roomRef, setHouse, say, sayText, emit, every }: Ctx) {
  const { t, sfx, voice } = useApp();
  const { gain, count, remember } = store;
  const F = t.house.farm;
  const farm = pet.house.farm;
  const [ghost, setGhost] = useState<Ghost | null>(null);
  const ghostRef = useRef(ghost);
  ghostRef.current = ghost;
  const [tug, setTug] = useState({ i: -1, n: 0 });
  const [pops, setPops] = useState<{ id: number; i: number; crop: CropId; n: number }[]>([]);
  const [pour, setPour] = useState<number[]>([]);
  const [meet, setMeet] = useState<BuddyId | null>(null);
  const [nibble, setNibble] = useState<{ id: BuddyId; n: number }>({ id: 'bunny', n: 0 });
  const errand = useRef<Errand | null>(null);
  const soak = useRef<number[]>([]);
  const pid = useRef(1);
  const timers = useRef<number[]>([]);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const now = () => petRef.current.house.farm;
  const setFarm = useCallback((fn: (f: FarmSave) => Partial<FarmSave>) => setHouse((h) => ({ farm: { ...h.farm, ...fn(h.farm) } })), [setHouse]);
  const setPlot = useCallback((i: number, fn: (p: Plot) => Plot) => setFarm((f) => ({ plots: f.plots.map((p, k) => (k === i ? fn(p) : p)) })), [setFarm]);
  /** Yumori watches and joins in, but never holds up the work */
  const joins = () => !petRef.current.asleep && body.roomOf === FARM && roomRef.current === FARM && !brain.isLocked() && body.mode !== 'carry';

  // ---------------- growing (also while the page was closed) ----------------
  useEffect(() => {
    const tick = () => {
      const f = now();
      const plots = f.plots.map((p) => growPlot(p));
      if (plots.every((p, i) => p === f.plots[i])) return;
      const fresh = plots.some((p, i) => p !== f.plots[i] && ripe(p));
      setFarm((q) => ({ plots: q.plots.map((p) => growPlot(p)) }));
      if (roomRef.current === FARM) sfx(fresh ? 'bonus' : 'grow');
      if (fresh && joins()) { brain.act('excited', 900); say('farmRipe'); }
    };
    const id = window.setInterval(tick, 1500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setFarm]);

  // ---------------- the three jobs ----------------
  const plant = (i: number, crop: CropId) => {
    const p = now().plots[i];
    if (!p || p.crop) return false;
    setPlot(i, () => ({ crop, stage: 0, at: Date.now(), wet: false }));
    sfx('soil');
    later(() => sfx('plant'), 160);
    gain({ xp: 1, needs: { happy: 1 } });
    remember('firstSeed');
    if (joins() && every('farmPlant', 2500)) { brain.act('playing', 800); say('farmPlant', 0.6); }
    return true;
  };
  const water = (i: number, by: 'you' | 'pal' = 'you') => {
    const p = now().plots[i];
    if (!p || !thirsty(p)) return false;
    setPlot(i, (q) => ({ ...q, wet: true, at: Date.now() }));
    sfx('water');
    setPour((a) => [...a, i]);
    later(() => setPour((a) => a.filter((k) => k !== i)), 1100);
    if (by === 'you') gain({ xp: 2, needs: { happy: 1 } });
    if (by === 'you' && joins() && every('farmWater', 3000)) { brain.act('happy', 800); say('farmWater', 0.5); }
    return true;
  };
  const harvest = (i: number) => {
    const p = now().plots[i];
    const c = p && ripe(p) ? cropById(p.crop) : null;
    if (!c) return;
    const n = (tug.i === i ? tug.n : 0) + 1;
    if (n < c.tugs) {
      setTug({ i, n });
      sfx('rustle', { pitch: 0.9 + n * 0.12 });
      if (joins()) { body.squash(-1); if (n === 1) say('farmPull'); }
      return;
    }
    setTug({ i: -1, n: 0 });
    setPlot(i, emptyPlot);
    const all = new Set([...now().grown, c.id]);
    setFarm((f) => ({ stock: { ...f.stock, [c.id]: (f.stock[c.id] ?? 0) + c.yield }, grown: f.grown.includes(c.id) ? f.grown : [...f.grown, c.id] }));
    const id = pid.current++;
    setPops((a) => [...a, { id, i, crop: c.id, n: c.yield }]);
    later(() => setPops((a) => a.filter((q) => q.id !== id)), 1300);
    sfx(c.tugs > 1 ? 'pop' : 'harvest');
    later(() => sfx('coin'), 260);
    const before = petRef.current.counters.harvests ?? 0;
    count('harvests');
    gain({ xp: 4 + c.care, care: c.care, needs: { happy: 4 } });
    remember('firstHarvest');
    if (all.size >= CROPS.length) remember('fullGarden');
    if (joins()) {
      // a stubborn root suddenly lets go
      if (c.tugs > 2) { body.leap(260); brain.play([{ mood: 'surprised', ms: 420 }, { mood: 'laughing', ms: 1000, run: () => { voice('laugh'); say('farmPop'); } }]); }
      else if (every('farmYay', 1500)) { brain.act('veryHappy', 1000); voice('happy'); say('farmYay', 0.7); }
    }
    const guest = BUDDIES.find((b) => !now().buddies[b.id] && before < b.after && before + 1 >= b.after);
    if (guest) later(() => { sfx('hint'); store.toast(F.guestTitle, F.meetHow[guest.id], guest.id, 'sparkle'); }, 1500);
  };

  const tapPlot = (i: number) => {
    const p = now().plots[i];
    if (!p) return;
    if (!p.crop) plant(i, now().seed);
    else if (ripe(p)) harvest(i);
    else if (thirsty(p)) water(i);
    else {
      sfx('hint');
      sayText(p.stage === 0 ? F.soon : F.wait(minsLeft(p)));
    }
  };
  /** tapping the can waters every thirsty bed; tapping a seed bag fills the next empty one */
  const tapHand = (h: Hand) => {
    if (dragged.current) { dragged.current = false; return; }
    const plots = now().plots;
    if (h.kind === 'can') {
      const list = plots.map((p, i) => (thirsty(p) ? i : -1)).filter((i) => i >= 0);
      if (!list.length) { sfx('hint'); sayText(F.allWet); return; }
      list.forEach((i, k) => later(() => water(i), k * 380));
      return;
    }
    setFarm(() => ({ seed: h.crop }));
    const i = plots.findIndex((p) => !p.crop);
    if (i >= 0) plant(i, h.crop);
    else { sfx('select'); sayText(F.noRoom); }
  };

  // ---------------- sweeping the can or the seeds over the beds ----------------
  const dragged = useRef(false);
  const dragHand = (hand: Hand, e: RPE<HTMLElement>) => {
    if (ghostRef.current) return;
    dragged.current = true;
    soak.current = [];
    sfx('pickup');
    if (hand.kind === 'seed') setFarm(() => ({ seed: hand.crop }));
    const put = (x: number, y: number) => setGhost((g) => ({ hand, x, y, pouring: g?.pouring ?? false }));
    put(e.clientX, e.clientY);
    const at = { x: e.clientX, y: e.clientY };
    const beds = Array.from(document.querySelectorAll<HTMLElement>('.hs-farm .farm-bed'));
    const id = window.setInterval(() => {
      const i = beds.findIndex((b) => { const r = b.getBoundingClientRect(); return at.x > r.left && at.x < r.right && at.y > r.top - 12 && at.y < r.bottom + 6; });
      if (hand.kind === 'seed') { if (i >= 0) plant(i, hand.crop); return; }
      const on = i >= 0 && thirsty(now().plots[i]);
      if (on) {
        soak.current[i] = (soak.current[i] ?? 0) + 90;
        if (soak.current[i] >= 360) water(i);
      }
      setGhost((g) => (g && g.pouring !== (i >= 0) ? { ...g, pouring: i >= 0 } : g));
    }, 90);
    const mv = (ev: PointerEvent) => { at.x = ev.clientX; at.y = ev.clientY; put(ev.clientX, ev.clientY); };
    const up = () => {
      window.clearInterval(id);
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      setGhost(null);
      window.setTimeout(() => { dragged.current = false; }, 60);
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // ---------------- companions ----------------
  const guests = useMemo(() => visitors(farm, pet.counters.harvests ?? 0), [farm, pet.counters.harvests]);
  /** share a bit of the harvest with a shy guest; after three it wants to stay */
  const befriend = (id: BuddyId) => {
    const f = now();
    if (f.buddies[id] || meet) return;
    const got = treatFor(id, f.stock);
    if (!got) {
      sfx('hint');
      sayText(F.guestHungry[id]);
      if (joins()) brain.act('curious', 1200);
      return;
    }
    if (!every('befriend', 700)) return;
    const n = Math.min(TRUST, f.trust[id] + 1);
    setNibble((q) => ({ id, n: q.n + 1 }));
    sfx('munch');
    later(() => sfx('sparkle', { pitch: 1 + n * 0.12 }), 350);
    setFarm((q) => ({ stock: { ...q.stock, [got]: Math.max(0, (q.stock[got] ?? 0) - 1) }, trust: { ...q.trust, [id]: n } }));
    gain({ xp: 2, needs: { love: 2 } });
    if (joins()) { brain.act('loved', 900); }
    if (n >= TRUST) later(() => { sfx('special'); setMeet(id); }, 900);
  };
  const welcome = (id: BuddyId, name: string) => {
    setMeet(null);
    setFarm((f) => (f.buddies[id] ? {} : { buddies: { ...f.buddies, [id]: { name, love: 0, acc: null } }, active: id }));
    remember(id === 'bunny' ? 'newBunny' : 'newSnail');
    gain({ xp: 12, care: 8, needs: { love: 10, happy: 10 } });
    sfx('win');
    if (joins()) { emit('heart', 6, 60); brain.play([{ mood: 'excited', ms: 1200, run: () => { voice('excited'); sayText(F.hi(name)); } }, { mood: 'veryHappy', ms: 900 }]); }
  };
  // a guest that got its third treat just before the page was closed
  useEffect(() => {
    const f = now();
    const id = BUDDIES.find((b) => !f.buddies[b.id] && f.trust[b.id] >= TRUST)?.id;
    if (id) later(() => setMeet(id), 1200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const love = (id: BuddyId, n: number) => {
    const b = now().buddies[id];
    if (!b) return;
    const up = hearts(b.love + n) > hearts(b.love);
    setFarm((f) => (f.buddies[id] ? { buddies: { ...f.buddies, [id]: { ...f.buddies[id]!, love: f.buddies[id]!.love + n } } } : {}));
    count('palCare');
    if (up) {
      const h = hearts(b.love + n);
      gain({ xp: 8, care: 5 });
      store.toast(F.closer(b.name), h === HELPS ? F.helps : '♥'.repeat(h), id, 'unlock');
      if (h >= 5) remember('bestPals');
    }
  };
  const petBuddy = () => {
    const id = now().active;
    if (!id) return;
    if (petRef.current.asleep) { sfx('rustle'); return; }
    sfx('pet', { pitch: id === 'bunny' ? 1.5 : 1.2 });
    if (!every('buddyLove', 4000)) return;
    love(id, 1);
    gain({ xp: 1, needs: { love: 2, happy: 1 } });
    if (body.roomOf === roomRef.current && !brain.isLocked()) { emit('heart', 2, 40); if (body.mode === 'stand') brain.act('loved', 900); say('buddy', 0.4); }
  };
  const feedBuddy = (id: BuddyId, crop: CropId) => {
    if (!(now().stock[crop]! > 0)) return;
    const fav = BUDDIES.find((b) => b.id === id)!.fav === crop;
    setFarm((f) => ({ stock: { ...f.stock, [crop]: Math.max(0, (f.stock[crop] ?? 0) - 1) } }));
    sfx('crunch');
    later(() => sfx(fav ? 'happy' : 'sparkle'), 260);
    love(id, fav ? 5 : 3);
    gain({ xp: 2, needs: { love: 2 } });
  };
  const setActive = (id: BuddyId | null) => setFarm(() => ({ active: id }));
  const rename = (id: BuddyId, name: string) => setFarm((f) => ({ buddies: { ...f.buddies, [id]: { ...f.buddies[id]!, name } } }));
  const setAcc = (id: BuddyId, acc: AccId | null) => setFarm((f) => ({ buddies: { ...f.buddies, [id]: { ...f.buddies[id]!, acc } } }));

  // a good friend helps: now and then it waters a thirsty bed
  const help = useRef(() => {});
  help.current = () => {
    const f = now();
    const b = f.active ? f.buddies[f.active] : null;
    if (!b || hearts(b.love) < HELPS || petRef.current.asleep || errand.current || ghostRef.current) return;
    if (roomRef.current !== FARM || body.roomOf !== FARM) return;
    const i = f.plots.findIndex(thirsty);
    if (i < 0) return;
    errand.current = { x: (FARM + BEDS[i].x) * body.W, then: () => { if (water(i, 'pal')) sayText(F.helped(b.name)); } };
  };
  useEffect(() => {
    const id = window.setInterval(() => help.current(), 9000);
    return () => { window.clearInterval(id); errand.current = null; };
  }, []);
  useEffect(() => { errand.current = null; }, [pet.asleep, farm.active]);

  // ---------------- what to do next ----------------
  const plots = farm.plots;
  const tip = plots.some(ripe) ? F.tips.ripe
    : plots.some(thirsty) ? F.tips.thirsty
      : guests.length && treatFor(guests[0], farm.stock) ? F.tips.guest[guests[0]]
        : plots.some((p) => !p.crop) ? F.tips.empty
          : F.tips.growing(Math.min(...plots.map((p) => minsLeft(p))));

  return { farm, tip, ghost, tug, pops, pour, guests, nibble, meet, errand, anyRipe: plots.some(ripe), anyThirsty: plots.some(thirsty), tapPlot, tapHand, dragHand, befriend, welcome, petBuddy, feedBuddy, setActive, rename, setAcc, use: (crop: CropId) => setFarm((f) => ({ stock: { ...f.stock, [crop]: Math.max(0, (f.stock[crop] ?? 0) - 1) } })) };
}
