/**
 * Keeps installed copies up to date. Phones like to wake an old page from
 * memory, so on every open the app compares its own build with the one online,
 * says when a new one is on its way, and never reloads in the middle of a game.
 */
import { useSyncExternalStore } from 'react';

declare const __BUILD__: string;
export const BUILD = __BUILD__;
export type UpdateState = 'idle' | 'checking' | 'loading' | 'ready' | 'latest' | 'offline';

let state: UpdateState = 'idle';
let next = '';
let reg: ServiceWorkerRegistration | undefined;
let busy = false;
const subs = new Set<() => void>();
const set = (s: UpdateState) => { if (s !== state) { state = s; subs.forEach((f) => f()); } };
export const useUpdate = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => state);

const route = () => location.hash.replace(/^#/, '').split('?')[0] || '/';
const calm = () => ['/', '/explore', '/collection', '/about'].includes(route()) || route().startsWith('/game/');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const memo = { get: () => { try { return sessionStorage.getItem('yp-reloaded'); } catch { return null; } }, set: (v: string) => { try { sessionStorage.setItem('yp-reloaded', v); } catch { /* private mode */ } } };

async function online(): Promise<string | null> {
  try { const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' }); return r.ok ? String((await r.json()).v) : null; } catch { return null; }
}

/** true once the downloaded version is the one in charge */
async function installed(ms: number) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (reg && !reg.installing && !reg.waiting && reg.active) { const page = await caches.match('./index.html', { ignoreSearch: true }).then((r) => r?.text()).catch(() => ''); if (page?.includes(`content="${next}"`)) return true; }
    await wait(500);
  }
  return false;
}

/** Progress lives in localStorage, which none of this touches. */
export async function applyUpdate() {
  if (state !== 'ready') { set('loading'); if (reg) { await reg.update().catch(() => {}); } if (!(await installed(20000))) await freshCopy(); }
  memo.set(next); location.reload();
}
/** last resort: drop only the stored app files, so the next load comes from the web */
async function freshCopy() {
  if (!(await online())) { set('offline'); throw new Error('offline'); }
  for (const k of await caches.keys()) await caches.delete(k); await reg?.unregister();
}

export async function checkUpdate() {
  if (busy) return; busy = true;
  try {
    if (state !== 'ready') set('checking');
    const v = await online(); if (!v) { if (state !== 'ready') set('offline'); return; }
    if (v === BUILD) { set('latest'); return; }
    if (state === 'ready' && v === next) { settle(); return; }
    next = v; set('loading'); await reg?.update().catch(() => {});
    if (await installed(90000)) { set('ready'); settle(); }
  } finally { busy = false; }
}
/** swap straight away on a quiet page (once per version), otherwise wait for the next page change */
function settle() { if (calm() && memo.get() !== next) { memo.set(next); location.reload(); } }

export function startUpdater() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' }).then((r) => { reg = r; }).catch(() => {}).finally(() => { void checkUpdate(); });
  let last = Date.now(); const wake = () => { if (!document.hidden && Date.now() - last > 4000) { last = Date.now(); void checkUpdate(); } };
  document.addEventListener('visibilitychange', wake); window.addEventListener('focus', wake); window.addEventListener('pageshow', wake); window.addEventListener('online', wake); window.setInterval(wake, 15 * 60 * 1000);
  window.addEventListener('hashchange', () => { if (state === 'ready' && memo.get() !== next) { memo.set(next); location.reload(); } });
}
