/** Shapes of a finished drink, shared by the bar and the saved picture (300×210 units, glass standing on y = 192). */
import type { DrinkLook } from './looks';

export const FLOOR = 192;
export const CUPS: Record<DrinkLook['cup'], { w: number; h: number }> = { S: { w: 72, h: 96 }, M: { w: 82, h: 118 }, L: { w: 92, h: 140 } };
/** syrup is strong: a little colours the whole glass */
export const SYRUP_TINT = 4;
export const glassPath = (cup: DrinkLook['cup']) => {
  const { w, h } = CUPS[cup], t = FLOOR - h, a = w / 2, b = w * 0.4;
  return `M${150 - a} ${t} L${150 - b} ${FLOOR - 6} Q ${150 - b} ${FLOOR} ${150 - b + 8} ${FLOOR} L${150 + b - 8} ${FLOOR} Q ${150 + b} ${FLOOR} ${150 + b} ${FLOOR - 6} L${150 + a} ${t}`;
};
/** whipped cream in three turns, resting on the rim */
export function creamTiers(cup: DrinkLook['cup']) {
  const { w, h } = CUPS[cup], t = FLOOR - h, tier = (r: number, y: number, k: number) => `M${150 - r} ${y} C ${150 - r - 5} ${y - k * 0.9} ${150 - r * 0.7} ${y - k * 1.3} ${150 - r * 0.2} ${y - k * 1.15} C ${150 + r * 0.4} ${y - k * 1.5} ${150 + r + 5} ${y - k} ${150 + r} ${y} C ${150 + r * 0.6} ${y + k * 0.45} ${150 - r * 0.6} ${y + k * 0.45} ${150 - r} ${y} Z`;
  return [tier(w / 2 - 3, t + 1, 13), tier(w * 0.35, t - 11, 11), `M${150 - w * 0.2} ${t - 21} C ${150 - w * 0.24} ${t - 31} 148 ${t - 30} 153 ${t - 40} C 155 ${t - 33} ${150 + w * 0.24} ${t - 31} ${150 + w * 0.2} ${t - 21} C ${150 + w * 0.1} ${t - 17} ${150 - w * 0.1} ${t - 17} ${150 - w * 0.2} ${t - 21} Z`];
}
/** where a topping sits: x, y, view, turn, size */
export function seat(cup: DrinkLook['cup'], id: string, cream: boolean): [number, number, number, number, number] {
  const { w, h } = CUPS[cup], t = FLOOR - h, y = t + (cream ? -15 : 3), r = w / 2;
  switch (id) {
    case 'cherry': return [147, cream ? t - 30 : y, 0, 0, 0.9];
    case 'strawberry': return [150 + r - 17, y + 1, 1, 0.2, 0.85];
    case 'mint': return [150 - r + 17, y + 1, 1, -0.35, 0.9];
    case 'sakura': return [cream ? 164 : 166, y + 3, 0, 0.1, 0.7];
    default: return [cream ? 134 : 138, y, 1, -0.15, 0.75];
  }
}
/** tapioca pearls lying at the bottom */
export const pearls = (cup: DrinkLook['cup']) => { const b = CUPS[cup].w * 0.4 - 8; return Array.from({ length: 16 }, (_, i) => { const row = Math.floor(i / 6), n = i % 6; return [150 - b + ((n + (row % 2) * 0.5) * b * 2) / 5.5, FLOOR - 7 - row * 8.5]; }); };
