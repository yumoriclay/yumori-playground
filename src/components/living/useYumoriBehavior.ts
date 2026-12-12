import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { VoiceName } from '../../services/audio';

/**
 * Living Yumori — a tiny character state machine.
 *
 *  tap ............ greet / random cute reaction
 *  repeated taps .. excitement builds up (happy → laugh → excited, surprises)
 *  hold 1.5 s ..... dizzy (spinning eyes, circling stars)
 *  hold 3 s ....... gently faints
 *  release ........ recovery: rest → stretch & yawn → back to normal
 *  no input ....... idle quirks, then sleepy, then asleep; a tap wakes it up
 *
 * Safeguards: single owner of all timers, cooldown after recovery, taps are
 * throttled, pointer cancel / lost capture count as a release, and a safety
 * timer always brings Yumori back even if a finger never lifts.
 */

export type Mood =
  | 'idle' | 'happy' | 'laugh' | 'excited' | 'curious' | 'shy' | 'love' | 'surprised' | 'wink'
  | 'sleepy' | 'sleeping' | 'dizzy' | 'fainted' | 'waking' | 'recover';

export const HOLD_DIZZY_MS = 1500;
export const HOLD_FAINT_MS = 3000;
const TAP_MAX_MS = 550;
const TAP_THROTTLE_MS = 140;
const STREAK_WINDOW_MS = 2600;
const COOLDOWN_MS = 700;
const FAINT_SAFETY_MS = 6000;
const SLEEPY_AFTER_MS = 28000;
const ASLEEP_AFTER_MS = 6000;

interface Options {
  /** play one of Yumori's voice sounds */
  voice?: (v: VoiceName) => void;
  /** called with a mood whenever Yumori says something (for speech bubbles) */
  say?: (kind: Mood) => void;
  /** gameplay hooks */
  onHello?: () => void;
  onDizzy?: () => void;
  onNap?: () => void;
  /** allow automatic napping when nobody plays (Home only) */
  canSleep?: boolean;
}

type Phase = 'free' | 'holding' | 'recovering';

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function useYumoriBehavior(opts: Options = {}) {
  const [mood, setMoodState] = useState<Mood>('idle');
  const [look, setLook] = useState({ x: 0, y: 0 });
  const [bump, setBump] = useState(0);
  const optsRef = useRef(opts);
  optsRef.current = opts;

  const moodRef = useRef<Mood>('idle');
  const phase = useRef<Phase>('free');
  const holdStart = useRef(0);
  const holdLevel = useRef<0 | 1 | 2>(0);
  const cooldownUntil = useRef(0);
  const lastTap = useRef(0);
  const streak = useRef<number[]>([]);
  const lastActive = useRef(Date.now());
  const pointerId = useRef<number | null>(null);
  const timers = useRef(new Map<string, number>());

  const clear = useCallback((name?: string) => {
    if (name) {
      const id = timers.current.get(name);
      if (id) window.clearTimeout(id);
      timers.current.delete(name);
      return;
    }
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current.clear();
  }, []);
  const later = useCallback(
    (name: string, ms: number, fn: () => void) => {
      clear(name);
      timers.current.set(
        name,
        window.setTimeout(() => {
          timers.current.delete(name);
          fn();
        }, ms),
      );
    },
    [clear],
  );

  const setMood = useCallback((m: Mood) => {
    moodRef.current = m;
    setMoodState(m);
    setBump((b) => b + 1);
  }, []);

  const voice = (v: VoiceName) => optsRef.current.voice?.(v);
  const say = (m: Mood) => optsRef.current.say?.(m);

  /** show a mood for a while, then go back to idle (unless something else happened) */
  const flash = useCallback(
    (m: Mood, ms: number) => {
      setMood(m);
      later('mood', ms, () => {
        if (phase.current === 'free') setMood('idle');
      });
    },
    [later, setMood],
  );

  const touch = () => {
    lastActive.current = Date.now();
  };

  // ---------------- recovery after dizzy / faint ----------------
  const recover = useCallback(() => {
    clear('hold1');
    clear('hold2');
    clear('safety');
    const level = holdLevel.current;
    holdLevel.current = 0;
    if (level === 0) {
      phase.current = 'free';
      return;
    }
    phase.current = 'recovering';
    const finish = () => {
      phase.current = 'free';
      cooldownUntil.current = Date.now() + COOLDOWN_MS;
      setLook({ x: 0, y: 0 });
      setMood('idle');
    };
    if (level === 1) {
      // dizzy: shake it off
      later('rec1', 700, () => {
        setMood('recover');
        voice('recover');
        later('rec2', 900, finish);
      });
      return;
    }
    // fainted: rest a moment, wake up stretching & yawning, little sparkle, back to normal
    later('rec1', 1100, () => {
      setMood('waking');
      voice('yawn');
      later('rec2', 1500, () => {
        setMood('recover');
        voice('recover');
        say('recover');
        later('rec3', 1000, finish);
      });
    });
  }, [clear, later, setMood]);

  // ---------------- taps ----------------
  const wakeUp = useCallback(() => {
    phase.current = 'recovering';
    setMood('waking');
    voice('stretch');
    later('wake', 1400, () => {
      phase.current = 'free';
      cooldownUntil.current = Date.now() + 300;
      flash('happy', 1400);
      voice('hello');
      say('happy');
    });
  }, [flash, later, setMood]);

  const tap = useCallback(() => {
    const now = Date.now();
    if (now - lastTap.current < TAP_THROTTLE_MS) return;
    lastTap.current = now;
    touch();
    const m = moodRef.current;
    if (m === 'sleeping' || m === 'sleepy') {
      wakeUp();
      return;
    }
    streak.current = [...streak.current.filter((x) => now - x < STREAK_WINDOW_MS), now];
    const n = streak.current.length;
    optsRef.current.onHello?.();
    let next: Mood;
    if (n === 1) next = pick<Mood>(['happy', 'happy', 'wink', 'curious', 'shy', 'love']);
    else if (n <= 3) next = pick<Mood>(['happy', 'laugh', 'shy', 'love']);
    else if (n <= 6) next = pick<Mood>(['laugh', 'excited', 'excited']);
    else next = Math.random() < 0.25 ? 'surprised' : 'excited';
    const v: Record<Mood, VoiceName> = {
      happy: n === 1 ? 'hello' : 'happy', wink: 'hello', curious: 'curious', shy: 'shy', love: 'love', laugh: 'laugh',
      excited: 'excited', surprised: 'surprise', idle: 'hello', sleepy: 'yawn', sleeping: 'snore', dizzy: 'dizzy',
      fainted: 'faint', waking: 'stretch', recover: 'recover',
    };
    voice(v[next]);
    say(next);
    if (next === 'curious') {
      setLook({ x: pick([-1, 1]), y: -0.4 });
      later('look', 1200, () => setLook({ x: 0, y: 0 }));
    }
    flash(next, next === 'excited' ? 1500 : 1700);
  }, [flash, later, wakeUp]);

  // ---------------- pointer handlers ----------------
  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      touch();
      if (phase.current !== 'free' || Date.now() < cooldownUntil.current) return;
      if (moodRef.current === 'sleeping' || moodRef.current === 'sleepy') {
        // waking happens on release (a tap), never start a hold while asleep
        holdStart.current = Date.now();
        pointerId.current = e.pointerId;
        return;
      }
      pointerId.current = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      phase.current = 'holding';
      holdStart.current = Date.now();
      holdLevel.current = 0;
      later('hold1', HOLD_DIZZY_MS, () => {
        if (phase.current !== 'holding') return;
        holdLevel.current = 1;
        setMood('dizzy');
        voice('dizzy');
        say('dizzy');
        optsRef.current.onDizzy?.();
        later('hold2', HOLD_FAINT_MS - HOLD_DIZZY_MS, () => {
          if (phase.current !== 'holding') return;
          holdLevel.current = 2;
          setMood('fainted');
          voice('faint');
          // never get stuck: even if the finger never lifts, recover by itself
          later('safety', FAINT_SAFETY_MS, () => {
            if (phase.current === 'holding') recover();
          });
        });
      });
    },
    [later, recover, setMood],
  );

  const release = useCallback(
    (asTap: boolean) => {
      touch();
      const id = pointerId.current;
      pointerId.current = null;
      if (id === null) return;
      if (phase.current === 'holding') {
        const held = Date.now() - holdStart.current;
        if (holdLevel.current > 0) {
          recover();
          return;
        }
        clear('hold1');
        clear('hold2');
        phase.current = 'free';
        if (asTap && held < TAP_MAX_MS) tap();
        else if (asTap) {
          // a long gentle press: a cuddle
          voice('love');
          say('love');
          flash('love', 1500);
        }
        return;
      }
      if (phase.current === 'free' && asTap && Date.now() - holdStart.current < TAP_MAX_MS) tap();
    },
    [clear, flash, recover, tap],
  );

  const onPointerUp = useCallback(() => release(true), [release]);
  const onPointerCancel = useCallback(() => release(false), [release]);
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (phase.current === 'free' && Date.now() >= cooldownUntil.current) tap();
      }
    },
    [tap],
  );

  // ---------------- idle life ----------------
  useEffect(() => {
    let alive = true;
    const loop = () => {
      if (!alive) return;
      later('idle', 3800 + Math.random() * 4200, () => {
        const m = moodRef.current;
        const quiet = Date.now() - lastActive.current;
        if (phase.current === 'free' && m === 'idle') {
          if (optsRef.current.canSleep && quiet > SLEEPY_AFTER_MS) {
            setMood('sleepy');
            voice('yawn');
            later('asleep', ASLEEP_AFTER_MS, () => {
              if (moodRef.current === 'sleepy') {
                setMood('sleeping');
                optsRef.current.onNap?.();
              }
            });
          } else {
            const r = Math.random();
            if (r < 0.35) {
              // look around
              setLook({ x: -1, y: 0 });
              later('look', 900, () => setLook({ x: 1, y: -0.3 }));
              later('look2', 1800, () => setLook({ x: 0, y: 0 }));
            } else if (r < 0.5) {
              flash('curious', 1400);
              if (Math.random() < 0.4) voice('hum');
            } else if (r < 0.62) {
              flash('happy', 900);
              if (Math.random() < 0.3) voice('jump');
            } else if (r < 0.72) {
              flash('wink', 900);
            } else if (r < 0.8) {
              voice('breath');
            }
          }
        } else if (m === 'sleeping' && Math.random() < 0.5) {
          voice('snore');
        }
        loop();
      });
    };
    loop();
    return () => {
      alive = false;
    };
  }, [flash, later, setMood]);

  // cleanup: never leave timers running after unmount
  useEffect(() => () => clear(), [clear]);

  // if the page is hidden while holding, treat it as a release
  useEffect(() => {
    const vis = () => {
      if (document.hidden && phase.current === 'holding') {
        pointerId.current = null;
        recover();
      }
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [recover]);

  return {
    mood,
    look,
    bump,
    handlers: {
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
      onKeyDown,
      onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
    },
  };
}
