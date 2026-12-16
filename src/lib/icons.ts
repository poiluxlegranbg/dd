// Icônes des catégories d'argent et des catégories d'objectifs.
import type { LucideIcon } from 'lucide-react';
import {
  BookOpen,
  Briefcase,
  Car,
  Coins,
  Gift,
  HeartPulse,
  House,
  Ellipsis,
  PiggyBank,
  Repeat,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Ticket,
  Users,
  UtensilsCrossed,
  Wallet,
  Zap,
} from 'lucide-react';
import type { GoalCategory } from './types';

const CAT_ICON: Record<string, LucideIcon> = {
  Logement: House,
  Factures: Zap,
  Assurances: ShieldCheck,
  Abonnements: Repeat,
  Courses: ShoppingCart,
  Transport: Car,
  Restaurants: UtensilsCrossed,
  Loisirs: Ticket,
  Santé: HeartPulse,
  Shopping: ShoppingBag,
  Cadeaux: Gift,
  Épargne: PiggyBank,
  Autre: Ellipsis,
  Autres: Ellipsis,
  Salaire: Briefcase,
  Prime: Sparkles,
  Remboursement: RotateCcw,
  Vente: Tag,
  'Autre revenu': Coins,
};

export const catIcon = (category: string): LucideIcon => CAT_ICON[category] || Wallet;

// Une couleur par catégorie, la même partout (donut, légende, opérations).
const CAT_COLOR: Record<string, string> = {
  Logement: 'var(--c-water)',
  Factures: 'var(--c-goals)',
  Assurances: 'var(--c-sleep)',
  Abonnements: 'var(--c-habits)',
  Courses: 'var(--c-sport)',
  Transport: 'var(--c-fat)',
  Restaurants: 'var(--c-projects)',
  Loisirs: 'var(--c-journal)',
  Santé: 'var(--c-food)',
  Shopping: '#b65bd6',
  Cadeaux: '#d9467a',
  Épargne: 'var(--c-money)',
};
export const catColor = (category: string, income = false): string => (income ? 'var(--c-money)' : CAT_COLOR[category] || 'var(--c-other)');

export const GOAL_STYLE: Record<GoalCategory, { icon: LucideIcon; color: string }> = {
  personal: { icon: Star, color: 'var(--c-goals)' },
  health: { icon: HeartPulse, color: 'var(--c-projects)' },
  career: { icon: Briefcase, color: 'var(--c-sleep)' },
  learning: { icon: BookOpen, color: 'var(--c-water)' },
  finance: { icon: PiggyBank, color: 'var(--c-money)' },
  relations: { icon: Users, color: 'var(--c-habits)' },
};
export const goalStyle = (c: GoalCategory) => GOAL_STYLE[c] || GOAL_STYLE.personal;
