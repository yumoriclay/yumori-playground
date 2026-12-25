import type { ToolId } from './house';

/**
 * The little clinic. Only small, funny problems live here. Nothing ever gets
 * worse, nothing blocks other play, and each one also goes away by itself.
 */
export type AilId = 'cold' | 'tummy' | 'bump' | 'tooth';
export type CaseId = AilId | 'check';

export interface ClinicSave {
  ail: AilId | null;
  /** when the current problem started */
  at: number;
  /** how many treatment steps are done for the current case */
  step: number;
  /** when the last problem ended, so a new one never follows at once */
  last: number;
  /** day of the last finished check-up */
  day: string;
  /** kinds of problems treated so far */
  cured: AilId[];
  /** a pretty plaster on the cap, for a while */
  plaster: { kind: number; at: number } | null;
}
export const newClinic = (): ClinicSave => ({ ail: null, at: 0, step: 0, last: 0, day: '', cured: [], plaster: null });

/** the treatment, in order */
export const STEPS: Record<CaseId, ToolId[]> = {
  check: ['thermo', 'stetho', 'torch'],
  cold: ['thermo', 'cotton', 'syrup'],
  tummy: ['stetho', 'pad'],
  bump: ['cotton', 'plaster'],
  tooth: ['torch', 'brush'],
};
export const trayFor = (c: CaseId | null): ToolId[] =>
  c === 'tooth' ? ['thermo', 'stetho', 'torch', 'brush', 'syrup', 'plaster'] : ['thermo', 'stetho', 'torch', 'cotton', 'pad', 'syrup', 'plaster'];

const MIN = 60000;
/** it passes by itself after a while, also while the game is closed */
export const PASSES = 45 * MIN;
export const COOLDOWN = 10 * MIN;
export const PLASTER_STAYS = 12 * 60 * MIN;
export const PLASTERS = 4;

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export const canCatch = (c: ClinicSave, now = Date.now()) => !c.ail && now - c.last > COOLDOWN;
/** what is there to do: a problem, today's check-up, or nothing */
export const caseOf = (c: ClinicSave): CaseId | null => c.ail ?? (c.day === dayKey() ? null : 'check');

/** where on Yumori (200 × 220 drawing) each tool belongs, and how it works */
export const BUMP_AT: [number, number] = [62, 70];
export function targetOf(id: ToolId, c: CaseId | null): { x: number; y: number; r: number; how: 'hold' | 'rub'; speed: number } {
  switch (id) {
    case 'thermo': return { x: 100, y: 164, r: 46, how: 'hold', speed: 44 };
    case 'torch': return { x: 100, y: 164, r: 50, how: 'hold', speed: 52 };
    case 'stetho': return { x: 100, y: 182, r: 46, how: 'hold', speed: 40 };
    case 'syrup': return { x: 100, y: 166, r: 42, how: 'hold', speed: 110 };
    case 'pad': return { x: 100, y: 184, r: 52, how: 'rub', speed: 0.5 };
    case 'plaster': return { x: BUMP_AT[0], y: BUMP_AT[1], r: 40, how: 'hold', speed: 170 };
    default: return c === 'bump' ? { x: BUMP_AT[0], y: BUMP_AT[1], r: 46, how: 'rub', speed: 0.55 } : { x: 100, y: 160, r: 46, how: 'rub', speed: 0.55 };
  }
}

export function fixClinic(c: ClinicSave, now = Date.now()): ClinicSave {
  const base = newClinic();
  const ok = c && typeof c === 'object' ? { ...base, ...c } : base;
  if (ok.ail && !(ok.ail in STEPS)) ok.ail = null;
  if (!Number.isInteger(ok.step) || ok.step < 0) ok.step = 0;
  if (!Array.isArray(ok.cured)) ok.cured = [];
  if (!Number.isFinite(ok.last)) ok.last = 0;
  if (ok.ail && !(now - ok.at < PASSES)) return { ...ok, ail: null, step: 0, last: now };
  if (ok.ail && ok.step >= STEPS[ok.ail].length) ok.step = 0;
  if (ok.plaster && !(now - ok.plaster.at < PLASTER_STAYS)) ok.plaster = null;
  return ok;
}
