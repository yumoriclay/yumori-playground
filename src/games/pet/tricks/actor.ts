/**
 * Yumori on stage: every trick is a short list of poses; cap and arms hang on
 * springs, so they swing along and settle a moment later than the body.
 */
import type { Expression } from '../../../components/Yumori';
import type { SfxName, VoiceName } from '../../../services/audio';
import type { TrickId } from './trickData';

/** x/y in the 200×220 drawing, angles in degrees. `turn` spins Yumori around its own axis. */
interface Pose { x: number; y: number; r: number; sx: number; sy: number; al: number; ar: number; fl: number; fr: number; turn: number; nod: number; ball: number }
type Ease = 'io' | 'o' | 'i';
interface Key { t: number; p?: Partial<Pose>; e?: Ease; face?: Expression; sfx?: SfxName; voice?: VoiceName; pop?: string }
interface Move { mid?: boolean; keys: Key[] }

const REST: Pose = { x: 0, y: 0, r: 0, sx: 1, sy: 1, al: 6, ar: 6, fl: 0, fr: 0, turn: 0, nod: 0, ball: 0 };
const SQUAT: Partial<Pose> = { sy: 0.8, sx: 1.13, al: -14, ar: -14 };
const end = (t: number, face: Expression = 'happy'): Key[] => [{ t, p: { ...REST }, face }];

const GOOD: Record<TrickId, Move> = {
  jump: { keys: [
    { t: 0.2, p: SQUAT, face: 'excited' },
    { t: 0.3, p: { sy: 1.14, sx: 0.92, y: -12, al: 60, ar: 60 }, e: 'i', sfx: 'boing' },
    { t: 0.62, p: { y: -128, sy: 1.02, sx: 1, al: 132, ar: 132, fl: -9, fr: -9 }, e: 'o', voice: 'jump', pop: '★' },
    { t: 0.92, p: { y: 0, sy: 1.06, sx: 0.97, fl: 0, fr: 0 }, e: 'i' }, { t: 1.01, p: { ...SQUAT, al: 46, ar: 46 }, e: 'o', sfx: 'softLand' }, ...end(1.32, 'sparkle'),
  ] },
  bow: { keys: [
    { t: 0.22, p: { sy: 1.05, sx: 0.97, al: 78, ar: 20, r: -2 }, face: 'happy' },
    { t: 0.62, p: { sy: 0.84, sx: 1.07, al: 96, ar: -62, nod: 26, r: 3, fr: -3 }, face: 'cozy', sfx: 'rustle' },
    { t: 1.05, p: { sy: 0.84, sx: 1.07, al: 100, ar: -62, nod: 27, r: 3 }, pop: '✿' },
    { t: 1.4, p: { ...REST, sy: 1.04 }, voice: 'happy' }, ...end(1.56, 'sparkle'),
  ] },
  five: { keys: [
    { t: 0.18, p: { r: 7, ar: -24, sy: 0.93, sx: 1.05 }, face: 'excited' },
    { t: 0.38, p: { r: -9, ar: 152, sy: 1.08, sx: 0.96, y: -14 }, e: 'i' },
    { t: 0.46, p: { r: -7, ar: 142, sy: 0.96, sx: 1.03, y: 0 }, e: 'o', sfx: 'slap', pop: '✦', face: 'laugh' },
    { t: 0.74, p: { r: -4, ar: 120, sy: 1.02 }, voice: 'laugh' }, ...end(1.1, 'sparkle'),
  ] },
  spin: { keys: [
    { t: 0.24, p: { sy: 0.9, sx: 1.06, al: -24, ar: 64, r: -4, turn: -34 }, face: 'excited', sfx: 'whoosh' },
    { t: 1.15, p: { sy: 1.05, sx: 0.97, al: 84, ar: 84, r: 3, y: -8, turn: 720 }, pop: '✧' },
    { t: 1.45, p: { ...REST, turn: 720, al: 120, ar: 30 }, e: 'o', voice: 'happy', sfx: 'sparkle' },
    { t: 1.75, p: { ...REST, turn: 720 }, face: 'sparkle' },
  ] },
  cheer: { keys: [
    { t: 0.16, p: { al: 120, ar: 20, r: -7, x: -8, fl: -6 }, face: 'laugh', sfx: 'rustle' },
    { t: 0.4, p: { al: 24, ar: 128, r: 7, x: 8, fl: 0, fr: -6 }, voice: 'laugh' },
    { t: 0.64, p: { al: 132, ar: 20, r: -8, x: -8, fl: -6, fr: 0 } },
    { t: 0.88, p: { al: 24, ar: 136, r: 8, x: 8, fl: 0, fr: -6 } },
    { t: 1.12, p: { al: 140, ar: 140, r: 0, x: 0, y: -26, fr: 0, sy: 1.08, sx: 0.95 }, e: 'o', sfx: 'pop', pop: '♥' },
    { t: 1.3, p: { y: 0, sy: 0.9, sx: 1.07 }, e: 'i' }, ...end(1.58, 'sparkle'),
  ] },
  roll: { mid: true, keys: [
    { t: 0.24, p: { ...SQUAT, x: -12, r: -10 }, face: 'excited' },
    { t: 0.9, p: { x: 74, r: 360, sy: 0.92, sx: 0.95, al: -30, ar: -30, y: 6 }, sfx: 'whoosh' },
    { t: 1.02, p: { x: 78, r: 366, sy: 0.84, sx: 1.1, y: 0, al: 60, ar: 60 }, e: 'o', sfx: 'softLand', pop: '★' },
    { t: 1.24, p: { x: 78, r: 360, sy: 1.04, sx: 0.98, al: 110, ar: 110 }, face: 'laugh', voice: 'happy' },
    { t: 1.5, p: { x: 36, r: 360, y: -26, al: 60, ar: 60, sy: 1.03 }, e: 'o' },
    { t: 1.72, p: { x: 0, r: 360, y: 0, sy: 0.9, sx: 1.06 }, e: 'i' },
    { t: 1.95, p: { ...REST, r: 360 }, face: 'sparkle' },
  ] },
  balance: { keys: [
    { t: 0.3, p: { ball: 1, al: 84, ar: 84, sy: 0.94, sx: 1.03 }, face: 'curious', sfx: 'pop' },
    { t: 0.62, p: { fr: -26, r: -5, al: 96, ar: 70, sy: 1.03 }, face: 'surprised' },
    { t: 0.98, p: { r: 5, al: 66, ar: 102 } },
    { t: 1.34, p: { r: -4, al: 98, ar: 72 }, sfx: 'twinkle' },
    { t: 1.68, p: { r: 2, al: 84, ar: 90 }, face: 'happy', pop: '✧' },
    { t: 1.98, p: { r: 0, fr: 0, sy: 0.93, sx: 1.04, al: 120, ar: 120 }, voice: 'happy', sfx: 'sparkle' },
    { t: 2.3, p: { ...REST }, face: 'sparkle' },
  ] },
  flip: { mid: true, keys: [
    { t: 0.26, p: { ...SQUAT, sy: 0.74, sx: 1.17 }, face: 'excited' },
    { t: 0.36, p: { y: -20, sy: 1.14, sx: 0.92, al: 120, ar: 120, r: 0 }, e: 'i', sfx: 'boing', voice: 'jump' },
    { t: 0.68, p: { y: -150, r: -190, sy: 0.92, sx: 1, al: -20, ar: -20, fl: -8, fr: -8 }, e: 'o', sfx: 'whoosh' },
    { t: 1.02, p: { y: 0, r: -360, sy: 1.05, sx: 0.97, al: 90, ar: 90, fl: 0, fr: 0 }, e: 'i', pop: '★' },
    { t: 1.11, p: { ...SQUAT, r: -360, al: 50, ar: 50 }, e: 'o', sfx: 'softLand' },
    { t: 1.42, p: { ...REST, r: -360, al: 126, ar: 126, sy: 1.05 }, face: 'sparkle', sfx: 'sparkle' },
    { t: 1.75, p: { ...REST, r: -360 } },
  ] },
};

/** the very first try never goes as planned */
const FAIL: Record<TrickId, Move> = {
  jump: { keys: [
    { t: 0.5, p: { sy: 0.68, sx: 1.2, al: -30, ar: -30 }, face: 'grumpy' },
    { t: 0.62, p: { y: -10, sy: 1.05, sx: 0.98, al: 50, ar: 50 }, e: 'o', sfx: 'pop', face: 'surprised' },
    { t: 0.74, p: { y: 0, sy: 0.84, sx: 1.1, r: 8, al: 20, ar: 20 }, e: 'i' },
    { t: 1.25, p: { sy: 0.84, sx: 1.1, r: 8 }, face: 'giggle', voice: 'laugh' }, ...end(1.6),
  ] },
  bow: { keys: [
    { t: 0.3, p: { sy: 0.9, nod: 18, al: 70, ar: 70 }, face: 'happy' },
    { t: 0.62, p: { sy: 0.8, sx: 1.08, nod: 30, r: 26, al: 120, ar: 120, fl: -14 }, face: 'surprised' },
    { t: 0.92, p: { r: 84, y: -6, nod: 0, sy: 1, sx: 1, al: 110, ar: 110 }, e: 'i', sfx: 'softLand' },
    { t: 1.5, p: { r: 78, fl: -10, fr: 6 }, face: 'giggle', voice: 'laugh' },
    { t: 1.8, p: { r: -7, y: 0, fl: 0, fr: 0, sy: 1.06 }, sfx: 'boing' }, ...end(2.05),
  ] },
  five: { keys: [
    { t: 0.2, p: { r: 8, ar: -24 }, face: 'excited' },
    { t: 0.42, p: { r: -16, ar: 168, turn: 90 }, e: 'i', sfx: 'whoosh' },
    { t: 0.85, p: { r: 6, ar: 90, al: 90, turn: 360 }, e: 'o', face: 'dizzy' },
    { t: 1.4, p: { ...REST, turn: 360, r: -3 }, face: 'giggle', voice: 'laugh' }, { t: 1.6, p: { ...REST, turn: 360 } },
  ] },
  spin: { keys: [
    { t: 0.24, p: { sy: 0.9, al: -24, ar: 64, turn: -34 }, face: 'excited', sfx: 'whoosh' },
    { t: 0.9, p: { r: 12, al: 90, ar: 90, turn: 360, x: 12 } },
    { t: 1.15, p: { r: -14, turn: 360, x: -6 }, face: 'dizzy', voice: 'dizzy' },
    { t: 1.4, p: { r: 12, x: 6 } }, { t: 1.62, p: { r: 0, x: 0, sy: 0.82, sx: 1.1 }, sfx: 'softLand' },
    { t: 2.1, p: { ...REST, turn: 360 }, face: 'giggle' },
  ] },
  cheer: { keys: [
    { t: 0.2, p: { al: 120, ar: 120, r: -4 }, face: 'laugh' },
    { t: 0.42, p: { al: 30, ar: 30, r: 4 } },
    { t: 0.6, p: { al: 168, ar: 168, sy: 0.9, sx: 1.06, nod: 8 }, face: 'sour', sfx: 'slap' },
    { t: 1.1, p: { al: 150, ar: 150, sy: 0.94 }, face: 'giggle', voice: 'laugh' }, ...end(1.5),
  ] },
  roll: { mid: true, keys: [
    { t: 0.3, p: { ...SQUAT, r: -8 }, face: 'excited' },
    { t: 0.85, p: { r: 180, x: 34, y: 18, al: 60, ar: 60 }, sfx: 'whoosh' },
    { t: 1.05, p: { r: 168, fl: -12, fr: 8 }, face: 'surprised' }, { t: 1.25, p: { r: 192, fl: 8, fr: -12 } },
    { t: 1.45, p: { r: 172, fl: -12, fr: 8 }, face: 'giggle', voice: 'laugh' },
    { t: 1.9, p: { ...REST, x: 20 }, sfx: 'softLand' }, ...end(2.15),
  ] },
  balance: { keys: [
    { t: 0.3, p: { ball: 1, al: 84, ar: 84 }, face: 'curious', sfx: 'pop' },
    { t: 0.6, p: { fr: -22, r: -12, al: 120, ar: 50 }, face: 'surprised' }, { t: 0.82, p: { r: 14, al: 50, ar: 120 } },
    { t: 1, p: { r: -18, al: 130, ar: 60 }, sfx: 'whoosh' },
    { t: 1.18, p: { ball: 0, r: 0, fr: 0, sy: 0.8, sx: 1.12, al: 130, ar: 130 }, e: 'i', face: 'sour', sfx: 'knock' },
    { t: 1.6, p: { sy: 0.9, sx: 1.05 }, face: 'giggle', voice: 'laugh' }, ...end(1.95),
  ] },
  flip: { mid: true, keys: [
    { t: 0.26, p: SQUAT, face: 'excited' },
    { t: 0.56, p: { y: -70, r: -120, al: 90, ar: 90 }, e: 'o', sfx: 'boing' },
    { t: 0.8, p: { y: 22, r: -180, al: 120, ar: 120 }, e: 'i', face: 'surprised', sfx: 'softLand' },
    { t: 1.3, p: { y: 18, r: -174, fl: -10, fr: 8 }, face: 'dizzy', voice: 'dizzy' },
    { t: 1.6, p: { y: -24, r: -300 }, e: 'o', sfx: 'boing' }, { t: 1.85, p: { ...SQUAT, r: -360, y: 0 }, e: 'i' },
    { t: 2.15, p: { ...REST, r: -360 }, face: 'giggle' },
  ] },
};

/** a little stumble after a trick that is not quite there yet */
const stumble = (m: Move): Move => {
  const last = m.keys[m.keys.length - 1];
  const r = last.p?.r ?? 0;
  const t = last.t - 0.1;
  return { mid: m.mid, keys: [...m.keys.slice(0, -1).map((k) => ({ ...k, pop: undefined })),
    { t, p: { ...last.p, r: r + 11, al: 90, ar: 40, fl: -8 }, face: 'surprised' }, { t: t + 0.22, p: { r: r - 9, al: 40, ar: 90, fl: 0, fr: -8 }, sfx: 'rustle' },
    { t: t + 0.44, p: { r: r + 4, fr: 0, al: 50, ar: 50 } }, { t: t + 0.75, p: { ...last.p }, face: 'giggle', voice: 'laugh' }] };
};

const EASE: Record<Ease, (k: number) => number> = { io: (k) => k * k * (3 - 2 * k), o: (k) => 1 - (1 - k) * (1 - k), i: (k) => k * k };
const KEYS = Object.keys(REST) as (keyof Pose)[];

export interface ActorEvents { face: (e: Expression) => void; sfx: (n: SfxName) => void; voice: (n: VoiceName) => void; pop: (s: string) => void }

export class TrickActor {
  private cur: Pose = { ...REST };
  private from: Pose = { ...REST };
  private move: Move | null = null;
  private t = 0;
  private k = 0;
  private gain = 1;
  private raf = 0;
  private last = 0;
  private clock = Math.random() * 9;
  private cap = 0; private capV = 0; private capY = 0; private capYV = 0;
  private al = 6; private alV = 0; private ar = 6; private arV = 0;
  private px = 0; private py = 0; private pr = 0;
  private blinkAt = 2;
  private el: { box: HTMLElement; sh: HTMLElement | null; q: Record<string, Element | null> };

  constructor(root: HTMLElement, private calm: boolean, private ev: ActorEvents) {
    const box = root.querySelector<HTMLElement>('.tk-body')!;
    const q: Record<string, Element | null> = {};
    ['cap', 'face', 'arm-l', 'arm-r', 'foot-l', 'foot-r'].forEach((n) => { q[n] = box.querySelector(`.yu-${n}`); });
    q.ball = box.querySelector('.tk-ball');
    this.el = { box, sh: root.querySelector<HTMLElement>('.tk-shadow'), q };
    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - (this.last || now)) / 1000);
      this.last = now;
      this.step(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  destroy() { cancelAnimationFrame(this.raf); }

  /** how much of the running trick is left, in seconds */
  get left() { return this.move ? this.move.keys[this.move.keys.length - 1].t - this.t : 0; }

  /** how: 0 = it goes wrong, 1 = almost, 2 = right. Returns the length in seconds. */
  play(id: TrickId, how: 0 | 1 | 2, grade = 1) {
    this.move = how === 0 ? FAIL[id] : how === 1 ? stumble(GOOD[id]) : GOOD[id];
    this.gain = how === 1 ? 0.72 : 1 + Math.max(0, grade - 1) * 0.1;
    this.from = { ...this.cur, r: 0, turn: 0 };
    this.cur = { ...this.from };
    this.t = this.k = 0;
    return this.move.keys[this.move.keys.length - 1].t;
  }

  private step(dt: number) {
    this.clock += dt;
    const m = this.move;
    if (m) {
      this.t += dt;
      while (m.keys[this.k] && this.t >= m.keys[this.k].t) {
        const key = m.keys[this.k++];
        // what the pose left out simply stays as it was
        this.from = { ...this.from, ...key.p };
      }
      const a = m.keys[this.k];
      if (!a) {
        this.move = null;
        this.cur = { ...REST };
      } else {
        const t0 = this.k ? m.keys[this.k - 1].t : 0;
        const e = EASE[a.e ?? 'io']((this.t - t0) / (a.t - t0));
        for (const c of KEYS) this.cur[c] = this.from[c] + ((a.p?.[c] ?? this.from[c]) - this.from[c]) * e;
        if (this.fired !== a) this.fire(a, this.t - t0, a.t - t0);
      }
    }
    this.paint(dt);
  }

  // face at the start of a pose; sounds and sparkles when it is nearly reached
  private fired: Key | null = null;
  private faced: Key | null = null;
  private fire(a: Key, into: number, len: number) {
    if (this.faced !== a) { this.faced = a; if (a.face) this.ev.face(a.face); }
    if (into < len - 0.05 && into < len * 0.8) return;
    this.fired = a;
    if (a.sfx) this.ev.sfx(a.sfx);
    if (a.voice) this.ev.voice(a.voice);
    if (a.pop) this.ev.pop(a.pop);
  }

  private paint(dt: number) {
    const c = this.cur, { q, box, sh } = this.el;
    const k = this.calm;
    const g = k ? 0.35 : this.gain;
    const x = c.x * (k ? 0.5 : 1), y = Math.min(c.y, 0) * g + Math.max(c.y, 0);
    const r = k ? Math.max(-12, Math.min(12, c.r * 0.1)) : c.r;
    const turn = k ? 0 : (c.turn * Math.PI) / 180;
    const breath = this.move ? 0 : Math.sin(this.clock * 2.1) * 0.016;
    const size = box.clientWidth / 200;
    const piv = this.move?.mid ? 128 : 203;
    box.style.transform = `translate3d(${(x * size).toFixed(2)}px,${(y * size).toFixed(2)}px,0) rotate(${r.toFixed(2)}deg) scale(${(c.sx - breath * 0.7).toFixed(4)},${(c.sy + breath).toFixed(4)})`;
    box.style.transformOrigin = `50% ${((piv / 220) * 100).toFixed(1)}%`;
    if (sh) {
      const h = Math.max(0, Math.min(1, -y / 170));
      sh.style.transform = `translate3d(${(x * size).toFixed(2)}px,0,0) scale(${(1 - h * 0.45).toFixed(3)})`;
      sh.style.opacity = (1 - h * 0.6).toFixed(2);
    }
    // cap and arms trail behind the body
    if (dt > 0) {
      const vx = (x - this.px) / dt, vy = (y - this.py) / dt, vr = (r - this.pr) / dt;
      const jolt = (v: number, m: number) => Math.max(-m, Math.min(m, v));
      this.capV += (-this.cap * 190 - this.capV * 11 - jolt(vx, 400) * 1.6 - jolt(vr, 500) * 1.1) * dt;
      this.cap = jolt(this.cap + this.capV * dt, 13);
      this.capYV += (-this.capY * 260 - this.capYV * 13 - jolt(vy, 900) * 2.2) * dt;
      this.capY = jolt(this.capY + this.capYV * dt, 11);
      const drag = jolt(vy, 700) * 0.03;
      this.alV += ((c.al + drag - this.al) * 420 - this.alV * 26) * dt; this.al += this.alV * dt;
      this.arV += ((c.ar + drag - this.ar) * 420 - this.arV * 26) * dt; this.ar += this.arV * dt;
    }
    this.px = x; this.py = y; this.pr = r;
    const set = (n: string, v: string) => q[n]?.setAttribute('transform', v);
    const cos = Math.cos(turn), sin = Math.sin(turn);
    // turning: the face slides around the round body, the arms trade places
    set('cap', `translate(${(sin * 3).toFixed(1)} ${(c.nod * 0.62 + this.capY).toFixed(2)}) rotate(${(this.cap + Math.sin(this.clock * 1.8) * 0.7).toFixed(2)} 100 108)`);
    set('face', `translate(${(100 + sin * 31).toFixed(2)} ${(c.nod * 0.5).toFixed(2)}) scale(${Math.max(0.05, cos).toFixed(3)} 1) translate(-100 0)`);
    q.face?.setAttribute('opacity', cos > 0.06 ? '1' : '0');
    const flat = `translate(100 0) scale(${(Math.abs(cos) < 0.05 ? 0.05 : cos).toFixed(3)} 1) translate(-100 0)`;
    set('arm-l', `${flat} rotate(${this.al.toFixed(1)} 53 150)`);
    set('arm-r', `${flat} rotate(${(-this.ar).toFixed(1)} 147 150)`);
    set('foot-l', `translate(0 ${c.fl.toFixed(1)})`);
    set('foot-r', `translate(0 ${c.fr.toFixed(1)})`);
    set('ball', `translate(${(100 - this.cap * 1.4).toFixed(1)} ${(-22 - (1 - Math.min(1, c.ball)) * 90 - Math.abs(this.capY)).toFixed(1)}) rotate(${(this.cap * 5).toFixed(0)})`);
    q.ball?.setAttribute('opacity', c.ball > 0.02 ? Math.min(1, c.ball * 2).toFixed(2) : '0');
    // an occasional blink between tricks
    if (!this.move && this.clock > this.blinkAt) {
      const b = box.querySelector('.yu-blink');
      const p = (this.clock - this.blinkAt) / 0.17;
      const o = p < 1 ? Math.max(0.08, Math.abs(p * 2 - 1)) : 1;
      b?.setAttribute('transform', `translate(0 ${(140 * (1 - o)).toFixed(1)}) scale(1 ${o.toFixed(2)})`);
      if (p >= 1) this.blinkAt = this.clock + 1.8 + Math.random() * 3.5;
    }
  }
}
