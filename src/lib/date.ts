import type { DateKey, MonthKey } from './types';

const pad = (n: number) => String(n).padStart(2, '0');

/** Clé de date locale (jamais toISOString, qui passe en UTC). */
export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayKey(): DateKey {
  return toKey(new Date());
}

/** 'AAAA-MM-JJ' → Date locale à midi (évite les soucis d'heure d'été). */
export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12);
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function monthOf(key: DateKey): MonthKey {
  return key.slice(0, 7);
}

export function addMonths(month: MonthKey, n: number): MonthKey {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + n, 1, 12);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

/** 0 = lundi … 6 = dimanche */
export function weekday(key: DateKey): number {
  return (fromKey(key).getDay() + 6) % 7;
}

export function startOfWeek(key: DateKey): DateKey {
  return addDays(key, -weekday(key));
}

/** Liste des n derniers jours se terminant par `end` (inclus), du plus ancien au plus récent. */
export function lastDays(end: DateKey, n: number): DateKey[] {
  return Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
}

export function daysInMonth(month: MonthKey): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86400000);
}

export function nowTime(): string {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function timeToMin(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minToTime(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

/** Durée de sommeil en heures entre coucher et réveil (passe minuit si besoin). */
export function sleepHours(bed: string, wake: string): number {
  let d = timeToMin(wake) - timeToMin(bed);
  if (d <= 0) d += 1440;
  return d / 60;
}

const fmtLong = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtShort = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const fmtDow = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
const fmtMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export const DOW_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
export const DOW_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

export function longDate(key: DateKey): string {
  return fmtLong.format(fromKey(key));
}

export function shortDate(key: DateKey): string {
  return fmtShort.format(fromKey(key));
}

export function dowShort(key: DateKey): string {
  return fmtDow.format(fromKey(key)).replace('.', '');
}

const fmtMonthShort = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
/** « janv. », « févr. »… */
export function shortMonth(month: MonthKey): string {
  return fmtMonthShort.format(fromKey(`${month}-01`));
}

export function monthLabel(month: MonthKey): string {
  const s = fmtMonth.format(fromKey(`${month}-01`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** « Aujourd'hui », « Hier », sinon la date longue. */
export function relativeDay(key: DateKey, today: DateKey = todayKey()): string {
  const d = diffDays(key, today);
  if (d === 0) return "Aujourd'hui";
  if (d === 1) return 'Hier';
  if (d === -1) return 'Demain';
  const s = longDate(key);
  return s.charAt(0).toUpperCase() + s.slice(1);
}
