import { useEffect, useState, type CSSProperties } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, FolderKanban, Pencil, Plus, Target, Trash2, TrendingUp, Wallet } from 'lucide-react';
import { useApp } from '../app-context';
import { CapitalForm, GoalForm, ProjectForm, TxForm } from '../components/forms';
import { LineChart } from '../components/LineChart';
import { SpendBreakdown } from '../components/Spend';
import { FixedSplit, MonthCompare, SavingsRate } from '../components/MoneyViz';
import { Kpis, PageHead } from '../components/PageHead';
import { Bars, Empty, Progress, Segmented } from '../components/ui';
import {
  capitalSeries,
  getGoals,
  getMonthTx,
  getProjects,
  getSettings,
  goalProgress,
  moneyTotals,
  monthCompare,
  monthStats,
  projectProgress,
  setGoals,
  setProjects,
  uid,
  useDocs,
} from '../lib/data';
import { addMonths, daysInMonth, diffDays, monthLabel, monthOf, relativeDay, shortDate, todayKey } from '../lib/date';
import { compactMoney, money } from '../lib/format';
import { PROJECT_STATUS, PROJECT_STATUS_LABEL } from '../lib/labels';
import type { Project, ProjectStatus, Transaction } from '../lib/types';
import { capitalPoints } from '../widgets/Widgets';
import { bumpGoal, goalStep } from '../components/GoalViz';
import { AltitudeLadder, Ascent, campOf, ExpedCard, ExpedStats, MountainBackdrop, SummitParty, useDayPhase } from '../components/MountainViz';
import { projectColor, ProjectRing, TaskBlocks } from '../components/ProjectViz';
import { catColor, catIcon } from '../lib/icons';
import { DayLibrary, LibraryBackdrop, Lectern } from '../components/JournalViz';

const style = (c: string) => ({ '--mc': c }) as CSSProperties;

/* ================= Ma journée ================= */
export function JournalPage() {
  const { date, today, setDate } = useApp();
  // un livre touché dans la bibliothèque s'ouvre sur le pupitre
  const open = (k: string) => {
    setDate(k);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  return (
    <div className="page jp" style={style('var(--c-journal)')}>
      <LibraryBackdrop />
      <PageHead id="journal" sub="Écris ta journée dans le livre du pupitre : chaque jour devient un livre de ta bibliothèque." dated />
      <Lectern date={date} today={today} onDate={setDate} />
      <DayLibrary date={date} today={today} onPick={open} />
    </div>
  );
}

/* ================= Objectifs ================= */
export function GoalsPage() {
  const { openSheet } = useApp();
  const docs = useDocs();
  const goals = getGoals(docs);
  const [filter, setFilter] = useState<'active' | 'done'>('active');
  const [flash, setFlash] = useState<{ id: string; name: string; k: number } | null>(null);
  const [party, setParty] = useState<string | null>(null);
  const shown = goals
    .filter((g) => (filter === 'active' ? !g.doneAt : !!g.doneAt))
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  const order = goals.filter((g) => !g.doneAt).map((g) => g.id);
  const bump = (id: string, delta: number) => {
    const before = goals.find((g) => g.id === id);
    const next = bumpGoal(goals, id, delta);
    const after = next.find((g) => g.id === id);
    setGoals(next);
    if (!before || !after) return;
    // un camp franchi ou le sommet atteint
    if (!before.doneAt && after.doneAt) setParty(id);
    else {
      const c0 = campOf(goalProgress(before));
      const c1 = campOf(goalProgress(after));
      if (c1 > c0) setFlash({ id, name: ['Camp de base', 'Camp 1', 'Camp 2', 'Camp 3'][c1], k: Date.now() });
    }
  };
  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 2600);
    return () => window.clearTimeout(t);
  }, [flash]);
  const pick = (id: string) => {
    setFilter('active');
    window.setTimeout(() => document.getElementById(`goal-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  };
  const partyGoal = party ? goals.find((g) => g.id === party) : null;
  const phase = useDayPhase();

  return (
    <div className={`page gp t-${phase}`} style={style('var(--c-goals)')}>
      <MountainBackdrop phase={phase} />
      <PageHead id="goals" sub="Chaque objectif est une ascension : grimpe camp après camp et plante ton drapeau au sommet.">
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <GoalForm onClose={c} />)}>
          <Plus /> Nouvelle expédition
        </button>
      </PageHead>
      <Ascent goals={goals} onPick={pick} />
      <ExpedStats goals={goals} />
      {goals.length ? <AltitudeLadder goals={goals} /> : null}
      <Segmented
        label="Filtrer les objectifs"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'active', label: 'En ascension' },
          { value: 'done', label: 'Sommets conquis' },
        ]}
      />
      {shown.length ? (
        <div className="grid">
          {shown.map((g) => (
            <ExpedCard
              key={g.id}
              g={g}
              n={order.indexOf(g.id) + 1}
              onBump={(d) => bump(g.id, d)}
              onEdit={() => openSheet((c) => <GoalForm edit={g} onClose={c} />)}
              onReopen={() => setGoals(goals.map((x) => (x.id === g.id ? { ...x, doneAt: undefined, current: Math.min(x.current, x.target - goalStep(x)) } : x)))}
              flash={flash && flash.id === g.id ? flash.name : null}
            />
          ))}
        </div>
      ) : (
        <Empty
          icon={Target}
          color="var(--c-goals)"
          title={filter === 'active' ? 'Aucune expédition en cours' : 'Pas encore de sommet conquis'}
          text="Ex. courir 10 km, lire 12 livres, épargner 3 000 €."
          action={
            <button type="button" className="btn soft" onClick={() => openSheet((c) => <GoalForm onClose={c} />)}>
              <Plus /> Préparer une expédition
            </button>
          }
        />
      )}
      {partyGoal ? <SummitParty g={partyGoal} onClose={() => setParty(null)} /> : null}
    </div>
  );
}

/* ================= Argent ================= */
export function MoneyPage() {
  const { date, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const [month, setMonth] = useState(monthOf(date));
  const list = getMonthTx(docs, month);
  const t = moneyTotals(list);
  const prev = moneyTotals(getMonthTx(docs, addMonths(month, -1)));
  const cur = monthOf(todayKey());
  const nDays = month === cur ? Number(todayKey().slice(8)) : daysInMonth(month);
  const daily = Array.from({ length: daysInMonth(month) }, (_, i) => {
    const k = `${month}-${String(i + 1).padStart(2, '0')}`;
    const v = list.filter((x) => x.kind === 'expense' && x.date === k).reduce((a, x) => a + x.amount, 0);
    return { key: k, label: String(i + 1), value: v, tip: `${shortDate(k)} · ${money(v, s.currency)}`, current: k === todayKey() };
  });
  const byDate = new Map<string, Transaction[]>();
  for (const x of [...list].sort((a, b) => b.date.localeCompare(a.date))) byDate.set(x.date, [...(byDate.get(x.date) || []), x]);
  const series = capitalSeries(docs, todayKey(), 12);
  const capital = series.length ? series[series.length - 1].value : 0;
  const yearAgo = series.length > 1 ? series[0].value : capital;
  const m = (v: number) => money(v, s.currency, false);
  const saved = t.income > 0 ? (t.income - t.expense) / t.income : 0;
  const st = monthStats(list);
  const cmp = monthCompare(docs, month, todayKey());
  const prevName = monthLabel(cmp.prevMonth).replace(/ \d{4}$/, '').toLowerCase();

  return (
    <div className="page" style={style('var(--c-money)')}>
      <PageHead id="money" sub="Ton capital qui évolue, et ce que tu gagnes et dépenses chaque mois.">
        <button type="button" className="btn ghost" onClick={() => openSheet((c) => <TxForm kind="income" onClose={c} />)}>
          <Plus /> Revenu
        </button>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <TxForm onClose={c} />)}>
          <Plus /> Dépense
        </button>
      </PageHead>
      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Mon capital</h2>
          <button type="button" className="btn ghost small" onClick={() => openSheet((c) => <CapitalForm onClose={c} />)}>
            <Pencil /> {s.capitalStartDate ? 'Point de départ' : 'Renseigner'}
          </button>
        </div>
        {s.capitalStartDate ? (
          <>
            <p className="stat">
              <b className="big">{m(capital)}</b>
              <span className="muted">
                {series.length > 1 ? `${capital - yearAgo >= 0 ? '+' : '−'}${m(Math.abs(capital - yearAgo))} depuis ${series[0].date === s.capitalStartDate ? 'le départ' : `fin ${monthLabel(series[0].month).toLowerCase()}`}` : ''}
              </span>
            </p>
            <LineChart data={capitalPoints(series, s.currency)} color="var(--c-money)" height={200} format={(v) => compactMoney(v, s.currency)} label="Évolution de mon capital" />
            <p className="muted small">
              Départ : {m(s.capitalStart)} le {shortDate(s.capitalStartDate)}. La courbe suit tes revenus et tes dépenses notés.
            </p>
          </>
        ) : (
          <Empty
            icon={TrendingUp}
            color="var(--c-money)"
            title="Suis l'évolution de ton capital"
            text="Indique ce que tu possèdes aujourd'hui (comptes + épargne) : chaque revenu et chaque dépense feront évoluer la courbe."
            action={
              <button type="button" className="btn soft" onClick={() => openSheet((c) => <CapitalForm onClose={c} />)}>
                <Plus /> Capital de départ
              </button>
            }
          />
        )}
      </section>
      <div className="datenav">
        <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label="Mois précédent">
          <ChevronLeft />
        </button>
        <div className="datenav-label">
          <b>{monthLabel(month)}</b>
        </div>
        <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, 1))} aria-label="Mois suivant" disabled={month >= cur}>
          <ChevronRight />
        </button>
      </div>
      <section className="card">
        <h2 className="card-title">Focus du mois</h2>
        <div className="mf-big">
          <div>
            <span className="label">Gagné</span>
            <b className="big pos">{m(t.income)}</b>
          </div>
          <div>
            <span className="label">Dépensé</span>
            <b className="big">{m(t.expense)}</b>
          </div>
          <div>
            <span className="label">{t.balance >= 0 ? 'Mis de côté' : 'Dépassement'}</span>
            <b className={t.balance >= 0 ? 'big' : 'big neg'}>{m(Math.abs(t.balance))}</b>
            {t.income > 0 ? <small className="muted">{Math.round(saved * 100)} % de tes revenus</small> : null}
          </div>
        </div>
        <SpendBreakdown list={list} currency={s.currency} />
      </section>
      <div className="cols">
        <section className="card">
          <h2 className="card-title">Mon épargne</h2>
          <SavingsRate st={st} goalPct={s.savingsGoal} currency={s.currency} />
        </section>
        <section className="card wide">
          <h2 className="card-title">Fixes et variables</h2>
          <FixedSplit st={st} currency={s.currency} />
        </section>
      </div>
      <section className="card">
        <h2 className="card-title">Par rapport à {prevName}</h2>
        <MonthCompare cmp={cmp} currency={s.currency} />
      </section>
      <Kpis
        items={[
          { label: 'Reste du budget', value: money(s.monthlyBudget - t.expense, s.currency, false), note: `sur ${money(s.monthlyBudget, s.currency, false)}` },
          { label: 'Par jour', value: nDays ? money(t.expense / nDays, s.currency, false) : '–', note: 'dépensés en moyenne' },
          { label: 'Mois dernier', value: money(prev.expense, s.currency, false), note: 'de dépenses au total' },
        ]}
      />
      <Progress value={t.expense / Math.max(1, s.monthlyBudget)} color={t.expense > s.monthlyBudget ? 'var(--bad)' : 'var(--c-money)'} label="Budget dépensé" />
      <section className="card">
        <h2 className="card-title">Dépenses par jour</h2>
        <Bars data={daily} color="var(--c-money)" height={150} />
      </section>
      <section className="card">
        <h2 className="card-title">Opérations</h2>
        {byDate.size ? (
          <div className="tx-days">
            {[...byDate.entries()].map(([d, items]) => (
              <div key={d} className="tx-day">
                <h3>{relativeDay(d)}</h3>
                <ul className="entries">
                  {items.map((x) => (
                    <li key={x.id}>
                      <button type="button" className="tx-btn" onClick={() => openSheet((c) => <TxForm edit={x} onClose={c} />)}>
                        {(() => {
                          const Icon = catIcon(x.category);
                          return (
                            <span className="dn-ico tx-ico" style={{ '--sc': catColor(x.category, x.kind === 'income') } as CSSProperties} aria-hidden="true">
                              <Icon />
                            </span>
                          );
                        })()}
                        <b>{x.label}</b>
                        <span className="muted">{x.category}</span>
                        <span className={x.kind === 'income' ? 'amount pos' : 'amount'}>
                          {x.kind === 'income' ? '+' : '−'}
                          {money(x.amount, s.currency)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <Empty icon={Wallet} color="var(--c-money)" title="Aucune opération" text="Ajoute tes dépenses au fil de l'eau : 10 secondes chacune." />
        )}
      </section>
    </div>
  );
}

/* ================= Projets ================= */
function ProjectCard({ p, projects }: { p: Project; projects: Project[] }) {
  const { openSheet, undoable } = useApp();
  const [text, setText] = useState('');
  const save = (next: Project) => setProjects(projects.map((x) => (x.id === p.id ? next : x)));
  const ratio = projectProgress(p);
  const today = todayKey();
  const left = p.deadline ? diffDays(today, p.deadline) : null;
  return (
    <article className="card project" style={{ '--pc': projectColor(p, projects) } as CSSProperties}>
      <div className="gtop">
        <span className={`tag st-${p.status}`}>{PROJECT_STATUS_LABEL[p.status]}</span>
        <button type="button" className="icon-btn" aria-label={`Modifier ${p.name}`} onClick={() => openSheet((c) => <ProjectForm edit={p} onClose={c} />)}>
          <Pencil />
        </button>
      </div>
      <h3>{p.name}</h3>
      {p.description ? <p className="muted small">{p.description}</p> : null}
      <div className="pj-top" role="group" aria-label={`Avancement de ${p.name} : ${Math.round(ratio * 100)} %`}>
        <ProjectRing ratio={ratio} color={projectColor(p, projects)} size={60} />
        <div className="pj-txt">
          <TaskBlocks tasks={p.tasks} max={24} />
          <small>
            {(() => {
              const n = p.tasks.filter((t) => t.done).length;
              return p.tasks.length ? `${n} tâche${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''} sur ${p.tasks.length}` : 'Pas encore de tâche';
            })()}
          </small>
        </div>
      </div>
      {p.deadline ? (
        <p className="muted small deadline">
          <CalendarDays aria-hidden="true" /> {shortDate(p.deadline)}
          {left !== null && p.status !== 'done' ? (left >= 0 ? ` · J-${left}` : ' · en retard') : ''}
        </p>
      ) : null}
      <ul className="tasks">
        {p.tasks.map((t) => (
          <li key={t.id} className={t.done ? 'done' : ''}>
            <label>
              <input
                type="checkbox"
                checked={t.done}
                onChange={() => save({ ...p, tasks: p.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done, doneAt: !x.done ? today : undefined } : x)) })}
              />
              <span>{t.text}</span>
            </label>
            <button
              type="button"
              className="icon-btn tiny"
              aria-label={`Supprimer la tâche ${t.text}`}
              onClick={() => undoable(['projects'], 'Tâche supprimée', () => save({ ...p, tasks: p.tasks.filter((x) => x.id !== t.id) }))}
            >
              <Trash2 />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          save({ ...p, tasks: [...p.tasks, { id: uid(), text: text.trim(), done: false }] });
          setText('');
        }}
      >
        <label className="sr" htmlFor={`task-${p.id}`}>
          Nouvelle tâche pour {p.name}
        </label>
        <input id={`task-${p.id}`} placeholder="Nouvelle tâche" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" className="btn soft" aria-label="Ajouter la tâche">
          <Plus />
        </button>
      </form>
    </article>
  );
}

export function ProjectsPage() {
  const { openSheet } = useApp();
  const docs = useDocs();
  const projects = getProjects(docs);
  const [filter, setFilter] = useState<ProjectStatus | 'all'>('active');
  const shown = projects.filter((p) => filter === 'all' || p.status === filter);
  const openTasks = projects.filter((p) => p.status === 'active').reduce((a, p) => a + p.tasks.filter((t) => !t.done).length, 0);
  const doneWeek = projects.reduce((a, p) => a + p.tasks.filter((t) => t.doneAt && diffDays(t.doneAt, todayKey()) < 7).length, 0);
  return (
    <div className="page" style={style('var(--c-projects)')}>
      <PageHead id="projects" sub="Découpe tes projets en tâches simples et coche au fur et à mesure.">
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <ProjectForm onClose={c} />)}>
          <Plus /> Nouveau projet
        </button>
      </PageHead>
      <Kpis
        items={[
          { label: 'Projets en cours', value: projects.filter((p) => p.status === 'active').length },
          { label: 'Tâches à faire', value: openTasks },
          { label: 'Tâches faites (7 j)', value: doneWeek },
        ]}
      />
      <div className="scroll">
        <Segmented
          label="Filtrer par statut"
          value={filter}
          onChange={setFilter}
          options={[...PROJECT_STATUS, { value: 'all' as const, label: 'Tous' }].map((o) => ({
            ...o,
            label: `${o.label} (${o.value === 'all' ? projects.length : projects.filter((p) => p.status === o.value).length})`,
          }))}
        />
      </div>
      {shown.length ? (
        <div className="grid">
          {shown.map((p) => (
            <ProjectCard key={p.id} p={p} projects={projects} />
          ))}
        </div>
      ) : (
        <Empty
          icon={FolderKanban}
          color="var(--c-projects)"
          title="Aucun projet ici"
          text="Un voyage, un déménagement, un side-project, un potager…"
          action={
            <button type="button" className="btn soft" onClick={() => openSheet((c) => <ProjectForm onClose={c} />)}>
              <Plus /> Créer un projet
            </button>
          }
        />
      )}
    </div>
  );
}
