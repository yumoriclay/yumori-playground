/**
 * A tiny real fluid: colour and surface height carried by a moving velocity
 * field (stable fluids on a small grid). Batter, cream, custard and latte art
 * all use it, so what is mixed really swirls and blends under the finger.
 */
import { rgb, type RGB } from './draw';

export class Fluid {
  readonly n: number;
  private s: number;
  c: Float32Array[]; // r, g, b
  h: Float32Array;
  private u: Float32Array;
  private v: Float32Array;
  private p: Float32Array;
  private d: Float32Array;
  private t: Float32Array;
  private inside: Uint8Array;
  private img: ImageData;
  private cv: HTMLCanvasElement;
  private cx: CanvasRenderingContext2D;
  cells = 0;

  constructor(color: string, n = 92) {
    this.n = n;
    this.s = n * n;
    const f = () => new Float32Array(this.s);
    this.c = [f(), f(), f()];
    this.h = f(); this.u = f(); this.v = f(); this.p = f(); this.d = f(); this.t = f();
    this.inside = new Uint8Array(this.s);
    const col = rgb(color);
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const dx = (x + 0.5) / n * 2 - 1, dy = (y + 0.5) / n * 2 - 1;
      if (dx * dx + dy * dy < 0.985) { this.inside[y * n + x] = 1; this.cells++; }
    }
    this.c.forEach((a, k) => a.fill(col[k]));
    this.cv = document.createElement('canvas');
    this.cv.width = this.cv.height = n;
    this.cx = this.cv.getContext('2d')!;
    this.img = this.cx.createImageData(n, n);
  }

  /** run fn on cells near a point given in -1..1 */
  private near(x: number, y: number, r: number, fn: (i: number, w: number) => void) {
    const n = this.n, gx = (x + 1) / 2 * n, gy = (y + 1) / 2 * n, gr = r / 2 * n;
    const x0 = Math.max(1, Math.floor(gx - gr)), x1 = Math.min(n - 2, Math.ceil(gx + gr));
    const y0 = Math.max(1, Math.floor(gy - gr)), y1 = Math.min(n - 2, Math.ceil(gy + gr));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const q = ((i + 0.5 - gx) ** 2 + (j + 0.5 - gy) ** 2) / (gr * gr);
      if (q < 1 && this.inside[j * n + i]) fn(j * n + i, 1 - q);
    }
  }

  /** drop some colour on the surface */
  blob(x: number, y: number, r: number, color: string | RGB, amount = 1, bump = 0) {
    const col = typeof color === 'string' ? rgb(color) : color;
    this.near(x, y, r, (i, w) => {
      const a = Math.min(1, w * 2.4) * amount;
      for (let k = 0; k < 3; k++) this.c[k][i] += (col[k] - this.c[k][i]) * a;
      this.h[i] += bump * w;
    });
  }

  /** push the surface: velocity in units (-1..1) per second */
  stir(x: number, y: number, vx: number, vy: number, r: number, carve = 0) {
    const k = this.n / 2;
    const sp = Math.hypot(vx, vy) || 1;
    const gx = (x + 1) / 2 * this.n, gy = (y + 1) / 2 * this.n;
    this.near(x, y, r, (i, w) => {
      const f = Math.min(1, w * 1.6);
      this.u[i] += (vx * k - this.u[i]) * f;
      this.v[i] += (vy * k - this.v[i]) * f;
      if (carve) {
        // a groove in the middle of the stroke with a ridge on each side
        const px = (i % this.n) + 0.5 - gx, py = Math.floor(i / this.n) + 0.5 - gy;
        const side = Math.abs((px * -vy + py * vx) / sp) / (r / 2 * this.n);
        this.h[i] += ((side < 0.42 ? -0.7 : 0.55) * carve - this.h[i]) * w * 0.35;
      }
    });
  }

  /** pull every cell's colour towards one colour (cooking, dissolving) */
  tint(color: RGB, k: number) {
    for (let q = 0; q < 3; q++) { const a = this.c[q], v = color[q]; for (let i = 0; i < this.s; i++) a[i] += (v - a[i]) * k; }
  }

  step(dt: number, drag: number, relax: number, settle = 0) {
    const { n, u, v, p, d, inside } = this;
    const damp = Math.exp(-dt * drag);
    for (let i = 0; i < this.s; i++) { if (inside[i]) { u[i] *= damp; v[i] *= damp; } else { u[i] = v[i] = 0; } }
    // keep the flow divergence-free so it curls instead of piling up
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; d[i] = inside[i] ? 0.5 * (u[i + 1] - u[i - 1] + v[i + n] - v[i - n]) : 0; p[i] *= 0.8; }
    for (let k = 0; k < 10; k++) for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (inside[i]) p[i] = (p[i - 1] + p[i + 1] + p[i - n] + p[i + n] - d[i]) * 0.25; }
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (inside[i]) { u[i] -= 0.5 * (p[i + 1] - p[i - 1]); v[i] -= 0.5 * (p[i + n] - p[i - n]); } }
    this.advect(this.u, dt, 0); this.advect(this.v, dt, 1);
    this.advect(this.c[0], dt); this.advect(this.c[1], dt); this.advect(this.c[2], dt); this.advect(this.h, dt);
    const rh = Math.exp(-dt * relax);
    for (let i = 0; i < this.s; i++) this.h[i] *= rh;
    if (settle > 0) { const m = this.mean(); this.tint(m, Math.min(1, settle * dt)); }
  }

  private advect(a: Float32Array, dt: number, comp = -1) {
    const { n, u, v, t, inside } = this;
    for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      if (!inside[i]) { t[i] = comp >= 0 ? 0 : a[i]; continue; }
      let bx = x - u[i] * dt, by = y - v[i] * dt;
      bx = bx < 0.5 ? 0.5 : bx > n - 1.5 ? n - 1.5 : bx;
      by = by < 0.5 ? 0.5 : by > n - 1.5 ? n - 1.5 : by;
      const ix = bx | 0, iy = by | 0, fx = bx - ix, fy = by - iy, j = iy * n + ix;
      // never pull colour in from outside the bowl
      const a0 = inside[j] ? a[j] : a[i], a1 = inside[j + 1] ? a[j + 1] : a[i], a2 = inside[j + n] ? a[j + n] : a[i], a3 = inside[j + n + 1] ? a[j + n + 1] : a[i];
      t[i] = (a0 * (1 - fx) + a1 * fx) * (1 - fy) + (a2 * (1 - fx) + a3 * fx) * fy;
    }
    for (let i = 0; i < this.s; i++) if (inside[i]) a[i] = t[i];
  }

  mean(): RGB {
    const m = [0, 0, 0];
    for (let i = 0; i < this.s; i++) if (this.inside[i]) for (let k = 0; k < 3; k++) m[k] += this.c[k][i];
    return [m[0] / this.cells, m[1] / this.cells, m[2] / this.cells];
  }

  /** how uneven the colour still is (0 = perfectly mixed) */
  uneven() {
    const m = this.mean();
    let e = 0;
    for (let i = 0; i < this.s; i++) if (this.inside[i]) for (let k = 0; k < 3; k++) e += (this.c[k][i] - m[k]) ** 2;
    return Math.sqrt(e / this.cells / 3);
  }

  at(x: number, y: number): RGB {
    const n = this.n, i = Math.min(n - 1, Math.max(0, Math.floor((y + 1) / 2 * n))) * n + Math.min(n - 1, Math.max(0, Math.floor((x + 1) / 2 * n)));
    return [this.c[0][i], this.c[1][i], this.c[2][i]];
  }

  flow(x: number, y: number): [number, number] {
    const n = this.n, i = Math.min(n - 1, Math.max(0, Math.floor((y + 1) / 2 * n))) * n + Math.min(n - 1, Math.max(0, Math.floor((x + 1) / 2 * n)));
    return [this.u[i] / (n / 2), this.v[i] / (n / 2)];
  }

  /** draw it as a round surface lit from the top left */
  draw(g: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry = rx, shine = 1) {
    const { n, h, img } = this;
    const [R, G, B] = this.c;
    const px = img.data;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, o = i * 4;
      const e = x > 0 && x < n - 1 && y > 0 && y < n - 1 ? (h[i + 1] - h[i - 1] + h[i + n] - h[i - n]) : 0;
      const l = Math.max(-34, Math.min(46, e * 62 * shine));
      px[o] = R[i] + l; px[o + 1] = G[i] + l; px[o + 2] = B[i] + l; px[o + 3] = 255;
    }
    this.cx.putImageData(img, 0, 0);
    g.save();
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.clip();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(this.cv, cx - rx * 1.015, cy - ry * 1.015, rx * 2.03, ry * 2.03);
    g.restore();
  }
}
