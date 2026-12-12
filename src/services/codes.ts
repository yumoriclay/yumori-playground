/**
 * Secret packaging codes.
 *
 * The repository is public, so real codes are never stored in it. The app only
 * holds a fingerprint of each code (the first 16 hex characters of
 * SHA-256("yumori-clay:" + CODE)), mapped to the pack it unlocks. Codes are
 * created with `npm run codes` (scripts/make-codes.mjs), which writes the real
 * codes to the git-ignored private-codes/ folder for printing.
 *
 * Everything works offline. Limitation: without a server, a code cannot be
 * marked "used" for everyone, so one code works once per phone; if someone
 * shares a code online, others can use it too.
 */

/** 31 characters with no look-alikes (no 0/O, 1/I/L) */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 12;
const SALT = 'yumori-clay:';

/** uppercase and drop spaces/dashes */
export function normalizeCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** XXXX-XXXX-XXXX while typing */
export function formatCode(raw: string) {
  const c = raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);
  return c.match(/.{1,4}/g)?.join('-') ?? '';
}

export const looksComplete = (raw: string) => normalizeCode(raw).length === CODE_LENGTH;

export async function fingerprint(code: string) {
  const data = new TextEncoder().encode(SALT + code);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
}

/** the pack a code unlocks, or null if it is not a real code */
export async function lookupCode(raw: string): Promise<{ fp: string; pack: string } | null> {
  const code = normalizeCode(raw);
  if (code.length !== CODE_LENGTH || [...code].some((c) => !CODE_ALPHABET.includes(c))) return null;
  const fp = await fingerprint(code);
  // the fingerprint list is only downloaded when someone opens the code page
  const { CODE_HASHES } = await import('../data/codeHashes');
  const pack = CODE_HASHES[fp];
  return pack ? { fp, pack } : null;
}
