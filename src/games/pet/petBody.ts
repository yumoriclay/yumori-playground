import { ROOMS } from './house';
import type { PetMood } from './usePetBrain';

/**
 * Yumori's body: a small physics + puppet engine, free of React.
 *
 * - The body has a position and a velocity in one long world (six rooms side by
 *   side). It walks with acceleration, falls with gravity, bounces, hangs from
 *   the finger like a pendulum and can ride things (swing, trampoline).
 * - The mascot drawing is moved part by part (feet, arms, face, cap) with
 *   springs, so everything follows through instead of sliding around stiffly.
 *
 * Everything is written straight to the DOM once per frame; React only hears
 * about it through callbacks.
 */
const G = 2500;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** arm poses: [left, right, wag amount, wag speed]; 0 = resting, 90 = raised */
const ARMS: Partial<Record<PetMood, [number, number, number, number]>> = {
  happy: [70, 70, 12, 14], veryHappy: [105, 105, 18, 16], excited: [100, 100, 24, 20], laughing: [30, 30, 10, 18],
  playing: [80, 80, 26, 14], surprised: [95, 95, 0, 0], loved: [38, 38, 6, 5], shy: [62, 62, 3, 6], pinched: [70, 70, 8, 20],
  waving: [4, 98, 26, 13], scratching: [0, 104, 12, 22], stretching: [118, 118, 4, 4], waking: [60, 112, 5, 6],
  yawning: [0, 72, 4, 5], sleepy: [-6, 50, 6, 4], eating: [48, 48, 9, 15], drinking: [58, 58, 3, 6], opening: [44, 44, 7, 9],
  hungry: [18, 18, 5, 4], grumpy: [-14, -14, 0, 0], sad: [-18, -18, 0, 0], dizzy: [58, 58, 18, 6], fainted: [84, 84, 0, 0],
  sneezing: [40, 40, 10, 16], dancing: [84, 24, 46, 8.4], sour: [52, 52, 14, 26], brushing: [-4, 60, 16, 20], shivering: [26, 26, 7, 38],
  bouncing: [88, 88, 16, 9], swinging: [74, 74, 0, 0], listening: [16, 16, 2, 2], curious: [0, 30, 0, 0], carried: [96, 96, 16, 11],
};
/** breaths per second and depth */
const BREATH: Partial<Record<PetMood, [number, number]>> = {
  sleeping: [0.24, 0.034], relaxed: [0.26, 0.026], sleepy: [0.26, 0.026], excited: [0.9, 0.02], bouncing: [0.9, 0.012], fainted: [0.3, 0.02], shivering: [1.1, 0.012],
};

export type BodyMode = 'stand' | 'walk' | 'air' | 'hop' | 'carry' | 'ride';
interface Parts { fl: Element; fr: Element; al: Element; ar: Element; cap: Element; face: Element; mouth: Element; blink: Element | null }

export class PetBody {
  W = 360;
  H = 360;
  size = 150;
  /** 0 with "reduce motion": things still move, but nothing wobbles */
  amp = 1;
  x = 180;
  y = 0;
  vx = 0;
  vy = 0;
  /** height of whatever Yumori stands on (0 = floor, negative = up) */
  ground = 0;
  mode: BodyMode = 'stand';
  mood: PetMood = 'idle';
  look: { x: number; y: number } | null = null;
  /** a breeze on the cap (hair dryer, wind) */
  wind = 0;
  onLand: ((impact: number) => number | void) | null = null;
  rider: ((dt: number) => { x: number; y: number; angle: number }) | null = null;

  pos: HTMLElement | null = null;
  turn: HTMLElement | null = null;
  squashEl: HTMLElement | null = null;
  shadow: HTMLElement | null = null;
  track: HTMLElement | null = null;

  cam = 0;
  camTarget = 0;
  camDrag = 0;
  private camV = 0;
  private tx = 0;
  private speed = 120;
  private done: (() => void) | null = null;
  private hop = { t: 0, dur: 0.4, x0: 0, y0: 0, x1: 0, y1: 0, h: 60 };
  private finger = { x: 0, y: 0 };
  private samples: { x: number; y: number; t: number }[] = [];
  private phase = 0;
  private time = 0;
  private ang = 0;
  private angV = 0;
  private sq = 0;
  private sqV = 0;
  private cap = 0;
  private capV = 0;
  private capY = 0;
  private capYV = 0;
  private armL = 0;
  private armR = 0;
  private faceX = 0;
  private faceY = 0;
  private blinkAt = 2;
  private blink = 1;
  private raf = 0;
  private last = 0;
  private parts: Parts | null = null;
  private tickers = new Set<(dt: number) => void>();

  start() {
    const loop = (now: number) => {
      const dt = Math.min(0.034, (now - (this.last || now)) / 1000);
      this.last = now;
      if (dt > 0) {
        this.step(dt);
        this.tickers.forEach((f) => f(dt));
      }
      this.paint();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  stopLoop() {
    cancelAnimationFrame(this.raf);
    this.last = 0;
  }
  tick(fn: (dt: number) => void) {
    this.tickers.add(fn);
    return () => { this.tickers.delete(fn); };
  }

  resize(W: number, H: number, size: number) {
    if (!W || !H) return;
    const k = W / this.W;
    this.x *= k;
    this.tx *= k;
    // a resize in the middle of a slide must not cancel the slide
    this.cam *= k;
    this.camTarget = Math.round(this.camTarget / this.W) * W;
    if (this.mode !== 'ride') this.y *= H / this.H;
    this.ground *= H / this.H;
    this.W = W;
    this.H = H;
    this.size = size;
  }

  // ---------------- commands ----------------
  /** x inside the current room, 0..1 */
  get frac() { return this.x / this.W - Math.floor(this.x / this.W); }
  get roomOf() { return Math.floor(this.x / this.W); }
  get moving() { return this.mode !== 'stand'; }

  place(x: number, y = 0) {
    this.done = null;
    this.rider = null;
    this.x = x;
    this.y = this.ground = y;
    this.vx = this.vy = 0;
    this.mode = 'stand';
  }
  /** walk (or run) to a world position; `then` runs only if it gets there */
  walk(x: number, speed = 0.42, then?: () => void) {
    if (this.mode === 'carry') return;
    if (this.ground < -2 || this.mode === 'ride') {
      const side = Math.sign(x - this.x) || 1;
      const off = this.x + side * Math.min(this.size * 0.5, Math.abs(x - this.x));
      this.jumpTo(off, 0, this.size * 0.3, () => this.walk(x, speed, then));
      return;
    }
    this.rider = null;
    this.tx = x;
    this.speed = speed * this.W;
    this.done = then ?? null;
    this.mode = 'walk';
  }
  /** an arc onto something (or back to the floor) */
  jumpTo(x: number, y: number, h = this.size * 0.45, then?: () => void) {
    this.rider = null;
    this.onLand = null;
    const rise = Math.max(h, h + (this.y - y) * 0.5);
    this.hop = { t: 0, dur: clamp(0.32 + Math.abs(x - this.x) / (this.W * 2.6) + rise / 1400, 0.36, 0.75), x0: this.x, y0: this.y, x1: x, y1: y, h: rise };
    this.done = then ?? null;
    this.sqV -= 2.2;
    this.mode = 'hop';
  }
  /** straight up with a given speed */
  leap(v: number, vx = 0) {
    this.done = null;
    this.vy = -v;
    this.vx = vx;
    this.mode = 'air';
    this.sqV += 2.5;
  }
  ride(fn: PetBody['rider']) {
    this.done = null;
    this.vx = this.vy = 0;
    this.rider = fn;
    this.mode = 'ride';
  }
  /** stop walking (a touch interrupts, nothing pending runs) */
  halt() {
    if (this.mode === 'walk') {
      this.done = null;
      this.mode = 'stand';
      this.vx = 0;
    }
  }
  grab() {
    this.done = null;
    this.rider = null;
    this.onLand = null;
    this.mode = 'carry';
    this.samples = [];
    this.finger = { x: this.x, y: this.y - this.size * 0.7 };
  }
  /** finger in world pixels, y measured from the floor (negative = up) */
  drag(x: number, y: number) {
    this.finger = { x, y };
    const t = performance.now();
    this.samples = [...this.samples.filter((s) => t - s.t < 110), { x, y, t }];
  }
  /** let go: keep the speed of the finger, so Yumori can be tossed gently */
  release() {
    const a = this.samples[0];
    const b = this.samples[this.samples.length - 1];
    const dt = a && b ? Math.max(0.03, (b.t - a.t) / 1000) : 1;
    this.vx = a && b ? clamp((b.x - a.x) / dt, -900, 900) * 0.7 : 0;
    this.vy = a && b ? clamp((b.y - a.y) / dt, -1100, 900) * 0.7 : 0;
    this.ground = 0;
    this.y = Math.min(this.y, -1);
    this.mode = 'air';
  }
  squash(n: number) { this.sqV -= n; }
  nudgeCap(n: number) { this.capV += n; }

  // ---------------- simulation ----------------
  private finish() {
    const f = this.done;
    this.done = null;
    f?.();
  }
  private step(dt: number) {
    this.time += dt;
    const pvx = this.vx;
    const pvy = this.vy;
    let lean = 0;
    let stretch = 0;
    switch (this.mode) {
      case 'walk': {
        const d = this.tx - this.x;
        const want = Math.sign(d) * Math.min(this.speed, Math.sqrt(2 * 1100 * Math.abs(d)) + 8);
        this.vx += clamp(want - this.vx, -1900 * dt, 1900 * dt);
        const stepX = this.vx * dt;
        this.phase += Math.abs(stepX) / (this.size * 0.13);
        lean = clamp(this.vx * 0.018, -9, 9);
        if (Math.abs(d) < 2.5 || (Math.abs(stepX) >= Math.abs(d) && Math.sign(stepX) === Math.sign(d))) {
          this.x = this.tx;
          this.vx = 0;
          this.mode = 'stand';
          this.finish();
        } else this.x += stepX;
        break;
      }
      case 'hop': {
        const h = this.hop;
        h.t = Math.min(1, h.t + dt / h.dur);
        const k = h.t;
        const ny = h.y0 + (h.y1 - h.y0) * k - 4 * h.h * k * (1 - k);
        this.vy = (ny - this.y) / dt;
        this.vx = (h.x1 - h.x0) / h.dur;
        this.x = h.x0 + (h.x1 - h.x0) * k;
        this.y = ny;
        lean = clamp(this.vx * 0.02, -8, 8);
        stretch = clamp(Math.abs(this.vy) / 4200, 0, 0.12);
        if (k >= 1) {
          this.y = this.ground = h.y1;
          this.vx = this.vy = 0;
          this.mode = 'stand';
          this.sqV -= 3.4;
          this.finish();
        }
        break;
      }
      case 'air': {
        this.vy += G * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        const room = clamp(Math.round(this.cam / this.W), 0, ROOMS.length - 1);
        const lo = (room + 0.17) * this.W;
        const hi = (room + 0.83) * this.W;
        if (this.x < lo || this.x > hi) {
          this.x = clamp(this.x, lo, hi);
          if (Math.abs(this.vx) > 160) this.capV += Math.sign(this.vx) * 120;
          this.vx *= -0.45;
        }
        lean = clamp(this.vx * 0.02, -14, 14);
        stretch = clamp(Math.abs(this.vy) / 5200, 0, 0.16);
        if (this.vy > 0 && this.y >= this.ground) {
          const hit = this.vy;
          this.y = this.ground;
          this.sqV -= clamp(hit / 190, 1.4, 7);
          const again = this.onLand?.(hit);
          if (this.mode !== 'air') break;
          if (again) this.vy = -again;
          else if (hit > 640) {
            this.vy = -hit * 0.3;
            this.vx *= 0.55;
          } else {
            this.vy = this.vx = 0;
            this.mode = 'stand';
          }
        }
        break;
      }
      case 'carry': {
        const gx = this.finger.x;
        const gy = Math.min(0, this.finger.y + this.size * 0.72);
        this.vx += ((gx - this.x) * 420 - this.vx * 34) * dt;
        this.vy += ((gy - this.y) * 420 - this.vy * 34) * dt;
        this.x += this.vx * dt;
        this.y = Math.min(0, this.y + this.vy * dt);
        lean = clamp(-this.vx * 0.05, -38, 38);
        stretch = 0.05;
        break;
      }
      case 'ride': {
        const r = this.rider?.(dt);
        if (r) {
          this.vx = (r.x - this.x) / dt;
          this.vy = (r.y - this.y) / dt;
          this.x = r.x;
          this.y = r.y;
          this.ang = r.angle;
          this.angV = 0;
        }
        break;
      }
      default:
        this.vx = 0;
        this.vy = 0;
    }
    // follow-through: body swing, squash, cap
    if (this.mode !== 'ride') {
      const soft = this.mode === 'carry' || this.mode === 'air';
      this.angV += ((lean * this.amp - this.ang) * (soft ? 90 : 240) - this.angV * (soft ? 7 : 22)) * dt;
      this.ang += this.angV * dt;
    }
    this.sqV += ((stretch - this.sq) * 420 - this.sqV * 17) * dt;
    this.sq = clamp(this.sq + this.sqV * dt, -0.32, 0.24);
    const ax = clamp(this.vx - pvx, -120, 120);
    const ay = clamp(this.vy - pvy, -260, 260);
    this.capV += (-this.cap * 210 - this.capV * 11) * dt - ax * 0.34 + Math.sin(this.time * 23) * this.wind * 60 * dt + this.wind * 90 * dt;
    this.cap = clamp(this.cap + this.capV * dt, -17, 17);
    this.capYV += (-this.capY * 300 - this.capYV * 14) * dt - ay * 0.16;
    this.capY = clamp(this.capY + this.capYV * dt, -13, 6);
    // arms follow the mood, walking and falling override it
    const w = this.time;
    let [L, R, wag, sp] = ARMS[this.mood] ?? [0, 0, 2.5, 1.7];
    if (this.mode === 'walk') {
      const s = Math.sin(this.phase) * 24;
      [L, R, wag, sp] = [12 + s, 12 - s, 0, 1];
    } else if (this.mode === 'air' || this.mode === 'hop') [L, R, wag, sp] = [clamp(this.vy * 0.09 + 62, 20, 118), clamp(this.vy * 0.09 + 62, 20, 118), 8, 20];
    const f = Math.sin(w * sp) * wag * this.amp;
    const ease = 1 - Math.exp(-dt * 15);
    this.armL += (L + (this.mood === 'waving' || this.mood === 'scratching' || this.mood === 'brushing' ? 0 : f) - this.armL) * ease;
    this.armR += (R + (this.mood === 'dancing' ? -f : f) - this.armR) * ease;
    // face turns towards where Yumori is going or looking
    const dir = this.mode === 'walk' ? clamp(this.vx / 90, -1, 1) : this.look ? clamp(this.look.x, -1, 1) * 0.7 : 0;
    const up = this.look && this.mode !== 'walk' ? clamp(this.look.y, -1, 1) * 0.7 : 0;
    const fe = 1 - Math.exp(-dt * 9);
    this.faceX += (dir * 9 - this.faceX) * fe;
    this.faceY += (up * 5 - this.faceY) * fe;
    // blinks come at uneven moments, sometimes twice
    if (w > this.blinkAt) {
      const p = (w - this.blinkAt) / 0.17;
      this.blink = p < 1 ? Math.max(0.08, Math.abs(p * 2 - 1)) : 1;
      if (p >= 1) this.blinkAt = w + (Math.random() < 0.18 ? 0.12 : 1.8 + Math.random() * 3.6);
    }
    // camera
    const goal = this.camTarget + this.camDrag;
    this.camV += ((goal - this.cam) * 150 - this.camV * 24) * dt;
    this.cam += this.camV * dt;
    if (Math.abs(goal - this.cam) < 0.3 && Math.abs(this.camV) < 2) {
      this.cam = goal;
      this.camV = 0;
    }
  }
  snapCam(x: number) {
    this.cam = this.camTarget = x;
    this.camV = 0;
  }

  // ---------------- drawing ----------------
  private find(): Parts | null {
    const root = this.squashEl;
    if (!root) return null;
    if (this.parts && (this.parts.cap as Element).isConnected) {
      if (!this.parts.blink?.isConnected) this.parts.blink = root.querySelector('.yu-blink');
      return this.parts;
    }
    const q = (s: string) => root.querySelector(s)!;
    if (!q('.yu-cap')) return null;
    this.parts = { fl: q('.yu-foot-l'), fr: q('.yu-foot-r'), al: q('.yu-arm-l'), ar: q('.yu-arm-r'), cap: q('.yu-cap'), face: q('.yu-face'), mouth: q('.yu-mouth'), blink: q('.yu-blink') };
    return this.parts;
  }
  private paint() {
    if (this.track) this.track.style.transform = `translate3d(${(-this.cam).toFixed(2)}px,0,0)`;
    if (!this.pos || !this.turn || !this.squashEl) return;
    const walk = this.mode === 'walk';
    const bob = walk ? -Math.abs(Math.sin(this.phase)) * this.size * 0.035 * this.amp : 0;
    this.pos.style.transform = `translate3d(${this.x.toFixed(2)}px,${(this.y + bob).toFixed(2)}px,0)`;
    this.turn.style.transform = `rotate(${this.ang.toFixed(2)}deg)`;
    const [rate, depth] = BREATH[this.mood] ?? [0.34, 0.017];
    const br = Math.sin(this.time * rate * Math.PI * 2) * depth * this.amp;
    const s = this.sq * this.amp + br;
    this.squashEl.style.transform = `scale(${(1 - s * 0.75).toFixed(4)},${(1 + s).toFixed(4)})`;
    if (this.shadow) {
      const high = clamp((this.ground - this.y) / (this.size * 1.4), 0, 1);
      this.shadow.style.transform = `translate3d(${this.x.toFixed(2)}px,${this.ground.toFixed(2)}px,0) scale(${(1 - high * 0.5).toFixed(3)})`;
      this.shadow.style.opacity = `${(1 - high * 0.65).toFixed(2)}`;
    }
    const p = this.find();
    if (!p) return;
    const set = (el: Element | null, v: string) => el?.setAttribute('transform', v);
    if (walk) {
      const a = Math.sin(this.phase);
      const b = Math.cos(this.phase) * Math.sign(this.vx || 1);
      set(p.fl, `translate(${(b * 9).toFixed(1)} ${(-Math.max(0, a) * 11).toFixed(1)}) rotate(${(b * 10).toFixed(1)} 78 196)`);
      set(p.fr, `translate(${(-b * 9).toFixed(1)} ${(-Math.max(0, -a) * 11).toFixed(1)}) rotate(${(-b * 10).toFixed(1)} 122 196)`);
    } else if (this.mode === 'stand') {
      const shake = this.mood === 'shivering' ? Math.sin(this.time * 48) * 1.6 : 0;
      set(p.fl, `translate(${shake.toFixed(1)} 0)`);
      set(p.fr, `translate(${shake.toFixed(1)} 0)`);
    } else {
      // legs dangle in the air
      const k = Math.sin(this.time * (this.mode === 'carry' ? 11 : 6)) * (this.mode === 'carry' ? 6 : 2) * this.amp;
      const tuck = this.vy < -80 ? 5 : -2;
      set(p.fl, `translate(${(-k * 0.5).toFixed(1)} ${tuck}) rotate(${(12 + k).toFixed(1)} 78 194)`);
      set(p.fr, `translate(${(k * 0.5).toFixed(1)} ${tuck}) rotate(${(-12 + k).toFixed(1)} 122 194)`);
    }
    set(p.al, `rotate(${this.armL.toFixed(1)} 53 150)`);
    set(p.ar, `rotate(${(-this.armR).toFixed(1)} 147 150)`);
    const sway = Math.sin(this.time * 1.9) * 0.8 * this.amp;
    set(p.cap, `translate(${(this.faceX * 0.22).toFixed(2)} ${(this.capY * this.amp - br * 60).toFixed(2)}) rotate(${((this.cap + sway) * this.amp).toFixed(2)} 100 108)`);
    set(p.face, `translate(${this.faceX.toFixed(2)} ${this.faceY.toFixed(2)})`);
    set(p.blink, `translate(0 ${(140 * (1 - this.blink)).toFixed(2)}) scale(1 ${this.blink.toFixed(3)})`);
    if (this.mood === 'eating' || this.mood === 'brushing') {
      const j = Math.sin(this.time * 19);
      set(p.mouth, `translate(${(j * 1.6).toFixed(2)} ${(160 * -0.12 * j).toFixed(2)}) scale(1 ${(1 + j * 0.12).toFixed(3)})`);
    } else set(p.mouth, '');
  }
}
