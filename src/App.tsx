import { useEffect, type CSSProperties } from 'react';
import { Apple, Cloud, CloudOff, Dumbbell, FolderKanban, LayoutGrid, ListChecks, Menu, Moon, NotebookPen, Plus, Target, TrendingDown, TrendingUp } from 'lucide-react';
import { AppProvider, useApp } from './app-context';
import { Chip, Sheet } from './components/ui';
import { Backdrop } from './components/Backdrop';
import { BottleIcon, GlassIcon } from './components/WaterDrop';
import { MealForm, ProjectForm, SleepForm, TxForm, WorkoutForm } from './components/forms';
import { addWater, getSettings, latestWeight, useDocs, useSync } from './lib/data';
import { setGymBodyWeight } from './lib/gym';
import { NAV, type Route } from './lib/modules';
import { Dashboard } from './pages/Dashboard';
import { HabitsPage } from './pages/Habits';
import { FoodPage, SleepPage, SportPage, WaterPage } from './pages/Health';
import { GoalsPage, JournalPage, MoneyPage, ProjectsPage } from './pages/Life';
import { SettingsPage } from './pages/Settings';

const PAGES: Record<Route, () => JSX.Element> = {
  accueil: Dashboard,
  habitudes: HabitsPage,
  sport: SportPage,
  alimentation: FoodPage,
  hydratation: WaterPage,
  sommeil: SleepPage,
  journal: JournalPage,
  objectifs: GoalsPage,
  argent: MoneyPage,
  projets: ProjectsPage,
  reglages: SettingsPage,
};

function useTheme() {
  const docs = useDocs();
  const theme = getSettings(docs).theme;
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') {
      // en mode automatique, on laisse le thème du lecteur (ou du système) décider
      if (root.dataset.userTheme) {
        delete root.dataset.theme;
        delete root.dataset.userTheme;
      }
    } else {
      root.dataset.theme = theme;
      root.dataset.userTheme = '1';
    }
  }, [theme]);
}

function SyncBadge() {
  const sync = useSync();
  if (sync === 'local') return null;
  const ok = sync === 'synced' || sync === 'saving' || sync === 'connecting';
  const label = { connecting: 'Connexion…', synced: 'Synchronisé', saving: 'Enregistrement…', offline: 'Hors ligne', error: 'Synchro en échec', local: '' }[sync];
  return (
    <span className={`sync-badge s-${sync}`} title={label} role="status">
      {ok ? <Cloud aria-hidden="true" /> : <CloudOff aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

function QuickAdd({ onClose }: { onClose: () => void }) {
  const { date, openSheet, toast, go } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const vol = (ml: number) => (ml >= 1000 ? `${String(ml / 1000).replace('.', ',')} L` : `${ml} ml`);
  const items: { label: string; icon: (() => JSX.Element) | typeof Plus; color: string; run: () => void }[] = [
    { label: `Une gourde (${vol(s.bottleSize)})`, icon: BottleIcon, color: 'var(--c-water)', run: () => (addWater(date, s.bottleSize), toast(`Gourde ajoutée · ${vol(s.bottleSize)}`)) },
    { label: `Un verre (${vol(s.glassSize)})`, icon: GlassIcon, color: 'var(--c-water)', run: () => (addWater(date, s.glassSize), toast(`Verre ajouté · ${vol(s.glassSize)}`)) },
    { label: 'Cocher une habitude', icon: ListChecks, color: 'var(--c-habits)', run: () => go('habitudes') },
    { label: 'Séance du programme', icon: Dumbbell, color: 'var(--c-sport)', run: () => go('sport') },
    { label: 'Activité libre', icon: Dumbbell, color: 'var(--c-sport)', run: () => openSheet((c) => <WorkoutForm date={date} onClose={c} />) },
    { label: 'Repas', icon: Apple, color: 'var(--c-food)', run: () => openSheet((c) => <MealForm date={date} onClose={c} />) },
    { label: 'Ma nuit', icon: Moon, color: 'var(--c-sleep)', run: () => openSheet((c) => <SleepForm date={date} onClose={c} />) },
    { label: 'Ma journée en une phrase', icon: NotebookPen, color: 'var(--c-journal)', run: () => go('journal') },
    { label: 'Dépense', icon: TrendingDown, color: 'var(--c-money)', run: () => openSheet((c) => <TxForm date={date} onClose={c} />) },
    { label: 'Revenu', icon: TrendingUp, color: 'var(--c-money)', run: () => openSheet((c) => <TxForm kind="income" date={date} onClose={c} />) },
    { label: 'Objectif mis à jour', icon: Target, color: 'var(--c-goals)', run: () => go('objectifs') },
    { label: 'Projet', icon: FolderKanban, color: 'var(--c-projects)', run: () => openSheet((c) => <ProjectForm onClose={c} />) },
  ];
  return (
    <Sheet title="Ajouter" onClose={onClose}>
      <ul className="quick">
        {items.map((it) => (
          <li key={it.label}>
            <button
              type="button"
              onClick={() => {
                onClose();
                it.run();
              }}
            >
              <Chip icon={it.icon} color={it.color} />
              <span>{it.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

function AllSections({ onClose }: { onClose: () => void }) {
  const { go, route } = useApp();
  return (
    <Sheet title="Rubriques" onClose={onClose}>
      <ul className="quick">
        {NAV.map((n) => (
          <li key={n.route}>
            <button
              type="button"
              aria-current={route === n.route ? 'page' : undefined}
              onClick={() => {
                onClose();
                go(n.route);
              }}
            >
              <Chip icon={n.icon} color={n.color || 'var(--ink)'} />
              <span>{n.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

function Shell() {
  const { route, go, openSheet } = useApp();
  useTheme();
  // poids de corps pour les rangs de musculation (avant le rendu des pages)
  setGymBodyWeight(latestWeight(useDocs()));
  const Page = PAGES[route];
  const tabs: { route: Route; label: string; icon: typeof Plus }[] = [
    { route: 'accueil', label: 'Accueil', icon: LayoutGrid },
    { route: 'habitudes', label: 'Habitudes', icon: ListChecks },
    { route: 'objectifs', label: 'Objectifs', icon: Target },
  ];
  return (
    <div className="app">
      <Backdrop />
      <aside className="side" aria-label="Navigation">
        <div className="brand">
          <img src="./icon.svg" alt="" width={32} height={32} />
          <span>Équilibre</span>
        </div>
        <nav>
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <a key={n.route} href={`#${n.route}`} className={route === n.route ? 'on' : ''} aria-current={route === n.route ? 'page' : undefined} style={{ '--mc': n.color || 'var(--ink)' } as CSSProperties}>
                <Icon aria-hidden="true" />
                <span>{n.label}</span>
              </a>
            );
          })}
        </nav>
        <button type="button" className="btn primary block" onClick={() => openSheet((c) => <QuickAdd onClose={c} />)}>
          <Plus /> Ajouter
        </button>
        <SyncBadge />
      </aside>

      <main className="main" id="contenu">
        <div className="topbar">
          <div className="brand">
            <img src="./icon.svg" alt="" width={28} height={28} />
            <span>Équilibre</span>
          </div>
          <SyncBadge />
        </div>
        <Page key={route} />
      </main>

      <nav className="tabbar" aria-label="Navigation principale">
        {tabs.slice(0, 2).map((t) => (
          <button key={t.route} type="button" className={route === t.route ? 'on' : ''} aria-current={route === t.route ? 'page' : undefined} onClick={() => go(t.route)}>
            <t.icon aria-hidden="true" />
            <span>{t.label}</span>
          </button>
        ))}
        <button type="button" className="fab" onClick={() => openSheet((c) => <QuickAdd onClose={c} />)} aria-label="Ajouter">
          <Plus />
        </button>
        <button type="button" className={route === 'objectifs' ? 'on' : ''} aria-current={route === 'objectifs' ? 'page' : undefined} onClick={() => go('objectifs')}>
          <Target aria-hidden="true" />
          <span>Objectifs</span>
        </button>
        <button type="button" className={!['accueil', 'habitudes', 'objectifs'].includes(route) ? 'on' : ''} onClick={() => openSheet((c) => <AllSections onClose={c} />)}>
          <Menu aria-hidden="true" />
          <span>Plus</span>
        </button>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
