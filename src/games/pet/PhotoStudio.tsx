import { useEffect, useRef, useState, type PointerEvent as RPE } from 'react';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/Modal';
import Yumori, { type Expression } from '../../components/Yumori';
import { Art, ArtIcon } from '../../assets/art/art';
import { saveSvgPhoto } from '../../services/photo';
import { clothesLayers } from './clothes';
import { BuddyArt } from './FarmArt';
import { FLOORS, WALLS, decorById } from './petData';
import { STICKERS } from './daily';
import { Sticker, StickerG } from './TodaySheet';
import type { PetSave } from './petSave';

const W = 360;
const H = 480;
const FACES: Expression[] = ['happy', 'wink', 'love', 'sparkle', 'laugh', 'shy', 'surprised', 'yum', 'cozy', 'grumpy'];
const SCENES = ['home', 'garden', 'night', 'party', 'snow', 'candy'] as const;
type Scene = (typeof SCENES)[number] | 'mine';
const FRAMES = ['none', 'pink', 'stars', 'flowers', 'hearts'] as const;
type Frame = (typeof FRAMES)[number];
interface Obj { key: string; kind: 'yumori' | 'pal' | 'sticker'; id: string; x: number; y: number; s: number; r: number }
const MAX = 12;
const at = (id: string, x: number, y: number, s: number, o = 1) => <g key={`${id}${x}${y}`} transform={`translate(${x} ${y}) scale(${s})`} opacity={o}><Art id={id} /></g>;
const dots = (n: number, c: string, h = H) => Array.from({ length: n }, (_, i) => <circle key={i} cx={(i * 73 + 20) % W} cy={(i * 47 + 16) % h} r={i % 3 ? 2 : 3.2} fill={c} />);

function Backdrop({ id, pet }: { id: Scene; pet: PetSave }) {
  const w = WALLS.find((x) => x.id === pet.room.wall) ?? WALLS[0];
  const f = FLOORS.find((x) => x.id === pet.room.floor) ?? FLOORS[0];
  const slot = (k: 'ceiling' | 'wall' | 'shelf' | 'left' | 'right') => { const d = pet.room.slots[k]; return d ? decorById(d)?.art : undefined; };
  const sky = (a: string, b: string) => <><defs><linearGradient id={`ph-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset="1" stopColor={b} /></linearGradient></defs><rect width={W} height={H} fill={`url(#ph-${id})`} /></>;
  switch (id) {
    case 'home': return (
      <g>
        {sky(w.a, w.b)}{dots(46, w.id === 'starry' ? '#fff6b0' : 'rgba(255,255,255,.7)', 330)}
        <rect y={340} width={W} height={140} fill={f.a} />{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 48 + 20} 340 V480`} stroke={f.b} strokeWidth={3} />)}<rect y={332} width={W} height={9} fill="#fff" opacity={0.85} />
        <path d="M130 190 V120 A50 50 0 0 1 230 120 V190Z" fill="#cfeaff" stroke="#fff" strokeWidth={9} />{at('sun', 180, 138, 0.5)}
        {slot('ceiling') && at(slot('ceiling')!, 180, 62, 1.9)}{slot('wall') && at(slot('wall')!, 56, 150, 0.8)}{slot('shelf') && at(slot('shelf')!, 304, 170, 0.6)}{slot('left') && at(slot('left')!, 316, 306, 0.95)}{slot('right') && at(slot('right')!, 42, 322, 0.8)}
      </g>);
    case 'garden': return <g>{sky('#c8ecff', '#fff6e6')}{at('sun', 300, 60, 0.8)}{at('cloud', 70, 70, 0.9)}{at('cloud', 210, 110, 0.6)}<path d="M0 320 C80 250 150 280 200 310 C260 260 320 270 360 300 V480 H0Z" fill="#c4efc9" /><path d="M0 370 C110 330 230 340 360 366 V480 H0Z" fill="#a6dfb1" />{at('treeSakura', 44, 290, 1.5)}{at('mushroomHouse', 312, 316, 1.05)}{at('tulip', 30, 440, 0.6)}{at('daisy', 330, 440, 0.6)}{at('butterfly', 250, 200, 0.45)}</g>;
    case 'night': return <g>{sky('#4a437f', '#9a85d6')}{dots(60, '#fff3b8', 380)}{at('moon', 292, 74, 1)}{at('cloud', 80, 130, 0.8, 0.8)}{at('star', 150, 70, 0.4)}{at('star', 50, 240, 0.32)}<path d="M0 390 C120 340 240 350 360 386 V480 H0Z" fill="#6f9f97" />{at('lamp', 326, 360, 0.7)}{at('mushroom', 34, 392, 0.7)}</g>;
    case 'party': return <g>{sky('#fff3b8', '#ffd2e3')}{Array.from({ length: 34 }, (_, i) => <rect key={i} x={(i * 67) % W} y={(i * 41) % 330} width={8} height={5} rx={2} fill={['#ff8fb1', '#a9e6d5', '#b7a6f2', '#ffd34d'][i % 4]} transform={`rotate(${i * 37} ${(i * 67) % W} ${(i * 41) % 330})`} />)}{at('garland', 180, 50, 2.6)}{at('balloon', 44, 190, 0.95)}{at('balloon', 318, 176, 0.85)}<rect y={380} width={W} height={100} fill="#ffb8cf" />{at('cake', 312, 366, 0.95)}</g>;
    case 'snow': return <g>{sky('#d7e6ff', '#f7f3ff')}{dots(54, '#fff')}{at('pine', 48, 280, 1.5)}{at('pine', 318, 292, 1.2)}<path d="M0 360 C100 320 240 330 360 356 V480 H0Z" fill="#fff" />{at('snowflake', 120, 80, 0.4)}{at('snowflake', 270, 120, 0.5)}</g>;
    case 'candy': return <g>{sky('#ffe0ec', '#e9defc')}{Array.from({ length: 9 }, (_, i) => <rect key={i} x={i * 44 - 8} width={20} height={H} fill="#fff" opacity={0.35} />)}{at('macaron', 52, 90, 0.7)}{at('donutPink', 306, 110, 0.75)}{at('cupcake', 44, 350, 0.95)}{at('parfait', 318, 346, 0.95)}<ellipse cx={180} cy={470} rx={220} ry={70} fill="#fff6e6" /></g>;
    default: return null;
  }
}
function FrameArt({ id }: { id: Frame }) {
  if (id === 'none') return null;
  const edge = (art: string, s: number) => { const p: [number, number][] = []; for (let i = 0; i < 8; i++) p.push([i * 48 + 12, 14], [i * 48 + 12, H - 14]); for (let i = 1; i < 10; i++) p.push([14, i * 48], [W - 14, i * 48]); return p.map(([x, y], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${(i * 23) % 40 - 20}) scale(${s})`}><Art id={art} /></g>); };
  return (
    <g>
      <path d={`M0 0 H${W} V${H} H0Z M${id === 'pink' ? 16 : 10} ${id === 'pink' ? 30 : 24} a14 14 0 0 1 14 -14 H${W - 30} a14 14 0 0 1 14 14 V${H - 30} a14 14 0 0 1 -14 14 H30 a14 14 0 0 1 -14 -14Z`} fillRule="evenodd" fill={{ pink: '#ffb3cd', stars: '#c9b6f2', flowers: '#bdebcf', hearts: '#ffd6e4' }[id]} />
      {id === 'stars' && edge('star', 0.24)}{id === 'flowers' && edge('daisy', 0.3)}{id === 'hearts' && edge('heart', 0.24)}
      {id === 'pink' && at('ribbon', 180, 18, 0.55)}
    </g>
  );
}

/** pose with Yumori: in one of its places, or in front of a picture of your own (which never leaves the phone) */
export default function PhotoStudio({ open, pet, onClose, onSaved }: { open: boolean; pet: PetSave; onClose: () => void; onSaved: () => void }) {
  const { t, sfx, pushToast } = useApp();
  const P = t.house.photo;
  const farm = pet.house.farm;
  const pal = farm.active ? farm.buddies[farm.active] : null;
  const [tab, setTab] = useState<'scene' | 'face' | 'sticker' | 'frame'>('scene');
  const [scene, setScene] = useState<Scene>('home');
  const [frame, setFrame] = useState<Frame>('none');
  const [face, setFace] = useState<Expression>('happy');
  const [objs, setObjs] = useState<Obj[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [mine, setMine] = useState<HTMLImageElement | null>(null);
  const [busy, setBusy] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const drag = useRef<{ key: string; id: number; dx: number; dy: number } | null>(null);
  const n = useRef(1);
  const url = useRef('');
  useEffect(() => {
    if (!open) return;
    setSel(null);
    setObjs((o) => {
      const rest = o.filter((x) => x.kind !== 'pal');
      const y: Obj[] = rest.some((x) => x.kind === 'yumori') ? rest : [{ key: 'y', kind: 'yumori', id: 'y', x: 180, y: 330, s: 1, r: 0 }, ...rest];
      return farm.active ? [{ key: 'p', kind: 'pal', id: farm.active, x: 74, y: 408, s: 1, r: 0 }, ...y] : y;
    });
  }, [open, farm.active]);
  useEffect(() => () => { if (url.current) URL.revokeObjectURL(url.current); }, []);

  const pt = (e: { clientX: number; clientY: number }) => { const r = svg.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const down = (o: Obj) => (e: RPE<SVGGElement>) => {
    e.stopPropagation();
    if (drag.current) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const p = pt(e);
    drag.current = { key: o.key, id: e.pointerId, dx: o.x - p.x, dy: o.y - p.y };
    setSel(o.key);
    sfx('pickup');
  };
  const move = (e: RPE<SVGGElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const p = pt(e);
    setObjs((a) => a.map((o) => (o.key === d.key ? { ...o, x: Math.max(10, Math.min(W - 10, p.x + d.dx)), y: Math.max(10, Math.min(H - 10, p.y + d.dy)) } : o)));
  };
  const up = () => { if (drag.current) { drag.current = null; sfx('place'); } };
  const edit = (fn: (o: Obj) => Obj) => { sfx('tap'); setObjs((a) => a.map((o) => (o.key === sel ? fn(o) : o))); };
  const add = (id: string) => {
    if (objs.filter((o) => o.kind === 'sticker').length >= MAX) { sfx('hint'); pushToast({ kind: 'info', text: P.full, art: 'star' }); return; }
    const k = `s${n.current++}`;
    sfx('pop');
    setObjs((a) => [...a, { key: k, kind: 'sticker', id, x: 90 + ((n.current * 71) % 190), y: 80 + ((n.current * 37) % 90), s: 1, r: ((n.current * 13) % 24) - 12 }]);
    setSel(k);
  };
  const load = (f: File | undefined) => {
    if (!f) return;
    const u = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => { if (url.current) URL.revokeObjectURL(url.current); url.current = u; setMine(img); setScene('mine'); sfx('confirm'); };
    img.onerror = () => { URL.revokeObjectURL(u); sfx('hint'); pushToast({ kind: 'info', text: P.badFile, art: 'frame' }); };
    img.src = u;
  };
  const save = async () => {
    const c = svg.current?.cloneNode(true) as SVGSVGElement | undefined;
    if (!c || busy) return;
    c.querySelectorAll('[data-ui]').forEach((x) => x.remove());
    setBusy(true);
    sfx('snap');
    try {
      await saveSvgPhoto(c, { w: W, h: H, name: P.caption, fallback: 'yumori-photo', under: scene === 'mine' ? mine ?? undefined : undefined });
      onSaved();
    } catch { pushToast({ kind: 'info', text: P.fail, art: 'frame' }); }
    setBusy(false);
  };
  const clothes = clothesLayers(pet.house, 'all');
  const cur = objs.find((o) => o.key === sel);
  const got = STICKERS.filter((s) => pet.house.daily.album[s]);
  const mini = (id: Scene) => <svg viewBox="0 60 360 360" width={48} height={48} style={{ borderRadius: 12 }} aria-hidden="true"><Backdrop id={id} pet={pet} /></svg>;
  return (
    <Modal open={open} onClose={onClose} className="pet-sheet photo-sheet" labelledBy="photo-title">
      <h2 id="photo-title" className="modal-title">{P.title}</h2>
      <div className="photo-view">
        {scene === 'mine' && mine && <img src={mine.src} alt="" />}
        <svg ref={svg} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg" role="img" aria-label={P.caption} onPointerDown={() => setSel(null)}>
          <Backdrop id={scene} pet={pet} />
          {objs.map((o) => {
            const r = o.kind === 'yumori' ? 98 : o.kind === 'pal' ? 46 : 32;
            return (
              <g key={o.key} data-o={o.kind} transform={`translate(${o.x} ${o.y}) rotate(${o.r}) scale(${o.s})`} onPointerDown={down(o)} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={{ cursor: 'grab' }}>
                <circle r={r} fill="#fff" opacity={0} />
                {o.kind === 'yumori' ? <g transform="translate(-95 -112)"><Yumori size={190} alive={false} expression={face} {...clothes} /></g>
                  : o.kind === 'pal' ? pal && <svg x={-48} y={-46} width={96} height={88} overflow="visible"><BuddyArt id={farm.active!} acc={pal.acc} still /></svg>
                    : <g transform="scale(.6)"><StickerG id={o.id} shiny={pet.house.daily.album[o.id] === 2} /></g>}
                {sel === o.key && <circle data-ui="" r={r + 3} fill="none" stroke="#ff8fb1" strokeWidth={3 / o.s} strokeDasharray="9 7" />}
              </g>
            );
          })}
          <g pointerEvents="none"><FrameArt id={frame} /></g>
        </svg>
        {cur && (
          <div className="photo-tools">
            <button type="button" aria-label={P.smaller} onClick={() => edit((o) => ({ ...o, s: Math.max(0.5, o.s - 0.15) }))}>−</button>
            <button type="button" aria-label={P.bigger} onClick={() => edit((o) => ({ ...o, s: Math.min(1.9, o.s + 0.15) }))}>+</button>
            <button type="button" aria-label={P.turn} onClick={() => edit((o) => ({ ...o, r: o.r + 15 }))}>⟳</button>
            <button type="button" aria-label={P.front} onClick={() => { sfx('tap'); setObjs((a) => [...a.filter((o) => o.key !== cur.key), cur]); }}>⤒</button>
            {cur.kind !== 'yumori' && <button type="button" aria-label={P.remove} onClick={() => { sfx('remove'); setObjs((a) => a.filter((o) => o.key !== cur.key)); setSel(null); }}>✕</button>}
          </div>
        )}
      </div>
      <div className="chip-row pet-room-tabs" role="tablist">
        {(['scene', 'face', 'sticker', 'frame'] as const).map((x) => <button key={x} role="tab" aria-selected={tab === x} className={`chip sm ${tab === x ? 'on' : ''}`} onClick={() => { sfx('switch'); setTab(x); }}>{P.tabs[x]}</button>)}
      </div>
      <div className="decor-row photo-row" key={tab}>
        {tab === 'scene' && <>
          <button type="button" className={`hs-tool ${scene === 'mine' ? 'sel' : ''}`} onClick={() => { sfx('tap'); file.current?.click(); }}><ArtIcon id="frame" size={48} /><small>{P.mine}</small></button>
          {SCENES.map((s) => <button key={s} type="button" aria-pressed={scene === s} className={`hs-tool ${scene === s ? 'sel' : ''}`} onClick={() => { sfx('tap'); setScene(s); }}>{mini(s)}<small>{P.scenes[s]}</small></button>)}
        </>}
        {tab === 'face' && FACES.map((f) => <button key={f} type="button" aria-label={P.faces[f]} aria-pressed={face === f} className={`hs-tool ${face === f ? 'sel' : ''}`} onClick={() => { sfx('tap'); setFace(f); }}><Yumori size={48} alive={false} expression={f} /><small>{P.faces[f]}</small></button>)}
        {tab === 'sticker' && (got.length ? got.map((s) => <button key={s} type="button" className="hs-tool" aria-label={t.house.album.names[s]} onClick={() => add(s)}><Sticker id={s} shiny={pet.house.daily.album[s] === 2} size={52} /></button>) : <p className="wd-more">{P.noStickers}</p>)}
        {tab === 'frame' && FRAMES.map((f) => <button key={f} type="button" aria-pressed={frame === f} className={`hs-tool ${frame === f ? 'sel' : ''}`} onClick={() => { sfx('tap'); setFrame(f); }}><svg viewBox={`0 0 ${W} ${H}`} width={38} height={50} aria-hidden="true"><rect width={W} height={H} fill="#fff" /><FrameArt id={f} /></svg><small>{P.frames[f]}</small></button>)}
      </div>
      <input ref={file} type="file" accept="image/*" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ''; }} />
      {scene === 'mine' && <p className="wd-more">{P.private}</p>}
      <div className="modal-actions"><button className="btn btn-soft" onClick={onClose}>{t.common.done}</button><button className="btn btn-primary" disabled={busy} onClick={save}>{P.save}</button></div>
    </Modal>
  );
}
