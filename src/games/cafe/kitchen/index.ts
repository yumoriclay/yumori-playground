import { Spread, Stack } from './layer';
import { Laminate, Roll, RollUp } from './dough';
/** Every cooking gesture the café knows, described as plain data in the recipes. */
import { Wrap } from './wrap';
import type { Host, Scene } from './scene';
import { Add, Crack, Knead, Mix, Stamp, Whip, type MixOpt, type FreeAdd } from './prep';
import { Slice, type SliceWhat } from './slice';
import { Bake, Crepe, Fry, Stove, Torch, type BakeItem } from './heat';
import { Espresso, Fill, Ice, LatteArt, Shake, SteamMilk, type Art, type Layer, type Vessel } from './drink';
import { Dip, Dust, Pipe, type PipeShape } from './finish';
import { Garnish, type Backdrop } from './garnish';
import { DollopTop, Frost, type DollopOpt, type FrostOpt } from './frost';
import { Sauce, Sprinkle, type SauceOpt, type SprinkleOpt } from './drizzle';
import { IceBar, PickGlass, PourBase, StirGlass, Syrup, TopGlass, type BaseOpt, type Glass, type SyrupOpt, type TopOpt } from './bar';
import { FillRice, GrillRice, NoriWrap, PressRice, ScoopRice, Sesame, type Oni } from './onigiri';
import type { TopKind } from './draw';

/** say: which short instruction to show (defaults to the gesture's own) */
type S<K extends string, O = object> = { k: K; say?: string } & O;
export type KStep =
  | S<'add', { items: string[]; base?: string; free?: FreeAdd }>
  | S<'crack', { n: number; base?: string; sep?: boolean }>
  | S<'mix', MixOpt>
  | S<'whip', { color: string; from?: string; eggs?: number }>
  | S<'knead', { color: string; need?: number }>
  | S<'roll', { color: string }>
  | S<'stamp', { color: string; n: number; shape: 'round' | 'ring' | 'heart' }>
  | S<'slice', { what: SliceWhat; n: number; color?: string; inner?: string }>
  | S<'bake', { item: BakeItem; n: number; temp: number; raw: string; gold: string; free?: (d: number) => void }>
  | S<'stove', { from: string; to: string; kind?: 'bubbles' | 'pearls' | 'dough' | 'chunks'; pieces?: string; tool?: 'spoon' | 'spatula' | 'whisk'; need?: number }>
  | S<'crepe', { n: number; color: string; thick?: boolean; gold?: string }>
  | S<'fry', { n: number; kind: 'donut' | 'toast' | 'fish'; raw: string; gold: string; oil?: boolean }>
  | S<'torch', { on: 'ramekin' | 'tart'; color: string; sugar?: string }>
  | S<'fill', { vessel: Vessel; layers: Layer[]; ice?: number; foam?: string; pearls?: boolean; start?: { c: string; to: number } }>
  | S<'espresso'>
  | S<'steam'>
  | S<'latte', { art: Art; base?: string; ink?: string }>
  | S<'ice', { n: number; color?: string; level?: number; pearls?: boolean }>
  | S<'shake', { color: string; ice?: boolean }>
  | S<'pipe', { shape: PipeShape; color: string; n?: number; on?: TopKind; base?: string; base2?: string }>
  | S<'spread', { color: string; base: string; on: TopKind; grain?: string }>
  | S<'stack', { n: number; colors: string[]; kind: 'crepe' | 'macaron' | 'puff' | 'dorayaki' }>
  | S<'dip', { n: number; color: string; raw: string; kind: 'finger' | 'donut' | 'eclair' }>
  | S<'dust', { color: string; on: TopKind; base: string; base2?: string; deco?: { id?: string; cream?: string; n: number } }>
  | S<'garnish', { items: string[]; on: TopKind; base: string; base2?: string; need?: number; cream?: string; back?: Backdrop }>
  | S<'frost', FrostOpt>
  | S<'dollop', DollopOpt>
  | S<'sauce', SauceOpt>
  | S<'sprinkle', SprinkleOpt>
  | S<'glass', { glass: Glass; names: Record<string, string> }>
  | S<'pourBase', BaseOpt>
  | S<'syrup', SyrupOpt>
  | S<'iceBar', { glass: Glass; want: number }>
  | S<'stirGlass', { glass: Glass }>
  | S<'topGlass', TopOpt>
  | S<'scoopRice' | 'pressRice' | 'grillRice' | 'nori' | 'sesame', { oni: Oni }>
  | S<'fillRice', { oni: Oni; kinds: [string, string][] }>
  | S<'laminate', { color: string }>
  | S<'rollup', { color: string; inner: string; kind: 'sheet' | 'triangle'; n?: number; dots?: string }>
  | S<'wrap', { color: string; fill: string[] }>;

export function makeScene(s: KStep, h: Host): Scene {
  switch (s.k) {
    case 'add': return new Add(h, s);
    case 'crack': return new Crack(h, s);
    case 'mix': return new Mix(h, s);
    case 'whip': return new Whip(h, s);
    case 'knead': return new Knead(h, s);
    case 'roll': return new Roll(h, s);
    case 'stamp': return new Stamp(h, s);
    case 'slice': return new Slice(h, s);
    case 'bake': return new Bake(h, s);
    case 'stove': return new Stove(h, s);
    case 'crepe': return new Crepe(h, s);
    case 'fry': return new Fry(h, s);
    case 'torch': return new Torch(h, s);
    case 'fill': return new Fill(h, s);
    case 'espresso': return new Espresso(h);
    case 'steam': return new SteamMilk(h);
    case 'latte': return new LatteArt(h, s);
    case 'ice': return new Ice(h, s);
    case 'shake': return new Shake(h, s);
    case 'pipe': return new Pipe(h, s);
    case 'spread': return new Spread(h, s);
    case 'stack': return new Stack(h, s);
    case 'dip': return new Dip(h, s);
    case 'dust': return new Dust(h, s);
    case 'garnish': return new Garnish(h, s);
    case 'frost': return new Frost(h, s);
    case 'dollop': return new DollopTop(h, s);
    case 'sauce': return new Sauce(h, s);
    case 'sprinkle': return new Sprinkle(h, s);
    case 'glass': return new PickGlass(h, s);
    case 'pourBase': return new PourBase(h, s);
    case 'syrup': return new Syrup(h, s);
    case 'iceBar': return new IceBar(h, s);
    case 'stirGlass': return new StirGlass(h, s);
    case 'topGlass': return new TopGlass(h, s);
    case 'scoopRice': return new ScoopRice(h, s);
    case 'fillRice': return new FillRice(h, s);
    case 'pressRice': return new PressRice(h, s);
    case 'grillRice': return new GrillRice(h, s);
    case 'nori': return new NoriWrap(h, s);
    case 'sesame': return new Sesame(h, s);
    case 'laminate': return new Laminate(h, s);
    case 'rollup': return new RollUp(h, s);
    case 'wrap': return new Wrap(h, s);
  }
}

/** the illustrations a step paints */
export function spritesOf(s: KStep): string[] {
  const out: string[] = [];
  if (s.k === 'add') out.push(...s.items);
  if (s.k === 'garnish' && s.items.includes('sprinkles')) out.push('sprinkles');
  if (s.k === 'crack') out.push('egg');
  if (s.k === 'mix' && s.chunks) out.push(s.chunks);
  if (s.k === 'stove' && s.pieces) out.push(s.pieces);
  if (s.k === 'fill') s.layers.forEach((l) => l.id && !l.id.includes(':') && out.push(l.id));
  if (s.k === 'rollup' && s.dots) out.push(s.dots);
  if (s.k === 'wrap') out.push(...s.fill);
  if (s.k === 'pourBase' || s.k === 'syrup') out.push(...s.kinds.map((k) => k[0]));
  const r = out.map((i) => 'ing:' + i);
  if (s.k === 'shake') r.push('art:yumoriMini');
  if (s.k === 'topGlass') s.items.forEach(([i]) => i !== 'tapioca' && [0, 1].forEach((v) => r.push(`top:${i}:${v}${i === 'cream' ? ':#fffaf2' : ''}`)));
  if (s.k === 'dust' && s.deco?.id) for (let v = 0; v < 3; v++) r.push(`top:${s.deco.id}:${v}`);
  if (s.k === 'frost' || s.k === 'dollop') s.creams.forEach(([, c]) => { for (let v = 0; v < (s.k === 'frost' ? 3 : 1); v++) r.push(`top:cream:${v}:${c}:n`); });
  if (s.k === 'garnish') s.items.forEach((i) => { for (let v = 0; v < 3; v++) r.push(`top:${i}:${v}${i === 'cream' ? ':' + (s.back?.soft ?? s.cream ?? '#fffaf2') : ''}`); });
  return [...new Set(r)];
}
