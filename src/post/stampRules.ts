import type { Progress } from '../services/progress';
import { activeEvents } from '../data/events';
import { LETTERS, letterOf } from './letters';
import { STAMP_LIST, seasonStamp, type StampDef } from './stamps';

const SEA = LETTERS.findIndex((l) => l.art === 'seashell');
function earned(p: Progress, d: StampDef): boolean {
  const m = p.messages;
  if (d.group === 'basic') return true;
  if (d.group === 'gold') return p.extras.items.includes(`stamp:${d.id.slice(2)}`) || !!p.extras.packs[d.pack ?? ''];
  if (d.group === 'season') return activeEvents().some((e) => seasonStamp[e.def.id] === d.id);
  const read = Object.entries(m.mail?.read ?? {});
  if (d.id === 'seashell') return read.some(([n]) => Number(n) % LETTERS.length === SEA);
  if (d.group === 'friends') return read.some(([n, v]) => v > 0 && letterOf(Number(n)).from === d.id);
  switch (d.id) {
    case 'starJar': return (m.notes ?? 0) > 0;
    case 'rainbow': return (m.jars ?? 0) > 0;
    case 'cloud': return (m.breaths ?? 0) > 0;
    case 'balloon': return (m.cards ?? 0) >= 5;
    case 'sunflower': return (m.opened ?? 0) > 0;
    default: return false;
  }
}
/** what the player has: everything collected before stays, seasons included */
export const hasStamp = (p: Progress, d: StampDef) => (p.messages.stamps ?? []).includes(d.id) || earned(p, d);
export const newStamps = (p: Progress) => STAMP_LIST.filter((d) => !(p.messages.stamps ?? []).includes(d.id) && earned(p, d));
