/**
 * The player's own writing: gratitude notes and letters to themselves.
 * It lives only on this device, apart from the game progress.
 */
import { useSyncExternalStore } from 'react';
import { loadJSON, saveJSON } from '../services/storage';
import { mailDay } from './mail';

export interface Note { id: string; t: number; text: string; c: number; /** which jar */ j: number }
export interface Later { id: string; t: number; /** local day it may be opened */ open: number; days: number; text: string; read?: boolean }
export interface Notes { notes: Note[]; jar: number; later: Later[] }
export const JAR_SIZE = 20;
export const PER_DAY = 3;
export const MAX_NOTE = 140;
export const MAX_LATER = 600;
export const LATER_ROOM = 12;
export const WAITS = [7, 30, 100];
const KEY = 'notes';

const n0 = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
const text = (v: unknown, max: number) => (typeof v === 'string' ? Array.from(v).slice(0, max).join('') : '');
function read(): Notes {
  const s = loadJSON<Partial<Notes> | null>(KEY, null);
  const arr = <T,>(v: unknown) => (Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object') as T[]) : []);
  return {
    notes: arr<Note>(s?.notes).map((x, i) => ({ id: String(x.id ?? i), t: n0(x.t), text: text(x.text, MAX_NOTE), c: n0(x.c) % 5, j: n0(x.j) })).filter((x) => x.text),
    jar: n0(s?.jar),
    later: arr<Later>(s?.later).map((x, i) => ({ id: String(x.id ?? i), t: n0(x.t), open: n0(x.open), days: n0(x.days), text: text(x.text, MAX_LATER), read: !!x.read })).filter((x) => x.text),
  };
}
let cache: Notes | null = null;
const subs = new Set<() => void>();
const tell = () => { cache = null; subs.forEach((f) => f()); };
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (!e.key || e.key.endsWith(`:${KEY}`)) tell(); });
const snap = () => (cache ??= read());
export const useNotes = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, snap);
/** always starts from what is stored, so two open tabs never overwrite each other; false = could not be saved */
function change(f: (n: Notes) => Notes): boolean {
  const ok = saveJSON(KEY, f(read()));
  tell();
  return ok;
}
export const clearNotes = tell;
/** ask the browser not to clear this site's storage; it may say no */
const keepSafe = () => { try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* not supported */ } };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** months counted from year 0, in the phone's own time */
export const monthOf = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); };
const inside = (n: Notes, j: number) => n.notes.filter((x) => x.j === j);
/** Every month has its own jar. A full one waits to be opened first; an older one simply moves to the shelf. */
export function currentJar(n: Notes): number {
  const now = inside(n, n.jar);
  return now.length && now.length < JAR_SIZE && monthOf(now[0].t) < monthOf() ? n.jar + 1 : n.jar;
}
export const inJar = (n: Notes, j = currentJar(n)) => inside(n, j);
export interface Shelved { j: number; month: number; /** second, third… jar of the same month */ nth: number; notes: Note[] }
/** all jars with something in them, oldest first */
export function allJars(n: Notes): Shelved[] {
  const seen: Record<number, number> = {};
  return [...new Set(n.notes.map((x) => x.j))].sort((a, b) => a - b).map((j) => {
    const notes = inside(n, j);
    const month = monthOf(notes[0].t);
    seen[month] = (seen[month] ?? 0) + 1;
    return { j, month, nth: seen[month], notes };
  });
}
export const todayCount = (n: Notes) => n.notes.filter((x) => mailDay(x.t) === mailDay()).length;
export function addNote(words: string) {
  keepSafe();
  return change((n) => (inJar(n).length >= JAR_SIZE ? n : { ...n, jar: currentJar(n), notes: [...n.notes, { id: newId(), t: Date.now(), text: words, c: Math.floor(Math.random() * 5), j: currentJar(n) }] }));
}
export const dropNote = (id: string) => change((n) => ({ ...n, notes: n.notes.filter((x) => x.id !== id) }));
export const nextJar = () => change((n) => (inJar(n).length >= JAR_SIZE ? { ...n, jar: n.jar + 1 } : n));

export const isReady = (l: Later) => mailDay() >= l.open;
export const waiting = (n: Notes) => n.later.filter((l) => !l.read && isReady(l));
export function addLater(words: string, days: number) {
  keepSafe();
  return change((n) => ({ ...n, later: [...n.later, { id: newId(), t: Date.now(), open: mailDay() + days, days, text: words }] }));
}
export const readLater = (id: string) => change((n) => ({ ...n, later: n.later.map((l) => (l.id === id && isReady(l) ? { ...l, read: true } : l)) }));
export const dropLater = (id: string) => change((n) => ({ ...n, later: n.later.filter((l) => l.id !== id) }));
