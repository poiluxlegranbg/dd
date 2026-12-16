import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { Field, Segmented, Sheet } from './ui';
import { useApp } from '../app-context';
import {
  addTransaction,
  getDay,
  getGoals,
  getHabits,
  getMonthTx,
  getProjects,
  getSettings,
  setGoals,
  setHabits,
  setMonthTx,
  setProjects,
  uid,
  updateDay,
  useDocs,
} from '../lib/data';
import { DOW_SHORT, monthOf, relativeDay, sleepHours, todayKey } from '../lib/date';
import { hours, parseNum } from '../lib/format';
import {
  DISTANCE_SPORTS,
  EXPENSE_CATS,
  GOAL_CATS,
  INCOME_CATS,
  INTENSITY,
  MEAL_TYPES,
  PROJECT_STATUS,
  QUALITY,
  SLEEP_QUALITY,
  SPORT_TYPES,
} from '../lib/labels';
import type { DateKey, Goal, GoalCategory, Habit, Meal, MealQuality, MealType, Project, ProjectStatus, Transaction, TxKind, Workout } from '../lib/types';

type Close = { onClose: () => void };

function Foot({ onClose, label = 'Enregistrer', onDelete, form }: Close & { label?: string; onDelete?: () => void; form: string }) {
  return (
    <>
      {onDelete ? (
        <button type="button" className="btn ghost danger-text" onClick={onDelete}>
          <Trash2 /> Supprimer
        </button>
      ) : null}
      <span className="grow" />
      <button type="button" className="btn ghost" onClick={onClose}>
        Annuler
      </button>
      <button type="submit" form={form} className="btn primary">
        {label}
      </button>
    </>
  );
}

/* ================= Sport ================= */
export function WorkoutForm({ date, onClose, edit }: Close & { date: DateKey; edit?: Workout }) {
  const { toast, undoable } = useApp();
  const [type, setType] = useState(edit?.type || 'Course');
  const [min, setMin] = useState(String(edit?.minutes ?? 30));
  const [intensity, setIntensity] = useState<1 | 2 | 3>(edit?.intensity || 2);
  const [dist, setDist] = useState(edit?.distance ? String(edit.distance).replace('.', ',') : '');
  const [note, setNote] = useState(edit?.note || '');
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const minutes = Math.round(parseNum(min));
    if (!(minutes > 0)) return setErr('Indique une durée en minutes.');
    const d = parseNum(dist);
    const w: Workout = { id: edit?.id || uid(), type, minutes, intensity, distance: d > 0 ? d : undefined, note: note.trim() || undefined };
    updateDay(date, (day) => ({ ...day, workouts: edit ? day.workouts.map((x) => (x.id === edit.id ? w : x)) : [...day.workouts, w] }));
    toast(edit ? 'Séance modifiée' : `Séance ajoutée · ${relativeDay(date).toLowerCase()}`);
    onClose();
  };
  const del = edit
    ? () => {
        undoable(['day-' + date], 'Séance supprimée', () => updateDay(date, (day) => ({ ...day, workouts: day.workouts.filter((x) => x.id !== edit.id) })));
        onClose();
      }
    : undefined;
  return (
    <Sheet title={edit ? 'Modifier la séance' : 'Nouvelle séance de sport'} onClose={onClose} footer={<Foot form="f-workout" onClose={onClose} onDelete={del} />}>
      <form id="f-workout" onSubmit={submit} className="form">
        <Field label="Activité">
          {(id) => (
            <select id={id} value={type} onChange={(e) => setType(e.target.value)}>
              {SPORT_TYPES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
        </Field>
        <div className="row2">
          <Field label="Durée (min)">{(id) => <input id={id} inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} />}</Field>
          {DISTANCE_SPORTS.includes(type) ? (
            <Field label="Distance (km)">{(id) => <input id={id} inputMode="decimal" value={dist} placeholder="facultatif" onChange={(e) => setDist(e.target.value)} />}</Field>
          ) : null}
        </div>
        <div className="field">
          <span className="label">Intensité</span>
          <Segmented label="Intensité" value={intensity} onChange={setIntensity} options={([1, 2, 3] as const).map((v) => ({ value: v, label: INTENSITY[v] }))} />
        </div>
        <Field label="Note">{(id) => <input id={id} value={note} placeholder="Ex. fractionné 6 × 400 m" onChange={(e) => setNote(e.target.value)} />}</Field>
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}

/* ================= Alimentation ================= */
function defaultMealType(): MealType {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 18) return 'snack';
  return 'dinner';
}

export function MealForm({ date, onClose, edit, initialType }: Close & { date: DateKey; edit?: Meal; initialType?: MealType }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const [type, setType] = useState<MealType>(edit?.type || initialType || defaultMealType());
  const [name, setName] = useState(edit?.name || '');
  const [kcal, setKcal] = useState(edit?.kcal ? String(edit.kcal) : '');
  const [quality, setQuality] = useState<MealQuality>(edit?.quality || 'balanced');
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr('Décris ce que tu as mangé.');
    const k = Math.round(parseNum(kcal));
    const meal = { id: edit?.id || uid(), type, name: name.trim(), kcal: k > 0 ? k : undefined, quality };
    updateDay(date, (d) => ({ ...d, meals: edit ? d.meals.map((m) => (m.id === edit.id ? meal : m)) : [...d.meals, meal] }));
    toast(edit ? 'Repas modifié' : 'Repas ajouté');
    onClose();
  };
  const del = edit
    ? () => {
        undoable(['day-' + date], 'Repas supprimé', () => updateDay(date, (d) => ({ ...d, meals: d.meals.filter((m) => m.id !== edit.id) })));
        onClose();
      }
    : undefined;
  return (
    <Sheet title={edit ? 'Modifier le repas' : 'Ajouter un repas'} onClose={onClose} footer={<Foot form="f-meal" onClose={onClose} onDelete={del} />}>
      <form id="f-meal" onSubmit={submit} className="form">
        <div className="field">
          <span className="label">Repas</span>
          <Segmented label="Type de repas" value={type} onChange={setType} options={MEAL_TYPES} />
        </div>
        <Field label="Qu'as-tu mangé ?">{(id) => <input id={id} value={name} placeholder="Ex. salade de lentilles, yaourt" onChange={(e) => setName(e.target.value)} />}</Field>
        <div className="field">
          <span className="label">Ressenti</span>
          <Segmented label="Qualité du repas" value={quality} onChange={setQuality} options={QUALITY} />
        </div>
        <Field label="Calories (kcal)" hint={s.kcalGoal ? `Objectif du jour : ${s.kcalGoal} kcal` : 'Facultatif'}>
          {(id) => <input id={id} inputMode="numeric" value={kcal} placeholder="facultatif" onChange={(e) => setKcal(e.target.value)} />}
        </Field>
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}

/* ================= Sommeil ================= */
export function SleepForm({ date, onClose }: Close & { date: DateKey }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const cur = getDay(docs, date).sleep;
  const [bed, setBed] = useState(cur?.bed || s.bedtime);
  const [wake, setWake] = useState(cur?.wake || '07:00');
  const [quality, setQuality] = useState(cur?.quality || 3);
  const [note, setNote] = useState(cur?.note || '');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!bed || !wake) return;
    updateDay(date, (d) => ({ ...d, sleep: { bed, wake, quality, note: note.trim() || undefined } }));
    toast('Nuit enregistrée');
    onClose();
  };
  const del = cur
    ? () => {
        undoable(['day-' + date], 'Nuit supprimée', () =>
          updateDay(date, (d) => {
            const n = { ...d };
            delete n.sleep;
            return n;
          }),
        );
        onClose();
      }
    : undefined;
  return (
    <Sheet title={`Ma nuit · ${relativeDay(date).toLowerCase()}`} onClose={onClose} footer={<Foot form="f-sleep" onClose={onClose} onDelete={del} />}>
      <form id="f-sleep" onSubmit={submit} className="form">
        <div className="row2">
          <Field label="Couché à">{(id) => <input id={id} type="time" value={bed} onChange={(e) => setBed(e.target.value)} />}</Field>
          <Field label="Réveillé à">{(id) => <input id={id} type="time" value={wake} onChange={(e) => setWake(e.target.value)} />}</Field>
        </div>
        <p className="big-line">
          {bed && wake ? hours(sleepHours(bed, wake)) : '–'} <small className="muted">de sommeil · objectif {hours(s.sleepGoal)}</small>
        </p>
        <div className="field">
          <span className="label">Qualité : {SLEEP_QUALITY[quality - 1].toLowerCase()}</span>
          <Segmented label="Qualité du sommeil" value={quality} onChange={setQuality} options={[1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }))} />
        </div>
        <Field label="Note">{(id) => <input id={id} value={note} placeholder="Réveils, rêves, café tardif…" onChange={(e) => setNote(e.target.value)} />}</Field>
      </form>
    </Sheet>
  );
}

/* ================= Argent ================= */
export function TxForm({ onClose, edit, kind: kind0 = 'expense', date: date0 }: Close & { edit?: Transaction; kind?: TxKind; date?: DateKey }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const [kind, setKind] = useState<TxKind>(edit?.kind || kind0);
  const [amount, setAmount] = useState(edit ? String(edit.amount).replace('.', ',') : '');
  const [category, setCategory] = useState(edit?.category || (kind0 === 'income' ? INCOME_CATS[0] : 'Courses'));
  const [label, setLabel] = useState(edit?.label || '');
  const [date, setDate] = useState(edit?.date || date0 || todayKey());
  const [err, setErr] = useState('');
  const cats = kind === 'expense' ? EXPENSE_CATS : INCOME_CATS;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const a = Math.round(parseNum(amount) * 100) / 100;
    if (!(a > 0)) return setErr('Indique un montant.');
    if (!date) return setErr('Indique une date.');
    const tx: Transaction = { id: edit?.id || uid(), date, kind, amount: a, category: cats.includes(category) ? category : cats[0], label: label.trim() || category };
    if (edit) {
      const oldM = monthOf(edit.date);
      setMonthTx(oldM, getMonthTx(docs, oldM).filter((t) => t.id !== edit.id));
    }
    addTransaction(tx);
    toast(edit ? 'Opération modifiée' : kind === 'expense' ? 'Dépense ajoutée' : 'Revenu ajouté');
    onClose();
  };
  const del = edit
    ? () => {
        const m = monthOf(edit.date);
        undoable(['money-' + m], 'Opération supprimée', () => setMonthTx(m, getMonthTx(docs, m).filter((t) => t.id !== edit.id)));
        onClose();
      }
    : undefined;
  return (
    <Sheet title={edit ? "Modifier l'opération" : kind === 'expense' ? 'Nouvelle dépense' : 'Nouveau revenu'} onClose={onClose} footer={<Foot form="f-tx" onClose={onClose} onDelete={del} />}>
      <form id="f-tx" onSubmit={submit} className="form">
        <Segmented
          label="Type d'opération"
          value={kind}
          onChange={(k) => {
            setKind(k);
            setCategory(k === 'expense' ? 'Courses' : INCOME_CATS[0]);
          }}
          options={[
            { value: 'expense', label: 'Dépense' },
            { value: 'income', label: 'Revenu' },
          ]}
        />
        <div className="row2">
          <Field label={`Montant (${s.currency})`}>{(id) => <input id={id} inputMode="decimal" value={amount} placeholder="0,00" onChange={(e) => setAmount(e.target.value)} />}</Field>
          <Field label="Date">{(id) => <input id={id} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}</Field>
        </div>
        <Field label="Catégorie">
          {(id) => (
            <select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
              {cats.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Libellé">{(id) => <input id={id} value={label} placeholder="Ex. courses de la semaine" onChange={(e) => setLabel(e.target.value)} />}</Field>
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}

/* ================= Objectifs ================= */
export function GoalForm({ onClose, edit }: Close & { edit?: Goal }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const [title, setTitle] = useState(edit?.title || '');
  const [category, setCategory] = useState<GoalCategory>(edit?.category || 'personal');
  const [current, setCurrent] = useState(String(edit?.current ?? 0).replace('.', ','));
  const [target, setTarget] = useState(edit ? String(edit.target).replace('.', ',') : '');
  const [unit, setUnit] = useState(edit?.unit || '');
  const [deadline, setDeadline] = useState(edit?.deadline || '');
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setErr("Donne un nom à l'objectif.");
    const t = parseNum(target);
    if (!(t > 0)) return setErr('Indique une valeur cible (ex. 10, 5000…). Pour un objectif « oui/non », mets 1.');
    const c = parseNum(current);
    const g: Goal = {
      id: edit?.id || uid(),
      title: title.trim(),
      category,
      current: Number.isFinite(c) ? c : 0,
      target: t,
      unit: unit.trim(),
      deadline: deadline || undefined,
      createdAt: edit?.createdAt || todayKey(),
      doneAt: edit?.doneAt,
    };
    const list = getGoals(docs);
    setGoals(edit ? list.map((x) => (x.id === g.id ? g : x)) : [...list, g]);
    toast(edit ? 'Objectif modifié' : 'Objectif créé');
    onClose();
  };
  const del = edit
    ? () => {
        undoable(['goals'], 'Objectif supprimé', () => setGoals(getGoals(docs).filter((x) => x.id !== edit.id)));
        onClose();
      }
    : undefined;
  return (
    <Sheet title={edit ? "Modifier l'objectif" : 'Nouvel objectif'} onClose={onClose} footer={<Foot form="f-goal" onClose={onClose} onDelete={del} />}>
      <form id="f-goal" onSubmit={submit} className="form">
        <Field label="Objectif">{(id) => <input id={id} value={title} placeholder="Ex. courir 10 km, épargner 3 000 €" onChange={(e) => setTitle(e.target.value)} />}</Field>
        <Field label="Domaine">
          {(id) => (
            <select id={id} value={category} onChange={(e) => setCategory(e.target.value as GoalCategory)}>
              {GOAL_CATS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <div className="row3">
          <Field label="Où j'en suis">{(id) => <input id={id} inputMode="decimal" value={current} onChange={(e) => setCurrent(e.target.value)} />}</Field>
          <Field label="Cible">{(id) => <input id={id} inputMode="decimal" value={target} placeholder="10" onChange={(e) => setTarget(e.target.value)} />}</Field>
          <Field label="Unité">{(id) => <input id={id} value={unit} placeholder="km, €, livres" onChange={(e) => setUnit(e.target.value)} />}</Field>
        </div>
        <Field label="Échéance" hint="Facultatif">
          {(id) => <input id={id} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />}
        </Field>
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}

/* ================= Habitudes ================= */
export function HabitForm({ onClose, edit }: Close & { edit?: Habit }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const [name, setName] = useState(edit?.name || '');
  const [days, setDays] = useState<number[]>(edit?.days || [0, 1, 2, 3, 4, 5, 6]);
  const [target, setTarget] = useState(edit?.target || 1);
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr("Donne un nom à l'habitude.");
    if (!days.length) return setErr('Choisis au moins un jour.');
    const h: Habit = { id: edit?.id || uid(), name: name.trim(), days: [...days].sort(), target, createdAt: edit?.createdAt || todayKey(), archived: edit?.archived };
    const list = getHabits(docs);
    setHabits(edit ? list.map((x) => (x.id === h.id ? h : x)) : [...list, h]);
    toast(edit ? 'Habitude modifiée' : 'Habitude ajoutée');
    onClose();
  };
  const del = edit
    ? () => {
        undoable(['habits'], 'Habitude supprimée', () => setHabits(getHabits(docs).filter((x) => x.id !== edit.id)));
        onClose();
      }
    : undefined;
  const toggleDay = (d: number) => setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  return (
    <Sheet title={edit ? "Modifier l'habitude" : 'Nouvelle habitude'} onClose={onClose} footer={<Foot form="f-habit" onClose={onClose} onDelete={del} />}>
      <form id="f-habit" onSubmit={submit} className="form">
        <Field label="Habitude">{(id) => <input id={id} value={name} placeholder="Ex. boire un thé sans sucre, marcher 20 min" onChange={(e) => setName(e.target.value)} />}</Field>
        <div className="field">
          <span className="label">Jours</span>
          <div className="days" role="group" aria-label="Jours de la semaine">
            {DOW_SHORT.map((d, i) => (
              <button type="button" key={d} className={days.includes(i) ? 'on' : ''} aria-pressed={days.includes(i)} onClick={() => toggleDay(i)}>
                {d}
              </button>
            ))}
          </div>
          <div className="quick-days">
            <button type="button" className="link" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])}>
              Tous les jours
            </button>
            <button type="button" className="link" onClick={() => setDays([0, 1, 2, 3, 4])}>
              En semaine
            </button>
            <button type="button" className="link" onClick={() => setDays([5, 6])}>
              Week-end
            </button>
          </div>
        </div>
        <div className="field">
          <span className="label">Combien de fois par jour ?</span>
          <Segmented label="Fois par jour" value={target} onChange={setTarget} options={[1, 2, 3, 4, 5].map((v) => ({ value: v, label: `${v}×` }))} />
        </div>
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}

/* ================= Projets ================= */
export function ProjectForm({ onClose, edit, onSaved }: Close & { edit?: Project; onSaved?: (p: Project) => void }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const [name, setName] = useState(edit?.name || '');
  const [description, setDescription] = useState(edit?.description || '');
  const [status, setStatus] = useState<ProjectStatus>(edit?.status || 'active');
  const [deadline, setDeadline] = useState(edit?.deadline || '');
  const [firstTasks, setFirstTasks] = useState('');
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr('Donne un nom au projet.');
    const extra = firstTasks
      .split('\n')
      .map((t) => t.trim())
      .filter(Boolean)
      .map((text) => ({ id: uid(), text, done: false }));
    const p: Project = {
      id: edit?.id || uid(),
      name: name.trim(),
      description: description.trim() || undefined,
      status,
      deadline: deadline || undefined,
      tasks: [...(edit?.tasks || []), ...extra],
      createdAt: edit?.createdAt || todayKey(),
    };
    const list = getProjects(docs);
    setProjects(edit ? list.map((x) => (x.id === p.id ? p : x)) : [p, ...list]);
    toast(edit ? 'Projet modifié' : 'Projet créé');
    onSaved?.(p);
    onClose();
  };
  const del = edit
    ? () => {
        undoable(['projects'], 'Projet supprimé', () => setProjects(getProjects(docs).filter((x) => x.id !== edit.id)));
        onClose();
      }
    : undefined;
  return (
    <Sheet title={edit ? 'Modifier le projet' : 'Nouveau projet'} onClose={onClose} footer={<Foot form="f-project" onClose={onClose} onDelete={del} />}>
      <form id="f-project" onSubmit={submit} className="form">
        <Field label="Nom du projet">{(id) => <input id={id} value={name} placeholder="Ex. rénover la chambre" onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Description">{(id) => <textarea id={id} rows={2} value={description} placeholder="Facultatif" onChange={(e) => setDescription(e.target.value)} />}</Field>
        <div className="field">
          <span className="label">Statut</span>
          <Segmented label="Statut" value={status} onChange={setStatus} options={PROJECT_STATUS} />
        </div>
        <Field label="Échéance" hint="Facultatif">
          {(id) => <input id={id} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />}
        </Field>
        <Field label={edit ? 'Ajouter des tâches' : 'Premières tâches'} hint="Une tâche par ligne">
          {(id) => <textarea id={id} rows={3} value={firstTasks} placeholder={'Lister le matériel\nDemander un devis'} onChange={(e) => setFirstTasks(e.target.value)} />}
        </Field>
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}
