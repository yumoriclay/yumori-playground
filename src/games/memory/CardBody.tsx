import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode, type RefObject } from 'react';

/**
 * The feel of a real card, shared by every memory board: it bows while it is
 * being turned, leans towards the finger, and is dealt from a pile.
 * Only the look lives here: the rules never wait for it.
 */
const calm = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const TURN = 460;
/** a card is cut into this many upright strips while it turns; they hinge outwards from the middle */
const HALF = 4;
const PART = 100 / (HALF * 2);

interface Faces { back: ReactNode; front: ReactNode; frontClass?: string }

/** one strip, holding the next one further out */
function Strip({ side, n, back, front, frontClass = '' }: Faces & { side: 1 | -1; n: number }) {
  const col = side > 0 ? HALF + n : HALF - 1 - n;
  const show = (face: ReactNode, cls: string, at: number) => (
    <span className={`mc-clip ${cls}`}><span className="mc-full" style={{ left: `${-at * 100}%`, width: `${HALF * 200}%` }}>{face}<i style={{ left: `${at * PART}%`, width: `${PART}%` }} /></span></span>
  );
  return (
    <span className="mc-strip" data-side={side} data-n={n} style={{ [side > 0 ? 'left' : 'right']: n ? '100%' : '50%', width: n ? '100%' : `${PART}%`, transformOrigin: side > 0 ? '0 50%' : '100% 50%' }}>
      {show(<span className="mcard-face mcard-back">{back}</span>, 'b', col)}
      {show(<span className={`mcard-face mcard-front ${frontClass}`}>{front}</span>, 'f', HALF * 2 - 1 - col)}
      {n < HALF - 1 && <Strip side={side} n={n + 1} back={back} front={front} frontClass={frontClass} />}
    </span>
  );
}

export default function CardBody({ up, back, front, frontClass = '', children }: Faces & { up: boolean; children?: ReactNode }) {
  const [turning, setTurning] = useState(false);
  const was = useRef(up);
  const angle = useRef(up ? 180 : 0);
  const box = useRef<HTMLSpanElement>(null);
  const ground = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (was.current === up) return;
    was.current = up;
    if (calm) angle.current = up ? 180 : 0;
    else setTurning(true);
  }, [up]);

  useLayoutEffect(() => {
    if (!turning || !box.current) return;
    const strips = [...box.current.querySelectorAll<HTMLElement>('.mc-strip')].map((el) => ({ el, side: Number(el.dataset.side), n: Number(el.dataset.n), shade: [...el.querySelectorAll<HTMLElement>(':scope > .mc-clip > .mc-full > i')] }));
    const from = angle.current, to = up ? 180 : 0, t0 = performance.now();
    let raf = 0;
    const draw = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / TURN));
      // quick off the table, a touch too far, then flat
      const q = t - 1, k = 1 + 1.75 * q * q * q + 0.75 * q * q;
      const a = from + (to - from) * k;
      angle.current = a;
      const lift = Math.sin(Math.PI * Math.min(1, t * 1.08));
      const rad = (a * Math.PI) / 180;
      box.current!.style.transform = `translateZ(${lift * 46}px) rotateX(${lift * 7}deg) rotateY(${a}deg)`;
      // the edges hang down towards the table, and trail behind the turn
      const hang = 10 * lift * Math.cos(rad), trail = (to > from ? -1 : 1) * 6 * lift;
      // light falls off evenly from the middle to the edge, so the strips never show
      const flat = Math.abs(Math.sin(rad)) * 0.14;
      const dim = (side: number, n: number) => `rgba(107,74,90,${(flat + (Math.abs(side * hang + trail) * n) / 260).toFixed(3)})`;
      for (const s of strips) {
        const bend = s.n ? s.side * hang + trail : 0;
        s.el.style.transform = `rotateY(${bend}deg)`;
        const near = dim(s.side, s.n), far = dim(s.side, s.n + 1);
        // first the back, then the front, which is seen mirrored
        s.shade.forEach((el, face) => { const out = (s.side > 0) === (face === 0); el.style.background = `linear-gradient(90deg, ${out ? near : far}, ${out ? far : near})`; });
      }
      if (ground.current) { ground.current.style.transform = `translateZ(-64px) scale(1.09) translateY(${4 + lift * 10}px) scaleX(${0.35 + 0.65 * Math.abs(Math.cos(rad))})`; ground.current.style.opacity = String(0.5 - lift * 0.22); }
      if (t < 1) raf = requestAnimationFrame(draw);
      else { angle.current = to; setTurning(false); }
    };
    draw(t0);
    return () => cancelAnimationFrame(raf);
  }, [turning, up]);

  const faces = { back, front, frontClass };
  return (
    <span className={`mc-body ${turning ? 'turning' : ''}`}>
      <span className="mcard-inner">
        <span className="mcard-face mcard-back">{back}</span>
        <span className={`mcard-face mcard-front ${frontClass}`}>{front}</span>
      </span>
      {turning && (
        <>
          <span ref={ground} className="mc-ground" aria-hidden />
          <span ref={box} className="mc-turn" aria-hidden><Strip side={-1} n={0} {...faces} /><Strip side={1} n={0} {...faces} /></span>
        </>
      )}
      {children}
    </span>
  );
}

const gap = (n: number) => Math.min(60, 820 / n);
/** how long it takes until every card lies in its place */
export const dealTime = (n: number) => (calm ? 250 : Math.round(260 + gap(n) * (n - 1) + 400));

/** deals the cards from a pile below the board when it first appears */
export function useDeal(grid: RefObject<HTMLElement | null>, sfx: (n: 'flip', o?: { pitch?: number }) => void) {
  const play = useRef(sfx);
  play.current = sfx;
  useLayoutEffect(() => {
    const g = grid.current;
    if (calm || !g || !g.animate) return;
    const cards = [...g.querySelectorAll<HTMLElement>('.mcard')];
    const bodies = [...g.querySelectorAll<HTMLElement>('.mc-body')];
    const n = bodies.length, b = g.getBoundingClientRect();
    const px = b.left + b.width / 2, py = b.bottom - 6;
    const runs = bodies.map((el, i) => {
      const r = el.getBoundingClientRect();
      const x = px - (r.left + r.width / 2), y = py - (r.top + r.height / 2) - (n - i) * 0.5;
      const lean = ((i * 37) % 9) - 4, swing = x > 0 ? -1 : 1;
      const pile = `translate(${x}px, ${y}px) rotate(${lean}deg)`;
      const total = 260 + gap(n) * i + 400, at = (260 + gap(n) * i) / total;
      return el.animate([
        { transform: pile, offset: 0, easing: 'linear' },
        { transform: pile, offset: at, easing: 'cubic-bezier(.3,.1,.4,1)' },
        { transform: `translate(${x * 0.42}px, ${y * 0.42 - 16}px) rotate(${lean + swing * 16}deg) scale(1.1)`, offset: at + (1 - at) * 0.45, easing: 'cubic-bezier(.3,0,.3,1)' },
        { transform: `rotate(${swing * -2.5}deg) scale(0.97)`, offset: at + (1 - at) * 0.84, easing: 'ease-out' },
        { transform: 'none', offset: 1 },
      ], { duration: total, fill: 'backwards' });
    });
    // the top card leaves first, and a pile throws one shadow, not one per card
    cards.forEach((c, i) => { c.style.zIndex = String(n - i); });
    g.dataset.dealing = '1';
    const tidy = () => { cards.forEach((c) => c.style.removeProperty('z-index')); delete g.dataset.dealing; };
    // a few flicks for the whole deal, not one for every card
    const flicks = Math.min(5, Math.ceil(n / 3));
    const ids = Array.from({ length: flicks }, (_, i) => window.setTimeout(() => play.current('flip', { pitch: 1 + i * 0.03 }), 260 + (i * gap(n) * (n - 1)) / Math.max(1, flicks - 1)));
    ids.push(window.setTimeout(tidy, dealTime(n) - 20));
    return () => { tidy(); runs.forEach((a) => a.cancel()); ids.forEach(clearTimeout); };
  }, [grid]);
}

/** cards lean towards the finger (or mouse) that is over them */
export function useLean() {
  const last = useRef<HTMLElement | null>(null);
  const rest = useCallback(() => {
    last.current?.style.removeProperty('transform');
    last.current = null;
  }, []);
  useEffect(() => rest, [rest]);
  const lean = useCallback((e: PointerEvent) => {
    if (calm) return;
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.mcard');
    const body = el?.querySelector<HTMLElement>(':scope > .mc-body') ?? null;
    if (body !== last.current) rest();
    if (!el || !body) return;
    const r = el.getBoundingClientRect();
    const x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)), y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    last.current = body;
    body.style.transform = `rotateX(${(-y * 13).toFixed(1)}deg) rotateY(${(x * 15).toFixed(1)}deg)`;
  }, [rest]);
  return { onPointerDown: lean, onPointerMove: lean, onPointerUp: (e: PointerEvent) => { if (e.pointerType !== 'mouse') rest(); }, onPointerCancel: rest, onPointerLeave: rest };
}
