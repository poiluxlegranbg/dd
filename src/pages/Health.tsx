import { useState, type CSSProperties } from 'react';
import { Apple, Droplet, Dumbbell, Moon, Pencil, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../app-context';
import { MealForm, SleepForm, WorkoutForm } from '../components/forms';
import { Kpis, PageHead } from '../components/PageHead';
import { Bars, Empty, Progress, Ring, Stepper } from '../components/ui';
import {
  addWater,
  getDay,
  getSettings,
  kcalTotal,
  sleepOf,
  sportMinutes,
  updateDay,
  useDocs,
  waterTotal,
  weekSport,
} from '../lib/data';
import { addDays, DOW_LETTERS, lastDays, minToTime, relativeDay, shortDate, startOfWeek, timeToMin, weekday } from '../lib/date';
import { hours, int, liters, num, parseNum } from '../lib/format';
import { INTENSITY, MEAL_TYPES, QUALITY, QUALITY_LABEL, SLEEP_QUALITY } from '../lib/labels';
import type { Docs } from '../lib/store';
import type { DateKey, DayLog } from '../lib/types';

const style = (c: string) => ({ '--mc': c }) as CSSProperties;

function series(docs: Docs, end: DateKey, n: number, pick: (d: DayLog) => number, fmt: (v: number) => string, current: DateKey) {
  return lastDays(end, n).map((k) => {
    const v = pick(getDay(docs, k));
    return { key: k, label: n > 10 ? String(Number(k.slice(8))) : DOW_LETTERS[weekday(k)], value: v, tip: `${relativeDay(k)} · ${fmt(v)}`, current: k === current };
  });
}

/* ================= Sport ================= */
export function SportPage() {
  const { date, today, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const wk = weekSport(docs, date);
  const end = date > today ? today : date;

  // 8 dernières semaines
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const start = addDays(startOfWeek(end), (i - 7) * 7);
    const m = weekSport(docs, start).minutes;
    return { key: start, label: `${Number(start.slice(8))}/${Number(start.slice(5, 7))}`, value: m, tip: `Semaine du ${shortDate(start)} · ${m} min`, current: i === 7 };
  });

  // historique 30 jours
  const history = lastDays(end, 30)
    .reverse()
    .flatMap((k) => getDay(docs, k).workouts.map((w) => ({ ...w, date: k })));
  let dist = 0;
  for (let i = 0; i < 7; i++) dist += getDay(docs, addDays(startOfWeek(date), i)).workouts.reduce((a, w) => a + (w.distance || 0), 0);

  // poids
  const weights = lastDays(end, 90)
    .map((k) => ({ k, w: getDay(docs, k).weight }))
    .filter((x): x is { k: string; w: number } => !!x.w);
  const [weightInput, setWeightInput] = useState('');

  return (
    <div className="page" style={style('var(--c-sport)')}>
      <PageHead id="sport" sub="Bouger un peu chaque jour compte plus que la performance." dated>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <WorkoutForm date={date} onClose={c} />)}>
          <Plus /> Séance
        </button>
      </PageHead>

      <Kpis
        items={[
          { label: 'Cette semaine', value: `${int(wk.minutes)} min`, note: `objectif ${s.sportWeeklyGoal} min` },
          { label: 'Séances', value: wk.sessions },
          { label: 'Distance', value: dist ? `${num(dist)} km` : '–' },
          { label: relativeDay(date, today), value: `${sportMinutes(day)} min`, note: `objectif ${s.sportDailyGoal} min` },
        ]}
      />
      <Progress value={wk.minutes / s.sportWeeklyGoal} color="var(--c-sport)" label="Objectif de la semaine" />

      <div className="cols">
        <section className="card">
          <h2 className="card-title">Séances · {relativeDay(date, today).toLowerCase()}</h2>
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
          ) : (
            <Empty icon={Dumbbell} color="var(--c-sport)" title="Pas de séance" text="Une marche de 20 minutes, c'est déjà du sport." />
          )}
        </section>
        <section className="card wide">
          <h2 className="card-title">Minutes par semaine</h2>
          <Bars data={weeks} color="var(--c-sport)" goal={s.sportWeeklyGoal} goalLabel={`${s.sportWeeklyGoal} min`} height={150} />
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
            <p className="muted">Aucune séance ces 30 derniers jours.</p>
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
export function FoodPage() {
  const { date, today, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const kcal = kcalTotal(day);
  const end = date > today ? today : date;
  const fv = series(docs, end, 14, (d) => d.fruitVeg, (v) => `${v} portions`, date);
  const quality = { healthy: 0, balanced: 0, treat: 0 };
  for (const k of lastDays(end, 7)) for (const m of getDay(docs, k).meals) quality[m.quality]++;
  const qTotal = quality.healthy + quality.balanced + quality.treat;

  return (
    <div className="page" style={style('var(--c-food)')}>
      <PageHead id="food" sub="Noter ce qu'on mange, sans se juger, pour mieux se connaître." dated>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <MealForm date={date} onClose={c} />)}>
          <Plus /> Repas
        </button>
      </PageHead>

      <Kpis
        items={[
          { label: 'Repas notés', value: day.meals.length },
          { label: 'Fruits & légumes', value: `${day.fruitVeg} / ${s.fruitVegGoal}`, note: 'portions' },
          ...(s.kcalGoal || kcal ? [{ label: 'Calories', value: `${int(kcal)} kcal`, note: s.kcalGoal ? `objectif ${int(s.kcalGoal)}` : undefined }] : []),
        ]}
      />

      <div className="cols">
        <section className="card wide">
          <h2 className="card-title">Repas · {relativeDay(date, today).toLowerCase()}</h2>
          {MEAL_TYPES.map((t) => {
            const items = day.meals.filter((m) => m.type === t.value);
            return (
              <div key={t.value} className="meal-group">
                <h3>{t.label}</h3>
                {items.length ? (
                  <ul className="entries">
                    {items.map((m) => (
                      <li key={m.id}>
                        <button type="button" onClick={() => openSheet((c) => <MealForm date={date} edit={m} onClose={c} />)}>
                          <b>{m.name}</b>
                          <span>
                            <span className={`tag q-${m.quality}`}>{QUALITY_LABEL[m.quality]}</span>
                            {m.kcal ? ` ${int(m.kcal)} kcal` : ''}
                          </span>
                          <Pencil className="e-edit" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <button type="button" className="btn ghost small add-inline" onClick={() => openSheet((c) => <MealForm date={date} initialType={t.value} onClose={c} />)}>
                    <Plus /> Ajouter
                  </button>
                )}
              </div>
            );
          })}
        </section>
        <section className="card">
          <h2 className="card-title">Fruits & légumes</h2>
          <div className="center-col">
            <Ring value={day.fruitVeg / s.fruitVegGoal} color="var(--c-food)" size={120} stroke={12}>
              <b className="ring-big">{day.fruitVeg}</b>
              <small>sur {s.fruitVegGoal}</small>
            </Ring>
            <Stepper label="Portions de fruits et légumes" value={day.fruitVeg} max={20} onChange={(n) => updateDay(date, (d) => ({ ...d, fruitVeg: n }))} />
          </div>
          <Bars data={fv} color="var(--c-food)" goal={s.fruitVegGoal} goalLabel={`${s.fruitVegGoal}`} height={80} />
          {qTotal ? (
            <>
              <h3 className="sub-title">Ressenti des repas · 7 jours</h3>
              <ul className="hbars">
                {QUALITY.map((q) => (
                  <li key={q.value}>
                    <span>{q.label}</span>
                    <span className="hbar">
                      <span style={{ width: `${(quality[q.value] / qTotal) * 100}%` }} />
                    </span>
                    <b>{quality[q.value]}</b>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
      </div>
      {!day.meals.length && !qTotal ? <Empty icon={Apple} color="var(--c-food)" title="Commence par noter ton prochain repas" /> : null}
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
  const add = (ml: number) => {
    addWater(date, ml);
    if (total < s.waterGoal && total + ml >= s.waterGoal) toast('Objectif hydratation atteint !');
  };

  return (
    <div className="page" style={style('var(--c-water)')}>
      <PageHead id="water" sub="Un verre au réveil, un à chaque repas, un l'après-midi : le compte est vite bon." dated />
      <Kpis
        items={[
          { label: relativeDay(date, today), value: liters(total), note: `sur ${liters(s.waterGoal)}` },
          { label: 'Moyenne 14 jours', value: avg.length ? liters(avg.reduce((a, b) => a + b.value, 0) / avg.length) : '–' },
          { label: 'Objectif atteint', value: streak, note: streak > 1 ? 'jours de suite' : 'jour de suite' },
        ]}
      />
      <div className="cols">
        <section className="card">
          <div className="center-col">
            <Ring value={total / s.waterGoal} color="var(--c-water)" size={168} stroke={16}>
              <b className="ring-big">{liters(total)}</b>
              <small>{Math.round((total / s.waterGoal) * 100)} %</small>
            </Ring>
            <div className="btn-row">
              <button type="button" className="btn primary" onClick={() => add(s.glassSize)}>
                <Plus /> Verre · {s.glassSize} ml
              </button>
              <button type="button" className="btn soft" onClick={() => add(500)}>
                <Plus /> 500 ml
              </button>
            </div>
            <form
              className="inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                const ml = Math.round(parseNum(custom));
                if (ml > 0 && ml < 5000) {
                  add(ml);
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
          </div>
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
                    {w.t} · {w.ml} ml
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
            <Empty icon={Droplet} color="var(--c-water)" title="Pas encore de verre noté" />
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
  const avgQ = nights.length ? nights.reduce((a, n) => a + n.quality, 0) / nights.length : 0;

  return (
    <div className="page" style={style('var(--c-sleep)')}>
      <PageHead id="sleep" sub="La nuit notée ici est celle qui se termine le matin du jour choisi." dated>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <SleepForm date={date} onClose={c} />)}>
          {day.sleep ? <Pencil /> : <Plus />} {day.sleep ? 'Modifier la nuit' : 'Noter ma nuit'}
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
        <section className="card">
          <h2 className="card-title">Nuit · {relativeDay(date, today).toLowerCase()}</h2>
          {day.sleep ? (
            <div className="sleep-card">
              <b className="big">{hours(sleepOf(day))}</b>
              <p>
                Couché à <b>{day.sleep.bed}</b>, réveillé à <b>{day.sleep.wake}</b>
              </p>
              <p className="muted">Qualité : {SLEEP_QUALITY[day.sleep.quality - 1].toLowerCase()} ({day.sleep.quality}/5)</p>
              {day.sleep.note ? <p className="note">{day.sleep.note}</p> : null}
            </div>
          ) : (
            <Empty icon={Moon} color="var(--c-sleep)" title="Nuit non notée" action={<button type="button" className="btn soft" onClick={() => openSheet((c) => <SleepForm date={date} onClose={c} />)}><Plus /> Noter ma nuit</button>} />
          )}
          {avgQ ? <p className="muted small">Qualité moyenne sur 7 nuits : {num(avgQ)}/5</p> : null}
        </section>
        <section className="card wide">
          <h2 className="card-title">Durée des 14 dernières nuits</h2>
          <Bars data={data} color="var(--c-sleep)" goal={s.sleepGoal} goalLabel={hours(s.sleepGoal)} height={160} />
        </section>
      </div>
    </div>
  );
}
