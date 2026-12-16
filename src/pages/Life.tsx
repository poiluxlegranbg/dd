import { useState, type CSSProperties } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, FolderKanban, Minus, NotebookPen, Pencil, Plus, Target, Trash2, Wallet } from 'lucide-react';
import { useApp } from '../app-context';
import { GoalForm, ProjectForm, TxForm } from '../components/forms';
import { MoodPicker, MOOD_ICONS } from '../components/mood';
import { Kpis, PageHead } from '../components/PageHead';
import { Bars, Empty, Progress, Segmented } from '../components/ui';
import {
  getDay,
  getGoals,
  getMonthTx,
  getProjects,
  getSettings,
  goalProgress,
  moneyTotals,
  projectProgress,
  setGoals,
  setProjects,
  uid,
  updateDay,
  useDocs,
} from '../lib/data';
import { addMonths, daysInMonth, diffDays, lastDays, monthLabel, monthOf, relativeDay, shortDate, todayKey } from '../lib/date';
import { money, num, pct } from '../lib/format';
import { GOAL_CAT_LABEL, MOODS, PROJECT_STATUS, PROJECT_STATUS_LABEL } from '../lib/labels';
import type { Project, ProjectStatus, Transaction } from '../lib/types';
import { bumpGoal, goalStep, JournalText } from '../widgets/Widgets';

const style = (c: string) => ({ '--mc': c }) as CSSProperties;

/* ================= Humeur & journal ================= */
export function JournalPage() {
  const { date, today, setDate } = useApp();
  const docs = useDocs();
  const day = getDay(docs, date);
  const end = date > today ? today : date;
  const days = lastDays(end, 30);
  const moods = days.map((k) => {
    const m = getDay(docs, k).mood || 0;
    return { key: k, label: String(Number(k.slice(8))), value: m, tip: `${relativeDay(k, today)} · ${m ? MOODS[m - 1].label : 'non notée'}`, current: k === date };
  });
  const noted = moods.filter((m) => m.value);
  const avg = noted.length ? noted.reduce((a, b) => a + b.value, 0) / noted.length : 0;
  const entries = [...days].reverse().filter((k) => getDay(docs, k).journal);

  return (
    <div className="page" style={style('var(--c-journal)')}>
      <PageHead id="journal" sub="Comment tu te sens, et ce que tu veux garder de ta journée." dated />
      <div className="cols">
        <section className="card wide">
          <h2 className="card-title">Humeur · {relativeDay(date, today).toLowerCase()}</h2>
          <MoodPicker value={day.mood} onChange={(v) => updateDay(date, (d) => ({ ...d, mood: v }))} />
          <h3 className="sub-title">Note du jour</h3>
          <JournalText key={date} date={date} rows={6} />
          <p className="muted small">Enregistré automatiquement.</p>
        </section>
        <section className="card">
          <h2 className="card-title">30 derniers jours</h2>
          <p className="stat">
            <b className="big">{avg ? num(avg) : '–'}</b> <span className="muted">/ 5 en moyenne</span>
          </p>
          <Bars data={moods} color="var(--c-journal)" max={5} height={90} />
          <p className="muted small">{noted.length} jours notés sur 30</p>
        </section>
      </div>
      <section className="card">
        <h2 className="card-title">Mes notes</h2>
        {entries.length ? (
          <ul className="journal-list">
            {entries.map((k) => {
              const d = getDay(docs, k);
              const Icon = d.mood ? MOOD_ICONS[d.mood] : NotebookPen;
              return (
                <li key={k}>
                  <button type="button" onClick={() => setDate(k)}>
                    <Icon aria-hidden="true" className="j-ico" />
                    <span className="j-date">{relativeDay(k, today)}</span>
                    <span className="j-text">{d.journal}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty icon={NotebookPen} color="var(--c-journal)" title="Pas encore de note" text="Quelques mots chaque soir suffisent." />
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
              <article key={g.id} className="card goal">
                <div className="gtop">
                  <span className="tag">{GOAL_CAT_LABEL[g.category]}</span>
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
                <Progress value={goalProgress(g)} color="var(--c-goals)" label={g.title} />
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
  const byCat = new Map<string, number>();
  for (const x of list) if (x.kind === 'expense') byCat.set(x.category, (byCat.get(x.category) || 0) + x.amount);
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const maxCat = cats[0]?.[1] || 1;
  const nDays = month === cur ? Number(todayKey().slice(8)) : daysInMonth(month);
  const daily = Array.from({ length: daysInMonth(month) }, (_, i) => {
    const k = `${month}-${String(i + 1).padStart(2, '0')}`;
    const v = list.filter((x) => x.kind === 'expense' && x.date === k).reduce((a, x) => a + x.amount, 0);
    return { key: k, label: String(i + 1), value: v, tip: `${shortDate(k)} · ${money(v, s.currency)}`, current: k === todayKey() };
  });
  const byDate = new Map<string, Transaction[]>();
  for (const x of [...list].sort((a, b) => b.date.localeCompare(a.date))) byDate.set(x.date, [...(byDate.get(x.date) || []), x]);

  return (
    <div className="page" style={style('var(--c-money)')}>
      <PageHead id="money" sub="Où va ton argent, et ce qu'il reste pour finir le mois.">
        <button type="button" className="btn ghost" onClick={() => openSheet((c) => <TxForm kind="income" onClose={c} />)}>
          <Plus /> Revenu
        </button>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <TxForm onClose={c} />)}>
          <Plus /> Dépense
        </button>
      </PageHead>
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
      <Kpis
        items={[
          { label: 'Reste du budget', value: money(s.monthlyBudget - t.expense, s.currency, false), note: `sur ${money(s.monthlyBudget, s.currency, false)}` },
          { label: 'Dépenses', value: money(t.expense, s.currency, false), note: prev.expense ? `${t.expense >= prev.expense ? '+' : ''}${money(t.expense - prev.expense, s.currency, false)} vs mois dernier` : undefined },
          { label: 'Revenus', value: money(t.income, s.currency, false) },
          { label: 'Solde', value: money(t.balance, s.currency, false), note: nDays ? `${money(t.expense / nDays, s.currency, false)} / jour dépensés` : undefined },
        ]}
      />
      <Progress value={t.expense / Math.max(1, s.monthlyBudget)} color={t.expense > s.monthlyBudget ? 'var(--bad)' : 'var(--c-money)'} label="Budget dépensé" />
      <div className="cols">
        <section className="card">
          <h2 className="card-title">Par catégorie</h2>
          {cats.length ? (
            <ul className="hbars">
              {cats.map(([c, v]) => (
                <li key={c}>
                  <span>{c}</span>
                  <span className="hbar">
                    <span style={{ width: `${(v / maxCat) * 100}%` }} />
                  </span>
                  <b>{money(v, s.currency, false)}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Aucune dépense ce mois-ci.</p>
          )}
        </section>
        <section className="card wide">
          <h2 className="card-title">Dépenses par jour</h2>
          <Bars data={daily} color="var(--c-money)" height={150} />
        </section>
      </div>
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
                      <button type="button" onClick={() => openSheet((c) => <TxForm edit={x} onClose={c} />)}>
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
    <article className="card project">
      <div className="gtop">
        <span className={`tag st-${p.status}`}>{PROJECT_STATUS_LABEL[p.status]}</span>
        <button type="button" className="icon-btn" aria-label={`Modifier ${p.name}`} onClick={() => openSheet((c) => <ProjectForm edit={p} onClose={c} />)}>
          <Pencil />
        </button>
      </div>
      <h3>{p.name}</h3>
      {p.description ? <p className="muted small">{p.description}</p> : null}
      <div className="p-prog">
        <Progress value={ratio} color="var(--c-projects)" label={`Avancement de ${p.name}`} />
        <span className="small">
          {p.tasks.filter((t) => t.done).length}/{p.tasks.length}
        </span>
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
