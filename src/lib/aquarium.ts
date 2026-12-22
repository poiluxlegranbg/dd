// Hydratation : objectif du jour (qui monte après le sport) et l'aquarium à collectionner.
//   - chaque jour où l'objectif est atteint, on « pêche » un poisson tiré au sort selon sa rareté
//     (le tirage dépend de la date : il ne change pas d'un écran à l'autre) ;
//   - certains animaux ne se gagnent qu'en atteignant une série de jours d'affilée.
import { getDay, waterGoalFor, waterTotal } from './data';
import { addDays, todayKey } from './date';
import type { Docs } from './store';
import type { DateKey } from './types';

export const goalReached = (docs: Docs, date: DateKey) => {
  const day = getDay(docs, date);
  return waterTotal(day) >= waterGoalFor(docs, date, day).goal;
};

/* ---------- Les espèces ---------- */
export type Tier = 'commun' | 'peu' | 'rare' | 'epique' | 'legende';
export type Shape = 'fish' | 'long' | 'round' | 'puffer' | 'shrimp' | 'seahorse' | 'jelly' | 'manta' | 'turtle' | 'dolphin' | 'whale' | 'octopus';
export interface Species {
  id: string;
  name: string;
  tier?: Tier; // tirage au sort
  streak?: number; // ou série de jours nécessaire
  shape: Shape;
  c1: string; // couleur du corps
  c2: string; // dégradé / ventre
  fin: string;
  pattern?: 'stripes' | 'spots' | 'band' | 'line' | 'rainbow';
  pc?: string; // couleur du motif
  size?: number; // taille relative dans l'aquarium
}

export const TIERS: { id: Tier; label: string; pct: number; color: string }[] = [
  { id: 'commun', label: 'Commun', pct: 55, color: '#8b97ad' },
  { id: 'peu', label: 'Peu commun', pct: 27, color: '#22a861' },
  { id: 'rare', label: 'Rare', pct: 12, color: '#2a86f0' },
  { id: 'epique', label: 'Épique', pct: 5, color: '#a855f7' },
  { id: 'legende', label: 'Légendaire', pct: 1, color: '#f0a800' },
];
export const TIER = Object.fromEntries(TIERS.map((t) => [t.id, t])) as Record<Tier, (typeof TIERS)[number]>;
export const STREAK_COLOR = '#ef3b3b';

export const SPECIES: Species[] = [
  // communs
  { id: 'rouge', name: 'Poisson rouge', tier: 'commun', shape: 'fish', c1: '#ff7a1f', c2: '#ffc069', fin: '#ff5a1f' },
  { id: 'guppy', name: 'Guppy', tier: 'commun', shape: 'fish', c1: '#7ad3ff', c2: '#d6f3ff', fin: '#e5308f', pattern: 'spots', pc: '#ffffff', size: 0.8 },
  { id: 'neon', name: 'Néon', tier: 'commun', shape: 'long', c1: '#2a86f0', c2: '#cfe6ff', fin: '#9fd8ff', pattern: 'line', pc: '#ef3b3b', size: 0.7 },
  { id: 'cory', name: 'Corydoras', tier: 'commun', shape: 'fish', c1: '#c9b9a6', c2: '#f2ebe1', fin: '#a8957f', pattern: 'spots', pc: '#5b4a3a', size: 0.8 },
  { id: 'crevette', name: 'Crevette', tier: 'commun', shape: 'shrimp', c1: '#ff8a6b', c2: '#ffd0c0', fin: '#ff6a4b', size: 0.7 },
  // peu communs
  { id: 'clown', name: 'Poisson-clown', tier: 'peu', shape: 'fish', c1: '#ff7a1f', c2: '#ffb347', fin: '#ff6a00', pattern: 'band', pc: '#ffffff' },
  { id: 'ange', name: 'Poisson-ange', tier: 'peu', shape: 'round', c1: '#ffd34d', c2: '#fff3b0', fin: '#f0a800', pattern: 'stripes', pc: '#3a3550' },
  { id: 'chirurgien', name: 'Chirurgien bleu', tier: 'peu', shape: 'fish', c1: '#2a5bd7', c2: '#5b8cff', fin: '#ffd34d', pattern: 'line', pc: '#0d1b4d' },
  { id: 'molly', name: 'Molly noir', tier: 'peu', shape: 'fish', c1: '#3a3550', c2: '#6a6488', fin: '#ffb347', size: 0.85 },
  // rares
  { id: 'discus', name: 'Discus', tier: 'rare', shape: 'round', c1: '#e5308f', c2: '#ff9ac9', fin: '#ff9a3d', pattern: 'stripes', pc: '#ff9a3d' },
  { id: 'hippocampe', name: 'Hippocampe', tier: 'rare', shape: 'seahorse', c1: '#ffb347', c2: '#ffe08a', fin: '#ff8a3d' },
  { id: 'papillon', name: 'Poisson-papillon', tier: 'rare', shape: 'round', c1: '#fff3b0', c2: '#ffffff', fin: '#ffd34d', pattern: 'band', pc: '#2a2a3a' },
  { id: 'globe', name: 'Poisson-globe', tier: 'rare', shape: 'puffer', c1: '#e8d27a', c2: '#fff6d0', fin: '#c9a83a', pattern: 'spots', pc: '#7a6a2a' },
  // épiques
  { id: 'lion', name: 'Poisson-lion', tier: 'epique', shape: 'fish', c1: '#ef3b3b', c2: '#ffd0c0', fin: '#ff8a6b', pattern: 'stripes', pc: '#ffffff', size: 1.1 },
  { id: 'manta', name: 'Raie manta', tier: 'epique', shape: 'manta', c1: '#3a4a7a', c2: '#c9d2ea', fin: '#2a3560', size: 1.5 },
  { id: 'meduse', name: 'Méduse lumineuse', tier: 'epique', shape: 'jelly', c1: '#c084fc', c2: '#f5d0fe', fin: '#e879f9', size: 1.1 },
  // légendaires
  { id: 'koi', name: 'Koï dorée', tier: 'legende', shape: 'long', c1: '#f5c542', c2: '#fff6c2', fin: '#ff9a1f', pattern: 'spots', pc: '#ef3b3b', size: 1.3 },
  { id: 'arc', name: 'Poisson arc-en-ciel', tier: 'legende', shape: 'fish', c1: '#7a56ff', c2: '#ff9ac9', fin: '#22c1a6', pattern: 'rainbow', size: 1.1 },
  // séries
  { id: 'tortue', name: 'Tortue de mer', streak: 7, shape: 'turtle', c1: '#22a861', c2: '#c9a56a', fin: '#5bc489', size: 1.4 },
  { id: 'pieuvre', name: 'Pieuvre', streak: 10, shape: 'octopus', c1: '#ef6a4b', c2: '#ffb39a', fin: '#d84a2b', size: 1.2 },
  { id: 'dauphin', name: 'Dauphin', streak: 14, shape: 'dolphin', c1: '#7aa6d8', c2: '#e6f0fa', fin: '#5b86b8', size: 1.7 },
  { id: 'requin', name: 'Requin-baleine', streak: 30, shape: 'whale', c1: '#3a5a8a', c2: '#c9d6e6', fin: '#2a4570', pattern: 'spots', pc: '#ffffff', size: 2.1 },
  { id: 'baleine', name: 'Baleine bleue', streak: 60, shape: 'whale', c1: '#2a5bd7', c2: '#a9c4f5', fin: '#1d3f9a', size: 2.4 },
  { id: 'kraken', name: 'Kraken', streak: 100, shape: 'octopus', c1: '#7a3bd6', c2: '#d6b8ff', fin: '#5a22b0', size: 2 },
];
export const SPECIE = Object.fromEntries(SPECIES.map((s) => [s.id, s])) as Record<string, Species>;
export const STREAK_SPECIES = SPECIES.filter((s) => s.streak).sort((a, b) => a.streak! - b.streak!);

/* ---------- Tirage (fixé par la date) ---------- */
function rng(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

/** Le poisson pêché un jour donné (objectif atteint). */
export function dailyCatch(date: DateKey): Species {
  const r = rng('aqua-' + date);
  let x = r() * 100;
  let tier: Tier = 'commun';
  for (const t of TIERS) {
    if (x < t.pct) {
      tier = t.id;
      break;
    }
    x -= t.pct;
  }
  const pool = SPECIES.filter((s) => s.tier === tier);
  return pool[Math.floor(r() * pool.length)];
}

export interface Catch {
  date: DateKey;
  species: Species;
  streak?: number; // gagné grâce à une série
}

const cache = new WeakMap<object, { today: DateKey; catches: Catch[]; streak: number }>();

/** Toutes les prises, de la plus ancienne à la plus récente, et la série en cours. */
export function aquariumOf(docs: Docs, today: DateKey = todayKey()): { catches: Catch[]; streak: number } {
  const hit = cache.get(docs);
  if (hit && hit.today === today) return hit;
  let first: DateKey = today;
  for (const k in docs) if (k.startsWith('day-') && k.slice(4) < first) first = k.slice(4);
  const catches: Catch[] = [];
  let streak = 0;
  for (let d = first, n = 0; d <= today && n < 3660; d = addDays(d, 1), n++) {
    if (goalReached(docs, d)) {
      streak++;
      catches.push({ date: d, species: dailyCatch(d) });
      for (const s of STREAK_SPECIES) if (s.streak === streak) catches.push({ date: d, species: s, streak: s.streak });
    } else if (d !== today) streak = 0;
  }
  const out = { today, catches, streak };
  cache.set(docs, out);
  return out;
}

/** Nombre de prises par espèce. */
export function countBySpecies(catches: Catch[]) {
  const m = new Map<string, { n: number; first: DateKey; last: DateKey }>();
  for (const c of catches) {
    const cur = m.get(c.species.id);
    if (cur) {
      cur.n++;
      cur.last = c.date;
    } else m.set(c.species.id, { n: 1, first: c.date, last: c.date });
  }
  return m;
}

export const rarityText = (s: Species) => (s.streak ? `Série de ${s.streak} jours` : `${TIER[s.tier!].label} · ${TIER[s.tier!].pct} %`);
export const rarityColor = (s: Species) => (s.streak ? STREAK_COLOR : TIER[s.tier!].color);
