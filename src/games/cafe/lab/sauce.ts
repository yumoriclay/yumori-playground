/**
 * The shape of poured sauce, shared by the pouring scene and the finished
 * picture: a rope of varying thickness, and what runs over the rim.
 * Points are x,y pairs; -1,-1 lifts the bottle. Widths go with the pairs.
 */
import type { DessertLook } from './looks';

export interface Surf { cx: number; cy: number; rx: number; ry: number }
export interface Drip { x: number; y: number; len: number; w: number; lean: number }
/** how far sauce can run down, and how much the side leans out */
const SIDE: Record<DessertLook['base'], { max: number; lean: number }> = { pancake: { max: 44, lean: 0 }, parfait: { max: 20, lean: -0.12 }, pudding: { max: 46, lean: 0.2 } };
const f1 = (n: number) => Math.round(n * 10) / 10;

const dot = (x: number, y: number, r: number) => `M${f1(x - r)} ${f1(y)}a${f1(r)} ${f1(r * 0.62)} 0 1 0 ${f1(r * 2)} 0a${f1(r)} ${f1(r * 0.62)} 0 1 0 ${f1(-r * 2)} 0Z`;
/** one path for the whole rope; grow adds an edge all round */
export function ropePath(pts: number[], w: number[], grow = 0) {
  let d = '';
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i], y = pts[i + 1];
    if (x < 0) continue;
    const r = (w[i / 2] ?? 6) / 2 + grow;
    d += dot(x, y, r);
    if (i < 2 || pts[i - 2] < 0) continue;
    const X = pts[i - 2], Y = pts[i - 1], R = (w[i / 2 - 1] ?? 6) / 2 + grow, l = Math.hypot(x - X, y - Y) || 1;
    // flattened a little: the top is seen at a slant
    const nx = -(y - Y) / l, ny = ((x - X) / l) * 0.62;
    // wound the same way as the dots, or they would cut holes in each other
    d += `M${f1(X + nx * R)} ${f1(Y + ny * R)}L${f1(x + nx * r)} ${f1(y + ny * r)}L${f1(x - nx * r)} ${f1(y - ny * r)}L${f1(X - nx * R)} ${f1(Y - ny * R)}Z`;
  }
  return d;
}
/** the light along its back */
export function shinePath(pts: number[], w: number[]) {
  let d = '', up = true;
  for (let i = 0; i < pts.length; i += 2) {
    if (pts[i] < 0 || (w[i / 2] ?? 6) < 4) { up = true; continue; }
    const k = (w[i / 2] ?? 6) * 0.16;
    d += `${up ? 'M' : 'L'}${f1(pts[i] - k)} ${f1(pts[i + 1] - k)}`; up = false;
  }
  return d;
}
/** sauce that reached the front rim runs down */
export function dripsOf(base: DessertLook['base'], s: Surf, pts: number[], w: number[]): Drip[] {
  const at = new Map<number, Drip>();
  for (let i = 0; i < pts.length; i += 2) {
    const x = pts[i], y = pts[i + 1];
    if (x < 0) continue;
    const u = (x - s.cx) / s.rx, v = (y - s.cy) / s.ry;
    if (v < 0.15 || Math.hypot(u, v) < 0.86) continue;
    const key = Math.round(x / 11), h = Math.abs(Math.sin(key * 12.9898) * 43758.5453) % 1, q = w[i / 2] ?? 6;
    const len = Math.min(SIDE[base].max, 9 + h * 24 + q * 1.3), old = at.get(key), X = key * 11, U = Math.min(0.97, Math.abs((X - s.cx) / s.rx));
    if (!old || old.len < len) at.set(key, { x: s.cx + Math.sign(X - s.cx) * U * s.rx, y: s.cy + Math.sqrt(1 - U * U) * s.ry - 2, len, w: Math.min(8, 3.4 + q * 0.42), lean: Math.sign(X - s.cx) * U * SIDE[base].lean });
  }
  return [...at.values()];
}
/** k: how far it has run, 0..1 */
export function dripPath(d: Drip, k = 1, grow = 0) {
  const l = d.len * k, r = d.w / 2 + grow, b = r * 1.25, x = d.x + d.lean * l;
  return `M${f1(d.x - r * 1.5)} ${f1(d.y - 1)}Q${f1(d.x - r)} ${f1(d.y + 2)} ${f1(d.x + d.lean * l * 0.5 - r * 0.8)} ${f1(d.y + l * 0.5)}Q${f1(x - b)} ${f1(d.y + l * 0.8)} ${f1(x - b)} ${f1(d.y + l)}A${f1(b)} ${f1(b)} 0 0 0 ${f1(x + b)} ${f1(d.y + l)}Q${f1(x + b)} ${f1(d.y + l * 0.8)} ${f1(d.x + d.lean * l * 0.5 + r * 0.8)} ${f1(d.y + l * 0.5)}Q${f1(d.x + r)} ${f1(d.y + 2)} ${f1(d.x + r * 1.5)} ${f1(d.y - 1)}Z`;
}
export const KISS_D = 'M-13 4 C -14 -6 -6 -8 -4 -12 C -2 -18 2 -20 0 -26 C 8 -20 12 -12 10 -6 C 15 -4 15 4 13 4 Z';
/** does the rope pass over this piece of cream? */
export const coats = (pts: number[], c: { x: number; y: number; s?: number }) => {
  for (let i = 0; i < pts.length; i += 2) if (pts[i] >= 0 && Math.abs(pts[i] - c.x) < 13 * (c.s ?? 1) && Math.abs(pts[i + 1] - c.y) < 9 * (c.s ?? 1)) return true;
  return false;
};
export const GRAIN: Record<string, string[]> = {
  sprinkles: ['#ff8fb1', '#8fd3f7', '#ffd36b', '#a6d98c', '#c9a6f0'],
  cocoa: ['#8a5642', '#6e4232'],
  sugar: ['#ffffff', '#fdf7ff'],
};
