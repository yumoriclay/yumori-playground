import { ArtIcon } from '../../../assets/art/art';
import { IngredientShape } from '../../../assets/art/artCafe';
import { ING } from '../cafeRecipes';

/** an ingredient: its illustration if there is one, else a soft generated shape */
export default function IngIcon({ id, size = 40 }: { id: string; size?: number | string }) {
  const d = ING[id];
  if (!d) return <ArtIcon id="sparkle" size={size} />;
  if (d.art) return <ArtIcon id={d.art} size={size} />;
  return (
    <svg viewBox="-50 -50 100 100" width={size} height={size} aria-hidden>
      <IngredientShape shape={d.shape ?? 'drop'} color={d.color} color2={d.color2} />
    </svg>
  );
}

