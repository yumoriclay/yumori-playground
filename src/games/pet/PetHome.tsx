import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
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
import PetRoom, { BED_X } from './PetRoom';
import { FoodTray, MemoryBook, PlayMenu, RoomSheet, WishBubble } from './PetSheets';
import ActivityShell, { activityReward } from './activities/ActivityShell';
import Peekaboo from './activities/Peekaboo';
import BubblePop from './activities/BubblePop';
import CatchStar from './activities/CatchStar';
import PatRhythm from './activities/PatRhythm';
import HideSeek from './activities/HideSeek';
import LittleDance from './activities/LittleDance';
import { ACTIVITIES, FAVORITES, NEEDS, PET_FOODS, decorById, type ActivityId, type PetFood, type SlotId } from './petData';
import '../../components/living/living.css';
import './pet.css';

type Sheet = null | 'food' | 'play' | 'room' | 'book';
type Particle = { id: number; kind: 'heart' | 'star' | 'note' | 'crumb' | 'flower' | 'drop'; x: number; y: number };
type Foam = { id: number; x: number; y: number; s: number };

const ACTIVITY_VIEW: Record<ActivityId, typeof Peekaboo> = {
  peekaboo: Peekaboo, bubbles: BubblePop, catch: CatchStar, patRhythm: PatRhythm, hideSeek: HideSeek, dance: LittleDance,
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const YUMORI_SIZE = 168;

export default function PetHome() {
  const { t, sfx, voice, update, markPlayed, track } = useApp();
  const reduced = useReducedMotion();
  const store = usePetStore();
  const { pet, mutate, gain, count, remember } = store;
  const level = store.level.level;
  const brain = usePetBrain(pet.needs, pet.asleep);
  const mood = brain.mood;

  const [sheet, setSheet] = useState<Sheet>(null);
  const [activity, setActivity] = useState<ActivityId | null>(null);
  const [x, setX] = useState(52);
  const [lift, setLift] = useState(0);
  const [walkMs, setWalkMs] = useState(0);
  const [tilt, setTilt] = useState(0);
  const [look, setLook] = useState<{ x: number; y: number } | undefined>(undefined);
  const [speech, setSpeech] = useState<{ id: number; text: string } | null>(null);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [wish, setWish] = useState<string | null>(null);
  const [bathing, setBathing] = useState(false);
  const [foam, setFoam] = useState<Foam[]>([]);
  const [scrub, setScrub] = useState(0);
  const [rinsing, setRinsing] = useState(false);
  const [focusSlot, setFocusSlot] = useState<SlotId | null>(null);
  const [ghost, setGhost] = useState<{ food: PetFood; x: number; y: number; fly?: { tx: number; ty: number } } | null>(null);

  const stage = useRef<HTMLDivElement>(null);
  const yumoriBox = useRef<HTMLDivElement>(null);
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
  const carrying = useRef(false);
  const lastFood = useRef<{ id: string; at: number } | null>(null);
  const autoNext = useRef(Date.now() + 6000);
  const petRef = useRef(pet);
  petRef.current = pet;

  const busy = !!activity || bathing || sheet === 'room' || sheet === 'book' || sheet === 'play';

  /** true at most once per `ms` for a given key */
  const every = (key: string, ms: number) => {
    const now = Date.now();
    if (now - (rate.current[key] ?? 0) < ms) return false;
    rate.current[key] = now;
    return true;
  };

  const say = useCallback((key: string, chance = 1) => {
    if (Math.random() > chance) return;
    const lines = t.pet.lines[key];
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
    mutate((p) => ({ ...p, asleep: false, updatedAt: Date.now() }));
    remember('firstWake');
    const steps: Step[] = [
      { mood: 'waking', ms: 1300, lock: true, run: () => voice('yawn') },
      { mood: 'stretching', ms: 1000, run: () => voice('stretch') },
    ];
    if (early) steps.push({ mood: 'grumpy', ms: 1300, run: () => { say('wokeEarly'); voice('grumpy'); } });
    else steps.push({ mood: 'happy', ms: 900, run: () => say('woke') });
    brain.play(steps, true);
  }, [brain, mutate, remember, say, voice]);

  const goSleep = useCallback((auto = false) => {
    const s = petRef.current;
    if (s.asleep) return;
    if (!auto && s.needs.energy > 85) {
      brain.act('excited', 1100);
      say('notSleepy');
      voice('excited');
      return;
    }
    setSheet(null);
    setWalkMs(Math.abs(x - BED_X) * 18);
    setX(BED_X);
    brain.play([
      { mood: 'walking', ms: Math.max(300, Math.abs(x - BED_X) * 18) },
      { mood: 'yawning', ms: 1200, lock: true, run: () => { voice('yawn'); say('yawn'); } },
      { mood: 'sleepy', ms: 700, lock: true, run: () => {
        mutate((p) => ({ ...p, asleep: true, updatedAt: Date.now() }));
        count('naps');
        remember('firstNap');
        legacy((f) => ({ naps: f.naps + 1 }));
        sfx('switch');
      } },
    ], true);
  }, [brain, count, legacy, mutate, remember, say, sfx, voice, x]);

  // energy comes back while sleeping; a full rest ends the nap
  useEffect(() => {
    if (!pet.asleep) return;
    const id = window.setInterval(() => {
      const s = petRef.current;
      if (s.needs.energy >= 100) wake(false);
      else gain({ needs: { energy: 3 } });
      if (Math.random() < 0.25) voice('snore');
    }, 1500);
    return () => window.clearInterval(id);
  }, [pet.asleep, gain, wake, voice]);

  // ---------------- touch ----------------
  const stageX = (clientX: number) => {
    const r = stage.current?.getBoundingClientRect();
    if (!r) return x;
    return Math.max(24, Math.min(76, ((clientX - r.left) / r.width) * 100));
  };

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
      setLift(0);
      brain.release();
      brain.play([{ mood: 'surprised', ms: 350, run: () => sfx('boing') }, { mood: 'happy', ms: 800, run: () => say('drop', 0.6) }]);
      return;
    }
    if (g.kind === 'tiltEnd') {
      setTilt(0);
      return;
    }
    if (brain.isLocked() || eating.current) return;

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
        brain.hold('carried');
        voice('jump');
        say('carry', 0.8);
        count('carries');
        remember('firstCarry');
        gain({ needs: { happy: 2 } });
        return;
      case 'carryMove': {
        setWalkMs(0);
        setX(stageX(g.clientX));
        const r = stage.current?.getBoundingClientRect();
        if (r) setLift(Math.max(-150, Math.min(0, g.clientY - (r.bottom - 70))));
        return;
      }
      case 'rub':
        return;
    }
  };

  // ---------------- feeding ----------------
  const feed = (food: PetFood) => {
    const s = petRef.current;
    if (s.asleep) {
      say('sleepy');
      return;
    }
    if (eating.current || brain.isLocked()) return;
    const drink = food.cat === 'drink';
    if (!drink && s.needs.hunger >= 96) {
      brain.play([{ mood: 'sitting', ms: 1500, run: () => { say('full'); voice('yum'); } }]);
      remember('tooFull');
      return;
    }
    eating.current = true;
    const first = !s.foods.includes(food.id);
    const fav = FAVORITES.includes(food.id);
    const now = Date.now();
    const prev = lastFood.current && now - lastFood.current.at < 20000 ? lastFood.current.id : null;
    const combo = comboOf(prev, food.id);
    lastFood.current = combo ? null : { id: food.id, at: now };
    const wished = wish === food.id;

    const reaction: PetMood = fav ? 'veryHappy' : food.sound === 'sour' ? 'sour' : combo || wished ? 'loved' : 'happy';
    const steps: Step[] = [];
    if (first && !fav) steps.push({ mood: 'curious', ms: 700, lock: true, run: () => { voice('curious'); say('new'); } });
    steps.push({ mood: 'surprised', ms: 320, lock: true });
    steps.push({
      mood: drink ? 'drinking' : 'eating', ms: 1300, lock: true,
      run: () => {
        sfx(food.sound);
        window.setTimeout(() => sfx(food.sound), 420);
        if (!drink) window.setTimeout(() => sfx(food.sound), 840);
        emit(drink ? 'drop' : 'crumb', 5, 30);
      },
    });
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
        else say(drink ? 'drink' : 'yum', first ? 0 : 0.7);
        eating.current = false;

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

  const yumoriCenter = () => {
    const r = yumoriBox.current?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height * 0.7 } : { x: innerWidth / 2, y: innerHeight / 2 };
  };

  const pickFood = (food: PetFood, from: DOMRect) => {
    if (petRef.current.asleep) {
      say('sleepy');
      return;
    }
    if (eating.current || ghost) return;
    sfx('pickup');
    const c = yumoriCenter();
    setGhost({ food, x: from.left + from.width / 2, y: from.top + from.height / 2, fly: { tx: c.x, ty: c.y } });
  };

  const startDrag = (food: PetFood, e: RPE<HTMLButtonElement>) => {
    if (eating.current) return;
    sfx('pickup');
    setGhost({ food, x: e.clientX, y: e.clientY });
    const moveFn = (ev: PointerEvent) => setGhost((gh) => (gh && !gh.fly ? { ...gh, x: ev.clientX, y: ev.clientY } : gh));
    const upFn = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', moveFn);
      window.removeEventListener('pointerup', upFn);
      window.removeEventListener('pointercancel', upFn);
      const r = yumoriBox.current?.getBoundingClientRect();
      const hit = r && ev.type === 'pointerup' && ev.clientX > r.left - 20 && ev.clientX < r.right + 20 && ev.clientY > r.top - 20 && ev.clientY < r.bottom + 20;
      setGhost(null);
      if (hit) feed(food);
      else sfx('drop');
    };
    window.addEventListener('pointermove', moveFn);
    window.addEventListener('pointerup', upFn);
    window.addEventListener('pointercancel', upFn);
  };

  // ---------------- bath ----------------
  const startBath = () => {
    if (pet.asleep) {
      say('sleepy');
      return;
    }
    setSheet(null);
    setBathing(true);
    setScrub(0);
    setFoam([]);
    setWalkMs(Math.abs(x - 52) * 14);
    setX(52);
    brain.hold('happy');
    sfx('water');
    voice('happy');
  };
  const rub = (clientX: number, clientY: number, dist: number) => {
    if (rinsing) return;
    const r = stage.current?.getBoundingClientRect();
    if (!r) return;
    setScrub((v) => Math.min(100, v + dist / 7));
    if (Math.random() < 0.35) {
      setFoam((f) => [...f.slice(-34), { id: pid.current++, x: clientX - r.left, y: clientY - r.top, s: 14 + Math.random() * 18 }]);
      if (every('foam', 160)) sfx('bubble', { pitch: 0.9 + Math.random() * 0.4 });
    }
    if (every('bathGiggle', 1800)) {
      voice(Math.random() < 0.5 ? 'laugh' : 'happy');
      brain.hold(Math.random() < 0.5 ? 'laughing' : 'relaxed');
    }
  };
  const rinse = () => {
    setRinsing(true);
    sfx('water');
    window.setTimeout(() => sfx('water'), 500);
    window.setTimeout(() => {
      setFoam([]);
      setRinsing(false);
      setBathing(false);
      brain.release();
      brain.play([{ mood: 'veryHappy', ms: 1400, run: () => { voice('excited'); say('bathDone'); emit('star', 6, 60); sfx('sparkle'); } }]);
      gain({ xp: 10, care: 3, needs: { clean: 100, happy: 6 } });
      count('baths');
      remember('firstBath');
    }, 1300);
  };
  const stopBath = () => {
    setBathing(false);
    setFoam([]);
    brain.release();
    if (scrub > 10) gain({ needs: { clean: Math.round(scrub / 2) } });
  };

  // ---------------- autonomous life ----------------
  useEffect(() => {
    const id = window.setInterval(() => {
      const s = petRef.current;
      if (busy || carrying.current || eating.current || brain.isLocked() || ghost) return;
      if (Date.now() < autoNext.current || brain.idleFor() < 6000) return;
      autoNext.current = Date.now() + 7000 + Math.random() * 8000;
      if (s.asleep) return;
      if (s.needs.energy < 18) {
        goSleep(true);
        return;
      }
      // Yumori sometimes thinks of a treat
      if (!wish && s.needs.hunger < 80 && Math.random() < 0.3) {
        const options = PET_FOODS.filter((f) => f.level <= level);
        setWish(pick(options).id);
        sfx('twinkle');
      }
      const choices: [string, number][] = [
        ['look', 3], ['walk', 3], ['yawn', s.needs.energy < 60 ? 3 : 0.8], ['sneeze', s.needs.clean < 50 ? 2 : 0.4],
        ['scratch', 1.4], ['wave', 1], ['stretch', 1.4], ['sit', 1.4], ['hungry', s.needs.hunger < 40 ? 3 : 0],
        ['sad', s.needs.happy < 35 ? 2 : 0], ['grumpy', s.needs.clean < 30 ? 2 : 0], ['toy', pet.room.slots.right ? 1.4 : 0],
        ['dance', 0.35],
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
          seq.forEach((l, i) => window.setTimeout(() => setLook(l), i * 600));
          window.setTimeout(() => setLook(undefined), 1900);
          break;
        }
        case 'walk': {
          const nx = 26 + Math.random() * 48;
          const ms = Math.max(500, Math.abs(nx - x) * 22);
          setWalkMs(ms);
          setX(nx);
          brain.act('walking', ms);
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
        case 'toy': {
          const nx = 70;
          const ms = Math.max(400, Math.abs(nx - x) * 22);
          setWalkMs(ms);
          setX(nx);
          brain.play([{ mood: 'walking', ms }, { mood: 'playing', ms: 1400, run: () => { voice('laugh'); emit('note', 2, 30); } }]);
          break;
        }
        case 'dance':
          brain.play([{ mood: 'dancing', ms: 1400, run: () => { voice('hum'); emit('note', 3, 50); say('dance'); } }, { mood: 'dancing', ms: 1400 }, { mood: 'shy', ms: 900 }]);
          remember('soloDance');
          break;
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [busy, brain, ghost, goSleep, level, wish, x, pet.room.slots.right, voice, say, emit, sfx, count, remember]);

  // a wish fades after a while
  useEffect(() => {
    if (!wish) return;
    const id = window.setTimeout(() => setWish(null), 25000);
    return () => window.clearTimeout(id);
  }, [wish]);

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
  const setDecor = (tab: string, id: string | null) => {
    mutate((p) => {
      if (tab === 'paper') return { ...p, room: { ...p.room, wall: id ?? 'peach' } };
      if (tab === 'floor') return { ...p, room: { ...p.room, floor: id ?? 'wood' } };
      return { ...p, room: { ...p.room, slots: { ...p.room.slots, [tab]: id } } };
    });
    if (id && decorById(id)) {
      brain.act('excited', 900);
      voice('happy');
    }
  };

  // ---------------- look toward the finger ----------------
  const onStageMove = (e: RPE<HTMLDivElement>) => {
    if (carrying.current || bathing) return;
    const c = yumoriCenter();
    setLook({ x: (e.clientX - c.x) / 160, y: (e.clientY - c.y + 40) / 160 });
  };

  const snowy = activeEvents().some((e) => e.def.deco === 'snow');
  const nightWindow = pet.asleep || new Date().getHours() >= 19 || new Date().getHours() < 6;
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

      <div className="pet-needs" role="list" aria-label="needs">
        {NEEDS.map((n) => {
          const v = Math.round(pet.needs[n.id]);
          return (
            <div key={n.id} role="listitem" className={`pet-need ${v < 35 ? 'low' : ''}`} aria-label={`${t.pet.needs[n.id]} ${v}%`} title={t.pet.needs[n.id]}>
              <span className="pet-need-ring" style={{ background: `conic-gradient(${n.color} ${v * 3.6}deg, rgba(255,255,255,.7) 0)` }}>
                <span className="pet-need-in"><ArtIcon id={n.art} size={20} /></span>
              </span>
              <small>{t.pet.needs[n.id]}</small>
            </div>
          );
        })}
      </div>

      <div ref={stage} className={`pet-stage ${pet.asleep ? 'asleep' : ''}`} onPointerMove={onStageMove} onPointerLeave={() => !carrying.current && setLook(undefined)}>
        <PetRoom wall={pet.room.wall} floor={pet.room.floor} slots={pet.room.slots} night={nightWindow} snowy={snowy} focus={focusSlot} />

        <motion.div
          className="pet-pos"
          animate={{ left: `${x}%`, y: lift + (pet.asleep ? -26 : 0), scale: pet.asleep ? 0.8 : 1 }}
          transition={carrying.current ? { duration: 0 } : lift === 0 && walkMs === 0 ? { type: 'spring', stiffness: 260, damping: 14 } : { duration: reduced ? 0 : walkMs / 1000, ease: 'easeInOut' }}
        >
          <AnimatePresence>
            {speech && (
              <motion.div key={speech.id} className="speech pet-speech" initial={{ opacity: 0, y: 10, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
                {speech.text}
              </motion.div>
            )}
          </AnimatePresence>
          <AnimatePresence>{wish && !pet.asleep && !bathing && <WishBubble key={wish} food={wish} />}</AnimatePresence>
          <div ref={yumoriBox} className="pet-yumori-box">
            <PetCharacter
              mood={mood}
              bump={brain.bump}
              size={YUMORI_SIZE}
              look={mood === 'sleeping' || mood === 'fainted' ? undefined : look}
              tilt={tilt}
              clean={pet.needs.clean}
              bathing={bathing}
              ariaLabel={`Yumori — ${t.pet.moods[mood] ?? mood}`}
              onGesture={(g) => (g.kind === 'rub' ? rub(g.clientX, g.clientY, g.dist) : onGesture(g))}
            />
            {bathing && <span className="pet-tub" aria-hidden="true"><ArtIcon id="bathTub" size="100%" /></span>}
          </div>
          {particles.map((p) => (
            <motion.span
              key={p.id}
              className={`pet-pt pt-${p.kind}`}
              initial={{ x: p.x * 0.3, y: p.y, opacity: 1, scale: 0.6 }}
              animate={{ x: p.x, y: p.kind === 'crumb' || p.kind === 'drop' ? 40 : -120, opacity: 0, scale: 1.1 }}
              transition={{ duration: 1.3, ease: 'easeOut' }}
              aria-hidden="true"
            >
              {p.kind === 'heart' ? '♥' : p.kind === 'star' ? '✦' : p.kind === 'note' ? '♪' : p.kind === 'flower' ? '✿' : ''}
            </motion.span>
          ))}
        </motion.div>

        {foam.map((f) => (
          <span key={f.id} className="pet-foam" style={{ left: f.x, top: f.y, width: f.s, height: f.s }} aria-hidden="true" />
        ))}
        {rinsing && <div className="pet-shower" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <span key={i} style={{ left: `${30 + (i * 37) % 40}%`, animationDelay: `${(i % 5) * 0.12}s` }} />)}</div>}

        {bathing && (
          <div className="pet-bath-bar">
            <span>{scrub >= 100 ? t.pet.bath.done : t.pet.bath.help}</span>
            <span className="progress-bar small"><span style={{ width: `${scrub}%` }} /></span>
            <div className="pet-bath-actions">
              <button className="btn btn-small btn-soft" onClick={stopBath}>{t.pet.bath.cancel}</button>
              <button className="btn btn-small btn-primary" onClick={rinse} disabled={scrub < 100 || rinsing}>{t.pet.bath.rinse}</button>
            </div>
          </div>
        )}

      </div>

      <AnimatePresence initial={false} mode="wait">
        {sheet === 'food' && !bathing ? (
          <FoodTray key="tray" pet={pet} level={level} onPick={pickFood} onDragStart={startDrag} />
        ) : (
          <motion.p key="hint" className="pet-hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>{pet.asleep ? t.pet.asleepHint : t.pet.hint}</motion.p>
        )}
      </AnimatePresence>

      <nav className="pet-dock" aria-label={t.pet.title}>
        {([
          ['food', 'strawberry', t.pet.dock.food, () => setSheet(sheet === 'food' ? null : 'food')],
          ['play', 'ball', t.pet.dock.play, () => (pet.asleep ? say('sleepy') : setSheet('play'))],
          ['bath', 'soap', t.pet.dock.bath, () => (bathing ? stopBath() : startBath())],
          ['sleep', pet.asleep ? 'sun' : 'moon', pet.asleep ? t.pet.dock.wake : t.pet.dock.sleep, () => (pet.asleep ? wake(pet.needs.energy < 50) : goSleep(false))],
          ['room', 'lamp', t.pet.dock.room, () => setSheet('room')],
          ['book', 'memoryBook', t.pet.dock.book, () => setSheet('book')],
        ] as [string, string, string, () => void][]).map(([id, art, label, fn]) => (
          <button key={id} className={`pet-dock-btn ${(sheet === id || (id === 'bath' && bathing)) ? 'on' : ''}`} onClick={() => { sfx('tap'); fn(); }} aria-pressed={sheet === id}>
            <ArtIcon id={art} size={30} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <PlayMenu open={sheet === 'play'} onClose={() => setSheet(null)} level={level} pet={pet} onStart={(id) => { setSheet(null); setActivity(id); }} />
      <RoomSheet open={sheet === 'room'} onClose={() => setSheet(null)} pet={pet} level={level} onFocus={setFocusSlot} onSet={setDecor} onBuy={buy} />
      <MemoryBook open={sheet === 'book'} onClose={() => setSheet(null)} pet={pet} level={level} />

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

      <AnimatePresence>
        {ghost && (
          <motion.div
            className="pet-ghost"
            initial={{ x: ghost.x - 30, y: ghost.y - 30, scale: 1 }}
            animate={ghost.fly ? { x: ghost.fly.tx - 30, y: ghost.fly.ty - 30, scale: 0.6 } : { x: ghost.x - 30, y: ghost.y - 30, scale: 1.1 }}
            transition={ghost.fly ? { duration: 0.45, ease: 'easeIn' } : { duration: 0 }}
            onAnimationComplete={() => {
              if (ghost.fly) {
                const f = ghost.food;
                setGhost(null);
                feed(f);
              }
            }}
            aria-hidden="true"
          >
            <ArtIcon id={ghost.food.art} size={60} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

