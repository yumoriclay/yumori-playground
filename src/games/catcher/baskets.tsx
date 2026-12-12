/** Starry Catcher baskets (shared with the code page and Collection). */

export const BASKETS = [
  { id: 'classic', need: 0, body: '#f6d39c', rim: '#d9a866', deco: '#ffe27a' },
  { id: 'sakura', need: 40, body: '#ffc2d6', rim: '#ff9fbd', deco: '#fff' },
  { id: 'mint', need: 80, body: '#bfefd8', rim: '#8fdcb8', deco: '#fff0a8' },
  { id: 'cloud', need: 120, body: '#e9f8ff', rim: '#c9e7ff', deco: '#ffc2d6' },
  { id: 'lavender', need: 180, body: '#e0d2ff', rim: '#b59ce8', deco: '#ffe27a' },
  { id: 'golden', need: 250, body: '#ffe27a', rim: '#ffcf4a', deco: '#ff8fb1' },
  // exclusive (secret codes & seasonal events)
  { id: 'royal', need: 0, special: 'royal', body: '#fff6e9', rim: '#ffcf4a', deco: '#ff8fb1' },
  { id: 'mochi', need: 0, special: 'bunny', body: '#fff6f9', rim: '#ffc2d6', deco: '#ff9fbd' },
  { id: 'clay', need: 0, special: 'artisan', body: '#e9a47a', rim: '#c97f58', deco: '#fff6e9' },
  { id: 'starry', need: 0, special: 'starlight', body: '#5b4f9a', rim: '#7d70c4', deco: '#ffe27a' },
  { id: 'ketupat', need: 0, special: 'ramadan', body: '#a9e6a0', rim: '#6fbf6a', deco: '#ffe27a' },
  { id: 'petal', need: 0, special: 'hanami', body: '#ffe6ef', rim: '#ff9fbd', deco: '#fff' },
  { id: 'merdeka', need: 0, special: 'merdeka', body: '#fff', rim: '#ff6b6b', deco: '#ff6b6b' },
] as { id: string; need: number; special?: string; body: string; rim: string; deco: string }[];

export function BasketSvg({ id, size = 90 }: { id: string; size?: number }) {
  const b = BASKETS.find((x) => x.id === id) ?? BASKETS[0];
  return (
    <svg viewBox="-50 -30 100 60" width={size} height={size * 0.6} aria-hidden="true">
      <path d="M-46 -14 H46 L36 22 C 34 28 -34 28 -36 22Z" fill={b.body} stroke="#6b4a5a" strokeWidth={3} strokeLinejoin="round" />
      <path d="M-42 -2 H42 M-39 10 H39" stroke={b.rim} strokeWidth={3} />
      <rect x={-50} y={-20} width={100} height={10} rx={5} fill={b.rim} stroke="#6b4a5a" strokeWidth={3} />
      {[-24, 0, 24].map((x) => <circle key={x} cx={x} cy={6} r={3.2} fill={b.deco} />)}
    </svg>
  );
}
