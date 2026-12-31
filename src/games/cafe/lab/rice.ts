/**
 * The shape of an onigiri, shared by the cooking stage and the saved picture.
 * 300×210 units, its middle at (150,116); shape 0 = a loose heap, 1 = a neat triangle.
 */
const TAU = Math.PI * 2, f1 = (n: number) => Math.round(n * 10) / 10;
export const sizeOf = (scoops: number) => (scoops <= 0 ? 0 : 0.55 + Math.min(scoops, 5) * 0.15);
const SIDES = [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 - TAU / 3];
/** how far the edge is in one direction */
export function reach(a: number, shape: number, size: number) {
  const k = Math.max(0, Math.min(1, shape)), p = 5.6, m = 0.1 + k * 0.6;
  let s = 0;
  for (const n of SIDES) { const c = Math.cos(a - n); if (c > 0) s += c ** p; }
  const lump = (1 - k) * (Math.sin(a * 5 + 1) * 1.6 + Math.sin(a * 8 + 2.4) * 1.2);
  return (43 * (1 - m) + 34 * s ** (-1 / p) * m + lump) * size;
}
export function ricePath(shape: number, size: number, grow = 0) {
  let d = '';
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, r = reach(a, shape, size) + grow; d += `${i ? 'L' : 'M'}${f1(150 + Math.cos(a) * r)} ${f1(116 + Math.sin(a) * r)}`; }
  return d + 'Z';
}
/** grains of rice; part 0 = the light ones, 1 = the little shadows under them */
export function grainPath(shape: number, size: number, part: 0 | 1) {
  let d = '';
  for (let i = 0; i < 96; i++) {
    const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 96) * reach(a, shape, size) * 0.93, t = i * 1.7, x = 150 + Math.cos(a) * r, y = 116 + Math.sin(a) * r + part * 1.1, ux = Math.cos(t) * 2.5, uy = Math.sin(t) * 2.5;
    d += `M${f1(x - ux)} ${f1(y - uy)}L${f1(x + ux)} ${f1(y + uy)}`;
  }
  return d;
}
/** the band of nori, folded up from below; k = how far it has come up */
export const noriPath = (size: number, k = 1) => { const w = 25 * size, b = 116 + 36 * size, t = b - 38 * size * k; return `M${f1(150 - w)} ${f1(t + 1.5)}Q150 ${f1(t - 1)} ${f1(150 + w)} ${f1(t + 1.5)}L${f1(150 + w * 1.04)} ${f1(b - 1.5)}Q150 ${f1(b + 2.5)} ${f1(150 - w * 1.04)} ${f1(b - 1.5)}Z`; };
export const FILL: Record<string, string> = { salmon: '#ff9f7f', mushroom: '#b98a6a', cheese: '#ffd75e', redBean: '#8a4a4a', egg: '#ffd36b' };
/** the filling peeking out on top */
export const peekPath = (size: number) => { const y = 116 - 35 * size; return `M${f1(150 - 13 * size)} ${f1(y + 2)}C${f1(150 - 13 * size)} ${f1(y - 9 * size)} ${f1(150 + 12 * size)} ${f1(y - 10 * size)} ${f1(150 + 13 * size)} ${f1(y + 2)}C${f1(150 + 9 * size)} ${f1(y + 8 * size)} ${f1(150 - 10 * size)} ${f1(y + 8 * size)} ${f1(150 - 13 * size)} ${f1(y + 2)}Z`; };
/** seeds for pictures saved before their places were kept */
export const oldSeeds = (n: number, shape: number, size: number) => Array.from({ length: Math.min(40, n) }, (_, i) => { const a = i * 1.7, r = reach(a, shape, size) * 0.85 * Math.sqrt(((i * 7) % 40 + 1) / 40); return [150 + Math.cos(a) * r, 112 + Math.sin(a) * r]; }).flat();
