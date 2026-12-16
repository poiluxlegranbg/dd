// Données d'exemple : 5 semaines de vie plausible, pour découvrir l'app.
// Chargées uniquement à la demande (Réglages → « Charger un exemple »).
import { addDays, lastDays, monthOf, weekday } from './date';
import { DEFAULT_SETTINGS, STARTER_HABITS } from './data';
import type { DayLog, Goal, Habit, Project, Transaction } from './types';

function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function buildDemo(today: string): Record<string, unknown> {
  const r = rng(42);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const docs: Record<string, unknown> = {};
  const start = addDays(today, -34);

  const habits: Habit[] = [
    ...STARTER_HABITS.map((h) => ({ ...h, createdAt: start })),
    { id: 'h-anglais', name: "15 min d'anglais", days: [0, 1, 2, 3, 4], target: 1, createdAt: start },
    { id: 'h-pas', name: '8 000 pas', days: [0, 1, 2, 3, 4, 5, 6], target: 1, createdAt: start },
  ];
  docs.habits = habits;
  docs.settings = { ...DEFAULT_SETTINGS, name: '', kcalGoal: 2200 };

  const sports = [
    { type: 'Course', min: [25, 50], dist: [4, 9] },
    { type: 'Musculation', min: [40, 70] },
    { type: 'Vélo', min: [30, 90], dist: [10, 30] },
    { type: 'Yoga', min: [20, 45] },
    { type: 'Natation', min: [30, 50], dist: [1, 2] },
  ];
  const meals = {
    breakfast: ['Porridge et banane', 'Tartines, café', 'Yaourt, granola, fruits rouges', 'Œufs brouillés et pain complet'],
    lunch: ['Salade de lentilles', 'Poulet, riz et brocolis', 'Sandwich crudités', 'Bowl quinoa et saumon', 'Pâtes au pesto'],
    dinner: ['Soupe de légumes et fromage', 'Omelette et salade', 'Curry de pois chiches', 'Pizza maison', 'Poisson et patate douce'],
    snack: ['Pomme', 'Poignée d’amandes', 'Carré de chocolat', 'Compote'],
  };

  for (const date of lastDays(today, 35)) {
    const wd = weekday(date);
    const isToday = date === today;
    const day: DayLog = { water: [], habits: {}, meals: [], fruitVeg: 0, workouts: [] };

    // eau
    const glasses = isToday ? 4 : 5 + Math.floor(r() * 5);
    for (let i = 0; i < glasses; i++) {
      const h = 8 + Math.floor((i * 13) / glasses);
      day.water.push({ t: `${String(h).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}`, ml: r() < 0.25 ? 500 : 250 });
    }

    // sommeil
    const bedMin = 22 * 60 + 30 + Math.floor(r() * 100) + (wd >= 5 ? 45 : 0);
    const dur = 6.2 * 60 + Math.floor(r() * 140) + (wd >= 5 ? 50 : 0);
    const wake = (bedMin + dur) % 1440;
    const t = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    day.sleep = { bed: t(bedMin), wake: t(wake), quality: Math.min(5, Math.max(2, Math.round(dur / 100 - 0.5 + r()))) };

    // habitudes
    for (const h of habits) {
      if (!h.days.includes(wd)) continue;
      if (isToday && r() < 0.4) continue;
      if (r() < 0.78) day.habits[h.id] = 1;
    }

    // sport (≈ 4 séances / semaine)
    if (!isToday && r() < 0.55) {
      const s = pick(sports);
      const minutes = Math.round((s.min[0] + r() * (s.min[1] - s.min[0])) / 5) * 5;
      day.workouts.push({
        id: `w-${date}`,
        type: s.type,
        minutes,
        intensity: (1 + Math.floor(r() * 3)) as 1 | 2 | 3,
        distance: s.dist ? Math.round((s.dist[0] + r() * (s.dist[1] - s.dist[0])) * 10) / 10 : undefined,
      });
    }

    // repas
    const types = isToday ? (['breakfast', 'lunch'] as const) : (['breakfast', 'lunch', 'dinner'] as const);
    for (const type of types) {
      const name = pick(meals[type]);
      day.meals.push({
        id: `m-${date}-${type}`,
        type,
        name,
        kcal: Math.round((type === 'breakfast' ? 350 : 600) + r() * 250),
        quality: /Pizza|chocolat|Pâtes/.test(name) ? 'treat' : r() < 0.6 ? 'healthy' : 'balanced',
      });
    }
    if (r() < 0.5) day.meals.push({ id: `m-${date}-s`, type: 'snack', name: pick(meals.snack), kcal: 120, quality: 'balanced' });
    day.fruitVeg = isToday ? 2 : 2 + Math.floor(r() * 4);

    // humeur
    day.mood = Math.min(5, Math.max(2, Math.round(2.6 + r() * 2.6)));
    if (wd === 0 || r() < 0.15) day.weight = Math.round((72.8 - (35 - lastDays(today, 35).indexOf(date)) * -0.03 + r() * 0.6) * 10) / 10;
    if (isToday) day.journal = 'Bonne énergie ce matin. Penser à préparer le sac de sport ce soir.';

    docs['day-' + date] = day;
  }

  // argent : mois en cours et précédent
  const cats: [string, number, number, string[]][] = [
    ['Courses', 6, 55, ['Supermarché', 'Marché', 'Boulangerie']],
    ['Transport', 3, 30, ['Essence', 'Pass Navigo', 'Train']],
    ['Loisirs', 3, 35, ['Cinéma', 'Restaurant', 'Concert', 'Livre']],
    ['Abonnements', 1, 15, ['Musique', 'Box internet', 'Salle de sport']],
    ['Santé', 1, 25, ['Pharmacie']],
    ['Shopping', 2, 45, ['Vêtements', 'Maison']],
  ];
  for (const offset of [-1, 0]) {
    const month = monthOf(addDays(today, offset * 30));
    const list: Transaction[] = [];
    const lastDay = offset === 0 ? Number(today.slice(8)) : 28;
    const d = (n: number) => `${month}-${String(Math.min(lastDay, n)).padStart(2, '0')}`;
    list.push({ id: `t-${month}-sal`, date: d(1), kind: 'income', amount: 2350, category: 'Salaire', label: 'Salaire' });
    list.push({ id: `t-${month}-loy`, date: d(2), kind: 'expense', amount: 720, category: 'Logement', label: 'Loyer' });
    for (const [cat, n, avg, labels] of cats) {
      const count = Math.max(1, Math.round((n * lastDay) / 30));
      for (let i = 0; i < count; i++) {
        list.push({
          id: `t-${month}-${cat}-${i}`,
          date: d(1 + Math.floor(r() * lastDay)),
          kind: 'expense',
          amount: Math.round(avg * (0.5 + r()) * 100) / 100,
          category: cat,
          label: pick(labels),
        });
      }
    }
    list.sort((a, b) => a.date.localeCompare(b.date));
    docs['money-' + month] = list;
  }

  const goals: Goal[] = [
    { id: 'g-semi', title: 'Courir un semi-marathon', category: 'health', current: 14, target: 21, unit: 'km', deadline: addDays(today, 120), createdAt: start },
    { id: 'g-epargne', title: 'Épargne de précaution', category: 'finance', current: 2400, target: 5000, unit: '€', deadline: addDays(today, 200), createdAt: start },
    { id: 'g-livres', title: 'Lire 24 livres cette année', category: 'learning', current: 19, target: 24, unit: 'livres', createdAt: start },
    { id: 'g-appel', title: 'Appeler mes grands-parents chaque semaine', category: 'relations', current: 3, target: 4, unit: 'appels', createdAt: start },
  ];
  docs.goals = goals;

  const projects: Project[] = [
    {
      id: 'p-balcon',
      name: 'Potager sur le balcon',
      description: 'Tomates cerises, herbes aromatiques et fraises.',
      status: 'active',
      deadline: addDays(today, 60),
      createdAt: start,
      tasks: [
        { id: 'pt1', text: 'Mesurer le balcon', done: true },
        { id: 'pt2', text: 'Acheter jardinières et terreau', done: true },
        { id: 'pt3', text: 'Choisir les graines', done: false },
        { id: 'pt4', text: 'Installer un récupérateur d’eau', done: false },
      ],
    },
    {
      id: 'p-site',
      name: 'Portfolio en ligne',
      status: 'active',
      createdAt: start,
      tasks: [
        { id: 'ps1', text: 'Sélectionner 8 projets', done: true },
        { id: 'ps2', text: 'Écrire la page « À propos »', done: false },
        { id: 'ps3', text: 'Prendre les photos', done: false },
        { id: 'ps4', text: 'Publier', done: false },
      ],
    },
    { id: 'p-voyage', name: 'Voyage au Portugal', status: 'idea', createdAt: start, tasks: [{ id: 'pv1', text: 'Comparer les dates', done: false }] },
  ];
  docs.projects = projects;
  return docs;
}
