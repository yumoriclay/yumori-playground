export type GameId = 'memory' | 'stars' | 'feed' | 'garden';

export interface GameInfo {
  id: GameId;
  path: string;
  art: string[];
  bg: string;
}

export const GAMES: GameInfo[] = [
  { id: 'memory', path: '/play/memory', art: ['strawberry', 'cookie'], bg: 'linear-gradient(135deg,#ffe0ec,#ffd1e3 60%,#ffe9c7)' },
  { id: 'stars', path: '/play/stars', art: ['star', 'moon'], bg: 'linear-gradient(135deg,#e7dcff,#d6ccff 60%,#cfeffa)' },
  { id: 'feed', path: '/play/feed', art: ['cupcake', 'milk'], bg: 'linear-gradient(135deg,#fff3c4,#ffe6b8 60%,#ffd6e4)' },
  { id: 'garden', path: '/play/garden', art: ['tulip', 'butterfly'], bg: 'linear-gradient(135deg,#d8f5e7,#c4f0dc 60%,#d6f3f4)' },
];
