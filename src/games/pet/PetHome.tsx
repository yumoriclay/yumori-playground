import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as RME, type ReactNode, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { navigate } from '../../hooks/useHashRoute';
import GameHeader from '../../components/GameHeader';
import { ArtIcon } from '../../assets/art/art';
import { ALL_EXPRESSIONS } from '../../components/Yumori';
import { comboOf } from '../../data/foods';
import { activeEvents } from '../../data/events';
import { usePetStore } from './usePetStore';
import { usePetBrain, type PetMood, type Step } from './usePetBrain';
import PetCharacter, { FACE, type Gesture } from './PetCharacter';
import { PetBody } from './petBody';
import HouseRooms from './HouseRooms';
import { Ball, Balloon, Butterfly } from './HouseToys';
import { BedBar, Bitten, StoryCard, Thought, ToolShelf } from './HouseBars';
import { ToolArt } from './HouseArt';
import { BATH_TOOLS, FEET, ROOMS, SEAT, SPOTS, SWEET_TEETH, bathTip, cleanBath, comfort, potReady, roomFor, roomIndex, type RoomId, type SpotId, type Suds, type ToolId } from './house';
import type { HouseSave } from './petSave';
import { PLASTERS, STEPS, canCatch, caseOf, dayKey, fixClinic, targetOf, trayFor, type AilId, type ClinicSave } from './clinic';
import { clothesLayers } from './clothes';
import { wearById } from './wear';
import WardrobeSheet from './WardrobeSheet';
import BuddyPal from './Buddy';
import { BuddySheet, MeetBuddy } from './BuddySheet';
import FarmBar from './FarmBar';
import { SeedBag } from './FarmArt';
import { cropById, cropOfFood, type BuddyId } from './farm';
import { BEDS, useFarm } from './useFarm';
import { tintKey } from '../dress/dye';
import { FoodTray, MemoryBook, PlayMenu } from './PetSheets';
import TodaySheet, { GiftBox, type TodayTab } from './TodaySheet';
import PhotoStudio from './PhotoStudio';
import DecorBar from './DecorBar';
import { useDaily } from './useDaily';
import type { DecorTab } from './decor';
import ActivityShell, { activityReward } from './activities/ActivityShell';
import Peekaboo from './activities/Peekaboo';
import BubblePop from './activities/BubblePop';
import CatchStar from './activities/CatchStar';
import PatRhythm from './activities/PatRhythm';
import HideSeek from './activities/HideSeek';
import TrickSchool from './tricks/TrickSchool';
import { LEARNED, TRICKS, type TrickId } from './tricks/trickData';
import LittleDance from './activities/LittleDance';
import { ACTIVITIES, FAVORITES, NEEDS, PET_FOODS, decorById, type ActivityId, type NeedId, type PetFood } from './petData';
import '../../components/living/living.css';
import './pet.css';
import './house.css';

type Sheet = null | 'play' | 'today' | 'photo' | 'book' | 'wear' | 'pals';
type Want = NeedId | 'clinic';
const roomOfWant = (w: Want): RoomId => (w === 'clinic' ? 'clinic' : roomFor(w));
const CLINIC_IDS: ToolId[] = ['thermo', 'stetho', 'torch', 'cotton', 'pad', 'syrup', 'plaster'];
type Particle = { id: number; kind: 'heart' | 'star' | 'note' | 'crumb' | 'flower' | 'drop' | 'foam'; x: number; y: number };
type Held = { food: PetFood; bites: number; x: number; y: number; auto: boolean };
type Tool = { id: ToolId; x: number; y: number; auto: boolean };
const BITES = 3;
const SWEETS = ['sweet', 'magic', 'bakery'];
/** the little original tune of the record player (semitones above C) */
const TUNE = [0, 4, 7, null, 9, 7, 4, null, 2, 4, 7, 4, 2, 0, null, null, 0, 4, 7, 12, 9, null, 7, null, 4, 7, 4, 2, 0, null, null, null];

const ACTIVITY_VIEW: Record<ActivityId, typeof Peekaboo> = {
  peekaboo: Peekaboo, bubbles: BubblePop, catch: CatchStar, patRhythm: PatRhythm, hideSeek: HideSeek, dance: LittleDance,
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export default function PetHome() {
  const { t, sfx, voice, update, markPlayed, track, progress } = useApp();
  const reduced = useReducedMotion();
  const store = usePetStore();
  const { pet, mutate, gain, count, remember } = store;
  const level = store.level.level;
  const brain = usePetBrain(pet.needs, pet.asleep);
  const mood = brain.mood;

  const [sheet, setSheet] = useState<Sheet>(null);
  const [school, setSchool] = useState(false);
  const [activity, setActivity] = useState<ActivityId | null>(null);
  const [tilt, setTilt] = useState(0);
  const [speech, setSpeech] = useState<{ id: number; text: string } | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [wish, setWish] = useState<string | null>(null);
  const [focusSlot, setFocusSlot] = useState<string | null>(null);
  const [decorating, setDecorating] = useState(false);
  const [todayTab, setTodayTab] = useState<TodayTab>('today');
  const [held, setHeld] = useState<Held | null>(null);
  const [plate, setPlate] = useState<{ food: PetFood; bites: number } | null>(null);
  const [tool, setTool] = useState<Tool | null>(null);
  const [bath, setBath] = useState(cleanBath);
  const [room, setRoom] = useState(() => (pet.asleep ? 3 : pet.house.room));
  const [spot, setSpot] = useState<SpotId | null>(null);
  const [fridge, setFridge] = useState(false);
  const [music, setMusicOn] = useState(false);
  const [story, setStory] = useState<number | null>(null);
  const [stars, setStars] = useState(0);
  const [balloonN, setBalloonN] = useState(0);
  const [wantNeed, setWantNeed] = useState<Want | null>(null);
  const [cabinet, setCabinet] = useState(false);
  const [cureP, setCureP] = useState(0);
  const [pouring, setPouring] = useState<number | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0, u: 0, y: 150 });
  const [body] = useState(() => new PetBody());

  const stage = useRef<HTMLDivElement>(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const spotRef = useRef(spot);
  spotRef.current = spot;
  const heldRef = useRef(held);
  heldRef.current = held;
  const toolRef = useRef(tool);
  toolRef.current = tool;
  const bathRef = useRef(bath);
  bathRef.current = bath;
  const cureAcc = useRef(0);
  const lookBefore = useRef('');
  const lastBite = useRef(0);
  const tapBoost = useRef(0);
  const swing = useRef({ a: 0.05, v: 0, el: null as HTMLElement | null, best: 0 });
  const swipe = useRef<{ id: number; x: number; y: number; t: number; on: boolean } | null>(null);
  const swiped = useRef(0);
  const carryPt = useRef({ x: 0, y: 0, edge: 0 });
  const missed = useRef(0);
  const pid = useRef(1);
  const speechTimer = useRef(0);
  const holdTimers = useRef<number[]>([]);
  const handTimer = useRef(0);
  const tapTimes = useRef<number[]>([]);
  const pinchTimes = useRef<number[]>([]);
  const stim = useRef(0);
  const strokeStreak = useRef(0);
  const rate = useRef<Record<string, number>>({});
  const eating = useRef(false);
  const wasClean = useRef(true);
  const carrying = useRef(false);
  const lastFood = useRef<{ id: string; at: number } | null>(null);
  const autoNext = useRef(Date.now() + 6000);
  const petRef = useRef(pet);
  petRef.current = pet;

  const busy = !!activity || school || !!tool || !!held || story !== null || sheet !== null;
  const here: RoomId = ROOMS[room].id;
  const H = pet.house;
  const setHouse = useCallback((fn: (h: HouseSave) => Partial<HouseSave>) => mutate((p) => ({ ...p, house: { ...p.house, ...fn(p.house) } })), [mutate]);
  const setClinic = useCallback((fn: (c: ClinicSave) => Partial<ClinicSave>) => setHouse((h) => ({ clinic: { ...h.clinic, ...fn(h.clinic) } })), [setHouse]);
  /** put on something from the home clothes; a hat or suit from Dress Up makes room for it */
  const setWear = useCallback((id: string | null) => setHouse((h) => {
    const w = wearById(id);
    const outfit = { ...h.outfit };
    if (w) outfit.body = null;
    if (w?.hat) outfit.hat = null;
    return { wear: id, pajama: !!w?.sleep, outfit, ...(w?.sleep ? { sleepWear: w.id } : { dayWear: id }) };
  }), [setHouse]);
  /** is Yumori in the room we are looking at? (it stays in bed while asleep) */
  const present = () => body.roomOf === roomRef.current;

  /** true at most once per `ms` for a given key */
  const every = (key: string, ms: number) => {
    const now = Date.now();
    if (now - (rate.current[key] ?? 0) < ms) return false;
    rate.current[key] = now;
    return true;
  };

  const say = useCallback((key: string, chance = 1) => {
    if (Math.random() > chance) return;
    const lines = t.house.lines[key] ?? t.pet.lines[key];
    if (!lines?.length) return;
    window.clearTimeout(speechTimer.current);
    setSpeech({ id: pid.current++, text: pick(lines) });
    speechTimer.current = window.setTimeout(() => setSpeech(null), 2400);
  }, [t]);

  const emit = useCallback((kind: Particle['kind'], n: number, spread = 60) => {
    const add = Array.from({ length: n }, () => ({ id: pid.current++, kind, x: (Math.random() - 0.5) * spread * 2, y: -Math.random() * 20 }));
    setParticles((p) => [...p.slice(-20), ...add]);
    const ids = new Set(add.map((a) => a.id));
    window.setTimeout(() => setParticles((p) => p.filter((q) => !ids.has(q.id))), 1500);
  }, []);

  /** keep the playground's own counters (badges, missions) in step — never required */
  const legacy = useCallback((fn: (f: ReturnType<typeof useApp>['progress']['feed']) => Partial<ReturnType<typeof useApp>['progress']['feed']>) => {
    update((p) => ({ ...p, feed: { ...p.feed, ...fn(p.feed) } }));
  }, [update]);
  const friend = () => {
    if (every('friend', 4000)) legacy((f) => ({ friendship: f.friendship + 1 }));
  };

  // ---------------- the stage, the body and the camera ----------------
  const seat = useCallback((id: SpotId) => {
    const sp = SPOTS[id];
    const [a, b] = SEAT[id];
    const u = Math.min(body.W, body.H * 1.02) / 100;
    return { x: (roomIndex(sp.room) + sp.x) * body.W, y: -(a * body.H + b * u) };
  }, [body]);

  useLayoutEffect(() => {
    const el = stage.current!;
    let first = true;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const u = Math.min(w, h * 1.02) / 100;
      const y = Math.round(u * 40);
      body.resize(w, h, y);
      if (first) {
        first = false;
        if (petRef.current.asleep) {
          const s = seat('bed');
          body.place(s.x, s.y);
          setSpot('bed');
        } else body.place((roomRef.current + ROOMS[roomRef.current].x) * w);
        body.snapCam(roomRef.current * w);
      } else if (spotRef.current && body.mode === 'stand') {
        const s = seat(spotRef.current);
        body.place(s.x, s.y);
      }
      setSize({ w, h, u, y });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    body.start();
    return () => {
      ro.disconnect();
      body.stopLoop();
    };
  }, [body, seat]);
  useEffect(() => { body.amp = reduced ? 0 : 1; }, [body, reduced]);

  /** hop onto the sofa, into the tub, the bed, the trampoline or the swing */
  const mount = useCallback((id: SpotId, then?: () => void) => {
    if (spotRef.current === id && body.mode !== 'walk') {
      then?.();
      return;
    }
    const s = seat(id);
    const near = s.x + (body.x > s.x ? 1 : -1) * SPOTS[id].half * body.W * 0.55;
    setSpot(null);
    body.walk(near, 0.6, () => body.jumpTo(s.x, s.y, body.size * 0.4, () => {
      setSpot(id);
      sfx(id === 'tub' ? 'water' : id === 'tramp' ? 'boing' : 'place');
      then?.();
    }));
  }, [body, seat, sfx]);
  const leave = useCallback(() => {
    if (!spotRef.current) return;
    setSpot(null);
    body.walk((roomRef.current + (SPOTS[spotRef.current].x > 0.5 ? 0.3 : 0.7)) * body.W, 0.4);
  }, [body]);

  /** the camera slides over and Yumori walks along */
  const goRoom = useCallback((to: number, opts: { silent?: boolean; stay?: boolean; then?: () => void } = {}) => {
    const n = Math.max(0, Math.min(ROOMS.length - 1, to));
    const from = roomRef.current;
    body.camDrag = 0;
    if (n === from) {
      opts.then?.();
      return;
    }
    const dir = Math.sign(n - from);
    if (Math.abs(n - from) > 1) body.snapCam((n - dir) * body.W);
    body.camTarget = n * body.W;
    roomRef.current = n;
    setRoom(n);
    setFridge(false);
    setSheet(null);
    setStory(null);
    setFocusSlot(null);
    setWantNeed(null);
    setMusicOn(false);
    setBalloonN(0);
    setCabinet(false);
    sfx('slide');
    setHouse((h) => ({ room: n, seen: h.seen.includes(n) ? h.seen : [...h.seen, n] }));
    if (new Set([...petRef.current.house.seen, n]).size >= ROOMS.length) remember('houseTour');
    if (petRef.current.asleep || opts.stay) return;
    setSpot(null);
    if (body.mode === 'carry') return;
    if (Math.abs(body.x / body.W - (n + 0.5)) > 1.3 || body.mode === 'air') body.place((n - dir * 0.75 + 0.5) * body.W);
    body.walk((n + ROOMS[n].x) * body.W, 1.05, () => {
      if (opts.then) opts.then();
      else if (!opts.silent) say(ROOMS[n].id, 0.45);
    });
  }, [body, remember, say, setHouse, sfx]);

  // the swing keeps its own momentum, with or without a rider
  const swingGeo = () => {
    const u = Math.min(body.W, body.H * 1.02) / 100;
    const top = (0.2 - FEET) * body.H + 73.5 * u;
    const rest = -seat('swing').y;
    return { top, L: top - rest, x: seat('swing').x };
  };
  useEffect(() => body.tick((dt) => {
    const w = swing.current;
    const { L } = swingGeo();
    w.v += (-(1500 / Math.max(60, L)) * Math.sin(w.a) - w.v * 0.16) * dt;
    w.a += w.v * dt;
    if (Math.abs(w.a) < 0.02 && Math.abs(w.v) < 0.05 && body.wind === 0) w.v += 0.02 * dt;
    if (w.el) w.el.style.transform = `rotate(${(-w.a * 57.3).toFixed(2)}deg)`;
    // while carried to the edge of the room, the next room slides in
    if (body.mode === 'carry') {
      const r = stage.current?.getBoundingClientRect();
      if (r) {
        const c = carryPt.current;
        body.drag(c.x - r.left + body.cam, c.y - (r.bottom - FEET * body.H));
        const f = (c.x - r.left) / r.width;
        c.edge = f < 0.07 || f > 0.93 ? c.edge + dt : 0;
        if (c.edge > 0.5) {
          c.edge = -0.6;
          goRoom(roomRef.current + (f < 0.5 ? -1 : 1), { silent: true });
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [body, goRoom]);
  const pushSwing = () => {
    const w = swing.current;
    const dir = Math.abs(w.v) > 0.15 ? Math.sign(w.v) : 1;
    // the highest swing that still keeps Yumori inside the picture
    const { L } = swingGeo();
    const max = Math.max(0.3, Math.min(0.85, Math.asin(Math.min(0.75, (0.28 * body.W) / Math.max(60, L)))));
    const k = 1500 / Math.max(60, L);
    const fastest = Math.sqrt(Math.max(0, 2 * k * (Math.cos(w.a) - Math.cos(max))));
    w.v = dir * Math.min(fastest, Math.abs(w.v) + 0.5);
    const top = Math.acos(Math.max(-1, Math.min(1, Math.cos(w.a) - (w.v * w.v) / (2 * k)))) / max;
    sfx('whoosh', { pitch: 1 + top * 0.3 });
    if (every('swingLine', 2600)) { say('swing', 0.8); voice('laugh'); }
    gain({ xp: every('xpSwing', 4000) ? 1 : 0, needs: { happy: 2 } });
    if (top > 0.9) remember('highSwing');
  };
  const rideSwing = () => mount('swing', () => {
    body.ride(() => {
      const w = swing.current;
      const g = swingGeo();
      return { x: g.x + g.L * Math.sin(w.a), y: -(g.top - g.L * Math.cos(w.a)), angle: -w.a * 57.3 };
    });
    brain.hold('swinging');
    count('swings');
    pushSwing();
  });

  /** only a tap on the way down counts; tapping on the way up spoils that jump's timing */
  const tapTramp = () => {
    const up = body.vy < -120;
    tapBoost.current = up ? -1 : tapBoost.current === -1 ? -1 : performance.now();
  };
  // trampoline: each landing gives some speed back, a well-timed tap gives more
  const rideTramp = () => mount('tramp', () => {
    brain.hold('bouncing');
    missed.current = 0;
    const max = Math.sqrt(2 * 2500 * body.H * 0.6);
    const jump = (hit: number) => {
      const timed = performance.now() - tapBoost.current < 380;
      tapBoost.current = 0;
      missed.current = timed ? 0 : missed.current + 1;
      const v = Math.max(330, Math.min(max, timed ? hit * 1.1 + 110 : hit * 0.93));
      const n = Math.min(5, Math.floor((v / max) * 5.02));
      sfx('boing', { pitch: 0.8 + (v / max) * 0.7 });
      setStars(n);
      if (timed) emit('star', 2, 40);
      if (n >= 5) {
        window.setTimeout(() => {
          sfx('special');
          emit('star', 7, 90);
          say('topStar');
          voice('excited');
        }, (v / 2500) * 1000);
        remember('highJump');
        if (every('topStar', 6000)) {
          count('highJumps');
          gain({ xp: 6, care: 2, needs: { happy: 8, energy: -3 } });
        }
      } else if (every('trampJoy', 3000)) gain({ xp: 1, needs: { happy: 2, energy: -1 } });
      if (missed.current > 14) {
        setSpot(null);
        setStars(0);
        brain.release();
        window.setTimeout(() => body.mode === 'air' && body.walk((roomIndex('play') + 0.66) * body.W, 0.4), 0);
      }
      return v;
    };
    body.onLand = jump;
    body.leap(430);
    say('tramp');
  });
  useEffect(() => {
    // whatever held a pose ends when Yumori leaves the spot
    if (spot === 'swing' || spot === 'tramp') return;
    setStars(0);
    if (mood === 'swinging' || mood === 'bouncing') brain.release();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spot]);

  // ---------------- arrival ----------------
  useEffect(() => {
    markPlayed('feed');
    const s = petRef.current;
    const now = Date.now();
    const away = s.lastVisit ? now - s.lastVisit : 0;
    mutate((p) => ({ ...p, lastVisit: now, visits: p.visits + 1 }));
    remember('firstHello');
    const h = new Date().getHours();
    if (h >= 22 || h < 5) remember('nightOwl');
    if (!s.asleep && away > 20 * 60000) {
      window.setTimeout(() => {
        brain.play([{ mood: 'excited', ms: 1200, run: () => voice('excited') }, { mood: 'veryHappy', ms: 1100 }]);
        emit('heart', 5);
        if (away > 24 * 3600000) {
          say('missed');
          remember('missedYou');
        } else say('back');
      }, 500);
    } else if (!s.asleep) {
      window.setTimeout(() => {
        brain.act('waving', 1200);
        voice('hello');
        say('wave');
      }, 500);
    }
    return () => {
      holdTimers.current.forEach((id) => window.clearTimeout(id));
      window.clearInterval(handTimer.current);
      window.clearTimeout(speechTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // collectible faces from the original Feed game keep filling in
  useEffect(() => {
    const e = FACE[mood];
    if (!ALL_EXPRESSIONS.includes(e)) return;
    update((p) => (p.feed.expressions.includes(e) ? p : { ...p, feed: { ...p.feed, expressions: [...p.feed.expressions, e] } }));
  }, [mood, update]);

  // over-stimulation slowly calms down
  useEffect(() => {
    const id = window.setInterval(() => (stim.current = Math.max(0, stim.current - 1)), 700);
    return () => window.clearInterval(id);
  }, []);

  // ---------------- sequences ----------------
  const faintSequence = useCallback(() => {
    stim.current = 0;
    remember('firstDizzy');
    remember('firstFaint');
    count('faints');
    brain.play([
      { mood: 'dizzy', ms: 1300, lock: true, run: () => { voice('dizzy'); say('dizzy'); } },
      { mood: 'fainted', ms: 2000, lock: true, run: () => { voice('faint'); emit('star', 3, 40); } },
      { mood: 'recovering', ms: 1000, lock: true, run: () => { voice('recover'); emit('star', 4, 50); } },
      { mood: 'happy', ms: 900, run: () => say('recover') },
    ], true);
  }, [brain, count, emit, remember, say, voice]);

  const addStim = (n: number) => {
    stim.current += n;
    if (stim.current >= 16) faintSequence();
  };

  const wake = useCallback((early: boolean) => {
    const h0 = petRef.current.house;
    const cozy = comfort({ ...h0, teeth: h0.teeth >= 60 });
    mutate((p) => ({ ...p, asleep: false, updatedAt: Date.now(), house: { ...p.house, dark: false, blanket: false, story: false } }));
    if (!early && cozy >= 3) gain({ xp: 4 + cozy, care: cozy - 1, needs: { happy: cozy * 3, love: 4 } });
    remember('firstWake');
    const steps: Step[] = [
      { mood: 'waking', ms: 1300, lock: true, run: () => voice('yawn') },
      { mood: 'stretching', ms: 1000, run: () => voice('stretch') },
    ];
    if (early) steps.push({ mood: 'grumpy', ms: 1300, run: () => { say('wokeEarly'); voice('grumpy'); } });
    else steps.push({ mood: 'happy', ms: 900, run: () => say('woke') });
    brain.play(steps, true);
    window.setTimeout(leave, 2600);
  }, [brain, gain, leave, mutate, remember, say, voice]);

  const goSleep = useCallback((auto = false) => {
    const s = petRef.current;
    if (s.asleep) return;
    if (!auto && s.needs.energy > 85) {
      brain.act('excited', 1100);
      say('notSleepy');
      voice('excited');
      return;
    }
    setStory(null);
    const settle = () => brain.play([
      { mood: 'yawning', ms: 1200, lock: true, run: () => { voice('yawn'); say('yawn'); } },
      { mood: 'sleepy', ms: 700, lock: true, run: () => {
        mutate((p) => ({ ...p, asleep: true, updatedAt: Date.now() }));
        const h = petRef.current.house;
        if (comfort({ ...h, teeth: h.teeth >= 60 }) >= 5) remember('cozyNight');
        count('naps');
        remember('firstNap');
        legacy((f) => ({ naps: f.naps + 1 }));
        sfx('switch');
      } },
    ], true);
    const toBed = () => mount('bed', settle);
    if (roomRef.current === roomIndex('bed')) toBed();
    else goRoom(roomIndex('bed'), { then: toBed });
  }, [brain, count, goRoom, legacy, mount, mutate, remember, say, sfx, voice]);

  // energy comes back while sleeping; a full rest ends the nap
  useEffect(() => {
    if (!pet.asleep) return;
    const id = window.setInterval(() => {
      const s = petRef.current;
      if (s.needs.energy >= 100) wake(false);
      else gain({ needs: { energy: 2.2 + comfort({ ...s.house, teeth: s.house.teeth >= 60 }) * 0.5 } });
      if (Math.random() < 0.25) voice('snore');
    }, 1500);
    return () => window.clearInterval(id);
  }, [pet.asleep, gain, wake, voice]);

  // ---------------- touch ----------------
  const endHold = () => {
    holdTimers.current.forEach((id) => window.clearTimeout(id));
    holdTimers.current = [];
  };

  const onGesture = (g: Gesture) => {
    brain.touch();
    autoNext.current = Date.now() + 7000;
    const s = petRef.current;

    // cleanup gestures always go through, even mid-sequence
    if (g.kind === 'holdEnd') {
      const wasDizzyOrFainted = mood === 'dizzy' || mood === 'fainted';
      endHold();
      if (mood === 'fainted') {
        brain.play([
          { mood: 'fainted', ms: 600, lock: true },
          { mood: 'recovering', ms: 1100, lock: true, run: () => { voice('recover'); emit('star', 4, 50); } },
          { mood: 'happy', ms: 900, run: () => say('recover') },
        ], true);
      } else if (wasDizzyOrFainted) {
        brain.play([{ mood: 'dizzy', ms: 600, lock: true }, { mood: 'recovering', ms: 900, lock: true, run: () => voice('recover') }], true);
      } else if (!s.asleep) brain.act('happy', 700, false);
      return;
    }
    if (g.kind === 'handEnd') {
      window.clearInterval(handTimer.current);
      if (!s.asleep) {
        brain.release();
        brain.act('happy', 800);
      }
      return;
    }
    if (g.kind === 'carryEnd') {
      carrying.current = false;
      brain.release();
      // let go above the sofa, tub, bed, trampoline or swing: Yumori lands on it
      const target = (Object.keys(SPOTS) as SpotId[]).find((k) => roomIndex(SPOTS[k].room) === roomRef.current && Math.abs(body.frac - SPOTS[k].x) < SPOTS[k].half * 0.8 && body.y < seat(k).y + 14);
      if (target) {
        const at = seat(target);
        body.jumpTo(at.x, at.y, 8, () => {
          setSpot(target);
          sfx(target === 'tub' ? 'water' : 'place');
          if (target === 'tramp') rideTramp2.current();
          else if (target === 'swing') rideSwing2.current();
          else say(target === 'sofa' ? 'sofa' : target === 'exam' ? 'clinic' : target === 'tub' ? 'bath' : 'bed', 0.7);
        });
        return;
      }
      const high = body.y < -body.size * 0.5;
      let first = true;
      body.onLand = (hit) => {
        sfx(hit > 500 ? 'boing' : 'place', { pitch: 0.9 });
        if (first && hit > 700 && Math.random() < 0.3 && catchAil.current('bump')) { first = false; return hit * 0.3; }
        first = false;
        if (hit > 500 && every('land', 500)) brain.play([{ mood: 'surprised', ms: 500 }, { mood: 'laughing', ms: 800, run: () => say('drop', 0.6) }]);
        return hit > 620 ? hit * 0.32 : 0;
      };
      body.release();
      if (high) voice('jump');
      return;
    }
    if (g.kind === 'tiltEnd') {
      setTilt(0);
      return;
    }
    if (brain.isLocked() || eating.current || heldRef.current || toolRef.current) return;
    if (g.kind === 'tap' && spotRef.current === 'tramp') {
      tapTramp();
      return;
    }
    if (g.kind === 'tap' && spotRef.current === 'swing') {
      pushSwing();
      return;
    }
    if ((spotRef.current === 'tramp' || spotRef.current === 'swing') && g.kind !== 'carryStart' && g.kind !== 'carryMove') return;
    if (g.kind !== 'tilt' && g.kind !== 'carryMove') body.halt();

    // sleeping Yumori: gentle special reactions
    if (s.asleep) {
      if (g.kind === 'tap' && g.zone === 'belly') {
        voice('giggleSleep');
        emit('note', 2, 30);
        count('tickles');
        remember('sleepGiggle');
        return;
      }
      if (g.kind === 'handStart') {
        emit('heart', 3, 30);
        remember('dreamHand');
        count('hands');
        gain({ needs: { love: 3 } });
        window.clearInterval(handTimer.current);
        handTimer.current = window.setInterval(() => { emit('heart', 1, 20); gain({ needs: { love: 1 } }); }, 900);
        return;
      }
      if (g.kind === 'stroke') {
        gain({ needs: { love: 1 } });
        emit('heart', 1, 20);
        return;
      }
      if (g.kind === 'tap' || g.kind === 'holdStart' || g.kind === 'carryStart') wake(s.needs.energy < 50);
      return;
    }

    switch (g.kind) {
      case 'tap': {
        const now = Date.now();
        tapTimes.current = [...tapTimes.current.filter((x0) => now - x0 < 2500), now];
        const n = tapTimes.current.length;
        if (n >= 11) {
          tapTimes.current = [];
          faintSequence();
          return;
        }
        if (n >= 8) {
          brain.act('dizzy', 1300);
          voice('dizzy');
          say('dizzy');
          remember('firstDizzy');
          addStim(2);
          return;
        }
        if (g.zone === 'head') {
          if (n >= 4) {
            brain.act('excited', 1100);
            voice('excited');
            say('patMany', 0.7);
          } else {
            brain.act(Math.random() < 0.3 ? 'loved' : 'happy', 1000);
            voice(Math.random() < 0.5 ? 'happy' : 'love');
            say('pat', 0.6);
          }
          emit('heart', 2, 40);
          count('pats');
          remember('firstPat');
          gain({ xp: every('xpPat', 1200) ? 1 : 0, needs: { love: 2, happy: 1 } });
          legacy((f) => ({ pets: f.pets + 1 }));
          friend();
          addStim(n >= 4 ? 2 : 1);
        } else if (g.zone === 'cheek') {
          pinchTimes.current = [...pinchTimes.current.filter((x0) => now - x0 < 3000), now];
          if (pinchTimes.current.length >= 4) {
            pinchTimes.current = [];
            brain.act('grumpy', 1300);
            voice('grumpy');
            say('pinchMany');
          } else {
            brain.act('pinched', 800);
            voice('shy');
            say('pinch', 0.6);
            emit('heart', 1, 30);
          }
          count('pinches');
          remember('firstPinch');
          gain({ xp: every('xpPinch', 1500) ? 1 : 0, needs: { love: 1 } });
          addStim(1);
        } else if (g.zone === 'belly') {
          brain.act('laughing', 1000);
          voice('laugh');
          say('tickle', 0.6);
          emit('note', 2, 40);
          count('tickles');
          remember('firstTickle');
          gain({ xp: every('xpTickle', 1500) ? 1 : 0, needs: { happy: 3 } });
          addStim(2);
        } else if (g.zone === 'hand') {
          brain.act('waving', 1000);
          voice('hello');
          say('wave', 0.5);
        } else {
          const r = pick<PetMood>(['surprised', 'shy', 'curious']);
          brain.act(r, 900);
          voice(r === 'surprised' ? 'surprise' : r === 'shy' ? 'shy' : 'curious');
          say('poke', 0.5);
          addStim(1);
        }
        return;
      }
      case 'holdStart': {
        brain.hold('surprised');
        endHold();
        holdTimers.current.push(window.setTimeout(() => {
          brain.play([{ mood: 'dizzy', ms: 60000, lock: true }], true);
          voice('dizzy');
          say('dizzy');
          remember('firstDizzy');
        }, 1050));
        holdTimers.current.push(window.setTimeout(() => {
          brain.play([{ mood: 'fainted', ms: 60000, lock: true }], true);
          voice('faint');
          emit('star', 3, 40);
          remember('firstFaint');
          count('faints');
          stim.current = 0;
        }, 2550));
        return;
      }
      case 'handStart': {
        brain.hold('loved');
        voice('love');
        say('hand');
        emit('heart', 3, 40);
        count('hands');
        remember('firstHand');
        friend();
        let n = 0;
        window.clearInterval(handTimer.current);
        handTimer.current = window.setInterval(() => {
          emit('heart', 1, 30);
          if (n++ < 10) gain({ needs: { love: 1 }, xp: n % 3 === 0 ? 1 : 0 });
        }, 800);
        return;
      }
      case 'stroke': {
        if (g.zone === 'belly') {
          brain.act('laughing', 1100);
          if (every('vTickle', 900)) voice('laugh');
          say('tickle', 0.3);
          count('tickles');
          remember('firstTickle');
          gain({ needs: { happy: 2 } });
          addStim(1);
          return;
        }
        strokeStreak.current += 1;
        if (g.zone === 'head') {
          brain.act('relaxed', 1900);
          if (every('vHum', 1400)) voice('hum');
          say('stroke', 0.35);
          remember('firstStroke');
        } else {
          brain.act('relaxed', 1500);
          say('strokeBody', 0.3);
        }
        emit('heart', 1, 30);
        count('strokes');
        gain({ xp: every('xpStroke', 2000) ? 1 : 0, needs: { love: 2, happy: 1 } });
        stim.current = Math.max(0, stim.current - 2);
        friend();
        if (s.needs.energy < 45 && strokeStreak.current >= 5) {
          strokeStreak.current = 0;
          goSleep(true);
        }
        return;
      }
      case 'tilt':
        setTilt(g.amount);
        if (Math.abs(g.amount) > 0.7 && every('tiltLine', 2500)) {
          brain.act('curious', 1200);
          voice('curious');
          say('tilt', 0.7);
        }
        return;
      case 'carryStart':
        carrying.current = true;
        setSpot(null);
        body.grab();
        brain.hold('carried');
        voice('jump');
        say('carry', 0.8);
        count('carries');
        remember('firstCarry');
        gain({ needs: { happy: 2 } });
        return;
      case 'carryMove':
        carryPt.current = { ...carryPt.current, x: g.clientX, y: g.clientY };
        return;
    }
  };

  // ---------------- feeding: held to the mouth, bite by bite ----------------
  const mouthAt = () => {
    const r = body.squashEl?.querySelector('svg')?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height * 0.76, near: r.width * 0.42 } : { x: innerWidth / 2, y: innerHeight / 2, near: 60 };
  };
  const holdFood = (food: PetFood, x: number, y: number, bites = 0) => {
    const s = petRef.current;
    const crop = cropOfFood(food.id);
    if (crop && !(s.house.farm.stock[crop.id]! > 0)) return false;
    if (s.asleep) {
      say('sleepy');
      return false;
    }
    if (eating.current || heldRef.current || brain.isLocked()) return false;
    if (food.cat !== 'drink' && s.needs.hunger >= 96) {
      remember('tooFull');
      if (Math.random() < 0.4 && catchAil.current('tummy')) return false;
      brain.play([{ mood: 'sitting', ms: 1500, run: () => { say('full'); voice('yum'); } }]);
      return false;
    }
    sfx('pickup');
    body.halt();
    setPlate(null);
    setSheet(null);
    const h: Held = { food, bites, x, y, auto: false };
    heldRef.current = h;
    setHeld(h);
    lastBite.current = performance.now();
    if (!s.foods.includes(food.id) && !bites) { voice('curious'); say('new', 0.7); }
    return true;
  };
  const autoFeed = () => {
    const m = mouthAt();
    lastBite.current = performance.now() + 60;
    setHeld((h) => (h ? { ...h, auto: true, x: m.x, y: m.y + 14 } : h));
  };
  const pickFood = (food: PetFood, from: DOMRect, bites = 0) => {
    if (holdFood(food, from.left + from.width / 2, from.top + from.height / 2, bites)) window.setTimeout(autoFeed, 30);
  };
  const startDrag = (food: PetFood, e: RPE<HTMLElement>) => {
    if (!holdFood(food, e.clientX, e.clientY)) return;
    const mv = (ev: PointerEvent) => setHeld((h) => (h && !h.auto ? { ...h, x: ev.clientX, y: ev.clientY } : h));
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      const h = heldRef.current;
      if (!h || h.auto) return;
      const m = mouthAt();
      if (Math.hypot(h.x - m.x, h.y - m.y) < m.near * 1.7) autoFeed();
      else {
        // leftovers wait on the plate
        if (h.bites) setPlate({ food: h.food, bites: h.bites });
        heldRef.current = null;
        setHeld(null);
        brain.release();
        sfx('drop');
      }
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  /** while a snack is held: open wide when it is close, bite when it touches */
  const biteTick = () => {
    const h = heldRef.current;
    if (!h) return;
    const m = mouthAt();
    const d = Math.hypot(h.x - m.x, h.y - m.y);
    body.look = { x: (h.x - m.x) / 120, y: (h.y - m.y) / 120 };
    const now = performance.now();
    if (d < m.near && now - lastBite.current > 520) {
      lastBite.current = now;
      const n = h.bites + 1;
      const drink = h.food.cat === 'drink';
      heldRef.current = { ...h, bites: n };
      setHeld((q) => (q ? { ...q, bites: n } : q));
      brain.play([{ mood: drink ? 'drinking' : 'eating', ms: 470 }, { mood: 'opening', ms: 4000 }]);
      sfx(h.food.sound);
      emit(drink ? 'drop' : 'crumb', 4, 34);
      if (n >= BITES) {
        heldRef.current = null;
        setHeld(null);
        feed(h.food);
      }
    } else if (d < m.near * 2.6 && now - lastBite.current > 480 && mood !== 'opening') {
      brain.hold('opening');
      if (every('aah', 1500)) say('more', h.bites ? 0.5 : 0.2);
    } else if (d >= m.near * 2.6 && mood === 'opening') brain.hold('curious');
  };
  const biteRef = useRef(biteTick);
  biteRef.current = biteTick;
  useEffect(() => {
    if (!held) return;
    const id = window.setInterval(() => biteRef.current(), 90);
    return () => {
      window.clearInterval(id);
      body.look = null;
    };
  }, [!held, body]); // eslint-disable-line react-hooks/exhaustive-deps

  /** the last bite went down: reactions and rewards */
  const feed = (food: PetFood) => {
    const s = petRef.current;
    const drink = food.cat === 'drink';
    eating.current = true;
    const first = !s.foods.includes(food.id);
    const fav = FAVORITES.includes(food.id);
    const now = Date.now();
    const prev = lastFood.current && now - lastFood.current.at < 20000 ? lastFood.current.id : null;
    const combo = comboOf(prev, food.id);
    const crop = cropOfFood(food.id);
    if (crop) farming.use(crop.id);
    lastFood.current = combo ? null : { id: food.id, at: now };
    const wished = wish === food.id;

    const reaction: PetMood = fav ? 'veryHappy' : food.sound === 'sour' ? 'sour' : combo || wished ? 'loved' : 'happy';
    const steps: Step[] = [];
    if (!drink) steps.push({ mood: 'eating', ms: 620, lock: true, run: () => sfx(food.sound) });
    steps.push({
      mood: reaction, ms: 1500,
      run: () => {
        voice('gulp');
        window.setTimeout(() => voice(fav ? 'excited' : food.sound === 'sour' ? 'surprise' : 'yum'), 250);
        emit(fav || combo || wished ? 'heart' : 'star', fav ? 6 : 3, 60);
        if (fav) say('favorite');
        else if (combo) {
          window.clearTimeout(speechTimer.current);
          setSpeech({ id: pid.current++, text: t.feed.comboLine(t.feed.combos[combo.id]) });
          speechTimer.current = window.setTimeout(() => setSpeech(null), 2600);
        } else if (wished) say('wish');
        else if (food.sound === 'sour') say('sour');
        else if (crop) say('homegrown');
        else say(drink ? 'drink' : 'yum', first ? 0 : 0.7);
        eating.current = false;
        if (!drink) {
          const messy = Math.min(3, petRef.current.house.mess + (Math.random() < 0.75 ? 1 : 0));
          setHouse((h) => ({ mess: messy, teeth: Math.max(0, h.teeth - (SWEETS.includes(food.cat) ? SWEET_TEETH : 3)) }));
          if (messy >= 2) remember('messyCheeks');
          if (SWEETS.includes(food.cat) && petRef.current.house.teeth < 24 && Math.random() < 0.5) window.setTimeout(() => catchAil.current('tooth'), 2200);
        }

        // rewards
        const xp = 3 + (first ? 5 : 0) + (fav && !s.favorites.includes(food.id) ? 6 : 0) + (wished ? 4 : 0) + (combo ? 3 : 0);
        const care = 1 + (fav && !s.favorites.includes(food.id) ? 3 : 0) + (wished ? 3 : 0) + (combo ? 3 : 0);
        gain({ xp, care, needs: { hunger: food.fill, happy: (food.happy ?? 0) + (fav ? 8 : 0), energy: food.energy ?? 0 } });
        mutate((p) => ({
          ...p,
          foods: p.foods.includes(food.id) ? p.foods : [...p.foods, food.id],
          favorites: fav && !p.favorites.includes(food.id) ? [...p.favorites, food.id] : p.favorites,
        }));
        count(drink ? 'drinks' : 'feeds');
        remember(drink ? 'firstDrink' : 'firstFeed');
        if (fav) remember('firstFavorite');
        if (crop) remember('homeMeal');
        if (wished) {
          setWish(null);
          count('wishes');
          remember('wishGranted');
          legacy((f) => ({ wishes: (f.wishes ?? 0) + 1 }));
        }
        if (combo) {
          remember('secretPair');
          sfx('special');
          legacy((f) => ({ combos: [...(f.combos ?? []).filter((c) => c !== combo.id), combo.id] }));
        }
        legacy((f) => ({ fed: f.fed + 1, foodsTried: f.foodsTried.includes(food.id) ? f.foodsTried : [...f.foodsTried, food.id] }));
        friend();
        track('feed');
      },
    });
    brain.play(steps, true);
  };

  // ---------------- the vegetable garden and the companions ----------------
  const sayText = (text: string) => {
    window.clearTimeout(speechTimer.current);
    setSpeech({ id: pid.current++, text });
    speechTimer.current = window.setTimeout(() => setSpeech(null), 2600);
  };
  const daily = useDaily({ pet, petRef, store, setHouse });
  const readyBefore = useRef(daily.ready);
  useEffect(() => {
    if (daily.ready > readyBefore.current) store.toast(t.house.today.readyTitle, t.house.today.readySub, 'star');
    readyBefore.current = daily.ready;
  }, [daily.ready]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!daily.giftReady || petRef.current.asleep) return;
    const id = window.setTimeout(() => say('gift'), 3200);
    return () => window.clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const farming = useFarm({ pet, petRef, store, brain, body, roomRef, setHouse, say, sayText, emit, every });
  const onBuddyHop = useCallback(() => { if (every('buddyHop', 700)) sfx('boing', { pitch: 1.7 }); }, [sfx]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------------- things to hold: toothbrush, soap, shower, towel … ----------------
  const useTool = (id: ToolId, cx: number, cy: number, dist: number, dt: number) => {
    const r = body.squashEl?.querySelector('svg')?.getBoundingClientRect();
    if (!r) return;
    const vx = ((cx - r.left) / r.width) * 200;
    const vy = ((cy - r.top) / r.height) * 220;
    const over = vx > 0 && vx < 200 && vy > -10 && vy < 215;
    const b = bathRef.current;
    const put = (n: Partial<typeof b>) => {
      bathRef.current = { ...bathRef.current, ...n };
      setBath(bathRef.current);
    };
    if (CLINIC_IDS.includes(id)) {
      const kase = caseOf(petRef.current.house.clinic);
      const g = targetOf(id, kase);
      const mouth = id === 'thermo' || id === 'torch' || id === 'syrup';
      const near = Math.hypot(vx - g.x, vy - g.y) < g.r && body.mode === 'stand';
      if (!near) { if (mood === 'opening') brain.release(); return; }
      if (mouth) { if (mood !== 'opening' && !brain.isLocked()) brain.hold('opening'); }
      else if (!brain.isLocked() && every('clinicFace', 1300)) brain.act(id === 'cotton' ? 'pinched' : 'relaxed', 1200);
      const add = g.how === 'hold' ? dt * g.speed : dist * g.speed;
      if (add <= 0) return;
      if (id === 'stetho') { if (every('beat', 420)) { sfx('tap', { pitch: beat.current++ % 2 ? 1.25 : 1 }); emit('heart', 1, 20); } }
      else if (id === 'thermo') { if (every('warm', 380)) sfx('select', { pitch: 0.9 + cureAcc.current / 160 }); }
      else if (id === 'torch') { if (every('shine', 700)) sfx('twinkle'); }
      else if (g.how === 'rub') { if (every('dab', 300)) sfx('rustle'); }
      cureAcc.current = Math.min(100, cureAcc.current + add);
      setCureP(Math.round(cureAcc.current / 4) * 4);
      if (cureAcc.current >= 100) clinicStep(id);
      return;
    }
    if (id === 'brush') {
      const near = Math.hypot(vx - 100, vy - 164) < 48;
      if (near && mood !== 'brushing' && !brain.isLocked()) brain.hold('brushing');
      if (!near || dist < 0.5) return;
      const n = Math.min(100, b.brush + dist / 6.5);
      if (every('scrub', 210)) { sfx('rustle', { pitch: 1.5 + Math.random() * 0.3 }); emit('foam', 1, 26); }
      if (n < 100) { put({ brush: n }); return; }
      if (b.brush >= 100) return;
      put({ brush: 100 });
      stopTool();
      window.setTimeout(() => put({ brush: 0 }), 900);
      const fresh = petRef.current.house.teeth < 92;
      setHouse(() => ({ teeth: 100 }));
      brain.play([{ mood: 'veryHappy', ms: 1300, run: () => { sfx('sparkle'); emit('star', 5, 50); say('teeth'); voice('happy'); } }]);
      remember('cleanTeeth');
      const cl = petRef.current.house.clinic;
      if (cl.ail === 'tooth' && cl.step === 1) window.setTimeout(() => clinicStep('brush'), 900);
      else if (here === 'clinic') window.setTimeout(() => clinicStep('brush'), 900);
      if (fresh) { count('brushes'); gain({ xp: 6, care: 2, needs: { clean: 8 } }); }
      return;
    }
    if (id === 'napkin') {
      if (Math.hypot(vx - 100, vy - 166) > 60 || dist < 0.5) return;
      rubbed.current += dist;
      if (every('wipe', 260)) sfx('rustle');
      if (mood !== 'pinched' && every('wipeFace', 700)) brain.act('pinched', 600);
      if (rubbed.current > 90 && petRef.current.house.mess > 0) {
        rubbed.current = 0;
        const left = petRef.current.house.mess - 1;
        setHouse(() => ({ mess: left }));
        if (left <= 0) {
          stopTool();
          brain.play([{ mood: 'happy', ms: 1000, run: () => { sfx('sparkle'); say('wiped'); voice('love'); emit('heart', 3, 40); } }]);
          gain({ xp: 3, care: 1, needs: { clean: 5, love: 3 } });
        }
      }
      return;
    }
    if (!over) { body.wind = 0; return; }
    if (id === 'soap' || id === 'shampoo') {
      const cap = vy < 112;
      if (dist < 0.5) return;
      if (cap !== (id === 'shampoo')) return;
      const k: 'hair' | 'body' = cap ? 'hair' : 'body';
      const n = Math.min(100, b[k] + dist / 7);
      const next: Partial<typeof b> = { [k]: n };
      if (Math.random() < 0.4 && b.suds.filter((q) => q.cap === cap).length < 20) {
        // keep the foam on Yumori, not in the air around it
        const t0 = Math.max(-1, Math.min(1, (vx - 100) / (cap ? 82 : 46)));
        const y = cap ? Math.max(104 - Math.sqrt(1 - t0 * t0) * 84, Math.min(100, vy)) : Math.max(118, Math.min(194, vy));
        const inFace = !cap && y < 178 && Math.abs(t0) < 0.72;
        next.suds = [...b.suds, { id: pid.current++, x: 100 + t0 * (cap ? 80 : 45), y: inFace ? 182 + Math.random() * 10 : y, r: 7 + Math.random() * 7, cap }];
        if (every('foam', 150)) sfx('bubble', { pitch: 0.9 + Math.random() * 0.4 });
      }
      put(next);
      if (every('foamLine', 3500)) { say('foam', 0.7); voice(cap ? 'hum' : 'laugh'); }
      if (!brain.isLocked() && every('foamFace', 1300)) brain.act(cap ? 'relaxed' : 'laughing', 1200);
      if (n >= 100 && b[k] < 100) { sfx('sparkle'); stopTool(); }
      return;
    }
    if (id === 'shower') {
      if (every('water', 480)) sfx('water');
      if (every('dropFx', 160)) emit('drop', 1, 40);
      const wet = Math.min(100, b.wet + dt * 45);
      const before = b.suds.length;
      let suds = b.suds;
      rinseAcc.current += dt * 9;
      if (before && rinseAcc.current >= 1) {
        const n = Math.floor(rinseAcc.current);
        rinseAcc.current -= n;
        suds = [...b.suds].sort((p, q) => Math.abs(p.x - vx) - Math.abs(q.x - vx)).slice(n);
      }
      put({ wet, suds });
      if (!brain.isLocked() && every('showerFace', 1400)) brain.act('relaxed', 1300);
      if (before && !suds.length) {
        const good = (b.body + b.hair) / 200;
        const dirty = petRef.current.needs.clean < 90;
        gain({ xp: dirty ? Math.round(10 * good) : 2, care: dirty && good > 0.6 ? 3 : 0, needs: { clean: Math.round(100 * good), happy: 6 } });
        setHouse(() => ({ mess: 0 }));
        if (good > 0.6) { count('baths'); remember('firstBath'); wasClean.current = false; }
        stopTool();
        sfx('sparkle');
        emit('star', 6, 60);
        say('bathDone');
        voice('excited');
      }
      return;
    }
    // towel and dryer
    if (b.wet <= 0) return;
    if (id === 'dryer') {
      body.wind = vx < 100 ? 1 : -1;
      if (!brain.isLocked() && every('dryFace', 1200)) brain.act('relaxed', 1150);
    } else {
      if (dist < 0.5) return;
      if (every('rub', 260)) { sfx('rustle'); body.nudgeCap(Math.random() < 0.5 ? 90 : -90); }
      if (!brain.isLocked() && every('rubFace', 1100)) brain.act('laughing', 900);
    }
    const wet = Math.max(0, b.wet - (id === 'dryer' ? dt * 34 : dist / 6));
    put({ wet });
    if (wet <= 0) {
      stopTool();
      put({ body: 0, hair: 0, brush: 0 });
      if (!wasClean.current) {
        wasClean.current = true;
        remember('fluffyBath');
        gain({ xp: 4, care: 2, needs: { happy: 6, love: 4 } });
      }
      brain.play([{ mood: 'veryHappy', ms: 1400, run: () => { sfx('sparkle'); say('fluffy'); voice('happy'); emit('heart', 4, 50); } }]);
      if (spotRef.current === 'tub') window.setTimeout(leave, 1500);
    }
  };
  // ---------------- the little clinic ----------------
  const beat = useRef(0);
  /** a small funny problem begins; false when Yumori just had one */
  const catchAil = useRef<(id: AilId) => boolean>(() => false);
  catchAil.current = (id) => {
    const s = petRef.current;
    if (s.asleep || !canCatch(s.house.clinic)) return false;
    setClinic(() => ({ ail: id, at: Date.now(), step: 0, ...(id === 'bump' ? { plaster: null } : {}) }));
    brain.play([{ mood: id === 'cold' ? 'sneezing' : id === 'tummy' ? 'sitting' : 'sad', ms: 1500, run: () => { voice(id === 'cold' ? 'sneeze' : 'sad'); say(`ail_${id}`); } }]);
    if (roomRef.current !== roomIndex('clinic')) window.setTimeout(() => setWantNeed('clinic'), 1800);
    return true;
  };
  /** a tool has done its job: the right one moves the treatment on */
  const clinicStep = (id: ToolId) => {
    stopTool();
    const cl = petRef.current.house.clinic;
    const kase = caseOf(cl);
    if (!kase) {
      brain.play([{ mood: 'laughing', ms: 1000, run: () => { say('healthy'); voice('laugh'); emit('heart', 2, 40); } }]);
      return;
    }
    if (STEPS[kase][cl.step] !== id) {
      brain.play([{ mood: 'curious', ms: 1300, run: () => { say('notThat'); sfx('hint'); } }]);
      return;
    }
    const last = cl.step + 1 >= STEPS[kase].length;
    const R: Partial<Record<ToolId, Step[]>> = {
      thermo: [{ mood: 'happy', ms: 1100, run: () => say('temp') }],
      stetho: [{ mood: 'loved', ms: 1200, run: () => { say('heartbeat'); emit('heart', 4, 40); } }],
      torch: [{ mood: 'opening', ms: 900, run: () => say('aah') }, { mood: 'happy', ms: 500 }],
      cotton: [{ mood: kase === 'cold' ? 'happy' : 'pinched', ms: 1200, run: () => say(kase === 'cold' ? 'noseClean' : 'dab') }],
      pad: [{ mood: 'relaxed', ms: 1400, run: () => { say('pad'); voice('hum'); } }],
      syrup: [{ mood: 'drinking', ms: 600, run: () => voice('gulp') }, { mood: 'sour', ms: 800 }, { mood: 'veryHappy', ms: 900, run: () => say('syrup') }],
      plaster: [{ mood: 'surprised', ms: 400, run: () => sfx('equip') }, { mood: 'loved', ms: 1100, run: () => { say('plasterOn'); voice('love'); } }],
    };
    const steps: Step[] = [...(R[id] ?? [])];
    sfx('correct');
    if (id === 'syrup') remember('braveSyrup');
    if (id === 'plaster') {
      remember('firstPlaster');
      setClinic((c) => ({ ail: null, plaster: { kind: ((c.plaster?.kind ?? Math.floor(Math.random() * PLASTERS)) + 1) % PLASTERS, at: Date.now() } }));
    }
    if (!last) {
      setClinic((c) => ({ step: c.step + 1 }));
      gain({ xp: 1 });
      brain.play(steps, true);
      return;
    }
    const cured = kase === 'check' || cl.cured.includes(kase) ? cl.cured : [...cl.cured, kase];
    setClinic(() => ({ ail: null, step: 0, last: Date.now(), cured, day: dayKey() }));
    count(kase === 'check' ? 'checkups' : 'cures');
    gain({ xp: 10, care: 5, needs: { happy: 10, love: 6 } });
    if (kase === 'check') remember('firstCheckup');
    if (cured.length >= 4) remember('allBetter');
    if (kase !== 'check' && (petRef.current.counters.cures ?? 0) + 1 === 3) store.toast(t.house.wardrobe.names.doctor, t.house.clinic.gift, 'hanger', 'unlock');
    steps.push({ mood: 'veryHappy', ms: 1400, run: () => { sfx('special'); emit('star', 7, 70); say(kase === 'check' ? 'healthy' : 'cured'); voice('excited'); } });
    brain.play(steps, true);
    window.setTimeout(() => { if (spotRef.current === 'exam' && !toolRef.current) leave(); }, 4200);
  };
  // little problems pass by themselves after a while
  useEffect(() => {
    const id = window.setInterval(() => {
      const c = petRef.current.house.clinic;
      const n = fixClinic(c);
      if (n.ail !== c.ail || n.plaster !== c.plaster) setClinic(() => n);
    }, 20000);
    return () => window.clearInterval(id);
  }, [setClinic]);

  const rubbed = useRef(0);
  const rinseAcc = useRef(0);
  const toolPath = useRef(0);
  const toolT0 = useRef(0);
  const useToolRef = useRef(useTool);
  useToolRef.current = useTool;
  const stopTool = () => {
    toolRef.current = null;
    setTool(null);
    body.wind = 0;
    cureAcc.current = 0;
    setCureP(0);
    if (mood === 'brushing' || mood === 'opening') brain.release();
  };
  /** where a tool goes when it works by itself (after a tap) */
  const autoPoint = (id: ToolId, time: number) => {
    const r = body.squashEl?.querySelector('svg')?.getBoundingClientRect();
    if (!r) return null;
    const w = Math.sin(time * 9);
    if (CLINIC_IDS.includes(id)) {
      const g = targetOf(id, caseOf(petRef.current.house.clinic));
      return { x: r.left + ((g.x + (g.how === 'rub' ? w * 22 : 0)) / 200) * r.width, y: r.top + (g.y / 220) * r.height };
    }
    const P: Partial<Record<ToolId, [number, number]>> = {
      brush: [100 + w * 20, 164], napkin: [100 + w * 32, 166], shampoo: [100 + w * 66, 52 + Math.cos(time * 5) * 26], soap: [100 + w * 44, 158 + Math.cos(time * 4) * 28],
      shower: [100 + Math.sin(time * 2.4) * 64, 20], towel: [100 + w * 56, 110 + Math.cos(time * 3) * 62], dryer: [time % 3 < 1.5 ? 12 : 188, 60 + Math.sin(time * 3) * 34],
    };
    const [vx, vy] = P[id] ?? [100, 110];
    return { x: r.left + (vx / 200) * r.width, y: r.top + (vy / 220) * r.height };
  };
  useEffect(() => body.tick((dt) => {
    const tl = toolRef.current;
    if (!tl) return;
    const time = (performance.now() - toolT0.current) / 1000;
    if (tl.auto) {
      const at = autoPoint(tl.id, time);
      if (!at || time > 9) { stopRef.current(); return; }
      const d = Math.hypot(at.x - tl.x, at.y - tl.y);
      const nx = tl.x + (at.x - tl.x) * Math.min(1, dt * 11);
      const ny = tl.y + (at.y - tl.y) * Math.min(1, dt * 11);
      toolPath.current += d < 90 ? Math.hypot(nx - tl.x, ny - tl.y) * 1.35 : 0;
      toolRef.current = { ...tl, x: nx, y: ny };
      setTool(toolRef.current);
    }
    const dist = toolPath.current;
    toolPath.current = 0;
    const c = toolRef.current;
    if (c) useToolRef.current(c.id, c.x, c.y, dist, dt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [body]);
  const stopRef = useRef(stopTool);
  stopRef.current = stopTool;

  const grabTool = (id: ToolId, e: RPE<HTMLButtonElement> | null, from: DOMRect) => {
    if (petRef.current.asleep) {
      say('sleepy');
      return;
    }
    if (brain.isLocked() || eating.current || heldRef.current) return;
    const x0 = e?.clientX ?? from.left + from.width / 2;
    const y0 = e?.clientY ?? from.top;
    sfx('pickup');
    rubbed.current = 0;
    toolPath.current = 0;
    toolT0.current = performance.now();
    const begin = { id, x: x0, y: y0, auto: false };
    toolRef.current = begin;
    setTool(begin);
    // washing happens in the tub, teeth at the sink — Yumori gets there by itself
    if (here === 'clinic') { if (spotRef.current !== 'exam') mount('exam'); }
    else if (here === 'bath' && id !== 'brush' && id !== 'napkin' && spotRef.current !== 'tub' && !(id === 'towel' || id === 'dryer')) mount('tub');
    else if (id === 'brush' && spotRef.current !== 'tub') body.walk((roomIndex('bath') + 0.34) * body.W, 0.7);
    else body.halt();
    const goAuto = () => {
      const c = toolRef.current;
      if (!c) return;
      toolT0.current = performance.now();
      toolRef.current = { ...c, auto: true };
      setTool(toolRef.current);
    };
    if (!e) {
      window.setTimeout(goAuto, 60);
      return;
    }
    let moved = 0;
    const mv = (ev: PointerEvent) => {
      const c = toolRef.current;
      if (!c || c.auto) return;
      const d = Math.hypot(ev.clientX - c.x, ev.clientY - c.y);
      moved += d;
      toolPath.current += d;
      toolRef.current = { ...c, x: ev.clientX, y: ev.clientY };
      setTool(toolRef.current);
    };
    const up = () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (!toolRef.current || toolRef.current.auto) return;
      if (moved < 12) goAuto();
      else stopRef.current();
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };

  // foam and water left on Yumori slowly go away by themselves outside the tub
  useEffect(() => {
    const id = window.setInterval(() => {
      const b = bathRef.current;
      if (toolRef.current || spotRef.current === 'tub' || (!b.wet && !b.suds.length)) return;
      const n = { ...b, wet: Math.max(0, b.wet - (wearById(petRef.current.house.wear)?.dry ? 12 : 3)), suds: b.suds.slice(1) };
      if (!n.wet && !n.suds.length) Object.assign(n, { body: 0, hair: 0 });
      bathRef.current = n;
      setBath(n);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // ---------------- things in the rooms ----------------
  const wakeOr = (fn: () => void) => {
    if (petRef.current.asleep) {
      if (roomRef.current === roomIndex('bed')) say('sleepy');
      else { store.toast(t.house.hints.browsing, t.house.rooms.bed, 'moon'); }
      return;
    }
    if (brain.isLocked() || eating.current || body.mode === 'carry') return;
    fn();
  };
  const doBed = (id: 'pajama' | 'story' | 'blanket' | 'light' | 'sleep') => {
    const h = petRef.current.house;
    const asleep = petRef.current.asleep;
    if (id === 'light') {
      sfx('switch');
      setHouse(() => ({ dark: !h.dark }));
      if (!h.dark && !asleep) {
        say('dark', 0.8);
        // tucked in and tired: the dark does the rest
        if (spotRef.current === 'bed' && petRef.current.needs.energy <= 70) window.setTimeout(() => { if (petRef.current.house.dark && spotRef.current === 'bed') goSleep(false); }, 1500);
      }
      return;
    }
    if (id === 'sleep') {
      if (asleep) wake(petRef.current.needs.energy < 50);
      else goSleep(false);
      return;
    }
    if (id === 'blanket' && asleep) {
      sfx('rustle');
      setHouse(() => ({ blanket: !h.blanket }));
      return;
    }
    wakeOr(() => {
      if (id === 'pajama') {
        sfx('rustle');
        body.squash(2.4);
        const on = !h.pajama;
        window.setTimeout(() => {
          setWear(on ? h.sleepWear : h.dayWear);
          sfx('equip');
          emit('star', 4, 50);
        }, 260);
        brain.play([{ mood: 'surprised', ms: 320 }, { mood: on ? 'loved' : 'happy', ms: 1300, run: () => { voice('love'); if (on) say('pajama'); } }]);
      } else if (id === 'story') {
        mount('bed', () => {
          setStory(petRef.current.counters.stories ?? 0);
          brain.hold('listening');
          sfx('open');
        });
      } else {
        mount('bed', () => {
          sfx('rustle');
          setHouse(() => ({ blanket: !h.blanket }));
          if (!h.blanket) brain.play([{ mood: 'relaxed', ms: 1500, run: () => { say('tuck'); voice('hum'); emit('heart', 2, 30); } }]);
        });
      }
    });
  };
  const endStory = () => {
    setStory(null);
    setHouse(() => ({ story: true }));
    count('stories');
    remember('bedtimeStory');
    gain({ xp: 6, care: 2, needs: { love: 6, happy: 4 } });
    sfx('sparkle');
    brain.play([{ mood: 'yawning', ms: 1300, run: () => voice('yawn') }, { mood: 'sleepy', ms: 2600, run: () => say('yawn') }]);
  };
  const doPot = (i: number) => wakeOr(() => {
    const p = petRef.current.house.pots[i];
    if (pouring !== null || !p) return;
    setSpot(null);
    // afterwards Yumori steps back, so the other pots stay in reach
    const stepBack = () => window.setTimeout(() => { if (present() && !spotRef.current && !petRef.current.asleep && body.mode === 'stand') body.walk((roomIndex('garden') + 0.68) * body.W, 0.45); }, 1300);
    body.walk((roomIndex('garden') + 0.12 + i * 0.17 + 0.21) * body.W, 0.6, () => {
      if (p.stage >= 3) {
        sfx('harvest');
        setHouse((h) => ({ pots: h.pots.map((q, k) => (k === i ? { stage: 0, at: 0 } : q)) }));
        count('blooms');
        gain({ xp: 6, care: 4, needs: { happy: 6 } });
        emit('flower', 6, 60);
        brain.act('loved', 1500);
        voice('love');
        say('bloom');
        stepBack();
        return;
      }
      if (!potReady(p)) {
        say('potWait');
        brain.act('curious', 1200);
        sfx('hint');
        stepBack();
        return;
      }
      setPouring(i);
      brain.act('playing', 1300);
      sfx('water');
      window.setTimeout(() => sfx('water'), 480);
      window.setTimeout(() => {
        setPouring(null);
        sfx('grow');
        const st = p.stage + 1;
        setHouse((h) => ({ pots: h.pots.map((q, k) => (k === i ? { stage: st, at: Date.now() } : q)) }));
        gain({ xp: 3, needs: { happy: 3 } });
        if (st >= 3) {
          remember('firstBloom');
          brain.act('veryHappy', 1300);
          voice('excited');
          say('bloom');
        } else {
          brain.act('happy', 900);
          say('watered', 0.8);
        }
        stepBack();
      }, 1300);
    });
  });
  const act = (id: string) => {
    if (Date.now() - swiped.current < 350) return;
    if (id.startsWith('bed') && id.length === 4) return farming.tapPlot(Number(id[3]));
    if (id.startsWith('guest:')) return farming.befriend(id.slice(6) as BuddyId);
    if (id === 'gift') { sfx('open'); setTodayTab('today'); setSheet('today'); return; }
    if (id === 'hutch') { sfx('tap'); setSheet('pals'); return; }
    if (id.startsWith('pot')) return doPot(Number(id.slice(3)));
    switch (id) {
      case 'lamp': sfx('switch'); setHouse((h) => ({ lamp: !h.lamp })); return;
      case 'light': return doBed('light');
      case 'book': sfx('open'); setSheet('book'); return;
      case 'cabinet': sfx(cabinet ? 'place' : 'open'); setCabinet(!cabinet); if (!cabinet && !petRef.current.asleep && !brain.isLocked()) { brain.act('curious', 1200); say('cabinet'); } return;
      case 'exam': return wakeOr(() => (spot === 'exam' ? leave() : mount('exam', () => { brain.act('happy', 900); say('clinic'); })));
      case 'eyes': return wakeOr(() => { leave(); sfx('select'); brain.play([{ mood: 'curious', ms: 900 }, { mood: 'happy', ms: 1300, run: () => { say('eyes'); voice('curious'); gain({ xp: every('xpEyes', 9000) ? 1 : 0, needs: { happy: 2 } }); } }]); });
      case 'height': return wakeOr(() => {
        setSpot(null);
        body.walk((roomIndex('clinic') + 0.8) * body.W, 0.6, () => {
          sfx('pickup');
          body.squash(-1.6);
          brain.act('stretching', 1400);
          window.clearTimeout(speechTimer.current);
          setSpeech({ id: pid.current++, text: t.house.clinic.tall(6 + Math.floor(level / 2)) });
          speechTimer.current = window.setTimeout(() => setSpeech(null), 2600);
        });
      });
      case 'puddle': return wakeOr(() => {
        setSpot(null);
        const x = (roomIndex('garden') + 0.86) * body.W;
        body.walk(x - body.W * 0.2, 0.7, () => body.jumpTo(x, 0, body.size * 0.6, () => {
          sfx('water');
          emit('drop', 10, 80);
          body.squash(2.2);
          if (wearById(petRef.current.house.wear)?.rain) {
            count('puddles');
            remember('puddleSplash');
            brain.act('laughing', 1200);
            voice('laugh');
            say('puddleDry');
            gain({ xp: every('xpPuddle', 6000) ? 3 : 0, care: every('carePuddle', 60000) ? 1 : 0, needs: { happy: 6 } });
          } else {
            bathRef.current = { ...bathRef.current, wet: 80 };
            setBath(bathRef.current);
            brain.act('surprised', 1100);
            voice('surprise');
            say('puddleWet');
            gain({ needs: { happy: 4, clean: -6 } });
          }
        }));
      });
      case 'arcade': return wakeOr(() => { sfx('select'); setSheet('play'); });
      case 'music':
        sfx('switch');
        setMusicOn((m) => !m);
        if (!music) wakeOr(() => { leave(); brain.play([{ mood: 'dancing', ms: 3000, run: () => { emit('note', 3, 50); say('music'); } }, { mood: 'dancing', ms: 3000 }, { mood: 'happy', ms: 700 }]); gain({ needs: { happy: 4 } }); });
        return;
      case 'sofa': return wakeOr(() => (spot === 'sofa' ? leave() : mount('sofa', () => { brain.play([{ mood: 'sitting', ms: 2600, run: () => { say('sofa'); voice('hum'); } }, { mood: 'relaxed', ms: 2600 }]); gain({ needs: { love: 2, energy: 2 } }); })));
      case 'fridge':
        sfx(fridge ? 'place' : 'open');
        setFridge(!fridge);
        if (!fridge && !petRef.current.asleep) {
          body.walk((roomIndex('kitchen') + 0.5) * body.W, 0.6);
          brain.act('excited', 900);
          voice('happy');
        }
        return;
      case 'plate':
        if (plate) { const r = stage.current!.getBoundingClientRect(); pickFood(plate.food, new DOMRect(r.left + r.width * 0.84, r.bottom - 80, 20, 20), plate.bites); }
        return;
      case 'stove': return wakeOr(() => { sfx('bubble'); body.walk((roomIndex('kitchen') + 0.52) * body.W, 0.6, () => { brain.act('curious', 1300); say('kitchen'); }); });
      case 'mirror': return wakeOr(() => body.walk((roomIndex('bath') + 0.26) * body.W, 0.6, () => { brain.act(petRef.current.house.pajama ? 'shy' : 'waving', 1400); voice('happy'); }));
      case 'tub': return wakeOr(() => (spot === 'tub' ? leave() : mount('tub', () => { say('bath'); brain.act('happy', 900); })));
      case 'bed': return wakeOr(() => (spot === 'bed' ? leave() : mount('bed', () => { say('bed'); brain.act('relaxed', 1600); })));
      case 'tramp':
        if (spot === 'tramp') { tapTramp(); return; }
        return wakeOr(rideTramp);
      case 'swing':
        if (spot === 'swing') { pushSwing(); return; }
        return wakeOr(rideSwing);
    }
  };
  const actRef = useRef(act);
  actRef.current = act;
  const actStable = useCallback((id: string) => actRef.current(id), []);
  const rideTramp2 = useRef(rideTramp);
  rideTramp2.current = rideTramp;
  const rideSwing2 = useRef(rideSwing);
  rideSwing2.current = rideSwing;

  // the record player hums its own small tune while we stay in the living room
  useEffect(() => {
    if (!music) return;
    let i = 0;
    const id = window.setInterval(() => {
      const n = TUNE[i++ % TUNE.length];
      if (n !== null) sfx('catch', { pitch: 2 ** (n / 12) });
      if (i % 8 === 0) emit('note', 1, 30);
      if (i > TUNE.length * 3) setMusicOn(false);
    }, 330);
    return () => window.clearInterval(id);
  }, [music, emit, sfx]);

  // ---------------- swipe between rooms ----------------
  const swipeDown = (e: RPE<HTMLDivElement>) => {
    if ((e.target as Element).closest('.pet-char, .hs-ball, .hs-balloon, .hs-butterfly, .hs-buddy, .pet-wish, .hs-story')) return;
    swipe.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), on: false };
  };
  const swipeMove = (e: RPE<HTMLDivElement>) => {
    onStageMove(e);
    const w = swipe.current;
    if (!w || w.id !== e.pointerId) return;
    const dx = e.clientX - w.x;
    if (!w.on && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - w.y)) {
      w.on = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (w.on) {
      const end = (room === 0 && dx > 0) || (room === ROOMS.length - 1 && dx < 0);
      body.camDrag = -dx * (end ? 0.22 : 1);
    }
  };
  const swipeUp = (e: RPE<HTMLDivElement>) => {
    const w = swipe.current;
    if (!w || w.id !== e.pointerId) return;
    swipe.current = null;
    if (!w.on) return;
    swiped.current = Date.now();
    const dx = e.clientX - w.x;
    const v = dx / Math.max(1, performance.now() - w.t);
    body.camDrag = 0;
    if (e.type !== 'pointercancel' && (Math.abs(dx) > body.W * 0.22 || (Math.abs(v) > 0.45 && Math.abs(dx) > 30))) {
      const to = room - Math.sign(dx);
      if (to >= 0 && to < ROOMS.length) {
        goRoom(to);
      }
    }
  };

  // ---------------- autonomous life ----------------
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = petRef.current;
      if (busy || carrying.current || eating.current || brain.isLocked() || body.mode !== 'stand' || !present()) return;
      if (Date.now() < autoNext.current || brain.idleFor() < 6000) return;
      autoNext.current = Date.now() + 7000 + Math.random() * 8000;
      if (s.asleep) return;
      if (s.needs.energy < 18) {
        goSleep(true);
        return;
      }
      const ail = s.house.clinic.ail;
      if (ail && Math.random() < 0.5) {
        const at = roomRef.current === roomIndex('clinic');
        if (at && spotRef.current !== 'exam') { mount('exam', () => say(`ail_${ail}`)); return; }
        brain.act(ail === 'cold' ? 'sneezing' : ail === 'tummy' ? 'sitting' : 'sad', 1500);
        voice(ail === 'cold' ? 'sneeze' : 'sad');
        say(!at && every('wantClinic', 40000) ? 'wantClinic' : `ail_${ail}`);
        if (!at && !wish && !wantNeed) setWantNeed('clinic');
        return;
      }
      // Yumori sometimes thinks of a treat
      const low = ([['hunger', 38], ['energy', 34], ['clean', 40], ['happy', 38], ['love', 34]] as [NeedId, number][]).filter(([k, lim]) => s.needs[k] < lim).sort((a, b2) => s.needs[a[0]] - s.needs[b2[0]])[0]?.[0] ?? null;
      const R = ROOMS[roomRef.current].id;
      // a need Yumori can take care of itself right here, or ask for politely
      if (low && Math.random() < 0.6) {
        if (roomFor(low) === R) {
          if (low === 'energy') { goSleep(true); return; }
          if (low === 'hunger') { leave(); body.walk((roomIndex('kitchen') + 0.3) * body.W, 0.45, () => { brain.act('hungry', 2400); voice('hungry'); say('hungry'); }); return; }
          if (low === 'clean') { mount('tub', () => { brain.act('curious', 1500); say('grumpy'); }); return; }
          if (low === 'happy') { rideTramp2.current(); return; }
          if (low === 'love') { mount('sofa', () => { brain.act('shy', 1800); say('living'); }); return; }
        } else if (!wish && !wantNeed && every('want', 25000)) {
          setWantNeed(low);
          say({ hunger: 'wantKitchen', energy: 'wantBed', clean: 'wantBath', happy: 'wantPlay', love: 'wantLiving' }[low]);
          brain.act(low === 'hunger' ? 'hungry' : low === 'energy' ? 'yawning' : 'curious', 1700);
          sfx('twinkle');
          return;
        }
      }
      if (bathRef.current.wet > 25 && spotRef.current !== 'tub') {
        if (!wearById(s.house.wear)?.warm && Math.random() < 0.5 && catchAil.current('cold')) return;
        brain.act('shivering', 1500);
        say('cold', 0.7);
        return;
      }
      if (!wish && !wantNeed && s.needs.hunger < 80 && Math.random() < 0.25) {
        const options = PET_FOODS.filter((f) => f.level <= level && (f.cat !== 'farm' || s.house.farm.stock[cropOfFood(f.id)!.id]! > 0));
        setWish(pick(options).id);
        sfx('twinkle');
      }
      const seated = !!spotRef.current;
      const own = R === 'living' && spotRef.current !== 'sofa' ? 1.6 : R === 'play' || R === 'garden' ? 1.6 : 0;
      const choices: [string, number][] = [
        ['look', 3], ['walk', seated ? 1 : 3], ['own', own], ['yawn', s.needs.energy < 60 ? 3 : 0.8], ['sneeze', s.needs.clean < 50 ? 2 : 0.4],
        ['scratch', 1.4], ['wave', 1], ['stretch', 1.4], ['sit', seated ? 2 : 1], ['hungry', s.needs.hunger < 40 ? 3 : 0],
        ['sad', s.needs.happy < 35 ? 2 : 0], ['grumpy', s.needs.clean < 30 ? 2 : 0], ['dance', seated ? 0 : 0.35],
      ];
      const total = choices.reduce((a, [, w]) => a + w, 0);
      let r = Math.random() * total;
      let act = 'look';
      for (const [k, w] of choices) {
        r -= w;
        if (r <= 0) {
          act = k;
          break;
        }
      }
      switch (act) {
        case 'look': {
          brain.act('curious', 1800);
          const seq = [{ x: -1, y: -0.3 }, { x: 1, y: -0.2 }, { x: 0, y: 0 }];
          seq.forEach((l, i) => window.setTimeout(() => { body.look = l; }, i * 600));
          window.setTimeout(() => { body.look = null; }, 1900);
          break;
        }
        case 'walk': {
          setSpot(null);
          body.walk((roomRef.current + (R === 'farm' ? 0.72 + Math.random() * 0.1 : 0.22 + Math.random() * 0.56)) * body.W, 0.26 + Math.random() * 0.2);
          break;
        }
        case 'yawn': brain.act('yawning', 1300); voice('yawn'); say('yawn', 0.5); break;
        case 'sneeze':
          brain.play([{ mood: 'sneezing', ms: 1000, run: () => { voice('sneeze'); window.setTimeout(() => emit('flower', 3, 50), 620); } }, { mood: 'shy', ms: 900, run: () => say('sneeze', 0.7) }]);
          count('sneezes');
          remember('firstSneeze');
          break;
        case 'scratch': brain.act('scratching', 1400); voice('curious'); break;
        case 'wave': brain.act('waving', 1200); voice('hello'); say('wave', 0.4); break;
        case 'stretch': brain.act('stretching', 1300); voice('stretch'); break;
        case 'sit': brain.act('sitting', 2600); voice('hum'); break;
        case 'hungry': brain.act('hungry', 2200); voice('hungry'); say('hungry'); break;
        case 'sad': brain.act('sad', 2000); voice('sad'); say('sad'); break;
        case 'grumpy': brain.act('grumpy', 1800); voice('grumpy'); say('grumpy'); break;
        case 'own':
          if (R === 'play') rideTramp2.current();
          else if (R === 'garden') rideSwing2.current();
          else mount('sofa', () => { brain.act('sitting', 2600); voice('hum'); });
          break;
        case 'dance':
          brain.play([{ mood: 'dancing', ms: 1400, run: () => { voice('hum'); emit('note', 3, 50); say('dance'); } }, { mood: 'dancing', ms: 1400 }, { mood: 'shy', ms: 900 }]);
          remember('soloDance');
          break;
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, brain, goSleep, level, wish, wantNeed, voice, say, emit, sfx, count, remember]);

  // a wish fades after a while
  useEffect(() => {
    if (!wish) return;
    const id = window.setTimeout(() => setWish(null), 25000);
    return () => window.clearTimeout(id);
  }, [wish]);
  useEffect(() => {
    if (!wantNeed) return;
    const id = window.setTimeout(() => setWantNeed(null), 14000);
    return () => window.clearTimeout(id);
  }, [wantNeed]);

  // ---------------- activities ----------------
  const finishActivity = (id: ActivityId, score: number, max: number) => {
    const r = activityReward(id, score, max);
    gain({ xp: r.xp, care: r.care, needs: { happy: 14, energy: -6, love: 3 } });
    mutate((p) => {
      const cur = p.activities[id] ?? { plays: 0, best: 0 };
      const activities = { ...p.activities, [id]: { plays: cur.plays + 1, best: Math.max(cur.best, score) } };
      return { ...p, activities };
    });
    count('activities');
    remember('firstActivity');
    const played = new Set([...Object.keys(petRef.current.activities), id]);
    if (ACTIVITIES.every((a) => played.has(a.id))) remember('allActivities');
    friend();
  };

  // ---------------- trick school ----------------
  const practise = (id: TrickId) => {
    const reps = (petRef.current.house.tricks.reps[id] ?? 0) + 1;
    setHouse((h) => ({ tricks: { ...h.tricks, reps: { ...h.tricks.reps, [id]: (h.tricks.reps[id] ?? 0) + 1 } } }));
    // learning earns something; repeating a known trick is just for fun
    gain(reps <= LEARNED ? { xp: 3, care: 1, needs: { happy: 2, love: 1 } } : { needs: { happy: 1 } });
    if (reps !== LEARNED) return;
    count('tricks');
    remember('firstTrick');
    if (TRICKS.every((k) => k.id === id || (petRef.current.house.tricks.reps[k.id] ?? 0) >= LEARNED)) remember('allTricks');
  };
  const performed = (score: number, max: number) => {
    const k = Math.max(0, Math.min(1, score / max));
    const r = { xp: Math.round(10 + k * 12), care: Math.round(3 + k * 7) };
    gain({ ...r, needs: { happy: 16, energy: -6, love: 4 } });
    setHouse((h) => ({ tricks: { ...h.tricks, shows: h.tricks.shows + 1, best: Math.max(h.tricks.best, score) } }));
    count('shows');
    count('activities');
    remember('firstShow');
    friend();
    return r;
  };

  // ---------------- room ----------------
  const buy = (key: string, cost: number) => {
    if (!store.spend(cost)) {
      store.toast(t.pet.room.notEnough, `♥ ${petRef.current.care} / ${cost}`, 'heart', 'sparkle');
      return false;
    }
    mutate((p) => ({ ...p, owned: p.owned.includes(key) ? p.owned : [...p.owned, key] }));
    sfx('unlock');
    if (key.startsWith('decor:')) remember('firstDecor');
    return true;
  };
  const setDecor = (where: RoomId, spotTab: DecorTab, id: string | null | undefined) => {
    const tab = spotTab.id;
    if (where !== 'bed') {
      setHouse((h) => {
        const look = { ...h.looks[where] };
        if (tab === 'paper') look.wall = id ?? undefined;
        else if (tab === 'floor') look.floor = id ?? undefined;
        else {
          look.slots = { ...look.slots };
          if (id === undefined) delete look.slots[tab];
          else look.slots[tab] = id;
        }
        return { looks: { ...h.looks, [where]: look } };
      });
      if (id && new Set([...Object.keys(petRef.current.house.looks), where]).size >= 5) remember('homeStylist');
    } else mutate((p) => {
      if (tab === 'paper') return { ...p, room: { ...p.room, wall: id ?? 'peach' } };
      if (tab === 'floor') return { ...p, room: { ...p.room, floor: id ?? 'wood' } };
      return { ...p, room: { ...p.room, slots: { ...p.room.slots, [tab]: id ?? null } } };
    });
    if (id && decorById(id) && present() && !petRef.current.asleep && !brain.isLocked() && every('newDecor', 1500)) {
      brain.act('excited', 900);
      voice('happy');
    }
  };

  // ---------------- look toward the finger ----------------
  const onStageMove = (e: RPE<HTMLDivElement>) => {
    if (carrying.current || heldRef.current || !stage.current) return;
    const r = stage.current.getBoundingClientRect();
    body.look = { x: (e.clientX - r.left - (body.x - body.cam)) / 160, y: (e.clientY - (r.bottom - body.H * FEET + body.y - body.size * 0.6)) / 160 };
  };

  // ---------------- the wardrobe ----------------
  const openWardrobe = () => {
    if (petRef.current.asleep) { say('sleepy'); if (roomRef.current !== roomIndex('bed')) store.toast(t.house.hints.browsing, t.house.rooms.bed, 'moon'); return; }
    sfx('open');
    lookBefore.current = JSON.stringify([H.wear, H.outfit]);
    setSheet('wear');
  };
  const closeWardrobe = () => {
    setSheet(null);
    const h = petRef.current.house;
    if (JSON.stringify([h.wear, h.outfit]) === lookBefore.current) return;
    remember('newLook');
    body.squash(2);
    emit('star', 5, 60);
    brain.play([{ mood: 'veryHappy', ms: 1500, run: () => { sfx('sparkle'); voice('happy'); say('newLook'); } }]);
    if (every('xpLook', 20000)) gain({ xp: 2, needs: { happy: 5 } });
  };
  const wearItem = (slot: string, id: string | null, tint: string | null) => {
    if (slot === 'body' && id) setWear(null);
    setHouse((h) => ({ outfit: { ...h.outfit, [slot]: id, [tintKey(slot)]: tint } }));
  };
  const wearFavorite = () => {
    const f = progress.dress.favorite;
    if (!f) return;
    const { bg: _bg, ...items } = f.items;
    setWear(null);
    setHouse(() => ({ outfit: items }));
  };
  // clothes come off in the tub, and toys and glasses stay out of bed
  const dressMode = spot === 'tub' ? 'none' : spot === 'bed' ? 'bed' : 'all';
  const clothes = useMemo(() => clothesLayers({ wear: H.wear, outfit: H.outfit }, dressMode), [H.wear, H.outfit, dressMode]);
  const kase = caseOf(H.clinic);

  const snowy = activeEvents().some((e) => e.def.deco === 'snow');
  const nightWindow = new Date().getHours() >= 19 || new Date().getHours() < 6;
  const houseView = useMemo(() => ({
    room: pet.room, focus: focusSlot, night: nightWindow, snowy, spot, lamp: H.lamp, music, fridge, stars, pots: H.pots, dark: H.dark, covered: H.blanket,
    foamTub: bath.suds.length > 0 || bath.body > 0, plate: plate ? <Bitten food={plate.food} bites={plate.bites} size={52} /> : null, act: actStable, cabinet, level, here, looks: H.looks, gift: daily.giftReady, farm: farming.farm, tug: farming.tug, pour: farming.pour, guests: farming.guests, nibble: farming.nibble,
  }), [pet.room, focusSlot, nightWindow, snowy, spot, H.lamp, music, fridge, stars, H.pots, H.dark, H.blanket, bath.suds.length, bath.body, plate, actStable, cabinet, level, here, H.looks, daily.giftReady, farming.farm, farming.tug, farming.pour, farming.guests, farming.nibble]);
  // the swing's ropes hang from the bar and end at Yumori's seat
  useLayoutEffect(() => {
    const el = swing.current.el;
    if (!el || !size.u) return;
    const g = swingGeo();
    const h = (g.L * 200) / 184;
    Object.assign(el.style, { left: `${SPOTS.swing.x * 100}%`, bottom: `${FEET * size.h + g.top - h}px`, height: `${h}px`, width: `${h / 2}px`, marginLeft: `${-h / 4}px`, transformOrigin: '50% 0' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, room]);
  const swingRef = useCallback((el: HTMLElement | null) => { swing.current.el = el; }, []);
  const cozy = comfort({ ...H, teeth: H.teeth >= 60 });
  const inBath = here === 'bath';
  const ActivityView = activity ? ACTIVITY_VIEW[activity] : null;

  return (
    <div className="pet-page">
      <GameHeader title={t.pet.title} onBack={() => { sfx('tap'); navigate('/'); }}>
        <div className="pet-hud">
          <span className="pet-level" aria-label={`${t.pet.level(level)} — ${t.pet.xpTo(store.level.into, store.level.need)}`}>
            <b>{t.core.level(level)}</b>
            <span className="pet-xp"><motion.span animate={{ width: `${store.level.pct * 100}%` }} /></span>
          </span>
          <span className="pet-care" aria-label={`${pet.care} ${t.pet.care}`}>
            <ArtIcon id="heart" size={18} /> <b>{pet.care}</b>
          </span>
        </div>
      </GameHeader>

      <div className="pet-needs">
        {NEEDS.map((n) => {
          const v = Math.round(pet.needs[n.id]);
          return (
            <button key={n.id} type="button" className={`pet-need ${v < 35 ? 'low' : ''}`} aria-label={`${t.pet.needs[n.id]} ${v}%. ${t.house.goTo(t.house.rooms[roomFor(n.id)])}`} onClick={() => goRoom(roomIndex(roomFor(n.id)))}>
              <span className="pet-need-ring" style={{ background: `conic-gradient(${n.color} ${v * 3.6}deg, rgba(255,255,255,.7) 0)` }}>
                <span className="pet-need-in"><ArtIcon id={n.art} size={20} /></span>
              </span>
              <small>{t.pet.needs[n.id]}</small>
            </button>
          );
        })}
      </div>

      <div
        ref={stage}
        className="pet-stage"
        style={{ ['--u' as string]: `${size.u}px` }}
        onPointerDown={swipeDown}
        onPointerMove={swipeMove}
        onPointerUp={swipeUp}
        onPointerCancel={swipeUp}
        onPointerLeave={() => { if (!carrying.current) body.look = null; }}
        onClickCapture={(e: RME) => { if (Date.now() - swiped.current < 300) e.stopPropagation(); }}
      >
        <div className="hs-track" ref={(el) => { body.track = el; }}>
          <HouseRooms h={houseView} current={room} swingRef={swingRef} />

          {size.u > 0 && (
            <div className="hs-toys" style={{ left: `${room * 100}%` }}>
              {here === 'living' && (
                <Ball body={body} room={room} label={t.house.props.ball}
                  willChase={() => !petRef.current.asleep && present() && !spotRef.current && !brain.isLocked() && !busy}
                  onThrow={() => { if (petRef.current.asleep) return; if (spotRef.current) leave(); say('ball', 0.7); voice('excited'); sfx('whoosh'); }}
                  onBounce={(v) => sfx('boing', { pitch: 1 + Math.min(0.5, v / 2400) })}
                  onKick={(n) => { sfx('thud', { pitch: 1.5 }); voice(n % 2 ? 'jump' : 'laugh'); emit('star', 2, 30); count('kicks'); remember('ballPal'); }}
                  onRest={(n) => { brain.act('happy', 900); gain({ xp: every('xpBall', 9000) ? Math.min(6, n + 1) : 0, care: every('careBall', 30000) ? 1 : 0, needs: { happy: n * 3, energy: -2 } }); }} />
              )}
              {here === 'play' && (
                <Balloon body={body} room={room} label={t.house.props.balloon}
                  canHelp={() => !petRef.current.asleep && present() && !spotRef.current && !brain.isLocked()}
                  onHit={(n, by) => { sfx('pop', { pitch: 0.7 + Math.min(0.6, n * 0.04) }); setBalloonN(n); if (by) voice('jump'); if (n === 1) say('balloon'); if (n >= 10) remember('balloonTen'); }}
                  onEnd={(n) => { setBalloonN(0); if (n >= 3) { brain.act('laughing', 900); voice('laugh'); gain({ xp: every('xpBalloon', 8000) ? Math.min(8, n) : 0, care: n >= 10 && every('careBalloon', 30000) ? 2 : 0, needs: { happy: Math.min(14, n) } }); } }} />
              )}
              {here === 'garden' && [0, 1].map((i) => (
                <Butterfly key={i} body={body} room={room} seed={i} label={t.house.props.butterfly}
                  onLand={() => { if (petRef.current.asleep || !present()) return; sfx('twinkle'); remember('butterflyFriend'); if (spotRef.current !== 'swing') { brain.act('shy', 2200); say('butterfly', 0.8); } gain({ xp: every('xpFly', 8000) ? 2 : 0, needs: { happy: 4 } }); }} />
              ))}
              {balloonN > 1 && <b className="hs-count">{t.house.balloonCount(balloonN)}</b>}
              {here === 'farm' && farming.pops.map((p) => <span key={p.id} className="farm-pop" style={{ left: `${BEDS[p.i].x * 100}%`, bottom: `${BEDS[p.i].b + 14}%` }} aria-hidden="true"><ArtIcon id={cropById(p.crop)!.art} size={46} /><b>+{p.n}</b></span>)}
              {pouring !== null && <span className="hs-can" style={{ left: `${12 + pouring * 17}%` }} aria-hidden="true"><ToolArt id="can" size={size.u * 17} /><i /><i /><i /></span>}
            </div>
          )}

          <div ref={(el) => { body.shadow = el; }} className="pet-ground" style={{ width: size.y * 0.62, marginLeft: -size.y * 0.31 }} aria-hidden="true" />
          <PetCharacter
            body={body}
            mood={mood}
            bump={brain.bump}
            size={size.y}
            tilt={tilt}
            clean={pet.needs.clean}
            suds={bath.suds as Suds[]}
            wet={bath.wet}
            mess={H.mess}
            clothes={clothes}
            ail={H.clinic.ail}
            plaster={H.clinic.plaster?.kind ?? null}
            free={spot === null}
            ariaLabel={`Yumori — ${t.pet.moods[mood] ?? mood}`}
            onGesture={onGesture}
          />
          {size.u > 0 && farming.farm.active && farming.farm.buddies[farming.farm.active] && (
            <BuddyPal key={farming.farm.active} id={farming.farm.active} acc={farming.farm.buddies[farming.farm.active]!.acc} name={farming.farm.buddies[farming.farm.active]!.name} body={body} asleep={pet.asleep} errand={farming.errand} onPet={farming.petBuddy} onHop={onBuddyHop} />
          )}
          <Follow body={body}>
            <AnimatePresence>
              {speech && (
                <motion.div key={speech.id} className="speech pet-speech" initial={{ opacity: 0, y: 10, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                  {speech.text}
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatePresence>
              {(wish || wantNeed) && !pet.asleep && !held && !tool && (
                <Thought key={wantNeed ?? wish} need={wantNeed} food={wantNeed ? null : wish} onGo={() => { sfx('tap'); const n = wantNeed; setWantNeed(null); if (n) goRoom(roomIndex(roomOfWant(n))); else goRoom(roomIndex('kitchen'), { then: () => setFridge(true) }); }} />
              )}
            </AnimatePresence>
            {particles.map((p) => (
              <motion.span
                key={p.id}
                className={`pet-pt pt-${p.kind}`}
                initial={{ x: p.x * 0.3, y: p.y, opacity: 1, scale: 0.6 }}
                animate={p.kind === 'crumb' || p.kind === 'drop' ? { x: [p.x * 0.3, p.x * 0.8, p.x], y: [p.y, p.y - 14, 62], opacity: [1, 1, 0], scale: 1 } : { x: p.x, y: -120, opacity: 0, scale: 1.1 }}
                transition={{ duration: p.kind === 'crumb' || p.kind === 'drop' ? 0.75 : 1.3, ease: p.kind === 'crumb' || p.kind === 'drop' ? 'easeIn' : 'easeOut' }}
                aria-hidden="true"
              >
                {p.kind === 'heart' ? '♥' : p.kind === 'star' ? '✦' : p.kind === 'note' ? '♪' : p.kind === 'flower' ? '✿' : ''}
              </motion.span>
            ))}
          </Follow>
        </div>

        {room > 0 && <button type="button" className="hs-arrow l" onClick={() => goRoom(room - 1)} aria-label={`${t.house.prev}: ${t.house.rooms[ROOMS[room - 1].id]}`}>‹</button>}
        {room < ROOMS.length - 1 && <button type="button" className="hs-arrow r" onClick={() => goRoom(room + 1)} aria-label={`${t.house.next}: ${t.house.rooms[ROOMS[room + 1].id]}`}>›</button>}
        <div className="hs-corner left">
          <button type="button" className={daily.giftReady || daily.ready ? 'news' : ''} onClick={() => { sfx('open'); setTodayTab('today'); setSheet('today'); }} aria-label={`${t.house.today.title}${daily.giftReady || daily.ready ? `, ${t.house.today.news}` : ''}`}><GiftBox size={28} />{(daily.giftReady || daily.ready > 0) && <i className="hs-dot" />}</button>
          <button type="button" onClick={() => { sfx('tap'); setSheet('photo'); }} aria-label={t.house.photo.title}><ArtIcon id="camera" size={28} /></button>
          <button type="button" className={decorating ? 'on' : ''} aria-pressed={decorating} onClick={() => { sfx('tap'); stopTool(); setDecorating(!decorating); }} aria-label={t.house.decorate}><ArtIcon id="palette" size={26} /></button>
        </div>
        <div className="hs-corner">
          <button type="button" onClick={openWardrobe} aria-label={t.house.wardrobe.open}><ArtIcon id="hanger" size={26} /></button>
          {here !== 'living' && <button type="button" onClick={() => { sfx('tap'); setSheet('book'); }} aria-label={t.pet.book.title}><ArtIcon id="memoryBook" size={24} /></button>}
        </div>
        <AnimatePresence>
          {story !== null && <StoryCard key="story" index={story} onPage={() => { voice('hum'); if (every('storyLook', 2000)) emit('star', 2, 30); }} onEnd={endStory} onClose={() => { setStory(null); brain.release(); }} />}
        </AnimatePresence>
      </div>

      <div className="hs-panel">
        {decorating ? (
          <DecorBar key={here} room={here} pet={pet} level={level} onFocus={setFocusSlot} onSet={setDecor} onBuy={buy} onHint={(x) => store.toast(x, '', 'ribbon')} onClose={() => { sfx('confirm'); setDecorating(false); }} />
        ) : here === 'kitchen' && fridge && !pet.asleep && !H.mess ? (
          <FoodTray pet={pet} level={level} onPick={(f, r) => pickFood(f, r)} onDragStart={startDrag} />
        ) : here === 'kitchen' && fridge && !pet.asleep ? (
          <>
            <FoodTray pet={pet} level={level} onPick={(f, r) => pickFood(f, r)} onDragStart={startDrag} />
            <button type="button" className="hs-napkin" aria-label={t.house.tools.napkin} onPointerDown={(e) => { e.preventDefault(); grabTool('napkin', e, e.currentTarget.getBoundingClientRect()); }} onClick={(e) => e.detail === 0 && grabTool('napkin', null, e.currentTarget.getBoundingClientRect())}><ToolArt id="napkin" size={36} /></button>
          </>
        ) : here === 'kitchen' && H.mess > 0 && !pet.asleep ? (
          <ToolShelf tools={['napkin']} tip={t.house.hints.kitchenMess} active={tool?.id ?? null} onGrab={grabTool} />
        ) : inBath && !pet.asleep ? (
          <ToolShelf tools={BATH_TOOLS} tip={t.house.bath[bathTip(bath, H.teeth)]} active={tool?.id ?? null} onGrab={grabTool} />
        ) : here === 'farm' ? (
          <FarmBar tip={farming.tip} seed={farming.farm.seed} level={level} thirstyNow={farming.anyThirsty} buddy={farming.farm.active} onTap={farming.tapHand} onDrag={farming.dragHand} onBuddy={() => { sfx('tap'); setSheet('pals'); }} />
        ) : here === 'clinic' && !pet.asleep ? (
          <ToolShelf tools={trayFor(kase)} next={kase ? STEPS[kase][H.clinic.step] : undefined} tip={kase ? t.house.clinic.tips[kase][H.clinic.step] : t.house.clinic.well} active={tool?.id ?? null} onGrab={grabTool} />
        ) : here === 'bed' ? (
          <BedBar s={{ pajama: H.pajama, story: H.story, blanket: H.blanket, dark: H.dark, asleep: pet.asleep, cozy }} onDo={doBed} />
        ) : (
          <p className="pet-hint">{pet.asleep ? t.house.hints.browsing : spot === 'tramp' ? t.house.hints.tramp : spot === 'swing' ? t.house.hints.swing : t.house.hints[here as 'living' | 'kitchen' | 'play' | 'garden']}</p>
        )}
      </div>

      <nav className="pet-dock" aria-label={t.pet.title}>
        {ROOMS.map((r, i) => (
          <button key={r.id} className={`pet-dock-btn ${i === room ? 'on' : ''}`} aria-current={i === room ? 'true' : undefined} onClick={() => { sfx('tap'); goRoom(i); }}>
            <ArtIcon id={r.art} size={30} />
            <span>{t.house.rooms[r.id]}</span>
            {((r.need && pet.needs[r.need] < 35) || (r.id === 'clinic' && H.clinic.ail) || (r.id === 'farm' && farming.anyRipe)) && <i className="hs-dot" aria-hidden="true" />}
          </button>
        ))}
      </nav>

      <PlayMenu open={sheet === 'play'} onClose={() => setSheet(null)} level={level} pet={pet} onStart={(id) => { setSheet(null); setActivity(id); }} onTricks={() => { setSheet(null); setSchool(true); }} />
      <TodaySheet open={sheet === 'today'} tab={todayTab} setTab={setTodayTab} daily={daily} counters={pet.counters} onClose={() => setSheet(null)} onGo={(r) => { sfx('tap'); setSheet(null); goRoom(roomIndex(r)); }} onPhoto={() => { sfx('tap'); setSheet('photo'); }} />
      <PhotoStudio open={sheet === 'photo'} pet={pet} onClose={() => setSheet(null)} onSaved={() => { count('photos'); remember('firstPhoto'); if (petRef.current.counters.photos < 40) gain({ xp: 3, needs: { happy: 3, love: 2 } }); }} />
      <WardrobeSheet open={sheet === 'wear'} onClose={closeWardrobe} pet={pet} level={level} onWear={setWear} onItem={wearItem} onFavorite={wearFavorite} onBuy={buy} />
      <BuddySheet open={sheet === 'pals'} farm={farming.farm} onClose={() => setSheet(null)} onActive={farming.setActive} onName={farming.rename} onFeed={farming.feedBuddy} onAcc={farming.setAcc} />
      <MeetBuddy id={farming.meet} onDone={farming.welcome} />
      <MemoryBook open={sheet === 'book'} onClose={() => setSheet(null)} pet={pet} level={level} />

      <AnimatePresence>
        {school && <TrickSchool tricks={H.tricks} clothes={clothes} onRep={practise} onShow={performed} onClose={() => setSchool(false)} />}
      </AnimatePresence>

      <AnimatePresence>
        {activity && ActivityView && (
          <ActivityShell
            key={activity}
            id={activity}
            best={pet.activities[activity]?.best ?? 0}
            onClose={() => setActivity(null)}
            onDone={(score, max) => finishActivity(activity, score, max)}
          >
            {(finish, round) => <ActivityView key={round} onFinish={finish} />}
          </ActivityShell>
        )}
      </AnimatePresence>

      {held && (
        <div className={`pet-ghost ${held.auto ? 'fly' : ''}`} style={{ transform: `translate(${held.x - 30}px, ${held.y - 30}px)` }} aria-hidden="true">
          <Bitten food={held.food} bites={held.bites} />
        </div>
      )}
      {farming.ghost && (
        <div className={`pet-ghost farm-hand ${farming.ghost.pouring && farming.ghost.hand.kind === 'can' ? 'pouring' : ''}`} style={{ transform: `translate(${farming.ghost.x - 18}px, ${farming.ghost.y - 74}px)` }} aria-hidden="true">
          <span>{farming.ghost.hand.kind === 'can' ? <ToolArt id="can" size={72} /> : <SeedBag crop={farming.ghost.hand.crop} size={56} />}</span><i /><i /><i />
        </div>
      )}
      {tool && (
        <div className={`pet-ghost hs-held t-${tool.id}`} style={{ transform: `translate(${tool.x - 38}px, ${tool.y - 38}px)` }} aria-hidden="true">
          <span><ToolArt id={tool.id} size={76} /></span>
          {cureP > 0 && <i className="hs-ring" style={{ background: `conic-gradient(#ff8fb1 ${cureP * 3.6}deg, rgba(255,255,255,.85) 0)` }} />}
          {tool.id === 'shower' && <i className="hs-rain">{Array.from({ length: 9 }, (_, i) => <b key={i} style={{ left: `${8 + i * 9}%`, animationDelay: `${(i % 4) * 0.11}s` }} />)}</i>}
          {tool.id === 'dryer' && <i className={`hs-air ${body.wind < 0 ? 'flip' : ''}`}><b /><b /><b /></i>}
        </div>
      )}
    </div>
  );
}


/** speech, thoughts and sparkles float beside Yumori without tilting along */
function Follow({ body, children }: { body: PetBody; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => body.tick(() => {
    const e = el.current;
    if (!e) return;
    // keep bubbles inside the room even when Yumori stands at its edge or jumps high
    const y = Math.max(body.y, -(body.H * (1 - FEET) - body.size * 1.1 - 74));
    e.style.transform = `translate3d(${body.x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    const f = body.frac;
    e.style.setProperty('--shift', `${f < 0.3 ? (0.3 - f) * body.W : f > 0.7 ? (0.7 - f) * body.W : 0}px`);
  }), [body]);
  return <div ref={el} className="pet-follow" style={{ height: body.size * 1.1, width: body.size, marginLeft: -body.size / 2 }}>{children}</div>;
}
