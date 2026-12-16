// Modèle de données d'Équilibre.
// Tout est stocké sous forme de « documents » (clé → valeur JSON) :
//   settings, habits, goals, projects, day-AAAA-MM-JJ, money-AAAA-MM

export type DateKey = string; // 'AAAA-MM-JJ' (date locale)
export type MonthKey = string; // 'AAAA-MM'

export type ModuleId =
  | 'habits'
  | 'sport'
  | 'food'
  | 'water'
  | 'sleep'
  | 'goals'
  | 'money'
  | 'projects'
  | 'journal';

export type WidgetPref = { id: ModuleId; visible: boolean };

export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  name: string;
  waterGoal: number; // ml par jour
  glassSize: number; // ml
  sleepGoal: number; // heures
  bedtime: string; // 'HH:MM' heure de coucher visée
  sportDailyGoal: number; // minutes par jour
  sportWeeklyGoal: number; // minutes par semaine
  kcalGoal: number; // 0 = pas de suivi des calories
  fruitVegGoal: number; // portions par jour
  monthlyBudget: number;
  currency: string; // code ISO, ex. 'EUR'
  theme: Theme;
  widgets: WidgetPref[];
}

export interface Habit {
  id: string;
  name: string;
  days: number[]; // jours concernés, 0 = lundi … 6 = dimanche
  target: number; // nombre de fois par jour (1 = simple case à cocher)
  createdAt: DateKey;
  archived?: boolean;
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
export type MealQuality = 'healthy' | 'balanced' | 'treat';

export interface Meal {
  id: string;
  type: MealType;
  name: string;
  kcal?: number;
  quality: MealQuality;
}

export interface Workout {
  id: string;
  type: string;
  minutes: number;
  intensity: 1 | 2 | 3;
  distance?: number; // km
  note?: string;
}

export interface SleepLog {
  bed: string; // 'HH:MM' heure de coucher (la veille au soir)
  wake: string; // 'HH:MM' heure de réveil
  quality: number; // 1 à 5
  note?: string;
}

export interface WaterEntry {
  t: string; // 'HH:MM'
  ml: number;
}

export interface DayLog {
  water: WaterEntry[];
  habits: Record<string, number>; // id d'habitude → nombre de fois fait
  meals: Meal[];
  fruitVeg: number;
  workouts: Workout[];
  sleep?: SleepLog; // la nuit qui se termine le matin de ce jour
  mood?: number; // 1 à 5
  journal?: string;
  weight?: number; // kg
}

export type GoalCategory = 'health' | 'career' | 'learning' | 'finance' | 'relations' | 'personal';

export interface Goal {
  id: string;
  title: string;
  category: GoalCategory;
  current: number;
  target: number;
  unit: string;
  deadline?: DateKey;
  createdAt: DateKey;
  doneAt?: DateKey;
}

export type TxKind = 'expense' | 'income';

export interface Transaction {
  id: string;
  date: DateKey;
  kind: TxKind;
  amount: number;
  category: string;
  label: string;
}

export type ProjectStatus = 'idea' | 'active' | 'paused' | 'done';

export interface Task {
  id: string;
  text: string;
  done: boolean;
  doneAt?: DateKey;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  status: ProjectStatus;
  deadline?: DateKey;
  tasks: Task[];
  createdAt: DateKey;
}
