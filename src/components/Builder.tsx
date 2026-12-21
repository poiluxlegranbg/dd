// Atelier « Créer ma séance » :
//   1. on touche les muscles à cibler sur un grand mannequin (et, si besoin, une zone précise du muscle),
//      on coche le matériel disponible ;
//   2. on choisit parmi les exercices proposés (chacun montré par le mannequin animé),
//      puis sa variante sur l'échelle de rangs E → SSS et ses réglages ;
//   3. on organise la séance, on la nomme, on la planifie, et elle rejoint la bibliothèque.
import { useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react';
import { ArrowDown, ArrowUp, CalendarDays, Check, Dumbbell, Flame, GripVertical, Lock, Pencil, Plus, Save, Sparkles, Timer, Trash2, X } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from './Athlete';
import { Body } from './Body';
import { Counter, EquipIcon, MonthGrid, RankBadge, Stage, secText } from './GymBits';
import { hasZones, MuscleZones } from './MuscleZones';
import { PlacementSheet } from './Placement';
import { Empty, Sheet } from './ui';
import { getProgram, setProgram, uid, useDocs } from '../lib/data';
import {
  animOf,
  autoName,
  canDo,
  CH_REPS,
  goalText,
  DEFAULT_EQUIPMENT,
  durationText,
  EQUIPMENT,
  exText,
  ladder,
  missing,
  moveOf,
  musclesOf,
  perfRank,
  RANK_INFO,
  rankIndex,
  RANKS,
  rankOf,
  restOf,
  sessionSeconds,
  setsOf,
  stepOf,
  suggest,
  ZONE_LABEL,
  ZONES,
  type Move,
  type Step,
  type ZoneId,
} from '../lib/gym';
import { DOW_SHORT, monthOf, shortDate, todayKey, weekday } from '../lib/date';
import { MUSCLE_LABEL, MUSCLES } from '../lib/labels';
import { progressOf } from '../lib/progress';
import { store } from '../lib/store';
import type { EquipmentId, Exercise, MuscleId, Rank, SessionPlan, SportProgram } from '../lib/types';

const REST_CHOICES = [30, 45, 60, 90, 120, 180];
const BETWEEN_CHOICES = [60, 90, 120, 180, 300];
const kgText = (n: number) => String(n).replace('.', ',');

/* ================= Carte d'exercice proposé ================= */
function ExoCard({ move, equip, count, onPick }: { move: Move; equip: EquipmentId[]; count: number; onPick: () => void }) {
  const me = progressOf(useDocs())[move.id];
  const l = ladder(move);
  const ok = l.map((s) => canDo(s.needs, equip));
  const shown = l[ok[2] ? 2 : Math.max(0, ok.indexOf(true))];
  return (
    <button type="button" className="exo-card" onClick={onPick} aria-label={`${move.name} : voir les niveaux et l'ajouter`}>
      <span className="exo-stage">
        <Athlete anim={shown.anim} muscles={move.muscles} tempo={move.tempo} size={180} label={`Démonstration : ${move.name}`} />
      </span>
      <span className="exo-info">
        <b>{move.name}</b>
        {me?.touched ? (
          <span className="exo-me">
            Ton rang <RankBadge rank={me.rank} size="sm" />
          </span>
        ) : null}
        <span className="exo-mus">
          {move.muscles.map((m) => (
            <i key={m}>{MUSCLE_LABEL[m]}</i>
          ))}
          {(move.zones || []).map((z) => (
            <i key={z} className="z">
              {ZONE_LABEL[z]}
            </i>
          ))}
        </span>
        <span className="exo-ranks" aria-label={`Niveaux possibles avec ton matériel : ${l.filter((_, i) => ok[i]).map((s) => s.rank).join(', ')}`}>
          {l.map((s, i) => (
            <i key={s.rank} className={ok[i] ? 'ok' : ''} style={{ '--rk': RANK_INFO[s.rank].color } as CSSProperties} />
          ))}
          <small>{move.std ? `${kgText(l[0].kg || 0)} → ${kgText(l[7].kg || 0)} kg` : `${l.find((_, i) => ok[i])?.rank || 'E'} → ${[...l].reverse().find((s) => canDo(s.needs, equip))?.rank || 'SSS'}`}</small>
        </span>
        <span className="exo-gear">
          {move.equip.length ? (
            move.equip.map((n, i) => (
              <span key={i} title={Array.isArray(n) ? n.join(' / ') : n}>
                <EquipIcon id={Array.isArray(n) ? n.find((x) => equip.includes(x)) || n[0] : n} />
              </span>
            ))
          ) : (
            <span title="Poids du corps">
              <EquipIcon id="body" />
            </span>
          )}
        </span>
      </span>
      {count ? (
        <span className="exo-in">
          <Check strokeWidth={3} /> {count > 1 ? `${count}× dans la séance` : 'Dans la séance'}
        </span>
      ) : (
        <span className="exo-add" aria-hidden="true">
          <Plus strokeWidth={3} />
        </span>
      )}
    </button>
  );
}

/* ================= Fiche d'un exercice : niveau et réglages ================= */
type Status = 'done' | 'cur' | 'next' | 'locked';

export function ExoSheet({ move, equip, initial, onSave, onClose }: { move: Move; equip: EquipmentId[]; initial?: Exercise; onSave: (ex: Exercise) => void; onClose: () => void }) {
  const { openSheet } = useApp();
  const docs = useDocs();
  const state = progressOf(docs)[move.id];
  const unlocked: Rank = state?.rank || 'E';
  const ui = rankIndex(unlocked);
  const weighted = !!move.std;
  const l = ladder(move);
  const can = (s: Step) => canDo(s.needs, equip);
  // statut de chaque niveau : validé, ton niveau, prochain défi, verrouillé
  const status = (i: number): Status =>
    weighted ? (i < ui ? 'done' : i === ui ? 'cur' : i === ui + 1 ? 'next' : 'locked') : i < ui || (i === ui && state?.legend) ? 'done' : i === ui ? 'cur' : 'locked';
  const initRank = initial ? rankOf(initial, move) : undefined;
  const open = (i: number) => can(l[i]) && (status(i) !== 'locked' || l[i].rank === initRank);
  const startIdx = (() => {
    if (initial) return Math.max(0, l.findIndex((s) => s.rank === initRank));
    for (let i = ui; i >= 0; i--) if (can(l[i])) return i;
    return Math.max(0, l.findIndex(can));
  })();
  const step0 = l[startIdx] || l[0];
  const timed = !!move.time;
  const [rank, setRank] = useState<Rank>(step0.rank);
  const [sets, setSets] = useState(initial?.sets ?? step0.goal?.sets ?? move.def.sets);
  const [reps, setReps] = useState(initial?.nreps ?? (parseInt(initial?.reps || '', 10) || step0.goal?.reps || (weighted ? CH_REPS : move.def.reps) || 10));
  const [secs, setSecs] = useState(initial?.secs ?? step0.goal?.secs ?? step0.secs ?? move.def.secs ?? 30);
  const [rest, setRest] = useState(initial?.rest ?? move.def.rest);
  const [weight, setWeight] = useState(initial?.weight ?? step0.kg ?? 0);
  const live: Rank = weighted ? perfRank(move, weight, timed ? 0 : reps, timed ? secs : 0) : rank;
  const st = stepOf(move, live);
  const pick = (s: Step) => {
    setRank(s.rank);
    setWeight(s.kg ?? 0);
    if (weighted) {
      if (timed) setSecs(30);
      else setReps(CH_REPS);
      return;
    }
    if (s.goal) {
      setSets(s.goal.sets);
      if (s.goal.secs) setSecs(s.goal.secs);
      if (s.goal.reps) setReps(s.goal.reps);
    } else if (s.secs) setSecs(s.secs);
  };
  const zoneMuscle = move.muscles.find((m) => hasZones(m) && ZONES[m]!.some((z) => move.zones?.includes(z.id)));
  const uni = !!st.uni;
  const setTime = (timed ? secs : Math.round(reps * (move.tempo || 3))) * (uni ? 2 : 1);
  const total = sets * setTime + (sets - 1) * rest;
  const save = () => {
    const ex: Exercise = {
      id: initial?.id || uid(),
      ref: move.id,
      name: weighted ? move.name : st.name,
      rank: weighted ? undefined : live,
      sets,
      nreps: timed ? undefined : reps,
      secs: timed ? secs : undefined,
      reps: timed ? `${secs} s` : String(reps),
      rest,
      weight: weight || undefined,
    };
    onSave(ex);
    onClose();
  };
  const test = () => openSheet((c) => <PlacementSheet move={move} onClose={c} />);
  const nx = state?.next;
  const hand = move.perHand ? ' par main' : '';
  return (
    <Sheet
      title={move.name}
      onClose={onClose}
      footer={
        <>
          <span className="xs-sum">
            {sets} × {timed ? secText(secs) : reps}
            {uni ? ' par côté' : ''}
            {weight ? ` · ${kgText(weight)} kg` : ''} · ≈ {durationText(total)}
          </span>
          <button type="button" className="btn primary xs-add" onClick={save}>
            {initial ? <Check strokeWidth={3} /> : <Plus strokeWidth={3} />}
            {initial ? 'Mettre à jour' : 'Ajouter à la séance'}
          </button>
        </>
      }
    >
      <div className="xs">
        <div className="xs-hero" style={{ '--rk': RANK_INFO[live].color } as CSSProperties}>
          <span className="xs-anim" key={st.anim}>
            <Athlete anim={st.anim} muscles={move.muscles} tempo={move.tempo} size={240} label={`Démonstration : ${st.name}`} />
          </span>
          <div className="xs-side">
            <RankBadge rank={live} size="xl" label />
            <p className="xs-variant" key={st.name}>
              {weighted ? `${kgText(weight)} kg${hand}` : st.name}
            </p>
            <p className="xs-mus">
              {move.muscles.map((m) => (
                <b key={m}>{MUSCLE_LABEL[m]}</b>
              ))}
              {(move.also || []).map((m) => (
                <span key={m}>{MUSCLE_LABEL[m]}</span>
              ))}
            </p>
            {zoneMuscle ? (
              <div className="xs-zone">
                <MuscleZones muscle={zoneMuscle} on={move.zones || []} size={128} />
                <small>Zone travaillée : {(move.zones || []).filter((z) => ZONES[zoneMuscle]!.some((x) => x.id === z)).map((z) => ZONE_LABEL[z].toLowerCase()).join(', ')}</small>
              </div>
            ) : null}
          </div>
        </div>

        {/* où j'en suis, en une phrase */}
        <div className="xs-me" style={{ '--rk': RANK_INFO[unlocked].color } as CSSProperties}>
          <RankBadge rank={unlocked} size="lg" />
          <div className="xs-me-t">
            <b>{state?.touched ? `Ton rang : ${unlocked} · ${RANK_INFO[unlocked].label}` : 'Tu commences au rang E'}</b>
            {state?.legend ? (
              <span>Légende : tu as réussi le défi ultime.</span>
            ) : nx && (weighted ? ui < 7 : true) ? (
              <>
                <span>
                  <Flame aria-hidden="true" /> {weighted ? 'Prochain défi' : 'Ton défi'} : <b>{nx.text}</b>
                  {weighted ? ` → rang ${nx.rank}` : ui < 7 ? ` → débloque le rang ${nx.rank}` : ' → Légende'}
                </span>
                <span className="xs-bar" role="progressbar" aria-label="Avancée vers le défi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(nx.progress * 100)}>
                  <i style={{ width: `${Math.round(nx.progress * 100)}%` }} />
                </span>
              </>
            ) : (
              <span>Tu es au sommet.</span>
            )}
          </div>
        </div>
        <p className="xs-tip">
          <Sparkles aria-hidden="true" /> {move.tip}
        </p>

        <h3 className="xs-h">Choisis ton niveau</h3>
        <p className="xs-how">
          {weighted
            ? `Chaque rang est un défi : ${timed ? 'tenir 30 s' : `${CH_REPS} répétitions`} avec la charge indiquée. Tu peux prendre le poids que tu veux, ton rang monte dès que tu réussis.`
            : 'Réussis le défi de ton niveau pendant une séance pour débloquer le suivant.'}
          <button type="button" className="link-btn" onClick={test}>
            Tu fais déjà mieux ? Test de niveau
          </button>
        </p>
        <ol className="ladder" aria-label="Niveaux, du plus facile au plus dur">
          {l.map((s, i) => {
            const ok = can(s);
            const stt = status(i);
            const on = s.rank === live;
            const enabled = open(i);
            const sub = !ok
              ? `Il faut : ${missing(s.needs, equip).join(', ')}`
              : weighted
                ? stt === 'done'
                  ? 'Rang atteint'
                  : stt === 'cur'
                    ? i === 0 && !state?.touched
                      ? 'Pour apprendre le geste'
                      : 'Ton rang actuel'
                    : stt === 'next'
                      ? `Prochain défi : ${s.hint}`
                      : `Verrouillé : ${s.hint}`
                : stt === 'done'
                  ? `Validé · défi ${goalText(s)}`
                  : stt === 'cur'
                    ? `Ton niveau · défi : ${goalText(s)}`
                    : `Réussis d’abord le défi du rang ${RANKS[i - 1]}`;
            return (
              <li key={s.rank} className={`st-${stt}`} style={{ '--rk': RANK_INFO[s.rank].color, '--i': i } as CSSProperties}>
                <button type="button" className={on ? 'on' : ''} aria-pressed={on} disabled={!enabled} onClick={() => pick(s)}>
                  <RankBadge rank={s.rank} />
                  <span className="ld-txt">
                    <b>{weighted ? `${kgText(s.kg!)} kg${hand}` : s.name}</b>
                    <small>{sub}</small>
                  </span>
                  {!ok || (stt === 'locked' && !enabled) ? (
                    <Lock className="ld-lock" aria-hidden="true" />
                  ) : stt === 'done' ? (
                    <span className="ld-done" aria-label="Validé">
                      <Check strokeWidth={3} />
                    </span>
                  ) : stt === 'next' || (stt === 'cur' && !weighted) ? (
                    <Flame className="ld-fire" aria-hidden="true" />
                  ) : on ? (
                    <Check className="ld-ok" strokeWidth={3} />
                  ) : null}
                </button>
              </li>
            );
          })}
        </ol>

        <h3 className="xs-h">Mes réglages</h3>
        <div className="xs-params">
          <Counter label="Séries" value={sets} onChange={setSets} min={1} max={10} big />
          {timed ? (
            <Counter label={uni ? 'Durée par côté' : 'Durée'} value={secs} onChange={setSecs} min={5} max={600} step={(v, d) => (v + (d < 0 ? -1 : 0) < 60 ? 5 : 15)} format={secText} big />
          ) : (
            <Counter label={uni ? 'Répétitions par côté' : 'Répétitions'} value={reps} onChange={setReps} min={1} max={100} big />
          )}
          <Counter
            label={weighted ? (move.perHand ? 'Poids par main' : 'Poids') : 'Charge ajoutée'}
            value={weight}
            onChange={setWeight}
            min={0}
            max={400}
            unit="kg"
            step={(v, d) => {
              const x = v + (d < 0 ? -0.01 : 0);
              return x < 10 ? 1 : x < 40 ? 2 : 2.5;
            }}
            big
          />
        </div>
        {weighted ? (
          <p className="xs-live" key={live}>
            {timed ? `${kgText(weight)} kg pendant ${secText(secs)}` : `${reps} × ${kgText(weight)} kg`} : <RankBadge rank={live} size="sm" /> {RANK_INFO[live].label}
            {rankIndex(live) > ui ? ' · réussis-le pour monter de rang !' : ''}
          </p>
        ) : null}
        <div className="xs-rest" role="group" aria-label="Repos entre les séries">
          <span>
            <Timer aria-hidden="true" /> Repos entre les séries
          </span>
          <div className="chips">
            {REST_CHOICES.map((r) => (
              <button type="button" key={r} className={rest === r ? 'on' : ''} aria-pressed={rest === r} onClick={() => setRest(r)}>
                {secText(r)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

/** Exercice libre (hors catalogue) : nom et réglages simples. */
function FreeExoSheet({ initial, onSave, onClose }: { initial: Exercise; onSave: (ex: Exercise) => void; onClose: () => void }) {
  const [name, setName] = useState(initial.name);
  const [sets, setSets] = useState(initial.sets || 1);
  const [reps, setReps] = useState(initial.reps || '');
  const [rest, setRest] = useState(initial.rest ?? 60);
  return (
    <Sheet
      title="Exercice"
      onClose={onClose}
      footer={
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            onSave({ ...initial, name: name.trim() || initial.name, sets, reps: reps.trim() || undefined, rest });
            onClose();
          }}
        >
          <Check strokeWidth={3} /> Mettre à jour
        </button>
      }
    >
      <div className="form">
        <label className="field">
          <span>Nom</span>
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="xs-params">
          <Counter label="Séries" value={sets} onChange={setSets} min={1} max={10} big />
        </div>
        <label className="field">
          <span>Répétitions ou durée</span>
          <input value={reps} placeholder="12, 45 s, 5 km…" onChange={(e) => setReps(e.target.value)} />
        </label>
        <div className="xs-rest">
          <span>Repos entre les séries</span>
          <div className="chips">
            {REST_CHOICES.map((r) => (
              <button type="button" key={r} className={rest === r ? 'on' : ''} aria-pressed={rest === r} onClick={() => setRest(r)}>
                {secText(r)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

/* ================= Planification ================= */
function SchedulePicker({
  id,
  program,
  days,
  setDays,
  dates,
  setDates,
}: {
  id?: string;
  program: SportProgram;
  days: number[];
  setDays: (d: number[]) => void;
  dates: string[];
  setDates: (d: string[]) => void;
}) {
  const [month, setMonth] = useState(monthOf(todayKey()));
  const other = (i: number) => {
    const w = program.week[i];
    if (!w || w === id) return null;
    const s = program.sessions.find((x) => x.id === w);
    return s ? s.short || s.name : null;
  };
  const daysText = days.length ? `Tous les ${days.map((d) => DOW_SHORT[d].toLowerCase()).join(', ')}.` : 'Pas de jour fixe.';
  const future = [...dates].filter((d) => d >= todayKey()).sort();
  return (
    <div className="sched">
      <h4>
        <CalendarDays aria-hidden="true" /> Planifier
      </h4>
      <p className="sched-sub">Chaque semaine, le…</p>
      <div className="sched-days" role="group" aria-label="Jours de la semaine">
        {DOW_SHORT.map((d, i) => {
          const on = days.includes(i);
          const o = other(i);
          return (
            <button type="button" key={d} className={on ? 'on' : ''} aria-pressed={on} onClick={() => setDays(on ? days.filter((x) => x !== i) : [...days, i].sort())}>
              <b>{d}</b>
              <small>{on ? (o ? `remplace ${o}` : '✓') : o || 'repos'}</small>
            </button>
          );
        })}
      </div>
      <p className="sched-sub">…ou à des dates précises :</p>
      <MonthGrid
        month={month}
        onMonth={setMonth}
        label="Dates de la séance"
        cell={(d) => {
          const on = dates.includes(d);
          const weekly = days.includes(weekday(d));
          return { on, cls: weekly && !on ? 'weekly' : '', content: on || weekly ? <i className="mg-dot" /> : null, title: on ? 'séance prévue' : weekly ? 'chaque semaine' : undefined };
        }}
        onPick={(d) => setDates(dates.includes(d) ? dates.filter((x) => x !== d) : [...dates, d])}
      />
      <p className="sched-sum">
        {daysText}
        {future.length ? ` Et le ${future.slice(0, 4).map(shortDate).join(', ')}${future.length > 4 ? '…' : ''}.` : ''}
      </p>
    </div>
  );
}

/* ================= L'atelier ================= */
export function SessionBuilder({ edit, onClose, day, date }: { edit?: SessionPlan; onClose: () => void; day?: number; date?: string }) {
  const { toast, confirm, openSheet } = useApp();
  const docs = useDocs();
  const program = getProgram(docs);
  const [muscles, setMuscles] = useState<MuscleId[]>([]);
  const [zones, setZones] = useState<ZoneId[]>([]);
  const [equip, setEquip] = useState<EquipmentId[]>(program.equipment?.length ? program.equipment : DEFAULT_EQUIPMENT);
  const [cart, setCart] = useState<Exercise[]>(() => (edit ? edit.exercises.map((x) => ({ ...x })) : []));
  const [name, setName] = useState(edit?.name || '');
  const [between, setBetween] = useState(edit?.restBetween ?? 120);
  const [days, setDays] = useState<number[]>(() => (edit ? program.week.flatMap((w, i) => (w === edit.id ? [i] : [])) : day !== undefined ? [day] : []));
  const [dates, setDates] = useState<string[]>(() => (edit ? Object.entries(program.dates || {}).filter(([, v]) => v === edit.id).map(([k]) => k) : date ? [date] : []));
  const [tab, setTab] = useState<'pick' | 'cart'>('pick');
  const [bump, setBump] = useState(0);
  const [touched, setTouched] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const touch = () => setTouched(true);

  const list = useMemo(() => suggest(muscles, zones, equip), [muscles, zones, equip]);
  const sessMuscles = musclesOf(cart);
  const plan: SessionPlan = { id: edit?.id || 'new', name: name || autoName(sessMuscles), muscles: sessMuscles, exercises: cart, restBetween: between };
  const total = sessionSeconds(plan);
  const totalSets = cart.reduce((a, x) => a + setsOf(x), 0);

  const toggleMuscle = (m: MuscleId) => {
    setMuscles((cur) => (cur.includes(m) ? cur.filter((x) => x !== m) : [...cur, m]));
    if (muscles.includes(m)) setZones((zs) => zs.filter((z) => !ZONES[m]?.some((x) => x.id === z)));
  };
  const toggleZone = (z: ZoneId) => setZones((cur) => (cur.includes(z) ? cur.filter((x) => x !== z) : [...cur, z]));
  const toggleEquip = (e: EquipmentId) => {
    if (e === 'body') return;
    setEquip((cur) => (cur.includes(e) ? cur.filter((x) => x !== e) : [...cur, e]));
  };

  const addFrom = (m: Move) =>
    openSheet((c) => (
      <ExoSheet
        move={m}
        equip={equip}
        onSave={(ex) => {
          setCart((cur) => [...cur, ex]);
          setBump((b) => b + 1);
          touch();
          toast(`${ex.name} ajouté à la séance`);
        }}
        onClose={c}
      />
    ));
  const editEx = (ex: Exercise) => {
    const m = moveOf(ex);
    const done = (nx: Exercise) => {
      setCart((cur) => cur.map((x) => (x.id === ex.id ? nx : x)));
      touch();
    };
    openSheet((c) => (m ? <ExoSheet move={m} equip={equip} initial={ex} onSave={done} onClose={c} /> : <FreeExoSheet initial={ex} onSave={done} onClose={c} />));
  };
  const move = (i: number, d: number) => {
    setCart((cur) => {
      const n = [...cur];
      const [x] = n.splice(i, 1);
      n.splice(Math.max(0, Math.min(n.length, i + d)), 0, x);
      return n;
    });
    touch();
  };

  // glisser-déposer avec la poignée
  const onGripDown = (id: string) => (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragId(id);
  };
  const onGripMove = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!dragId || !listRef.current) return;
    const rows = [...listRef.current.querySelectorAll<HTMLElement>('.cart-row')];
    const from = cart.findIndex((x) => x.id === dragId);
    let to = rows.findIndex((r) => {
      const b = r.getBoundingClientRect();
      return e.clientY < b.top + b.height / 2;
    });
    if (to < 0) to = rows.length - 1;
    else if (to > from) to -= 1;
    if (to !== from && to >= 0) move(from, to - from);
  };
  const onGripUp = () => setDragId(null);

  const close = async () => {
    if (touched && !(await confirm({ title: 'Quitter l’atelier ?', text: 'Les changements de cette séance ne seront pas enregistrés.', ok: 'Quitter', danger: true }))) return;
    onClose();
  };

  const save = () => {
    if (!cart.length) {
      setTab('cart');
      toast('Ajoute au moins un exercice à ta séance.');
      return;
    }
    const p = getProgram(store.getDocs());
    const id = edit?.id || uid();
    const finalName = name.trim() || autoName(sessMuscles);
    const short = finalName.length <= 14 ? undefined : edit && edit.name === finalName ? edit.short : undefined;
    const sp: SessionPlan = { id, name: finalName, short, muscles: sessMuscles.length ? sessMuscles : edit?.muscles || [], exercises: cart, restBetween: between };
    const sessions = edit ? p.sessions.map((x) => (x.id === id ? sp : x)) : [...p.sessions, sp];
    const week = p.week.map((w, i) => (days.includes(i) ? id : w === id ? null : w));
    const nd: Record<string, string> = {};
    for (const [k, v] of Object.entries(p.dates || {})) if (v !== id) nd[k] = v;
    for (const d of dates) nd[d] = id;
    setProgram({ ...p, sessions, week, dates: nd, equipment: equip });
    toast(edit ? `« ${finalName} » mise à jour` : `« ${finalName} » ajoutée à ta bibliothèque`);
    onClose();
  };

  const zoneMuscles = muscles.filter(hasZones);
  const count = (m: Move) => cart.filter((x) => moveOf(x)?.id === m.id).length;

  return (
    <Stage label={edit ? 'Modifier la séance' : 'Créer ma séance'} onClose={close} className="builder">
      <header className="wk-top">
        <button type="button" className="icon-btn" onClick={close} aria-label="Fermer l’atelier">
          <X />
        </button>
        <div className="wk-title">
          <span className="eyebrow">Musculation</span>
          <h2>{edit ? 'Modifier la séance' : 'Créer ma séance'}</h2>
        </div>
        <button type="button" className={`wk-cart-btn${bump ? ` bump${bump % 2}` : ''}`} onClick={() => setTab('cart')} aria-label={`Ma séance : ${cart.length} exercice${cart.length > 1 ? 's' : ''}`}>
          <Dumbbell aria-hidden="true" />
          <span>Ma séance</span>
          <b>{cart.length}</b>
        </button>
      </header>
      <div className="wk-tabs seg" role="tablist" aria-label="Étapes">
        <button type="button" role="tab" aria-selected={tab === 'pick'} className={tab === 'pick' ? 'on' : ''} onClick={() => setTab('pick')}>
          <span className="wk-n">1</span> Choisir les exercices
        </button>
        <button type="button" role="tab" aria-selected={tab === 'cart'} className={tab === 'cart' ? 'on' : ''} onClick={() => setTab('cart')}>
          <span className="wk-n">2</span> Ma séance{cart.length ? ` (${cart.length})` : ''}
        </button>
      </div>

      <div className="wk-body">
        <div className={`wk-pick${tab === 'pick' ? ' show' : ''}`}>
          <section className="wk-card wk-target">
            <h3>
              <span className="wk-n">1</span> Touche les muscles à travailler
            </h3>
            <div className="wk-target-grid">
              <div className="wk-mannequin">
                <Body muscles={muscles} view="both" size={300} state="todo" onToggle={toggleMuscle} label="Grand mannequin : touche un muscle pour le cibler" />
                <div className="tag-pick wk-mtags" role="group" aria-label="Muscles ciblés">
                  {MUSCLES.map((m) => (
                    <button type="button" key={m} className={muscles.includes(m) ? 'on' : ''} aria-pressed={muscles.includes(m)} onClick={() => toggleMuscle(m)}>
                      {MUSCLE_LABEL[m]}
                    </button>
                  ))}
                </div>
              </div>
              <div className="wk-equip">
                <h4>Mon matériel aujourd’hui</h4>
                <ul role="group" aria-label="Matériel disponible">
                  {EQUIPMENT.map((e) => {
                    const on = e.id === 'body' || equip.includes(e.id);
                    return (
                      <li key={e.id}>
                        <button type="button" className={`eq${on ? ' on' : ''}${e.id === 'body' ? ' fixed' : ''}`} aria-pressed={on} onClick={() => toggleEquip(e.id)}>
                          <span className="eq-ico">
                            <EquipIcon id={e.id} />
                          </span>
                          <span className="eq-txt">
                            <b>{e.label}</b>
                            <small>{e.hint}</small>
                          </span>
                          <span className="eq-check" aria-hidden="true">
                            {on ? <Check strokeWidth={3.2} /> : null}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
            {zoneMuscles.length ? (
              <div className="wk-zones">
                {zoneMuscles.map((m) => (
                  <div className="zone-card" key={m}>
                    <MuscleZones muscle={m} on={zones} onToggle={toggleZone} size={150} />
                    <div className="zc-txt">
                      <b>Zoom : {MUSCLE_LABEL[m].toLowerCase()}</b>
                      <small>Touche une zone pour voir les exercices qui la visent.</small>
                      <ul>
                        {ZONES[m]!.map((z) => {
                          const n = suggest([], [z.id], equip).length;
                          return (
                            <li key={z.id}>
                              <button type="button" className={zones.includes(z.id) ? 'on' : ''} aria-pressed={zones.includes(z.id)} onClick={() => toggleZone(z.id)}>
                                <b>{z.label}</b>
                                <small>{z.hint}</small>
                                <i>{n}</i>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </section>

          <section className="wk-card wk-suggest">
            <h3>
              <span className="wk-n">2</span> {muscles.length || zones.length ? 'Exercices proposés' : 'Tous les exercices'} <small>{list.length}</small>
            </h3>
            {muscles.length || zones.length ? (
              <p className="wk-sub">
                Pour {[...muscles.map((m) => MUSCLE_LABEL[m].toLowerCase()), ...zones.map((z) => ZONE_LABEL[z].toLowerCase())].join(', ')}, avec ton matériel. Touche un exercice pour choisir son niveau.
              </p>
            ) : (
              <p className="wk-sub">Touche des muscles sur le mannequin pour filtrer. Chaque exercice a 8 niveaux, de E à SSS.</p>
            )}
            {list.length ? (
              <div className="exo-grid">
                {list.map(({ move: m }) => (
                  <ExoCard key={m.id} move={m} equip={equip} count={count(m)} onPick={() => addFrom(m)} />
                ))}
              </div>
            ) : (
              <Empty icon={Dumbbell} color="var(--c-sport)" title="Aucun exercice avec ce matériel" text="Coche du matériel en plus, ou choisis un autre muscle." />
            )}
          </section>
        </div>

        <aside className={`wk-cart${tab === 'cart' ? ' show' : ''}`} aria-label="Ma séance">
          <div className="cart">
            <div className="cart-head">
              <Body muscles={sessMuscles} view="both" size={104} state={cart.length ? 'todo' : 'future'} />
              <div className="ch-txt">
                <span className="eyebrow">Ma séance</span>
                <b className="ch-time">≈ {durationText(total)}</b>
                <span className="muted small">
                  {cart.length} exercice{cart.length > 1 ? 's' : ''} · {totalSets} série{totalSets > 1 ? 's' : ''}
                </span>
                <span className="ch-ranks">
                  {cart.map((x) => {
                    const r = rankOf(x);
                    return r ? <RankBadge key={x.id} rank={r} size="sm" /> : null;
                  })}
                </span>
              </div>
            </div>
            {cart.length ? (
              <ol className={`cart-list${dragId ? ' dragging' : ''}`} ref={listRef}>
                {cart.map((x, i) => {
                  const m = moveOf(x);
                  const r = rankOf(x, m);
                  return (
                    <li key={x.id} className="cart-li">
                      <div className={`cart-row${dragId === x.id ? ' drag' : ''}`} style={{ '--rk': r ? RANK_INFO[r].color : 'var(--c-sport)' } as CSSProperties}>
                        <button type="button" className="cr-grip" aria-label={`Déplacer ${x.name}`} onPointerDown={onGripDown(x.id)} onPointerMove={onGripMove} onPointerUp={onGripUp} onPointerCancel={onGripUp}>
                          <GripVertical />
                        </button>
                        <span className="cr-n">{i + 1}</span>
                        <span className="cr-fig">
                          <Athlete anim={animOf(x, m)} muscles={m?.muscles} phase={0.45} size={66} />
                        </span>
                        <span className="cr-info">
                          <b>{x.name}</b>
                          <span>
                            {r ? <RankBadge rank={r} size="sm" /> : null} {exText(x)} · repos {secText(restOf(x, m))}
                          </span>
                        </span>
                        <span className="cr-tools">
                          <button type="button" className="icon-btn tiny" aria-label={`Monter ${x.name}`} disabled={i === 0} onClick={() => move(i, -1)}>
                            <ArrowUp />
                          </button>
                          <button type="button" className="icon-btn tiny" aria-label={`Descendre ${x.name}`} disabled={i === cart.length - 1} onClick={() => move(i, 1)}>
                            <ArrowDown />
                          </button>
                          <button type="button" className="icon-btn tiny" aria-label={`Régler ${x.name}`} onClick={() => editEx(x)}>
                            <Pencil />
                          </button>
                          <button
                            type="button"
                            className="icon-btn tiny"
                            aria-label={`Retirer ${x.name}`}
                            onClick={() => {
                              setCart((cur) => cur.filter((y) => y.id !== x.id));
                              touch();
                            }}
                          >
                            <Trash2 />
                          </button>
                        </span>
                      </div>
                      {i < cart.length - 1 ? (
                        <span className="cart-sep" aria-hidden="true">
                          <Timer /> repos {secText(between)}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="cart-empty">
                <Athlete anim="rest" size={140} />
                <p>
                  <b>Ta séance est vide.</b>
                  <br />
                  Choisis des exercices dans l’étape 1 : ils arrivent ici, dans l’ordre où tu les feras.
                </p>
                <button type="button" className="btn soft" onClick={() => setTab('pick')}>
                  <Plus /> Choisir des exercices
                </button>
              </div>
            )}

            <div className="xs-rest" role="group" aria-label="Repos entre les exercices">
              <span>
                <Timer aria-hidden="true" /> Repos entre les exercices
              </span>
              <div className="chips">
                {BETWEEN_CHOICES.map((r) => (
                  <button
                    type="button"
                    key={r}
                    className={between === r ? 'on' : ''}
                    aria-pressed={between === r}
                    onClick={() => {
                      setBetween(r);
                      touch();
                    }}
                  >
                    {secText(r)}
                  </button>
                ))}
              </div>
            </div>

            <label className="field cart-name">
              <span>Nom de la séance</span>
              <input
                value={name}
                placeholder={autoName(sessMuscles)}
                onChange={(e) => {
                  setName(e.target.value);
                  touch();
                }}
              />
            </label>

            <SchedulePicker
              id={edit?.id}
              program={program}
              days={days}
              setDays={(d) => {
                setDays(d);
                touch();
              }}
              dates={dates}
              setDates={(d) => {
                setDates(d);
                touch();
              }}
            />

            <button type="button" className="btn primary block wk-save" onClick={save}>
              <Save /> {edit ? 'Enregistrer les changements' : 'Enregistrer dans ma bibliothèque'}
            </button>
          </div>
        </aside>
      </div>
    </Stage>
  );
}

