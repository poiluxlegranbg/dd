import { useState, type CSSProperties } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, FolderKanban, Minus, NotebookPen, Pencil, Plus, Target, Trash2, TrendingUp, Wallet } from 'lucide-react';
import { useApp } from '../app-context';
import { CapitalForm, GoalForm, ProjectForm, TxForm } from '../components/forms';
import { LineChart } from '../components/LineChart';
import { SpendBreakdown } from '../components/Spend';
import { FixedSplit, MonthCompare, SavingsRate } from '../components/MoneyViz';
import { Kpis, PageHead } from '../components/PageHead';
import { Bars, Empty, Progress, Segmented } from '../components/ui';
import {
  capitalSeries,
  getDay,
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
import { addMonths, daysInMonth, diffDays, lastDays, monthLabel, monthOf, relativeDay, shortDate, todayKey } from '../lib/date';
import { compactMoney, money, num, pct } from '../lib/format';
import { GOAL_CAT_LABEL, PROJECT_STATUS, PROJECT_STATUS_LABEL } from '../lib/labels';
import type { Project, ProjectStatus, Transaction } from '../lib/types';
import { capitalPoints } from '../widgets/Widgets';
import { bumpGoal, goalStep, GoalTrail } from '../components/GoalViz';
import { projectColor, ProjectRing, TaskBlocks } from '../components/ProjectViz';
import { catColor, catIcon, goalStyle } from '../lib/icons';
import { DayGlance, Ephemeride, JournalNote, WeekNotes } from '../components/Journal';

const style = (c: string) => ({ '--mc': c }) as CSSProperties;

/* ================= Ma journée ================= */
export function JournalPage() {
  const { date, today, setDate } = useApp();
  const docs = useDocs();
  const end = date > today ? today : date;
  const days = lastDays(end, 60);
  const entries = [...days].reverse().filter((k) => getDay(docs, k).journal);
  const last30 = lastDays(end, 30).filter((k) => getDay(docs, k).journal).length;

  return (
    <div className="page" style={style('var(--c-journal)')}>
      <PageHead id="journal" sub="Une phrase pour résumer ta journée, et le plaisir de relire les précédentes." dated />
      <section className="card journal-day">
        <h2 className="card-title">{relativeDay(date, today)}</h2>
        <div className="jn-head">
          <Ephemeride date={date} />
          <div className="jn-side">
            <DayGlance date={date} />
            <WeekNotes date={date} />
          </div>
        </div>
        <JournalNote key={date} date={date} rows={5} />
        <p className="muted small">
          Le texte est gardé en brouillon tant que tu n’as pas appuyé sur « Ajouter ma note ». {last30} jour{last30 > 1 ? 's' : ''} écrit{last30 > 1 ? 's' : ''} sur les 30 derniers.
        </p>
      </section>
      <section className="card">
        <h2 className="card-title">Mes journées</h2>
        {entries.length ? (
          <ul className="journal-list">
            {entries.map((k) => (
              <li key={k}>
                <button type="button" onClick={() => setDate(k)} aria-current={k === date ? 'date' : undefined}>
                  <NotebookPen aria-hidden="true" className="j-ico" />
                  <span className="j-date">{relativeDay(k, today)}</span>
                  <span className="j-text">{getDay(docs, k).journal}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon={NotebookPen} color="var(--c-journal)" title="Pas encore de journée écrite" text="Une phrase chaque soir suffit." />
        )}
      </section>
    </div>
  );
}

/* ================= Objectifs ================= */
export function GoalsPage() {
  const { openSheet, toast } = useApp();
  const docs = useDocs();
  const goals = getGoals(docs);
  const [filter, setFilter] = useState<'active' | 'done'>('active');
  const today = todayKey();
  const shown = goals
    .filter((g) => (filter === 'active' ? !g.doneAt : !!g.doneAt))
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  const active = goals.filter((g) => !g.doneAt);
  const avg = active.length ? active.reduce((a, g) => a + goalProgress(g), 0) / active.length : 0;
  const bump = (id: string, delta: number, title: string) => {
    const next = bumpGoal(goals, id, delta);
    const was = goals.find((g) => g.id === id)?.doneAt;
    setGoals(next);
    if (!was && next.find((g) => g.id === id)?.doneAt) toast(`Objectif atteint : ${title} !`);
  };

  return (
    <div className="page" style={style('var(--c-goals)')}>
      <PageHead id="goals" sub="Des objectifs mesurables, et l'avancée visible d'un coup d'œil.">
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <GoalForm onClose={c} />)}>
          <Plus /> Nouvel objectif
        </button>
      </PageHead>
      <Kpis
        items={[
          { label: 'En cours', value: active.length },
          { label: 'Atteints', value: goals.length - active.length },
          { label: 'Avancement moyen', value: active.length ? pct(avg) : '–' },
        ]}
      />
      <Segmented
        label="Filtrer les objectifs"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'active', label: 'En cours' },
          { value: 'done', label: 'Atteints' },
        ]}
      />
      {shown.length ? (
        <div className="grid">
          {shown.map((g) => {
            const step = goalStep(g);
            const left = g.deadline ? diffDays(today, g.deadline) : null;
            return (
              <article key={g.id} className={`card goal${g.doneAt ? ' won' : ''}`} style={{ '--gc': goalStyle(g.category).color } as CSSProperties}>
                <div className="gtop">
                  <span className="g-cat">
                    <span className="gr-ico" aria-hidden="true">
                      {(() => {
                        const Icon = goalStyle(g.category).icon;
                        return <Icon strokeWidth={2.3} />;
                      })()}
                    </span>
                    {GOAL_CAT_LABEL[g.category]}
                  </span>
                  <button type="button" className="icon-btn" aria-label={`Modifier ${g.title}`} onClick={() => openSheet((c) => <GoalForm edit={g} onClose={c} />)}>
                    <Pencil />
                  </button>
                </div>
                <h3>{g.title}</h3>
                <p className="stat">
                  <b className="big">{num(g.current)}</b>
                  <span className="muted">
                    {' '}
                    / {num(g.target)} {g.unit}
                  </span>
                </p>
                <GoalTrail ratio={goalProgress(g)} color={goalStyle(g.category).color} done={!!g.doneAt} label={`${g.title} : ${num(g.current)} sur ${num(g.target)} ${g.unit}`} />
                <div className="w-foot">
                  <span className="muted small">
                    {g.doneAt
                      ? `Atteint le ${shortDate(g.doneAt)}`
                      : left === null
                        ? `${pct(goalProgress(g))} · sans échéance`
                        : left >= 0
                          ? `${pct(goalProgress(g))} · encore ${left} j`
                          : `${pct(goalProgress(g))} · échéance passée`}
                  </span>
                  {!g.doneAt ? (
                    <span className="btn-row tight">
                      <button type="button" className="icon-btn" aria-label={`Retirer ${step}`} onClick={() => bump(g.id, -step, g.title)}>
                        <Minus />
                      </button>
                      <button type="button" className="btn soft small" aria-label={`Ajouter ${step} ${g.unit}`} onClick={() => bump(g.id, step, g.title)}>
                        +{num(step)}
                      </button>
                      <button type="button" className="icon-btn" aria-label={`Marquer ${g.title} comme atteint`} onClick={() => bump(g.id, g.target - g.current, g.title)}>
                        <Check />
                      </button>
                    </span>
                  ) : (
                    <button type="button" className="btn ghost small" onClick={() => setGoals(goals.map((x) => (x.id === g.id ? { ...x, doneAt: undefined, current: Math.min(x.current, x.target - goalStep(x)) } : x)))}>
                      Rouvrir
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty
          icon={Target}
          color="var(--c-goals)"
          title={filter === 'active' ? 'Aucun objectif en cours' : 'Pas encore d’objectif atteint'}
          text="Ex. courir 10 km, lire 12 livres, épargner 3 000 €."
          action={
            <button type="button" className="btn soft" onClick={() => openSheet((c) => <GoalForm onClose={c} />)}>
              <Plus /> Créer un objectif
            </button>
          }
        />
      )}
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
