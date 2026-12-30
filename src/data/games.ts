import type { LocationId } from './world';

export type GameId =
  | 'memory' | 'stars' | 'feed' | 'garden'
  | 'puzzle' | 'catcher' | 'dress' | 'cafe' | 'room' | 'stack' | 'seek' | 'rhythm';

export type CategoryId = 'puzzle' | 'arcade' | 'creative' | 'sim' | 'rhythm';

export const CATEGORIES: { id: CategoryId; art: string }[] = [
  { id: 'puzzle', art: 'puzzlePiece' },
  { id: 'arcade', art: 'star' },
  { id: 'creative', art: 'tulip' },
  { id: 'sim', art: 'teacup' },
  { id: 'rhythm', art: 'musicNote' },
];

export interface GameInfo {
  id: GameId;
  path: string;
  art: string[];
  bg: string;
  category: CategoryId;
  location: LocationId;
  /** difficulty ids the detail screen can pre-select (passed as ?d=) */
  levels?: string[];
  /** badges that belong to this game */
  badges: string[];
  /** collection section id */
  collection?: string;
  isNew?: boolean;
  /** one of the two core experiences with its own page (Yumori's Home, the Café) */
  core?: boolean;
}

export const GAMES: GameInfo[] = [
  { id: 'memory', path: '/play/memory', art: ['strawberry', 'cookie'], bg: 'linear-gradient(135deg,#ffe0ec,#ffd1e3 60%,#ffe9c7)', category: 'puzzle', location: 'village', levels: ['easy', 'normal', 'hard'], badges: ['sweetBloom', 'memoryMaster'] },
  { id: 'stars', path: '/play/stars', art: ['star', 'moon'], bg: 'linear-gradient(135deg,#e7dcff,#d6ccff 60%,#cfeffa)', category: 'puzzle', location: 'sky', badges: ['dreamStar', 'skyPainter', 'skyBook', 'firstStar'] },
  { id: 'feed', core: true, path: '/pet', art: ['cupcake', 'milk'], bg: 'linear-gradient(135deg,#fff3c4,#ffe6b8 60%,#ffd6e4)', category: 'sim', location: 'village', badges: ['mushroomFriend', 'treatTaster', 'sleepyYumori', 'faceFriend'], collection: 'expressions' },
  { id: 'garden', path: '/play/garden', art: ['tulip', 'butterfly'], bg: 'linear-gradient(135deg,#d8f5e7,#c4f0dc 60%,#d6f3f4)', category: 'creative', location: 'garden', badges: ['littleGarden', 'bloomArtist', 'gardenHost', 'animalWhisperer', 'creativeSoul'] },
  { id: 'puzzle', path: '/play/puzzle', art: ['puzzlePiece', 'mushroomHouse'], bg: 'linear-gradient(135deg,#ffe3d6,#ffd6e4 60%,#e7dcff)', category: 'puzzle', location: 'garden', levels: ['easy', 'normal', 'hard'], badges: ['puzzleMaster', 'pictureExplorer', 'livingGallery'], collection: 'puzzles', isNew: true },
  { id: 'catcher', path: '/play/catcher', art: ['basket', 'star'], bg: 'linear-gradient(135deg,#d9d0ff,#c9bdf7 60%,#cfeffa)', category: 'arcade', location: 'sky', badges: ['starCatcher', 'laughMaker', 'cloudFamily', 'skyFriend', 'wordCatcher'], collection: 'special', isNew: true },
  { id: 'dress', path: '/play/dress', art: ['ribbon', 'flowerCrown'], bg: 'linear-gradient(135deg,#ffd6e4,#ffc9dc 60%,#fff0a8)', category: 'creative', location: 'cozy', badges: ['fashionStar', 'colorStylist', 'coverStar', 'creativeSoul'], collection: 'outfits', isNew: true },
  { id: 'cafe', core: true, path: '/cafe', art: ['teacup', 'cake'], bg: 'linear-gradient(135deg,#fff0d6,#ffe2c4 60%,#ffd6e4)', category: 'sim', location: 'bakery', levels: ['easy', 'normal', 'hard'], badges: ['littleChef'], collection: 'recipes', isNew: true },
  { id: 'room', path: '/play/room', art: ['lamp', 'sofa'], bg: 'linear-gradient(135deg,#ffe8dc,#f9dcef 60%,#e7dcff)', category: 'creative', location: 'cozy', badges: ['roomDesigner', 'roomMoments', 'homeMovie', 'creativeSoul'], collection: 'furniture', isNew: true },
  { id: 'stack', path: '/play/stack', art: ['cake', 'strawberry'], bg: 'linear-gradient(135deg,#ffe0ec,#fff0d6 60%,#d8f5e7)', category: 'arcade', location: 'bakery', badges: ['perfectTiming', 'sweetTower', 'cakeOrders'], collection: 'cakes', isNew: true },
  { id: 'seek', path: '/play/seek', art: ['magnifier', 'yumoriMini'], bg: 'linear-gradient(135deg,#d6f3f4,#d8f5e7 60%,#fff3c4)', category: 'puzzle', location: 'village', badges: ['sharpEyes', 'worldExplorer', 'littleDetective', 'sharpMind'], collection: 'hidden', isNew: true },
  { id: 'rhythm', path: '/play/rhythm', art: ['musicNote', 'drum'], bg: 'linear-gradient(135deg,#e7dcff,#ffd6e4 60%,#fff0a8)', category: 'rhythm', location: 'sky', levels: ['easy', 'normal', 'hard'], badges: ['rhythmMaster', 'fullCombo', 'encore'], collection: 'instruments', isNew: true },
];

export const gameById = (id: string) => GAMES.find((g) => g.id === id);
export const MINIGAMES = GAMES.filter((g) => !g.core);
