import { useSyncExternalStore } from 'react';
import { store, type Docs } from './store';
import type {
  DateKey,
  DayLog,
  Goal,
  Habit,
  ModuleId,
  MonthKey,
  Project,
  Settings,
  Transaction,
  WidgetPref,
} from './types';
import { addDays, lastDays, monthOf, nowTime, sleepHours, startOfWeek, todayKey, weekday } from './date';
import { clamp01, hours, liters } from './format';

/* ------------------------------------------------------------------ */
/* Valeurs par défaut                                                  */
/* ------------------------------------------------------------------ */

export const ALL_WIDGETS: ModuleId[] = ['habits', 'water', 'sleep', 'sport', 'food', 'journal', 'goals', 'money', 'projects'];

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  waterGoal: 2000,
  glassSize: 250,
  sleepGoal: 8,
  bedtime: '23:00',
  sportDailyGoal: 30,
  sportWeeklyGoal: 150,
  kcalGoal: 0,
  fruitVegGoal: 5,
  monthlyBudget: 1500,
  currency: 'EUR',
  theme: 'auto',
  widgets: ALL_WIDGETS.map((id) => ({ id, visible: true })),
};

/** Habitudes proposées au départ (non enregistrées tant qu'on ne les modifie pas). */
export const STARTER_HABITS: Habit[] = [
  { id: 'h-mediter', name: 'Méditer 10 minutes', days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: '2026-01-01' },
  { id: 'h-lire', name: 'Lire 20 pages', days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: '2026-01-01' },
  { id: 'h-ecrans', name: "Pas d'écran au lit", days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: '2026-01-01' },
  { id: 'h-etirements', name: 'Étirements', days: [0, 2, 4], target: 1, createdAt: '2026-01-01' },
];

export const EMPTY_DAY: DayLog = { water: [], habits: {}, meals: [], fruitVeg: 0, workouts: [] };

/* ------------------------------------------------------------------ */
/* Lecture                                                             */
/* ------------------------------------------------------------------ */

export function useDocs(): Docs {
  return useSyncExternalStore(store.subscribe, store.getDocs, store.getDocs);
}

export function useSync() {
  return useSyncExternalStore(store.subscribeSync, store.getSync, store.getSync);
}

export function getSettings(docs: Docs): Settings {
  const s = (docs.settings as Partial<Settings>) || {};
  const merged = { ...DEFAULT_SETTINGS, ...s };
  // widgets : on garde l'ordre choisi et on ajoute ceux qui manqueraient
  const known = (s.widgets || []).filter((w): w is WidgetPref => !!w && ALL_WIDGETS.includes(w.id));
  const missing = ALL_WIDGETS.filter((id) => !known.some((w) => w.id === id)).map((id) => ({ id, visible: true }));
  merged.widgets = [...known, ...missing];
  return merged;
}

export function getHabits(docs: Docs): Habit[] {
  const h = docs.habits as Habit[] | undefined;
  return Array.isArray(h) ? h : STARTER_HABITS;
}

export function getDay(docs: Docs, date: DateKey): DayLog {
  const d = docs['day-' + date] as Partial<DayLog> | undefined;
  if (!d) return EMPTY_DAY;
  return {
    ...EMPTY_DAY,
    ...d,
    water: d.water || [],
    habits: d.habits || {},
    meals: d.meals || [],
    workouts: d.workouts || [],
    fruitVeg: d.fruitVeg || 0,
  };
}

export function getGoals(docs: Docs): Goal[] {
  return (docs.goals as Goal[]) || [];
}

export function getProjects(docs: Docs): Project[] {
  return (docs.projects as Project[]) || [];
}

export function getMonthTx(docs: Docs, month: MonthKey): Transaction[] {
  return (docs['money-' + month] as Transaction[]) || [];
}

/* ------------------------------------------------------------------ */
/* Écriture                                                            */
/* ------------------------------------------------------------------ */

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export function updateSettings(patch: Partial<Settings>) {
  const cur = getSettings(store.getDocs());
  store.set('settings', { ...cur, ...patch });
}

export function setHabits(list: Habit[]) {
  store.set('habits', list);
}

export function updateDay(date: DateKey, fn: (d: DayLog) => DayLog) {
  const next = fn(getDay(store.getDocs(), date));
  store.set('day-' + date, next);
}

export function setGoals(list: Goal[]) {
  store.set('goals', list);
}

export function setProjects(list: Project[]) {
  store.set('projects', list);
}

export function setMonthTx(month: MonthKey, list: Transaction[]) {
  if (list.length) store.set('money-' + month, list);
  else store.remove('money-' + month);
}

export function addTransaction(tx: Transaction) {
  const m = monthOf(tx.date);
  const list = getMonthTx(store.getDocs(), m);
  setMonthTx(m, [...list, tx]);
}

export function addWater(date: DateKey, ml: number) {
  updateDay(date, (d) => ({ ...d, water: [...d.water, { t: nowTime(), ml }] }));
}

export function toggleHabit(date: DateKey, habit: Habit, delta = 1) {
  updateDay(date, (d) => {
    const cur = d.habits[habit.id] || 0;
    let n = cur + delta;
    if (habit.target <= 1) n = cur >= 1 ? 0 : 1;
    n = Math.max(0, Math.min(habit.target, n));
    const habits = { ...d.habits };
    if (n) habits[habit.id] = n;
    else delete habits[habit.id];
    return { ...d, habits };
  });
}

/* ------------------------------------------------------------------ */
/* Calculs                                                             */
/* ------------------------------------------------------------------ */

export const waterTotal = (d: DayLog) => d.water.reduce((s, e) => s + e.ml, 0);
export const sportMinutes = (d: DayLog) => d.workouts.reduce((s, w) => s + w.minutes, 0);
export const kcalTotal = (d: DayLog) => d.meals.reduce((s, m) => s + (m.kcal || 0), 0);
export const sleepOf = (d: DayLog) => (d.sleep ? sleepHours(d.sleep.bed, d.sleep.wake) : 0);

export function habitsForDay(habits: Habit[], date: DateKey): Habit[] {
  const wd = weekday(date);
  return habits.filter((h) => !h.archived && h.days.includes(wd) && h.createdAt <= date);
}

export function habitsProgress(habits: Habit[], day: DayLog, date: DateKey) {
  const list = habitsForDay(habits, date);
  const done = list.filter((h) => (day.habits[h.id] || 0) >= h.target).length;
  return { done, total: list.length, ratio: list.length ? done / list.length : 0 };
}

/** Série en cours : nombre de jours prévus d'affilée où l'habitude a été faite. */
export function habitStreak(docs: Docs, habit: Habit, today: DateKey): number {
  let streak = 0;
  let date = today;
  // si aujourd'hui n'est pas encore fait, la série n'est pas cassée pour autant
  const todayDone = (getDay(docs, today).habits[habit.id] || 0) >= habit.target;
  if (!todayDone) date = addDays(today, -1);
  for (let i = 0; i < 400; i++) {
    if (date < habit.createdAt) break;
    if (habit.days.includes(weekday(date))) {
      if ((getDay(docs, date).habits[habit.id] || 0) >= habit.target) streak++;
      else break;
    }
    date = addDays(date, -1);
  }
  return streak;
}

export function weekSport(docs: Docs, date: DateKey) {
  const start = startOfWeek(date);
  let minutes = 0;
  let sessions = 0;
  for (let i = 0; i < 7; i++) {
    const d = getDay(docs, addDays(start, i));
    minutes += sportMinutes(d);
    sessions += d.workouts.length;
  }
  return { minutes, sessions };
}

export function foodScore(day: DayLog, s: Settings): number {
  const fv = clamp01(day.fruitVeg / Math.max(1, s.fruitVegGoal));
  const main = day.meals.filter((m) => m.type !== 'snack').length;
  const meals = clamp01(main / 3);
  return (fv + meals) / 2;
}

export type DaySegment = { id: ModuleId; label: string; ratio: number; detail: string; counted: boolean };

/** Les 5 domaines quotidiens de la roue et le score global du jour. */
export function daySegments(docs: Docs, date: DateKey): { segments: DaySegment[]; score: number } {
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const hp = habitsProgress(getHabits(docs), day, date);
  const water = waterTotal(day);
  const sleep = sleepOf(day);
  const sport = sportMinutes(day);
  const segments: DaySegment[] = [
    { id: 'habits', label: 'Habitudes', ratio: hp.total ? hp.ratio : 0, detail: hp.total ? `${hp.done} sur ${hp.total}` : 'rien de prévu', counted: hp.total > 0 },
    { id: 'water', label: 'Hydratation', ratio: clamp01(water / s.waterGoal), detail: `${liters(water)} sur ${liters(s.waterGoal)}`, counted: true },
    { id: 'sport', label: 'Sport', ratio: clamp01(sport / Math.max(1, s.sportDailyGoal)), detail: `${sport} min sur ${s.sportDailyGoal}`, counted: true },
    { id: 'sleep', label: 'Sommeil', ratio: clamp01(sleep / s.sleepGoal), detail: sleep ? `${hours(sleep)} sur ${hours(s.sleepGoal)}` : 'nuit non notée', counted: true },
    { id: 'food', label: 'Alimentation', ratio: foodScore(day, s), detail: `${day.fruitVeg}/${s.fruitVegGoal} fruits & légumes`, counted: true },
  ];
  const counted = segments.filter((x) => x.counted);
  const score = counted.reduce((a, x) => a + x.ratio, 0) / Math.max(1, counted.length);
  return { segments, score };
}

export function moneyTotals(list: Transaction[]) {
  let expense = 0;
  let income = 0;
  for (const t of list) {
    if (t.kind === 'expense') expense += t.amount;
    else income += t.amount;
  }
  return { expense, income, balance: income - expense };
}

export function projectProgress(p: Project): number {
  if (!p.tasks.length) return p.status === 'done' ? 1 : 0;
  return p.tasks.filter((t) => t.done).length / p.tasks.length;
}

export function goalProgress(g: Goal): number {
  if (g.doneAt) return 1;
  return clamp01(g.target ? g.current / g.target : 0);
}

/** Moyenne d'une mesure sur les n derniers jours où elle existe. */
export function averageOver(docs: Docs, end: DateKey, n: number, pick: (d: DayLog) => number | null) {
  const vals = lastDays(end, n)
    .map((k) => pick(getDay(docs, k)))
    .filter((v): v is number => v !== null && v > 0);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
}

export { todayKey };
