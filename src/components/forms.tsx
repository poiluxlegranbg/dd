import { useState, type CSSProperties, type FormEvent } from 'react';
import { ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { Field, Segmented, Sheet } from './ui';
import { Body } from './Body';
import { useApp } from '../app-context';
import {
  addTransaction,
  getDay,
  getGoals,
  getHabits,
  getMealLibrary,
  getMonthTx,
  getProgram,
  getProjects,
  getSettings,
  setGoals,
  setHabits,
  setMealLibrary,
  setMonthTx,
  setProgram,
  setProjects,
  uid,
  updateDay,
  updateSettings,
  useDocs,
} from '../lib/data';
import { DOW_SHORT, monthOf, relativeDay, sleepHours, todayKey } from '../lib/date';
import { hours, int, num, parseNum } from '../lib/format';
import {
  DISTANCE_SPORTS,
  EXPENSE_CATS,
  FIXED_CATS,
  GOAL_CATS,
  INCOME_CATS,
  INTENSITY,
  MACROS,
  MEAL_TYPES,
  MUSCLE_LABEL,
  MUSCLES,
  PROJECT_STATUS,
  SAVINGS_CAT,
  SLEEP_Q3,
  SPORT_TYPES,
  sleepQ3,
} from '../lib/labels';
import type {
  DateKey,
  Exercise,
  Goal,
  GoalCategory,
  Habit,
  Macros,
  Meal,
  MealType,
  MuscleId,
  Project,
  ProjectStatus,
  SavedMeal,
  SessionPlan,
  Transaction,
  TxKind,
  Workout,
} from '../lib/types';

type Close = { onClose: () => void };

function Foot({ onClose, label = 'Enregistrer', onDelete, form }: Close & { label?: string; onDelete?: () => void; form: string }) {
  return (
    <>
      {onDelete ? (
        <button type="button" className="btn ghost danger-text" onClick={onDelete} aria-label="Supprimer">
          <Trash2 /> <span className="del-label">Supprimer</span>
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

const numStr = (n?: number) => (n ? String(n).replace('.', ',') : '');
const pos = (s: string, digits = 0) => {
  const n = parseNum(s);
  if (!(n > 0)) return undefined;
  const f = Math.pow(10, digits);
  return Math.round(n * f) / f;
};
/** kcal estimées à partir des macros : 4 kcal/g de protéines et glucides, 9 kcal/g de lipides. */
export const kcalFromMacros = (m: Macros) => Math.round(4 * (m.protein || 0) + 4 * (m.carbs || 0) + 9 * (m.fat || 0));

/** Champs calories + macros, partagés par le repas du jour et le repas enregistré. */
function MacroFields({ v, set }: { v: Record<'kcal' | 'protein' | 'carbs' | 'fat', string>; set: (k: 'kcal' | 'protein' | 'carbs' | 'fat', val: string) => void }) {
  const est = kcalFromMacros({ protein: pos(v.protein, 1), carbs: pos(v.carbs, 1), fat: pos(v.fat, 1) });
  return (
    <div className="macro-in">
      <Field label="Calories (kcal)" hint={!v.kcal && est ? `≈ ${est} kcal d'après les macros` : undefined}>
        {(id) => <input id={id} inputMode="numeric" value={v.kcal} placeholder={est ? String(est) : '0'} onChange={(e) => set('kcal', e.target.value)} />}
      </Field>
      {MACROS.map((m) => (
        <Field key={m.key} label={`${m.label} (g)`}>
          {(id) => <input id={id} inputMode="decimal" value={v[m.key]} placeholder="0" style={{ '--mc': m.color } as CSSProperties} onChange={(e) => set(m.key, e.target.value)} />}
        </Field>
      ))}
    </div>
  );
}

function readMacros(v: Record<'kcal' | 'protein' | 'carbs' | 'fat', string>): Macros {
  const m: Macros = { protein: pos(v.protein, 1), carbs: pos(v.carbs, 1), fat: pos(v.fat, 1) };
  m.kcal = pos(v.kcal) ?? (kcalFromMacros(m) || undefined);
  return m;
}

export function macroLine(m: Macros): string {
  const parts = [m.kcal ? `${int(m.kcal)} kcal` : '', m.protein ? `P ${num(m.protein)} g` : '', m.carbs ? `G ${num(m.carbs)} g` : '', m.fat ? `L ${num(m.fat)} g` : ''];
  return parts.filter(Boolean).join(' · ');
}

export function MealForm({ date, onClose, edit, initialType }: Close & { date: DateKey; edit?: Meal; initialType?: MealType }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const library = getMealLibrary(docs);
  const [type, setType] = useState<MealType>(edit?.type || initialType || defaultMealType());
  const [name, setName] = useState(edit?.name || '');
  const [v, setV] = useState({ kcal: numStr(edit?.kcal), protein: numStr(edit?.protein), carbs: numStr(edit?.carbs), fat: numStr(edit?.fat) });
  const [save, setSave] = useState(false);
  const [err, setErr] = useState('');
  const fill = (m: SavedMeal) => {
    setName(m.name);
    setV({ kcal: numStr(m.kcal), protein: numStr(m.protein), carbs: numStr(m.carbs), fat: numStr(m.fat) });
  };
  const known = library.some((m) => m.name.toLowerCase() === name.trim().toLowerCase());
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr('Décris ce que tu as mangé.');
    const macros = readMacros(v);
    const meal: Meal = { id: edit?.id || uid(), type, name: name.trim(), ...macros };
    updateDay(date, (d) => ({ ...d, meals: edit ? d.meals.map((m) => (m.id === edit.id ? meal : m)) : [...d.meals, meal] }));
    if (save && !known) setMealLibrary([...library, { id: uid(), name: meal.name, type, ...macros }]);
    toast(edit ? 'Repas modifié' : save && !known ? 'Repas ajouté et enregistré' : 'Repas ajouté');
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
        {!edit && library.length ? (
          <div className="field">
            <span className="label">Mes repas enregistrés</span>
            <div className="pick-list" role="group" aria-label="Remplir avec un repas enregistré">
              {library.map((m) => (
                <button type="button" key={m.id} className={m.name === name ? 'pick on' : 'pick'} onClick={() => fill(m)}>
                  <b>{m.name}</b>
                  <small>{m.kcal ? `${int(m.kcal)} kcal` : ''}</small>
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <Field label="Qu'as-tu mangé ?">{(id) => <input id={id} value={name} placeholder="Ex. poulet, riz, brocolis" onChange={(e) => setName(e.target.value)} />}</Field>
        <MacroFields v={v} set={(k, val) => setV((cur) => ({ ...cur, [k]: val }))} />
        <p className="hint">
          Repère pour ce repas : {int(s.mealGoals[type].kcal)} kcal · P {s.mealGoals[type].protein} g · G {s.mealGoals[type].carbs} g · L {s.mealGoals[type].fat} g
        </p>
        {!known ? (
          <label className="check-line">
            <input type="checkbox" checked={save} onChange={(e) => setSave(e.target.checked)} />
            <span>Ajouter à mes repas enregistrés</span>
          </label>
        ) : null}
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}

/** Repas pré-écrit (bibliothèque). */
export function SavedMealForm({ onClose, edit }: Close & { edit?: SavedMeal }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const [name, setName] = useState(edit?.name || '');
  const [type, setType] = useState<MealType | ''>(edit?.type || '');
  const [v, setV] = useState({ kcal: numStr(edit?.kcal), protein: numStr(edit?.protein), carbs: numStr(edit?.carbs), fat: numStr(edit?.fat) });
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr('Donne un nom au repas.');
    const m: SavedMeal = { id: edit?.id || uid(), name: name.trim(), type: type || undefined, ...readMacros(v) };
    const list = getMealLibrary(docs);
    setMealLibrary(edit ? list.map((x) => (x.id === m.id ? m : x)) : [...list, m]);
    toast(edit ? 'Repas enregistré modifié' : 'Repas enregistré');
    onClose();
  };
  const del = edit
    ? () => {
        undoable(['mealLibrary'], 'Repas enregistré supprimé', () => setMealLibrary(getMealLibrary(docs).filter((x) => x.id !== edit.id)));
        onClose();
      }
    : undefined;
  return (
    <Sheet title={edit ? 'Modifier le repas enregistré' : 'Nouveau repas enregistré'} onClose={onClose} footer={<Foot form="f-saved" onClose={onClose} onDelete={del} />}>
      <form id="f-saved" onSubmit={submit} className="form">
        <Field label="Nom">{(id) => <input id={id} value={name} placeholder="Ex. bowl poulet-riz" onChange={(e) => setName(e.target.value)} />}</Field>
        <div className="field">
          <span className="label">Moment habituel</span>
          <Segmented label="Moment habituel" value={type} onChange={setType} options={[{ value: '' as const, label: 'Tous' }, ...MEAL_TYPES]} />
        </div>
        <MacroFields v={v} set={(k, val) => setV((cur) => ({ ...cur, [k]: val }))} />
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
  const [quality, setQuality] = useState(sleepQ3(cur?.quality || 3));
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
          <span className="label">Qualité</span>
          <Segmented label="Qualité du sommeil" value={quality} onChange={setQuality} options={SLEEP_Q3} />
        </div>
        <Field label="Note">{(id) => <input id={id} value={note} placeholder="Réveils, rêves, café tardif…" onChange={(e) => setNote(e.target.value)} />}</Field>
      </form>
    </Sheet>
  );
}

/* ================= Programme sportif ================= */
export function SessionForm({ onClose, edit, assignDay }: Close & { edit?: SessionPlan; assignDay?: number }) {
  const { toast, undoable } = useApp();
  const docs = useDocs();
  const [name, setName] = useState(edit?.name || '');
  const [short, setShort] = useState(edit?.short || '');
  const [muscles, setMuscles] = useState<MuscleId[]>(edit?.muscles || []);
  const [exercises, setExercises] = useState<Exercise[]>(edit?.exercises?.length ? edit.exercises : [{ id: uid(), name: '' }]);
  const [err, setErr] = useState('');
  const toggle = (m: MuscleId) => setMuscles((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
  const setEx = (id: string, patch: Partial<Exercise>) => setExercises((cur) => cur.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const moveEx = (i: number, d: number) =>
    setExercises((cur) => {
      const n = [...cur];
      const [x] = n.splice(i, 1);
      n.splice(i + d, 0, x);
      return n;
    });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setErr('Donne un nom à la séance.');
    const ex = exercises.filter((x) => x.name.trim()).map((x) => ({ ...x, name: x.name.trim(), reps: x.reps?.trim() || undefined }));
    const plan: SessionPlan = { id: edit?.id || uid(), name: name.trim(), short: short.trim() || undefined, muscles, exercises: ex };
    const p = getProgram(docs);
    const sessions = edit ? p.sessions.map((x) => (x.id === plan.id ? plan : x)) : [...p.sessions, plan];
    const week = assignDay !== undefined ? p.week.map((w, i) => (i === assignDay ? plan.id : w)) : p.week;
    setProgram({ sessions, week });
    toast(edit ? 'Séance modifiée' : 'Séance créée');
    onClose();
  };
  const del = edit
    ? () => {
        undoable(['program'], 'Séance supprimée du programme', () => {
          const p = getProgram(docs);
          setProgram({ sessions: p.sessions.filter((x) => x.id !== edit.id), week: p.week.map((w) => (w === edit.id ? null : w)) });
        });
        onClose();
      }
    : undefined;
  return (
    <Sheet title={edit ? 'Modifier la séance' : 'Nouvelle séance'} onClose={onClose} footer={<Foot form="f-session" onClose={onClose} onDelete={del} />}>
      <form id="f-session" onSubmit={submit} className="form">
        <div className="row2">
          <Field label="Nom de la séance">{(id) => <input id={id} value={name} placeholder="Ex. Pectoraux & triceps" onChange={(e) => setName(e.target.value)} />}</Field>
          <Field label="Nom court" hint="Affiché dans la vue semaine">
            {(id) => <input id={id} value={short} maxLength={12} placeholder="Ex. Push" onChange={(e) => setShort(e.target.value)} />}
          </Field>
        </div>
        <div className="field">
          <span className="label">Muscles ciblés · touche le mannequin ou la liste</span>
          <div className="muscle-pick">
            <Body muscles={muscles} view="both" size={210} state="todo" onToggle={toggle} />
            <div className="tag-pick" role="group" aria-label="Muscles ciblés">
              {MUSCLES.map((m) => (
                <button type="button" key={m} className={muscles.includes(m) ? 'on' : ''} aria-pressed={muscles.includes(m)} onClick={() => toggle(m)}>
                  {MUSCLE_LABEL[m]}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="field">
          <span className="label">Exercices</span>
          <ol className="ex-edit">
            {exercises.map((x, i) => (
              <li key={x.id}>
                <input aria-label={`Exercice ${i + 1}`} value={x.name} placeholder="Ex. Développé couché" onChange={(e) => setEx(x.id, { name: e.target.value })} />
                <input
                  aria-label={`Séries, exercice ${i + 1}`}
                  className="ex-sets"
                  inputMode="numeric"
                  value={x.sets ? String(x.sets) : ''}
                  placeholder="séries"
                  onChange={(e) => setEx(x.id, { sets: Math.round(parseNum(e.target.value)) || undefined })}
                />
                <input aria-label={`Répétitions, exercice ${i + 1}`} className="ex-reps" value={x.reps || ''} placeholder="répét." onChange={(e) => setEx(x.id, { reps: e.target.value })} />
                <span className="ex-tools">
                  <button type="button" className="icon-btn tiny" aria-label="Monter" disabled={i === 0} onClick={() => moveEx(i, -1)}>
                    <ArrowUp />
                  </button>
                  <button type="button" className="icon-btn tiny" aria-label="Retirer l'exercice" onClick={() => setExercises((cur) => cur.filter((y) => y.id !== x.id))}>
                    <X />
                  </button>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" className="btn ghost small add-inline" onClick={() => setExercises((cur) => [...cur, { id: uid(), name: '' }])}>
            <Plus /> Ajouter un exercice
          </button>
        </div>
        {err ? <p className="error">{err}</p> : null}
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
  // dépense fixe : proposée selon la catégorie tant qu'on ne l'a pas changée soi-même
  const [fixedSet, setFixedSet] = useState<boolean | undefined>(edit?.fixed);
  const fixed = fixedSet ?? FIXED_CATS.includes(category);
  const [label, setLabel] = useState(edit?.label || '');
  const [date, setDate] = useState(edit?.date || date0 || todayKey());
  const [err, setErr] = useState('');
  const cats = kind === 'expense' ? EXPENSE_CATS : INCOME_CATS;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const a = Math.round(parseNum(amount) * 100) / 100;
    if (!(a > 0)) return setErr('Indique un montant.');
    if (!date) return setErr('Indique une date.');
    const cat = cats.includes(category) ? category : cats[0];
    const tx: Transaction = { id: edit?.id || uid(), date, kind, amount: a, category: cat, label: label.trim() || category };
    if (kind === 'expense' && cat !== SAVINGS_CAT && fixedSet !== undefined && fixedSet !== FIXED_CATS.includes(cat)) tx.fixed = fixedSet;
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
        {kind === 'expense' && category !== SAVINGS_CAT ? (
          <label className="check-line">
            <input type="checkbox" checked={fixed} onChange={(e) => setFixedSet(e.target.checked)} />
            <span>Dépense fixe (revient chaque mois : loyer, abonnement…)</span>
          </label>
        ) : kind === 'expense' ? (
          <p className="hint">Un virement vers l'épargne compte comme de l'argent mis de côté, pas comme une dépense.</p>
        ) : null}
        {err ? <p className="error">{err}</p> : null}
      </form>
    </Sheet>
  );
}

/** Capital de départ : point de départ de la courbe d'évolution. */
export function CapitalForm({ onClose }: Close) {
  const { toast } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const [amount, setAmount] = useState(s.capitalStartDate ? String(s.capitalStart).replace('.', ',') : '');
  const [date, setDate] = useState(s.capitalStartDate || todayKey());
  const [err, setErr] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const a = parseNum(amount);
    if (!Number.isFinite(a)) return setErr('Indique un montant (0 si tu pars de zéro).');
    if (!date) return setErr('Indique une date.');
    updateSettings({ capitalStart: Math.round(a * 100) / 100, capitalStartDate: date });
    toast('Capital de départ enregistré');
    onClose();
  };
  return (
    <Sheet title="Mon capital de départ" onClose={onClose} footer={<Foot form="f-capital" onClose={onClose} />}>
      <form id="f-capital" onSubmit={submit} className="form">
        <p className="muted">
          Indique ce que tu possèdes (comptes + épargne) à une date donnée. Ensuite, chaque revenu et chaque dépense notés font évoluer la courbe.
        </p>
        <div className="row2">
          <Field label={`Montant (${s.currency})`}>{(id) => <input id={id} inputMode="decimal" value={amount} placeholder="Ex. 4 500" onChange={(e) => setAmount(e.target.value)} />}</Field>
          <Field label="À la date du">{(id) => <input id={id} type="date" value={date} max={todayKey()} onChange={(e) => setDate(e.target.value)} />}</Field>
        </div>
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
