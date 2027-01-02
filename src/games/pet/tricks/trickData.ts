/** Yumori's tricks: which finger movement asks for which trick, and how well Yumori knows it. */
export type GestureId = 'up' | 'down' | 'tap' | 'circle' | 'zigzag' | 'side' | 'hold' | 'vee';
export type TrickId = 'jump' | 'bow' | 'five' | 'spin' | 'cheer' | 'roll' | 'balance' | 'flip';

/** `needs`: how many tricks must be learned before this lesson opens */
export const TRICKS: { id: TrickId; gesture: GestureId; needs: number }[] = [
  { id: 'jump', gesture: 'up', needs: 0 },
  { id: 'bow', gesture: 'down', needs: 0 },
  { id: 'five', gesture: 'tap', needs: 0 },
  { id: 'spin', gesture: 'circle', needs: 1 },
  { id: 'cheer', gesture: 'zigzag', needs: 2 },
  { id: 'roll', gesture: 'side', needs: 3 },
  { id: 'balance', gesture: 'hold', needs: 4 },
  { id: 'flip', gesture: 'vee', needs: 6 },
];
export const SHOW_NEEDS = 3;

/** tries until a trick is learned, and the extra practice that makes it prettier */
export const LEARNED = 4;
export const GRADES = [LEARNED, 12, 25];

export interface TrickSave { reps: Partial<Record<TrickId, number>>; shows: number; best: number }
export const newTricks = (): TrickSave => ({ reps: {}, shows: 0, best: 0 });
export function fixTricks(s: unknown): TrickSave {
  const d = newTricks();
  if (!s || typeof s !== 'object') return d;
  const o = s as Partial<TrickSave>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  TRICKS.forEach(({ id }) => { const n = num(o.reps?.[id]); if (n) d.reps[id] = n; });
  d.shows = num(o.shows);
  d.best = num(o.best);
  return d;
}
export const gradeOf = (n = 0) => GRADES.filter((g) => n >= g).length;
export const learnedIds = (s: TrickSave) => TRICKS.filter((k) => gradeOf(s.reps[k.id]) > 0).map((k) => k.id);
export const byGesture = (g: GestureId) => TRICKS.find((k) => k.gesture === g)!.id;

/** how each movement is drawn, on a 100×100 sheet */
export const GUIDE: Record<GestureId, string> = {
  up: 'M50 80 L50 20',
  down: 'M50 20 L50 80',
  tap: 'M50 50 l0.1 0',
  circle: 'M50 20 A30 30 0 1 1 49 20',
  zigzag: 'M20 40 L80 46 L20 54 L80 60',
  side: 'M18 50 L82 50',
  hold: 'M50 50 l0.1 0',
  vee: 'M38 24 L50 80 L62 24',
};

interface P { x: number; y: number }

/** Reads a finished stroke (in px). Anything unclear gives null, never a wrong guess. */
export function readGesture(pts: P[], ms: number): GestureId | null {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  if (len < 16) return ms < 500 ? 'tap' : null;
  // even steps, so a slow finger does not count more than a quick one
  const step = Math.max(6, len / 48);
  const q: P[] = [pts[0]];
  for (const p of pts) {
    let a = q[q.length - 1];
    let d = Math.hypot(p.x - a.x, p.y - a.y);
    while (d >= step) {
      a = { x: a.x + ((p.x - a.x) * step) / d, y: a.y + ((p.y - a.y) * step) / d };
      q.push(a);
      d = Math.hypot(p.x - a.x, p.y - a.y);
    }
  }
  if (q.length < 4) return null;
  const xs = q.map((p) => p.x), ys = q.map((p) => p.y);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
  let turn = 0;
  for (let i = 2; i < q.length; i++) {
    const a = Math.atan2(q[i - 1].y - q[i - 2].y, q[i - 1].x - q[i - 2].x);
    let d = Math.atan2(q[i].y - q[i - 1].y, q[i].x - q[i - 1].x) - a;
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    turn += d;
  }
  // changes of direction along one axis, ignoring trembling
  const flips = (v: number[], tol: number) => {
    let n = 0, dir = 0, ext = v[0];
    for (const c of v) {
      if (dir === 0) { if (Math.abs(c - ext) > tol) { dir = Math.sign(c - ext); ext = c; } }
      else if ((c - ext) * dir > 0) ext = c;
      else if (Math.abs(c - ext) > tol) { n++; dir = -dir; ext = c; }
    }
    return n;
  };
  const swings = w > 40 ? flips(xs, Math.max(16, w * 0.3)) : 0;
  // a flat to-and-fro can wind like a circle, so its shape decides first
  if (swings >= 2 && h < w * 0.55) return 'zigzag';
  if (Math.abs(turn) > 4.1 && Math.min(w, h) > 34 && Math.min(w, h) / Math.max(w, h) > 0.5) return 'circle';
  if (swings >= 2 && w > h * 0.9) return 'zigzag';
  const a = q[0], b = q[q.length - 1];
  const dip = Math.max(...ys);
  if (dip - a.y > 36 && dip - b.y > 36 && w < h * 1.3) return 'vee';
  const dx = b.x - a.x, dy = b.y - a.y;
  if (Math.hypot(dx, dy) < q.length * step * 0.62) return null;
  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.3) return 'side';
  if (Math.abs(dy) > 42 && Math.abs(dy) > Math.abs(dx) * 1.3) return dy > 0 ? 'down' : 'up';
  return null;
}
