// Données d'exemple : 5 semaines de vie plausible, pour découvrir l'app.
// Chargées uniquement à la demande (Réglages → « Charger un exemple »).
import { addDays, addMonths, lastDays, monthOf, weekday } from './date';
import { DEFAULT_SETTINGS, sessionFor, STARTER_HABITS, STARTER_PROGRAM } from './data';
import type { DayLog, Goal, Habit, MealType, Project, SavedMeal, Transaction } from './types';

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
  const firstMonth = addMonths(monthOf(today), -4);
  docs.settings = { ...DEFAULT_SETTINGS, name: '', v: 3, capitalStart: 5200, capitalStartDate: `${firstMonth}-01` };

  const sports = [
    { type: 'Course', min: [25, 50], dist: [4, 9] },
    { type: 'Musculation', min: [40, 70] },
    { type: 'Vélo', min: [30, 90], dist: [10, 30] },
    { type: 'Yoga', min: [20, 45] },
    { type: 'Natation', min: [30, 50], dist: [1, 2] },
  ];
  // repas pré-écrits avec leurs apports (kcal, protéines, glucides, lipides)
  const library: SavedMeal[] = [
    { id: 'sm-porridge', name: 'Porridge, banane, whey', type: 'breakfast', kcal: 520, protein: 38, carbs: 72, fat: 9 },
    { id: 'sm-oeufs', name: 'Œufs brouillés et pain complet', type: 'breakfast', kcal: 450, protein: 26, carbs: 38, fat: 20 },
    { id: 'sm-bowl', name: 'Bowl poulet, riz, brocolis', type: 'lunch', kcal: 680, protein: 52, carbs: 78, fat: 14 },
    { id: 'sm-saumon', name: 'Saumon, quinoa, légumes', type: 'lunch', kcal: 640, protein: 42, carbs: 55, fat: 26 },
    { id: 'sm-pates', name: 'Pâtes bolognaise', type: 'dinner', kcal: 720, protein: 38, carbs: 92, fat: 20 },
    { id: 'sm-omelette', name: 'Omelette, salade, fromage', type: 'dinner', kcal: 540, protein: 34, carbs: 12, fat: 38 },
    { id: 'sm-skyr', name: 'Skyr et amandes', type: 'snack', kcal: 260, protein: 22, carbs: 14, fat: 12 },
  ];
  docs.mealLibrary = library;
  const byType = (t: MealType) => library.filter((m) => m.type === t);
  const journal = [
    'Grosse journée au travail, mais séance faite le soir : fier de moi.',
    'Balade au parc avec des amis, il faisait enfin beau.',
    'Fatigué, couché tôt. Demain sera meilleur.',
    'Nouveau record au développé couché !',
    'Journée calme, j’ai avancé sur le portfolio.',
  ];
  for (const date of lastDays(today, 35)) {
    const wd = weekday(date);
    const isToday = date === today;
    const day: DayLog = { water: [], habits: {}, meals: [], fruitVeg: 0, workouts: [] };


    // eau : gourdes de 1 L et verres de 40 cl
    const pours = isToday ? [1000, 400] : r() < 0.5 ? [1000, 400, 400, 1000] : [400, 1000, 400, 400];
    pours.forEach((ml, i) => day.water.push({ t: `${String(8 + i * 3).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}`, ml }));

    // sommeil
    const bedMin = 22 * 60 + 30 + Math.floor(r() * 100) + (wd >= 5 ? 45 : 0);
    const dur = 6.2 * 60 + Math.floor(r() * 140) + (wd >= 5 ? 50 : 0);
    const wake = (bedMin + dur) % 1440;
    const t = (m: number) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    day.sleep = { bed: t(bedMin), wake: t(wake), quality: dur > 450 ? 4 : dur > 400 ? (r() < 0.6 ? 3 : 4) : r() < 0.5 ? 2 : 3 };

    // habitudes
    for (const h of habits) {
      if (!h.days.includes(wd)) continue;
      if (isToday && r() < 0.4) continue;
      if (r() < 0.78) day.habits[h.id] = 1;
    }

    // programme : séances prévues, faites environ 3 fois sur 4
    const session = sessionFor(STARTER_PROGRAM, date);
    if (session && !isToday && r() < 0.75) day.training = { sessionId: session.id, done: true };
    // activité libre de temps en temps, plutôt les jours de repos
    if (!isToday && (!session ? r() < 0.5 : r() < 0.1)) {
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
    const types: MealType[] = isToday ? ['breakfast', 'lunch'] : ['breakfast', 'lunch', 'dinner'];
    if (!isToday && r() < 0.6) types.push('snack');
    for (const type of types) {
      const m = pick(byType(type));
      day.meals.push({ id: `m-${date}-${type}`, type, name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat });
    }

    if (wd === 0 || r() < 0.15) day.weight = Math.round((72.8 - (35 - lastDays(today, 35).indexOf(date)) * -0.03 + r() * 0.6) * 10) / 10;
    if (isToday) day.journal = 'Bonne énergie ce matin. Penser à préparer le sac de sport ce soir.';
    else if (r() < 0.35) day.journal = pick(journal);

    docs['day-' + date] = day;
  }

  // argent : mois en cours et précédent
  const cats: [string, number, number, string[]][] = [
    ['Courses', 6, 55, ['Supermarché', 'Marché', 'Boulangerie']],
    ['Transport', 3, 30, ['Essence', 'Pass Navigo', 'Train']],
    ['Loisirs', 3, 35, ['Cinéma', 'Restaurant', 'Concert', 'Livre']],
    ['Restaurants', 2, 28, ['Pizzeria', 'Sushi', 'Burger']],
    ['Santé', 1, 25, ['Pharmacie']],
    ['Shopping', 2, 45, ['Vêtements', 'Maison']],
  ];
  for (const offset of [-4, -3, -2, -1, 0]) {
    const month = addMonths(monthOf(today), offset);
    const list: Transaction[] = [];
    const lastDay = offset === 0 ? Number(today.slice(8)) : 28;
    const d = (n: number) => `${month}-${String(Math.min(lastDay, n)).padStart(2, '0')}`;
    list.push({ id: `t-${month}-sal`, date: d(1), kind: 'income', amount: 2350, category: 'Salaire', label: 'Salaire' });
    if (offset === -2) list.push({ id: `t-${month}-prime`, date: d(15), kind: 'income', amount: 600, category: 'Prime', label: 'Prime' });
    const fixed: [string, number, string, number][] = [
      ['Logement', 720, 'Loyer', 2],
      ['Épargne', 300, 'Virement livret A', 3],
      ['Abonnements', 30, 'Box internet', 4],
      ['Factures', 62, 'Électricité', 5],
      ['Factures', 15, 'Forfait mobile', 6],
      ['Assurances', 18, 'Assurance habitation', 8],
      ['Abonnements', 35, 'Salle de sport', 10],
      ['Abonnements', 11, 'Musique', 12],
    ];
    for (const [cat, amount, label, day] of fixed) {
      if (offset === 0 && day > lastDay) continue;
      list.push({ id: `t-${month}-${label}`, date: d(day), kind: 'expense', amount, category: cat, label });
    }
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
