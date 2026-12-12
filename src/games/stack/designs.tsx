/** Cake designs for Sweet Tower Stack (shared with the Collection page). */

export const DESIGNS = [
  { id: 'strawberry', need: 0, cake: ['#ffd6a8', '#ffe7c4'], cream: '#ffc2d6', top: '#ff8fa8' },
  { id: 'chocolate', need: 10, cake: ['#c99a7a', '#d9ae8a'], cream: '#fff6e9', top: '#ff8fa8' },
  { id: 'matcha', need: 15, cake: ['#bfe6a8', '#d8f5c4'], cream: '#fff', top: '#ff9fbd' },
  { id: 'blueberry', need: 20, cake: ['#d6ccff', '#e7dcff'], cream: '#fff', top: '#8f7bd6' },
  { id: 'lemon', need: 28, cake: ['#fff0a8', '#fff6cc'], cream: '#fff', top: '#ffd34d' },
  { id: 'rainbow', need: 36, cake: ['#ffc2d6', '#ffd6a8', '#fff0a8', '#bfefd8', '#c9e7ff', '#e0d2ff'], cream: '#fff', top: '#ff8fb1' },
];

export function CakePreview({ design, size = 70 }: { design: string; size?: number }) {
  const d = DESIGNS.find((x) => x.id === design) ?? DESIGNS[0];
  return (
    <svg viewBox="0 0 80 70" width={size} height={(size * 70) / 80} aria-hidden="true">
      <ellipse cx={40} cy={64} rx={36} ry={5} fill="#fff" stroke="#6b4a5a" strokeWidth={2} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={12 + i * 4} y={46 - i * 16} width={56 - i * 8} height={16} rx={4} fill={d.cake[i % d.cake.length]} stroke="#6b4a5a" strokeWidth={2} />
          <path d={`M${13 + i * 4} ${49 - i * 16} h${54 - i * 8}`} stroke={d.cream} strokeWidth={4} strokeLinecap="round" />
        </g>
      ))}
      <circle cx={40} cy={10} r={6} fill={d.top} stroke="#6b4a5a" strokeWidth={2} />
    </svg>
  );
}
