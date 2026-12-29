/** Turn-based Memory: Yumori's own little memory, and who won. */
import type { Card } from './logic';

export type Mood = 'sleepy' | 'cheery' | 'focused';
/** how well a card sticks when it is seen, and how easily it slips away each turn */
export const MOODS: Record<Mood, { keep: number; slip: number; stars: number }> = {
  sleepy: { keep: 0.4, slip: 0.3, stars: 1 },
  cheery: { keep: 0.72, slip: 0.14, stars: 2 },
  focused: { keep: 0.96, slip: 0.035, stars: 3 },
};
export const SIZES: Record<number, number> = { 6: 3, 8: 4, 12: 4 };
/** a golden pair counts double */
export const worth = (c: Card) => (c.golden ? 2 : 1);

export class Brain {
  private seen = new Map<number, string>();
  constructor(private mood: Mood, private r: () => number = Math.random) {}
  see(c: Card) { if (this.r() < MOODS[this.mood].keep) this.seen.set(c.key, c.art); }
  /** call once per finished turn */
  fade() { for (const k of [...this.seen.keys()]) if (this.r() < MOODS[this.mood].slip) this.seen.delete(k); }
  private any(a: number[]) { return a[Math.floor(this.r() * a.length)]; }
  first(cards: Card[]): number {
    const free = cards.flatMap((c, i) => (c.matched ? [] : [i]));
    const known = free.filter((i) => this.seen.has(cards[i].key));
    const pair = known.find((i) => known.some((j) => j !== i && cards[j].art === cards[i].art));
    if (pair !== undefined) return pair;
    const fresh = free.filter((i) => !this.seen.has(cards[i].key));
    return this.any(fresh.length ? fresh : free);
  }
  second(cards: Card[], a: number): number {
    const free = cards.flatMap((c, i) => (c.matched || i === a ? [] : [i]));
    const mate = free.find((i) => this.seen.has(cards[i].key) && cards[i].art === cards[a].art);
    if (mate !== undefined) return mate;
    const fresh = free.filter((i) => !this.seen.has(cards[i].key));
    return this.any(fresh.length ? fresh : free);
  }
}
