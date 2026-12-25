import type { ReactNode } from 'react';

/** an SVG that fills its box; `w`/`h` are the drawing size */
export function Draw({ w, h, children, className }: { w: number; h: number; children: ReactNode; className?: string }) {
  return <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" overflow="visible" className={className} aria-hidden="true">{children}</svg>;
}
