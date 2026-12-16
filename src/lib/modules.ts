import type { LucideIcon } from 'lucide-react';
import {
  Apple,
  Droplet,
  Dumbbell,
  FolderKanban,
  LayoutGrid,
  ListChecks,
  Moon,
  NotebookPen,
  Settings as SettingsIcon,
  Target,
  Wallet,
} from 'lucide-react';
import type { ModuleId } from './types';

export type Route = 'accueil' | 'habitudes' | 'sport' | 'alimentation' | 'hydratation' | 'sommeil' | 'journal' | 'objectifs' | 'argent' | 'projets' | 'reglages';

export interface ModuleMeta {
  id: ModuleId;
  route: Route;
  label: string;
  short: string;
  icon: LucideIcon;
  /** variable CSS de la couleur du module */
  color: string;
}

export const MODULES: Record<ModuleId, ModuleMeta> = {
  habits: { id: 'habits', route: 'habitudes', label: 'Habitudes', short: 'Habitudes', icon: ListChecks, color: 'var(--c-habits)' },
  water: { id: 'water', route: 'hydratation', label: 'Hydratation', short: 'Eau', icon: Droplet, color: 'var(--c-water)' },
  sport: { id: 'sport', route: 'sport', label: 'Sport', short: 'Sport', icon: Dumbbell, color: 'var(--c-sport)' },
  sleep: { id: 'sleep', route: 'sommeil', label: 'Sommeil', short: 'Sommeil', icon: Moon, color: 'var(--c-sleep)' },
  food: { id: 'food', route: 'alimentation', label: 'Alimentation', short: 'Repas', icon: Apple, color: 'var(--c-food)' },
  journal: { id: 'journal', route: 'journal', label: 'Humeur & journal', short: 'Journal', icon: NotebookPen, color: 'var(--c-journal)' },
  goals: { id: 'goals', route: 'objectifs', label: 'Objectifs', short: 'Objectifs', icon: Target, color: 'var(--c-goals)' },
  money: { id: 'money', route: 'argent', label: 'Argent', short: 'Argent', icon: Wallet, color: 'var(--c-money)' },
  projects: { id: 'projects', route: 'projets', label: 'Projets', short: 'Projets', icon: FolderKanban, color: 'var(--c-projects)' },
};

/** Ordre de la roue du jour (ordre validé pour le daltonisme : voisins bien distincts). */
export const WHEEL_ORDER: ModuleId[] = ['habits', 'water', 'sport', 'sleep', 'food'];

export const NAV: { route: Route; label: string; icon: LucideIcon; color?: string }[] = [
  { route: 'accueil', label: 'Accueil', icon: LayoutGrid },
  ...(['habits', 'sport', 'food', 'water', 'sleep', 'journal', 'goals', 'money', 'projects'] as ModuleId[]).map((id) => ({
    route: MODULES[id].route,
    label: MODULES[id].label,
    icon: MODULES[id].icon,
    color: MODULES[id].color,
  })),
  { route: 'reglages', label: 'Réglages', icon: SettingsIcon },
];

export const ROUTES = NAV.map((n) => n.route);
