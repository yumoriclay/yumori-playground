/**
 * Turn an on-screen SVG into a PNG keepsake with a caption, then share it on
 * phones or download it elsewhere. Used by the garden and the cake tower.
 */
export async function saveSvgPhoto(svg: SVGSVGElement, o: { w: number; h: number; name: string; fallback: string; /** a picture to lay behind the drawing, cropped to fill */ under?: HTMLImageElement; /** writing on top, in drawing units */ draw?: (ctx: CanvasRenderingContext2D) => void }) {
  const { w, h, name, fallback, under, draw } = o;
  svg.setAttribute('width', String(w * 3));
  svg.setAttribute('height', String(h * 3));
  const xml = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('img'));
      img.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = w * 3;
    canvas.height = h * 3 + 120;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff8ef';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (under) {
      const k = Math.max((w * 3) / under.naturalWidth, (h * 3) / under.naturalHeight);
      const [uw, uh] = [(w * 3) / k, (h * 3) / k];
      ctx.drawImage(under, (under.naturalWidth - uw) / 2, (under.naturalHeight - uh) / 2, uw, uh, 0, 0, w * 3, h * 3);
    }
    ctx.drawImage(img, 0, 0, w * 3, h * 3);
    if (draw) {
      ctx.save();
      ctx.scale(3, 3);
      draw(ctx);
      ctx.restore();
    }
    ctx.fillStyle = '#6b4a5a';
    ctx.font = '600 44px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, canvas.width / 2, h * 3 + 58);
    ctx.font = '500 26px Fredoka, sans-serif';
    ctx.fillStyle = '#a88fe0';
    ctx.fillText("Yumori's Little World · YUMORI CLAY", canvas.width / 2, h * 3 + 98);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) return;
    const file = new File([blob], `${name.replace(/[^\w\- ]+/g, '').trim() || fallback}.png`, { type: 'image/png' });
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean };
    if (nav.canShare?.({ files: [file] }) && /android|iphone|ipad/i.test(navigator.userAgent)) {
      await navigator.share({ files: [file], title: name }).catch(() => undefined);
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } finally {
    URL.revokeObjectURL(url);
  }
}
