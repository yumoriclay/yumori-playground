import { useApp } from '../context/AppContext';
import Yumori from './Yumori';
import { OutfitLayers, DRESS_ITEMS } from '../games/dress/outfit';
import { dyeById, DyePot } from '../games/dress/dye';
import { CakePreview } from '../games/stack/designs';
import { DECO, DecoThumb } from '../games/stack/deco';
import { BasketSvg } from '../games/catcher/baskets';
import { RhythmThumb } from '../games/rhythm/RhythmStudio';
import { TrailThumb } from '../games/catcher/CatcherStudio';
import { BackThumb } from '../games/memory/CardStudio';
import { StampArt } from '../post/CardArt';
import { stampById, stampName } from '../post/stamps';
import { THEMES } from '../games/room/roomData';

/** Picture (and name) of one exclusive item key such as 'dress:bunnyEars' or 'theme:snowy'. */
export function SpecialItemArt({ itemKey, withLabel = false, size = 64 }: { itemKey: string; withLabel?: boolean; size?: number }) {
  const { t, lang } = useApp();
  const [kind, id] = itemKey.split(':');
  let art = null;
  let label = id;
  if (kind === 'dress') {
    const it = DRESS_ITEMS.find((d) => d.id === id);
    if (it) art = <Yumori expression="happy" size={size} alive={false} {...OutfitLayers({ [it.slot]: it.id })} />;
    label = t.dress.items[id] ?? id;
  } else if (kind === 'dye') {
    const d = dyeById(id);
    if (d) art = <DyePot dye={d} size={size * 0.85} />;
    label = t.dress.dyes[id] ?? id;
  } else if (kind === 'cake') {
    art = <CakePreview design={id} size={size * 0.85} />;
    label = t.stack.designNames[id] ?? id;
  } else if (kind === 'topper') {
    const it = DECO.find((d) => d.slot === 'topper' && d.id === id);
    if (it) art = <DecoThumb item={it} design="strawberry" size={size} />;
    label = t.stack.deco.topper[id] ?? id;
  } else if (kind === 'basket') {
    art = <BasketSvg id={id} size={size} />;
    label = t.catcher.basketNames[id] ?? id;
  } else if (kind === 'trail') {
    art = <TrailThumb id={id} size={size} />;
    label = t.catcher.sky.items.trail[id] ?? id;
  } else if (kind === 'note') {
    art = <RhythmThumb item={{ slot: 'note', id, cost: 0 }} size={size * 0.8} />;
    label = t.rhythm.items.note[id] ?? id;
  } else if (kind === 'back') {
    art = <BackThumb id={id} size={size * 0.62} />;
    label = t.memory.backs[id] ?? id;
  } else if (kind === 'stamp') {
    const d = stampById(`x:${id}`);
    if (d) { art = <svg viewBox="-34 -40 68 80" width={size * 0.75} aria-hidden="true"><StampArt id={d.id} /></svg>; label = stampName(d, lang); }
  } else if (kind === 'theme') {
    const th = THEMES.find((x) => x.id === id);
    if (th) art = <span className="theme-swatch mini" style={{ background: `linear-gradient(180deg, ${th.wall} 0 60%, ${th.floor} 60%)` }} />;
    label = t.room.themeNames[id] ?? id;
  }
  const where = { dress: t.games.dress.name, dye: t.games.dress.name, cake: t.games.stack.name, topper: t.games.stack.name, basket: t.games.catcher.name, trail: t.games.catcher.name, note: t.games.rhythm.name, back: t.games.memory.name, stamp: t.post.title, theme: t.games.room.name }[kind as 'dress'];
  return (
    <div className="special-item" title={label}>
      <span className="si-art">{art}</span>
      {withLabel && (
        <>
          <b>{label}</b>
          <small>{where}</small>
        </>
      )}
    </div>
  );
}
