import { memo } from 'react';
import { ArtIcon } from '../../assets/art/art';
import { FLOORS, WALLS, decorById, type SlotId } from './petData';

/** where each decoration slot sits in the room (percent of the stage) */
const SLOT_POS: Record<SlotId, { left?: string; right?: string; top?: string; bottom?: string; w: string; z: number }> = {
  ceiling: { left: '22%', top: '-2%', w: '56%', z: 1 },
  wall: { left: '7%', top: '15%', w: '19%', z: 1 },
  shelf: { right: '7%', top: '27%', w: '14%', z: 2 },
  left: { right: '0%', bottom: '25%', w: '22%', z: 1 },
  right: { right: '17%', bottom: '3%', w: '19%', z: 3 },
  rug: { left: '22%', bottom: '0%', w: '56%', z: 0 },
};

export const BED_X = 22;

interface Props {
  wall: string;
  floor: string;
  slots: Partial<Record<SlotId, string | null>>;
  night: boolean;
  snowy?: boolean;
  /** highlight a slot while choosing decorations */
  focus?: SlotId | null;
}

function PetRoom({ wall, floor, slots, night, snowy, focus }: Props) {
  const w = WALLS.find((x) => x.id === wall) ?? WALLS[0];
  const f = FLOORS.find((x) => x.id === floor) ?? FLOORS[0];
  return (
    <div className="pet-room" aria-hidden="true" style={{ ['--wall-a' as string]: w.a, ['--wall-b' as string]: w.b, ['--floor-a' as string]: f.a, ['--floor-b' as string]: f.b }}>
      <div className={`pet-wall ${wall === 'starry' ? 'starry' : ''}`} />
      <div className="pet-floor" />
      <div className={`pet-window ${night ? 'night' : ''}`}>
        <span className="pet-window-sky">
          {night ? <ArtIcon id="moon" size={30} /> : <ArtIcon id="sun" size={28} />}
          {snowy && <span className="pet-window-snow">❄ ❄ ❄</span>}
        </span>
      </div>
      <div className="pet-shelf-board" />
      {(Object.keys(SLOT_POS) as SlotId[]).map((s) => {
        const id = slots[s];
        const def = id ? decorById(id) : null;
        const p = SLOT_POS[s];
        if (!def && focus !== s) return null;
        return (
          <span
            key={s}
            className={`pet-decor slot-${s} ${focus === s ? 'focus' : ''}`}
            style={{ left: p.left, right: p.right, top: p.top, bottom: p.bottom, width: p.w, zIndex: p.z }}
          >
            {def ? <ArtIcon id={def.art} size="100%" /> : <span className="pet-decor-empty" />}
          </span>
        );
      })}
      <span className="pet-bed" style={{ left: '1%', bottom: '9%', width: '34%' }}>
        <ArtIcon id="bed" size="100%" />
      </span>
      {night && <div className="pet-night" />}
    </div>
  );
}

export default memo(PetRoom);
