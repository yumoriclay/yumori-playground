import '../styles/alive.css';

/* how every kind of thing moves by itself */
export const KIND: Record<string, string> = {};
const kinds: [string, string][] = [
  ['sway', 'treeRound treeSakura pine bush flower tulip daisy bluebell sunflower plantPot'],
  ['drift', 'cloud'],
  ['float', 'balloon'],
  ['flutter', 'butterfly bee bird'],
  ['swing', 'paperLantern garland fairyLights'],
  ['twinkle', 'star sparkle starRainbow starHeart'],
  ['glow', 'sun moon'],
  ['breathe', 'bunny frog duck bear kitty fox owl hedgehog starDeer yumoriMini teddy mushroom mushroomLav cupcake pudding strawberry dango onigiri peach lemonCandy teacup honey milk cookie parfait drinkStrawberry pancakeStack'],
];
for (const [k, list] of kinds) for (const a of list.split(' ')) KIND[a] = k;

export const ANIMAL = new Set('bunny frog duck bear kitty fox owl hedgehog starDeer yumoriMini teddy bird'.split(' '));

/** a little answer to a touch, fitting what was touched */
export const nudge = (el: Element, art: string) => {
  const k = KIND[art];
  const f: Keyframe[] = k === 'sway' ? [{ transform: 'none' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'none' }]
    : k === 'twinkle' ? [{ transform: 'none' }, { transform: 'rotate(180deg) scale(1.5)' }, { transform: 'rotate(360deg)' }]
    : k === 'swing' ? [{ transform: 'none' }, { transform: 'rotate(12deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(5deg)' }, { transform: 'none' }]
    : k === 'flutter' || k === 'float' ? [{ transform: 'none' }, { transform: 'translate(12px,-34px) rotate(14deg)' }, { transform: 'translate(-10px,-22px) rotate(-10deg)' }, { transform: 'none' }]
    : ANIMAL.has(art) || art === 'yumori' ? [{ transform: 'none' }, { transform: 'scale(1.14,.84)', offset: 0.18 }, { transform: 'translateY(-24px) scale(.94,1.08)', offset: 0.48 }, { transform: 'scale(1.1,.9)', offset: 0.78 }, { transform: 'none' }]
    : [{ transform: 'none' }, { transform: 'scale(1.1,.88)' }, { transform: 'scale(.94,1.1)' }, { transform: 'none' }];
  el.animate(f, { duration: k === 'sway' || k === 'swing' ? 900 : 620, easing: 'ease-in-out' });
};
