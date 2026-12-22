// Page Musculation : séance du jour (à lancer), « Créer ma séance », agenda et bibliothèque de séances.
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { CalendarDays, Check, Copy, Dumbbell, Moon, Pencil, Play, Plus, RotateCcw, Timer, Trash2, Wand2, X } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from '../components/Athlete';
import { Body } from '../components/Body';
import { Confetti } from '../components/Fun';
import { GymScene } from '../components/GymScene';
import { GymAmbient, GymKpis, MuscleHeat, NearRanks, RecentRecords, WeekQuests, WeekTonnage } from '../components/MuscuViz';
import { SessionBuilder } from '../components/Builder';
import { MonthGrid, RankBadge } from '../components/GymBits';
import { Runner } from '../components/Runner';
import { Sheet } from '../components/ui';
import { getDay, getProgram, isStarterProgram, sessionFor, setProgram, toggleTraining, trainingState, uid, useDocs } from '../lib/data';
import { animOf, durationText, exText, moveOf, rankOf, sessionSeconds, setsOf } from '../lib/gym';
import { addDays, DOW_LETTERS, DOW_SHORT, fromKey, longDate, monthOf, relativeDay, shortDate, startOfWeek, weekday } from '../lib/date';
import type { DateKey, SessionPlan, SportProgram } from '../lib/types';

const SESSION_COLORS = ['var(--c-sport)', 'var(--c-sleep)', 'var(--c-water)', 'var(--c-projects)', 'var(--c-money)', 'var(--c-habits)', 'var(--c-goals)'];
export const sessionColor = (p: SportProgram, id?: string) => {
  const i = p.sessions.findIndex((s) => s.id === id);
  return i < 0 ? 'var(--muted)' : SESSION_COLORS[i % SESSION_COLORS.length];
};

type OpenSheet = ReturnType<typeof useApp>['openSheet'];
export const openBuilder = (openSheet: OpenSheet, o: { edit?: SessionPlan; day?: number; date?: DateKey } = {}) => openSheet((c) => <SessionBuilder edit={o.edit} day={o.day} date={o.date} onClose={c} />);
export const openRunner = (openSheet: OpenSheet, session: SessionPlan, date: DateKey) => openSheet((c) => <Runner session={session} date={date} onClose={c} />);

/** « Tous les lundis et jeudis · le 24 déc. » */
function whenText(p: SportProgram, id: string, today: DateKey) {
  const days = p.week.flatMap((w, i) => (w === id ? [DOW_SHORT[i].toLowerCase()] : []));
  const dates = Object.entries(p.dates || {})
    .filter(([d, v]) => v === id && d >= today)
    .map(([d]) => d)
    .sort();
  const parts: string[] = [];
  if (days.length) parts.push(`Tous les ${days.join(', ')}`);
  if (dates.length) parts.push(`le ${dates.slice(0, 3).map(shortDate).join(', ')}${dates.length > 3 ? '…' : ''}`);
  return parts.length ? parts.join(' · ') : 'Pas encore planifiée';
}

/* ---------- Choisir une séance (jour de repos, agenda) ---------- */
function PickSession({ title, onPick, onClose, extra }: { title: string; onPick: (s: SessionPlan) => void; onClose: () => void; extra?: ReactNode }) {
  const docs = useDocs();
  const p = getProgram(docs);
  return (
    <Sheet title={title} onClose={onClose}>
      <ul className="pick-sessions">
        {p.sessions.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              style={{ '--sc': sessionColor(p, s.id) } as CSSProperties}
              onClick={() => {
                onPick(s);
                onClose();
              }}
            >
              <Body muscles={s.muscles} view="front" size={54} state="future" />
              <span>
                <b>{s.name}</b>
                <small>
                  {s.exercises.length} exercices · ≈ {durationText(sessionSeconds(s))}
                </small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {extra}
    </Sheet>
  );
}

/* ---------- Planifier un jour de l'agenda ---------- */
function DayPlan({ date, onClose }: { date: DateKey; onClose: () => void }) {
  const { openSheet, toast } = useApp();
  const docs = useDocs();
  const p = getProgram(docs);
  const planned = p.dates?.[date];
  const weekly = p.sessions.find((s) => s.id === p.week[weekday(date)]);
  const cur = sessionFor(p, date);
  const set = (v: string | undefined) => {
    const dates = { ...(p.dates || {}) };
    if (v === undefined) delete dates[date];
    else dates[date] = v;
    setProgram({ ...p, dates });
    onClose();
  };
  const t = relativeDay(date);
  return (
    <Sheet title={t.charAt(0).toUpperCase() + t.slice(1)} onClose={onClose}>
      <p className="muted small">{cur ? `Prévu : ${cur.name}.` : 'Jour de repos.'} Choisis ce que tu feras ce jour-là.</p>
      <ul className="pick-sessions">
        {p.sessions.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className={cur?.id === s.id ? 'on' : ''}
              aria-pressed={cur?.id === s.id}
              style={{ '--sc': sessionColor(p, s.id) } as CSSProperties}
              onClick={() => {
                set(s.id);
                toast(`${s.short || s.name} prévue ${relativeDay(date).toLowerCase()}`);
              }}
            >
              <Body muscles={s.muscles} view="front" size={54} state="future" />
              <span>
                <b>{s.name}</b>
                <small>
                  {s.exercises.length} exercices · ≈ {durationText(sessionSeconds(s))}
                </small>
              </span>
              {cur?.id === s.id ? <Check strokeWidth={3} /> : null}
            </button>
          </li>
        ))}
        <li>
          <button type="button" className={!cur ? 'on' : ''} aria-pressed={!cur} onClick={() => set('')}>
            <span className="ps-rest">
              <Athlete anim="rest" size={54} phase={0.3} />
            </span>
            <span>
              <b>Repos</b>
              <small>Pas de séance ce jour-là</small>
            </span>
            {!cur ? <Check strokeWidth={3} /> : null}
          </button>
        </li>
      </ul>
      <div className="btn-row">
        {planned !== undefined ? (
          <button type="button" className="btn ghost small" onClick={() => set(undefined)}>
            <RotateCcw /> Revenir à la semaine type{weekly ? ` (${weekly.short || weekly.name})` : ' (repos)'}
          </button>
        ) : null}
        <button
          type="button"
          className="btn soft small"
          onClick={() => {
            onClose();
            openBuilder(openSheet, { date });
          }}
        >
          <Plus /> Créer une séance pour ce jour
        </button>
      </div>
    </Sheet>
  );
}

/* ---------- Séance du jour ---------- */
function TodayHero({ date }: { date: DateKey }) {
  const { today, openSheet } = useApp();
  const docs = useDocs();
  const day = getDay(docs, date);
  const tr = trainingState(docs, date, today);
  const s = tr.session;
  const [i, setI] = useState(0);
  const [t0] = useState(() => performance.now());
  const n = s?.exercises.length || 0;
  useEffect(() => {
    if (n < 2) return;
    const iv = window.setInterval(() => setI((x) => (x + 1) % n), 5200);
    return () => window.clearInterval(iv);
  }, [n]);
  const future = date > today;
  if (!s) {
    return (
      <section className="gym-hero st-rest">
        <div className="gh-info">
          <span className="eyebrow">{relativeDay(date, today)} · jour de repos</span>
          <h2 className="gh-name">Repos</h2>
          <p className="muted">Récupérer fait partie de l’entraînement. Envie de bouger quand même ?</p>
          <div className="gh-actions">
            {!future ? (
              <button type="button" className="btn gh-launch" onClick={() => openSheet((c) => <PickSession title="Quelle séance lancer ?" onPick={(x) => openRunner(openSheet, x, date)} onClose={c} />)}>
                <Play /> Lancer une séance
              </button>
            ) : null}
          </div>
        </div>
        <div className="gh-stage">
          <GymScene session={{ id: 'repos', name: 'Repos', muscles: [], exercises: [] }} exIndex={0} mode="rest" mirror={false} anim="rest" tempo={3} t0={t0} paused={false} left={900} dur={900} elapsed={0} label="Jour de repos : le mannequin récupère" decor="maison" timerLabel="REPOS" timerText="Zzz" chrome={false} />
        </div>
      </section>
    );
  }
  const ex = s.exercises[i % Math.max(1, n)];
  const m = ex ? moveOf(ex) : undefined;
  const sets = s.exercises.reduce((a, x) => a + setsOf(x), 0);
  const done = tr.state === 'done';
  const st = { done: 'séance faite', missed: 'séance manquée', todo: 'séance du jour', future: 'séance prévue', rest: '' }[tr.state];
  return (
    <section className={`gym-hero st-${tr.state}`} style={{ '--sc': sessionColor(getProgram(docs), s.id) } as CSSProperties}>
      <div className="gh-info">
        <span className="eyebrow">
          {relativeDay(date, today)} · {st}
        </span>
        <h2 className="gh-name">{s.name}</h2>
        <div className="gh-meta">
          <span>
            <Timer aria-hidden="true" /> ≈ {durationText(sessionSeconds(s))}
          </span>
          <span>
            <Dumbbell aria-hidden="true" /> {n} exercices · {sets} séries
          </span>
        </div>
        <ol className="gh-list">
          {s.exercises.map((x, j) => {
            const r = rankOf(x);
            return (
              <li key={x.id} className={j === i % n ? 'cur' : ''}>
                <button type="button" onClick={() => setI(j)}>
                  <span className="gl-n">{j + 1}</span>
                  <b>{x.name}</b>
                  {r ? <RankBadge rank={r} size="sm" /> : null}
                  <small>{exText(x)}</small>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="gh-actions">
          {done ? (
            <span className="gh-done">
              <Check strokeWidth={3} /> Séance faite{day.training?.minutes ? ` en ${day.training.minutes} min` : ''}
            </span>
          ) : !future ? (
            <button type="button" className="btn gh-launch" onClick={() => openRunner(openSheet, s, date)}>
              <Play /> Lancer la séance du jour
            </button>
          ) : null}
          {!future ? (
            <button type="button" className="btn ghost small" aria-pressed={done} onClick={() => toggleTraining(date, s.id)}>
              {done ? <RotateCcw /> : <Check />} {done ? 'Annuler « faite »' : 'Marquer faite'}
            </button>
          ) : null}
          <button type="button" className="btn ghost small" onClick={() => openBuilder(openSheet, { edit: s })}>
            <Pencil /> Modifier
          </button>
        </div>
      </div>
      <div className="gh-stage">
        {ex ? (
          <>
            <GymScene
              session={s}
              exIndex={i % n}
              mode="work"
              mirror={false}
              anim={done ? 'win' : tr.state === 'missed' ? 'rest' : animOf(ex, m)}
              muscles={done ? [] : m?.muscles}
              tempo={m?.tempo || 3}
              t0={t0}
              paused={false}
              left={sessionSeconds(s)}
              dur={sessionSeconds(s)}
              elapsed={0}
              label={done ? 'Séance faite : le mannequin fête ça' : `Démonstration : ${ex.name}`}
              timerLabel={done ? 'BRAVO !' : tr.state === 'missed' ? 'MANQUÉE' : future ? 'PRÉVUE' : 'PRÊT ?'}
              timerText={done ? `${day.training?.minutes || Math.round(sessionSeconds(s) / 60)} min` : `${Math.round(sessionSeconds(s) / 60)} min`}
              chrome={false}
            />
            {done ? (
              <span className="gh-cf" aria-hidden="true">
                <Confetti n={26} spread={2.2} />
              </span>
            ) : null}
            <span className="gh-cap" key={'c' + ex.id}>
              {done ? 'Bravo !' : ex.name}
            </span>
          </>
        ) : null}
      </div>
    </section>
  );
}

/* ---------- Agenda ---------- */
function Agenda() {
  const { today, openSheet } = useApp();
  const docs = useDocs();
  const p = getProgram(docs);
  const [month, setMonth] = useState(monthOf(today));
  const [wide, setWide] = useState(false);
  const start = startOfWeek(today);
  const plan = (d: DateKey) => openSheet((c) => <DayPlan date={d} onClose={c} />);
  const chip = (d: DateKey) => {
    const tr = trainingState(docs, d, today);
    const s = tr.session;
    return { s, state: tr.state };
  };
  return (
    <section className="card gym-agenda">
      <div className="card-head">
        <h2 className="card-title">
          <CalendarDays aria-hidden="true" /> Mon agenda
        </h2>
        <div className="seg small" role="group" aria-label="Affichage">
          <button type="button" className={!wide ? 'on' : ''} aria-pressed={!wide} onClick={() => setWide(false)}>
            Semaine
          </button>
          <button type="button" className={wide ? 'on' : ''} aria-pressed={wide} onClick={() => setWide(true)}>
            Mois
          </button>
        </div>
      </div>
      {!wide ? (
        <ol className="ag-week">
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(start, i);
            const { s, state } = chip(d);
            return (
              <li key={d}>
                <button type="button" className={`ag-day st-${state}${d === today ? ' today' : ''}`} style={{ '--sc': sessionColor(p, s?.id) } as CSSProperties} onClick={() => plan(d)} aria-label={`${longDate(d)} : ${s ? s.name : 'repos'}. Modifier`}>
                  <span className="ag-d">
                    {DOW_LETTERS[i]} <b>{fromKey(d).getDate()}</b>
                  </span>
                  <span className="ag-fig">
                    <Athlete anim={s ? (state === 'done' ? 'win' : animOf(s.exercises[0] || { id: '', name: '' })) : 'rest'} muscles={s?.muscles} phase={state === 'done' ? 0.25 : 0.45} size={70} />
                  </span>
                  <span className="ag-name">{s ? s.short || s.name : 'Repos'}</span>
                  <span className="ag-st" aria-hidden="true">
                    {state === 'done' ? <Check strokeWidth={3.5} /> : state === 'missed' ? <X strokeWidth={3.5} /> : state === 'todo' ? <i /> : s ? null : <Moon />}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      ) : (
        <MonthGrid
          month={month}
          onMonth={setMonth}
          label="Agenda du mois"
          cell={(d) => {
            const { s, state } = chip(d);
            return {
              cls: `st-${state}${p.dates?.[d] !== undefined ? ' fixed' : ''}`,
              title: s ? `${s.name} (${state === 'done' ? 'faite' : state === 'missed' ? 'manquée' : 'prévue'})` : undefined,
              content: s ? (
                <span className="mg-chip" style={{ '--sc': sessionColor(p, s.id) } as CSSProperties}>
                  {state === 'done' ? '✓ ' : ''}
                  {s.short || s.name}
                </span>
              ) : null,
            };
          }}
          onPick={plan}
        />
      )}
      <p className="muted small">Touche un jour pour y placer une séance, un repos, ou revenir à ta semaine type.</p>
    </section>
  );
}

/* ---------- Bibliothèque ---------- */
function Library() {
  const { today, openSheet, undoable, confirm } = useApp();
  const docs = useDocs();
  const p = getProgram(docs);
  const starter = isStarterProgram(docs);
  const del = (s: SessionPlan) =>
    undoable(['program'], `« ${s.name} » supprimée`, () => {
      const dates: Record<string, string> = {};
      for (const [k, v] of Object.entries(p.dates || {})) if (v !== s.id) dates[k] = v;
      setProgram({ ...p, sessions: p.sessions.filter((x) => x.id !== s.id), week: p.week.map((w) => (w === s.id ? null : w)), dates });
    });
  return (
    <section className="card gym-lib">
      <div className="card-head">
        <h2 className="card-title">Ma bibliothèque de séances</h2>
        {starter ? (
          <button
            type="button"
            className="btn ghost small"
            onClick={async () => {
              if (await confirm({ title: 'Repartir de zéro ?', text: 'Les séances d’exemple seront retirées : tu crées les tiennes.', ok: 'Vider', danger: true }))
                setProgram({ sessions: [], week: [null, null, null, null, null, null, null], dates: {}, equipment: p.equipment });
            }}
          >
            <Trash2 /> Repartir de zéro
          </button>
        ) : null}
      </div>
      {starter ? <p className="note">Séances d’exemple : lance-les, modifie-les ou crée les tiennes.</p> : null}
      <div className="lib-grid">
        {p.sessions.map((s) => {
          const ranks = s.exercises.map((x) => rankOf(x)).filter(Boolean);
          return (
            <article key={s.id} className="lib-card" style={{ '--sc': sessionColor(p, s.id) } as CSSProperties}>
              <div className="lc-art">
                <span className="lc-spot" aria-hidden="true" />
                <CycleAthlete s={s} />
                <button type="button" className="lc-play" onClick={() => openRunner(openSheet, s, today)} aria-label={`Lancer ${s.name}`}>
                  <Play />
                </button>
              </div>
              <div className="lc-top">
                <div className="lc-info">
                  <h3>{s.name}</h3>
                  <p className="lc-meta">
                    <Timer aria-hidden="true" /> ≈ {durationText(sessionSeconds(s))} · {s.exercises.length} exercice{s.exercises.length > 1 ? 's' : ''}
                  </p>
                  <p className="lc-when">
                    <CalendarDays aria-hidden="true" /> {whenText(p, s.id, today)}
                  </p>
                  {ranks.length ? (
                    <span className="lc-ranks">
                      {s.exercises.map((x) => {
                        const r = rankOf(x);
                        return r ? <RankBadge key={x.id} rank={r} size="sm" /> : null;
                      })}
                    </span>
                  ) : null}
                </div>
              </div>
              <p className="lc-ex">{s.exercises.map((x) => x.name).join(' · ') || 'Aucun exercice'}</p>
              <div className="lc-actions">
                <button type="button" className="btn ghost small" onClick={() => openBuilder(openSheet, { edit: s })}>
                  <Pencil /> Modifier
                </button>
                <button
                  type="button"
                  className="icon-btn tiny"
                  aria-label={`Dupliquer ${s.name}`}
                  onClick={() => setProgram({ ...p, sessions: [...p.sessions, { ...s, id: uid(), name: `${s.name} (copie)`, exercises: s.exercises.map((x) => ({ ...x, id: uid() })) }] })}
                >
                  <Copy />
                </button>
                <button type="button" className="icon-btn tiny" aria-label={`Supprimer ${s.name}`} onClick={() => del(s)}>
                  <Trash2 />
                </button>
              </div>
            </article>
          );
        })}
        <button type="button" className="lib-new" onClick={() => openBuilder(openSheet)}>
          <Plus /> Créer ma séance
        </button>
      </div>
    </section>
  );
}

/* ---------- Bouton « Créer ma séance » ---------- */
function CreateCta() {
  const { openSheet } = useApp();
  return (
    <button type="button" className="gym-cta" onClick={() => openBuilder(openSheet)}>
      <span className="gc-figs" aria-hidden="true">
        <Athlete anim="squat:goblet" muscles={['quadriceps', 'fessiers']} size={92} tempo={2.6} />
        <Athlete anim="curl:dumbbell" muscles={['biceps']} size={92} tempo={2.2} />
        <Athlete anim="pushup" muscles={['pecs', 'triceps']} size={92} tempo={2.4} />
      </span>
      <span className="gc-txt">
        <b>
          <Wand2 aria-hidden="true" /> Créer ma séance
        </b>
        <small>Touche les muscles, coche ton matériel, choisis tes exercices et leur niveau de E à SSS.</small>
      </span>
      <span className="gc-plus" aria-hidden="true">
        <Plus strokeWidth={3} />
      </span>
    </button>
  );
}

/** Le mannequin d'une carte de la bibliothèque enchaîne les exercices de la séance. */
function CycleAthlete({ s }: { s: SessionPlan }) {
  const [i, setI] = useState(0);
  const n = s.exercises.length;
  useEffect(() => {
    if (n < 2) return;
    const iv = window.setInterval(() => setI((x) => (x + 1) % n), 3800);
    return () => window.clearInterval(iv);
  }, [n]);
  const ex = s.exercises[i % Math.max(1, n)];
  if (!ex) return <Athlete anim="stand" size={180} />;
  const m = moveOf(ex);
  return (
    <span className="lc-fig" key={ex.id}>
      <Athlete anim={animOf(ex, m)} muscles={m?.muscles} tempo={m?.tempo} size={180} label={`Démonstration : ${ex.name}`} />
      <small>{ex.name}</small>
    </span>
  );
}

export function GymTab({ date }: { date: DateKey }) {
  const { openSheet } = useApp();
  return (
    <>
      <GymAmbient />
      <TodayHero date={date} />
      <GymKpis date={date} />
      <div className="gym-duo">
        <NearRanks />
        <WeekQuests date={date} />
      </div>
      <CreateCta />
      <Agenda />
      <div className="gym-duo">
        <WeekTonnage date={date} />
        <RecentRecords />
      </div>
      <MuscleHeat date={date} onCreate={() => openBuilder(openSheet)} />
      <Library />
    </>
  );
}
