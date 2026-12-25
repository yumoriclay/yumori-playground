/** Daily mailbox rules. Letters come in a fixed order, so a day away never loses one. */
export interface MailSave { /** local day of the last delivery */ day: number; /** letters delivered so far */ n: number; /** letter number → 0 read, 1 or 2 = the answer given */ read: Record<string, number> }
export const newMail = (): MailSave => ({ day: 0, n: 0, read: {} });
export const mailDay = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * 60000) / 86400000);
/** letters waiting at most; the rest simply come later */
export const MAIL_ROOM = 5;
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function unreadMail(m?: MailSave): number[] {
  const n = count(m?.n);
  const out: number[] = [];
  for (let i = Math.max(0, n - 200); i < n; i++) if (m?.read?.[i] === undefined) out.push(i);
  return out;
}
/** same object back when nothing changed */
export function deliver(m: MailSave | undefined, today = mailDay()): MailSave {
  const cur: MailSave = { day: count(m?.day), n: count(m?.n), read: m?.read && typeof m.read === 'object' ? m.read : {} };
  if (cur.day === today) return m ?? cur;
  // a clock set back brings nothing extra
  if (cur.day > today) return { ...cur, day: today };
  const add = cur.day === 0 ? 2 : Math.min(3, today - cur.day, Math.max(0, MAIL_ROOM - unreadMail(cur).length));
  return { ...cur, day: today, n: cur.n + add };
}
