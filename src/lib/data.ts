import { useSyncExternalStore } from 'react';
import { store, type Docs } from './store';
import type {
  DateKey,
  DayLog,
  Goal,
  Habit,
  ModuleId,
  MonthKey,
  Macros,
  Project,
  SavedMeal,
  SessionPlan,
  Settings,
  SportProgram,
  Transaction,
  WidgetPref,
} from './types';
import { addDays, addMonths, daysInMonth, lastDays, monthOf, nowTime, sleepHours, startOfWeek, todayKey, weekday } from './date';
import { clamp01, hours, int, liters } from './format';
import { FIXED_CATS, SAVINGS_CAT } from './labels';

/* ------------------------------------------------------------------ */
/* Valeurs par défaut                                                  */
/* ------------------------------------------------------------------ */

export const ALL_WIDGETS: ModuleId[] = ['habits', 'water', 'sleep', 'sport', 'food', 'journal', 'goals', 'money', 'projects'];

export const DEFAULT_SETTINGS: Settings = {
  name: '',
  waterGoal: 2000,
  glassSize: 400,
  bottleSize: 1000,
  sleepGoal: 8,
  bedtime: '23:00',
  sportDailyGoal: 30,
  sportWeeklyGoal: 150,
  kcalGoal: 3000,
  proteinGoal: 130,
  carbsGoal: 440,
  fatGoal: 80,
  mealGoals: {
    breakfast: { kcal: 700, protein: 25, carbs: 105, fat: 20 },
    lunch: { kcal: 800, protein: 40, carbs: 105, fat: 25 },
    snack: { kcal: 550, protein: 20, carbs: 85, fat: 15 },
    dinner: { kcal: 950, protein: 45, carbs: 145, fat: 20 },
  },
  fruitVegGoal: 5,
  monthlyBudget: 1500,
  savingsGoal: 20,
  currency: 'EUR',
  capitalStart: 0,
  capitalStartDate: '',
  theme: 'auto',
  backdrop: 'aurore',
  motion: true,
  widgets: ALL_WIDGETS.map((id) => ({ id, visible: true })),
};

/** Habitudes proposées au départ (non enregistrées tant qu'on ne les modifie pas). */
export const STARTER_HABITS: Habit[] = [
  { id: 'h-mediter', name: 'Méditer 10 minutes', days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: '2026-01-01' },
  { id: 'h-lire', name: 'Lire 20 pages', days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: '2026-01-01' },
  { id: 'h-ecrans', name: "Pas d'écran au lit", days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: '2026-01-01' },
  { id: 'h-etirements', name: 'Étirements', days: [0, 2, 4], target: 1, createdAt: '2026-01-01' },
];

/** Programme d'exemple (affiché tant que la personne n'a pas enregistré le sien). */
export const STARTER_PROGRAM: SportProgram = {
  sessions: [
    {
      id: 's-push',
      name: 'Pectoraux, épaules & triceps',
      short: 'Push',
      muscles: ['pecs', 'epaules', 'triceps'],
      exercises: [
        { id: 'e1', name: 'Développé couché', sets: 4, reps: '8-10' },
        { id: 'e2', name: 'Développé incliné haltères', sets: 3, reps: '10' },
        { id: 'e3', name: 'Développé militaire', sets: 3, reps: '10' },
        { id: 'e4', name: 'Dips', sets: 3, reps: 'max' },
        { id: 'e5', name: 'Extension triceps à la poulie', sets: 3, reps: '12' },
      ],
    },
    {
      id: 's-pull',
      name: 'Dos & biceps',
      short: 'Pull',
      muscles: ['dos', 'trapezes', 'biceps', 'avant-bras'],
      exercises: [
        { id: 'e6', name: 'Tractions', sets: 4, reps: 'max' },
        { id: 'e7', name: 'Rowing barre', sets: 4, reps: '8-10' },
        { id: 'e8', name: 'Tirage vertical', sets: 3, reps: '10' },
        { id: 'e9', name: 'Curl biceps', sets: 3, reps: '12' },
        { id: 'e10', name: 'Curl marteau', sets: 3, reps: '12' },
      ],
    },
    {
      id: 's-full',
      name: 'Séance exemple\u00a0: full body',
      short: 'Full body',
      muscles: ['quadriceps', 'fessiers', 'pecs', 'dos', 'epaules', 'abdos', 'triceps'],
      exercises: [
        { id: 'e23', name: 'Squat goblet', sets: 4, reps: '10' },
        { id: 'e24', name: 'Pompes', sets: 4, reps: '12' },
        { id: 'e25', name: 'Rowing haltère', sets: 4, reps: '10 / bras' },
        { id: 'e26', name: 'Développé épaules haltères', sets: 3, reps: '12' },
        { id: 'e27', name: 'Fentes arrière', sets: 3, reps: '10 / jambe' },
        { id: 'e28', name: 'Gainage', sets: 3, reps: '45 s' },
      ],
    },
    {
      id: 's-legs',
      name: 'Jambes & fessiers',
      short: 'Jambes',
      muscles: ['quadriceps', 'ischios', 'fessiers', 'mollets'],
      exercises: [
        { id: 'e11', name: 'Squat', sets: 4, reps: '8' },
        { id: 'e12', name: 'Presse à cuisses', sets: 3, reps: '12' },
        { id: 'e13', name: 'Fentes marchées', sets: 3, reps: '10 / jambe' },
        { id: 'e14', name: 'Leg curl', sets: 3, reps: '12' },
        { id: 'e15', name: 'Mollets debout', sets: 4, reps: '15' },
      ],
    },
    {
      id: 's-core',
      name: 'Abdos & gainage',
      short: 'Abdos',
      muscles: ['abdos', 'obliques', 'lombaires'],
      exercises: [
        { id: 'e16', name: 'Crunch', sets: 3, reps: '20' },
        { id: 'e17', name: 'Gainage', sets: 3, reps: '45 s' },
        { id: 'e18', name: 'Russian twist', sets: 3, reps: '20' },
        { id: 'e19', name: 'Superman', sets: 3, reps: '15' },
      ],
    },
    {
      id: 's-run',
      name: 'Course à pied',
      short: 'Course',
      muscles: ['quadriceps', 'ischios', 'mollets', 'fessiers'],
      exercises: [
        { id: 'e20', name: 'Échauffement', reps: '10 min' },
        { id: 'e21', name: 'Footing', reps: '5 km' },
        { id: 'e22', name: 'Étirements', reps: '10 min' },
      ],
    },
  ],
  week: ['s-push', 's-pull', 's-full', 's-legs', 's-core', 's-run', null],
};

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
  const s = { ...((docs.settings as Partial<Settings> & { v?: number }) || {}) };
  if (!s.v || s.v < 2) {
    // version 1 : verre de 250 ml et calories non suivies par défaut → nouvelles valeurs
    if (s.glassSize === 250) delete s.glassSize;
    if (!s.kcalGoal) delete s.kcalGoal;
  }
  if (!s.v || s.v < 3) {
    // version 2 : objectifs nutritionnels génériques → objectifs personnels (3 000 kcal, prise de masse)
    delete s.kcalGoal;
    delete s.proteinGoal;
    delete s.carbsGoal;
    delete s.fatGoal;
  }
  const merged = { ...DEFAULT_SETTINGS, ...s };
  merged.mealGoals = { ...DEFAULT_SETTINGS.mealGoals, ...(s.mealGoals || {}) };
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

export function getProgram(docs: Docs): SportProgram {
  const p = docs.program as SportProgram | undefined;
  return p && Array.isArray(p.sessions) && Array.isArray(p.week) ? p : STARTER_PROGRAM;
}

export const isStarterProgram = (docs: Docs) => !docs.program;

export function getMealLibrary(docs: Docs): SavedMeal[] {
  return (docs.mealLibrary as SavedMeal[]) || [];
}

/* ------------------------------------------------------------------ */
/* Écriture                                                            */
/* ------------------------------------------------------------------ */

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export function updateSettings(patch: Partial<Settings>) {
  const cur = getSettings(store.getDocs());
  store.set('settings', { ...cur, ...patch, v: 3 });
}

export function setProgram(p: SportProgram) {
  store.set('program', p);
}

export function setMealLibrary(list: SavedMeal[]) {
  store.set('mealLibrary', list);
}

/** Coche / décoche la séance du programme prévue ce jour-là. */
export function toggleTraining(date: DateKey, sessionId: string) {
  updateDay(date, (d) => {
    const same = d.training?.sessionId === sessionId;
    const done = !(same && d.training!.done);
    return { ...d, training: { sessionId, done, ex: same ? d.training!.ex : undefined } };
  });
}

/** Coche un exercice de la séance ; tous cochés = séance faite. */
export function toggleExercise(date: DateKey, session: SessionPlan, exId: string) {
  updateDay(date, (d) => {
    const same = d.training?.sessionId === session.id;
    // séance validée d'un bloc : tous ses exercices comptent comme cochés
    const cur = same ? (d.training!.done ? session.exercises.map((x) => x.id) : d.training!.ex || []) : [];
    const ex = cur.includes(exId) ? cur.filter((x) => x !== exId) : [...cur, exId];
    const all = session.exercises.length > 0 && session.exercises.every((x) => ex.includes(x.id));
    const wasAll = session.exercises.length > 0 && session.exercises.every((x) => cur.includes(x.id));
    const done = all ? true : wasAll ? false : same ? d.training!.done : false;
    return { ...d, training: { sessionId: session.id, done, ex } };
  });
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

export function macroTotals(day: DayLog): Required<Macros> {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of day.meals) {
    t.kcal += m.kcal || 0;
    t.protein += m.protein || 0;
    t.carbs += m.carbs || 0;
    t.fat += m.fat || 0;
  }
  return t;
}

export function foodScore(day: DayLog, s: Settings): number {
  const t = macroTotals(day);
  return (clamp01(t.kcal / Math.max(1, s.kcalGoal)) + clamp01(t.protein / Math.max(1, s.proteinGoal))) / 2;
}

/* ---------- Programme sportif ---------- */
export function sessionFor(program: SportProgram, date: DateKey): SessionPlan | null {
  const id = program.week[weekday(date)];
  return (id && program.sessions.find((x) => x.id === id)) || null;
}

export type TrainingState = 'done' | 'missed' | 'todo' | 'future' | 'rest';

export function trainingState(docs: Docs, date: DateKey, today: DateKey): { session: SessionPlan | null; state: TrainingState } {
  const day = getDay(docs, date);
  const program = getProgram(docs);
  let session = sessionFor(program, date);
  // une séance faite reste affichée même si le programme a changé depuis
  if (day.training?.done) {
    session = program.sessions.find((x) => x.id === day.training!.sessionId) || session;
    return { session, state: 'done' };
  }
  if (!session) return { session: null, state: 'rest' };
  if (date < today) return { session, state: 'missed' };
  if (date === today) return { session, state: 'todo' };
  return { session, state: 'future' };
}

/* ---------- Capital ---------- */
/** Capital à la fin de chaque mois, depuis la date de départ (au plus `months` mois). */
export function capitalSeries(docs: Docs, today: DateKey, months = 12) {
  const s = getSettings(docs);
  if (!s.capitalStartDate) return [];
  const start = s.capitalStartDate;
  const startMonth = monthOf(start);
  const endMonth = monthOf(today);
  const out: { month: MonthKey; date: DateKey; value: number }[] = [];
  let value = s.capitalStart;
  out.push({ month: startMonth, date: start, value });
  for (let m = startMonth; m <= endMonth; m = addMonths(m, 1)) {
    for (const t of getMonthTx(docs, m)) {
      if (t.date < start || t.date > today) continue;
      if (t.kind === 'expense' && t.category === SAVINGS_CAT) continue; // virement vers l'épargne : le capital ne bouge pas
      value += t.kind === 'income' ? t.amount : -t.amount;
    }
    const last = m === endMonth ? today : `${m}-${String(daysInMonth(m)).padStart(2, '0')}`;
    out.push({ month: m, date: last, value: Math.round(value * 100) / 100 });
    if (out.length > 400) break;
  }
  return out.slice(-(months + 1));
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
  const tr = trainingState(docs, date, date);
  const macros = macroTotals(day);
  const sportRatio = tr.state === 'done' ? 1 : clamp01(sport / Math.max(1, s.sportDailyGoal));
  const sportDetail = tr.session ? `${tr.session.short || tr.session.name} · ${tr.state === 'done' ? 'faite' : 'à faire'}` : sport ? `${sport} min` : 'repos';
  const segments: DaySegment[] = [
    { id: 'habits', label: 'Habitudes', ratio: hp.total ? hp.ratio : 0, detail: hp.total ? `${hp.done} sur ${hp.total}` : 'rien de prévu', counted: hp.total > 0 },
    { id: 'water', label: 'Hydratation', ratio: clamp01(water / s.waterGoal), detail: `${liters(water)} sur ${liters(s.waterGoal)}`, counted: true },
    { id: 'sport', label: 'Sport', ratio: sportRatio, detail: sportDetail, counted: !!tr.session || sport > 0 },
    { id: 'sleep', label: 'Sommeil', ratio: clamp01(sleep / s.sleepGoal), detail: sleep ? `${hours(sleep)} sur ${hours(s.sleepGoal)}` : 'nuit non notée', counted: true },
    { id: 'food', label: 'Alimentation', ratio: foodScore(day, s), detail: `${int(macros.kcal)} / ${int(s.kcalGoal)} kcal`, counted: true },
  ];
  const counted = segments.filter((x) => x.counted);
  const score = counted.reduce((a, x) => a + x.ratio, 0) / Math.max(1, counted.length);
  return { segments, score };
}

/** Totaux d'un mois. Les virements « Épargne » ne sont pas des dépenses : ils restent dans le solde mis de côté. */
export function moneyTotals(list: Transaction[]) {
  let expense = 0;
  let income = 0;
  let savings = 0;
  for (const t of list) {
    if (t.kind === 'income') income += t.amount;
    else if (t.category === SAVINGS_CAT) savings += t.amount;
    else expense += t.amount;
  }
  return { expense, income, savings, balance: income - expense };
}

export const isFixed = (t: Transaction) => t.kind === 'expense' && t.category !== SAVINGS_CAT && (t.fixed ?? FIXED_CATS.includes(t.category));

/** Analyse d'un mois : épargne, fixes / variables, dépenses par catégorie (jusqu'à `upTo` inclus si donné). */
export function monthStats(list: Transaction[], upTo?: DateKey) {
  const l = upTo ? list.filter((t) => t.date <= upTo) : list;
  const tot = moneyTotals(l);
  let fixed = 0;
  const cats = new Map<string, number>();
  const varCats = new Map<string, number>();
  const fixedItems: Transaction[] = [];
  for (const t of l) {
    if (t.kind !== 'expense' || t.category === SAVINGS_CAT) continue;
    cats.set(t.category, (cats.get(t.category) || 0) + t.amount);
    if (isFixed(t)) {
      fixed += t.amount;
      fixedItems.push(t);
    } else varCats.set(t.category, (varCats.get(t.category) || 0) + t.amount);
  }
  fixedItems.sort((a, b) => b.amount - a.amount);
  return {
    ...tot,
    fixed,
    variable: tot.expense - fixed,
    rate: tot.income > 0 ? tot.balance / tot.income : null,
    cats,
    varCats: [...varCats.entries()].sort((a, b) => b[1] - a[1]),
    fixedItems,
  };
}

/** Comparaison avec le mois précédent ; pour le mois en cours, à la même date du mois précédent. */
export function monthCompare(docs: Docs, month: MonthKey, today: DateKey) {
  const prevM = addMonths(month, -1);
  const partial = month === monthOf(today);
  const day = Number(today.slice(8));
  const cut = partial ? `${prevM}-${String(Math.min(day, daysInMonth(prevM))).padStart(2, '0')}` : undefined;
  const cur = monthStats(getMonthTx(docs, month), partial ? today : undefined);
  const prev = monthStats(getMonthTx(docs, prevM), cut);
  const names = new Set([...cur.cats.keys(), ...prev.cats.keys()]);
  const rows = [...names]
    .map((c) => ({ cat: c, cur: cur.cats.get(c) || 0, prev: prev.cats.get(c) || 0 }))
    .sort((a, b) => Math.max(b.cur, b.prev) - Math.max(a.cur, a.prev));
  return { prevMonth: prevM, partial, cut, cur, prev, rows };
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
