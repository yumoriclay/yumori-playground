import { useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import GameHeader from '../../components/GameHeader';
import Yumori, { type Expression } from '../../components/Yumori';
import { IconEdit } from '../../components/Icons';
import { Art, ArtIcon } from '../../assets/art/art';
import { buzz } from '../../services/buzz';
import type { SavedRoom } from '../../services/progress';
import type { SfxName, VoiceName } from '../../services/audio';
import RoomCanvas from './RoomCanvas';
import { ACTIVITIES, ALL_ACTS } from './roomData';
import { MOMENTS, RoomLife, type LifeHooks, type Prop } from './roomLife';

const O = '#6b4a5a';
const DRAWINGS = ['flower', 'star', 'mushroom', 'butterfly', 'cloud', 'strawberry'];

/** what Yumori holds, drawn from the feet up (a standing Yumori is 77 tall) */
function Held({ prop, toy, drawing }: { prop: Prop; toy: string; drawing: string }) {
  const s = { stroke: O, strokeWidth: 1.8, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  switch (prop) {
    case 'book': return (
      <g transform="translate(0 -15)">
        <path d="M0 -8 C-6 -13 -15 -13 -20 -11 V7 C-14 5 -6 5 0 9 C6 5 14 5 20 7 V-11 C15 -13 6 -13 0 -8Z" fill="#8fc7ff" {...s} /><path d="M0 -8 V9 M-15 -6 H-6 M-15 -1 H-6 M6 -6 H15 M6 -1 H15" fill="none" {...s} strokeWidth={1.3} />
        <path className="rl-page" d="M0 -8 C6 -13 13 -13 17 -11 V5 C12 4 6 5 0 9Z" fill="#fff" {...s} strokeWidth={1.3} />
      </g>);
    case 'can': return (
      <g transform="translate(24 -24)"><g className="rl-can"><path d="M-8 -7 H8 L6 9 H-7Z" fill="#8fdcc0" {...s} /><path d="M7 -1 L18 -8 M16 -12 L21 -5" fill="none" {...s} strokeWidth={3} /><path d="M-7 -5 C-16 -8 -16 6 -7 5" fill="none" {...s} /></g></g>);
    case 'pencil': return <g transform="translate(24 -30)" className="rl-pencil"><path d="M-3 -12 H3 V6 L0 12 L-3 6Z" fill="#ffd34d" {...s} /></g>;
    case 'paper': return <g transform="translate(0 -92)"><rect x={-20} y={-20} width={40} height={40} rx={4} fill="#fff" {...s} /><g transform="scale(.32)"><Art id={drawing} /></g></g>;
    case 'sticks': return <>{[-1, 1].map((d) => <g key={d} transform={`translate(${d * 27} -20)`}><g className={d < 0 ? 'rl-stick l' : 'rl-stick'}><path d={`M0 0 L${d * 7} -17`} {...s} stroke="#c98a4b" strokeWidth={3.4} /><circle cx={d * 7.5} cy={-18} r={4} fill="#ffd34d" {...s} /></g></g>)}</>;
    case 'berry': case 'cup': case 'cake': return <g className="rl-bite"><g transform={`translate(12 -14) scale(${prop === 'berry' ? 0.24 : 0.28})`}><Art id={prop === 'berry' ? 'strawberry' : prop === 'cup' ? 'teacup' : 'cupcake'} /></g></g>;
    case 'toy': return <g transform="translate(0 -14) scale(.46)"><Art id={toy} /></g>;
    case 'balloon': return <g transform="translate(24 -74)"><path d="M0 24 Q-5 36 0 48" fill="none" {...s} /><g transform="scale(.75)"><Art id="balloon" /></g></g>;
    default: return null;
  }
}

/**
 * Visiting a saved room. Yumori lives here: it wanders about and really uses the furniture.
 * Tap a thing to send Yumori there, tap it again to join in, or pick Yumori up and drop it anywhere.
 */
export default function RoomVisit({ room, onBack, onEdit, onToggleNight }: { room: SavedRoom; onBack: () => void; onEdit: () => void; onToggleNight: (night: boolean) => void }) {
  const { t, sfx, voice, update, progress, claimReward, pushToast } = useApp();
  const calm = !!useReducedMotion();
  const [night, setNight] = useState(!!room.night);
  const [mood, setMood] = useState<Expression>('happy');
  const [prop, setProp] = useState<Prop>(null);
  const [using, setUsing] = useState<{ uid: string; asleep: boolean } | null>(null);
  const [layer, setLayer] = useState(room.items.length);
  const [aim, setAim] = useState<string | null>(null);
  const [scene, setScene] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(DRAWINGS[0]);

  const svg = useRef<SVGSVGElement>(null);
  const body = useRef<SVGGElement>(null);
  const shadow = useRef<SVGEllipseElement>(null);
  const fx = useRef<SVGGElement>(null);
  const life = useRef<RoomLife | null>(null);
  const press = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);

  const setLights = (n: boolean) => { setNight(n); onToggleNight(n); if (life.current) life.current.night = n; };

  const hooks = useRef<LifeHooks>(null!);
  hooks.current = {
    mood: (m) => setMood(m as Expression),
    prop: (p) => { if (p === 'pencil') setDrawing(DRAWINGS[Math.floor(Math.random() * DRAWINGS.length)]); setProp(p); },
    using: (uid, asleep) => { setUsing(uid ? { uid, asleep } : null); if (!uid) setScene(null); },
    layer: setLayer,
    aim: setAim,
    bubble: () => {},
    sfx: (n, pitch) => sfx(n as SfxName, pitch ? { pitch } : undefined),
    voice: (n) => voice(n as VoiceName),
    lights: () => setLights(!night),
    used: (it, m) => {
      const a = ACTIVITIES[it.type].act;
      const freshAct = !(progress.room.acts ?? []).includes(a);
      const freshMoment = !!m && !(progress.room.moments ?? []).includes(m.id);
      if (freshAct || freshMoment) update((p) => ({ ...p, room: { ...p.room, acts: [...new Set([...(p.room.acts ?? []), a])], ...(m ? { moments: [...new Set([...(p.room.moments ?? []), m.id])] } : {}) } }));
      if (!m) return;
      setScene(m.id);
      if (freshMoment && claimReward(`roomMoment:${m.id}`, 1)) {
        sfx('special');
        pushToast({ kind: 'info', text: t.room.moments[m.id].name, sub: t.room.momentNew, art: m.icons[0] });
      }
    },
  };

  useEffect(() => {
    const call = <K extends keyof LifeHooks>(k: K) => ((...a: unknown[]) => (hooks.current[k] as (...b: unknown[]) => void)(...a)) as LifeHooks[K];
    const l = new RoomLife(svg.current!, body.current!, shadow.current!, fx.current!, {
      mood: call('mood'), prop: call('prop'), using: call('using'), layer: call('layer'), aim: call('aim'), bubble: call('bubble'), sfx: call('sfx'), voice: call('voice'), lights: call('lights'), used: call('used'),
    }, calm);
    l.setItems(room.items);
    l.night = !!room.night;
    life.current = l;
    let raf = 0, prev = performance.now();
    const loop = (now: number) => {
      l.step(Math.min(0.04, (now - prev) / 1000));
      prev = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); life.current = null; };
    // the room stays the same while visiting (only its light changes)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calm]);

  const at = (e: RPE) => {
    const m = svg.current?.getScreenCTM();
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : { x: 0, y: 0 };
  };
  const down = (e: RPE<SVGGElement>) => {
    e.stopPropagation();
    if (press.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    press.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };
  const move = (e: RPE<SVGGElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 7) { p.moved = true; buzz(12); life.current?.grab(); }
    if (p.moved) { const q = at(e); life.current?.drag(q.x, q.y); }
  };
  const up = (e: RPE<SVGGElement>) => {
    const p = press.current;
    if (!p || p.id !== e.pointerId) return;
    press.current = null;
    if (p.moved) { buzz(10); life.current?.drop(); } else life.current?.hello();
  };

  const used = using ? room.items.find((i) => i.uid === using.uid) : undefined;
  const usable = room.items.some((i) => ACTIVITIES[i.type]);
  const tucked = using?.asleep && used?.type === 'bed' ? used : null;
  const target = aim ? room.items.find((i) => i.uid === aim) : null;
  // the toy or balloon in Yumori's arms is not on the floor at the same time
  const party = scene === 'tea' ? room.items.find((i) => i.type === 'teacup')?.uid : undefined;
  const away = party ?? (used && (prop === 'toy' || prop === 'balloon' || (prop === 'cup' && used.type === 'teacup') || prop === 'cake') ? used.uid : null);

  // hands and faces: built once, moved by the engine
  const actor = (
    <g key="yumori-actor">
      <ellipse ref={shadow} ry={3.4} fill={O} />
      <g ref={body} className="rl-yumori" role="button" tabIndex={0} aria-label={t.dress.tapYumori} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); life.current?.hello(); } }}>
        <g transform="translate(-37 -77)"><Yumori expression={mood} size={74} alive /></g>
        <Held prop={prop} toy={used?.type ?? 'teddy'} drawing={drawing} />
        <rect x={-34} y={-78} width={68} height={82} fill="#fff" fillOpacity={0} />
      </g>
      {tucked && (
        <g transform={`translate(${tucked.x} ${tucked.y}) scale(${tucked.flip ? -tucked.s : tucked.s} ${tucked.s})`} pointerEvents="none">
          <g className="rl-blanket"><path d="M-8 4 C4 -5 34 -9 45 -4 V18 Q45 20 42 20 H-3 Q-8 20 -8 16Z" fill="#ffc2d8" stroke={O} strokeWidth={3} strokeLinejoin="round" /><path d="M-6 10 C6 2 34 -2 43 3" fill="none" stroke="#ff9fbd" strokeWidth={3} strokeDasharray="4 4" /></g>
          {scene === 'dream' && <g transform="translate(-38 6) scale(.3)"><Art id={room.items.find((i) => i.type === 'teddy' || i.type === 'bunny' || i.type === 'yumoriMini')!.type} /></g>}
        </g>
      )}
    </g>
  );

  const acts = progress.room.acts ?? [];
  const moments = progress.room.moments ?? [];
  const have = useMemo(() => new Set(room.items.map((i) => i.type)), [room.items]);

  return (
    <div className="game-screen room-game">
      <GameHeader title={room.name} onBack={onBack}>
        <button className="btn btn-small btn-soft" onClick={() => { sfx('switch'); setLights(!night); }} aria-pressed={night}>
          {night ? '🌙' : '💡'} {night ? t.room.lightsOff : t.room.lightsOn}
        </button>
      </GameHeader>
      <div className="room-wrap visit">
        <RoomCanvas
          ref={svg}
          items={room.items}
          theme={room.theme}
          night={night}
          idPrefix="visit"
          live
          away={away}
          actor={actor}
          actorAt={layer}
          onItemDown={(e, it) => {
            e.stopPropagation();
            life.current?.bump(it.uid, 6);
            if (ACTIVITIES[it.type]) { sfx('tap'); life.current?.use(it); } else sfx('pop', { pitch: 0.9 + Math.random() * 0.3 });
          }}
        >
          {target && <circle cx={target.x} cy={target.y} r={50 * target.s} className="sel-ring" pointerEvents="none" />}
          <g ref={fx} pointerEvents="none" className="rl-fx" />
        </RoomCanvas>
        <AnimatePresence>
          {scene && <motion.div key={scene} className="rl-scene" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>✦ {t.room.moments[scene].name}</motion.div>}
        </AnimatePresence>
      </div>
      <p className="muted-text center room-visit-hint">{usable ? t.room.visitHint : t.room.visitEmpty}</p>
      <div className="room-acts card">
        <strong>{t.room.momentsTitle(moments.length, MOMENTS.length)}</strong>
        <div className="rl-moments">
          {MOMENTS.map((m) => {
            const got = moments.includes(m.id);
            return (
              <div key={m.id} className={got ? 'got' : ''}>
                <span>{m.icons.map((i) => <i key={i} className={i === 'moon' ? (night ? 'have' : '') : have.has(i) ? 'have' : ''}><ArtIcon id={i} size={26} /></i>)}</span>
                <strong>{got ? t.room.moments[m.id].name : '? ? ?'}</strong>
                <small>{t.room.moments[m.id].hint}</small>
              </div>
            );
          })}
        </div>
      </div>
      <div className="room-acts card">
        <strong>{t.room.actsTitle(acts.length, ALL_ACTS.length)}</strong>
        <div className="room-acts-row">
          {ALL_ACTS.map((a) => <span key={a} className={acts.includes(a) ? 'on' : ''} title={t.room.acts[a]}>{acts.includes(a) ? t.room.acts[a] : '?'}</span>)}
        </div>
      </div>
      <div className="room-visit-actions">
        <button className="btn btn-primary" onClick={onEdit}><IconEdit size={18} /> {t.room.decorate}</button>
      </div>
    </div>
  );
}

