/**
 * How Yumori lives in a saved room: walks, hops onto the furniture and uses it.
 * One small engine moves everything, so React only draws when a face or a prop changes.
 */
import type { GardenItem } from '../../services/progress';
import { ACTIVITIES, FLOOR_Y, RH, RW, roomItem } from './roomData';

export type Prop = null | 'book' | 'can' | 'pencil' | 'sticks' | 'berry' | 'cup' | 'cake' | 'toy' | 'balloon' | 'paper';

/** how low each thing reaches, in its own size */
const BASE: Record<string, number> = { bed: 30, sofa: 32, armchair: 32, chair: 37, desk: 33, table: 34, bookshelf: 44, toyBox: 30, fireplace: 32, drum: 28, sunflower: 46, floorLamp: 43, lamp: 32, rugRound: 20, rugRect: 20, cushion: 25 };
export const baseOf = (it: GardenItem) => it.y + (BASE[it.type] ?? 37) * it.s;
export const isRug = (id: string) => id === 'rugRound' || id === 'rugRect' || id === 'cushion';
export const TOYS = ['teddy', 'bunny', 'yumoriMini'];
export const PLANTS = ['plantPot', 'tulip', 'cactus', 'sunflower'];

/** places Yumori climbs onto (or stands behind), feet position in the thing's own size */
const SEAT: Record<string, { x: number; y: number; scale: number; behind?: boolean }> = {
  bed: { x: 14, y: 2, scale: 0.8 }, sofa: { x: 6, y: 15, scale: 0.86 }, armchair: { x: 0, y: 15, scale: 0.8 }, chair: { x: 0, y: -1, scale: 0.8 }, cushion: { x: 0, y: 4, scale: 0.95 },
  rugRound: { x: 0, y: 6, scale: 1 }, rugRect: { x: 0, y: 6, scale: 1 }, drum: { x: 0, y: 4, scale: 0.95, behind: true }, table: { x: 0, y: -9, scale: 0.95, behind: true }, desk: { x: 22, y: -5, scale: 0.95, behind: true },
};

const LONG: Record<string, number> = { nap: 8.6, relax: 6, sit: 4.6, roll: 3.6, read: 5, draw: 6, snack: 4, tea: 4.6, music: 6.4, hug: 4.6, play: 5.4, water: 4, warm: 5.4, look: 4, mirror: 4.8, wish: 4.6, lights: 2 };

/** little scenes that happen when the right things are in the same room */
export interface Moment { id: string; icons: string[]; when: (types: Set<string>, count: (l: string[]) => number, night: boolean, it: GardenItem) => boolean }
const LAMPS = ['lamp', 'floorLamp', 'paperLantern', 'fairyLights', 'starJar'];
export const MOMENTS: Moment[] = [
  { id: 'story', icons: ['sofa', 'bookshelf'], when: (t, _c, _n, it) => ['sofa', 'armchair'].includes(it.type) && t.has('bookshelf') },
  { id: 'tea', icons: ['table', 'teacup', 'teddy'], when: (t, c, _n, it) => (it.type === 'table' || it.type === 'teacup') && t.has('table') && t.has('teacup') && c(TOYS) > 0 },
  { id: 'concert', icons: ['drum', 'bunny'], when: (_t, c, _n, it) => it.type === 'drum' && c(TOYS) > 0 },
  { id: 'fire', icons: ['fireplace', 'rugRound'], when: (t, c, _n, it) => (it.type === 'fireplace' && c(['rugRound', 'rugRect', 'cushion']) > 0) || (isRug(it.type) && t.has('fireplace')) },
  { id: 'stars', icons: ['window', 'moon'], when: (_t, _c, n, it) => it.type === 'window' && n },
  { id: 'dream', icons: ['bed', 'teddy', 'moon'], when: (_t, c, n, it) => it.type === 'bed' && n && c(TOYS) > 0 },
  { id: 'plants', icons: ['plantPot', 'tulip', 'sunflower'], when: (_t, c, _n, it) => PLANTS.includes(it.type) && c(PLANTS) >= 3 },
  { id: 'show', icons: ['mirror', 'lamp'], when: (_t, c, _n, it) => it.type === 'mirror' && c(LAMPS) > 0 },
];

export interface LifeHooks {
  mood: (m: string) => void;
  prop: (p: Prop) => void;
  /** which thing is in use (drawn around Yumori) */
  using: (uid: string | null, asleep: boolean) => void;
  layer: (index: number) => void;
  aim: (uid: string | null) => void;
  bubble: (text: string | null) => void;
  sfx: (n: string, pitch?: number) => void;
  voice: (n: string) => void;
  lights: () => void;
  used: (it: GardenItem, moment: Moment | null) => void;
}

type Phase = 'idle' | 'walk' | 'hop' | 'act' | 'drag' | 'fall';
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const floorX = (x: number) => clamp(x, 34, RW - 34);
const floorY = (y: number) => clamp(y, FLOOR_Y + 26, RH - 8);

export class RoomLife {
  x = RW / 2; y = FLOOR_Y + 90; z = 0; rot = 0; sx = 1; sy = 1; scale = 1; face = 1;
  phase: Phase = 'idle';
  night = false;
  held = false;
  private items: GardenItem[] = [];
  private t = 0; private prev = 0; private dur = 1; private rest = 1.2; private clock = 0;
  private from = { x: 0, y: 0, scale: 1 }; private to = { x: 0, y: 0, scale: 1 };
  private seat: { x: number; y: number } | null = null;
  private goal: GardenItem | null = null; private last: string | null = null; private next: (() => void) | null = null;
  private moment: Moment | null = null;
  private squash = 0; private squashV = 0; private vz = 0; private swing = 0; private swingV = 0; private beat = 0; private pokes = 0;
  private springs = new Map<string, { q: number; v: number }>();
  private aimed: string | null = null; private layerAt = -2;
  private nodes = new Map<string, SVGGElement>();

  private svg: SVGSVGElement; private body: SVGGElement; private shadow: SVGEllipseElement; private fx: SVGGElement; private h: LifeHooks; private calm: boolean;
  constructor(svg: SVGSVGElement, body: SVGGElement, shadow: SVGEllipseElement, fx: SVGGElement, h: LifeHooks, calm: boolean) {
    this.svg = svg; this.body = body; this.shadow = shadow; this.fx = fx; this.h = h; this.calm = calm;
  }

  setItems(items: GardenItem[]) { this.items = items; this.nodes.clear(); }

  /* ---- things answer too ---- */
  bump(uid: string, v = 5) {
    const s = this.springs.get(uid) ?? { q: 0, v: 0 };
    s.v += this.calm ? v * 0.25 : v;
    this.springs.set(uid, s);
  }
  private node(uid: string) {
    let n = this.nodes.get(uid);
    if (!n?.isConnected) {
      n = this.svg.querySelector<SVGGElement>(`[data-live="${uid}"]`) ?? undefined;
      if (n) this.nodes.set(uid, n);
    }
    return n;
  }
  puff(text: string, x: number, y: number, o: { dx?: number; dy?: number; ms?: number; size?: number; fill?: string } = {}) {
    if (this.fx.childElementCount > 26) return;
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    el.textContent = text;
    el.setAttribute('x', String(x)); el.setAttribute('y', String(y));
    el.setAttribute('font-size', String(o.size ?? 17)); el.setAttribute('text-anchor', 'middle');
    el.setAttribute('fill', o.fill ?? '#ff7fa6');
    this.fx.appendChild(el);
    const dx = o.dx ?? (Math.random() - 0.5) * 34, dy = o.dy ?? -46;
    const a = el.animate(this.calm ? [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }]
      : [{ transform: 'none', opacity: 0 }, { transform: `translate(${dx * 0.3}px,${dy * 0.3}px)`, opacity: 1, offset: 0.2 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: o.ms ?? 1300, easing: 'ease-out' });
    a.onfinish = () => el.remove();
    a.oncancel = () => el.remove();
  }

  /* ---- what the player asks for ---- */
  /** tapping what is already in use joins in: a higher bounce, an extra drum beat */
  use(it: GardenItem) {
    if (this.phase === 'drag') return;
    if (this.phase === 'act' && this.goal?.uid === it.uid) {
      this.pokes += 1;
      this.bump(it.uid, 6);
      this.squashV -= 5;
      this.dur = Math.min(this.dur + 0.7, this.t + 9);
      const a = ACTIVITIES[it.type].act;
      if (a === 'music') { this.beat = 1; this.h.sfx('thud', 1.1 + (this.pokes % 4) * 0.12); this.puff('♫', this.x, this.y - 70); }
      else { this.h.sfx('boing', 1 + (this.pokes % 4) * 0.08); this.puff('♥', this.x, this.y - 78); }
      return;
    }
    this.leave(() => this.walkTo(it));
  }
  hello() {
    if (this.phase === 'act' || this.phase === 'hop') { this.squashV -= 6; this.puff('♥', this.x, this.y - 80); this.h.voice('laugh'); return; }
    this.next = null; this.goal = null;
    this.phase = 'fall'; this.vz = 190; this.z = 0.1;
    this.h.mood('laugh'); this.h.voice('laugh'); this.h.sfx('boing');
    this.puff('♥', this.x, this.y - 80);
  }
  grab() {
    this.finish();
    this.phase = 'drag'; this.held = true; this.goal = null; this.next = null;
    this.scale = 1; this.rot = 0;
    this.h.mood('surprised'); this.h.voice('surprise'); this.h.sfx('pickup');
    this.setLayer(this.items.length);
  }
  drag(x: number, y: number) {
    const nx = clamp(x, 20, RW - 20), ny = clamp(y + 40, 84, RH + 10);
    this.swingV += (this.x - nx) * 0.5;
    this.x = nx; this.y = ny;
    const hit = this.under();
    if ((hit?.uid ?? null) !== this.aimed) {
      this.aimed = hit?.uid ?? null;
      this.h.aim(this.aimed);
      if (hit) { this.bump(hit.uid, 4); this.h.sfx('tap', 1.2); }
      this.h.mood(hit ? 'sparkle' : 'surprised');
    }
  }
  private under(): GardenItem | null {
    let best: GardenItem | null = null, bd = 1;
    for (const it of this.items) {
      if (!ACTIVITIES[it.type]) continue;
      const d = Math.hypot((this.x - it.x) / (48 * it.s + 12), (this.y - 24 - it.y) / (44 * it.s + 14)) * (isRug(it.type) ? 1.4 : 1);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  drop() {
    if (this.phase !== 'drag') return;
    this.held = false;
    const hit = this.under();
    this.aimed = null; this.h.aim(null);
    if (hit) { this.goal = hit; this.h.mood('happy'); this.climb(hit); return; }
    const ground = floorY(this.y);
    this.z = Math.max(0.1, ground - this.y); this.y = ground; this.x = floorX(this.x);
    this.vz = 0; this.phase = 'fall';
    this.h.mood('laugh');
  }

  /* ---- moving about ---- */
  private side(it: GardenItem) { return it.x > RW / 2 ? -1 : 1; }
  private spot(it: GardenItem) {
    const wall = roomItem(it.type)?.wall || it.y < FLOOR_Y - 60;
    if (wall) {
      // stand in front of whatever is below it, not hidden behind
      const x = floorX(it.x);
      const low = this.items.filter((i) => !roomItem(i.type)?.wall && !isRug(i.type) && i.y > FLOOR_Y - 60 && i.y < FLOOR_Y + 70 && Math.abs(i.x - x) < 30 + 45 * i.s).map((i) => baseOf(i) + 8);
      return { x, y: floorY(Math.max(FLOOR_Y + 40, ...low)) };
    }
    const seat = SEAT[it.type];
    if (it.type === 'fireplace') return { x: floorX(it.x), y: floorY(baseOf(it) + 34) };
    const reach = seat ? (seat.behind ? 52 : 30) * it.s : it.type === 'balloon' ? 0 : 34 + 34 * it.s + (PLANTS.includes(it.type) ? 10 : 0);
    return { x: floorX(it.x + this.side(it) * reach), y: floorY(baseOf(it) + (seat && !seat.behind ? 16 : 6)) };
  }
  private walkTo(it: GardenItem) {
    this.goal = it; this.last = it.uid;
    const to = this.spot(it);
    this.from = { x: this.x, y: this.y, scale: this.scale };
    this.to = { ...to, scale: 1 };
    const d = Math.hypot(to.x - this.x, to.y - this.y);
    this.dur = clamp(d / 95, 0.15, 2.6);
    if (Math.abs(to.x - this.x) > 4) this.face = to.x < this.x ? -1 : 1;
    this.t = 0; this.phase = 'walk';
    this.h.mood('happy');
  }
  private hop(x: number, y: number, scale: number, done: () => void, ms = 0.46) {
    this.from = { x: this.x, y: this.y, scale: this.scale };
    this.to = { x, y, scale };
    this.dur = ms; this.t = 0; this.phase = 'hop'; this.next = done;
    this.h.sfx('boing', 1.1);
  }
  private climb(it: GardenItem) {
    const s = SEAT[it.type];
    if (!s) {
      const to = this.spot(it);
      if (Math.hypot(to.x - this.x, to.y - this.y) > 8) this.hop(to.x, to.y, 1, () => this.begin(it));
      else this.begin(it);
      return;
    }
    // standing behind something: the thing is drawn over Yumori from the start of the hop
    if (s.behind) this.setLayer(this.items.findIndex((i) => i.uid === it.uid));
    const flip = it.flip ? -1 : 1;
    this.hop(it.x + s.x * it.s * flip, it.y + s.y * it.s, s.scale * clamp(it.s / (roomItem(it.type)?.s ?? 1), 0.75, 1.25), () => { this.bump(it.uid, 8); this.squashV -= 7; this.begin(it); });
  }
  private begin(it: GardenItem) {
    const a = ACTIVITIES[it.type].act;
    this.phase = 'act'; this.t = 0; this.prev = 0; this.pokes = 0; this.beat = 0;
    this.seat = { x: this.x, y: this.y };
    this.dur = LONG[a] ?? 4;
    if (!SEAT[it.type] && !roomItem(it.type)?.wall && Math.abs(it.x - this.x) > 6) this.face = it.x < this.x ? -1 : 1;
    const types = new Set(this.items.map((i) => i.type));
    this.moment = MOMENTS.find((m) => m.when(types, (l) => this.items.filter((i) => l.includes(i.type)).length, this.night, it)) ?? null;
    if (this.moment) this.dur += 1.6;
    const p: Partial<Record<string, Prop>> = { read: 'book', water: 'can', draw: 'pencil', music: 'sticks', tea: 'cup', snack: it.type === 'cupcake' ? 'cake' : 'berry', hug: 'toy' };
    this.h.prop(this.moment?.id === 'tea' ? 'cup' : it.type === 'balloon' ? 'balloon' : this.moment?.id === 'story' ? 'book' : p[a] ?? null);
    this.h.using(it.uid, false);
    this.h.mood(a === 'nap' ? 'giggle' : a === 'tea' || a === 'snack' ? 'aah' : ACTIVITIES[it.type].mood);
    this.h.bubble(null);
    this.h.used(it, this.moment);
  }
  /** put everything back where it belongs */
  private finish() {
    this.h.prop(null); this.h.using(null, false); this.h.bubble(null);
    this.rot = 0; this.z = 0; this.moment = null; this.seat = null;
    if (this.aimed) { this.aimed = null; this.h.aim(null); }
  }
  private leave(then: () => void) {
    const it = this.goal, seated = this.phase === 'act' && it && SEAT[it.type];
    const midHop = this.phase === 'hop' || this.phase === 'fall';
    this.finish();
    if (seated || midHop) {
      const to = seated ? this.spot(it) : { x: floorX(this.x), y: floorY(this.y) };
      this.hop(to.x, to.y, 1, then, 0.4);
    } else then();
  }

  /* ---- depth ---- */
  private setLayer(i: number) { if (i !== this.layerAt) { this.layerAt = i; this.h.layer(i); } }
  private depth() {
    if (this.phase === 'drag') return;
    const at = this.goal ? this.items.findIndex((i) => i.uid === this.goal!.uid) : -1;
    if ((this.phase === 'act' || this.phase === 'hop') && at >= 0) {
      this.setLayer(SEAT[this.goal!.type]?.behind ? at : Math.max(at + 1, this.floorLayer()));
      return;
    }
    this.setLayer(this.floorLayer());
  }
  private floorLayer() {
    const feet = this.y + 5;
    const f = this.items.findIndex((i) => !roomItem(i.type)?.wall && !isRug(i.type) && baseOf(i) > feet && i.y > FLOOR_Y - 60);
    return f < 0 ? this.items.length : f;
  }

  /* ---- every frame ---- */
  step(dt: number) {
    this.clock += dt;
    this.t += dt;
    const c = this.calm ? 0.15 : 1;
    this.squashV += (-170 * this.squash - 13 * this.squashV) * dt;
    this.squash += this.squashV * dt * c;
    let tilt = 0;

    if (this.phase === 'idle') {
      this.rest -= dt;
      this.sy = 1 + Math.sin(this.clock * 2.4) * 0.015;
      if (this.rest <= 0) {
        this.rest = 2;
        const all = this.items.filter((i) => ACTIVITIES[i.type] && ACTIVITIES[i.type].act !== 'lights');
        const pool = all.filter((i) => i.uid !== this.last);
        const pick = (pool.length ? pool : all)[Math.floor(Math.random() * (pool.length || all.length))];
        if (pick) this.walkTo(pick);
      }
    } else if (this.phase === 'walk') {
      const k = Math.min(1, this.t / this.dur), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      this.x = this.from.x + (this.to.x - this.from.x) * e;
      this.y = this.from.y + (this.to.y - this.from.y) * e;
      this.z = Math.abs(Math.sin(this.t * 8.5)) * 7 * c;
      tilt = Math.sin(this.t * 8.5) * 6 * c;
      if (k >= 1) { this.z = 0; if (this.goal) this.climb(this.goal); else this.phase = 'idle'; }
    } else if (this.phase === 'hop') {
      const k = Math.min(1, this.t / this.dur);
      this.x = this.from.x + (this.to.x - this.from.x) * k;
      this.y = this.from.y + (this.to.y - this.from.y) * k;
      this.scale = this.from.scale + (this.to.scale - this.from.scale) * k;
      this.z = Math.sin(k * Math.PI) * 34 * (this.calm ? 0.4 : 1);
      if (k >= 1) { this.z = 0; this.squashV -= 5; const n = this.next; this.next = null; this.phase = 'idle'; n?.(); }
    } else if (this.phase === 'fall') {
      this.vz -= 900 * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.squashV = -Math.min(9, Math.abs(this.vz) / 45);
        if (this.vz < -170 && !this.calm) { this.vz = -this.vz * 0.4; this.h.sfx('drop', 1.2); }
        else { this.phase = 'idle'; this.rest = 1.5; this.h.mood('happy'); }
      }
    } else if (this.phase === 'drag') {
      this.swingV += (-90 * this.swing - 7 * this.swingV) * dt;
      this.swing = clamp(this.swing + this.swingV * dt, -34, 34);
      tilt = this.swing * c;
    } else if (this.goal && this.seat) {
      tilt = this.act(this.goal, dt, c);
      this.prev = this.t;
      if (this.t >= this.dur) {
        const back = SEAT[this.goal.type] ? this.spot(this.goal) : null;
        this.finish();
        this.h.mood('happy');
        this.rest = 1 + Math.random() * 1.6;
        if (back) this.hop(back.x, back.y, 1, () => { this.goal = null; this.rest = 1 + Math.random(); });
        else { this.goal = null; this.phase = 'idle'; }
      }
    }
    if (this.phase !== 'drag' && this.phase !== 'hop' && this.phase !== 'act') this.scale += (1 - this.scale) * Math.min(1, dt * 8);
    this.depth();
    this.paint(tilt + this.rot);

    for (const [uid, s] of this.springs) {
      s.v += (-210 * s.q - 10 * s.v) * dt;
      s.q = clamp(s.q + s.v * dt, -0.4, 0.4);
      const n = this.node(uid);
      const still = Math.abs(s.q) < 0.002 && Math.abs(s.v) < 0.02;
      if (n) n.setAttribute('transform', still ? '' : `translate(0 34) scale(${(1 + s.q * 0.5).toFixed(3)} ${(1 - s.q).toFixed(3)}) translate(0 -34)`);
      if (still) this.springs.delete(uid);
    }
  }
  private at(s: number) { return this.prev < s && this.t >= s; }
  private every(s: number, from = 0, to = Infinity) { return this.t > from && this.t < to && Math.floor((this.prev - from) / s) !== Math.floor((this.t - from) / s); }

  /** the using itself; returns how far Yumori leans */
  private act(it: GardenItem, dt: number, c: number): number {
    const a = ACTIVITIES[it.type].act, t = this.t, home = this.seat!, m = this.moment?.id, end = this.dur;
    const top = () => this.y - this.z - 78 * this.scale;
    const toys = this.items.filter((i) => TOYS.includes(i.type));
    this.x = home.x; this.y = home.y;
    switch (a) {
      case 'nap': {
        if (t < 2.4) { // first: bounce on the bed!
          const k = (t / 0.6) % 1;
          this.z = Math.sin(k * Math.PI) * (30 + this.pokes * 5) * c;
          if (this.every(0.6)) { this.bump(it.uid, 7); this.squashV -= 6; this.h.sfx('boing', 0.95 + Math.min(4, t / 0.6) * 0.07); }
          return Math.sin(t * 5) * 8 * c;
        }
        if (this.at(2.4)) { this.h.mood('yawn'); this.h.voice('yawn'); }
        if (this.at(3.3)) { this.h.mood('asleep'); this.h.using(it.uid, true); this.h.sfx('rustle'); }
        const k = clamp((t - 2.7) / 0.7, 0, 1), f = it.flip ? -1 : 1;
        this.z = 0; this.face = f;
        this.rot = -56 * f * k;
        this.x = home.x + 13 * it.s * f * k; this.y = home.y - 10 * k;
        this.sy = 1 + Math.sin(t * 2.2) * 0.02 * k;
        if (this.every(1.1, 3.6, end - 0.4)) this.puff('z', this.x - 40 * f, this.y - 34, { dx: -16 * f, fill: '#8f7bd6', size: 20 });
        if (this.every(2.4, 3.8, end - 1)) this.h.voice('snore');
        if (m === 'dream' && this.every(0.5, 4)) this.puff('★', this.x - 60 + Math.random() * 120, this.y - 30, { dy: -80, fill: '#ffd34d', ms: 2200 });
        if (this.at(end - 0.3)) { this.h.using(it.uid, false); this.h.mood('happy'); this.h.voice('stretch'); }
        if (t > end - 0.3) this.rot *= Math.max(0, (end - t) / 0.3);
        return 0;
      }
      case 'relax': {
        this.sy = 1 + Math.sin(t * 2) * 0.025;
        if (m === 'story' && this.every(1.5, 0.4)) { this.h.sfx('rustle', 1.1); this.puff(['✿', '★', '♥', '☁'][Math.floor(t / 1.5) % 4], this.x, top() + 40, { dy: -70, ms: 1900 }); }
        if (m === 'fire') this.embers(it);
        if (!m && this.every(1.8, 0.3)) this.puff('♪', this.x + 20, top() + 20, { fill: '#8f7bd6' });
        return Math.sin(t * 1.6) * 4 * c;
      }
      case 'sit':
        if (this.every(0.9, 0.3)) { this.squashV -= 3; this.bump(it.uid, 2); this.puff('♪', this.x, top() + 16, { fill: '#8f7bd6' }); }
        return Math.sin(t * 3.5) * 9 * c;
      case 'roll': {
        if (m === 'fire' && t > 3) { this.rot = 0; this.embers(it); return Math.sin(t * 1.6) * 3 * c; }
        const w = Math.max(18, 40 * it.s - 14), k = clamp(t / Math.min(3.2, end), 0, 1);
        const s = Math.sin(k * Math.PI * 2);
        this.x = clamp(home.x + s * w, 24, RW - 24);
        this.rot = c === 1 ? s * 360 : s * 10;
        // turn around the tummy, not the toes
        this.z = c === 1 ? 26 * (1 - Math.cos((this.rot * Math.PI) / 180)) : 0;
        this.x += c === 1 ? -26 * Math.sin((this.rot * Math.PI) / 180) : 0;
        if (this.every(0.8, 0, 3.2)) this.h.voice('laugh');
        return 0;
      }
      case 'read':
        if (this.at(0.1)) this.bump(it.uid, 4);
        if (this.every(1.2, 0.3)) { this.h.sfx('rustle'); this.puff(['✿', '★', '☁', '♥'][Math.floor(t / 1.2) % 4], this.x, top() + 40, { dy: -66, ms: 1700 }); }
        return Math.sin(t * 1.8) * 3 * c;
      case 'draw':
        if (t < end - 2) { if (this.every(0.35, 0.2)) { this.h.sfx('tap', 1.3 + Math.random() * 0.3); this.bump(it.uid, 0.8); } return Math.sin(t * 9) * 3 * c; }
        if (this.at(end - 2)) { this.h.prop('paper'); this.h.mood('sparkle'); this.h.sfx('tada'); this.h.voice('happy'); this.squashV -= 6; }
        this.z = Math.abs(Math.sin((t - end + 2) * 5)) * 9 * c;
        return 0;
      case 'snack':
      case 'tea': {
        const big = m === 'tea';
        if (this.every(1.1, 0.7, end - 0.5)) {
          this.h.mood('chew'); this.squashV -= 3;
          this.h.sfx(a === 'tea' || big ? 'slurp' : 'munch', 0.95 + Math.random() * 0.15);
          this.puff(a === 'tea' || big ? '~' : '•', this.x + 8, top() + 44, { fill: a === 'tea' || big ? '#b9a0dc' : '#e58a6f' });
          if (big) toys.forEach((q) => { this.bump(q.uid, 5); this.puff('♥', q.x, q.y - 24 * q.s); });
        }
        if (this.at(end - 0.7)) { this.h.mood('yum'); this.h.voice('yum'); this.puff('♥', this.x, top() + 10); }
        return Math.sin(t * 2.4) * 3 * c;
      }
      case 'music': {
        this.beat = Math.max(0, this.beat - dt * 5);
        const hit = this.every(0.4, 0.2);
        if (hit) {
          const n = Math.floor(t / 0.4);
          this.beat = 1; this.bump(it.uid, 4); this.squashV -= 2.5;
          this.h.sfx('thud', [1, 1.25, 1, 1.5][n % 4]);
          if (n % 2) this.puff(n % 4 === 1 ? '♫' : '♪', this.x, top() + 14, { fill: ['#ff7fa6', '#8f7bd6', '#4fb58c'][n % 3], dx: (Math.random() - 0.5) * 80 });
          if (m === 'concert') toys.forEach((q) => { this.bump(q.uid, 9); if (n % 3 === 0) this.puff('♪', q.x, q.y - 26 * q.s); });
        }
        this.body.style.setProperty('--hit', this.beat.toFixed(2));
        return Math.sin(t * 7.85) * 7 * c;
      }
      case 'hug':
        if (this.every(1, 0.2)) { this.puff('♥', this.x, top() + 24); this.squashV -= 3; }
        if (this.at(2.4)) { this.h.voice('love'); this.h.sfx('sparkle'); }
        if (t > 2.4 && t < 3.4 && c === 1) this.sx = Math.cos((t - 2.4) * Math.PI * 4); else this.sx = 1;
        return Math.sin(t * 2.6) * 8 * c;
      case 'play':
        if (it.type === 'balloon') { // up we go
          const k = Math.sin(clamp(t / end, 0, 1) * Math.PI);
          this.z = Math.sqrt(k) * Math.min(120, this.y - 130) * (this.calm ? 0.4 : 1);
          this.x = clamp(home.x + Math.sin(t * 1.3) * 26 * c, 34, RW - 34);
          if (this.at(0.05)) this.h.voice('surprise');
          if (this.at(0.9)) { this.h.mood('laugh'); this.h.voice('laugh'); }
          return Math.sin(t * 2) * 10 * c;
        }
        if (this.every(0.45, 0.1, end - 0.4)) { // the box throws surprises, Yumori jumps for them
          this.bump(it.uid, 6); this.h.sfx('pop', 0.9 + Math.random() * 0.5);
          this.puff(['★', '●', '♥', '◆', '▲'][Math.floor(t / 0.45) % 5], it.x, it.y - 24 * it.s, { dx: (this.x - it.x) * (0.4 + Math.random()), dy: -70 - Math.random() * 40, size: 22, fill: ['#ffc83d', '#8fc7ff', '#ff7fa6', '#8f7bd6', '#6fcfa3'][Math.floor(t / 0.45) % 5], ms: 1500 });
        }
        this.z = Math.abs(Math.sin(t * 5.5)) * 16 * c;
        return Math.sin(t * 5.5) * 8 * c;
      case 'water': {
        const dir = it.x < this.x ? -1 : 1;
        if (this.every(0.16, 0.4, end - 1.3)) this.puff('•', this.x + dir * 34, this.y - 38, { dx: (it.x - this.x) * 0.35 - dir * 8, dy: 30, ms: 520, fill: '#6bb8f0', size: 15 });
        if (this.every(0.7, 0.4, end - 1.2)) this.h.sfx('water');
        if (this.at(end - 1.1)) {
          const all = m === 'plants' ? this.items.filter((i) => PLANTS.includes(i.type)) : [it];
          this.h.mood('sparkle'); this.h.sfx('grow'); this.h.voice('happy'); this.squashV -= 5;
          all.forEach((q) => { this.bump(q.uid, -13); this.puff('✿', q.x - 12, q.y - 30 * q.s); this.puff('✦', q.x + 12, q.y - 26 * q.s, { fill: '#ffc83d' }); });
        }
        return (t < end - 1.2 ? dir * 9 : 0) * c;
      }
      case 'warm':
        this.embers(it);
        return Math.sin(t * 1.6) * 4 * c;
      case 'look':
        this.z = Math.max(0, Math.sin(t * 2.2)) * 6 * c;
        if (it.type === 'clock' && this.every(0.5)) { this.bump(it.uid, 2.4); this.h.sfx('tap', Math.floor(t * 2) % 2 ? 1.5 : 1.2); }
        if (m === 'stars') { if (this.every(0.55, 0.3)) { this.puff('★', it.x - 30 + Math.random() * 60, it.y - 20, { dx: -40, dy: 60, ms: 1500, fill: '#ffe27a', size: 14 }); this.h.sfx('twinkle', 0.9 + Math.random() * 0.5); } }
        else if (it.type === 'window' && this.every(1.3, 0.3)) this.puff('☁', it.x - 30, it.y - 10, { dx: 60, dy: -6, ms: 1900, fill: '#9fc6ea' });
        return Math.sin(t * 1.4) * 5 * c;
      case 'mirror': {
        const pose = Math.floor(t / 0.95);
        if (this.every(0.95)) { this.h.mood(['wink', 'sparkle', 'blush', 'love', 'laugh', 'wink'][pose % 6]); this.squashV -= 5; this.face = -this.face; this.h.sfx('twinkle', 1 + pose * 0.06); this.puff('✦', this.x + (pose % 2 ? 26 : -26), top() + 20, { fill: '#ffc83d' }); this.bump(it.uid, 1.6); }
        if (m === 'show' && this.every(0.22)) this.puff(['●', '★', '♥'][Math.floor(t * 5) % 3], this.x - 70 + Math.random() * 140, top() - 40, { dy: 90, ms: 1500, size: 12, fill: ['#ff8fb1', '#ffd34d', '#8fc7ff', '#b79cf0'][Math.floor(t * 5) % 4] });
        return (pose % 2 ? 9 : -9) * c;
      }
      case 'wish':
        if (this.at(1)) { this.h.mood('cozy'); this.h.voice('hum'); }
        if (this.every(0.32, 0.2, end - 0.6)) { this.puff('★', it.x + (Math.random() - 0.5) * 20, it.y - 20 * it.s, { dy: -110, dx: (Math.random() - 0.5) * 70, ms: 2200, fill: '#ffd34d' }); this.bump(it.uid, 1); }
        if (this.at(end - 0.8)) this.h.mood('sparkle');
        return Math.sin(t * 1.5) * 4 * c;
      case 'lights':
        this.z = t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 30 * (this.calm ? 0.3 : 1) : 0;
        if (this.at(0.35)) { this.h.lights(); this.bump(it.uid, 7); this.h.sfx('switch'); }
        return 0;
      default:
        return 0;
    }
  }
  private embers(it: GardenItem) {
    const f = this.items.find((i) => i.type === 'fireplace') ?? it;
    if (this.every(0.3)) this.puff('•', f.x + (Math.random() - 0.5) * 24 * f.s, f.y + 10, { dy: -70, fill: '#ff9f4d', ms: 1500 });
    if (this.every(1.6)) this.puff('♥', this.x, this.y - 84 * this.scale);
  }

  private paint(tilt: number) {
    const q = this.phase === 'act' ? 1 : (this.sx = 1);
    const sq = clamp(this.squash, -0.35, 0.35);
    this.body.setAttribute('transform', `translate(${this.x.toFixed(2)} ${(this.y - this.z).toFixed(2)}) rotate(${tilt.toFixed(2)}) scale(${(this.scale * this.face * this.sx * q * (1 - sq * 0.6)).toFixed(3)} ${(this.scale * this.sy * (1 + sq)).toFixed(3)})`);
    const lift = this.phase === 'drag' ? 60 : this.z;
    const k = clamp(1 - lift / 170, 0.35, 1);
    this.shadow.setAttribute('cx', this.x.toFixed(1));
    this.shadow.setAttribute('cy', (this.phase === 'drag' ? floorY(this.y + 20) : this.y - 1).toFixed(1));
    this.shadow.setAttribute('rx', (21 * k * this.scale).toFixed(1));
    this.shadow.setAttribute('opacity', this.rot && this.phase === 'act' ? '0' : (0.16 * k).toFixed(2));
  }
}
