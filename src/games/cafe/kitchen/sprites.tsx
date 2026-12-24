import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { ArtIcon } from '../../../assets/art/art';
import IngIcon from '../cook/IngIcon';

/* The app's own illustrations, turned into images the cooking stage can paint. */
const cache = new Map<string, HTMLImageElement>();
export const getSprite = (id: string) => { const i = cache.get(id); return i && i.complete && i.naturalWidth ? i : undefined; };

export function loadSprites(ids: string[]) {
  const todo = ids.filter((i) => !cache.has(i));
  if (!todo.length) return;
  const box = document.createElement('div');
  const root = createRoot(box);
  flushSync(() => root.render(<>{todo.map((id) => <span key={id} data-id={id}>{id.startsWith('ing:') ? <IngIcon id={id.slice(4)} size={144} /> : <ArtIcon id={id.slice(4)} size={144} />}</span>)}</>));
  box.querySelectorAll<HTMLElement>('span[data-id]').forEach((s) => {
    const svg = s.querySelector('svg');
    if (!svg) return;
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('width', '144'); svg.setAttribute('height', '144');
    const im = new Image();
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    cache.set(s.dataset.id!, im);
  });
  window.setTimeout(() => root.unmount(), 0);
}
