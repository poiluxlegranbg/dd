// Sommeil : « Mon ciel », le ciel étoilé à collectionner.
//   - chaque nuit où l'objectif de sommeil est atteint allume une étoile (place fixée par la date) ;
//   - cette nuit-là, un trésor du ciel est tiré au sort selon sa rareté (le tirage dépend de la date) ;
//   - plusieurs bonnes nuits d'affilée dessinent des constellations à débloquer.
import { getDay, getSettings, sleepOf } from './data';
import { addDays, todayKey } from './date';
import type { Docs } from './store';
import type { DateKey } from './types';

/** La nuit qui se termine le matin de `date` a-t-elle atteint l'objectif ? */
export const nightReached = (docs: Docs, date: DateKey) => {
  const h = sleepOf(getDay(docs, date));
  return h > 0 && h >= getSettings(docs).sleepGoal;
};

/* ---------- Les trésors du ciel ---------- */
export type SkyTier = 'commun' | 'peu' | 'rare' | 'epique' | 'legende';
export type SkyShape = 'star' | 'double' | 'shooting' | 'planet' | 'ringed' | 'comet' | 'nebula' | 'aurora' | 'rain' | 'eclipse' | 'galaxy' | 'moon';
export interface SkyKind {
  id: string;
  name: string;
  tier: SkyTier;
  shape: SkyShape;
  c1: string;
  c2: string;
}
export const SKY_TIERS: { id: SkyTier; label: string; pct: number; color: string }[] = [
  { id: 'commun', label: 'Commun', pct: 55, color: '#8b97ad' },
  { id: 'peu', label: 'Peu commun', pct: 27, color: '#22a861' },
  { id: 'rare', label: 'Rare', pct: 12, color: '#2a86f0' },
  { id: 'epique', label: 'Épique', pct: 5, color: '#7a56ff' },
  { id: 'legende', label: 'Légendaire', pct: 1, color: '#f0a800' },
];
export const SKY_TIER = Object.fromEntries(SKY_TIERS.map((t) => [t.id, t])) as Record<SkyTier, (typeof SKY_TIERS)[number]>;

export const SKY_KINDS: SkyKind[] = [
  { id: 'blanche', name: 'Étoile blanche', tier: 'commun', shape: 'star', c1: '#ffffff', c2: '#c9d6ff' },
  { id: 'bleue', name: 'Étoile bleue', tier: 'commun', shape: 'star', c1: '#bfe3ff', c2: '#5aa8ff' },
  { id: 'doree', name: 'Étoile dorée', tier: 'commun', shape: 'star', c1: '#fff1b8', c2: '#ffc93c' },
  { id: 'rouge', name: 'Naine rouge', tier: 'commun', shape: 'star', c1: '#ffc2a8', c2: '#ff6a4a' },
  { id: 'double', name: 'Étoile double', tier: 'peu', shape: 'double', c1: '#fff6d8', c2: '#8fd0ff' },
  { id: 'filante', name: 'Étoile filante', tier: 'peu', shape: 'shooting', c1: '#ffffff', c2: '#ffd36e' },
  { id: 'planete-rouge', name: 'Planète rouge', tier: 'peu', shape: 'planet', c1: '#ff9a6a', c2: '#c8452c' },
  { id: 'comete', name: 'Comète', tier: 'rare', shape: 'comet', c1: '#e8fbff', c2: '#5fd6ff' },
  { id: 'anneaux', name: 'Planète à anneaux', tier: 'rare', shape: 'ringed', c1: '#ffe2a6', c2: '#d29a4a' },
  { id: 'lune-bleue', name: 'Lune bleue', tier: 'rare', shape: 'moon', c1: '#d8ecff', c2: '#7fb2ff' },
  { id: 'nebuleuse', name: 'Nébuleuse', tier: 'epique', shape: 'nebula', c1: '#ff7ad9', c2: '#6a5cff' },
  { id: 'aurore', name: 'Aurore boréale', tier: 'epique', shape: 'aurora', c1: '#5dffb0', c2: '#4ad0ff' },
  { id: 'pluie', name: 'Pluie d’étoiles filantes', tier: 'epique', shape: 'rain', c1: '#ffffff', c2: '#ffb347' },
  { id: 'eclipse', name: 'Éclipse', tier: 'legende', shape: 'eclipse', c1: '#ffd36e', c2: '#ff7a2e' },
  { id: 'galaxie', name: 'Galaxie spirale', tier: 'legende', shape: 'galaxy', c1: '#ffe9ff', c2: '#a27bff' },
];
export const SKY_KIND = Object.fromEntries(SKY_KINDS.map((k) => [k.id, k])) as Record<string, SkyKind>;

/* ---------- Les constellations (séries de bonnes nuits) ---------- */
export interface Constellation {
  id: string;
  name: string;
  streak: number;
  /** étoiles (0 → 100 dans leur cadre) et traits entre elles */
  stars: [number, number][];
  lines: [number, number][];
  /** place dans le grand ciel (0 → 100) et taille du cadre */
  at: [number, number];
  size: number;
}
export const CONSTELLATIONS: Constellation[] = [
  { id: 'cassiopee', name: 'Cassiopée', streak: 3, at: [14, 14], size: 20, stars: [[0, 30], [25, 70], [50, 40], [75, 80], [100, 35]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  {
    id: 'grande-ourse',
    name: 'Grande Ourse',
    streak: 5,
    at: [60, 10],
    size: 28,
    stars: [[0, 20], [20, 26], [38, 36], [55, 46], [60, 80], [92, 86], [96, 52]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
  },
  {
    id: 'orion',
    name: 'Orion',
    streak: 7,
    at: [34, 40],
    size: 24,
    stars: [[20, 0], [80, 6], [42, 46], [52, 50], [62, 54], [14, 100], [86, 94]],
    lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]],
  },
  { id: 'lyre', name: 'Lyre', streak: 10, at: [78, 44], size: 14, stars: [[50, 0], [30, 40], [70, 40], [24, 100], [76, 100]], lines: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4]] },
  {
    id: 'cygne',
    name: 'Cygne',
    streak: 14,
    at: [8, 50],
    size: 24,
    stars: [[50, 0], [50, 36], [50, 64], [50, 100], [0, 34], [100, 42]],
    lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5]],
  },
  {
    id: 'scorpion',
    name: 'Scorpion',
    streak: 21,
    at: [56, 66],
    size: 30,
    stars: [[0, 10], [10, 0], [18, 22], [30, 40], [44, 58], [58, 70], [74, 76], [88, 70], [96, 56], [90, 44]],
    lines: [[1, 2], [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]],
  },
  {
    id: 'dragon',
    name: 'Dragon',
    streak: 30,
    at: [24, 70],
    size: 28,
    stars: [[0, 60], [14, 40], [30, 46], [40, 24], [58, 18], [72, 34], [84, 56], [100, 64], [92, 86]],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]],
  },
];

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

/** Le trésor tiré une nuit donnée (objectif atteint). */
export function nightTreasure(date: DateKey): SkyKind {
  const r = rng('sky-' + date);
  let x = r() * 100;
  let tier: SkyTier = 'commun';
  for (const t of SKY_TIERS) {
    if (x < t.pct) {
      tier = t.id;
      break;
    }
    x -= t.pct;
  }
  const pool = SKY_KINDS.filter((k) => k.tier === tier);
  return pool[Math.floor(r() * pool.length)];
}

export interface SkyStar {
  date: DateKey;
  kind: SkyKind;
  /** place dans le grand ciel (0 → 100) */
  x: number;
  y: number;
  hours: number;
  quality: number;
}
export interface SkyState {
  today: DateKey;
  stars: SkyStar[];
  streak: number;
  best: number;
  /** constellations débloquées, avec la date de la nuit qui les a dessinées */
  unlocked: { c: Constellation; date: DateKey }[];
}

const cache = new WeakMap<object, SkyState>();

/** Tout le ciel : les étoiles des bonnes nuits, la série en cours et les constellations gagnées. */
export function skyOf(docs: Docs, today: DateKey = todayKey()): SkyState {
  const hit = cache.get(docs);
  if (hit && hit.today === today) return hit;
  let first: DateKey = today;
  for (const k in docs) if (k.startsWith('day-') && k.slice(4) < first) first = k.slice(4);
  const stars: SkyStar[] = [];
  const unlocked: SkyState['unlocked'] = [];
  let streak = 0;
  let best = 0;
  for (let d = first, n = 0; d <= today && n < 3660; d = addDays(d, 1), n++) {
    if (nightReached(docs, d)) {
      streak++;
      best = Math.max(best, streak);
      const r = rng('pos-' + d);
      const day = getDay(docs, d);
      stars.push({ date: d, kind: nightTreasure(d), x: 4 + r() * 92, y: 4 + r() * 80, hours: sleepOf(day), quality: day.sleep?.quality || 3 });
      for (const c of CONSTELLATIONS) if (c.streak === streak && !unlocked.some((u) => u.c.id === c.id)) unlocked.push({ c, date: d });
    } else if (d !== today) streak = 0;
  }
  const out = { today, stars, streak, best, unlocked };
  cache.set(docs, out);
  return out;
}

export const skyRarityText = (k: SkyKind) => `${SKY_TIER[k.tier].label} · ${SKY_TIER[k.tier].pct} %`;
export const skyColor = (k: SkyKind) => SKY_TIER[k.tier].color;

/** Nombre de trésors par sorte. */
export function countByKind(stars: SkyStar[]) {
  const m = new Map<string, { n: number; first: DateKey }>();
  for (const s of stars) {
    const cur = m.get(s.kind.id);
    if (cur) cur.n++;
    else m.set(s.kind.id, { n: 1, first: s.date });
  }
  return m;
}
