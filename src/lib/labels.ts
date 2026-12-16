import type { GoalCategory, MealQuality, MealType, ProjectStatus } from './types';

export const SPORT_TYPES = ['Course', 'Marche', 'Vélo', 'Natation', 'Musculation', 'Yoga', 'Fitness', 'Sport collectif', 'Danse', 'Randonnée', 'Autre'];
export const DISTANCE_SPORTS = ['Course', 'Marche', 'Vélo', 'Natation', 'Randonnée'];

export const INTENSITY: Record<1 | 2 | 3, string> = { 1: 'Douce', 2: 'Modérée', 3: 'Intense' };

export const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Petit-déjeuner' },
  { value: 'lunch', label: 'Déjeuner' },
  { value: 'dinner', label: 'Dîner' },
  { value: 'snack', label: 'Collation' },
];
export const MEAL_LABEL: Record<MealType, string> = Object.fromEntries(MEAL_TYPES.map((m) => [m.value, m.label])) as Record<MealType, string>;

export const QUALITY: { value: MealQuality; label: string }[] = [
  { value: 'healthy', label: 'Sain' },
  { value: 'balanced', label: 'Équilibré' },
  { value: 'treat', label: 'Plaisir' },
];
export const QUALITY_LABEL: Record<MealQuality, string> = { healthy: 'Sain', balanced: 'Équilibré', treat: 'Plaisir' };

export const EXPENSE_CATS = ['Logement', 'Courses', 'Transport', 'Loisirs', 'Restaurants', 'Santé', 'Shopping', 'Abonnements', 'Épargne', 'Cadeaux', 'Autre'];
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

export const MOODS = [
  { value: 1, label: 'Difficile' },
  { value: 2, label: 'Bof' },
  { value: 3, label: 'Neutre' },
  { value: 4, label: 'Bien' },
  { value: 5, label: 'Super' },
];

export const SLEEP_QUALITY = ['Très mauvaise', 'Mauvaise', 'Correcte', 'Bonne', 'Excellente'];
