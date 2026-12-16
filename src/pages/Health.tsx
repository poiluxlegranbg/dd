import { useState, type CSSProperties } from 'react';
import { Candy, Check, Copy, Droplet, Drumstick, Dumbbell, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../app-context';
import { MealForm, SavedMealForm, SessionForm, SleepForm, WorkoutForm, macroLine } from '../components/forms';
import { Kpis, PageHead } from '../components/PageHead';
import { Bars, Empty } from '../components/ui';
import { Body } from '../components/Body';
import { MacroSummary, SleepNight, SportWeek, WaterPour } from '../widgets/Widgets';
import {
  addWater,
  getDay,
  getMealLibrary,
  getProgram,
  getSettings,
  isStarterProgram,
  macroTotals,
  setProgram,
  sleepOf,
  toggleExercise,
  toggleTraining,
  trainingState,
  uid,
  updateDay,
  useDocs,
  waterTotal,
  weekSport,
} from '../lib/data';
import { addDays, DOW_LETTERS, DOW_SHORT, lastDays, minToTime, relativeDay, shortDate, startOfWeek, timeToMin, weekday } from '../lib/date';
import { hours, int, liters, num, parseNum } from '../lib/format';
import { INTENSITY, MEAL_LABEL, MEAL_TYPES, MUSCLE_LABEL, MUSCLES, SLEEP_Q3, sleepQ3 } from '../lib/labels';
import type { Docs } from '../lib/store';
import type { DateKey, DayLog, MealType, MuscleId, SavedMeal } from '../lib/types';

const style = (c: string) => ({ '--mc': c }) as CSSProperties;

function series(docs: Docs, end: DateKey, n: number, pick: (d: DayLog) => number, fmt: (v: number) => string, current: DateKey) {
  return lastDays(end, n).map((k) => {
    const v = pick(getDay(docs, k));
    return { key: k, label: n > 10 ? String(Number(k.slice(8))) : DOW_LETTERS[weekday(k)], value: v, tip: `${relativeDay(k)} · ${fmt(v)}`, current: k === current };
  });
}

/* ================= Sport ================= */
const STATE_TEXT = { done: 'Séance faite', missed: 'Séance manquée', todo: 'Séance du jour', future: 'Séance à venir', rest: 'Jour de repos' };

/** Séance du jour en détail : séries, répétitions et cases à cocher. */
function SessionToday({ date }: { date: DateKey }) {
  const { today, openSheet } = useApp();
  const docs = useDocs();
  const day = getDay(docs, date);
  const tr = trainingState(docs, date, today);
  const session = tr.session;
  const checked = day.training?.sessionId === session?.id ? day.training?.ex || [] : [];
  const future = date > today;
  if (!session) {
    return (
      <div className="sp-day full st-rest">
        <div className="sp-info">
          <span className="eyebrow">{relativeDay(date, today)}</span>
          <h3 className="sp-name">Jour de repos</h3>
          <p className="muted">La récupération fait partie de l'entraînement. Une marche ou des étirements restent bienvenus.</p>
          <button type="button" className="btn soft" onClick={() => openSheet((c) => <WorkoutForm date={date} onClose={c} />)}>
            <Plus /> Activité libre
          </button>
        </div>
        <Body muscles={[]} state="rest" view="both" size={200} />
      </div>
    );
  }
  return (
    <div className={`sp-day full st-${tr.state}`}>
      <div className="sp-info">
        <span className="eyebrow">
          {relativeDay(date, today)} · {STATE_TEXT[tr.state].toLowerCase()}
        </span>
        <h3 className="sp-name">{session.name}</h3>
        {session.exercises.length ? (
          <ul className="ex-check">
            {session.exercises.map((x) => {
              const on = tr.state === 'done' || checked.includes(x.id);
              return (
                <li key={x.id}>
                  <label className={on ? 'on' : ''}>
                    <input type="checkbox" checked={on} disabled={future} onChange={() => toggleExercise(date, session, x.id)} />
                    <span className="ex-n">{x.name}</span>
                    {x.sets || x.reps ? (
                      <span className="ex-sr">
                        {x.sets ? `${x.sets} ×` : ''} {x.reps || ''}
                      </span>
                    ) : null}
                  </label>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted small">Ajoute des exercices à cette séance dans ton programme.</p>
        )}
        <div className="btn-row">
          <button type="button" className={tr.state === 'done' ? 'btn done-btn on' : 'btn done-btn'} aria-pressed={tr.state === 'done'} disabled={future} onClick={() => toggleTraining(date, session.id)}>
            <Check strokeWidth={3} /> {tr.state === 'done' ? 'Séance faite' : future ? 'À venir' : 'Marquer faite'}
          </button>
          <button type="button" className="btn ghost small" onClick={() => openSheet((c) => <SessionForm edit={session} onClose={c} />)}>
            <Pencil /> Modifier
          </button>
        </div>
      </div>
      <Body muscles={session.muscles} state={tr.state} view="both" size={220} />
    </div>
  );
}

/** Semaine type : une séance (ou repos) par jour. */
function WeekPlanner() {
  const { openSheet } = useApp();
  const docs = useDocs();
  const program = getProgram(docs);
  const setDay = (i: number, id: string | null) => setProgram({ ...program, week: program.week.map((w, j) => (j === i ? id : w)) });
  return (
    <ol className="planner">
      {DOW_SHORT.map((d, i) => {
        const s = program.sessions.find((x) => x.id === program.week[i]);
        return (
          <li key={d}>
            <span className="pl-d">{d}</span>
            <Body muscles={s?.muscles || []} state={s ? 'future' : 'rest'} view="front" size={54} label={s ? s.name : 'Repos'} />
            <select
              aria-label={`Séance du ${d.toLowerCase()}`}
              value={program.week[i] || ''}
              onChange={(e) => {
                if (e.target.value === '+') openSheet((c) => <SessionForm assignDay={i} onClose={c} />);
                else setDay(i, e.target.value || null);
              }}
            >
              <option value="">Repos</option>
              {program.sessions.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.short || x.name}
                </option>
              ))}
              <option value="+">+ Nouvelle séance…</option>
            </select>
          </li>
        );
      })}
    </ol>
  );
}

function SessionLibrary() {
  const { openSheet } = useApp();
  const docs = useDocs();
  const program = getProgram(docs);
  const used = (id: string) =>
    program.week
      .map((w, i) => (w === id ? DOW_SHORT[i].toLowerCase() : ''))
      .filter(Boolean)
      .join(', ');
  return (
    <div className="sessions">
      {program.sessions.map((s) => (
        <article key={s.id} className="session-card">
          <Body muscles={s.muscles} state="future" view="both" size={110} />
          <div className="sc-info">
            <h3>{s.name}</h3>
            <p className="muted small">{used(s.id) ? `Le ${used(s.id)}` : 'Pas encore placée dans la semaine'}</p>
            <p className="small">{s.exercises.map((x) => x.name).join(' · ') || 'Aucun exercice'}</p>
            <div className="btn-row tight">
              <button type="button" className="btn ghost small" onClick={() => openSheet((c) => <SessionForm edit={s} onClose={c} />)}>
                <Pencil /> Modifier
              </button>
              <button
                type="button"
                className="icon-btn tiny"
                aria-label={`Dupliquer ${s.name}`}
                onClick={() => setProgram({ ...program, sessions: [...program.sessions, { ...s, id: uid(), name: `${s.name} (copie)`, exercises: s.exercises.map((x) => ({ ...x, id: uid() })) }] })}
              >
                <Copy />
              </button>
            </div>
          </div>
        </article>
      ))}
      <button type="button" className="session-add" onClick={() => openSheet((c) => <SessionForm onClose={c} />)}>
        <Plus /> Nouvelle séance
      </button>
    </div>
  );
}

export function SportPage() {
  const { date, today, openSheet, confirm } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const end = date > today ? today : date;
  const starter = isStarterProgram(docs);

  // assiduité : séances prévues passées (4 semaines) faites ou non
  const past = lastDays(end, 28).map((k) => trainingState(docs, k, today));
  const planned = past.filter((x) => x.state === 'done' || x.state === 'missed' || x.state === 'todo');
  const doneN = past.filter((x) => x.state === 'done').length;
  const weekDays = Array.from({ length: 7 }, (_, i) => trainingState(docs, addDays(startOfWeek(date), i), today));
  const weekPlanned = weekDays.filter((x) => x.session).length;
  const weekDone = weekDays.filter((x) => x.state === 'done').length;

  // muscles travaillés sur 4 semaines
  const muscleCount = new Map<MuscleId, number>();
  for (const x of past) if (x.state === 'done' && x.session) for (const m of x.session.muscles) muscleCount.set(m, (muscleCount.get(m) || 0) + 1);
  const muscleTop = Math.max(1, ...muscleCount.values());
  const worked = MUSCLES.filter((m) => muscleCount.get(m)).sort((a, b) => (muscleCount.get(b) || 0) - (muscleCount.get(a) || 0));
  const forgotten = MUSCLES.filter((m) => !muscleCount.get(m));

  // activités libres
  const wk = weekSport(docs, date);
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(startOfWeek(end), (i - 7) * 7);
    const m = weekSport(docs, start).minutes;
    return { key: start, label: `${Number(start.slice(8))}/${Number(start.slice(5, 7))}`, value: m, tip: `Semaine du ${shortDate(start)} · ${m} min`, current: i === 7 };
  });
  const history = lastDays(end, 30)
    .reverse()
    .flatMap((k) => getDay(docs, k).workouts.map((w) => ({ ...w, date: k })));

  // poids
  const weights = lastDays(end, 90)
    .map((k) => ({ k, w: getDay(docs, k).weight }))
    .filter((x): x is { k: string; w: number } => !!x.w);
  const [weightInput, setWeightInput] = useState('');

  return (
    <div className="page" style={style('var(--c-sport)')}>
      <PageHead id="sport" sub="Ton programme de la semaine, séance par séance." dated>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <WorkoutForm date={date} onClose={c} />)}>
          <Plus /> Activité libre
        </button>
      </PageHead>

      <Kpis
        items={[
          { label: 'Cette semaine', value: `${weekDone} / ${weekPlanned}`, note: 'séances faites' },
          { label: 'Assiduité 4 semaines', value: planned.length ? `${Math.round((doneN / planned.length) * 100)} %` : '–', note: `${doneN} sur ${planned.length}` },
          { label: 'Activité libre', value: `${int(wk.minutes)} min`, note: 'cette semaine' },
          { label: 'Muscles travaillés', value: `${worked.length} / ${MUSCLES.length}`, note: 'sur 4 semaines' },
        ]}
      />

      <section className="card">
        <SessionToday date={date} />
      </section>
      <section className="card">
        <h2 className="card-title">Ma semaine</h2>
        <SportWeek date={date} />
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Mon programme</h2>
          {starter ? (
            <button
              type="button"
              className="btn ghost small"
              onClick={async () => {
                if (await confirm({ title: 'Repartir de zéro ?', text: "Le programme d'exemple sera vidé : tu pourras créer tes propres séances.", ok: 'Vider le programme', danger: true }))
                  setProgram({ sessions: [], week: [null, null, null, null, null, null, null] });
              }}
            >
              <Trash2 /> Repartir de zéro
            </button>
          ) : null}
        </div>
        {starter ? <p className="note">Programme d'exemple : modifie les séances, change les jours ou repars de zéro.</p> : null}
        <h3 className="sub-title">Semaine type</h3>
        <WeekPlanner />
        <h3 className="sub-title">Mes séances</h3>
        <SessionLibrary />
      </section>

      <div className="cols">
        <section className="card">
          <h2 className="card-title">Muscles · 4 semaines</h2>
          {worked.length ? (
            <ul className="hbars">
              {worked.map((m) => (
                <li key={m} style={style('var(--c-sport)')}>
                  <span>{MUSCLE_LABEL[m]}</span>
                  <span className="hbar">
                    <span style={{ width: `${((muscleCount.get(m) || 0) / muscleTop) * 100}%` }} />
                  </span>
                  <b>{muscleCount.get(m)}×</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">Coche tes séances pour voir les muscles travaillés.</p>
          )}
          {worked.length && forgotten.length ? <p className="muted small">Pas travaillés : {forgotten.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}.</p> : null}
        </section>
        <section className="card wide">
          <h2 className="card-title">Activités libres · minutes par semaine</h2>
          <Bars data={weeks} color="var(--c-sport)" goal={s.sportWeeklyGoal} goalLabel={`${s.sportWeeklyGoal} min`} height={130} />
          {day.workouts.length ? (
            <ul className="entries">
              {day.workouts.map((w) => (
                <li key={w.id}>
                  <button type="button" onClick={() => openSheet((c) => <WorkoutForm date={date} edit={w} onClose={c} />)}>
                    <b>{w.type}</b>
                    <span>
                      {w.minutes} min · {INTENSITY[w.intensity].toLowerCase()}
                      {w.distance ? ` · ${num(w.distance)} km` : ''}
                    </span>
                    {w.note ? <small className="muted">{w.note}</small> : null}
                    <Pencil className="e-edit" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      </div>

      <div className="cols">
        <section className="card wide">
          <h2 className="card-title">Historique · 30 jours</h2>
          {history.length ? (
            <ul className="entries compact">
              {history.map((w) => (
                <li key={w.id}>
                  <button type="button" onClick={() => openSheet((c) => <WorkoutForm date={w.date} edit={w} onClose={c} />)}>
                    <span className="e-date">{relativeDay(w.date, today)}</span>
                    <b>{w.type}</b>
                    <span>
                      {w.minutes} min{w.distance ? ` · ${num(w.distance)} km` : ''}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={Dumbbell} color="var(--c-sport)" title="Aucune activité libre" text="Course, vélo, marche : note ici ce qui sort de ton programme." />
          )}
        </section>
        <section className="card">
          <h2 className="card-title">Poids</h2>
          {weights.length ? (
            <>
              <p className="stat">
                <b className="big">{num(weights[weights.length - 1].w)} kg</b>
                {weights.length > 1 ? (
                  <span className="muted">
                    {' '}
                    {weights[weights.length - 1].w - weights[0].w >= 0 ? '+' : ''}
                    {num(weights[weights.length - 1].w - weights[0].w)} kg depuis le {shortDate(weights[0].k)}
                  </span>
                ) : null}
              </p>
              <Sparkline values={weights.map((x) => x.w)} color="var(--c-sport)" label="Évolution du poids" />
            </>
          ) : (
            <p className="muted small">Facultatif : note ton poids de temps en temps pour voir la tendance.</p>
          )}
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              const w = parseNum(weightInput);
              if (w > 20 && w < 400) {
                updateDay(date, (d) => ({ ...d, weight: Math.round(w * 10) / 10 }));
                setWeightInput('');
              }
            }}
          >
            <label className="sr" htmlFor="weight-in">
              Poids du jour en kg
            </label>
            <input id="weight-in" inputMode="decimal" placeholder={day.weight ? `${num(day.weight)} kg` : 'kg'} value={weightInput} onChange={(e) => setWeightInput(e.target.value)} />
            <button type="submit" className="btn soft">
              Noter
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

export function Sparkline({ values, color, label }: { values: number[]; color: string; label: string }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * 100},${36 - ((v - min) / span) * 32}`).join(' ');
  return (
    <svg className="spark" viewBox="0 0 100 40" preserveAspectRatio="none" role="img" aria-label={`${label} : de ${num(values[0])} à ${num(values[values.length - 1])}`}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/* ================= Alimentation ================= */
function mealTypeNow(): MealType {
  const h = new Date().getHours();
  if (h < 10) return 'breakfast';
  if (h < 15) return 'lunch';
  if (h < 18) return 'snack';
  return 'dinner';
}

function MealLibrary({ date }: { date: DateKey }) {
  const { openSheet, toast } = useApp();
  const docs = useDocs();
  const list = getMealLibrary(docs);
  const add = (m: SavedMeal) => {
    const type = m.type || mealTypeNow();
    updateDay(date, (d) => ({ ...d, meals: [...d.meals, { id: uid(), type, name: m.name, kcal: m.kcal, protein: m.protein, carbs: m.carbs, fat: m.fat }] }));
    toast(`${m.name} ajouté · ${MEAL_LABEL[type].toLowerCase()}`);
  };
  return (
    <>
      {list.length ? (
        <ul className="library">
          {list.map((m) => (
            <li key={m.id}>
              <button type="button" className="lib-main" onClick={() => openSheet((c) => <SavedMealForm edit={m} onClose={c} />)}>
                <b>{m.name}</b>
                <small>{macroLine(m) || 'Valeurs non renseignées'}</small>
              </button>
              <button type="button" className="icon-btn lib-add" aria-label={`Ajouter ${m.name} aux repas du jour`} onClick={() => add(m)}>
                <Plus />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">Enregistre tes repas habituels avec leurs apports : ils s'ajoutent ensuite en un geste.</p>
      )}
      <button type="button" className="btn soft" onClick={() => openSheet((c) => <SavedMealForm onClose={c} />)}>
        <Plus /> Nouveau repas enregistré
      </button>
    </>
  );
}

export function FoodPage() {
  const { date, today, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const end = date > today ? today : date;
  const kcal14 = series(docs, end, 14, (d) => macroTotals(d).kcal, (v) => `${int(v)} kcal`, date);
  const prot14 = series(docs, end, 14, (d) => macroTotals(d).protein, (v) => `${int(v)} g`, date);
  const noted = kcal14.filter((d) => d.value > 0);
  const avgK = noted.length ? noted.reduce((a, b) => a + b.value, 0) / noted.length : 0;
  const protNoted = prot14.filter((d) => d.value > 0);
  const avgP = protNoted.length ? protNoted.reduce((a, b) => a + b.value, 0) / protNoted.length : 0;
  const t = macroTotals(day);

  return (
    <div className="page" style={style('var(--c-food)')}>
      <PageHead id="food" sub="Calories, protéines, glucides et lipides, repas par repas." dated>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <MealForm date={date} onClose={c} />)}>
          <Plus /> Repas
        </button>
      </PageHead>

      <Kpis
        items={[
          { label: 'Calories', value: `${int(t.kcal)}`, note: `sur ${int(s.kcalGoal)} kcal` },
          { label: 'Protéines', value: `${int(t.protein)} g`, note: `sur ${s.proteinGoal} g` },
          { label: 'Moyenne 14 jours', value: avgK ? `${int(avgK)} kcal` : '–', note: avgP ? `${int(avgP)} g de protéines` : undefined },
        ]}
      />

      <div className="cols">
        <section className="card wide">
          <h2 className="card-title">Ma journée · {relativeDay(date, today).toLowerCase()}</h2>
          <MacroSummary date={date} size={96} />
          {MEAL_TYPES.map((mt) => {
            const items = day.meals.filter((m) => m.type === mt.value);
            const mg = s.mealGoals[mt.value];
            const mtot = macroTotals({ ...day, meals: items });
            return (
              <div key={mt.value} className="meal-group">
                <div className="mg-head">
                  <h3>{mt.label}</h3>
                  <span className="mg-kcal">
                    <b>{int(mtot.kcal)}</b> / {int(mg.kcal)} kcal
                  </span>
                </div>
                <span className={`mg-bar${mtot.kcal >= mg.kcal ? ' full' : ''}`} aria-hidden="true">
                  <span style={{ width: `${Math.min(100, (mtot.kcal / Math.max(1, mg.kcal)) * 100)}%` }} />
                </span>
                <ul className="mg-macros" aria-label={`Repères du ${mt.label.toLowerCase()}`}>
                  <li className={`p${mtot.protein >= mg.protein ? ' ok' : ''}`}>
                    <Drumstick aria-hidden="true" />
                    <span className="sr">Protéines : </span>
                    {int(mtot.protein)}
                    <small>/{mg.protein} g</small>
                  </li>
                  <li className={`c${mtot.carbs >= mg.carbs ? ' ok' : ''}`}>
                    <Candy aria-hidden="true" />
                    <span className="sr">Glucides : </span>
                    {int(mtot.carbs)}
                    <small>/{mg.carbs} g</small>
                  </li>
                  <li className={`f${mtot.fat >= mg.fat ? ' ok' : ''}`}>
                    <Droplet aria-hidden="true" />
                    <span className="sr">Lipides : </span>
                    {int(mtot.fat)}
                    <small>/{mg.fat} g</small>
                  </li>
                </ul>
                {items.length ? (
                  <ul className="entries">
                    {items.map((m) => (
                      <li key={m.id}>
                        <button type="button" onClick={() => openSheet((c) => <MealForm date={date} edit={m} onClose={c} />)}>
                          <b>{m.name}</b>
                          <span>{macroLine(m) || '–'}</span>
                          <Pencil className="e-edit" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <button type="button" className="btn ghost small add-inline" onClick={() => openSheet((c) => <MealForm date={date} initialType={mt.value} onClose={c} />)}>
                    <Plus /> Ajouter
                  </button>
                )}
              </div>
            );
          })}
        </section>
        <section className="card">
          <h2 className="card-title">Mes repas enregistrés</h2>
          <MealLibrary date={date} />
        </section>
      </div>

      <div className="cols">
        <section className="card wide">
          <h2 className="card-title">Calories · 14 jours</h2>
          <Bars data={kcal14} color="var(--c-food)" goal={s.kcalGoal} goalLabel={`${int(s.kcalGoal)} kcal`} height={140} />
        </section>
        <section className="card">
          <h2 className="card-title">Protéines · 14 jours</h2>
          <Bars data={prot14} color="var(--c-protein)" goal={s.proteinGoal} goalLabel={`${s.proteinGoal} g`} height={140} />
        </section>
      </div>
    </div>
  );
}

/* ================= Hydratation ================= */
export function WaterPage() {
  const { date, today, toast } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const total = waterTotal(day);
  const end = date > today ? today : date;
  const data = series(docs, end, 14, waterTotal, (v) => liters(v), date);
  const [custom, setCustom] = useState('');

  let streak = 0;
  for (let k = waterTotal(getDay(docs, today)) >= s.waterGoal ? today : addDays(today, -1); ; k = addDays(k, -1)) {
    if (waterTotal(getDay(docs, k)) >= s.waterGoal) streak++;
    else break;
    if (streak > 365) break;
  }
  const avg = data.filter((d) => d.value > 0);

  return (
    <div className="page" style={style('var(--c-water)')}>
      <PageHead id="water" sub="Une gourde le matin, une l'après-midi, quelques verres aux repas." dated />
      <Kpis
        items={[
          { label: relativeDay(date, today), value: liters(total), note: `sur ${liters(s.waterGoal)}` },
          { label: 'Moyenne 14 jours', value: avg.length ? liters(avg.reduce((a, b) => a + b.value, 0) / avg.length) : '–' },
          { label: 'Objectif atteint', value: streak, note: streak > 1 ? 'jours de suite' : 'jour de suite' },
        ]}
      />
      <div className="cols">
        <section className="card">
          <WaterPour date={date} />
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault();
              const ml = Math.round(parseNum(custom));
              if (ml > 0 && ml < 5000) {
                addWater(date, ml);
                if (total < s.waterGoal && total + ml >= s.waterGoal) toast('Objectif hydratation atteint !');
                setCustom('');
              }
            }}
          >
            <label className="sr" htmlFor="water-custom">
              Autre quantité en ml
            </label>
            <input id="water-custom" inputMode="numeric" placeholder="Autre quantité (ml)" value={custom} onChange={(e) => setCustom(e.target.value)} />
            <button type="submit" className="btn ghost">
              Ajouter
            </button>
          </form>
        </section>
        <section className="card wide">
          <h2 className="card-title">14 derniers jours</h2>
          <Bars data={data} color="var(--c-water)" goal={s.waterGoal} goalLabel={liters(s.waterGoal)} height={150} />
          <h3 className="sub-title">Prises · {relativeDay(date, today).toLowerCase()}</h3>
          {day.water.length ? (
            <ul className="chips-list">
              {day.water.map((w, i) => (
                <li key={i}>
                  <span>
                    {w.t} · {w.ml >= 1000 ? liters(w.ml) : `${w.ml} ml`}
                  </span>
                  <button
                    type="button"
                    className="icon-btn tiny"
                    aria-label={`Supprimer la prise de ${w.t}`}
                    onClick={() => updateDay(date, (d) => ({ ...d, water: d.water.filter((_, j) => j !== i) }))}
                  >
                    <Trash2 />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">Pas encore de prise notée.</p>
          )}
        </section>
      </div>
    </div>
  );
}

/* ================= Sommeil ================= */
export function SleepPage() {
  const { date, today, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const end = date > today ? today : date;
  const data = series(docs, end, 14, sleepOf, (v) => (v ? hours(v) : 'non notée'), date);
  const nights = lastDays(end, 7)
    .map((k) => getDay(docs, k).sleep)
    .filter((x): x is NonNullable<DayLog['sleep']> => !!x);
  const durations = nights.map((n) => sleepOf({ sleep: n } as DayLog));
  const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
  // heure moyenne de coucher (autour de minuit : on décale les heures après midi)
  const bedMins = nights.map((n) => {
    const m = timeToMin(n.bed);
    return m < 720 ? m + 1440 : m;
  });
  const avgBed = bedMins.length ? bedMins.reduce((a, b) => a + b, 0) / bedMins.length : 0;
  const spread = bedMins.length > 1 ? Math.max(...bedMins) - Math.min(...bedMins) : 0;
  const debt = durations.reduce((a, d) => a + Math.max(0, s.sleepGoal - d), 0);
  const q14 = lastDays(end, 14)
    .map((k) => getDay(docs, k).sleep)
    .filter((x): x is NonNullable<DayLog['sleep']> => !!x)
    .map((n) => sleepQ3(n.quality));
  const [note, setNote] = useState<string | null>(null);

  return (
    <div className="page" style={style('var(--c-sleep)')}>
      <PageHead id="sleep" sub="La nuit notée ici est celle qui se termine le matin du jour choisi." dated>
        <button type="button" className="btn ghost" onClick={() => openSheet((c) => <SleepForm date={date} onClose={c} />)}>
          <Pencil /> Saisie précise
        </button>
      </PageHead>
      <Kpis
        items={[
          { label: 'Moyenne 7 nuits', value: avg ? hours(avg) : '–', note: `objectif ${hours(s.sleepGoal)}` },
          { label: 'Coucher moyen', value: avgBed ? minToTime(avgBed) : '–', note: `visé ${s.bedtime}` },
          { label: 'Régularité', value: spread ? `± ${Math.round(spread / 2)} min` : '–' },
          { label: 'Dette de sommeil', value: durations.length ? hours(debt) : '–', note: 'sur 7 nuits' },
        ]}
      />
      <div className="cols">
        <section className="card wide">
          <h2 className="card-title">Nuit · {relativeDay(date, today).toLowerCase()}</h2>
          <SleepNight date={date} />
          {day.sleep ? (
            <form
              className="inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (note === null) return;
                updateDay(date, (d) => (d.sleep ? { ...d, sleep: { ...d.sleep, note: note.trim() || undefined } } : d));
                setNote(null);
              }}
            >
              <label className="sr" htmlFor="sleep-note">
                Note sur la nuit
              </label>
              <input id="sleep-note" value={note ?? day.sleep.note ?? ''} placeholder="Réveils, rêves, café tardif…" onChange={(e) => setNote(e.target.value)} />
              <button type="submit" className="btn soft" disabled={note === null}>
                Noter
              </button>
            </form>
          ) : null}
        </section>
        <section className="card">
          <h2 className="card-title">Qualité · 14 nuits</h2>
          {q14.length ? (
            <ul className="hbars">
              {SLEEP_Q3.map((q) => {
                const n = q14.filter((x) => x === q.value).length;
                return (
                  <li key={q.value} className={`q-${q.value}`}>
                    <span>{q.label}</span>
                    <span className="hbar">
                      <span style={{ width: `${(n / q14.length) * 100}%` }} />
                    </span>
                    <b>{n}</b>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted small">Note la qualité de tes nuits pour voir la tendance.</p>
          )}
          <p className="muted small">Mauvais, moyen ou bon : comment tu te sens au réveil.</p>
        </section>
      </div>
      <section className="card">
        <h2 className="card-title">Durée des 14 dernières nuits</h2>
        <Bars data={data} color="var(--c-sleep)" goal={s.sleepGoal} goalLabel={hours(s.sleepGoal)} height={160} />
      </section>
    </div>
  );
}
