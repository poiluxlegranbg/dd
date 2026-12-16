import type { Backdrop, GoalCategory, MealQuality, MealType, MuscleId, ProjectStatus } from './types';

export const SPORT_TYPES = ['Course', 'Marche', 'Vélo', 'Natation', 'Musculation', 'Yoga', 'Fitness', 'Sport collectif', 'Danse', 'Randonnée', 'Autre'];
export const DISTANCE_SPORTS = ['Course', 'Marche', 'Vélo', 'Natation', 'Randonnée'];

export const INTENSITY: Record<1 | 2 | 3, string> = { 1: 'Douce', 2: 'Modérée', 3: 'Intense' };

export const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Petit-déjeuner' },
  { value: 'lunch', label: 'Déjeuner' },
  { value: 'snack', label: 'Goûter' },
  { value: 'dinner', label: 'Dîner' },
];
export const MEAL_LABEL: Record<MealType, string> = Object.fromEntries(MEAL_TYPES.map((m) => [m.value, m.label])) as Record<MealType, string>;

export const QUALITY: { value: MealQuality; label: string }[] = [
  { value: 'healthy', label: 'Sain' },
  { value: 'balanced', label: 'Équilibré' },
  { value: 'treat', label: 'Plaisir' },
];
export const QUALITY_LABEL: Record<MealQuality, string> = { healthy: 'Sain', balanced: 'Équilibré', treat: 'Plaisir' };

export const EXPENSE_CATS = ['Logement', 'Factures', 'Assurances', 'Abonnements', 'Courses', 'Transport', 'Restaurants', 'Loisirs', 'Santé', 'Shopping', 'Cadeaux', 'Épargne', 'Autre'];
/** Catégories de dépenses fixes par défaut (chaque opération peut être changée). */
export const FIXED_CATS = ['Logement', 'Factures', 'Assurances', 'Abonnements'];
/** Virements vers l'épargne : de l'argent mis de côté, pas dépensé. */
export const SAVINGS_CAT = 'Épargne';
export const INCOME_CATS = ['Salaire', 'Prime', 'Remboursement', 'Vente', 'Autre revenu'];

export const GOAL_CATS: { value: GoalCategory; label: string }[] = [
  { value: 'personal', label: 'Personnel' },
  { value: 'health', label: 'Santé' },
  { value: 'career', label: 'Travail' },
  { value: 'learning', label: 'Apprentissage' },
  { value: 'finance', label: 'Finances' },
  { value: 'relations', label: 'Relations' },
];
export const GOAL_CAT_LABEL: Record<GoalCategory, string> = Object.fromEntries(GOAL_CATS.map((g) => [g.value, g.label])) as Record<GoalCategory, string>;

export const PROJECT_STATUS: { value: ProjectStatus; label: string }[] = [
  { value: 'idea', label: 'Idée' },
  { value: 'active', label: 'En cours' },
  { value: 'paused', label: 'En pause' },
  { value: 'done', label: 'Terminé' },
];
export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = Object.fromEntries(PROJECT_STATUS.map((p) => [p.value, p.label])) as Record<ProjectStatus, string>;


export const SLEEP_QUALITY = ['Très mauvaise', 'Mauvaise', 'Correcte', 'Bonne', 'Excellente'];

export const MUSCLE_LABEL: Record<MuscleId, string> = {
  pecs: 'Pectoraux',
  epaules: 'Épaules',
  biceps: 'Biceps',
  triceps: 'Triceps',
  'avant-bras': 'Avant-bras',
  abdos: 'Abdominaux',
  obliques: 'Obliques',
  dos: 'Dos',
  trapezes: 'Trapèzes',
  lombaires: 'Lombaires',
  fessiers: 'Fessiers',
  quadriceps: 'Quadriceps',
  ischios: 'Ischio-jambiers',
  mollets: 'Mollets',
};
export const MUSCLES = Object.keys(MUSCLE_LABEL) as MuscleId[];

/** Qualité du sommeil à 3 niveaux (stockée sur l'échelle 1-5). */
export const SLEEP_Q3 = [
  { value: 2, label: 'Mauvais' },
  { value: 3, label: 'Moyen' },
  { value: 4, label: 'Bon' },
];
export const sleepQ3 = (q: number) => (q <= 2 ? 2 : q >= 4 ? 4 : 3);
export const sleepQ3Label = (q: number) => SLEEP_Q3.find((x) => x.value === sleepQ3(q))!.label;

export const BACKDROPS: { value: Backdrop; label: string; text: string }[] = [
  { value: 'aurore', label: 'Aurore', text: 'Violet, bleu et rose qui ondulent doucement' },
  { value: 'lagon', label: 'Lagon', text: 'Turquoise et bleu, comme une eau claire' },
  { value: 'couchant', label: 'Coucher de soleil', text: 'Orange, corail et rose chaleureux' },
  { value: 'minuit', label: 'Minuit', text: 'Bleu nuit profond et lueurs colorées' },
  { value: 'heure', label: "Selon l'heure", text: 'Change au fil de la journée : aube, lagon, couchant, nuit' },
];

export const MACROS = [
  { key: 'protein', label: 'Protéines', color: 'var(--c-protein)' },
  { key: 'carbs', label: 'Glucides', color: 'var(--c-carbs)' },
  { key: 'fat', label: 'Lipides', color: 'var(--c-fat)' },
] as const;
