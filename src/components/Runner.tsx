// Écran « Lancer la séance » : le mannequin fait toute la séance avec nous.
// - Exercices en répétitions : il donne le rythme (une animation = une répétition) et le compteur
//   de répétitions remplace le chrono ; à la fin de la série on note ce qu'on a vraiment fait.
// - Exercices unilatéraux : côté droit, puis côté gauche (mannequin en miroir).
// - Pendant la récup : la série est enregistrée et modifiable (répétitions, poids).
// - À la fin : séance enregistrée, montée de rang (animation feu et or) puis récapitulatif en graphiques.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeftRight, Check, Minus, Pause, Play, Plus, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../app-context';
import { clock, RankBadge, secText, Stage } from './GymBits';
import { DecorButton, GymScene, type SceneMode } from './GymScene';
import { RankUp, type RankUpItem } from './RankUp';
import { Recap } from './Recap';
import { finishTraining, getProgram } from '../lib/data';
import { animOf, durationText, exText, getBW, isTimed, isUni, moveOf, RANK_INFO, rankIndex, rankOf, restOf, setSeconds, setsOf, stepOf } from '../lib/gym';
import { athleteOf, musclesOf, progressOf } from '../lib/progress';
import { MUSCLE_LABEL } from '../lib/labels';
import { store } from '../lib/store';
import type { DateKey, Rank, SessionPlan, SetLog, WorkoutLog } from '../lib/types';

type Kind = 'prep' | 'work' | 'side' | 'rest' | 'switch';
type Side = 'D' | 'G';
export type Phase = { kind: Kind; ex: number; set: number; dur: number; side?: Side };

function buildPhases(s: SessionPlan): Phase[] {
  const out: Phase[] = [];
  s.exercises.forEach((ex, i) => {
    const m = moveOf(ex);
    const sets = setsOf(ex);
    const uni = isUni(ex, m);
    out.push({ kind: 'prep', ex: i, set: 0, dur: i === 0 ? 8 : 5 });
    for (let j = 0; j < sets; j++) {
      if (uni) {
        out.push({ kind: 'work', ex: i, set: j, dur: setSeconds(ex, m), side: 'D' });
        out.push({ kind: 'side', ex: i, set: j, dur: 5, side: 'G' });
        out.push({ kind: 'work', ex: i, set: j, dur: setSeconds(ex, m), side: 'G' });
      } else out.push({ kind: 'work', ex: i, set: j, dur: setSeconds(ex, m) });
      if (j < sets - 1) out.push({ kind: 'rest', ex: i, set: j + 1, dur: restOf(ex, m) });
    }
    if (i < s.exercises.length - 1) out.push({ kind: 'switch', ex: i + 1, set: 0, dur: s.restBetween ?? 120 });
  });
  return out;
}

/* ---------- Bips (Web Audio) ---------- */
function useBeeper(on: boolean) {
  const ctx = useRef<AudioContext | null>(null);
  useEffect(() => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) ctx.current = new AC();
    } catch {
      ctx.current = null;
    }
    return () => {
      ctx.current?.close().catch(() => undefined);
    };
  }, []);
  return useCallback(
    (freq: number, ms = 140, vol = 0.18) => {
      const c = ctx.current;
      if (!on || !c) return;
      if (c.state === 'suspended') c.resume().catch(() => undefined);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + ms / 1000);
      o.connect(g).connect(c.destination);
      o.start();
      o.stop(c.currentTime + ms / 1000 + 0.02);
      navigator.vibrate?.(ms > 200 ? 120 : 40);
    },
    [on],
  );
}

/* ---------- Écran gardé allumé ---------- */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    type WL = { release: () => Promise<void> };
    const nav = navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<WL> } };
    let lock: WL | null = null;
    const ask = () => {
      nav.wakeLock
        ?.request('screen')
        .then((l) => (lock = l))
        .catch(() => undefined);
    };
    ask();
    const vis = () => document.visibilityState === 'visible' && ask();
    document.addEventListener('visibilitychange', vis);
    return () => {
      document.removeEventListener('visibilitychange', vis);
      lock?.release().catch(() => undefined);
    };
  }, [active]);
}

const KIND_LABEL: Record<Kind, string> = { prep: 'Prépare-toi', work: 'Effort', side: 'Change de côté', rest: 'Récup', switch: 'Récup' };
const SIDE_LABEL: Record<Side, string> = { D: 'Côté droit', G: 'Côté gauche' };
const kg = (n: number) => String(n).replace('.', ',');

/** Petit compteur − / + de la carte « ma série ». */
function Mini({ label, value, onChange, step = 1, unit }: { label: string; value: number; onChange: (v: number) => void; step?: number; unit?: string }) {
  return (
    <span className="rn-mini" role="group" aria-label={label}>
      <button type="button" aria-label={`Moins (${label})`} onClick={() => onChange(Math.max(0, Math.round((value - step) * 100) / 100))}>
        <Minus strokeWidth={3} />
      </button>
      <b>
        {kg(value)}
        {unit ? <small>{unit}</small> : null}
      </b>
      <button type="button" aria-label={`Plus (${label})`} onClick={() => onChange(Math.round((value + step) * 100) / 100)}>
        <Plus strokeWidth={3} />
      </button>
    </span>
  );
}

export interface Finished {
  minutes: number;
  log: WorkoutLog;
  ups: RankUpItem[];
}

export function Runner({ session, date, onClose }: { session: SessionPlan; date: DateKey; onClose: () => void }) {
  const { confirm } = useApp();
  const phases = useMemo(() => buildPhases(session), [session]);
  const [k, setK] = useState(0);
  const [startAt, setStartAt] = useState(() => performance.now());
  const [extra, setExtra] = useState(0);
  const [paused, setPaused] = useState<number | null>(null);
  const [now, setNow] = useState(() => performance.now());
  const [done, setDone] = useState<Finished | null>(null);
  const [showRecap, setShowRecap] = useState(false);
  const [sound, setSound] = useState(true);
  const [sets, setSets] = useState<SetLog[]>([]);
  const [kgFix, setKgFix] = useState<Record<string, number>>({}); // poids corrigé pendant la séance
  const t0 = useRef(performance.now());
  const pausedTotal = useRef(0);
  const lastBeep = useRef(-1);
  const beep = useBeeper(sound);
  useWakeLock(!done);

  const ph = phases[Math.min(k, phases.length - 1)];
  const ex = session.exercises[ph.ex];
  const move = moveOf(ex);
  const rank: Rank | undefined = rankOf(ex, move);
  const rkColor = rank ? RANK_INFO[rank].color : 'var(--c-sport)';
  const nSets = setsOf(ex);
  const dur = ph.dur + extra;
  const elapsed = Math.max(0, ((paused ?? now) - startAt) / 1000);
  const left = Math.max(0, dur - elapsed);
  const timed = isTimed(ex, move);
  const uni = isUni(ex, move);
  const tempo = move?.tempo || 3;
  const reps = ex.nreps || parseInt(ex.reps || '', 10) || move?.def.reps || 0;
  const rep = Math.min(reps, Math.floor(elapsed / tempo) + 1);

  /** La série qu'on quitte, avec les valeurs prévues (modifiables pendant la récup). */
  const entryFor = useCallback(
    (p: Phase, secsDone: number): SetLog => {
      const x = session.exercises[p.ex];
      const m = moveOf(x);
      const t = isTimed(x, m);
      const st = m ? stepOf(m, rankOf(x, m)) : undefined;
      return {
        ex: x.id,
        ref: m?.id,
        rank: m && !m.std ? rankOf(x, m) : undefined,
        set: p.set,
        side: p.side,
        reps: t ? undefined : x.nreps || parseInt(x.reps || '', 10) || m?.def.reps || 0,
        secs: t ? Math.max(1, Math.round(secsDone)) : undefined,
        weight: kgFix[x.id] ?? x.weight ?? st?.kg,
      };
    },
    [session, kgFix],
  );

  const finish = useCallback(
    (all: SetLog[]) => {
      const minutes = Math.max(1, Math.round((performance.now() - t0.current - pausedTotal.current) / 60000));
      const docs0 = store.getDocs();
      const before = progressOf(docs0);
      const mBefore = musclesOf(docs0);
      const aBefore = athleteOf(docs0);
      const log: WorkoutLog = { session: session.id, name: session.name, at: new Date().toISOString(), minutes, bw: getBW(), sets: all };
      finishTraining(date, session, minutes, log);
      const docs1 = store.getDocs();
      const after = progressOf(docs1);
      const mAfter = musclesOf(docs1);
      const aAfter = athleteOf(docs1);
      const ups: RankUpItem[] = [];
      const seen = new Set<string>();
      for (const s of all) {
        if (!s.ref || seen.has(s.ref)) continue;
        seen.add(s.ref);
        const b = before[s.ref];
        const a = after[s.ref];
        if (a && b && rankIndex(a.rank) > rankIndex(b.rank)) {
          const m = a.move;
          const st = stepOf(m, a.rank);
          ups.push({
            kind: 'move',
            from: b.rank,
            to: a.rank,
            title: m.name,
            sub: m.std ? `Nouveau défi : ${a.next?.text || 'tu as atteint le sommet'}` : `Nouvel exercice débloqué : ${st.name}`,
            anim: st.anim,
            muscles: m.muscles,
            tempo: m.tempo,
          });
        } else if (a && b && a.legend && !b.legend) {
          ups.push({ kind: 'move', from: 'SSS', to: 'SSS', title: a.move.name, sub: 'Légende : tu as réussi le défi ultime', anim: stepOf(a.move, 'SSS').anim, muscles: a.move.muscles, tempo: a.move.tempo });
        }
      }
      // les muscles qui montent : une seule carte
      const mus = (Object.keys(mAfter) as (keyof typeof mAfter)[]).filter((mu) => rankIndex(mAfter[mu].rank) > rankIndex(mBefore[mu].rank));
      if (mus.length) {
        const top = mus.reduce((a, b) => (rankIndex(mAfter[b].rank) > rankIndex(mAfter[a].rank) ? b : a), mus[0]);
        ups.push({
          kind: 'muscle',
          from: mBefore[top].rank,
          to: mAfter[top].rank,
          title: mus.length > 1 ? mus.map((mu) => MUSCLE_LABEL[mu]).join(', ') : MUSCLE_LABEL[top],
          sub: mus.length > 1 ? 'Tes muscles montent de rang' : 'Ton muscle monte de rang',
          muscles: mus,
          list: mus.map((mu) => ({ title: MUSCLE_LABEL[mu], from: mBefore[mu].rank, to: mAfter[mu].rank })),
        });
      }
      if (rankIndex(aAfter.rank) > rankIndex(aBefore.rank)) ups.push({ kind: 'athlete', from: aBefore.rank, to: aAfter.rank, title: 'Rang d’athlète', sub: `Te voilà ${aAfter.title.toLowerCase()}` });
      setDone({ minutes, log, ups });
      setShowRecap(!ups.length);
      beep(880, 500, 0.22);
    },
    [date, session, beep],
  );

  const go = useCallback(
    (to: number) => {
      // la série qu'on quitte en avançant est enregistrée
      const cur = phases[k];
      const sDone = Math.min(cur.dur + extra, Math.max(0, ((paused ?? performance.now()) - startAt) / 1000));
      let all = sets;
      if (to > k && cur.kind === 'work') {
        const e = entryFor(cur, sDone);
        all = [...sets.filter((y) => !(y.ex === e.ex && y.set === e.set && y.side === e.side)), e];
        setSets(all);
      }
      if (to >= phases.length) {
        finish(all);
        return;
      }
      const nk = Math.max(0, to);
      setK(nk);
      setStartAt(performance.now());
      setNow(performance.now());
      if (paused !== null) {
        pausedTotal.current += performance.now() - paused;
        setPaused(null);
      }
      setExtra(0);
      lastBeep.current = -1;
      const kind = phases[nk].kind;
      if (kind === 'work') beep(988, 320);
      else if (kind === 'rest' || kind === 'switch') beep(523, 320);
      else if (kind === 'side') beep(740, 200);
    },
    [phases, k, extra, paused, startAt, sets, entryFor, finish, beep],
  );

  // horloge
  useEffect(() => {
    if (paused !== null || done) return;
    const iv = window.setInterval(() => setNow(performance.now()), 100);
    return () => window.clearInterval(iv);
  }, [paused, done]);

  // fin de phase + bips des 3 dernières secondes
  useEffect(() => {
    if (paused !== null || done) return;
    if (left <= 0) {
      go(k + 1);
      return;
    }
    const s = Math.ceil(left);
    if (s <= 3 && s !== lastBeep.current && ph.kind !== 'work') {
      lastBeep.current = s;
      beep(660, 120);
    }
  }, [left, paused, done, go, k, ph.kind, beep]);

  const togglePause = () => {
    if (paused !== null) {
      const d = performance.now() - paused;
      pausedTotal.current += d;
      setStartAt((s) => s + d);
      setNow(performance.now());
      setPaused(null);
    } else setPaused(performance.now());
  };

  const quit = async () => {
    if (done) return onClose();
    if (await confirm({ title: 'Arrêter la séance ?', text: 'Elle ne sera pas cochée comme faite.', ok: 'Arrêter', danger: true })) onClose();
  };

  const workDone = phases.slice(0, k).filter((p) => p.kind === 'work' && p.side !== 'G').length;
  const workAll = phases.filter((p) => p.kind === 'work' && p.side !== 'G').length;
  const totalSec = Math.round(((paused ?? now) - t0.current - pausedTotal.current) / 1000);

  // la série qu'on vient de faire (modifiable pendant la récup)
  const lastWork = [...phases.slice(0, k)].reverse().find((p) => p.kind === 'work');
  const lastEx = lastWork ? session.exercises[lastWork.ex] : undefined;
  const lastSets = lastWork && lastEx ? sets.filter((s) => s.ex === lastEx.id && s.set === lastWork.set) : [];
  const patchSet = (side: Side | undefined, patch: Partial<SetLog>) => {
    setSets((cur) => cur.map((s) => (lastEx && s.ex === lastEx.id && lastWork && s.set === lastWork.set && (side === undefined || s.side === side) ? { ...s, ...patch } : s)));
    // un poids corrigé vaut aussi pour les séries suivantes
    if (patch.weight !== undefined && lastEx) setKgFix((f) => ({ ...f, [lastEx.id]: patch.weight! }));
  };

  // ce qui vient ensuite (pendant les pauses)
  const nextWork = phases.slice(k + 1).find((p) => p.kind === 'work');
  const nextEx = nextWork ? session.exercises[nextWork.ex] : undefined;

  const resting = ph.kind === 'rest' || ph.kind === 'switch' || ph.kind === 'side';
  const mode: SceneMode = ph.kind === 'work' ? 'work' : ph.kind === 'prep' ? 'prep' : ph.kind === 'side' ? 'side' : 'rest';
  const phrase = rank ? `RANG ${rank} · ${RANK_INFO[rank].label.toUpperCase()}` : ex.name.toUpperCase();
  const mirror = ph.side === 'G';
  const showReps = ph.kind === 'work' && !timed && reps > 0;

  if (done && !showRecap) {
    return (
      <Stage label="Montée de rang" onClose={() => setShowRecap(true)} className="runner k-done">
        <RankUp items={done.ups} onDone={() => setShowRecap(true)} />
      </Stage>
    );
  }
  if (done) {
    return (
      <Stage label="Séance terminée" onClose={onClose} className="runner k-done recap-stage">
        <div className="rn-bg" aria-hidden="true" />
        <Recap session={getProgram(store.getDocs()).sessions.find((x) => x.id === session.id) || session} date={date} finished={done} onClose={onClose} />
      </Stage>
    );
  }

  return (
    <Stage label={`Séance : ${session.name}`} onClose={quit} className={`runner full k-${ph.kind}${paused !== null ? ' paused' : ''}`}>
      <GymScene
        session={session}
        exIndex={ph.ex}
        nextIndex={nextWork?.ex}
        mode={mode}
        mirror={mirror}
        anim={animOf(ex, move)}
        muscles={move?.muscles}
        tempo={tempo}
        t0={startAt}
        paused={paused !== null}
        left={left}
        dur={dur}
        elapsed={elapsed}
        label={ph.kind === 'work' ? `Démonstration : ${ex.name}` : 'Le mannequin récupère'}
        reps={!timed}
        full
      />
      <div className="rn-vert" style={{ '--rk': rkColor } as CSSProperties} aria-hidden="true" key={phrase}>
        <span>
          {phrase} · {phrase} · {phrase} · {phrase} ·
        </span>
      </div>
      <header className="rn-top">
        <button type="button" className="icon-btn" onClick={quit} aria-label="Arrêter la séance">
          <X />
        </button>
        <div className="rn-title">
          <b>{session.name}</b>
          <span>
            Exercice {ph.ex + 1}/{session.exercises.length} · {workDone}/{workAll} séries
          </span>
        </div>
        <span className="rn-total" aria-label={`Temps écoulé : ${clock(totalSec)}`}>
          {clock(totalSec)}
        </span>
        <DecorButton />
        <button type="button" className="icon-btn" onClick={() => setSound((s) => !s)} aria-label={sound ? 'Couper le son' : 'Activer le son'} aria-pressed={sound}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <ol className="rn-prog" aria-hidden="true">
        {session.exercises.map((x, i) => (
          <li key={x.id} className={i < ph.ex ? 'done' : i === ph.ex ? 'cur' : ''} style={i === ph.ex ? ({ '--p': (ph.kind === 'work' ? ph.set + Math.min(1, elapsed / dur) : ph.set) / setsOf(x) } as CSSProperties) : undefined} />
        ))}
      </ol>

      <main className="rn-main">
        <div className="rn-hud">
        <div className={`rn-count${showReps ? ' reps' : ''}`} aria-live="off">
          <span className="rn-kind">
            {paused !== null ? 'En pause' : ph.kind === 'work' && ph.side ? SIDE_LABEL[ph.side] : KIND_LABEL[ph.kind]}
            {uni && ph.kind !== 'work' && ph.kind !== 'side' ? ' · droite puis gauche' : ''}
          </span>
          {showReps ? (
            <b className="rn-reps" key={rep}>
              {rep}
              <small>/ {reps}</small>
            </b>
          ) : (
            <b className="rn-time">{clock(left)}</b>
          )}
          {showReps ? <span className="rn-sub">répétitions · au rythme du mannequin</span> : null}
          {ph.kind === 'side' ? (
            <span className="rn-sub">
              <ArrowLeftRight aria-hidden="true" /> Même série, de l’autre côté
            </span>
          ) : null}
        </div>

        <div className="rn-ex" aria-live="polite">
          {resting ? (
            <>
              {lastSets.length && lastEx && ph.kind !== 'side' ? (
                <div className="rn-log">
                  <span className="eyebrow">
                    <Check strokeWidth={3} aria-hidden="true" /> Série {(lastWork?.set || 0) + 1} enregistrée · {lastEx.name}
                  </span>
                  <p className="rn-log-q">Combien en as-tu fait ?</p>
                  <div className="rn-log-rows">
                    {lastSets
                      .sort((a, b) => (a.side || '').localeCompare(b.side || ''))
                      .map((s) => (
                        <span key={s.side || 'x'} className="rn-log-row">
                          {s.side ? <i>{s.side === 'D' ? 'Droite' : 'Gauche'}</i> : null}
                          {s.secs !== undefined ? (
                            <Mini label={`Secondes ${s.side ? SIDE_LABEL[s.side] : ''}`} value={s.secs} step={5} unit="s" onChange={(v) => patchSet(s.side, { secs: v })} />
                          ) : (
                            <Mini label={`Répétitions ${s.side ? SIDE_LABEL[s.side] : ''}`} value={s.reps || 0} onChange={(v) => patchSet(s.side, { reps: v })} unit="reps" />
                          )}
                        </span>
                      ))}
                    {lastSets[0]?.weight !== undefined || moveOf(lastEx)?.std ? (
                      <span className="rn-log-row">
                        <i>Poids</i>
                        <Mini label="Poids" value={lastSets[0]?.weight || 0} step={moveOf(lastEx)?.equip.some((n) => n === 'barbell') ? 2.5 : 1} unit="kg" onChange={(v) => patchSet(undefined, { weight: v })} />
                      </span>
                    ) : null}
                  </div>
                </div>
              ) : null}
              <span className="eyebrow">Ensuite</span>
              {nextEx && nextWork ? (
                <p className="rn-next">
                  <b>{nextEx.name}</b> · série {nextWork.set + 1}/{setsOf(nextEx)}
                  {nextWork.side ? ` · ${SIDE_LABEL[nextWork.side].toLowerCase()}` : ''}
                  {kgFix[nextEx.id] ?? nextEx.weight ? ` · ${kg(kgFix[nextEx.id] ?? nextEx.weight!)} kg` : ''}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <span className="eyebrow">
                {ph.kind === 'prep' ? 'À toi de jouer' : `Série ${ph.set + 1} / ${nSets}`}
                {rank ? <RankBadge rank={rank} size="sm" label /> : null}
              </span>
              <h2 className="rn-name">{ex.name}</h2>
              <p className="rn-detail">
                {exText(ex)}
                {uni ? ' · par côté' : ''}
                {ph.kind === 'prep' && move ? ` · repos ${secText(restOf(ex, move))}` : ''}
              </p>
              {ph.kind === 'prep' && move ? <p className="rn-tip">{move.tip}</p> : null}
            </>
          )}
        </div>
        </div>
      </main>

      <footer className="rn-ctrl">
        <button type="button" className="rn-btn" onClick={() => go(k - 1)} disabled={k === 0} aria-label="Étape précédente">
          <SkipBack />
        </button>
        <button type="button" className="rn-btn rn-play" onClick={togglePause} aria-label={paused !== null ? 'Reprendre' : 'Pause'}>
          {paused !== null ? <Play /> : <Pause />}
        </button>
        <button type="button" className="rn-btn" onClick={() => go(k + 1)} aria-label={ph.kind === 'work' ? 'Série terminée' : 'Passer'}>
          {ph.kind === 'work' ? <Check strokeWidth={3} /> : <SkipForward />}
        </button>
        {resting || ph.kind === 'prep' ? (
          <button type="button" className="rn-btn rn-more" onClick={() => setExtra((e) => e + 15)} aria-label="Ajouter 15 secondes">
            <Plus /> 15 s
          </button>
        ) : null}
      </footer>

      <aside className="rn-list" aria-label="Exercices de la séance">
        <span className="eyebrow">Programme · ≈ {durationText(phases.reduce((a, p) => a + p.dur, 0))}</span>
        <ol>
          {session.exercises.map((x, i) => {
            const r = rankOf(x);
            return (
              <li key={x.id} className={i < ph.ex ? 'done' : i === ph.ex ? 'cur' : ''}>
                <span className="rl-n">{i < ph.ex ? <Check strokeWidth={3} /> : i + 1}</span>
                <span className="rl-t">
                  <b>{x.name}</b>
                  <small>{exText(x)}</small>
                </span>
                {r ? <RankBadge rank={r} size="sm" /> : null}
              </li>
            );
          })}
        </ol>
      </aside>
    </Stage>
  );
}

