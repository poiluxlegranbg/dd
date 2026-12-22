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
export type Backdrop = 'aurore' | 'lagon' | 'couchant' | 'minuit' | 'heure';

export interface Settings {
  name: string;
  waterGoal: number; // ml par jour
  glassSize: number; // ml (verre)
  bottleSize: number; // ml (gourde)
  sleepGoal: number; // heures
  bedtime: string; // 'HH:MM' heure de coucher visée
  sportDailyGoal: number; // minutes par jour
  sportWeeklyGoal: number; // minutes par semaine
  kcalGoal: number;
  proteinGoal: number; // g par jour
  carbsGoal: number; // g par jour
  fatGoal: number; // g par jour
  mealGoals: Record<MealType, Required<Macros>>; // repères par repas
  fruitVegGoal: number; // portions par jour (ancien suivi, conservé)
  monthlyBudget: number;
  savingsGoal: number; // part des revenus à mettre de côté, en %
  currency: string; // code ISO, ex. 'EUR'
  capitalStart: number; // capital à la date de départ
  capitalStartDate: DateKey | ''; // '' = pas encore renseigné
  theme: Theme;
  backdrop: Backdrop;
  motion: boolean; // animations du fond
  widgets: WidgetPref[];
  waterScene?: 'lagon' | 'source'; // décor de la page Hydratation
  sleepScene?: 'etoiles' | 'ville'; // décor de la page Sommeil
  projectScene?: 'ville' | 'espace'; // décor de la page Projets
  /** mode « Bonne nuit » : heure de coucher notée, en attente du réveil */
  sleepPending?: { bed: string; at: string };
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

export interface Macros {
  kcal?: number;
  protein?: number; // g
  carbs?: number; // g
  fat?: number; // g
}

export interface Meal extends Macros {
  id: string;
  type: MealType;
  name: string;
  quality?: MealQuality;
}

/** Repas pré-écrit, réutilisable en un geste. */
export interface SavedMeal extends Macros {
  id: string;
  name: string;
  type?: MealType;
}

export type MuscleId =
  | 'pecs'
  | 'epaules'
  | 'biceps'
  | 'triceps'
  | 'avant-bras'
  | 'abdos'
  | 'obliques'
  | 'dos'
  | 'trapezes'
  | 'lombaires'
  | 'fessiers'
  | 'quadriceps'
  | 'ischios'
  | 'mollets';

/** Niveau d'une variante d'exercice, du plus facile (E) au plus dur (SSS). */
export type Rank = 'E' | 'D' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

/** Matériel de musculation disponible. */
export type EquipmentId = 'body' | 'dumbbell' | 'barbell' | 'kettlebell' | 'pullup' | 'bench' | 'dip' | 'band' | 'vest';

export interface Exercise {
  id: string;
  name: string;
  sets?: number;
  reps?: string; // texte affiché : '8-10', '30 s', '5 km'…
  ref?: string; // mouvement du catalogue de musculation
  rank?: Rank; // variante choisie
  nreps?: number; // répétitions par série
  secs?: number; // durée d'une série (exercices tenus, en secondes)
  rest?: number; // repos entre les séries (s)
  weight?: number; // charge (kg)
}

/** Une séance type du programme. */
export interface SessionPlan {
  id: string;
  name: string;
  short?: string; // nom court pour la vue semaine
  muscles: MuscleId[];
  exercises: Exercise[];
  restBetween?: number; // repos entre deux exercices (s)
}

export interface SportProgram {
  sessions: SessionPlan[];
  week: (string | null)[]; // 7 jours (lundi → dimanche) : id de séance ou null = repos
  dates?: Record<DateKey, string>; // agenda : séance prévue un jour précis ('' = repos ce jour-là)
  equipment?: EquipmentId[]; // matériel coché la dernière fois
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
  quality: number; // 1 à 5 (mauvais = 2, moyen = 3, bon = 4)
  note?: string;
}

export interface WaterEntry {
  t: string; // 'HH:MM'
  ml: number;
}

/** Une série réalisée pendant une séance guidée. */
export interface SetLog {
  ex: string; // exercice de la séance
  ref?: string; // mouvement du catalogue
  rank?: Rank; // variante faite (paliers)
  set: number; // numéro de série (0, 1, 2…)
  side?: 'D' | 'G'; // côté (exercices unilatéraux)
  reps?: number;
  secs?: number;
  weight?: number; // charge (kg) : par haltère pour les mouvements « par main », lest sinon
}

/** Séance guidée terminée : ce qui a été fait, série par série. */
export interface WorkoutLog {
  session: string;
  name: string;
  at: string; // heure de fin (ISO)
  minutes: number;
  bw?: number; // poids de corps du jour (kg)
  sets: SetLog[];
}

/** Progression en musculation : niveaux déclarés au test de niveau. */
export interface GymDoc {
  placement?: Record<string, { rank?: Rank; weight?: number; reps?: number; secs?: number }>;
  decor?: 'auto' | 'salle' | 'parc' | 'maison'; // décor de la séance guidée
}

export interface DayLog {
  water: WaterEntry[];
  habits: Record<string, number>; // id d'habitude → nombre de fois fait
  meals: Meal[];
  fruitVeg: number;
  workouts: Workout[];
  sleep?: SleepLog; // la nuit qui se termine le matin de ce jour
  training?: { sessionId: string; done: boolean; ex?: string[]; minutes?: number; log?: WorkoutLog }; // séance du programme (faite ?), exercices cochés, durée réelle, séries réalisées
  logs?: WorkoutLog[]; // autres séances guidées faites plus tôt le même jour
  mood?: number; // ancien suivi de l'humeur (1 à 5), conservé mais plus affiché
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
  fixed?: boolean; // dépense fixe (revient chaque mois) ; absent = selon la catégorie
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
