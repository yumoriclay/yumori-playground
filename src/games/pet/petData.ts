/**
 * Yumori's Home — the virtual pet. Pure data: foods, room decorations,
 * activities, memories and achievements. No React in here.
 */

export type NeedId = 'hunger' | 'happy' | 'energy' | 'clean' | 'love';
export const NEEDS: { id: NeedId; art: string; color: string }[] = [
  { id: 'hunger', art: 'onigiri', color: '#ffb48a' },
  { id: 'happy', art: 'sun', color: '#ffd34d' },
  { id: 'energy', art: 'moon', color: '#a99cf0' },
  { id: 'clean', art: 'bubble', color: '#7fd6ea' },
  { id: 'love', art: 'heart', color: '#ff8fb1' },
];

export type FoodCat = 'farm' | 'fruit' | 'sweet' | 'bakery' | 'drink' | 'meal' | 'magic';
export const FOOD_CATS: { id: FoodCat; art: string }[] = [
  { id: 'fruit', art: 'strawberry' },
  { id: 'farm', art: 'basket' },
  { id: 'sweet', art: 'cupcake' },
  { id: 'bakery', art: 'bread' },
  { id: 'meal', art: 'onigiri' },
  { id: 'drink', art: 'milk' },
  { id: 'magic', art: 'starHeart' },
];

export interface PetFood {
  id: string;
  art: string;
  cat: FoodCat;
  /** how much it fills the tummy */
  fill: number;
  happy?: number;
  energy?: number;
  /** friendship level that unlocks it */
  level: number;
  sound: 'munch' | 'crunch' | 'slurp' | 'sour';
  /** a tiny flavour note shown on the card */
  sweet?: boolean;
}

export const PET_FOODS: PetFood[] = [
  // level 1 — everyday treats
  { id: 'strawberry', art: 'strawberry', cat: 'fruit', fill: 14, happy: 6, level: 1, sound: 'munch' },
  { id: 'apple', art: 'apple', cat: 'fruit', fill: 16, happy: 4, level: 1, sound: 'crunch' },
  { id: 'cookie', art: 'cookie', cat: 'sweet', fill: 10, happy: 8, energy: 4, level: 1, sound: 'crunch', sweet: true },
  { id: 'bread', art: 'bread', cat: 'bakery', fill: 22, level: 1, sound: 'munch' },
  { id: 'onigiri', art: 'onigiri', cat: 'meal', fill: 30, energy: 4, level: 1, sound: 'munch' },
  { id: 'milk', art: 'milk', cat: 'drink', fill: 10, energy: 6, level: 1, sound: 'slurp' },
  { id: 'teacup', art: 'teacup', cat: 'drink', fill: 6, happy: 4, energy: 6, level: 1, sound: 'slurp' },
  // level 2
  { id: 'peach', art: 'peach', cat: 'fruit', fill: 16, happy: 6, level: 2, sound: 'munch' },
  { id: 'cupcake', art: 'cupcake', cat: 'sweet', fill: 12, happy: 10, energy: 6, level: 2, sound: 'munch', sweet: true },
  { id: 'pudding', art: 'pudding', cat: 'sweet', fill: 12, happy: 8, level: 2, sound: 'slurp', sweet: true },
  { id: 'honey', art: 'honey', cat: 'sweet', fill: 6, happy: 6, energy: 8, level: 2, sound: 'slurp', sweet: true },
  // level 3
  { id: 'dango', art: 'dango', cat: 'sweet', fill: 14, happy: 8, level: 3, sound: 'munch', sweet: true },
  { id: 'mochi', art: 'mochi', cat: 'sweet', fill: 14, happy: 10, level: 3, sound: 'munch', sweet: true },
  { id: 'drinkStrawberry', art: 'drinkStrawberry', cat: 'drink', fill: 10, happy: 8, energy: 4, level: 3, sound: 'slurp', sweet: true },
  { id: 'lemonCandy', art: 'lemonCandy', cat: 'sweet', fill: 4, happy: 6, energy: 10, level: 3, sound: 'sour' },
  // level 4
  { id: 'muffin', art: 'muffin', cat: 'bakery', fill: 18, happy: 6, level: 4, sound: 'munch', sweet: true },
  { id: 'pancakeStack', art: 'pancakeStack', cat: 'bakery', fill: 28, happy: 8, level: 4, sound: 'munch', sweet: true },
  { id: 'drinkCocoa', art: 'drinkCocoa', cat: 'drink', fill: 10, happy: 8, energy: 4, level: 4, sound: 'slurp', sweet: true },
  { id: 'mushroom', art: 'mushroom', cat: 'meal', fill: 24, energy: 6, level: 4, sound: 'munch' },
  // level 5+
  { id: 'parfait', art: 'parfait', cat: 'sweet', fill: 16, happy: 12, level: 5, sound: 'slurp', sweet: true },
  { id: 'drinkMatcha', art: 'drinkMatcha', cat: 'drink', fill: 8, happy: 4, energy: 12, level: 5, sound: 'slurp' },
  { id: 'candy', art: 'candy', cat: 'sweet', fill: 4, happy: 12, energy: 6, level: 5, sound: 'crunch', sweet: true },
  { id: 'honeyToast', art: 'honeyToast', cat: 'bakery', fill: 26, happy: 8, level: 6, sound: 'crunch', sweet: true },
  { id: 'drinkPeach', art: 'drinkPeach', cat: 'drink', fill: 8, happy: 8, energy: 6, level: 6, sound: 'slurp', sweet: true },
  { id: 'cake', art: 'cake', cat: 'sweet', fill: 20, happy: 14, level: 7, sound: 'munch', sweet: true },
  // from the vegetable garden: only as many as were harvested
  { id: 'farmStrawberry', art: 'strawberry', cat: 'farm', fill: 16, happy: 10, level: 1, sound: 'munch' },
  { id: 'farmCarrot', art: 'carrot', cat: 'farm', fill: 20, happy: 8, energy: 6, level: 1, sound: 'crunch' },
  { id: 'farmTomato', art: 'tomato', cat: 'farm', fill: 18, happy: 8, energy: 4, level: 1, sound: 'munch' },
  { id: 'farmCorn', art: 'cornCob', cat: 'farm', fill: 28, happy: 8, energy: 6, level: 1, sound: 'crunch' },
  { id: 'farmBlueberry', art: 'blueberry', cat: 'farm', fill: 12, happy: 12, energy: 6, level: 1, sound: 'munch' },
  { id: 'farmPumpkin', art: 'pumpkin', cat: 'farm', fill: 40, happy: 14, energy: 10, level: 1, sound: 'munch' },
  { id: 'farmStarBerry', art: 'starBerry', cat: 'farm', fill: 16, happy: 26, energy: 20, level: 1, sound: 'crunch' },
  // magical treats
  { id: 'starHeart', art: 'starHeart', cat: 'magic', fill: 10, happy: 20, energy: 10, level: 8, sound: 'slurp', sweet: true },
  { id: 'starRainbow', art: 'starRainbow', cat: 'magic', fill: 12, happy: 24, energy: 14, level: 10, sound: 'crunch', sweet: true },
  { id: 'starMoon', art: 'starMoon', cat: 'magic', fill: 14, happy: 16, energy: 30, level: 12, sound: 'slurp', sweet: true },
];
export const petFood = (id: string) => PET_FOODS.find((f) => f.id === id);

/** Yumori's secret favourites — discovered by sharing them */
export const FAVORITES = ['strawberry', 'mochi', 'drinkStrawberry'];

// ---------------- levels ----------------

/** xp needed to go from `lvl` to `lvl + 1` */
export const xpForNext = (lvl: number) => 30 + (lvl - 1) * 25;
export function levelFromXp(xp: number) {
  let lvl = 1;
  let left = Math.max(0, xp);
  while (left >= xpForNext(lvl) && lvl < 50) {
    left -= xpForNext(lvl);
    lvl++;
  }
  return { level: lvl, into: left, need: xpForNext(lvl), pct: left / xpForNext(lvl) };
}
/** total xp at the start of a level (used for migrating old saves) */
export const xpAtLevel = (lvl: number) => {
  let x = 0;
  for (let i = 1; i < lvl; i++) x += xpForNext(i);
  return x;
};

// ---------------- room ----------------

export const WALLS: { id: string; a: string; b: string; level?: number; cost?: number }[] = [
  { id: 'peach', a: '#ffe8dc', b: '#ffd8c9' },
  { id: 'mint', a: '#e3f7ee', b: '#cdeee0', level: 2 },
  { id: 'lavender', a: '#efe6ff', b: '#ded0fb', cost: 30 },
  { id: 'sky', a: '#e2f2ff', b: '#cbe6fb', level: 4 },
  { id: 'sakura', a: '#ffe6f0', b: '#ffd2e3', cost: 60 },
  { id: 'lemon', a: '#fff8d6', b: '#ffeeb0', cost: 25 },
  { id: 'rosy', a: '#ffd9e0', b: '#ffc0cf', cost: 45 },
  { id: 'starry', a: '#4d4782', b: '#3a3466', level: 8 },
];
export const FLOORS: { id: string; a: string; b: string; level?: number; cost?: number }[] = [
  { id: 'wood', a: '#f3d6b0', b: '#e9c393' },
  { id: 'rose', a: '#ffd9e2', b: '#f8c4d2', cost: 20 },
  { id: 'mintTile', a: '#d4f1e4', b: '#bfe8d6', level: 3 },
  { id: 'cream', a: '#fff3dc', b: '#f6e2bf', cost: 40 },
  { id: 'lilac', a: '#eadfff', b: '#d8c7fa', cost: 30 },
  { id: 'skyFloor', a: '#dcefff', b: '#c3e0f7', level: 4 },
];

export type SlotId = 'wall' | 'shelf' | 'left' | 'right' | 'rug' | 'ceiling';
export const SLOTS: SlotId[] = ['ceiling', 'wall', 'shelf', 'left', 'right', 'rug'];

export type DecorKind = 'ceiling' | 'wall' | 'shelf' | 'corner' | 'rug' | 'tree' | 'garden';

export interface DecorItem {
  id: string;
  art: string;
  slot: SlotId | DecorKind;
  /** cannot be bought: comes from a present or a full album page */
  from?: 'gift' | 'album';
  level?: number;
  cost?: number;
}
export const DECOR: DecorItem[] = [
  { id: 'garland', art: 'garland', slot: 'ceiling', cost: 15 },
  { id: 'fairyLights', art: 'fairyLights', slot: 'ceiling', level: 3 },
  { id: 'paperLantern', art: 'paperLantern', slot: 'ceiling', cost: 35 },
  { id: 'balloon', art: 'balloon', slot: 'ceiling', level: 6 },
  { id: 'frame', art: 'frame', slot: 'wall', cost: 10 },
  { id: 'clock', art: 'clock', slot: 'wall', level: 2 },
  { id: 'mirror', art: 'mirror', slot: 'wall', cost: 30 },
  { id: 'starJar', art: 'starJar', slot: 'shelf', cost: 20 },
  { id: 'teddy', art: 'teddy', slot: 'shelf', level: 2 },
  { id: 'cactus', art: 'cactus', slot: 'shelf', cost: 12 },
  { id: 'xylophone', art: 'xylophone', slot: 'shelf', level: 7 },
  { id: 'plantPot', art: 'plantPot', slot: 'left', cost: 15 },
  { id: 'floorLamp', art: 'floorLamp', slot: 'left', level: 3 },
  { id: 'bookshelf', art: 'bookshelf', slot: 'left', cost: 45 },
  { id: 'fireplace', art: 'fireplace', slot: 'left', level: 9 },
  { id: 'toyBox', art: 'toyBox', slot: 'right', cost: 20 },
  { id: 'armchair', art: 'armchair', slot: 'right', level: 4 },
  { id: 'drum', art: 'drum', slot: 'right', cost: 35 },
  { id: 'cushion', art: 'cushion', slot: 'right', level: 5 },
  { id: 'rugRound', art: 'rugRound', slot: 'rug', cost: 10 },
  { id: 'rugRect', art: 'rugRect', slot: 'rug', level: 5 },
];
/** for the whole house; owned under the same keys as the bedroom's pieces */
export const EXTRA_DECOR: DecorItem[] = [
  { id: 'windChime', art: 'windChime', slot: 'ceiling', cost: 25 }, { id: 'lampion', art: 'lanternGlow', slot: 'ceiling', level: 5 }, { id: 'rainbowArch', art: 'rainbow', slot: 'ceiling', from: 'album' },
  { id: 'mapScroll', art: 'mapScroll', slot: 'wall', cost: 20 }, { id: 'moonSign', art: 'moon', slot: 'wall', cost: 25 }, { id: 'heartSign', art: 'heart', slot: 'wall', level: 3 },
  { id: 'flowerWreath', art: 'flowerCrown', slot: 'wall', from: 'album' }, { id: 'starFrame', art: 'starRainbow', slot: 'wall', from: 'gift' },
  { id: 'desk', art: 'desk', slot: 'corner', cost: 40 }, { id: 'taiko', art: 'taiko', slot: 'corner', cost: 45 }, { id: 'littlePiano', art: 'piano', slot: 'corner', from: 'gift' },
  { id: 'bigBear', art: 'bear', slot: 'corner', from: 'album' }, { id: 'bigCupcake', art: 'cupcake', slot: 'corner', from: 'album' }, { id: 'yumoriDoll', art: 'yumoriMini', slot: 'corner', from: 'album' },
  { id: 'treeSakura', art: 'treeSakura', slot: 'tree', cost: 20 }, { id: 'treeRound', art: 'treeRound', slot: 'tree', cost: 10 }, { id: 'pine', art: 'pine', slot: 'tree', cost: 15 }, { id: 'mushroomHouse', art: 'mushroomHouse', slot: 'tree', cost: 45 }, { id: 'torii', art: 'torii', slot: 'tree', level: 6 },
  { id: 'bush', art: 'bush', slot: 'garden', cost: 8 }, { id: 'sunflower', art: 'sunflower', slot: 'garden', cost: 10 }, { id: 'tulip', art: 'tulip', slot: 'garden', cost: 8 }, { id: 'signpost', art: 'signpost', slot: 'garden', cost: 15 }, { id: 'stones', art: 'stones', slot: 'garden', cost: 12 },
  { id: 'gardenDuck', art: 'duck', slot: 'garden', cost: 25 }, { id: 'gardenFrog', art: 'frog', slot: 'garden', cost: 25 }, { id: 'stoneLantern', art: 'stoneLantern', slot: 'garden', level: 4 }, { id: 'gardenPond', art: 'pond', slot: 'garden', from: 'gift' },
];
export const decorById = (id: string) => DECOR.find((d) => d.id === id) ?? EXTRA_DECOR.find((d) => d.id === id);

// ---------------- activities ----------------

export type ActivityId = 'peekaboo' | 'bubbles' | 'catch' | 'patRhythm' | 'hideSeek' | 'dance';
export const ACTIVITIES: { id: ActivityId; art: string; level: number; xp: number; care: number }[] = [
  { id: 'peekaboo', art: 'yumoriMini', level: 1, xp: 14, care: 4 },
  { id: 'bubbles', art: 'bubble', level: 1, xp: 14, care: 4 },
  { id: 'catch', art: 'star', level: 2, xp: 16, care: 5 },
  { id: 'patRhythm', art: 'musicNote', level: 3, xp: 18, care: 5 },
  { id: 'hideSeek', art: 'magnifier', level: 4, xp: 18, care: 6 },
  { id: 'dance', art: 'ribbon', level: 5, xp: 20, care: 6 },
];

// ---------------- memory book ----------------

export const MEMORIES: { id: string; art: string; hidden?: boolean }[] = [
  { id: 'firstHello', art: 'yumoriMini' },
  { id: 'firstFeed', art: 'strawberry' },
  { id: 'firstDrink', art: 'milk' },
  { id: 'firstFavorite', art: 'starHeart' },
  { id: 'allFavorites', art: 'crown' },
  { id: 'tooFull', art: 'bowl' },
  { id: 'firstPat', art: 'heart' },
  { id: 'firstPinch', art: 'peach' },
  { id: 'firstTickle', art: 'sparkle' },
  { id: 'firstHand', art: 'heart' },
  { id: 'firstStroke', art: 'cloud' },
  { id: 'firstCarry', art: 'balloon' },
  { id: 'firstDizzy', art: 'star' },
  { id: 'firstFaint', art: 'cloud' },
  { id: 'firstSneeze', art: 'flower' },
  { id: 'firstBath', art: 'soap' },
  { id: 'firstNap', art: 'moon' },
  { id: 'firstWake', art: 'sun' },
  { id: 'firstActivity', art: 'ball' },
  { id: 'allActivities', art: 'starRainbow' },
  { id: 'firstDecor', art: 'lamp' },
  { id: 'level5', art: 'ribbon' },
  { id: 'level10', art: 'crown' },
  { id: 'secretPair', art: 'drinkStrawberry' },
  { id: 'wishGranted', art: 'starHeart' },
  { id: 'missedYou', art: 'heart' },
  { id: 'nightOwl', art: 'starMoon' },
  { id: 'houseTour', art: 'mushroomHouse' },
  { id: 'messyCheeks', art: 'cookie' },
  { id: 'cleanTeeth', art: 'sparkle' },
  { id: 'fluffyBath', art: 'bubble' },
  { id: 'bedtimeStory', art: 'memoryBook' },
  { id: 'cozyNight', art: 'pillow' },
  { id: 'ballPal', art: 'ball' },
  { id: 'balloonTen', art: 'balloon' },
  { id: 'highJump', art: 'star' },
  { id: 'highSwing', art: 'swing' },
  { id: 'firstBloom', art: 'tulip' },
  { id: 'butterflyFriend', art: 'butterfly' },
  { id: 'firstCheckup', art: 'medkit' },
  { id: 'firstPlaster', art: 'plaster' },
  { id: 'braveSyrup', art: 'starHeart' },
  { id: 'allBetter', art: 'heart' },
  { id: 'newLook', art: 'hanger' },
  { id: 'puddleSplash', art: 'cloud' },
  { id: 'firstGift', art: 'ribbon' },
  { id: 'firstSticker', art: 'star' },
  { id: 'albumPage', art: 'rainbow' },
  { id: 'albumFull', art: 'crown' },
  { id: 'goodListener', art: 'heart' },
  { id: 'firstPhoto', art: 'camera' },
  { id: 'homeStylist', art: 'palette' },
  { id: 'firstTrick', art: 'starHeart' },
  { id: 'firstShow', art: 'ribbon' },
  { id: 'allTricks', art: 'crown' },
  { id: 'firstSeed', art: 'flower' },
  { id: 'firstHarvest', art: 'carrot' },
  { id: 'fullGarden', art: 'pumpkin' },
  { id: 'homeMeal', art: 'tomato' },
  { id: 'newBunny', art: 'bunny' },
  { id: 'newSnail', art: 'snail' },
  { id: 'bestPals', art: 'heart' },
  { id: 'soloDance', art: 'musicNote', hidden: true },
  { id: 'sleepGiggle', art: 'moon', hidden: true },
  { id: 'dreamHand', art: 'heart', hidden: true },
];

// ---------------- achievements (Yumori's Home only) ----------------

export interface PetCounters {
  pats: number; pinches: number; tickles: number; hands: number; strokes: number; carries: number;
  taps: number; feeds: number; drinks: number; baths: number; naps: number; sneezes: number; faints: number;
  activities: number; wishes: number;
  // the house
  brushes: number; stories: number; blooms: number; highJumps: number; kicks: number;
  // the clinic and the yard
  checkups: number; cures: number; puddles: number;
  // the vegetable garden and the companions
  harvests: number; palCare: number;
  // presents, requests, stickers and photos
  swings: number; photos: number; requests: number; stickers: number; gifts: number;
  // trick school
  tricks: number; shows: number;
}

export interface PetAchievementDef {
  id: string;
  art: string;
  goal: number;
  care: number;
  value: (s: { counters: PetCounters; foods: string[]; favorites: string[]; owned: string[]; memories: number; level: number; clothes: number }) => number;
}
export const PET_ACHIEVEMENTS: PetAchievementDef[] = [
  { id: 'gentleHands', art: 'heart', goal: 50, care: 15, value: (s) => s.counters.pats + s.counters.strokes },
  { id: 'tickleChamp', art: 'sparkle', goal: 30, care: 15, value: (s) => s.counters.tickles },
  { id: 'holdingHands', art: 'heart', goal: 20, care: 15, value: (s) => s.counters.hands },
  { id: 'gourmet', art: 'cupcake', goal: 20, care: 20, value: (s) => s.foods.length },
  { id: 'favFinder', art: 'starHeart', goal: FAVORITES.length, care: 20, value: (s) => s.favorites.length },
  { id: 'squeaky', art: 'soap', goal: 10, care: 15, value: (s) => s.counters.baths },
  { id: 'sweetDreams', art: 'moon', goal: 5, care: 15, value: (s) => s.counters.naps },
  { id: 'playPal', art: 'ball', goal: 15, care: 20, value: (s) => s.counters.activities },
  { id: 'trickster', art: 'starHeart', goal: 8, care: 25, value: (s) => s.counters.tricks ?? 0 },
  { id: 'showStar', art: 'ribbon', goal: 5, care: 20, value: (s) => s.counters.shows ?? 0 },
  { id: 'toothFairy', art: 'sparkle', goal: 10, care: 15, value: (s) => s.counters.brushes ?? 0 },
  { id: 'storyteller', art: 'memoryBook', goal: 5, care: 15, value: (s) => s.counters.stories ?? 0 },
  { id: 'greenThumb', art: 'tulip', goal: 6, care: 20, value: (s) => s.counters.blooms ?? 0 },
  { id: 'skyJumper', art: 'star', goal: 5, care: 20, value: (s) => s.counters.highJumps ?? 0 },
  { id: 'healthHero', art: 'medkit', goal: 5, care: 20, value: (s) => (s.counters.checkups ?? 0) + (s.counters.cures ?? 0) },
  { id: 'bigCloset', art: 'hanger', goal: 4, care: 20, value: (s) => s.clothes },
  { id: 'helper', art: 'heart', goal: 15, care: 20, value: (s) => s.counters.requests ?? 0 },
  { id: 'collector', art: 'star', goal: 40, care: 30, value: (s) => s.counters.stickers ?? 0 },
  { id: 'photographer', art: 'camera', goal: 5, care: 15, value: (s) => s.counters.photos ?? 0 },
  { id: 'farmer', art: 'carrot', goal: 20, care: 20, value: (s) => s.counters.harvests ?? 0 },
  { id: 'palLover', art: 'bunny', goal: 30, care: 20, value: (s) => s.counters.palCare ?? 0 },
  { id: 'decorator', art: 'lamp', goal: 6, care: 20, value: (s) => s.owned.length },
  { id: 'memoryKeeper', art: 'memoryBook', goal: 15, care: 25, value: (s) => s.memories },
  { id: 'bestFriends', art: 'crown', goal: 10, care: 30, value: (s) => s.level },
];
