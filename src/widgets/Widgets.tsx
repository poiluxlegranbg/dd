import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, ChevronRight, CloudMoon, CloudRain, Equal, Flame, Lock, Plus, Sparkles, TrendingUp, Undo2, X } from 'lucide-react';
import { useApp } from '../app-context';
import { Chip, Progress, Segmented } from '../components/ui';
import { Body } from '../components/Body';
import { BottleIcon, GlassIcon, WaterDrop } from '../components/WaterDrop';
import { SleepTimeline } from '../components/SleepTimeline';
import { LineChart, type LinePoint } from '../components/LineChart';
import { SpendBreakdown } from '../components/Spend';
import { FoodGauge, type GaugeKind } from '../components/FoodGauge';
import { PiggyGauge } from '../components/MoneyViz';
import { CapitalForm, GoalForm, HabitForm, MealForm, ProjectForm, TxForm, WorkoutForm } from '../components/forms';
import {
  addWater,
  capitalSeries,
  getDay,
  getGoals,
  getHabits,
  getMonthTx,
  getProgram,
  getProjects,
  getSettings,
  goalProgress,
  habitStreak,
  habitsForDay,
  macroTotals,
  moneyTotals,
  monthCompare,
  monthStats,
  projectProgress,
  sessionFor,
  setGoals,
  setProjects,
  sleepOf,
  toggleHabit,
  toggleTraining,
  trainingState,
  updateDay,
  useDocs,
  waterTotal,
  type TrainingState,
} from '../lib/data';
import { addDays, DOW_SHORT, dowShort, lastDays, minToTime, monthLabel, monthOf, relativeDay, shortDate, shortMonth, sleepHours, startOfWeek, timeToMin, todayKey } from '../lib/date';
import { hours, int, liters, money, num } from '../lib/format';
import { SLEEP_Q3, sleepQ3 } from '../lib/labels';
import { MODULES } from '../lib/modules';
import type { Goal, Habit, ModuleId, Settings } from '../lib/types';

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

/* ---------- Hydratation : la goutte ---------- */
export const vol = (ml: number) => (ml >= 1000 ? liters(ml) : `${ml} ml`);

export function WaterPour({ date }: { date: string }) {
  const { toast } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const total = waterTotal(day);
  const [splash, setSplash] = useState(0);
  const add = (ml: number) => {
    addWater(date, ml);
    setSplash((n) => n + 1);
    if (total < s.waterGoal && total + ml >= s.waterGoal) toast('Objectif hydratation atteint !');
  };
  const undo = () => updateDay(date, (d) => ({ ...d, water: d.water.slice(0, -1) }));
  return (
    <div className="water-box">
      <div className="water">
        <div className="drop-wrap">
          <WaterDrop total={total} goal={s.waterGoal} />
          {splash ? <span key={splash} className="drop-splash" aria-hidden="true" /> : null}
        </div>
        <div className="water-side">
          <button type="button" className="pour" onClick={() => add(s.bottleSize)}>
            <BottleIcon />
            <span>
              <b>Gourde</b>
              <small>{vol(s.bottleSize)}</small>
            </span>
            <Plus className="pour-plus" aria-hidden="true" />
          </button>
          <button type="button" className="pour" onClick={() => add(s.glassSize)}>
            <GlassIcon />
            <span>
              <b>Verre</b>
              <small>{vol(s.glassSize)}</small>
            </span>
            <Plus className="pour-plus" aria-hidden="true" />
          </button>
          <button type="button" className="btn ghost small" onClick={undo} disabled={!day.water.length}>
            <Undo2 /> Retirer le dernier
          </button>
        </div>
      </div>
    </div>
  );
}

function WaterWidget() {
  const { date } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const total = waterTotal(day);
  const left = s.waterGoal - total;
  return (
    <WidgetCard id="water" aside={<span className="w-count">objectif {liters(s.waterGoal)}</span>}>
      <WaterPour date={date} />
      <p className="muted small">
        {left > 0 ? `Encore ${liters(left)} pour atteindre l'objectif.` : 'Objectif atteint, bravo !'}
        {day.water.length ? ` Dernière prise à ${day.water[day.water.length - 1].t}.` : ''}
      </p>
    </WidgetCard>
  );
}

/* ---------- Sommeil : la frise ---------- */
const Q_ICON = { 2: CloudRain, 3: CloudMoon, 4: Sparkles } as const;

export function QualityPick({ value, onChange }: { value: number; onChange: (q: number) => void }) {
  return (
    <div className="q3" role="radiogroup" aria-label="Qualité du sommeil">
      {SLEEP_Q3.map((q) => {
        const Icon = Q_ICON[q.value as 2 | 3 | 4];
        return (
          <button type="button" key={q.value} role="radio" aria-checked={value === q.value} className={`q-${q.value}${value === q.value ? ' on' : ''}`} onClick={() => onChange(q.value)}>
            <Icon aria-hidden="true" />
            {q.label}
          </button>
        );
      })}
    </div>
  );
}

/** Nombre qui défile jusqu'à sa nouvelle valeur. */
export function useTween(value: number, ms = 500) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    if (a === value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = value;
      setShown(value);
      return;
    }
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const v = a + (value - a) * (1 - Math.pow(1 - k, 3));
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

export function SleepNight({ date }: { date: string }) {
  const { undoable } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const saved = getDay(docs, date).sleep;
  const defBed = s.bedtime || '23:00';
  const defWake = minToTime(timeToMin(defBed) + s.sleepGoal * 60);
  const base = { bed: saved?.bed || defBed, wake: saved?.wake || defWake, q: saved ? sleepQ3(saved.quality) : 0 };
  const [draft, setDraft] = useState(base);
  const [touched, setTouched] = useState(false);
  const [flash, setFlash] = useState(0);
  const sig = `${date}|${saved?.bed}|${saved?.wake}|${saved?.quality}|${defBed}|${s.sleepGoal}`;
  useEffect(() => {
    setDraft(base);
    setTouched(false);
  }, [sig]);
  const dirty = !saved || draft.bed !== saved.bed || draft.wake !== saved.wake || draft.q !== sleepQ3(saved.quality);
  const h = sleepHours(draft.bed, draft.wake);
  const shown = useTween(h);
  const add = () => {
    undoable(['day-' + date], saved ? 'Nuit mise à jour' : 'Nuit ajoutée', () =>
      updateDay(date, (d) => ({ ...d, sleep: { ...d.sleep, bed: draft.bed, wake: draft.wake, quality: draft.q || 3 } })),
    );
    setFlash((n) => n + 1);
  };
  const status = !saved
    ? touched
      ? 'à confirmer avec « Ajouter »'
      : 'Glisse la lune et le soleil'
    : dirty
      ? 'modifié · pas encore enregistré'
      : h >= s.sleepGoal
        ? 'de sommeil · objectif atteint'
        : `de sommeil · objectif ${hours(s.sleepGoal)}`;
  return (
    <div className={`night${saved && !dirty ? ' saved' : ''}`}>
      <SleepTimeline
        date={date}
        bed={draft.bed}
        wake={draft.wake}
        ghost={!saved && !touched}
        onChange={(bed, wake) => {
          setDraft((d) => ({ ...d, bed, wake }));
          setTouched(true);
        }}
      />
      <div className="night-foot">
        <p className="night-h">
          <b className={`big${!saved && !touched ? ' dim' : ''}`}>{hours(shown)}</b>
          <span className="muted small">{status}</span>
        </p>
        <QualityPick
          value={draft.q}
          onChange={(q) => {
            setDraft((d) => ({ ...d, q }));
            setTouched(true);
          }}
        />
      </div>
      <div className="night-actions">
        {dirty ? (
          <>
            <button type="button" className={`btn night-add${touched ? ' ready' : ''}`} onClick={add}>
              {saved ? <Check strokeWidth={3} /> : <Plus strokeWidth={3} />}
              {saved ? 'Mettre à jour' : 'Ajouter ma nuit'}
            </button>
            {saved ? (
              <button type="button" className="btn ghost small" onClick={() => setDraft(base)}>
                Annuler
              </button>
            ) : null}
          </>
        ) : (
          <span className="night-ok" role="status" key={flash}>
            <Check strokeWidth={3} aria-hidden="true" /> Nuit enregistrée
          </span>
        )}
        {flash ? <span key={`b${flash}`} className="night-burst" aria-hidden="true" /> : null}
      </div>
    </div>
  );
}

function SleepWidget() {
  const { date } = useApp();
  const docs = useDocs();
  const noted = lastDays(date, 7)
    .map((k) => sleepOf(getDay(docs, k)))
    .filter((v) => v > 0);
  const avg = noted.length ? noted.reduce((a, b) => a + b, 0) / noted.length : 0;
  return (
    <WidgetCard id="sleep" aside={avg ? <span className="w-count">moy. 7 j : {hours(avg)}</span> : null}>
      <SleepNight date={date} />
    </WidgetCard>
  );
}

/* ---------- Sport : jour / semaine ---------- */
const STATE_LABEL: Record<TrainingState, string> = { done: 'faite', missed: 'manquée', todo: 'à faire', future: 'à venir', rest: 'repos' };

export function SportDay({ date, size = 170 }: { date: string; size?: number }) {
  const { today, openSheet } = useApp();
  const docs = useDocs();
  const day = getDay(docs, date);
  const tr = trainingState(docs, date, today);
  const program = getProgram(docs);
  const session = tr.session;
  const next = !session
    ? Array.from({ length: 6 }, (_, i) => addDays(date, i + 1))
        .map((k) => ({ k, s: sessionFor(program, k) }))
        .find((x) => x.s)
    : undefined;
  return (
    <div className={`sp-day st-${tr.state}`}>
      <div className="sp-info">
        <span className="eyebrow">
          {relativeDay(date, today)} · {session ? `séance ${STATE_LABEL[tr.state]}` : 'jour de repos'}
        </span>
        <h4 className="sp-name">{session ? session.name : 'Repos'}</h4>
        {session ? (
          session.exercises.length ? (
            <ul className="sp-ex">
              {session.exercises.map((x) => (
                <li key={x.id}>{x.name}</li>
              ))}
            </ul>
          ) : (
            <p className="muted small">Pas encore d'exercices dans cette séance.</p>
          )
        ) : (
          <p className="muted small">{next ? `Récupère bien. Prochaine séance : ${next.s!.short || next.s!.name}, ${dowShort(next.k).toLowerCase()}.` : 'Aucune séance prévue cette semaine.'}</p>
        )}
        {session ? (
          <button
            type="button"
            className={tr.state === 'done' ? 'btn done-btn on' : 'btn done-btn'}
            aria-pressed={tr.state === 'done'}
            disabled={date > today}
            onClick={() => toggleTraining(date, session.id)}
          >
            <Check strokeWidth={3} /> {tr.state === 'done' ? 'Séance faite' : date > today ? 'À venir' : 'Marquer faite'}
          </button>
        ) : null}
        {day.workouts.length ? (
          <span className="muted small">+ {day.workouts.map((w) => `${w.type.toLowerCase()} ${w.minutes} min`).join(', ')}</span>
        ) : !session ? (
          <button type="button" className="btn ghost small" onClick={() => openSheet((c) => <WorkoutForm date={date} onClose={c} />)}>
            <Plus /> Activité libre
          </button>
        ) : null}
      </div>
      <Body muscles={session?.muscles || []} state={tr.state} view="both" size={size} />
    </div>
  );
}

export function SportWeek({ date }: { date: string }) {
  const { today } = useApp();
  const docs = useDocs();
  const start = startOfWeek(date);
  const days = Array.from({ length: 7 }, (_, i) => {
    const k = addDays(start, i);
    return { k, i, ...trainingState(docs, k, today) };
  });
  const planned = days.filter((d) => d.session);
  const done = days.filter((d) => d.state === 'done').length;
  return (
    <div className="sp-week-wrap">
      <ol className="sp-week">
        {days.map((d) => {
          const name = d.session ? d.session.short || d.session.name : 'Repos';
          return (
            <li key={d.k} className={`spw st-${d.state}${d.k === date ? ' cur' : ''}`} title={`${DOW_SHORT[d.i]} · ${d.session ? `${d.session.name} · ${STATE_LABEL[d.state]}` : 'repos'}`}>
              <span className="spw-d">{DOW_SHORT[d.i]}</span>
              <Body muscles={d.session?.muscles || []} state={d.state} view="front" size={76} label={`${DOW_SHORT[d.i]} : ${d.session ? `${d.session.name}, ${STATE_LABEL[d.state]}` : 'repos'}`} />
              <span className="spw-n">{name}</span>
              <span className="spw-s" aria-hidden="true">
                {d.state === 'done' ? <Check strokeWidth={3} /> : d.state === 'missed' ? <X strokeWidth={3} /> : null}
              </span>
            </li>
          );
        })}
      </ol>
      <p className="muted small">
        {planned.length ? `${done} séance${done > 1 ? 's' : ''} faite${done > 1 ? 's' : ''} sur ${planned.length} prévue${planned.length > 1 ? 's' : ''} cette semaine.` : 'Aucune séance prévue : crée ton programme dans Sport.'}
      </p>
    </div>
  );
}

function SportWidget() {
  const { date } = useApp();
  const [view, setView] = useState<'day' | 'week'>('day');
  return (
    <WidgetCard
      id="sport"
      aside={
        <Segmented
          label="Affichage"
          value={view}
          onChange={setView}
          options={[
            { value: 'day', label: 'Jour' },
            { value: 'week', label: 'Semaine' },
          ]}
        />
      }
    >
      {view === 'day' ? <SportDay date={date} /> : <SportWeek date={date} />}
    </WidgetCard>
  );
}

/* ---------- Alimentation : calories + macros ---------- */
export const GAUGES: { kind: GaugeKind; label: string; unit: string; goal: (s: Settings) => number }[] = [
  { kind: 'kcal', label: 'Calories', unit: 'kcal', goal: (s) => s.kcalGoal },
  { kind: 'protein', label: 'Protéines', unit: 'g', goal: (s) => s.proteinGoal },
  { kind: 'carbs', label: 'Glucides', unit: 'g', goal: (s) => s.carbsGoal },
  { kind: 'fat', label: 'Lipides', unit: 'g', goal: (s) => s.fatGoal },
];

export function MacroSummary({ date, size = 68 }: { date: string; size?: number }) {
  const docs = useDocs();
  const s = getSettings(docs);
  const t = macroTotals(getDay(docs, date));
  return (
    <ul className="gauges">
      {GAUGES.map((g, i) => {
        const goal = g.goal(s);
        const v = t[g.kind];
        return (
          <li key={g.kind} className={`gauge g-${g.kind}`} style={{ '--i': i } as CSSProperties}>
            <FoodGauge kind={g.kind} value={v} goal={goal} size={size} label={`${g.label} : ${int(v)} ${g.unit} sur ${int(goal)} ${g.unit}, ${Math.round((v / Math.max(1, goal)) * 100)} %`} />
            <span className="g-label">{g.label}</span>
            <b className="g-val">
              {int(v)}
              <small>
                {' '}
                / {int(goal)}
                {g.unit === 'g' ? ' g' : ''}
              </small>
            </b>
          </li>
        );
      })}
    </ul>
  );
}

function FoodWidget() {
  const { date, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const kcal = macroTotals(day).kcal;
  const left = s.kcalGoal - kcal;
  return (
    <WidgetCard id="food" aside={<span className="w-count">{day.meals.length ? `${day.meals.length} repas` : ''}</span>}>
      <MacroSummary date={date} />
      <div className="w-foot">
        <span className="muted small">{left >= 0 ? `Encore ${int(left)} kcal possibles` : `${int(-left)} kcal au-dessus`}</span>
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
      className="journal-text"
      aria-label="Ma journée en quelques mots"
      rows={rows}
      value={text}
      placeholder="Décris ta journée en une phrase…"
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
  return (
    <WidgetCard id="journal">
      <JournalText key={date} date={date} rows={4} />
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

/* ---------- Argent : capital + focus du mois ---------- */
export function capitalPoints(series: { month: string; date: string; value: number }[], currency: string): LinePoint[] {
  return series.map((p, i) => ({
    key: p.date + i,
    value: p.value,
    // le point de départ et la fin de son mois tombent dans le même mois : une seule étiquette
    label: i > 0 && series[i - 1].month === p.month ? '' : shortMonth(p.month),
    tip: `${i === 0 ? 'Départ' : p.date === series[series.length - 1].date ? "Aujourd'hui" : `Fin ${monthLabel(p.month).toLowerCase()}`} · ${money(p.value, currency, false)}`,
  }));
}

/** Trois repères du mois : épargne, charges fixes, écart avec le mois dernier. */
function MoneyInsights({ month }: { month: string }) {
  const { today } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const st = monthStats(getMonthTx(docs, month));
  const cmp = monthCompare(docs, month, today);
  const m = (v: number) => money(v, s.currency, false);
  const d = cmp.cur.expense - cmp.prev.expense;
  const pct = st.rate === null ? null : Math.round(st.rate * 100);
  const prevShort = shortMonth(cmp.prevMonth);
  if (!st.income && !st.expense) return null;
  return (
    <ul className="m-insights">
      <li className={pct !== null && pct >= s.savingsGoal ? 'ok' : ''}>
        <PiggyGauge rate={st.rate} goal={s.savingsGoal / 100} size={44} label={pct === null ? "Taux d'épargne : pas encore de revenus" : `Taux d'épargne : ${pct} %, objectif ${s.savingsGoal} %`} />
        <span className="label">Épargne</span>
        <b>{pct === null ? '–' : `${pct} %`}</b>
      </li>
      <li>
        <span className="mi-ico fix" aria-hidden="true">
          <Lock />
        </span>
        <span className="label">Fixes</span>
        <b>{m(st.fixed)}</b>
      </li>
      <li className={d > 0.5 ? 'up' : d < -0.5 ? 'down' : ''}>
        <span className="mi-ico trend" aria-hidden="true">
          {d > 0.5 ? <ArrowUpRight /> : d < -0.5 ? <ArrowDownRight /> : <Equal />}
        </span>
        <span className="label">vs {prevShort}</span>
        <b>
          {Math.abs(d) < 0.5 ? '=' : `${d > 0 ? '+' : '−'}${m(Math.abs(d))}`}
          <span className="sr"> de dépenses{cmp.partial ? ' à la même date' : ''}</span>
        </b>
      </li>
    </ul>
  );
}

function MoneyWidget() {
  const { date, today, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const month = monthOf(date);
  const list = getMonthTx(docs, month);
  const series = capitalSeries(docs, today, 12);
  const current = series.length ? series[series.length - 1].value : 0;
  const t = moneyTotals(getMonthTx(docs, monthOf(today)));
  const m = (v: number) => money(v, s.currency, false);
  return (
    <WidgetCard id="money">
      {s.capitalStartDate ? (
        <div className="cap">
          <div className="cap-head">
            <span className="label">Mon capital</span>
            <b className="big">{m(current)}</b>
            <span className={t.balance >= 0 ? 'delta up' : 'delta down'}>
              {t.balance >= 0 ? '+' : '−'}
              {m(Math.abs(t.balance))} ce mois-ci
            </span>
          </div>
          <LineChart data={capitalPoints(series, s.currency)} color="var(--c-money)" height={96} axis={false} format={m} label="Évolution de mon capital" />
        </div>
      ) : (
        <button type="button" className="cap-empty" onClick={() => openSheet((c) => <CapitalForm onClose={c} />)}>
          <TrendingUp aria-hidden="true" />
          <span>
            <b>Suivre l'évolution de mon capital</b>
            <small>Indique ton capital de départ pour voir la courbe.</small>
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
      )}
      <div className="month-focus">
        <div className="mf-head">
          <span className="label">{monthLabel(month)}</span>
          <span className="mf-in">
            Gagné <b>{m(moneyTotals(list).income)}</b>
          </span>
        </div>
        <SpendBreakdown list={list} currency={s.currency} />
      </div>
      <MoneyInsights month={month} />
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
