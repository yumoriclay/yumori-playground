import { useEffect, useRef, useState } from 'react';

/** Seconds counter that pauses while the tab is hidden. */
export function useTimer(running: boolean) {
  const [seconds, setSeconds] = useState(0);
  const ref = useRef<number | null>(null);
  useEffect(() => {
    if (!running) return;
    ref.current = window.setInterval(() => {
      if (!document.hidden) setSeconds((s) => s + 1);
    }, 1000);
    return () => {
      if (ref.current) window.clearInterval(ref.current);
    };
  }, [running]);
  return [seconds, setSeconds] as const;
}

export const formatTime = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
