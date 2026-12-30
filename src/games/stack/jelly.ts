/**
 * Makes the tower wobble like jelly: every layer is a small weight on springs
 * tied to its neighbours. Only the drawing moves. The game keeps judging drops
 * on the real positions, and the sliding layer rides along with the top, so
 * what looks lined up is lined up.
 */
import { LH } from './deco';
import { FEEL, type Feel } from './layerBody';

const STEP = 1 / 120;
export class Jelly {
  private x: number[] = [];
  private vx: number[] = [];
  private q: number[] = []; // squash
  private vq: number[] = [];
  private up: number[] = []; // height above its resting place
  private vup: number[] = [];
  private els: (HTMLElement | SVGElement | null)[] = [];
  private bank = 0;
  private t = 0;
  /** how nervous the tower is, 0..1 */
  nerves = 0;
  top = { x: 0, y: 0 };
  feel: Feel;
  /** true when nothing should wobble: firm kinds, or reduced motion */
  readonly calm: boolean;
  constructor(calm: boolean, kind = 'cake') { this.feel = FEEL[kind] ?? FEEL.cake; this.calm = calm || !!this.feel.rigid; }

  /** hand over the layer elements, bottom first */
  bind(els: (HTMLElement | SVGElement)[]) {
    this.els = els;
    while (this.x.length < els.length) [this.x, this.vx, this.q, this.vq, this.up, this.vup].forEach((a) => a.push(0));
    [this.x, this.vx, this.q, this.vq, this.up, this.vup].forEach((a) => { a.length = els.length; });
  }
  /** layer i lands from a little above; `side` pushes it sideways (-1..1) */
  land(i: number, side: number) {
    if (this.calm) return;
    while (this.x.length <= i) [this.x, this.vx, this.q, this.vq, this.up, this.vup].forEach((a) => a.push(0));
    this.up[i] = 16; this.vup[i] = -60;
    this.x[i] = this.x[i - 1] ?? 0;
    this.vx[i] += side * 190 * this.feel.side;
  }
  shove(v: number) { if (!this.calm) for (let i = 1; i < this.vx.length; i++) this.vx[i] += (v * this.feel.side * i) / this.vx.length; }
  thump(v = 5) { const i = this.vq.length - 1; if (!this.calm && i > 0) this.vq[i] += v * this.feel.squash; }

  frame(dt: number) {
    if (this.calm) return;
    this.bank = Math.min(0.05, this.bank + dt);
    while (this.bank >= STEP) { this.bank -= STEP; this.step(); }
    let sink = 0;
    for (let i = 0; i < this.els.length; i++) {
      const q = Math.max(-0.3, Math.min(0.46, this.q[i]));
      const y = sink - this.up[i];
      const el = this.els[i];
      if (el) el.style.transform = `translate(${this.x[i].toFixed(2)}px, ${y.toFixed(2)}px) scale(${(1 + q * 0.4).toFixed(3)}, ${(1 - q).toFixed(3)})`;
      sink += q * LH;
      this.top = { x: this.x[i], y: sink };
    }
  }
  private step() {
    const { x, vx, q, vq, up, vup } = this;
    const n = x.length;
    const f = this.feel;
    this.t += STEP;
    const breeze = Math.sin(this.t * 1.9) * (4 + this.nerves * 26) * f.side;
    for (let i = 1; i < n; i++) {
      const above = i + 1 < n ? x[i + 1] - x[i] : 0;
      const a = f.tie * (x[i - 1] - x[i]) + f.tie * above - f.home * x[i] - f.damp * vx[i] + (breeze * i) / n;
      vx[i] += a * STEP;
      const qa = i + 1 < n ? q[i + 1] - q[i] : 0;
      vq[i] += (-f.soft * q[i] + 2 * f.soft * (qa + q[i - 1] - q[i]) - f.settle * vq[i]) * STEP;
      if (up[i] > 0) {
        vup[i] -= 2200 * STEP;
        up[i] += vup[i] * STEP;
        if (up[i] <= 0) { vq[i] += Math.min(9, -vup[i] / 30) * f.squash; up[i] = 0; vup[i] = 0; }
      }
    }
    for (let i = 1; i < n; i++) { x[i] = Math.max(-26, Math.min(26, x[i] + vx[i] * STEP)); q[i] += vq[i] * STEP; }
  }
}
