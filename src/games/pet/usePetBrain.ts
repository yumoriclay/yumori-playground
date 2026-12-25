import { useCallback, useEffect, useRef, useState } from 'react';
import type { NeedId } from './petData';

/** everything Yumori can be doing or feeling in its home */
export type PetMood =
  | 'idle' | 'happy' | 'veryHappy' | 'shy' | 'curious' | 'sleepy' | 'sleeping' | 'waking' | 'hungry' | 'sad' | 'grumpy'
  | 'excited' | 'dizzy' | 'surprised' | 'loved' | 'eating' | 'drinking' | 'playing' | 'sneezing' | 'laughing' | 'fainted'
  | 'recovering' | 'relaxed' | 'carried' | 'pinched' | 'yawning' | 'waving' | 'stretching' | 'sitting' | 'scratching'
  | 'walking' | 'dancing' | 'sour'
  // the house: waiting for a bite, teeth, being wet, bouncing, swinging
  | 'opening' | 'brushing' | 'shivering' | 'bouncing' | 'swinging' | 'listening';

export interface Step {
  mood: PetMood;
  ms: number;
  /** a locked step can't be interrupted by ordinary reactions */
  lock?: boolean;
  /** called when the step starts */
  run?: () => void;
}

/** the resting mood that follows from Yumori's needs */
export function baselineMood(needs: Record<NeedId, number>, asleep: boolean): PetMood {
  if (asleep) return 'sleeping';
  if (needs.hunger < 30) return 'hungry';
  if (needs.energy < 25) return 'sleepy';
  if (needs.clean < 28 && needs.happy < 55) return 'grumpy';
  if (needs.happy < 30) return 'sad';
  return 'idle';
}

/**
 * A tiny mood machine: temporary reactions and locked sequences on top of a
 * baseline mood. Never leaves Yumori stuck — every step ends on a timer.
 */
export function usePetBrain(needs: Record<NeedId, number>, asleep: boolean) {
  const base = baselineMood(needs, asleep);
  const [temp, setTemp] = useState<PetMood | null>(null);
  const [bump, setBump] = useState(0);
  const locked = useRef(false);
  const timers = useRef<number[]>([]);
  const lastAct = useRef(0);

  const clear = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => () => clear(), []);

  /** play a sequence of steps, then settle back to the baseline */
  const play = useCallback((steps: Step[], force = false) => {
    if (locked.current && !force) return false;
    clear();
    lastAct.current = Date.now();
    let at = 0;
    steps.forEach((s, i) => {
      const id = window.setTimeout(() => {
        locked.current = !!s.lock;
        setTemp(s.mood);
        setBump((b) => b + 1);
        s.run?.();
      }, at);
      timers.current.push(id);
      at += s.ms;
      if (i === steps.length - 1) {
        const end = window.setTimeout(() => {
          locked.current = false;
          setTemp(null);
        }, at);
        timers.current.push(end);
      }
    });
    return true;
  }, []);

  /** a single short reaction */
  const act = useCallback((mood: PetMood, ms = 1600, lock = false) => play([{ mood, ms, lock }]), [play]);

  /** hold a mood until release() (e.g. while holding hands or carrying) */
  const hold = useCallback((mood: PetMood) => {
    clear();
    lastAct.current = Date.now();
    locked.current = false;
    setTemp(mood);
    setBump((b) => b + 1);
  }, []);
  const release = useCallback(() => {
    clear();
    locked.current = false;
    setTemp(null);
  }, []);

  const mood: PetMood = temp ?? base;
  return { mood, base, bump, play, act, hold, release, isLocked: () => locked.current, idleFor: () => Date.now() - lastAct.current, touch: () => (lastAct.current = Date.now()) };
}

export type PetBrain = ReturnType<typeof usePetBrain>;
