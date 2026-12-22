// Page Musculation : séance du jour (à lancer), « Créer ma séance », agenda et bibliothèque de séances.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CalendarDays, Check, Copy, Dumbbell, Moon, Pencil, Play, Plus, RotateCcw, Timer, Trash2, Wand2, X } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from '../components/Athlete';
import { Body } from '../components/Body';
import { Confetti } from '../components/Fun';
import { GymAmbient, GymKpis, MuscleHeat, NearRanks, WeekTonnage } from '../components/MuscuViz';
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
          <Athlete anim="rest" size={240} />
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
            <span className="gh-fig" key={ex.id}>
              <Athlete anim={done ? 'win' : animOf(ex, m)} muscles={m?.muscles} tempo={m?.tempo} size={260} label={`Démonstration : ${ex.name}`} />
            </span>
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
  // sur téléphone la semaine défile : on centre aujourd'hui
  const weekRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = weekRef.current;
    const el = ol?.querySelector<HTMLElement>('.ag-day.today');
    if (ol && el && ol.scrollWidth > ol.clientWidth) ol.scrollLeft = el.parentElement!.offsetLeft - (ol.clientWidth - el.clientWidth) / 2;
  }, [wide]);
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
        <ol className="ag-week" ref={weekRef}>
          {Array.from({ length: 7 }, (_, i) => {
            const d = addDays(start, i);
            const { s, state } = chip(d);
            return (
              <li key={d}>
                <button type="button" className={`ag-day st-${state}${d === today ? ' today' : ''}`} style={{ '--sc': sessionColor(p, s?.id) } as CSSProperties} onClick={() => plan(d)} aria-label={`${longDate(d)} : ${s ? s.name : 'repos'}. Modifier`}>
                  <span className="ag-d">
                    <span className="ag-dl">{DOW_LETTERS[i]}</span>
                    <span className="ag-ds">{DOW_SHORT[i]}</span> <b>{fromKey(d).getDate()}</b>
                  </span>
                  <span className="ag-fig">
                    <Athlete anim={s ? (state === 'done' ? 'win' : animOf(s.exercises[0] || { id: '', name: '' })) : 'rest'} muscles={s?.muscles} phase={state === 'done' ? 0.25 : 0.45} size={96} />
                  </span>
                  <span className="ag-name">{s ? s.short || s.name : 'Repos'}</span>
                  <span className="ag-pill">{state === 'done' ? 'Faite' : state === 'missed' ? 'Manquée' : state === 'todo' ? 'Aujourd’hui' : state === 'future' ? 'Prévue' : d === today ? 'Aujourd’hui' : 'Repos'}</span>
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
      <div className="bookcase">
        <div className="books">
          {p.sessions.map((s, i) => {
            const color = sessionColor(p, s.id);
            const when = whenText(p, s.id, today);
            const copy = () => setProgram({ ...p, sessions: [...p.sessions, { ...s, id: uid(), name: `${s.name} (copie)`, exercises: s.exercises.map((x) => ({ ...x, id: uid() })) }] });
            return (
              <Book
                key={s.id}
                s={s}
                color={color}
                when={when}
                i={i}
                onOpen={() =>
                  openSheet((c) => (
                    <BookSheet
                      s={s}
                      color={color}
                      when={when}
                      onClose={c}
                      onLaunch={() => {
                        c();
                        openRunner(openSheet, s, today);
                      }}
                      onEdit={() => {
                        c();
                        openBuilder(openSheet, { edit: s });
                      }}
                      onCopy={() => {
                        copy();
                        c();
                      }}
                      onDelete={() => {
                        c();
                        del(s);
                      }}
                    />
                  ))
                }
              />
            );
          })}
          <button type="button" className="book new" onClick={() => openBuilder(openSheet)} aria-label="Créer ma séance">
            <span className="book-body">
              <span className="book-spine" />
              <span className="book-cover">
                <Plus aria-hidden="true" />
                <span className="book-title">Créer ma séance</span>
              </span>
              <span className="book-pages" />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}

/** Une séance rangée dans la bibliothèque : un livre relié, le mannequin en médaillon sur la couverture. */
function Book({ s, color, when, i, onOpen }: { s: SessionPlan; color: string; when: string; i: number; onOpen: () => void }) {
  const ex0 = s.exercises[0];
  const m = ex0 ? moveOf(ex0) : undefined;
  return (
    <button type="button" className="book" style={{ '--sc': color, '--i': i } as CSSProperties} onClick={onOpen} aria-label={`${s.name} : ouvrir le livre`}>
      <span className="book-body">
        <span className="book-spine" />
        <span className="book-cover">
          <span className="book-band" />
          <span className="book-title">{s.name}</span>
          <span className="book-medal">
            <Athlete anim={ex0 ? animOf(ex0, m) : 'stand'} muscles={s.muscles} tempo={m?.tempo} size={104} />
          </span>
          <span className="book-meta">
            ≈ {durationText(sessionSeconds(s))} · {s.exercises.length} ex.
          </span>
          <span className="book-when">{when}</span>
          <span className="book-band b" />
        </span>
        <span className="book-pages" />
        <span className="book-ribbon" />
      </span>
    </button>
  );
}

/** Le livre ouvert : le mannequin et les infos à gauche, le sommaire des exercices à droite. */
function BookSheet({
  s,
  color,
  when,
  onClose,
  onLaunch,
  onEdit,
  onCopy,
  onDelete,
}: {
  s: SessionPlan;
  color: string;
  when: string;
  onClose: () => void;
  onLaunch: () => void;
  onEdit: () => void;
  onCopy: () => void;
  onDelete: () => void;
}) {
  const sets = s.exercises.reduce((a, x) => a + setsOf(x), 0);
  return (
    <Sheet
      title={s.name}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn ghost" onClick={onEdit}>
            <Pencil /> Modifier
          </button>
          <button type="button" className="btn primary bk-go" onClick={onLaunch}>
            <Play /> Lancer
          </button>
        </>
      }
    >
      <div className="bk-open" style={{ '--sc': color } as CSSProperties}>
        <div className="bk-page l">
          <CycleAthlete s={s} />
          <p className="bk-meta">
            <Timer aria-hidden="true" /> ≈ {durationText(sessionSeconds(s))} · {s.exercises.length} exercices · {sets} séries
          </p>
          <p className="bk-when">
            <CalendarDays aria-hidden="true" /> {when}
          </p>
        </div>
        <div className="bk-page r">
          <h4>Sommaire</h4>
          <ol>
            {s.exercises.map((x, j) => {
              const r = rankOf(x);
              return (
                <li key={x.id}>
                  <span className="bk-n">{j + 1}</span>
                  <span className="bk-x">
                    <b>{x.name}</b>
                    <small>{exText(x)}</small>
                  </span>
                  {r ? <RankBadge rank={r} size="sm" /> : null}
                </li>
              );
            })}
            {s.exercises.length ? null : <li className="muted">Aucun exercice pour l’instant.</li>}
          </ol>
        </div>
      </div>
      <div className="bk-tools">
        <button type="button" className="btn ghost small" onClick={onCopy}>
          <Copy /> Dupliquer
        </button>
        <button type="button" className="btn ghost small" onClick={onDelete}>
          <Trash2 /> Supprimer
        </button>
      </div>
    </Sheet>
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
      <NearRanks />
      <CreateCta />
      <Agenda />
      <WeekTonnage date={date} />
      <MuscleHeat date={date} onCreate={() => openBuilder(openSheet)} />
      <Library />
    </>
  );
}
