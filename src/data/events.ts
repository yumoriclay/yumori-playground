/**
 * Seasonal events. While an event is running, the world is decorated, a
 * banner appears on Home, and every star the player earns counts towards the
 * event goal. Reaching the goal unlocks the event's pack (data/specials.ts)
 * for good. Dates use the phone's local time.
 *
 * Recurring events give MM-DD ranges (a range may cross New Year).
 * Ramadan & Lebaran follow the lunar calendar, so it lists fixed windows
 * (approximate dates, from a day before Ramadan to a few days after Idul Fitri).
 */
export interface EventDef {
  id: string;
  pack: string;
  /** stars to collect during the event */
  goal: number;
  /** home decoration particles */
  deco: 'snow' | 'lantern' | 'petal' | 'confetti';
  recurring?: { from: string; to: string };
  windows?: [string, string][];
}

export const EVENTS: EventDef[] = [
  { id: 'winter', pack: 'winter', goal: 30, deco: 'snow', recurring: { from: '12-01', to: '01-06' } },
  { id: 'ramadan', pack: 'ramadan', goal: 30, deco: 'lantern', windows: [['2027-02-06', '2027-03-14'], ['2028-01-26', '2028-03-02'], ['2029-01-14', '2029-02-19'], ['2030-01-03', '2030-02-08']] },
  { id: 'hanami', pack: 'hanami', goal: 30, deco: 'petal', recurring: { from: '03-20', to: '04-15' } },
  { id: 'merdeka', pack: 'merdeka', goal: 30, deco: 'confetti', recurring: { from: '08-01', to: '08-31' } },
];

export interface ActiveEvent {
  def: EventDef;
  /** unique per run, e.g. winter-2026 — progress is kept per run */
  instance: string;
  start: Date;
  /** last day (inclusive) */
  end: Date;
}

const day = (y: number, mmdd: string) => {
  const [m, d] = mmdd.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

/** the runs of an event that contain `now` */
function runsOf(def: EventDef, now: Date): ActiveEvent[] {
  const out: ActiveEvent[] = [];
  if (def.recurring) {
    // check the run that started this year and the one that started last year (for ranges crossing New Year)
    for (const y of [now.getFullYear() - 1, now.getFullYear()]) {
      const start = day(y, def.recurring.from);
      let end = day(y, def.recurring.to);
      if (end < start) end = day(y + 1, def.recurring.to);
      if (now >= start && now <= endOfDay(end)) out.push({ def, instance: `${def.id}-${y}`, start, end });
    }
  }
  def.windows?.forEach(([a, b]) => {
    const start = parse(a);
    const end = parse(b);
    if (now >= start && now <= endOfDay(end)) out.push({ def, instance: `${def.id}-${start.getFullYear()}`, start, end });
  });
  return out;
}

export function activeEvents(now = new Date()): ActiveEvent[] {
  return EVENTS.flatMap((e) => runsOf(e, now));
}

export const eventOfPack = (packId: string) => EVENTS.find((e) => e.pack === packId);

/** whole days left including today */
export const daysLeft = (ev: ActiveEvent, now = new Date()) => Math.max(1, Math.ceil((endOfDay(ev.end).getTime() - now.getTime()) / 86400000));

