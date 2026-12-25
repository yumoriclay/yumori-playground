import { memo, type CSSProperties, type ReactNode } from 'react';
import { useApp } from '../../context/AppContext';
import { ArtIcon } from '../../assets/art/art';
import PetRoom from './PetRoom';
import { Arcade, BedBack, BedFront, BookTable, Counter, Fridge, Gramophone, NightLamp, Plate, PotArt, SinkMirror, Sofa, SwingFrame, TallLamp, TrampBack, TrampFront, TubBack, TubFront } from './HouseArt';
import { Draw } from './Draw';
import { Cabinet, ExamTable, EyeChart, HeightChart, Puddle } from './ClinicArt';
import { ROOMS, SPOTS, potReady, type Pot, type RoomId, type SpotId } from './house';
import { Hutch, PlotArt, BuddyArt } from './FarmArt';
import { TRUST, ripe, thirsty, type BuddyId, type FarmSave } from './farm';
import { BEDS } from './useFarm';
import { ROOM_SPOTS, WIDE, type HouseLooks } from './decor';
import { FLOORS, WALLS, decorById } from './petData';
import { GiftBox } from './TodaySheet';
import type { PetSave } from './petSave';
import type { SlotId } from './petData';

export interface HouseState {
  room: PetSave['room'];
  focus: string | null;
  here: RoomId;
  night: boolean;
  snowy: boolean;
  spot: SpotId | null;
  lamp: boolean;
  music: boolean;
  fridge: boolean;
  plate: ReactNode | null;
  foamTub: boolean;
  covered: boolean;
  dark: boolean;
  stars: number;
  pots: Pot[];
  cabinet: boolean;
  level: number;
  farm: FarmSave;
  looks: HouseLooks;
  gift: boolean;
  tug: { i: number; n: number };
  pour: number[];
  guests: BuddyId[];
  nibble: { id: BuddyId; n: number };
  act: (id: string) => void;
}

/** a thing in the room; a button when it does something */
export function Prop({ x, b, w, ar, z = 2, act, label, children, className = '' }: {
  /** centre (0..1), bottom (% of the stage), width (units), aspect ratio */
  x: number; b: number; w: number; ar: number; z?: number; act?: () => void; label?: string; children: ReactNode; className?: string;
}) {
  const style: CSSProperties = { left: `${x * 100}%`, bottom: `${b}%`, width: `calc(var(--u) * ${w})`, aspectRatio: `${ar}`, zIndex: z };
  return act
    ? <button type="button" className={`hp hp-btn ${className}`} style={style} onClick={act} aria-label={label}>{children}</button>
    : <span className={`hp ${className}`} style={style} aria-hidden="true">{children}</span>;
}

/** the places for decorations; `own` is what stood there when Yumori moved in */
function Spots({ h, room, own = {} }: { h: HouseState; room: RoomId; own?: Record<string, ReactNode> }) {
  return (
    <>
      {ROOM_SPOTS[room]!.map((s) => {
        const v = h.looks[room]?.slots?.[s.id];
        const on = h.here === room && h.focus === s.id;
        if (v === undefined && own[s.id]) return <span key={s.id} className="hd-own">{own[s.id]}</span>;
        const def = v ? decorById(v) : undefined;
        if (!def && !on) return null;
        return <Prop key={s.id} {...(def && s.small && !WIDE.includes(def.id) ? s.small : { x: s.x, b: s.b, w: s.w })} ar={1} z={s.z} className={`hd ${on ? 'focus' : ''}`}>{def ? <ArtIcon key={def.id} id={def.art} size="100%" className="hd-in" /> : <span className={`hd-empty k-${s.kind}`} />}</Prop>;
      })}
    </>
  );
}
/** the player's wallpaper and floor, or the ones the room came with */
const paint = (h: HouseState, room: RoomId, wall: [string, string], floor: [string, string]) => {
  const w = WALLS.find((x) => x.id === h.looks[room]?.wall);
  const f = FLOORS.find((x) => x.id === h.looks[room]?.floor);
  return { wall: w ? [w.a, w.b] as [string, string] : wall, floor: f ? [f.a, f.b] as [string, string] : floor };
};

function Backdrop({ wall, floor, night, snowy, windowAt, pattern = '' }: { wall: [string, string]; floor: [string, string]; night: boolean; snowy: boolean; windowAt?: number; pattern?: string }) {
  return (
    <div className="pet-room" aria-hidden="true" style={{ ['--wall-a' as string]: wall[0], ['--wall-b' as string]: wall[1], ['--floor-a' as string]: floor[0], ['--floor-b' as string]: floor[1] }}>
      <div className={`pet-wall ${pattern}`} />
      <div className="pet-floor" />
      <div className="pet-skirt" />
      {windowAt !== undefined && (
        <div className={`pet-window ${night ? 'night' : ''}`} style={{ left: `${windowAt}%` }}>
          <span className="pet-window-sky"><ArtIcon id={night ? 'moon' : 'sun'} size={28} />{snowy && <span className="pet-window-snow">❄ ❄ ❄</span>}</span>
        </div>
      )}
    </div>
  );
}

function Living({ h }: { h: HouseState }) {
  const { t } = useApp();
  const P = t.house.props;
  return (
    <>
      <Backdrop {...paint(h, 'living', ['#fff0e2', '#ffe0d6'], ['#f3d6b0', '#e9c393'])} night={h.night} snowy={h.snowy} windowAt={39} />
      <Spots h={h} room="living" own={{
        wallL: <Prop x={0.13} b={66} w={17} ar={1} z={1}><ArtIcon id="frame" size="100%" /></Prop>,
        wallR: <Prop x={0.88} b={66} w={15} ar={1} z={1}><ArtIcon id="clock" size="100%" /></Prop>,
        rug: <Prop x={0.5} b={-3} w={70} ar={3.4} z={0} className="hp-rug"><Draw w={340} h={100}><ellipse cx={170} cy={50} rx={164} ry={44} fill="#e7dcff" stroke="#cdbbf5" strokeWidth={5} /><ellipse cx={170} cy={50} rx={122} ry={30} fill="none" stroke="#fff" strokeWidth={5} strokeDasharray="10 9" /></Draw></Prop>,
      }} />
      <Prop x={SPOTS.sofa.x} b={20} w={50} ar={220 / 120} act={() => h.act('sofa')} label={P.sofa}><Sofa /></Prop>
      <Prop x={0.62} b={25} w={15} ar={70 / 190} act={() => h.act('lamp')} label={P.lamp}><TallLamp on={h.lamp} /></Prop>
      <Prop x={0.87} b={23} w={25} ar={110 / 150} act={() => h.act('music')} label={P.music}><Gramophone on={h.music} /></Prop>
      {h.music && <span className="hs-notes" aria-hidden="true">{['♪', '♫', '♪'].map((n, i) => <i key={i} style={{ animationDelay: `${i * 0.7}s` }}>{n}</i>)}</span>}
      <Prop x={0.89} b={3} w={19} ar={90 / 80} z={3} act={() => h.act('book')} label={P.book}><BookTable /></Prop>
      {h.gift && <Prop x={0.12} b={2} w={19} ar={0.96} z={4} act={() => h.act('gift')} label={t.house.today.open} className="hp-gift"><GiftBox /></Prop>}
      {h.night && !h.lamp && <div className="pet-night" />}
    </>
  );
}

function Kitchen({ h }: { h: HouseState }) {
  const { t } = useApp();
  return (
    <>
      <Backdrop {...paint(h, 'kitchen', ['#e5f7f0', '#d2efe6'], ['#fff3dc', '#f8dfb8'])} night={h.night} snowy={h.snowy} windowAt={62} pattern="tiles" />
      <Spots h={h} room="kitchen" />
      <Prop x={0.16} b={24} w={30} ar={120 / 210} act={() => h.act('fridge')} label={t.house.props.fridge} className={h.fridge ? '' : 'hp-hint'}><Fridge open={h.fridge} /></Prop>
      <Prop x={0.68} b={24} w={58} ar={230 / 140} act={() => h.act('stove')} label={t.house.props.stove}><Counter /><i className="hs-steam" aria-hidden="true"><b /><b /><b /></i></Prop>
      <Prop x={0.88} b={2} w={21} ar={100 / 90} z={6} act={h.plate ? () => h.act('plate') : undefined} label={t.house.props.plate}><Plate>{h.plate}</Plate></Prop>
      {h.night && <div className="pet-night soft" />}
    </>
  );
}

function Bath({ h }: { h: HouseState }) {
  const { t } = useApp();
  return (
    <>
      <Backdrop {...paint(h, 'bath', ['#e2f2ff', '#cfe8fb'], ['#eafaf5', '#cfeee4'])} night={h.night} snowy={h.snowy} pattern="tiles" />
      <Spots h={h} room="bath" own={{
        wall: <Prop x={0.87} b={52} w={22} ar={1} z={1}><Draw w={100} h={100}><path d="M4 30 H96" stroke="#6b4a5a" strokeWidth={6} strokeLinecap="round" /><path d="M20 30 H76 V88 H20Z" fill="#ffc2d6" stroke="#6b4a5a" strokeWidth={3} strokeLinejoin="round" /><path d="M20 74 H76" stroke="#fff" strokeWidth={7} /></Draw></Prop>,
        corner: <Prop x={0.88} b={25} w={16} ar={1} z={1}><ArtIcon id="plantPot" size="100%" /></Prop>,
      }} />
      <Prop x={0.13} b={20} w={23} ar={90 / 210} act={() => h.act('mirror')} label={t.house.props.mirror}><SinkMirror /></Prop>
      <Prop x={0.55} b={70} w={34} ar={3} z={1}><Draw w={150} h={50}>{[[20, 28, 12], [52, 16, 8], [84, 30, 14], [122, 18, 10]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#fff" opacity={0.65} /><circle cx={x - r / 3} cy={y - r / 3} r={r / 4} fill="#fff" /></g>)}</Draw></Prop>
      <Prop x={SPOTS.tub.x} b={7} w={56} ar={200 / 90} act={() => h.act('tub')} label={t.house.props.tub}><TubBack /></Prop>
      <Prop x={SPOTS.tub.x} b={3} w={56} ar={200 / 90} z={7}><TubFront foam={h.foamTub} /></Prop>
      {h.night && <div className="pet-night soft" />}
    </>
  );
}

function Bed({ h }: { h: HouseState }) {
  const { t } = useApp();
  return (
    <>
      <PetRoom wall={h.room.wall} floor={h.room.floor} slots={h.room.slots} night={h.night} snowy={h.snowy} focus={h.here === 'bed' ? (h.focus as SlotId | null) : null} />
      <Prop x={SPOTS.bed.x} b={17} w={58} ar={220 / 150} act={() => h.act('bed')} label={t.house.props.bed}><BedBack /></Prop>
      <Prop x={0.72} b={25} w={18} ar={80 / 130} act={() => h.act('light')} label={t.house.props.light}><NightLamp on={!h.dark} /></Prop>
      <Prop x={SPOTS.bed.x} b={5} w={60} ar={220 / 96} z={7}><BedFront covered={h.covered} /></Prop>
      <div className={`hs-dark ${h.dark ? 'on' : ''}`} aria-hidden="true">{h.dark && Array.from({ length: 9 }, (_, i) => <i key={i} style={{ left: `${(i * 37 + 9) % 96}%`, top: `${(i * 23 + 6) % 58}%`, animationDelay: `${i * 0.4}s` }}>✦</i>)}</div>
    </>
  );
}

function Play({ h }: { h: HouseState }) {
  const { t } = useApp();
  return (
    <>
      <Backdrop {...paint(h, 'play', ['#efe6ff', '#e2d5fb'], ['#ffe3ec', '#ffd0de'])} night={h.night} snowy={h.snowy} pattern="stars" />
      <Spots h={h} room="play" own={{
        corner: <Prop x={0.1} b={25} w={18} ar={1} z={1}><ArtIcon id="toyBox" size="100%" /></Prop>,
      }} />
      <span className="hs-stars" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < h.stars ? 'on' : ''}><ArtIcon id="star" size={24} /></i>)}</span>
      <Prop x={0.86} b={23} w={29} ar={110 / 200} act={() => h.act('arcade')} label={t.house.props.arcade}><Arcade /></Prop>
      <Prop x={SPOTS.tramp.x} b={7} w={54} ar={2.5} act={() => h.act('tramp')} label={t.house.props.tramp}><TrampBack /></Prop>
      <Prop x={SPOTS.tramp.x} b={7} w={54} ar={2.5} z={6}><TrampFront /></Prop>
      {h.night && <div className="pet-night soft" />}
    </>
  );
}

function Garden({ h, swingRef }: { h: HouseState; swingRef: (el: HTMLElement | null) => void }) {
  const { t } = useApp();
  return (
    <>
      <div className={`hs-sky ${h.night ? 'night' : ''}`} aria-hidden="true">
        <span className="hs-sun"><ArtIcon id={h.night ? 'moon' : 'sun'} size={54} /></span>
        <span className="hs-cloud c1"><ArtIcon id="cloud" size={76} /></span>
        <span className="hs-cloud c2"><ArtIcon id="cloud" size={54} /></span>
        <svg className="hs-hills" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 60 C60 10 130 20 190 56 C250 10 340 10 400 52 V120 H0Z" fill="#c4efc9" /><path d="M0 84 C90 46 180 60 240 82 C300 56 360 62 400 78 V120 H0Z" fill="#aee5b9" /></svg>
        {h.snowy && <span className="hs-snow">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${(i * 31) % 100}%`, animationDelay: `${-(i * 0.7) % 6}s` }}>❄</i>)}</span>}
        {h.night && Array.from({ length: 8 }, (_, i) => <i key={i} className="hs-fly" style={{ left: `${(i * 29 + 8) % 94}%`, bottom: `${26 + (i * 17) % 34}%`, animationDelay: `${i * 0.5}s` }} />)}
      </div>
      <div className="hs-grass" aria-hidden="true" />
      <Spots h={h} room="garden" own={{ tree: <Prop x={0.08} b={27} w={30} ar={1} z={1}><ArtIcon id="treeSakura" size="100%" /></Prop>, bush: <Prop x={0.95} b={24} w={20} ar={1} z={1}><ArtIcon id="bush" size="100%" /></Prop> }} />
      <Prop x={0.36} b={26} w={26} ar={1} z={1}><ArtIcon id="fence" size="100%" /></Prop>
      <Prop x={SPOTS.swing.x} b={20} w={70} ar={200 / 220} act={() => h.act('swing')} label={t.house.props.swing}><SwingFrame /></Prop>
      <span className="hp hs-seat" ref={swingRef} aria-hidden="true"><Draw w={100} h={200}><path d="M26 0 V188 M74 0 V188" stroke="#6b4a5a" strokeWidth={4} /><rect x={8} y={184} width={84} height={14} rx={6} fill="#ff9fbe" stroke="#6b4a5a" strokeWidth={3} /></Draw></span>
      {h.pots.map((p, i) => (
        <Prop key={i} x={0.12 + i * 0.17} b={17} w={17} ar={80 / 120} z={3} act={() => h.act(`pot${i}`)} label={`${t.house.props.pot} ${i + 1}: ${t.house.potStage[p.stage]}`}>
          <PotArt stage={p.stage} thirsty={potReady(p)} />
          {potReady(p) && <i className="pot-drop" aria-hidden="true">💧</i>}
          {p.stage >= 3 && <i className="pot-drop" aria-hidden="true">✨</i>}
        </Prop>
      ))}
      <Prop x={0.87} b={1.5} w={25} ar={3} z={3} act={() => h.act('puddle')} label={t.house.props.puddle}><Puddle /></Prop>
    </>
  );
}

function Farm({ h }: { h: HouseState }) {
  const { t } = useApp();
  const F = t.house.farm;
  const home = h.farm.buddies;
  return (
    <>
      <div className={`hs-sky ${h.night ? 'night' : ''}`} aria-hidden="true">
        <span className="hs-sun"><ArtIcon id={h.night ? 'moon' : 'sun'} size={44} /></span>
        <span className="hs-cloud c1"><ArtIcon id="cloud" size={64} /></span>
        <svg className="hs-hills" viewBox="0 0 400 120" preserveAspectRatio="none"><path d="M0 60 C60 10 130 20 190 56 C250 10 340 10 400 52 V120 H0Z" fill="#c4efc9" /><path d="M0 84 C90 46 180 60 240 82 C300 56 360 62 400 78 V120 H0Z" fill="#aee5b9" /></svg>
        {h.snowy && <span className="hs-snow">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${(i * 31) % 100}%`, animationDelay: `${-(i * 0.7) % 6}s` }}>❄</i>)}</span>}
        {h.night && Array.from({ length: 7 }, (_, i) => <i key={i} className="hs-fly" style={{ left: `${(i * 29 + 8) % 94}%`, bottom: `${10 + (i * 17) % 50}%`, animationDelay: `${i * 0.5}s` }} />)}
      </div>
      <div className="hs-grass" aria-hidden="true" />
      <Spots h={h} room="farm" />
      {[0.05, 0.25, 0.45, 0.65].map((x) => <Prop key={x} x={x} b={54} w={22} ar={1} z={1}><ArtIcon id="fence" size="100%" /></Prop>)}
      <Prop x={0.85} b={51} w={28} ar={120 / 110} z={1} act={() => h.act('hutch')} label={F.hutch}><Hutch /></Prop>
      {h.farm.plots.map((p, i) => {
        const name = p.crop ? F.crops[p.crop] : F.emptyBed;
        return (
          <Prop key={i} x={BEDS[i].x} b={BEDS[i].b} w={20} ar={100 / 122} z={i < 3 ? 2 : 3} act={() => h.act(`bed${i}`)} className={`farm-bed ${ripe(p) ? 'ripe' : ''}`}
            label={`${F.bed} ${i + 1}: ${name}${p.crop ? `, ${ripe(p) ? F.isRipe : thirsty(p) ? F.isThirsty : F.isGrowing}` : ''}`}>
            <PlotArt plot={p} tug={h.tug.i === i ? h.tug.n : 0} />
            {thirsty(p) && !h.pour.includes(i) && <i className="pot-drop" aria-hidden="true">💧</i>}
            {ripe(p) && <i className="pot-drop" aria-hidden="true">✨</i>}
            {h.pour.includes(i) && <span className="farm-rain" aria-hidden="true">{Array.from({ length: 7 }, (_, k) => <b key={k} style={{ left: `${10 + k * 13}%`, animationDelay: `${(k * 0.17) % 0.5}s` }} />)}</span>}
          </Prop>
        );
      })}
      {h.guests.map((id) => (
        <Prop key={id} x={id === 'bunny' ? 0.77 : 0.93} b={47} w={15} ar={1.1} z={2} act={() => h.act(`guest:${id}`)} className="farm-guest" label={F.guestOf(F.kinds[id])}>
          <span key={h.nibble.id === id ? h.nibble.n : 0} className={h.nibble.id === id && h.nibble.n ? 'nibble' : ''}><BuddyArt id={id} /></span>
          <i className="farm-trust" aria-hidden="true">{Array.from({ length: TRUST }, (_, k) => <b key={k} className={k < h.farm.trust[id] ? 'on' : ''}>♥</b>)}</i>
        </Prop>
      ))}
      {(['bunny', 'snail'] as BuddyId[]).filter((id) => home[id] && h.farm.active !== id).map((id) => (
        <Prop key={`home-${id}`} x={id === 'bunny' ? 0.78 : 0.93} b={47} w={14} ar={1.1} z={2} act={() => h.act('hutch')} label={home[id]!.name}><BuddyArt id={id} acc={home[id]!.acc} /></Prop>
      ))}
    </>
  );
}

function Clinic({ h }: { h: HouseState }) {
  const { t } = useApp();
  const P = t.house.props;
  return (
    <>
      <Backdrop {...paint(h, 'clinic', ['#e9fbf5', '#d3f2e8'], ['#fff6f9', '#ffe3ec'])} night={h.night} snowy={h.snowy} windowAt={38} pattern="tiles" />
      <Spots h={h} room="clinic" />
      <Prop x={0.15} b={24} w={27} ar={110 / 190} act={() => h.act('cabinet')} label={P.cabinet}><Cabinet open={h.cabinet} /></Prop>
      <Prop x={0.72} b={53} w={18} ar={100 / 120} z={1} act={() => h.act('eyes')} label={P.eyes}><EyeChart /></Prop>
      <Prop x={0.91} b={23} w={15} ar={60 / 200} act={() => h.act('height')} label={P.height}><HeightChart level={h.level} /></Prop>
      <Prop x={SPOTS.exam.x} b={7} w={58} ar={2} act={() => h.act('exam')} label={P.exam}><ExamTable /></Prop>
      {h.night && <div className="pet-night soft" />}
    </>
  );
}

const VIEW: Record<RoomId, (p: { h: HouseState; swingRef: (el: HTMLElement | null) => void }) => ReactNode> = { living: Living, kitchen: Kitchen, bath: Bath, bed: Bed, play: Play, garden: Garden, farm: Farm, clinic: Clinic };

/** all rooms side by side; only the current one and its neighbours are drawn */
function HouseRooms({ h, current, swingRef }: { h: HouseState; current: number; swingRef: (el: HTMLElement | null) => void }) {
  return (
    <>
      {ROOMS.map((r, i) => {
        const V = VIEW[r.id];
        return <section key={r.id} className={`hs-room hs-${r.id}`} style={{ left: `${i * 100}%` }} inert={i !== current}>{Math.abs(i - current) <= 1 && <V h={h} swingRef={swingRef} />}</section>;
      })}
    </>
  );
}
export default memo(HouseRooms);
