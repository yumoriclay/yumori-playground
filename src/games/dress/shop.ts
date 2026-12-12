import type { Progress } from '../../services/progress';
import type { DressItem } from './outfit';
import { hasExtra } from '../../data/specials';

/** free items, bought items and achievement items the player has unlocked */
export function ownsItem(p: Progress, item: DressItem) {
  if (item.special) return hasExtra(p, `dress:${item.id}`);
  if (item.badge) return !!p.badges[item.badge];
  return item.cost === 0 || p.dress.owned.includes(item.id);
}
