// Progression en musculation, calculée à partir de l'historique des séances guidées :
//   - rang de chaque mouvement (paliers débloqués par défis, ou force relative au poids de corps),
//   - records et évolution séance après séance,
//   - rang de chaque muscle (moyenne de ses 2 meilleurs exercices) et rang d'athlète,
//   - tonnage d'une séance et conseils pour la suivante (surcharge progressive).
import { store, type Docs } from './store';
import type { DateKey, GymDoc, MuscleId, Rank, SetLog, WorkoutLog } from './types';
import { CH_REPS, challengeKg, e1rm, getBW, goalText, ladder, MOVE, MOVES, perfRank, RANK_INFO, RANKS, rankIndex, stepOf, type Move } from './gym';
import { MUSCLES } from './labels';

export interface WorkoutEntry {
  date: DateKey;
  w: WorkoutLog;
}

/** Toutes les séances guidées enregistrées, de la plus ancienne à la plus récente. */
export function workoutsOf(docs: Docs): WorkoutEntry[] {
  const out: WorkoutEntry[] = [];
  for (const k in docs) {
    if (!k.startsWith('day-')) continue;
    const day = docs[k] as { training?: { log?: WorkoutLog }; logs?: WorkoutLog[] };
    for (const log of [...(day.logs || []), day.training?.log]) if (log?.sets?.length) out.push({ date: k.slice(4), w: log });
  }
  return out.sort((a, b) => (a.date + a.w.at).localeCompare(b.date + b.w.at));
}

export const gymDoc = (docs: Docs): GymDoc => (docs.gym as GymDoc) || {};
export function setPlacement(moveId: string, p: { rank?: Rank; weight?: number; reps?: number; secs?: number } | null) {
  const cur = gymDoc(store.getDocs());
  const placement = { ...(cur.placement || {}) };
  if (p) placement[moveId] = p;
  else delete placement[moveId];
  store.set('gym', { ...cur, placement });
}

/* ---------- Mesure d'une séance pour un mouvement ---------- */
export interface Perf {
  date: DateKey;
  value: number; // force estimée (kg) pour les charges ; répétitions ou secondes totales sinon
  unit: 'kg' | 'reps' | 's';
  rank: Rank; // variante faite (paliers) ou rang atteint (charges)
  best: { reps?: number; secs?: number; weight?: number };
  volume: number;
}

const load = (m: Move, s: SetLog, bw: number) => {
  if (s.secs || !s.reps) return 0;
  const ext = (s.weight || 0) * (m.perHand ? 2 : 1);
  const st = m.std ? null : stepOf(m, s.rank);
  return s.reps * (ext + bw * (st?.bw || 0));
};

/** Tonnage d'une liste de séries (kg). */
export function volumeOf(sets: SetLog[], bw = getBW()): number {
  let v = 0;
  for (const s of sets) {
    const m = s.ref ? MOVE[s.ref] : undefined;
    if (m) v += load(m, s, bw);
  }
  return Math.round(v);
}

function perfOf(m: Move, sets: SetLog[], date: DateKey, bw: number): Perf | null {
  const mine = sets.filter((s) => s.ref === m.id);
  if (!mine.length) return null;
  const volume = Math.round(mine.reduce((a, s) => a + load(m, s, bw), 0));
  if (m.std) {
    let bestE = -1;
    let best: Perf['best'] = {};
    for (const s of mine) {
      const e = m.time ? (s.weight || 0) : e1rm(s.weight || 0, s.reps || 0);
      if (e > bestE) {
        bestE = e;
        best = { reps: s.reps, secs: s.secs, weight: s.weight };
      }
    }
    return { date, value: Math.round(bestE * 10) / 10, unit: 'kg', rank: perfRank(m, best.weight || 0, best.reps, best.secs, bw), best, volume };
  }
  // paliers : on regarde la variante la plus dure faite ce jour-là
  const top = mine.reduce((r, s) => (s.rank && rankIndex(s.rank) > rankIndex(r) ? s.rank : r), mine[0].rank || 'E');
  const onTop = mine.filter((s) => (s.rank || 'E') === top);
  const timed = onTop.some((s) => s.secs);
  const value = onTop.reduce((a, s) => a + (timed ? s.secs || 0 : s.reps || 0), 0);
  const b = onTop.reduce((x, s) => ((timed ? s.secs || 0 : s.reps || 0) > (timed ? x.secs || 0 : x.reps || 0) ? s : x), onTop[0]);
  return { date, value, unit: timed ? 's' : 'reps', rank: top, best: { reps: b.reps, secs: b.secs, weight: b.weight }, volume };
}

/* ---------- Progression d'un mouvement ---------- */
export interface MoveState {
  move: Move;
  rank: Rank; // rang actuel (palier débloqué le plus haut, ou force atteinte)
  legend: boolean; // défi du rang SSS réussi
  touched: boolean; // déjà pratiqué ou évalué
  perfs: Perf[]; // une mesure par séance
  record?: Perf;
  ups: { date: DateKey; from: Rank; to: Rank }[];
  next?: { rank: Rank; text: string; progress: number; kg?: number; reps?: number; secs?: number; sets?: number };
}

/** Une séance réussit-elle le défi d'un palier ? Renvoie la part réalisée (1 = réussi). */
function goalScore(m: Move, rank: Rank, sets: SetLog[]): number {
  const st = stepOf(m, rank);
  const gl = st.goal;
  if (!gl) return 0;
  const target = gl.secs || gl.reps || 1;
  const val = (s: SetLog) => (gl.secs ? s.secs || 0 : s.reps || 0);
  const okKg = (s: SetLog) => !st.kg || (s.weight || 0) >= st.kg;
  const mine = sets.filter((s) => s.ref === m.id && (s.rank || 'E') === rank && okKg(s));
  if (!mine.length) return 0;
  // séries (les deux côtés comptent ensemble pour un exercice unilatéral : on prend le plus faible)
  const bySet = new Map<number, number>();
  for (const s of mine) {
    const v = Math.min(1, val(s) / target);
    bySet.set(s.set, st.uni ? Math.min(bySet.get(s.set) ?? 1, v) : Math.max(bySet.get(s.set) ?? 0, v));
  }
  const scores = [...bySet.values()].sort((a, b) => b - a).slice(0, gl.sets);
  return scores.reduce((a, b) => a + b, 0) / gl.sets;
}

function computeMove(m: Move, list: WorkoutEntry[], placement: GymDoc['placement'], bw: number): MoveState {
  const pl = placement?.[m.id];
  const perfs: Perf[] = [];
  const ups: MoveState['ups'] = [];
  let r = 0;
  let legend = false;
  if (pl) {
    if (m.std) r = rankIndex(perfRank(m, pl.weight || 0, pl.reps || 1, pl.secs, bw));
    else if (pl.rank) r = rankIndex(pl.rank);
  }
  let bestGoal = 0;
  for (const { date, w } of list) {
    const p = perfOf(m, w.sets, date, w.bw || bw);
    if (!p) continue;
    perfs.push(p);
    if (m.std) {
      for (const s of w.sets.filter((x) => x.ref === m.id)) {
        const rr = rankIndex(perfRank(m, s.weight || 0, s.reps, s.secs, bw));
        if (rr > r) {
          ups.push({ date, from: RANKS[r], to: RANKS[rr] });
          r = rr;
        }
      }
    } else {
      // le défi le plus dur réussi ce jour-là (une variante plus dure réussie valide aussi les rangs d'avant)
      let hit = -1;
      for (let q = RANKS.length - 1; q >= r; q--)
        if (goalScore(m, RANKS[q], w.sets) >= 1) {
          hit = q;
          break;
        }
      if (hit >= 0) {
        const to = Math.min(RANKS.length - 1, hit + 1);
        if (to > r) ups.push({ date, from: RANKS[r], to: RANKS[to] });
        if (hit === RANKS.length - 1) legend = true;
        r = to;
        bestGoal = 0;
      } else bestGoal = Math.max(bestGoal, goalScore(m, RANKS[r], w.sets));
    }
  }
  const record = perfs.length ? perfs.reduce((a, p) => (m.std ? p.value > a.value : rankIndex(p.rank) > rankIndex(a.rank) || (p.rank === a.rank && p.value > a.value)) ? p : a, perfs[0]) : undefined;
  let next: MoveState['next'];
  if (r < RANKS.length - 1 || (!m.std && !legend)) {
    if (m.std) {
      const i = r + 1;
      const kg = challengeKg(m, i, bw);
      const lo = m.std[r] * bw;
      const hi = m.std[i] * bw;
      const best = record?.value || (pl ? (m.time ? pl.weight || 0 : e1rm(pl.weight || 0, pl.reps || 1)) : 0);
      next = {
        rank: RANKS[i],
        kg,
        reps: m.time ? undefined : CH_REPS,
        secs: m.time ? 30 : undefined,
        text: m.time ? `Tenir 30 s avec ${String(kg).replace('.', ',')} kg${m.perHand ? ' par main' : ''}` : `${CH_REPS} répétitions à ${String(kg).replace('.', ',')} kg${m.perHand ? ' par main' : ''}`,
        progress: Math.max(0, Math.min(1, (best - lo) / Math.max(1, hi - lo))),
      };
    } else {
      const st = stepOf(m, RANKS[r]);
      const nx = RANKS[Math.min(RANKS.length - 1, r + 1)];
      next = {
        rank: r < RANKS.length - 1 ? nx : RANKS[r],
        text: `${goalText(st)} en ${st.name.toLowerCase()}`,
        progress: bestGoal,
        sets: st.goal?.sets,
        reps: st.goal?.reps,
        secs: st.goal?.secs,
        kg: st.kg,
      };
    }
  }
  return { move: m, rank: RANKS[r], legend, touched: !!pl || perfs.length > 0, perfs, record, ups, next };
}

const cache = new WeakMap<object, Record<string, MoveState>>();
/** Progression de tous les mouvements (mise en cache tant que les données ne changent pas). */
export function progressOf(docs: Docs): Record<string, MoveState> {
  const hit = cache.get(docs);
  if (hit) return hit;
  const list = workoutsOf(docs);
  const placement = gymDoc(docs).placement;
  const bw = getBW();
  const out: Record<string, MoveState> = {};
  for (const m of MOVES) out[m.id] = computeMove(m, list, placement, bw);
  cache.set(docs, out);
  return out;
}

/** Rang débloqué d'un mouvement (au moins E). */
export const unlockedRank = (docs: Docs, moveId: string): Rank => progressOf(docs)[moveId]?.rank || 'E';

/* ---------- Muscles et rang d'athlète ---------- */
export interface MuscleState {
  muscle: MuscleId;
  rank: Rank;
  value: number; // 0 → 7 (moyenne des 2 meilleurs exercices)
  top: MoveState[];
}

export function musclesOf(docs: Docs): Record<MuscleId, MuscleState> {
  const prog = progressOf(docs);
  const out = {} as Record<MuscleId, MuscleState>;
  for (const mu of MUSCLES) {
    const list = Object.values(prog)
      .filter((p) => p.touched && p.move.muscles.includes(mu))
      .sort((a, b) => rankIndex(b.rank) - rankIndex(a.rank));
    const top = list.slice(0, 2);
    const value = top.length ? (rankIndex(top[0].rank) + (top[1] ? rankIndex(top[1].rank) : 0)) / 2 : 0;
    out[mu] = { muscle: mu, rank: RANKS[Math.floor(value + 1e-9)], value, top };
  }
  return out;
}

export function athleteOf(docs: Docs): { rank: Rank; value: number; title: string } {
  const ms = Object.values(musclesOf(docs));
  const value = ms.reduce((a, m) => a + m.value, 0) / ms.length;
  const rank = RANKS[Math.floor(value + 1e-9)];
  return { rank, value, title: RANK_INFO[rank].label };
}

/* ---------- Conseils pour la prochaine séance ---------- */
export interface Advice {
  ex: string; // exercice de la séance
  text: string;
  patch?: { weight?: number; nreps?: number; secs?: number; rank?: Rank };
}

export function adviceFor(m: Move, exId: string, planned: { weight?: number; reps?: number; secs?: number; rank?: Rank }, sets: SetLog[], state: MoveState): Advice | null {
  const mine = sets.filter((s) => s.ex === exId);
  if (!mine.length) return null;
  const timed = mine.some((s) => s.secs);
  const target = timed ? planned.secs || 0 : planned.reps || 0;
  const vals = mine.map((s) => (timed ? s.secs || 0 : s.reps || 0));
  const allOk = target > 0 && vals.every((v) => v >= target);
  const short = target > 0 && vals.some((v) => v <= target - 3);
  const kg = (n: number) => String(n).replace('.', ',');
  if (m.std) {
    const w = planned.weight || 0;
    if (allOk) {
      const inc = m.equip.some((n) => n === 'barbell') ? 2.5 : w < 10 ? 1 : 2;
      return { ex: exId, text: `${m.name} : tout est passé, essaie ${kg(w + inc)} kg (+${kg(inc)} kg).`, patch: { weight: w + inc } };
    }
    if (short && w > 0) return { ex: exId, text: `${m.name} : dur aujourd’hui, garde ${kg(w)} kg la prochaine fois pour finir toutes tes séries.` };
    return { ex: exId, text: `${m.name} : presque, garde ${kg(w)} kg et vise ${target} répétitions partout.` };
  }
  const rank = planned.rank || 'E';
  if (state.rank !== rank && rankIndex(state.rank) > rankIndex(rank)) {
    const st = stepOf(m, state.rank);
    return { ex: exId, text: `${m.name} : rang ${state.rank} débloqué, passe à « ${st.name} ».`, patch: { rank: state.rank, nreps: st.goal?.reps, secs: st.goal?.secs } };
  }
  const gl = stepOf(m, rank).goal;
  if (allOk) {
    const up = timed ? Math.min((planned.secs || 0) + 10, gl?.secs && gl.secs > (planned.secs || 0) ? gl.secs : 9999) : (planned.reps || 0) + 2;
    return timed
      ? { ex: exId, text: `${m.name} : tenu partout, vise ${up} s la prochaine fois.`, patch: { secs: up } }
      : { ex: exId, text: `${m.name} : toutes tes séries réussies, vise ${up} répétitions.`, patch: { nreps: up } };
  }
  return { ex: exId, text: `${m.name} : garde ${target}${timed ? ' s' : ' répétitions'} et finis toutes tes séries.` };
}

/** Une mesure en clair : « 10 × 16 kg », « 48 répétitions », « 90 s au total ». */
export const perfText = (p: Perf) => {
  const kg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
  return p.unit === 'kg' ? (p.best.secs ? `${kg(p.best.weight || 0)} kg · ${p.best.secs} s` : `${p.best.reps} × ${kg(p.best.weight || 0)} kg`) : p.unit === 's' ? `${p.value} s au total` : `${p.value} répétitions`;
};

/** Écart en % entre deux mesures (null si pas de comparaison). */
export const deltaPct = (cur: number, prev?: number) => (prev && prev > 0 ? Math.round(((cur - prev) / prev) * 100) : null);

/** Échelle (pour l'affichage) d'un mouvement avec le poids de corps actuel. */
export const ladderNow = (m: Move) => ladder(m, getBW());
