/**
 * Greeting cards. There is no server: the whole card travels inside the link
 * (after the #, so it is never sent to the host). Everything read from a link
 * is checked again here, because anyone can write a link.
 */
import { loadJSON, saveJSON } from '../services/storage';
import { STAMP_LIST } from './stamps';
import type { Lang } from '../translations';

export interface CardSticker { id: string; x: number; y: number; s: number; r: number }
export interface Card { paper: string; art: string; stamp: string; to: string; msg: string; from: string; stickers: CardSticker[] }

export const W = 360;
export const H = 480;
export const MAX_MSG = 200;
export const MAX_NAME = 20;
export const MAX_STICKERS = 8;

export interface Paper { id: string; bg: [string, string]; env: [string, string]; seal: string; dark?: boolean }
export const PAPERS: Paper[] = [
  { id: 'rose', bg: ['#ffe3ec', '#ffd0df'], env: ['#ffd3e1', '#ffbdd2'], seal: '#e8567f' },
  { id: 'gingham', bg: ['#e9fbf1', '#d3f3e2'], env: ['#d3f3e2', '#b9e8d0'], seal: '#4fae85' },
  { id: 'sky', bg: ['#d8efff', '#fdf3ff'], env: ['#d5ebff', '#bcdcf8'], seal: '#5b93cf' },
  { id: 'lavender', bg: ['#efe6ff', '#dfd0fb'], env: ['#e6dafd', '#d2c1f6'], seal: '#8a68cf' },
  { id: 'berry', bg: ['#fffaf0', '#fff0dd'], env: ['#fff1dc', '#ffe0ba'], seal: '#e25a6d' },
  { id: 'party', bg: ['#fff6cf', '#ffe9f1'], env: ['#fff0b8', '#ffe08a'], seal: '#f0924a' },
  { id: 'sakura', bg: ['#fff3f7', '#ffe2ec'], env: ['#ffe6ef', '#ffcfdf'], seal: '#d9698f' },
  { id: 'night', bg: ['#4a437f', '#8a76cc'], env: ['#6b60a8', '#574c92'], seal: '#f2c14e', dark: true },
];
export const paperOf = (id: string) => PAPERS.find((p) => p.id === id) ?? PAPERS[0];

/** "y:" ones are Yumori itself, with that expression */
export const PICTURES = ['y:happy', 'y:love', 'y:sparkle', 'y:shy', 'y:cozy', 'y:laugh', 'cake', 'strawberry', 'flower', 'rainbow', 'teacup', 'starJar', 'bear', 'bunny', 'moon', 'mushroomHouse'];
export const STAMPS = STAMP_LIST.map((s) => s.id);
export const CARD_STICKERS = ['heart', 'star', 'flower', 'daisy', 'butterfly', 'ribbon', 'sparkle', 'cloud', 'strawberry', 'cookie', 'cupcake', 'balloon', 'mushroom', 'snail', 'clover', 'musicNote', 'rainbow', 'crown'];

export const newCard = (): Card => ({ paper: 'rose', art: 'y:happy', stamp: 'mushroom', to: '', msg: '', from: '', stickers: [] });

const LINK = /(?:https?:\/\/|www\.)\S*|\b(?:[a-z0-9-]+\.)+(?:com|net|org|id|io|me|ly|gg|link|xyz|info|site|online|shop|store|app|co|biz|top|click|dev|page|vip|live|cc|tk)\b(?:\/\S*)?/gi;
export const hasLink = (s: string) => s.search(LINK) >= 0;
/** no web addresses and no invisible or direction-changing characters */
const clean = (v: unknown, max: number, lines = false) => {
  if (typeof v !== 'string') return '';
  let s = v.slice(0, 2000).replace(/\r\n?/g, '\n').replace(LINK, '');
  // eslint-disable-next-line no-control-regex
  s = s.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '');
  s = lines ? s.replace(/\n{3,}/g, '\n\n').split('\n').slice(0, 6).join('\n') : s.replace(/\n/g, ' ');
  return Array.from(s).slice(0, max).join('').trim();
};
const num = (v: unknown, a: number, b: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d);
const oneOf = (v: unknown, list: string[]) => (list.includes(v as string) ? (v as string) : list[0]);

export function fixCard(raw: unknown): Card {
  const c = (raw && typeof raw === 'object' ? raw : {}) as Partial<Card>;
  return {
    paper: oneOf(c.paper, PAPERS.map((p) => p.id)),
    art: oneOf(c.art, PICTURES),
    stamp: oneOf(c.stamp, STAMPS),
    to: clean(c.to, MAX_NAME),
    msg: clean(c.msg, MAX_MSG, true),
    from: clean(c.from, MAX_NAME),
    stickers: (Array.isArray(c.stickers) ? c.stickers : []).filter((s) => s && CARD_STICKERS.includes(s.id)).slice(0, MAX_STICKERS)
      .map((s) => ({ id: s.id, x: Math.round(num(s.x, 10, W - 10, 180)), y: Math.round(num(s.y, 10, H - 10, 240)), s: Math.round(num(s.s, 0.6, 2, 1) * 100) / 100, r: Math.round(num(s.r, -360, 360, 0)) })),
  };
}

// "." and "-" instead of "/" and "+": chat apps keep those inside a link
export function encodeCard(card: Card): string {
  const c = fixCard(card);
  const json = JSON.stringify([1, c.paper, c.art, c.stamp, c.to, c.msg, c.from, c.stickers.map((s) => [s.id, s.x, s.y, s.s, s.r])]);
  let bin = '';
  new TextEncoder().encode(json).forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '.').replace(/=+$/, '');
}
export function decodeCard(code: string | null): Card | null {
  if (!code || code.length > 6000) return null;
  try {
    const bin = atob(code.replace(/-/g, '+').replace(/\./g, '/'));
    const a = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0))));
    if (!Array.isArray(a) || a[0] !== 1) return null;
    const c = fixCard({ paper: a[1], art: a[2], stamp: a[3], to: a[4], msg: a[5], from: a[6], stickers: Array.isArray(a[7]) ? a[7].map((s: unknown[]) => Array.isArray(s) && ({ id: s[0], x: s[1], y: s[2], s: s[3], r: s[4] })) : [] });
    return c.msg ? c : null;
  } catch {
    return null;
  }
}
export const cardRoute = (code: string, lang: Lang) => `/card?c=${code}&l=${lang}`;
/** card.html only adds the picture chat apps show, then opens the app */
export const cardLink = (code: string, lang: Lang) => `${new URL('card.html', window.location.href.split('#')[0]).href}#${cardRoute(code, lang)}`;

// ---------- on this device ----------
export interface Kept { code: string; at: number }
export interface CardBox { sent: Kept[]; got: Kept[] }
const list = (v: unknown): Kept[] => (Array.isArray(v) ? v.filter((k) => k && typeof k.code === 'string' && decodeCard(k.code)).slice(0, 40) : []);
export const loadBox = (): CardBox => { const b = loadJSON<Partial<CardBox> | null>('cards', null); return { sent: list(b?.sent), got: list(b?.got) }; };
export function keepCard(kind: keyof CardBox, code: string): boolean {
  const b = loadBox();
  if (b[kind].some((k) => k.code === code)) return false;
  b[kind] = [{ code, at: Date.now() }, ...b[kind]].slice(0, 40);
  return saveJSON('cards', b);
}
export function dropCard(kind: keyof CardBox, code: string) {
  const b = loadBox();
  b[kind] = b[kind].filter((k) => k.code !== code);
  saveJSON('cards', b);
  return b;
}
export const loadDraft = () => fixCard(loadJSON<unknown>('card-draft', null));
export const saveDraft = (c: Card) => saveJSON('card-draft', c);
/** words that a reply or one of Yumori's letters replaced; the studio offers them back */
export const stash = { msg: '' };
export function startCard(p: Partial<Card>, fresh = false) {
  const old = loadDraft();
  if ((fresh || p.msg !== undefined) && old.msg && old.msg !== p.msg) stash.msg = old.msg;
  saveDraft({ ...(fresh ? newCard() : old), ...p });
}

// ---------- text fitting ----------
let ctx: CanvasRenderingContext2D | null = null;
const FONT = "Fredoka, Nunito, 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
export const cardFont = (size: number, weight = 500) => `${weight} ${size}px ${FONT}`;
function wrap(text: string, size: number, width: number) {
  ctx ??= document.createElement('canvas').getContext('2d');
  if (!ctx) return text.split('\n');
  ctx.font = cardFont(size);
  const fits = (s: string) => ctx!.measureText(s).width <= width;
  const out: string[] = [];
  text.split('\n').forEach((para) => {
    let line = '';
    para.split(/\s+/).forEach((word) => {
      const next = line ? `${line} ${word}` : word;
      if (fits(next)) { line = next; return; }
      if (line) out.push(line);
      line = '';
      Array.from(word).forEach((ch) => { if (!fits(line + ch)) { out.push(line); line = ''; } line += ch; });
    });
    out.push(line);
  });
  return out;
}
export interface TextRun { text: string; x: number; y: number; size: number; anchor: 'start' | 'middle' | 'end'; soft?: boolean }
/** every line of writing on the card, so screen and saved picture match */
export function cardText(c: Card, label: { to: string; hint: string }): TextRun[] {
  const top = 228;
  const room = 172;
  const msg = c.msg || label.hint;
  let size = 26;
  let lines = wrap(msg, size, 288);
  while (size > 13 && lines.length * size * 1.3 > room) { size -= 1.5; lines = wrap(msg, size, 288); }
  const lh = size * 1.3;
  const y0 = top + (room - lines.length * lh) / 2 + size * 0.95;
  const runs: TextRun[] = lines.map((text, i) => ({ text, x: 180, y: y0 + i * lh, size, anchor: 'middle', soft: !c.msg }));
  // a long name gets smaller letters instead of leaving the card
  const fit = (text: string, max: number) => { ctx!.font = cardFont(20); return Math.min(20, (20 * max) / Math.max(1, ctx!.measureText(text).width)); };
  const to = `${label.to} ${c.to},`;
  const from = `♥ ${c.from}`;
  if (c.to) runs.push({ text: to, x: 36, y: 62, size: ctx ? fit(to, 205) : 14, anchor: 'start' });
  if (c.from) runs.push({ text: from, x: 324, y: 438, size: ctx ? fit(from, 284) : 14, anchor: 'end' });
  return runs;
}
