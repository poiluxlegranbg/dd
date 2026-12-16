import type { CSSProperties } from 'react';
import { Archive, Flame, ListChecks, Pencil, Plus, RotateCcw } from 'lucide-react';
import { useApp } from '../app-context';
import { HabitForm } from '../components/forms';
import { Kpis, PageHead } from '../components/PageHead';
import { Empty } from '../components/ui';
import { getDay, getHabits, habitStreak, habitsForDay, habitsProgress, setHabits, toggleHabit, useDocs } from '../lib/data';
import { DOW_SHORT, lastDays, relativeDay, weekday } from '../lib/date';
import { pct } from '../lib/format';
import type { Habit } from '../lib/types';
import { HabitCheck } from '../widgets/Widgets';

function daysText(h: Habit) {
  if (h.days.length === 7) return 'Tous les jours';
  if (h.days.join() === '0,1,2,3,4') return 'En semaine';
  if (h.days.join() === '5,6') return 'Le week-end';
  return h.days.map((d) => DOW_SHORT[d]).join(', ');
}

export function HabitsPage() {
  const { date, today, openSheet, undoable } = useApp();
  const docs = useDocs();
  const habits = getHabits(docs);
  const day = getDay(docs, date);
  const list = habitsForDay(habits, date);
  const prog = habitsProgress(habits, day, date);
  const active = habits.filter((h) => !h.archived);
  const archived = habits.filter((h) => h.archived);
  const span = lastDays(date > today ? today : date, 28);

  // taux de réussite global sur 28 jours
  let planned = 0;
  let done = 0;
  for (const k of span) {
    const d = getDay(docs, k);
    for (const h of habitsForDay(habits, k)) {
      planned++;
      if ((d.habits[h.id] || 0) >= h.target) done++;
    }
  }
  const bestStreak = Math.max(0, ...active.map((h) => habitStreak(docs, h, today)));

  const edit = (h?: Habit) => openSheet((c) => <HabitForm onClose={c} edit={h} />);
  const setArchived = (h: Habit, archivedFlag: boolean) =>
    undoable(['habits'], archivedFlag ? 'Habitude archivée' : 'Habitude réactivée', () =>
      setHabits(habits.map((x) => (x.id === h.id ? { ...x, archived: archivedFlag || undefined } : x))),
    );

  return (
    <div className="page">
      <PageHead id="habits" sub="Les petites actions répétées qui font les grands changements." dated>
        <button type="button" className="btn primary" onClick={() => edit()}>
          <Plus /> Nouvelle habitude
        </button>
      </PageHead>

      <Kpis
        items={[
          { label: relativeDay(date, today), value: `${prog.done}/${prog.total}`, note: 'habitudes faites' },
          { label: 'Réussite sur 4 semaines', value: planned ? pct(done / planned) : '–' },
          { label: 'Meilleure série en cours', value: bestStreak, note: bestStreak > 1 ? 'jours' : 'jour' },
        ]}
      />

      <div className="cols">
        <section className="card" style={{ '--mc': 'var(--c-habits)' } as CSSProperties}>
          <h2 className="card-title">À faire · {relativeDay(date, today).toLowerCase()}</h2>
          {list.length ? (
            <ul className="hlist lg">
              {list.map((h) => (
                <li key={h.id} className={(day.habits[h.id] || 0) >= h.target ? 'done' : ''}>
                  <HabitCheck habit={h} count={day.habits[h.id] || 0} onToggle={(d) => toggleHabit(date, h, d)} />
                  <span className="hname">
                    {h.name}
                    {h.target > 1 ? <small className="muted"> · {h.target} fois</small> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={ListChecks} color="var(--c-habits)" title="Rien de prévu ce jour-là" text="Crée une habitude ou change ses jours." />
          )}
        </section>

        <section className="card wide" style={{ '--mc': 'var(--c-habits)' } as CSSProperties}>
          <h2 className="card-title">Les 4 dernières semaines</h2>
          {active.length ? (
            <ul className="htrack">
              {active.map((h) => {
                const streak = habitStreak(docs, h, today);
                let p = 0;
                let ok = 0;
                const cells = span.map((k) => {
                  const scheduled = h.days.includes(weekday(k)) && k >= h.createdAt;
                  const isDone = (getDay(docs, k).habits[h.id] || 0) >= h.target;
                  if (scheduled) {
                    p++;
                    if (isDone) ok++;
                  }
                  return { k, scheduled, isDone };
                });
                return (
                  <li key={h.id}>
                    <div className="ht-head">
                      <div className="ht-name">
                        <span className="hname">{h.name}</span>
                        <span className="muted small">
                          {daysText(h)} · {p ? pct(ok / p) : '–'}
                          {streak > 1 ? ' · ' : null}
                          {streak > 1 ? (
                            <span className="streak">
                              <Flame aria-hidden="true" />
                              {streak}
                            </span>
                          ) : null}
                        </span>
                      </div>
                      <button type="button" className="icon-btn" onClick={() => edit(h)} aria-label={`Modifier ${h.name}`}>
                        <Pencil />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => setArchived(h, true)} aria-label={`Archiver ${h.name}`}>
                        <Archive />
                      </button>
                    </div>
                    <div className="strip" role="img" aria-label={`${h.name} : ${ok} fois sur ${p} jours prévus`}>
                      {cells.map((c) => (
                        <span key={c.k} className={c.isDone ? 'on' : c.scheduled ? 'miss' : 'off'} title={`${relativeDay(c.k, today)} · ${c.isDone ? 'fait' : c.scheduled ? 'pas fait' : 'non prévu'}`} />
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty icon={ListChecks} color="var(--c-habits)" title="Aucune habitude" action={<button type="button" className="btn soft" onClick={() => edit()}><Plus /> Créer ma première habitude</button>} />
          )}
          <p className="legend-line muted small">
            <span className="sw on" /> fait <span className="sw miss" /> prévu, pas fait <span className="sw off" /> non prévu
          </p>
        </section>
      </div>

      {archived.length ? (
        <section className="card">
          <h2 className="card-title">Archivées</h2>
          <ul className="simple-list">
            {archived.map((h) => (
              <li key={h.id}>
                <span>{h.name}</span>
                <button type="button" className="btn ghost small" onClick={() => setArchived(h, false)}>
                  <RotateCcw /> Réactiver
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
