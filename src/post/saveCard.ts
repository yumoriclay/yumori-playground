import { saveSvgPhoto } from '../services/photo';
import { H, W, cardFont, cardText, paperOf, type Card } from './card';

/** letters are painted straight onto the picture: an SVG image cannot use the app's fonts */
export async function saveCardPicture(svg: SVGSVGElement, card: Card, o: { to: string; name: string }) {
  const c = svg.cloneNode(true) as SVGSVGElement;
  c.querySelectorAll('[data-ui]').forEach((x) => x.remove());
  await document.fonts?.load(cardFont(20)).catch(() => undefined);
  await saveSvgPhoto(c, {
    w: W, h: H, name: o.name, fallback: 'yumori-card',
    draw: (ctx) => {
      ctx.fillStyle = paperOf(card.paper).dark ? '#fff8e8' : '#5b4366';
      cardText(card, { to: o.to, hint: '' }).forEach((r) => {
        ctx.font = cardFont(r.size);
        ctx.textAlign = r.anchor === 'start' ? 'left' : r.anchor === 'end' ? 'right' : 'center';
        ctx.fillText(r.text, r.x, r.y);
      });
    },
  });
}
