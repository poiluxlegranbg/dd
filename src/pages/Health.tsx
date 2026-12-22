import { useState, type CSSProperties } from 'react';
import { Candy, Crown, Droplet, Drumstick, Dumbbell, Footprints, Pencil, Plus, Trash2, Undo2 } from 'lucide-react';
import { useApp } from '../app-context';
import { MealForm, SavedMealForm, SleepForm, WorkoutForm, macroLine } from '../components/forms';
import { Kpis, PageHead } from '../components/PageHead';
import { Bars, Empty } from '../components/ui';
import { GymTab } from './Gym';
import { PantheonHall } from '../components/Pantheon';
import { MacroSummary, SleepNight } from '../widgets/Widgets';
import { AquariumCard, AquariumHall, Carafe, CatchReveal, DrinkGrid, GlassSlider, sceneOf, ScenePicker, SportBoost, WaterBackdrop, WaterGauges } from '../components/WaterViz';
import { aquariumOf, type Catch } from '../lib/aquarium';
import { GoodNightBar, GoodNightStage, QualitySkies, SkyCard, SkyColumns, SkyHall, SkyReveal, SleepBackdrop, SleepGauges, SleepHero, SleepScenePicker, sleepSceneOf, WakeStage } from '../components/SleepViz';
import { nightReached } from '../lib/sky';
import { store } from '../lib/store';
import {
  addWater,
  getDay,
  getMealLibrary,
  getSettings,
  macroTotals,
  sleepOf,
  uid,
  updateDay,
  useDocs,
  waterGoalFor,
  waterTotal,
  weekSport,
} from '../lib/data';
import { addDays, DOW_LETTERS, lastDays, relativeDay, shortDate, startOfWeek, timeToMin, weekday } from '../lib/date';
import { int, liters, num, parseNum } from '../lib/format';
import { INTENSITY, MEAL_LABEL, MEAL_TYPES } from '../lib/labels';
import type { Docs } from '../lib/store';
import type { DateKey, DayLog, MealType, SavedMeal } from '../lib/types';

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
  const end = date > today ? today : date;
  const [tab, setTab] = useState<'muscu' | 'pantheon' | 'libre'>('muscu');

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
      <PageHead id="sport" sub="Musculation : ton programme, tes séances guidées et ton agenda." dated>
        <button type="button" className="btn primary" onClick={() => openSheet((c) => <WorkoutForm date={date} onClose={c} />)}>
          <Plus /> Activité libre
        </button>
      </PageHead>

      <div className="sport-tabs seg" role="tablist" aria-label="Sports">
        <button type="button" role="tab" aria-selected={tab === 'muscu'} className={tab === 'muscu' ? 'on' : ''} onClick={() => setTab('muscu')}>
          <Dumbbell aria-hidden="true" /> Musculation
        </button>
        <button type="button" role="tab" aria-selected={tab === 'pantheon'} className={tab === 'pantheon' ? 'on' : ''} onClick={() => setTab('pantheon')}>
          <Crown aria-hidden="true" /> Panthéon
        </button>
        <button type="button" role="tab" aria-selected={tab === 'libre'} className={tab === 'libre' ? 'on' : ''} onClick={() => setTab('libre')}>
          <Footprints aria-hidden="true" /> Activités
        </button>
      </div>

      {tab === 'pantheon' ? <PantheonHall onClose={() => setTab('muscu')} /> : null}
      {tab === 'muscu' ? (
        <GymTab date={date} />
      ) : tab === 'libre' ? (
        <>
          <Kpis
            items={[
              { label: 'Activité libre', value: `${int(wk.minutes)} min`, note: 'cette semaine' },
              { label: 'Objectif', value: `${s.sportWeeklyGoal} min`, note: 'par semaine' },
            ]}
          />
      <div className="cols">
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
        </>
      ) : null}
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
  const goal = waterGoalFor(docs, date, day);
  const end = date > today ? today : date;
  const data = series(docs, end, 14, waterTotal, (v) => liters(v), date);
  const scene = sceneOf(s.waterScene);
  const [pour, setPour] = useState(0);
  const [reveal, setReveal] = useState<Catch[] | null>(null);
  const [aqua, setAqua] = useState(false);

  const add = (ml: number) => {
    const before = total;
    addWater(date, ml);
    setPour((n) => n + 1);
    if (before < goal.goal && before + ml >= goal.goal) {
      const got = aquariumOf(store.getDocs(), today).catches.filter((c) => c.date === date);
      if (got.length) setReveal(got);
      else toast('Objectif hydratation atteint !');
    }
  };

  return (
    <div className={`page wp sc-${scene}`} style={style('var(--c-water)')}>
      <WaterBackdrop scene={scene} />
      <PageHead id="water" sub="Une gourde le matin, une l'après-midi, quelques verres aux repas." dated />
      <ScenePicker scene={scene} />
      <section className="card wp-hero">
        <Carafe total={total} goal={goal} pour={pour} />
        <DrinkGrid onAdd={add} />
        <button type="button" className="btn ghost small wp-undo" onClick={() => updateDay(date, (d) => ({ ...d, water: d.water.slice(0, -1) }))} disabled={!day.water.length}>
          <Undo2 /> Retirer la dernière prise
        </button>
      </section>
      <SportBoost goal={goal} />
      <section className="card">
        <GlassSlider onAdd={add} />
      </section>
      <WaterGauges date={date} today={today} />
      <AquariumCard date={date} today={today} onOpen={() => setAqua(true)} />
      <div className="cols">
        <section className="card wide">
          <h2 className="card-title">14 derniers jours</h2>
          <Bars data={data} color="var(--c-water)" goal={s.waterGoal} goalLabel={liters(s.waterGoal)} height={150} />
          <h3 className="sub-title">Prises · {relativeDay(date, today).toLowerCase()}</h3>
          {day.water.length ? (
            <ul className="chips-list wp-chips">
              {day.water.map((w, i) => (
                <li key={i}>
                  <Droplet aria-hidden="true" />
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
      {reveal ? (
        <CatchReveal
          items={reveal}
          onClose={() => setReveal(null)}
          onOpen={() => {
            setReveal(null);
            setAqua(true);
          }}
        />
      ) : null}
      {aqua ? <AquariumHall onClose={() => setAqua(false)} /> : null}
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
  const [note, setNote] = useState<string | null>(null);
  const scene = sleepSceneOf(s.sleepScene);
  const [wake, setWake] = useState(0);
  const [reveal, setReveal] = useState<DateKey | null>(null);
  const [hall, setHall] = useState(false);
  const [gn, setGn] = useState<'night' | 'wake' | null>(null);
  // nuit enregistrée : le dormeur se réveille, et une étoile s'allume si l'objectif vient d'être atteint
  const saved = (d: DateKey, before: boolean) => {
    setWake((n) => n + 1);
    if (!before && nightReached(store.getDocs(), d)) window.setTimeout(() => setReveal(d), 1400);
  };

  return (
    <div className={`page sp sc-${scene}`} style={style('var(--c-sleep)')}>
      <SleepBackdrop scene={scene} />
      <PageHead id="sleep" sub="La nuit notée ici est celle qui se termine le matin du jour choisi." dated>
        <button type="button" className="btn ghost" onClick={() => openSheet((c) => <SleepForm date={date} onClose={c} />)}>
          <Pencil /> Saisie précise
        </button>
      </PageHead>
      <SleepScenePicker scene={scene} />
      <GoodNightBar onNight={() => setGn('night')} onWake={() => setGn('wake')} />
      <section className="card sp-hero">
        <SleepHero date={date} wake={wake} />
        <SleepNight date={date} onSaved={(before) => saved(date, before)} />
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
      <SleepGauges avg={avg} goal={s.sleepGoal} avgBed={avgBed} target={s.bedtime} spread={spread} debt={debt} n={durations.length} />
      <SkyCard date={date} today={today} onOpen={() => setHall(true)} />
      <QualitySkies end={end} date={date} />
      <section className="card sp-cols">
        <h2 className="card-title">Durée des 14 dernières nuits</h2>
        <SkyColumns end={end} date={date} goal={s.sleepGoal} />
      </section>
      {reveal ? (
        <SkyReveal
          date={reveal}
          onClose={() => setReveal(null)}
          onOpen={() => {
            setReveal(null);
            setHall(true);
          }}
        />
      ) : null}
      {hall ? <SkyHall onClose={() => setHall(false)} /> : null}
      {gn === 'night' ? <GoodNightStage onClose={() => setGn(null)} onWake={() => setGn('wake')} /> : null}
      {gn === 'wake' ? (
        <WakeStage
          onClose={() => setGn(null)}
          onSaved={(d) => {
            setGn(null);
            saved(d, false);
          }}
        />
      ) : null}
    </div>
  );
}
