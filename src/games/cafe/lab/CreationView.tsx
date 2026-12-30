import type { useApp } from '../../../context/AppContext';
import { RECIPES } from '../cafeRecipes';
import type { Creation } from '../cafeSave';
import { CakeView } from './CakeArt';
import { DessertView } from './dessertArt';
import { GlassView } from './drinkArt';
import { RiceView } from './riceArt';

type T = ReturnType<typeof useApp>['t'];

/** any saved dish, drawn the way it was made */
export default function CreationView({ c, className = '' }: { c: Creation; className?: string }) {
  if (c.kind === 'drink' && c.drink) return <div className={`bench-stage drink-stage cake-view ${className}`}><GlassView look={c.drink} /></div>;
  if (c.kind === 'dessert' && c.dessert) return <DessertView look={c.dessert} className={className} />;
  if (c.kind === 'japanese' && c.rice) return <RiceView look={c.rice} className={className} />;
  return (
    <CakeView
      className={className}
      look={{ sponge: c.sponge ?? '#f6d8a8', cream: c.cream ?? '#fffaf0', cells: c.creamCover ?? 1, swirls: c.swirls ?? 0, side: c.side, pipes: c.pipes, toppings: c.toppings ?? [] }}
    />
  );
}

/** the dish's base word: Milk, Pancakes, Onigiri… */
function baseWord(t: T, c: Creation) {
  const L = t.lab;
  if (c.kind === 'drink') return L.drinkBase[c.drink?.base ?? 'milk'] ?? '';
  if (c.kind === 'dessert') return L.dessert.bases[c.dessert?.base ?? 'parfait'] ?? '';
  if (c.kind === 'japanese') return c.rice && c.rice.grilled > 0.2 ? L.base.grilled : L.base.onigiri;
  return c.recipe === 'strawberryShortcake' ? L.base.shortcake : L.base.cake;
}

/** the name of a creation, in the player's language */
export function dishName(t: T, c: Creation) {
  if (c.special) return t.lab.specials[c.special] ?? c.special;
  const recipe = c.recipe ? RECIPES.find((r) => r.id === c.recipe) : undefined;
  if (recipe && (recipe.wants ?? []).every((w) => c.ings.includes(w))) {
    const name = t.cafe2.recipes[recipe.id]?.[0];
    if (name) return name;
  }
  const base = c.kind === 'drink' ? c.drink?.base : undefined;
  const words = c.flavors.filter((f) => f !== base).slice(0, 2).map((f) => (c.kind === 'japanese' ? t.lab.fillings[f] : undefined) ?? t.cafe2.ing[f] ?? f);
  return t.lab.comboName(words, baseWord(t, c));
}
