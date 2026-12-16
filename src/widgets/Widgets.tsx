import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, ChevronRight, Flame, Plus, Undo2 } from 'lucide-react';
import { useApp } from '../app-context';
import { Bars, Chip, Progress, Ring, Stepper } from '../components/ui';
import { MoodPicker } from '../components/mood';
import { GoalForm, HabitForm, MealForm, ProjectForm, SleepForm, TxForm, WorkoutForm } from '../components/forms';
import {
  addWater,
  getDay,
  getGoals,
  getHabits,
  getMonthTx,
  getProjects,
  getSettings,
  goalProgress,
  habitStreak,
  habitsForDay,
  kcalTotal,
  moneyTotals,
  projectProgress,
  setGoals,
  setProjects,
  sleepOf,
  sportMinutes,
  toggleHabit,
  updateDay,
  useDocs,
  waterTotal,
  weekSport,
} from '../lib/data';
import { addDays, daysInMonth, DOW_LETTERS, lastDays, monthOf, relativeDay, shortDate, startOfWeek, todayKey, weekday } from '../lib/date';
import { clamp01, hours, int, liters, money, num } from '../lib/format';
import { MEAL_TYPES } from '../lib/labels';
import { MODULES } from '../lib/modules';
import type { Goal, Habit, ModuleId } from '../lib/types';

/* ---------- Carte de widget ---------- */
export function WidgetCard({ id, aside, children, className = '' }: { id: ModuleId; aside?: ReactNode; children: ReactNode; className?: string }) {
  const { go } = useApp();
  const m = MODULES[id];
  return (
    <section className={`card widget w-${id} ${className}`} style={{ '--mc': m.color } as CSSProperties} aria-labelledby={`wt-${id}`}>
      <header className="w-head">
        <button type="button" className="w-title" onClick={() => go(m.route)}>
          <Chip icon={m.icon} color={m.color} size="sm" />
          <h3 id={`wt-${id}`}>{m.label}</h3>
          <ChevronRight className="w-go" aria-hidden="true" />
        </button>
        {aside ? <div className="w-aside">{aside}</div> : null}
      </header>
      {children}
    </section>
  );
}

/* ---------- Case d'habitude ---------- */
export function HabitCheck({ habit, count, onToggle }: { habit: Habit; count: number; onToggle: (delta: number) => void }) {
  const done = count >= habit.target;
  if (habit.target <= 1) {
    return (
      <button type="button" className={done ? 'check on' : 'check'} aria-pressed={done} aria-label={`${habit.name} : ${done ? 'fait' : 'à faire'}`} onClick={() => onToggle(1)}>
        <Check strokeWidth={3} />
      </button>
    );
  }
  return (
    <button
      type="button"
      className={done ? 'check multi on' : 'check multi'}
      aria-label={`${habit.name} : ${count} sur ${habit.target}. Toucher pour ajouter, appui long pour retirer`}
      onClick={() => onToggle(done ? -habit.target : 1)}
      onContextMenu={(e) => {
        e.preventDefault();
        onToggle(-1);
      }}
    >
      {done ? <Check strokeWidth={3} /> : `${count}/${habit.target}`}
    </button>
  );
}

function HabitsWidget() {
  const { date, today, openSheet } = useApp();
  const docs = useDocs();
  const habits = getHabits(docs);
  const day = getDay(docs, date);
  const list = habitsForDay(habits, date);
  const done = list.filter((h) => (day.habits[h.id] || 0) >= h.target).length;
  return (
    <WidgetCard id="habits" aside={<span className="w-count">{list.length ? `${done}/${list.length}` : ''}</span>}>
      {list.length ? (
        <ul className="hlist">
          {list.map((h) => {
            const streak = habitStreak(docs, h, date > today ? today : date);
            return (
              <li key={h.id} className={(day.habits[h.id] || 0) >= h.target ? 'done' : ''}>
                <HabitCheck habit={h} count={day.habits[h.id] || 0} onToggle={(d) => toggleHabit(date, h, d)} />
                <span className="hname">{h.name}</span>
                {streak > 1 ? (
                  <span className="streak" title={`Série de ${streak} jours`}>
                    <Flame aria-hidden="true" />
                    {streak}
                    <span className="sr">jours d'affilée</span>
                  </span>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted small">Aucune habitude prévue ce jour-là.</p>
      )}
      {!list.length ? (
        <button type="button" className="btn soft" onClick={() => openSheet((c) => <HabitForm onClose={c} />)}>
          <Plus /> Ajouter une habitude
        </button>
      ) : null}
    </WidgetCard>
  );
}

function WaterWidget() {
  const { date, toast } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const total = waterTotal(day);
  const ratio = total / s.waterGoal;
  const add = (ml: number) => {
    addWater(date, ml);
    if (total < s.waterGoal && total + ml >= s.waterGoal) toast('Objectif hydratation atteint !');
  };
  const undo = () => updateDay(date, (d) => ({ ...d, water: d.water.slice(0, -1) }));
  return (
    <WidgetCard id="water" aside={<span className="w-count">{Math.round(ratio * 100)} %</span>}>
      <div className="water">
        <Ring value={ratio} color="var(--c-water)" size={112} stroke={12}>
          <b className="ring-big">{liters(total)}</b>
          <small>sur {liters(s.waterGoal)}</small>
        </Ring>
        <div className="water-btns">
          <button type="button" className="btn soft" onClick={() => add(s.glassSize)}>
            <Plus /> {s.glassSize} ml
          </button>
          <button type="button" className="btn soft" onClick={() => add(500)}>
            <Plus /> 500 ml
          </button>
          <button type="button" className="btn ghost small" onClick={undo} disabled={!day.water.length}>
            <Undo2 /> Retirer le dernier
          </button>
        </div>
      </div>
      <p className="muted small">{day.water.length ? `${day.water.length} prises · dernière à ${day.water[day.water.length - 1].t}` : 'Pas encore bu aujourd’hui.'}</p>
    </WidgetCard>
  );
}

function SleepWidget() {
  const { date, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const h = sleepOf(day);
  const week = lastDays(date, 7).map((k) => ({
    key: k,
    label: DOW_LETTERS[weekday(k)],
    value: sleepOf(getDay(docs, k)),
    tip: `${relativeDay(k)} · ${sleepOf(getDay(docs, k)) ? hours(sleepOf(getDay(docs, k))) : 'non notée'}`,
    current: k === date,
  }));
  const noted = week.filter((w) => w.value > 0);
  const avg = noted.length ? noted.reduce((a, b) => a + b.value, 0) / noted.length : 0;
  return (
    <WidgetCard id="sleep" aside={avg ? <span className="w-count">moy. {hours(avg)}</span> : null}>
      {day.sleep ? (
        <button type="button" className="sleep-now" onClick={() => openSheet((c) => <SleepForm date={date} onClose={c} />)}>
          <b className="big">{hours(h)}</b>
          <span className="muted small">
            {day.sleep.bed} → {day.sleep.wake} · qualité {day.sleep.quality}/5
          </span>
        </button>
      ) : (
        <button type="button" className="btn soft" onClick={() => openSheet((c) => <SleepForm date={date} onClose={c} />)}>
          <Plus /> Noter ma nuit
        </button>
      )}
      <Bars data={week} color="var(--c-sleep)" goal={s.sleepGoal} goalLabel={`${s.sleepGoal} h`} height={70} />
    </WidgetCard>
  );
}

function SportWidget() {
  const { date, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const wk = weekSport(docs, date);
  const start = startOfWeek(date);
  const data = Array.from({ length: 7 }, (_, i) => {
    const k = addDays(start, i);
    const m = sportMinutes(getDay(docs, k));
    return { key: k, label: DOW_LETTERS[i], value: m, tip: `${relativeDay(k)} · ${m} min`, current: k === date };
  });
  const today = getDay(docs, date);
  return (
    <WidgetCard id="sport" aside={<span className="w-count">{wk.sessions} séance{wk.sessions > 1 ? 's' : ''}</span>}>
      <p className="stat">
        <b className="big">{int(wk.minutes)}</b> <span className="muted">/ {s.sportWeeklyGoal} min cette semaine</span>
      </p>
      <Progress value={wk.minutes / s.sportWeeklyGoal} color="var(--c-sport)" label="Objectif hebdomadaire de sport" />
      <Bars data={data} color="var(--c-sport)" height={64} />
      <div className="w-foot">
        <span className="muted small">{today.workouts.length ? today.workouts.map((w) => `${w.type} ${w.minutes} min`).join(' · ') : 'Pas de séance ce jour-là.'}</span>
        <button type="button" className="btn soft" onClick={() => openSheet((c) => <WorkoutForm date={date} onClose={c} />)}>
          <Plus /> Séance
        </button>
      </div>
    </WidgetCard>
  );
}

function FoodWidget() {
  const { date, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const kcal = kcalTotal(day);
  return (
    <WidgetCard id="food" aside={s.kcalGoal ? <span className="w-count">{int(kcal)} / {int(s.kcalGoal)} kcal</span> : null}>
      <ul className="meal-pills">
        {MEAL_TYPES.map((t) => {
          const items = day.meals.filter((m) => m.type === t.value);
          return (
            <li key={t.value} className={items.length ? 'on' : ''} title={items.map((m) => m.name).join(', ')}>
              {items.length ? <Check aria-hidden="true" /> : null}
              {t.label}
              <span className="sr">{items.length ? ' : noté' : ' : pas encore noté'}</span>
            </li>
          );
        })}
      </ul>
      <div className="fv">
        <div>
          <span className="label">Fruits & légumes</span>
          <Progress value={day.fruitVeg / s.fruitVegGoal} color="var(--c-food)" thin label="Portions de fruits et légumes" />
        </div>
        <Stepper label="Portions de fruits et légumes" value={day.fruitVeg} unit={`/ ${s.fruitVegGoal}`} max={20} onChange={(n) => updateDay(date, (d) => ({ ...d, fruitVeg: n }))} />
      </div>
      <div className="w-foot">
        <span className="muted small">{day.meals.length ? `${day.meals.length} repas noté${day.meals.length > 1 ? 's' : ''}` : 'Aucun repas noté.'}</span>
        <button type="button" className="btn soft" onClick={() => openSheet((c) => <MealForm date={date} onClose={c} />)}>
          <Plus /> Repas
        </button>
      </div>
    </WidgetCard>
  );
}

/** Zone de texte enregistrée automatiquement après une pause de frappe. */
export function JournalText({ date, rows = 3 }: { date: string; rows?: number }) {
  const docs = useDocs();
  const saved = getDay(docs, date).journal || '';
  const [text, setText] = useState(saved);
  const timer = useRef<number>();
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(saved);
  }, [saved, date]);
  const change = (v: string) => {
    setText(v);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => updateDay(date, (d) => ({ ...d, journal: v.trim() ? v : undefined })), 500);
  };
  return (
    <textarea
      aria-label="Note du jour"
      rows={rows}
      value={text}
      placeholder="Une pensée, une victoire, une gratitude…"
      onFocus={() => (focused.current = true)}
      onBlur={() => {
        focused.current = false;
        window.clearTimeout(timer.current);
        if (text !== saved) updateDay(date, (d) => ({ ...d, journal: text.trim() ? text : undefined }));
      }}
      onChange={(e) => change(e.target.value)}
    />
  );
}

function JournalWidget() {
  const { date } = useApp();
  const docs = useDocs();
  const day = getDay(docs, date);
  return (
    <WidgetCard id="journal">
      <MoodPicker value={day.mood} onChange={(v) => updateDay(date, (d) => ({ ...d, mood: v }))} />
      <JournalText key={date} date={date} />
    </WidgetCard>
  );
}

export function goalStep(g: Goal): number {
  const t = g.target;
  if (t <= 30) return 1;
  if (t <= 300) return 5;
  if (t <= 3000) return 50;
  return 100;
}

export function bumpGoal(list: Goal[], id: string, delta: number): Goal[] {
  return list.map((g) => {
    if (g.id !== id) return g;
    const current = Math.max(0, Math.round((g.current + delta) * 100) / 100);
    return { ...g, current, doneAt: current >= g.target ? g.doneAt || todayKey() : undefined };
  });
}

function GoalsWidget() {
  const { openSheet, toast } = useApp();
  const docs = useDocs();
  const goals = getGoals(docs);
  const active = goals
    .filter((g) => !g.doneAt)
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'))
    .slice(0, 3);
  const doneCount = goals.filter((g) => g.doneAt).length;
  return (
    <WidgetCard id="goals" aside={goals.length ? <span className="w-count">{doneCount}/{goals.length} atteints</span> : null}>
      {active.length ? (
        <ul className="glist">
          {active.map((g) => {
            const step = goalStep(g);
            return (
              <li key={g.id}>
                <div className="gtop">
                  <span className="gname">{g.title}</span>
                  <button
                    type="button"
                    className="btn soft tiny"
                    aria-label={`Ajouter ${step} ${g.unit} à ${g.title}`}
                    onClick={() => {
                      const next = bumpGoal(goals, g.id, step);
                      setGoals(next);
                      if (next.find((x) => x.id === g.id)?.doneAt) toast(`Objectif atteint : ${g.title} !`);
                    }}
                  >
                    +{num(step)}
                  </button>
                </div>
                <Progress value={goalProgress(g)} color="var(--c-goals)" label={g.title} />
                <span className="muted small">
                  {num(g.current)} / {num(g.target)} {g.unit}
                  {g.deadline ? ` · avant le ${shortDate(g.deadline)}` : ''}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted small">{goals.length ? 'Tous tes objectifs sont atteints. Bravo !' : 'Fixe-toi un premier objectif personnel.'}</p>
      )}
      <button type="button" className="btn soft" onClick={() => openSheet((c) => <GoalForm onClose={c} />)}>
        <Plus /> Objectif
      </button>
    </WidgetCard>
  );
}

function MoneyWidget() {
  const { date, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const month = monthOf(date);
  const list = getMonthTx(docs, month);
  const t = moneyTotals(list);
  const left = s.monthlyBudget - t.expense;
  const elapsed = monthOf(todayKey()) === month ? Number(todayKey().slice(8)) / daysInMonth(month) : 1;
  const byCat = new Map<string, number>();
  for (const x of list) if (x.kind === 'expense') byCat.set(x.category, (byCat.get(x.category) || 0) + x.amount);
  const top = [...byCat.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  return (
    <WidgetCard id="money" aside={<span className="w-count">{t.income ? `solde ${money(t.balance, s.currency, false)}` : ''}</span>}>
      <p className="stat">
        <b className={left < 0 ? 'big neg' : 'big'}>{money(left, s.currency, false)}</b>{' '}
        <span className="muted">{left < 0 ? 'de dépassement' : 'restants ce mois-ci'}</span>
      </p>
      <div className="budget">
        <Progress value={t.expense / Math.max(1, s.monthlyBudget)} color={left < 0 ? 'var(--bad)' : 'var(--c-money)'} label="Budget du mois dépensé" />
        <span className="budget-mark" style={{ left: `${clamp01(elapsed) * 100}%` }} title="Où tu devrais en être aujourd'hui" />
      </div>
      <p className="muted small">
        {money(t.expense, s.currency, false)} dépensés sur {money(s.monthlyBudget, s.currency, false)}
      </p>
      {top.length ? (
        <ul className="cats">
          {top.map(([c, v]) => (
            <li key={c}>
              <span>{c}</span>
              <b>{money(v, s.currency, false)}</b>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="w-foot end">
        <button type="button" className="btn ghost" onClick={() => openSheet((c) => <TxForm kind="income" date={date} onClose={c} />)}>
          <Plus /> Revenu
        </button>
        <button type="button" className="btn soft" onClick={() => openSheet((c) => <TxForm date={date} onClose={c} />)}>
          <Plus /> Dépense
        </button>
      </div>
    </WidgetCard>
  );
}

function ProjectsWidget() {
  const { openSheet, toast } = useApp();
  const docs = useDocs();
  const projects = getProjects(docs);
  const active = projects.filter((p) => p.status === 'active').slice(0, 3);
  const completeTask = (pid: string, tid: string) => {
    setProjects(projects.map((p) => (p.id === pid ? { ...p, tasks: p.tasks.map((t) => (t.id === tid ? { ...t, done: true, doneAt: todayKey() } : t)) } : p)));
    toast('Tâche terminée');
  };
  return (
    <WidgetCard id="projects" aside={projects.length ? <span className="w-count">{active.length} en cours</span> : null}>
      {active.length ? (
        <ul className="plist">
          {active.map((p) => {
            const next = p.tasks.find((t) => !t.done);
            const ratio = projectProgress(p);
            return (
              <li key={p.id}>
                <div className="gtop">
                  <span className="gname">{p.name}</span>
                  <span className="muted small">{Math.round(ratio * 100)} %</span>
                </div>
                <Progress value={ratio} color="var(--c-projects)" thin label={p.name} />
                {next ? (
                  <label className="next-task">
                    <input type="checkbox" checked={false} onChange={() => completeTask(p.id, next.id)} />
                    <span>{next.text}</span>
                  </label>
                ) : (
                  <span className="muted small">Toutes les tâches sont faites.</span>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted small">{projects.length ? 'Aucun projet en cours.' : 'Note tes projets et avance tâche par tâche.'}</p>
      )}
      <button type="button" className="btn soft" onClick={() => openSheet((c) => <ProjectForm onClose={c} />)}>
        <Plus /> Projet
      </button>
    </WidgetCard>
  );
}

export const WIDGETS: Record<ModuleId, () => JSX.Element> = {
  habits: HabitsWidget,
  water: WaterWidget,
  sleep: SleepWidget,
  sport: SportWidget,
  food: FoodWidget,
  journal: JournalWidget,
  goals: GoalsWidget,
  money: MoneyWidget,
  projects: ProjectsWidget,
};
