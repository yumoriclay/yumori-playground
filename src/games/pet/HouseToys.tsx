import { useEffect, useRef, type PointerEvent as RPE } from 'react';
import { ArtIcon } from '../../assets/art/art';
import type { PetBody } from './petBody';

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface BallProps {
  body: PetBody;
  room: number;
  label: string;
  /** Yumori wants to (and can) run after the ball */
  willChase: () => boolean;
  onThrow: () => void;
  onBounce: (hit: number) => void;
  onKick: (n: number) => void;
  onRest: (kicks: number) => void;
}

/** A real little ball: flick it, it bounces and rolls — and Yumori kicks it back. */
export function Ball({ body, room, label, willChase, onThrow, onBounce, onKick, onRest }: BallProps) {
  const el = useRef<HTMLButtonElement>(null);
  const cb = useRef({ willChase, onThrow, onBounce, onKick, onRest });
  cb.current = { willChase, onThrow, onBounce, onKick, onRest };
  const b = useRef({ x: body.W * 0.76, y: 0, vx: 0, vy: 0, rot: 0, held: false, game: false, kicks: 0, calm: 0, s: [] as { x: number; y: number; t: number }[], id: -1, moved: 0 });

  useEffect(() => body.tick((dt) => {
    const o = b.current;
    const R = body.size * 0.16;
    if (!o.held) {
      o.vy += 1900 * dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      if (o.y > 0) {
        if (o.vy > 130) cb.current.onBounce(o.vy);
        o.y = 0;
        o.vy = o.vy > 130 ? -o.vy * 0.66 : 0;
        o.vx *= 1 - Math.min(1, 1.5 * dt);
      }
      if (o.x < R || o.x > body.W - R) {
        o.x = clamp(o.x, R, body.W - R);
        o.vx *= -0.7;
      }
      if (o.y < -body.H * 0.8) { o.y = -body.H * 0.8; o.vy = Math.abs(o.vy) * 0.4; }
      o.rot += (o.vx * dt * 57) / R;
      const px = body.x - room * body.W;
      const gap = o.x - px;
      if (o.game && (body.mode === 'walk' || body.mode === 'stand')) {
        if (cb.current.willChase()) {
          if (o.y > -body.size * 0.45 && Math.abs(gap) < body.size * 0.36) {
            // kick it towards the wider side of the room
            const dir = px > body.W * 0.62 ? -1 : px < body.W * 0.38 ? 1 : gap >= 0 ? 1 : -1;
            o.kicks += 1;
            o.vx = dir * (190 + Math.random() * 190);
            o.vy = -(620 + Math.random() * 260);
            o.calm = 0;
            body.halt();
            body.leap(330, dir * 30);
            cb.current.onKick(o.kicks);
            if (o.kicks >= 4) o.game = false;
          } else body.walk(room * body.W + clamp(o.x, body.W * 0.17, body.W * 0.83), 0.95);
        }
      }
      if (Math.abs(o.vx) < 14 && o.y === 0) {
        o.calm += dt;
        if (o.calm > 0.5 && o.kicks && !o.game) {
          cb.current.onRest(o.kicks);
          o.kicks = 0;
        }
        if (o.calm > 3) o.game = false;
      } else o.calm = 0;
    }
    const sq = o.y === 0 && Math.abs(o.vy) > 60 ? 0.9 : 1;
    if (el.current) el.current.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) rotate(${o.rot.toFixed(0)}deg) scaleY(${sq})`;
  }), [body, room]);

  const down = (e: RPE<HTMLButtonElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(b.current, { held: true, id: e.pointerId, s: [], moved: 0, vx: 0, vy: 0, game: false });
  };
  const move = (e: RPE<HTMLButtonElement>) => {
    const o = b.current;
    if (!o.held || e.pointerId !== o.id) return;
    const r = e.currentTarget.parentElement!.getBoundingClientRect();
    const t = performance.now();
    o.moved += Math.abs(e.movementX) + Math.abs(e.movementY);
    o.x = clamp(e.clientX - r.left, 0, body.W);
    o.y = Math.min(0, e.clientY - (r.bottom - body.H * 0.05) + body.size * 0.16);
    o.s = [...o.s.filter((q) => t - q.t < 110), { x: e.clientX, y: e.clientY, t }];
  };
  const up = (e: RPE<HTMLButtonElement>) => {
    const o = b.current;
    if (!o.held || e.pointerId !== o.id) return;
    o.held = false;
    const p = o.s[0];
    const q = o.s[o.s.length - 1];
    if (p && q && o.moved > 14) {
      const dt = Math.max(0.03, (q.t - p.t) / 1000);
      o.vx = clamp((q.x - p.x) / dt, -1100, 1100);
      o.vy = clamp((q.y - p.y) / dt, -1300, 900);
    } else toss();
    Object.assign(o, { game: true, kicks: 0, calm: 0 });
    cb.current.onThrow();
  };
  const toss = () => {
    const o = b.current;
    o.vx = (o.x > body.W / 2 ? -1 : 1) * (160 + Math.random() * 160);
    o.vy = -760;
  };
  return (
    <button ref={el} type="button" className="hs-ball" aria-label={label} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onClick={(e) => { if (e.detail === 0) { toss(); Object.assign(b.current, { game: true, kicks: 0 }); onThrow(); } }}>
      <ArtIcon id="ball" size="100%" />
    </button>
  );
}

/** A light balloon: keep it in the air together. */
export function Balloon({ body, room, label, canHelp, onHit, onEnd }: { body: PetBody; room: number; label: string; canHelp: () => boolean; onHit: (n: number, byYumori: boolean) => void; onEnd: (n: number) => void }) {
  const el = useRef<HTMLButtonElement>(null);
  const cb = useRef({ canHelp, onHit, onEnd });
  cb.current = { canHelp, onHit, onEnd };
  const b = useRef({ x: body.W * 0.12, y: 0, vx: 0, vy: 0, n: 0, live: false, cool: 0, tilt: 0 });
  const bat = (x: number, power: number, yumori: boolean) => {
    const o = b.current;
    o.vy = -power;
    o.vx = clamp(o.vx + (o.x - x) * 4 + (Math.random() - 0.5) * 70, -190, 190);
    o.live = true;
    o.n += 1;
    o.cool = 0.35;
    cb.current.onHit(o.n, yumori);
  };
  useEffect(() => body.tick((dt) => {
    const o = b.current;
    o.cool = Math.max(0, o.cool - dt);
    o.vy += (330 - o.vy * 1.5) * dt;
    o.vx -= o.vx * 0.55 * dt;
    o.x += o.vx * dt;
    o.y += o.vy * dt;
    const R = body.size * 0.2;
    if (o.x < R || o.x > body.W - R) { o.x = clamp(o.x, R, body.W - R); o.vx *= -0.8; }
    if (o.y < -body.H * 0.74) { o.y = -body.H * 0.74; o.vy = 30; }
    if (o.y >= 0) {
      o.y = 0;
      o.vy = 0;
      if (o.live) { o.live = false; cb.current.onEnd(o.n); o.n = 0; }
    }
    if (o.live && (body.mode === 'stand' || body.mode === 'walk') && cb.current.canHelp()) {
      const px = body.x - room * body.W;
      if (o.vy > 0 && o.y > -body.size * 1.25 && o.y < -body.size * 0.8 && Math.abs(o.x - px) < body.size * 0.36 && o.cool === 0) {
        body.halt();
        body.leap(300);
        bat(px, 330, true);
      } else if (o.vy > 0 && Math.abs(o.x - px) > body.size * 0.16) body.walk(room * body.W + clamp(o.x, body.W * 0.17, body.W * 0.83), 0.7);
    }
    o.tilt += (clamp(o.vx * 0.12, -22, 22) - o.tilt) * Math.min(1, dt * 6);
    if (el.current) el.current.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) rotate(${o.tilt.toFixed(1)}deg)`;
  }), [body, room]);
  return (
    <button ref={el} type="button" className="hs-balloon" aria-label={label}
      onPointerDown={(e) => { e.stopPropagation(); const r = e.currentTarget.parentElement!.getBoundingClientRect(); bat(e.clientX - r.left, 430, false); }}
      onClick={(e) => e.detail === 0 && bat(b.current.x + 8, 430, false)}>
      <ArtIcon id="balloon" size="100%" />
    </button>
  );
}

/** Butterflies wander on their own; a tapped one visits Yumori's cap. */
export function Butterfly({ body, room, seed, label, onLand }: { body: PetBody; room: number; seed: number; label: string; onLand: () => void }) {
  const el = useRef<HTMLButtonElement>(null);
  const cb = useRef(onLand);
  cb.current = onLand;
  const b = useRef({ x: 60 + seed * 90, y: -body.H * 0.4, t: seed * 7, sit: 0, called: false });
  useEffect(() => body.tick((dt) => {
    const o = b.current;
    o.t += dt;
    let gx = body.W * (0.5 + 0.4 * Math.sin(o.t * 0.31 + seed * 2.1));
    let gy = -body.H * (0.46 + 0.2 * Math.sin(o.t * 0.53 + seed)) + Math.sin(o.t * 5) * 9;
    let k = 1.3;
    if (o.called) {
      gx = body.x - room * body.W + (seed ? 1 : -1) * body.size * 0.16;
      gy = body.y - body.size * (seed ? 1.02 : 0.98);
      k = 5;
      if (!o.sit && Math.hypot(gx - o.x, gy - o.y) < 7) { o.sit = 6; cb.current(); }
      if (o.sit) {
        k = 22;
        o.sit -= dt;
        if (o.sit <= 0 || Math.abs(body.vy) > 260) { o.sit = 0; o.called = false; }
      }
    }
    const px = o.x;
    o.x += (gx - o.x) * Math.min(1, dt * k);
    o.y += (gy - o.y) * Math.min(1, dt * k);
    const flap = Math.abs(Math.cos(o.t * (o.sit ? 2.4 : 15)));
    if (el.current) {
      el.current.style.transform = `translate3d(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px,0) rotate(${clamp((o.x - px) * 9, -24, 24).toFixed(1)}deg)`;
      (el.current.firstElementChild as HTMLElement).style.transform = `scaleX(${(0.35 + flap * 0.65).toFixed(2)})`;
    }
  }), [body, room, seed]);
  return (
    <button ref={el} type="button" className="hs-butterfly" aria-label={label} onClick={() => { b.current.called = true; }}>
      <span><ArtIcon id="butterfly" size={34} /></span>
    </button>
  );
}
