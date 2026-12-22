// L'onglet Musculation en images : jauges de la semaine, carte de chaleur du corps (et récupération),
// rangs « à portée de main », quêtes de la semaine avec leur coffre, derniers records,
// tonnage de la semaine et fond animé (disques et haltères qui flottent).
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flame, Lock, Moon, Sparkles, Target, Trophy, Wand2 } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from './Athlete';
import { Body } from './Body';
import { RankBadge } from './GymBits';
import { getDay, getProgram, trainingState, useDocs } from '../lib/data';
import { getBW, RANK_INFO, rankIndex, sessionSeconds, stepOf } from '../lib/gym';
import { perfText, progressOf, volumeOf, workoutsOf } from '../lib/progress';
import { addDays, DOW_LETTERS, lastDays, shortDate, startOfWeek } from '../lib/date';
import { MUSCLE_LABEL, MUSCLES } from '../lib/labels';
import type { Docs } from '../lib/store';
import type { DateKey, MuscleId } from '../lib/types';

const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR');

/* ---------- Données de la semaine ---------- */
function weekData(docs: Docs, date: DateKey, today: DateKey) {
  const start = startOfWeek(date);
  const p = getProgram(docs);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(start, i);
    const t = trainingState(docs, d, today);
    return { d, i, ...t, minutes: getDay(docs, d).training?.minutes || 0, color: t.session ? SESSION_COLOR(p.sessions.findIndex((x) => x.id === t.session!.id)) : undefined };
  });
  const planned = days.filter((x) => x.session);
  const done = days.filter((x) => x.state === 'done');
  const minutes = days.reduce((a, x) => a + x.minutes, 0);
  const plannedMin = Math.round(planned.reduce((a, x) => a + sessionSeconds(x.session!), 0) / 60);
  // séances d'affilée (jours prévus faits, en remontant le temps)
  let streak = 0;
  for (let k = 0; k < 90; k++) {
    const d = addDays(today, -k);
    const t = trainingState(docs, d, today);
    if (t.state === 'done') streak++;
    else if (t.state === 'missed') break;
  }
  const past = lastDays(today, 28).map((d) => trainingState(docs, d, today));
  const pastPlanned = past.filter((x) => x.state === 'done' || x.state === 'missed').length;
  const pastDone = past.filter((x) => x.state === 'done').length;
  const count = new Map<MuscleId, number>();
  for (const x of past) if (x.state === 'done' && x.session) for (const m of x.session.muscles) count.set(m, (count.get(m) || 0) + 1);
  return { start, days, planned, done, minutes, plannedMin, streak, assid: pastPlanned ? Math.round((pastDone / pastPlanned) * 100) : null, count };
}
const COLORS = ['#ff7a1f', '#7a56ff', '#2a86f0', '#e5308f', '#22a861', '#f0a800', '#ef3b3b'];
const SESSION_COLOR = (i: number) => (i < 0 ? '#9aa1b8' : COLORS[i % COLORS.length]);

/* ---------- Petits dessins ---------- */
function DumbbellIcon({ on, color }: { on: boolean; color?: string }) {
  return (
    <svg viewBox="0 0 40 20" className={`gk-db${on ? ' on' : ''}`} style={{ '--sc': color } as CSSProperties} aria-hidden="true">
      <rect x="8" y="8" width="24" height="4" rx="2" className="bar" />
      <rect x="2" y="3" width="5" height="14" rx="2" className="pl" />
      <rect x="6" y="1" width="4" height="18" rx="2" className="pl" />
      <rect x="30" y="1" width="4" height="18" rx="2" className="pl" />
      <rect x="33" y="3" width="5" height="14" rx="2" className="pl" />
    </svg>
  );
}

function FlameArt({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 60 80" className="gk-flame" style={{ '--fs': size } as CSSProperties} aria-hidden="true">
      <defs>
        <radialGradient id="gk-fl" cx="0.5" cy="0.75" r="0.7">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="0.35" stopColor="#ffb52e" />
          <stop offset="0.7" stopColor="#ff5a1f" />
          <stop offset="1" stopColor="#e5308f" />
        </radialGradient>
      </defs>
      <path className="f1" d="M30,4 C38,18 52,28 52,50 C52,66 42,76 30,76 C18,76 8,66 8,50 C8,36 18,30 20,18 C24,26 26,30 30,32 C30,22 28,14 30,4 Z" fill="url(#gk-fl)" />
      <path className="f2" d="M30,40 C35,48 40,52 40,60 C40,68 35,72 30,72 C25,72 20,68 20,60 C20,54 25,52 26,46 C28,50 29,51 30,52 Z" fill="#fff6c2" />
    </svg>
  );
}

function Ring({ value, children }: { value: number; children: ReactNode }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <span className="gk-ring">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="bg" />
        <circle cx="32" cy="32" r={r} className="fg" strokeDasharray={`${c * Math.min(1, value)} ${c}`} transform="rotate(-90 32 32)" />
      </svg>
      <span className="gk-ring-in">{children}</span>
    </span>
  );
}

/* ---------- 1. Les jauges de la semaine ---------- */
export function GymKpis({ date }: { date: DateKey }) {
  const { today } = useApp();
  const docs = useDocs();
  const w = weekData(docs, date, today);
  const worked = MUSCLES.filter((m) => w.count.get(m));
  const colors: Partial<Record<MuscleId, string>> = {};
  for (const m of worked) colors[m] = '#ff7a1f';
  const fs = Math.min(1.35, 0.75 + w.streak * 0.12);
  return (
    <section className="gk" aria-label="Ma semaine de musculation">
      <div className="gk-tile t-week">
        <span className="gk-lbl">Cette semaine</span>
        <span className="gk-dbs">
          {w.planned.length ? (
            w.planned.map((x) => (
              <span key={x.d} className="gk-dbi">
                <DumbbellIcon on={x.state === 'done'} color={x.color} />
                <small>{DOW_LETTERS[x.i]}</small>
              </span>
            ))
          ) : (
            <small className="gk-none">Aucune séance prévue</small>
          )}
        </span>
        <b className="gk-big">
          {w.done.length} <small>/ {w.planned.length} séances</small>
        </b>
      </div>
      <div className="gk-tile t-streak">
        <span className="gk-lbl">Série en cours</span>
        <span className="gk-fl">
          <FlameArt size={fs} />
          <b>{w.streak}</b>
        </span>
        <small className="gk-sub">{w.streak > 1 ? 'séances d’affilée' : w.streak === 1 ? 'séance, continue !' : 'lance la prochaine !'}</small>
        {w.assid !== null ? <small className="gk-sub">Assiduité 4 sem. : {w.assid} %</small> : null}
      </div>
      <div className="gk-tile t-time">
        <span className="gk-lbl">Temps de muscu</span>
        <Ring value={w.plannedMin ? w.minutes / w.plannedMin : 0}>
          <b>{w.minutes}</b>
          <small>min</small>
        </Ring>
        <small className="gk-sub">{w.plannedMin ? `sur ≈ ${w.plannedMin} min prévues` : 'cette semaine'}</small>
      </div>
      <div className="gk-tile t-mus">
        <span className="gk-lbl">Muscles travaillés</span>
        <span className="gk-body">
          <Body muscles={[]} colors={colors} state={worked.length ? 'done' : 'todo'} view="both" size={74} label={`${worked.length} muscles travaillés sur 4 semaines`} />
        </span>
        <b className="gk-big">
          {worked.length} <small>/ {MUSCLES.length}</small>
        </b>
      </div>
    </section>
  );
}

/* ---------- 2. Carte de chaleur du corps ---------- */
export function MuscleHeat({ date, onCreate }: { date: DateKey; onCreate: () => void }) {
  const { today } = useApp();
  const docs = useDocs();
  const [mode, setMode] = useState<'freq' | 'recup'>('freq');
  const w = weekData(docs, date, today);
  const max = Math.max(1, ...w.count.values());
  // récupération : heures depuis le dernier entraînement de chaque muscle
  const last = useMemo(() => {
    const out = new Map<MuscleId, number>();
    for (const e of workoutsOf(docs)) {
      const t = new Date(e.w.at).getTime();
      const muscles = new Set<MuscleId>();
      for (const s of e.w.sets) {
        const st = s.ref ? progressOf(docs)[s.ref] : undefined;
        st?.move.muscles.forEach((m) => muscles.add(m));
      }
      muscles.forEach((m) => out.set(m, Math.max(out.get(m) || 0, t)));
    }
    for (const d of lastDays(today, 7)) {
      const t = trainingState(docs, d, today);
      if (t.state === 'done' && t.session) for (const m of t.session.muscles) out.set(m, Math.max(out.get(m) || 0, new Date(d + 'T18:00:00').getTime()));
    }
    return out;
  }, [docs, today]);
  const now = Date.now();
  const colors: Partial<Record<MuscleId, string>> = {};
  const rec = new Map<MuscleId, number>();
  for (const m of MUSCLES) {
    if (mode === 'freq') {
      const c = w.count.get(m) || 0;
      if (c) colors[m] = `hsl(${Math.round(215 - (215 * c) / max)} 88% 56%)`;
    } else {
      const t = last.get(m);
      if (!t) continue;
      const r = Math.max(0, Math.min(1, (now - t) / (48 * 3600e3)));
      rec.set(m, r);
      colors[m] = `hsl(${Math.round(4 + 126 * r)} 78% ${r < 1 ? 52 : 46}%)`;
    }
  }
  const forgotten = MUSCLES.filter((m) => !w.count.get(m));
  const tired = [...rec.entries()].filter(([, r]) => r < 1).sort((a, b) => a[1] - b[1]);
  return (
    <section className="card mh">
      <div className="card-head">
        <h2 className="card-title">
          <Sparkles aria-hidden="true" /> Mon corps
        </h2>
        <div className="seg small" role="group" aria-label="Affichage">
          <button type="button" className={mode === 'freq' ? 'on' : ''} aria-pressed={mode === 'freq'} onClick={() => setMode('freq')}>
            4 semaines
          </button>
          <button type="button" className={mode === 'recup' ? 'on' : ''} aria-pressed={mode === 'recup'} onClick={() => setMode('recup')}>
            Récupération
          </button>
        </div>
      </div>
      <div className="mh-grid">
        <div className="mh-fig">
          <span className="mh-glow" aria-hidden="true" />
          <Body muscles={[]} colors={colors} state="done" view="both" size={230} label={mode === 'freq' ? 'Muscles travaillés sur 4 semaines' : 'Récupération des muscles'} />
          {forgotten.length && mode === 'freq' ? (
            <span className="mh-zzz" aria-hidden="true">
              <i>z</i>
              <i>z</i>
              <i>Z</i>
            </span>
          ) : null}
        </div>
        <div className="mh-side">
          <span className={`mh-legend ${mode}`} aria-hidden="true">
            <i />
            <small>{mode === 'freq' ? 'Peu' : 'Fatigué'}</small>
            <small>{mode === 'freq' ? 'Souvent' : 'Récupéré'}</small>
          </span>
          {mode === 'freq' ? (
            <>
              <ul className="mh-top">
                {[...w.count.entries()]
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 5)
                  .map(([m, c]) => (
                    <li key={m} style={{ '--mc': colors[m] } as CSSProperties}>
                      <span>{MUSCLE_LABEL[m]}</span>
                      <b>{c}×</b>
                    </li>
                  ))}
              </ul>
              {forgotten.length ? (
                <div className="mh-forgot">
                  <span className="mh-ft">
                    <Moon aria-hidden="true" /> Endormis depuis 4 semaines
                  </span>
                  <span className="mh-chips">
                    {forgotten.map((m) => (
                      <i key={m}>{MUSCLE_LABEL[m]}</i>
                    ))}
                  </span>
                  <button type="button" className="btn soft small" onClick={onCreate}>
                    <Wand2 /> Créer une séance pour les réveiller
                  </button>
                </div>
              ) : (
                <p className="mh-ok">Tous tes muscles ont travaillé : bravo !</p>
              )}
            </>
          ) : (
            <ul className="mh-top">
              {tired.length ? (
                tired.map(([m, r]) => (
                  <li key={m} style={{ '--mc': colors[m] } as CSSProperties}>
                    <span>{MUSCLE_LABEL[m]}</span>
                    <span className="mh-batt" aria-label={`${Math.round(r * 100)} % récupéré`}>
                      <i style={{ width: `${Math.max(6, Math.round(r * 100))}%` }} />
                    </span>
                    <b>{Math.round(r * 100)} %</b>
                  </li>
                ))
              ) : (
                <p className="mh-ok">Tout est récupéré : prêt pour la prochaine séance !</p>
              )}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/* ---------- 3. À portée de main ---------- */
export function NearRanks() {
  const docs = useDocs();
  const near = Object.values(progressOf(docs))
    .filter((p) => p.touched && p.next && !p.legend && (p.move.std ? rankIndex(p.rank) < 7 : true) && p.next.progress < 1)
    .sort((a, b) => (b.next!.progress || 0) - (a.next!.progress || 0))
    .slice(0, 3);
  return (
    <section className="card nr">
      <h2 className="card-title">
        <Target aria-hidden="true" /> À portée de main
      </h2>
      {near.length ? (
        <ul>
          {near.map((st, i) => {
            const step = stepOf(st.move, st.rank);
            const pct = Math.round((st.next!.progress || 0) * 100);
            return (
              <li key={st.move.id} style={{ '--rk': RANK_INFO[st.next!.rank].color, '--i': i } as CSSProperties}>
                <span className="nr-fig">
                  <Athlete anim={step.anim} muscles={st.move.muscles} tempo={st.move.tempo} size={84} />
                </span>
                <span className="nr-t">
                  <b>{st.move.name}</b>
                  <small>{st.next!.text}</small>
                  <span className="xs-bar">
                    <i style={{ width: `${Math.max(4, pct)}%` }} />
                  </span>
                </span>
                <span className="nr-up">
                  <RankBadge rank={st.rank} size="sm" />
                  <span aria-hidden="true">→</span>
                  <RankBadge rank={st.next!.rank} size="md" />
                  <small>{pct} %</small>
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted small">Fais une séance guidée ou le test de niveau : ici apparaîtront les rangs que tu es sur le point de passer.</p>
      )}
    </section>
  );
}

/* ---------- 4. Quêtes de la semaine ---------- */
function Chest({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 80 70" className={`qc${open ? ' open' : ''}`} aria-hidden="true">
      <defs>
        <linearGradient id="qc-wood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#b8733c" />
          <stop offset="1" stopColor="#7a4420" />
        </linearGradient>
        <radialGradient id="qc-glow">
          <stop offset="0" stopColor="#fff3b0" />
          <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="34" r="34" fill="url(#qc-glow)" className="qc-glow" />
      <g className="qc-coins">
        <circle cx="30" cy="34" r="5" />
        <circle cx="42" cy="31" r="5" />
        <circle cx="52" cy="35" r="4.5" />
      </g>
      <rect x="10" y="36" width="60" height="28" rx="4" fill="url(#qc-wood)" />
      <rect x="10" y="44" width="60" height="4" className="qc-band" />
      <rect x="18" y="36" width="5" height="28" className="qc-band" />
      <rect x="57" y="36" width="5" height="28" className="qc-band" />
      <g className="qc-lid">
        <path d="M10,36 C10,20 70,20 70,36 Z" fill="url(#qc-wood)" />
        <path d="M18,36 C18,25 23,24 23,24 L23,36 Z M57,24 C57,24 62,25 62,36 L57,36 Z" className="qc-band" />
      </g>
      <rect x="35" y="38" width="10" height="11" rx="2" className="qc-lock" />
    </svg>
  );
}

export function WeekQuests({ date }: { date: DateKey }) {
  const { today } = useApp();
  const docs = useDocs();
  const w = weekData(docs, date, today);
  const prog = progressOf(docs);
  const target = Math.max(1, w.planned.length || 3);
  // un record battu cette semaine ?
  const record = Object.values(prog).some((st) => {
    const perfs = st.perfs;
    return perfs.some((p, i) => p.date >= w.start && i > 0 && perfs.slice(0, i).every((q) => (st.move.std ? q.value < p.value : rankIndex(q.rank) < rankIndex(p.rank) || (q.rank === p.rank && q.value < p.value))));
  });
  // le muscle le moins travaillé depuis 4 semaines
  const weak = [...MUSCLES].sort((a, b) => (w.count.get(a) || 0) - (w.count.get(b) || 0))[0];
  const weakDone = w.days.some((x) => x.state === 'done' && x.session?.muscles.includes(weak));
  const quests = [
    { id: 'n', icon: <Flame />, text: `Fais ${target} séance${target > 1 ? 's' : ''} cette semaine`, value: Math.min(1, w.done.length / target), label: `${w.done.length}/${target}` },
    { id: 'r', icon: <Trophy />, text: 'Bats un de tes records', value: record ? 1 : 0, label: record ? 'fait' : 'à faire' },
    { id: 'm', icon: <Target />, text: `Travaille : ${MUSCLE_LABEL[weak].toLowerCase()}`, value: weakDone ? 1 : 0, label: weakDone ? 'fait' : 'à faire' },
  ];
  const doneN = quests.filter((q) => q.value >= 1).length;
  const all = doneN === quests.length;
  return (
    <section className={`card qs${all ? ' all' : ''}`}>
      <div className="qs-head">
        <h2 className="card-title">
          <Sparkles aria-hidden="true" /> Quêtes de la semaine
        </h2>
        <span className="qs-chest">
          <Chest open={all} />
          <small>{all ? 'Coffre ouvert !' : `${doneN}/3`}</small>
        </span>
      </div>
      <ul>
        {quests.map((q, i) => (
          <li key={q.id} className={q.value >= 1 ? 'ok' : ''} style={{ '--i': i } as CSSProperties}>
            <span className="qs-ic">{q.value >= 1 ? <Check strokeWidth={3} /> : q.icon}</span>
            <span className="qs-t">
              <b>{q.text}</b>
              <span className="xs-bar">
                <i style={{ width: `${Math.max(3, Math.round(q.value * 100))}%` }} />
              </span>
            </span>
            <small>{q.label}</small>
          </li>
        ))}
      </ul>
      {!all ? (
        <p className="qs-foot">
          <Lock aria-hidden="true" /> Réussis les 3 quêtes pour ouvrir le coffre.
        </p>
      ) : null}
    </section>
  );
}

/* ---------- 5. Derniers records ---------- */
export function RecentRecords() {
  const { today } = useApp();
  const docs = useDocs();
  const since = addDays(today, -21);
  const recs = Object.values(progressOf(docs))
    .filter((st) => st.record && st.record.date >= since && st.perfs.length > 1)
    .sort((a, b) => b.record!.date.localeCompare(a.record!.date))
    .slice(0, 4);
  return (
    <section className="card rr">
      <h2 className="card-title">
        <Trophy aria-hidden="true" /> Derniers records
      </h2>
      {recs.length ? (
        <ul>
          {recs.map((st, i) => (
            <li key={st.move.id} style={{ '--rk': RANK_INFO[st.rank].color, '--i': i } as CSSProperties}>
              <span className="rr-cup" aria-hidden="true">
                <Trophy />
              </span>
              <span className="rr-t">
                <b>{st.move.name}</b>
                <small>
                  {perfText(st.record!)} · {shortDate(st.record!.date)}
                </small>
              </span>
              <RankBadge rank={st.rank} size="sm" />
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">Pas encore de record ces trois dernières semaines : la prochaine séance sera la bonne !</p>
      )}
    </section>
  );
}

/* ---------- 6. La semaine en graphique ---------- */
export function WeekTonnage({ date }: { date: DateKey }) {
  const { today } = useApp();
  const docs = useDocs();
  const w = weekData(docs, date, today);
  const bw = getBW();
  const logs = workoutsOf(docs);
  const volDay = (d: DateKey) => logs.filter((e) => e.date === d).reduce((a, e) => a + volumeOf(e.w.sets, e.w.bw || bw), 0);
  const vals = w.days.map((x) => volDay(x.d));
  const total = vals.reduce((a, b) => a + b, 0);
  const prev = Array.from({ length: 7 }, (_, i) => volDay(addDays(w.start, i - 7))).reduce((a, b) => a + b, 0);
  const top = Math.max(1, ...vals);
  const pct = prev > 0 ? Math.round(((total - prev) / prev) * 100) : null;
  return (
    <section className="card wt">
      <div className="wt-head">
        <h2 className="card-title">Poids soulevé · semaine</h2>
        <span className={`rc-delta ${pct === null ? 'new' : pct >= 0 ? 'up' : 'down'}`}>{pct === null ? 'nouveau' : `${pct >= 0 ? '+' : ''}${pct} % vs sem. dernière`}</span>
      </div>
      <b className="wt-total">{fmt(total)} kg</b>
      <div className="wt-bars" role="img" aria-label={`Poids soulevé par jour : ${vals.map((v, i) => `${DOW_LETTERS[i]} ${fmt(v)} kg`).join(', ')}`}>
        {w.days.map((x, i) => (
          <span key={x.d} className={`wt-col${x.d === today ? ' today' : ''}`} style={{ '--sc': x.color || '#9aa1b8', '--i': i } as CSSProperties}>
            <span className="wt-v">{vals[i] ? fmt(vals[i]) : ''}</span>
            <span className="wt-bar">
              <i style={{ height: `${vals[i] ? Math.max(6, (vals[i] / top) * 100) : 0}%` }} />
            </span>
            <small>{DOW_LETTERS[i]}</small>
          </span>
        ))}
      </div>
    </section>
  );
}

/* ---------- 7. Fond animé : disques et haltères qui flottent ---------- */
const FLOATERS = Array.from({ length: 12 }, (_, i) => ({ k: i % 3, x: (i * 37) % 100, y: (i * 53) % 100, s: 0.7 + ((i * 7) % 6) / 6, d: 18 + ((i * 11) % 14), r: (i * 47) % 360 }));
export function GymAmbient() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  if (!host) return null;
  return createPortal(
    <div className="gym-amb" aria-hidden="true">
      {FLOATERS.map((f, i) => (
        <svg key={i} viewBox="0 0 40 40" style={{ left: `${f.x}%`, top: `${f.y}%`, width: 44 * f.s, height: 44 * f.s, animationDuration: `${f.d}s`, animationDelay: `${-i * 2.3}s`, '--r': `${f.r}deg` } as CSSProperties}>
          {f.k === 0 ? (
            <g>
              <circle cx="20" cy="20" r="17" />
              <circle cx="20" cy="20" r="5" className="h" />
            </g>
          ) : f.k === 1 ? (
            <g>
              <rect x="9" y="18" width="22" height="4" rx="2" />
              <rect x="3" y="11" width="6" height="18" rx="2" />
              <rect x="31" y="11" width="6" height="18" rx="2" />
            </g>
          ) : (
            <g>
              <path d="M13,14 a7,7 0 0 1 14,0" className="kh" />
              <circle cx="20" cy="25" r="11" />
            </g>
          )}
        </svg>
      ))}
    </div>,
    host,
  );
}
