import type { SVGProps } from 'react';

const O = '#6b4a5a';
type P = SVGProps<SVGSVGElement> & { size?: number };
const base = (size = 24, p: P) => ({ width: size, height: size, viewBox: '0 0 32 32', 'aria-hidden': true, focusable: false, ...p });
const S = { stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

/* ---------- illustrated navigation icons ---------- */
export function NavHome({ size = 30, active, ...p }: P & { active?: boolean }) {
  return (
    <svg {...base(size, p)}>
      <path d="M8 16 L8 27 L24 27 L24 16Z" fill={active ? '#fff4e3' : '#fff'} stroke={O} strokeWidth={2} strokeLinejoin="round" />
      <path d="M14 27 L14 21 C14 19 18 19 18 21 L18 27Z" fill="#e2ad6a" stroke={O} strokeWidth={1.6} />
      <path d="M3 17 C3 8 10 3 16 3 C22 3 29 8 29 17 C24 19 8 19 3 17Z" fill={active ? '#f9a9c6' : '#ffd6e4'} stroke={O} strokeWidth={2} strokeLinejoin="round" />
      <circle cx="11" cy="10" r="2" fill="#fff" /><circle cx="20" cy="8" r="1.6" fill="#fff" /><circle cx="23" cy="13" r="1.5" fill="#fff" />
    </svg>
  );
}
export function NavExplore({ size = 30, active, ...p }: P & { active?: boolean }) {
  return (
    <svg {...base(size, p)}>
      <circle cx="16" cy="16" r="12" fill={active ? '#bfefd8' : '#e6f8ef'} stroke={O} strokeWidth={2} />
      <path d="M16 6 L19 16 L16 26 L13 16Z" fill="#fff" stroke={O} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M16 6 L19 16 L13 16Z" fill={active ? '#ff8fa8' : '#ffc2d6'} />
      <circle cx="16" cy="16" r="1.8" fill={O} />
    </svg>
  );
}
export function NavCollection({ size = 30, active, ...p }: P & { active?: boolean }) {
  return (
    <svg {...base(size, p)}>
      <path d="M10 3 L13 11 M22 3 L19 11" stroke={active ? '#9ee3e6' : '#c9eef0'} strokeWidth={4} strokeLinecap="round" />
      <circle cx="16" cy="19" r="10" fill={active ? '#ffe27a' : '#fff4c2'} stroke={O} strokeWidth={2} />
      <path d="M16 13 L17.8 17 L22 17.4 L18.8 20.2 L19.8 24.4 L16 22.2 L12.2 24.4 L13.2 20.2 L10 17.4 L14.2 17Z" fill="#fff" stroke={O} strokeWidth={1.4} strokeLinejoin="round" />
    </svg>
  );
}
export function NavMessages({ size = 30, active, ...p }: P & { active?: boolean }) {
  return (
    <svg {...base(size, p)}>
      <rect x="3" y="8" width="26" height="18" rx="4" fill={active ? '#e7dcff' : '#f3eeff'} stroke={O} strokeWidth={2} />
      <path d="M4 10 L16 19 L28 10" fill="none" stroke={O} strokeWidth={2} strokeLinejoin="round" />
      <path d="M16 24 C 11 21 12 17 16 19.5 C 20 17 21 21 16 24Z" fill={active ? '#ff8fa8' : '#ffc2d6'} stroke={O} strokeWidth={1.2} />
    </svg>
  );
}
export function NavAbout({ size = 30, active, ...p }: P & { active?: boolean }) {
  return (
    <svg {...base(size, p)}>
      <path d="M8 15 C6 22 8 28 16 28 C24 28 26 22 24 15Z" fill="#fff4e3" stroke={O} strokeWidth={2} strokeLinejoin="round" />
      <path d="M3 16 C3 8 9 4 16 4 C23 4 29 8 29 16 C24 18 8 18 3 16Z" fill={active ? '#c9b6f2' : '#e7dcff'} stroke={O} strokeWidth={2} strokeLinejoin="round" />
      <circle cx="12.5" cy="21" r="1.4" fill={O} /><circle cx="19.5" cy="21" r="1.4" fill={O} />
      <circle cx="11" cy="10" r="1.6" fill="#fff" /><circle cx="21" cy="9" r="1.4" fill="#fff" />
    </svg>
  );
}

/* ---------- UI icons (currentColor) ---------- */
export const IconBack = ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M19 7 L10 16 L19 25" {...S} strokeWidth={3} /></svg>);
export const IconClose = ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M9 9 L23 23 M23 9 L9 23" {...S} strokeWidth={3} /></svg>);
export const IconMusic = ({ size, off, ...p }: P & { off?: boolean }) => (
  <svg {...base(size, p)}>
    <path d="M12 23 L12 8 L25 5 L25 20" {...S} />
    <circle cx="9" cy="23" r="3.5" fill="currentColor" /><circle cx="22" cy="20" r="3.5" fill="currentColor" />
    {off && <path d="M5 5 L27 27" {...S} strokeWidth={3} />}
  </svg>
);
export const IconSound = ({ size, off, ...p }: P & { off?: boolean }) => (
  <svg {...base(size, p)}>
    <path d="M5 12 L10 12 L16 6 L16 26 L10 20 L5 20Z" fill="currentColor" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />
    {off ? <path d="M21 12 L28 20 M28 12 L21 20" {...S} /> : <path d="M21 11 C24 14 24 18 21 21 M24 8 C29 13 29 19 24 24" {...S} />}
  </svg>
);
export const IconGlobe = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><circle cx="16" cy="16" r="11" {...S} /><path d="M5 16 H27 M16 5 C11 10 11 22 16 27 C21 22 21 10 16 5" {...S} /></svg>
);
export const IconHeart = ({ size, filled, ...p }: P & { filled?: boolean }) => (
  <svg {...base(size, p)}><path d="M16 27 C4 19 4 9 10.5 7.5 C13.5 6.8 15.5 9 16 10.5 C16.5 9 18.5 6.8 21.5 7.5 C28 9 28 19 16 27Z" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={2.4} strokeLinejoin="round" /></svg>
);
export const IconShare = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M16 4 L16 20 M10 10 L16 4 L22 10" {...S} /><path d="M8 15 L8 26 L24 26 L24 15" {...S} /></svg>
);
export const IconBulb = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M11 20 C7 17 7 6 16 5 C25 6 25 17 21 20 L21 23 L11 23Z" {...S} /><path d="M12 27 H20" {...S} /></svg>
);
export const IconRefresh = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M25 15 A9 9 0 1 1 22 9" {...S} /><path d="M23 4 L23 10 L17 10" {...S} /></svg>
);
export const IconTrash = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M6 9 H26 M12 9 V6 H20 V9 M9 9 L10 27 H22 L23 9" {...S} /><path d="M14 14 V22 M18 14 V22" {...S} /></svg>
);
export const IconFlip = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M16 4 V28" {...S} strokeDasharray="2 4" /><path d="M12 8 L4 24 H12Z M20 8 L28 24 H20Z" {...S} /></svg>
);
export const IconPlus = ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M16 7 V25 M7 16 H25" {...S} strokeWidth={3} /></svg>);
export const IconMinus = ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M7 16 H25" {...S} strokeWidth={3} /></svg>);
export const IconLayers = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M16 5 L28 12 L16 19 L4 12Z" {...S} /><path d="M4 18 L16 25 L28 18" {...S} /></svg>
);
export const IconCheck = ({ size, ...p }: P) => (<svg {...base(size, p)}><path d="M7 17 L13 23 L25 9" {...S} strokeWidth={3} /></svg>);
export const IconDownload = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M16 5 V20 M10 14 L16 20 L22 14" {...S} /><path d="M6 26 H26" {...S} /></svg>
);
export const IconEdit = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M6 26 L7 20 L21 6 L26 11 L12 25Z" {...S} /><path d="M18 9 L23 14" {...S} /></svg>
);
export const IconPhone = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><rect x="9" y="3" width="14" height="26" rx="3" {...S} /><path d="M14 25 H18" {...S} /></svg>
);
export const IconStar = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M16 3 L19.8 11.4 L29 12.4 L22.2 18.6 L24.1 27.6 L16 23 L7.9 27.6 L9.8 18.6 L3 12.4 L12.2 11.4Z" fill="#ffd34d" stroke={O} strokeWidth={2} strokeLinejoin="round" /></svg>
);
export const IconLock = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><rect x="7" y="14" width="18" height="13" rx="3" {...S} /><path d="M11 14 V10 A5 5 0 0 1 21 10 V14" {...S} /></svg>
);
export const IconIosShare = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M16 3 V18 M11 8 L16 3 L21 8" {...S} /><path d="M10 13 H8 V28 H24 V13 H22" {...S} /></svg>
);
export const IconSparkle = ({ size, ...p }: P) => (
  <svg {...base(size, p)}><path d="M16 3 C17 12 20 15 29 16 C20 17 17 20 16 29 C15 20 12 17 3 16 C12 15 15 12 16 3Z" fill="currentColor" /></svg>
);
