import { useEffect, useRef, type MutableRefObject } from 'react';
import type { PetBody } from './petBody';
import { BuddyArt } from './FarmArt';
import type { AccId, BuddyId } from './farm';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export interface Errand { x: number; then: () => void }

/** A small companion that trots after Yumori: the bunny hops, the snail glides (and takes its skateboard when it is late). */
export default function BuddyPal({ id, acc, name, body, asleep, errand, onPet, onHop }: {
  id: BuddyId; acc: AccId | null; name: string; body: PetBody; asleep: boolean; errand: MutableRefObject<Errand | null>; onPet: () => void; onHop: () => void;
}) {
  const el = useRef<HTMLButtonElement>(null);
  const cb = useRef({ onPet, onHop, asleep });
  cb.current = { onPet, onHop, asleep };
  const s = useRef({ x: body.x - body.size * 0.7, y: 0, vy: 0, dir: 1, phase: 0, side: -1, still: 0, next: 4, fast: 0, sq: 0 });
  useEffect(() => body.tick((dt) => {
    const o = s.current;
    const size = body.size * (id === 'bunny' ? 0.46 : 0.42);
    const left = body.roomOf * body.W;
    const lo = left + body.W * 0.1;
    const hi = left + body.W * 0.9;
    const job = errand.current;
    // sits on the free side of Yumori, and changes sides only when there is no room
    let gx = body.x + o.side * body.size * 0.66;
    if (gx < lo || gx > hi) { o.side = -o.side; gx = body.x + o.side * body.size * 0.66; }
    gx = clamp(job ? job.x : gx, lo, hi);
    if (Math.abs(o.x - gx) > body.W * 1.6) o.x = gx - Math.sign(gx - o.x) * body.W;
    const gap = gx - o.x;
    const go = Math.abs(gap) > (o.still > 0 && !job ? body.size * 0.3 : 5) && !(cb.current.asleep && Math.abs(gap) < body.W * 0.5);
    if (go) {
      const v = (id === 'bunny' ? 0.34 : 0.2) * body.W + Math.max(0, Math.abs(gap) - body.W * 0.25) * 2.6;
      o.fast = v > body.W * 0.42 ? 1 : 0;
      o.x += Math.sign(gap) * Math.min(Math.abs(gap), v * dt);
      o.dir = Math.sign(gap);
      const p = o.phase;
      o.phase += dt * (id === 'bunny' ? 9 : 7);
      if (id === 'bunny' && Math.floor(p / Math.PI) !== Math.floor(o.phase / Math.PI)) o.sq = 0.16;
      o.still = 0;
    } else {
      if (!o.still) { o.phase = 0; if (job) { errand.current = null; o.vy = -260; job.then(); } }
      o.still += dt;
      o.fast = 0;
      if (o.still > 0.4 && !job) o.dir = body.x >= o.x ? 1 : -1;
      // small signs of life: a hop, a look around
      if (o.still > o.next && !cb.current.asleep) { o.still = 0.5; o.next = 3 + Math.random() * 6; o.vy = -(170 + Math.random() * 120); }
    }
    if (o.y < 0 || o.vy < 0) {
      o.vy += 1500 * dt;
      o.y += o.vy * dt;
      if (o.y >= 0) { o.y = 0; o.vy = 0; o.sq = 0.2; cb.current.onHop(); }
    }
    o.sq *= Math.exp(-dt * 9);
    const e = el.current;
    if (!e) return;
    const hop = go && id === 'bunny' ? -Math.abs(Math.sin(o.phase)) * size * 0.3 * (0.4 + body.amp * 0.6) : 0;
    const wave = id === 'snail' && go && !o.fast ? Math.sin(o.phase) * 0.06 * body.amp : 0;
    e.style.width = `${size * 1.1}px`;
    e.style.marginLeft = `${-size * 0.55}px`;
    e.style.transform = `translate3d(${o.x.toFixed(1)}px,${(o.y + hop - (o.fast && id === 'snail' ? 4 : 0)).toFixed(1)}px,0)`;
    e.dataset.fast = String(o.fast);
    (e.firstElementChild as HTMLElement).style.transform = `scale(${(o.dir * (1 + o.sq * body.amp + wave)).toFixed(3)},${(1 - o.sq * body.amp - wave).toFixed(3)})`;
  }), [body, id, errand]);
  return (
    <button ref={el} type="button" className={`hs-buddy b-${id} ${asleep ? 'asleep' : ''}`} aria-label={name} onClick={() => { if (!asleep) s.current.vy = -330; onPet(); }}>
      <span><BuddyArt id={id} acc={acc} shut={asleep} /></span>
      {asleep && <i aria-hidden="true">z</i>}
    </button>
  );
}
