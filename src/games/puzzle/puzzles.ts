/** Puzzle pictures (meta only — the drawings live in PuzzleArt.tsx). */
export interface PuzzleDef {
  id: 'portrait' | 'forest' | 'meadow' | 'sky' | 'night' | 'kitchen' | 'cafe' | 'room' | 'friends';
  thumb: string;
}

export const PUZZLES: PuzzleDef[] = [
  { id: 'portrait', thumb: 'yumoriMini' },
  { id: 'meadow', thumb: 'tulip' },
  { id: 'forest', thumb: 'mushroom' },
  { id: 'kitchen', thumb: 'cupcake' },
  { id: 'sky', thumb: 'cloud' },
  { id: 'night', thumb: 'moon' },
  { id: 'cafe', thumb: 'parfait' },
  { id: 'room', thumb: 'sofa' },
  { id: 'friends', thumb: 'bunny' },
];

export type PuzzleLevel = 'easy' | 'normal' | 'hard';
export const GRID: Record<PuzzleLevel, number> = { easy: 3, normal: 4, hard: 5 };

/** how many pictures are open: two to start, one more for every finished picture */
export const unlockedCount = (done: string[]) => Math.min(PUZZLES.length, 2 + done.length);

/** stars for a finished puzzle: fast = 3 */
export function puzzleRating(level: PuzzleLevel, seconds: number) {
  const n = GRID[level] * GRID[level];
  const par = n * 5 + 10;
  return seconds <= par ? 3 : seconds <= par * 2 ? 2 : 1;
}
