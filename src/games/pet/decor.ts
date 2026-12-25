import { EXTRA_DECOR, DECOR, FLOORS, SLOTS, WALLS, decorById, type DecorItem, type DecorKind, type SlotId } from './petData';
import type { RoomId } from './house';

/** what the player changed in a room; missing = how the room came, null = left empty */
export interface RoomLook { wall?: string; floor?: string; slots?: Record<string, string | null> }
export type HouseLooks = Partial<Record<RoomId, RoomLook>>;

/** a place for a decoration: centre, bottom (%), width (units). `own` = something already stands there */
export interface Spot { id: string; kind: DecorKind; x: number; b: number; w: number; z: number; own?: string; small?: { x: number; b: number; w: number } }
export const ROOM_SPOTS: Partial<Record<RoomId, Spot[]>> = {
  living: [
    { id: 'ceiling', kind: 'ceiling', x: 0.5, b: 55, w: 62, small: { x: 0.62, b: 70, w: 25 }, z: 1 }, { id: 'wallL', kind: 'wall', x: 0.13, b: 66, w: 17, z: 1, own: 'frame' },
    { id: 'wallR', kind: 'wall', x: 0.88, b: 66, w: 15, z: 1, own: 'clock' }, { id: 'rug', kind: 'rug', x: 0.5, b: -11, w: 70, z: 0, own: 'rug' },
  ],
  kitchen: [{ id: 'ceiling', kind: 'ceiling', x: 0.34, b: 61, w: 48, small: { x: 0.54, b: 70, w: 25 }, z: 1 }, { id: 'wall', kind: 'wall', x: 0.4, b: 62, w: 17, z: 1 }, { id: 'rug', kind: 'rug', x: 0.42, b: -13, w: 60, z: 0 }],
  bath: [
    { id: 'ceiling', kind: 'ceiling', x: 0.45, b: 59, w: 52, small: { x: 0.56, b: 70, w: 25 }, z: 1 }, { id: 'wall', kind: 'wall', x: 0.87, b: 52, w: 20, z: 1, own: 'towel' },
    { id: 'corner', kind: 'corner', x: 0.88, b: 25, w: 18, z: 1, own: 'plantPot' },
  ],
  play: [{ id: 'ceiling', kind: 'ceiling', x: 0.36, b: 60, w: 50, small: { x: 0.55, b: 70, w: 25 }, z: 1 }, { id: 'wall', kind: 'wall', x: 0.13, b: 56, w: 17, z: 1 }, { id: 'corner', kind: 'corner', x: 0.1, b: 25, w: 19, z: 1, own: 'toyBox' }, { id: 'rug', kind: 'rug', x: 0.45, b: -12, w: 74, z: 0 }],
  garden: [{ id: 'tree', kind: 'tree', x: 0.08, b: 27, w: 30, z: 1, own: 'treeSakura' }, { id: 'bush', kind: 'garden', x: 0.95, b: 24, w: 20, z: 1, own: 'bush' }, { id: 'front', kind: 'garden', x: 0.12, b: 2, w: 17, z: 3 }],
  farm: [{ id: 'tree', kind: 'tree', x: 0.1, b: 59, w: 27, z: 0 }, { id: 'back', kind: 'tree', x: 0.55, b: 59, w: 24, z: 0 }, { id: 'front', kind: 'garden', x: 0.24, b: 0.5, w: 14, z: 4 }],
  clinic: [{ id: 'ceiling', kind: 'ceiling', x: 0.3, b: 62, w: 46, small: { x: 0.62, b: 70, w: 25 }, z: 1 }, { id: 'wall', kind: 'wall', x: 0.13, b: 72, w: 15, z: 1 }, { id: 'rug', kind: 'rug', x: 0.6, b: -12, w: 60, z: 0 }],
};
/** these span the room; any other ceiling piece hangs from one point */
export const WIDE = ['garland', 'fairyLights'];
export const INDOOR: RoomId[] = ['living', 'kitchen', 'bath', 'bed', 'play', 'clinic'];

export type DecorTab = { id: string; kind: DecorKind | 'paper' | 'floor'; own?: string };
const BED_KIND: Record<SlotId, DecorKind> = { ceiling: 'ceiling', wall: 'wall', shelf: 'shelf', left: 'corner', right: 'corner', rug: 'rug' };
export const tabsOf = (room: RoomId): DecorTab[] => [
  ...(room === 'bed' ? SLOTS.map((s) => ({ id: s, kind: BED_KIND[s] })) : ROOM_SPOTS[room] ?? []),
  ...(INDOOR.includes(room) ? [{ id: 'paper', kind: 'paper' as const }, { id: 'floor', kind: 'floor' as const }] : []),
];
const OF: Partial<Record<string, DecorKind>> = { left: 'corner', right: 'corner' };
export const itemsOf = (kind: DecorKind): DecorItem[] => [...DECOR, ...EXTRA_DECOR].filter((d) => (OF[d.slot] ?? d.slot) === kind);

export function fixLooks(raw: unknown): HouseLooks {
  const out: HouseLooks = {};
  if (!raw || typeof raw !== 'object') return out;
  (Object.keys(ROOM_SPOTS) as RoomId[]).forEach((r) => {
    const v = (raw as HouseLooks)[r];
    if (!v || typeof v !== 'object') return;
    const look: RoomLook = { slots: {} };
    if (WALLS.some((w) => w.id === v.wall)) look.wall = v.wall;
    if (FLOORS.some((w) => w.id === v.floor)) look.floor = v.floor;
    ROOM_SPOTS[r]!.forEach((s) => { const id = v.slots?.[s.id]; if (id === null || (typeof id === 'string' && decorById(id))) look.slots![s.id] = id; });
    out[r] = look;
  });
  return out;
}
