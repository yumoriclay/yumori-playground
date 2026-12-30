import type { ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { ArtIcon } from '../../../assets/art/art';
import IngIcon from '../cook/IngIcon';
import { ToppingBody } from '../lab/toppingArt';
import { dark } from './draw';

/* The app's own illustrations, turned into images the cooking stage can paint. */
const cache = new Map<string, HTMLImageElement>();
export const getSprite = (id: string) => { const i = cache.get(id); return i && i.complete && i.naturalWidth ? i : undefined; };

/** paint drawings into pictures, once React is free (a scene is built while the page renders) */
const waiting = new Map<string, { node: ReactNode; w: number; h: number }>();
let timer = 0;
function paint() {
  timer = 0;
  const jobs = [...waiting];
  waiting.clear();
  const box = document.createElement('div');
  const root = createRoot(box);
  flushSync(() => root.render(<>{jobs.map(([id, j]) => <span key={id}>{j.node}</span>)}</>));
  box.querySelectorAll(':scope > span').forEach((s, i) => {
    const svg = s.querySelector('svg');
    if (!svg) return;
    const [id, { w, h }] = jobs[i];
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', String(w)); svg.setAttribute('height', String(h));
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    cache.set(id, im);
  });
  root.unmount();
}
export function paintNode(id: string, node: ReactNode, w = 144, h = 144) {
  if (cache.has(id) || waiting.has(id)) return;
  waiting.set(id, { node, w, h });
  if (!timer) timer = window.setTimeout(paint, 0);
}
export function loadSprites(ids: string[]) {
  for (const id of ids) paintNode(id, id.startsWith('top:') ? <Top id={id} /> : id.startsWith('ing:') ? <IngIcon id={id.slice(4)} size={144} /> : <ArtIcon id={id.slice(4)} size={144} />);
}

/** a prepared topping, "top:<id>:<view>[:cream colour]" */
function Top({ id }: { id: string }) {
  const [, name, v, c, n] = id.split(':');
  return <svg viewBox="-24 -38 48 48" width={144} height={144}><ToppingBody id={name} v={Number(v)} cream={c} shade={c && dark(c, 0.26)} nozzle={!!n} /></svg>;
}

