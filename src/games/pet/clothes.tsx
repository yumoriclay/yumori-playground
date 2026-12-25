import { OutfitLayers } from '../dress/outfit';
import type { HouseSave } from './petSave';
import { wearById } from './wear';

/** what Yumori has on: `all`, `bed` (no glasses, toys or capes in bed) or `none` (in the tub) */
export function clothesLayers(h: Pick<HouseSave, 'wear' | 'outfit'>, mode: 'all' | 'bed' | 'none') {
  if (mode === 'none') return {};
  const w = wearById(h.wear);
  const items = mode === 'bed' ? {} : w ? { ...h.outfit, body: null } : h.outfit;
  const o = OutfitLayers(items);
  return { under: o.under, over: w ? <>{w.over}{o.over}</> : o.over, hat: o.hat ?? w?.hat };
}
