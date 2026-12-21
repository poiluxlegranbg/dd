// Écran « Lancer la séance » : le mannequin fait toute la séance avec nous.
// Il montre chaque série (une animation = une répétition), se repose pendant les pauses,
// et un grand chronomètre au centre décompte la série ou la récupération.
// Sur le côté, une phrase verticale annonce le rang de l'exercice.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, Pause, Play, Plus, SkipBack, SkipForward, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from './Athlete';
import { Confetti } from './Fun';
import { clock, RankBadge, secText, Stage } from './GymBits';
import { finishTraining } from '../lib/data';
import { animOf, durationText, exText, isTimed, moveOf, RANK_INFO, rankIndex, rankOf, restOf, setSeconds, setsOf } from '../lib/gym';
import type { DateKey, Rank, SessionPlan } from '../lib/types';

type Kind = 'prep' | 'work' | 'rest' | 'switch';
type Phase = { kind: Kind; ex: number; set: number; dur: number };

function buildPhases(s: SessionPlan): Phase[] {
  const out: Phase[] = [];
  s.exercises.forEach((ex, i) => {
    const m = moveOf(ex);
    const sets = setsOf(ex);
    out.push({ kind: 'prep', ex: i, set: 0, dur: i === 0 ? 8 : 5 });
    for (let j = 0; j < sets; j++) {
      out.push({ kind: 'work', ex: i, set: j, dur: setSeconds(ex, m) });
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

const KIND_LABEL: Record<Kind, string> = { prep: 'Prépare-toi', work: 'Effort', rest: 'Récup', switch: 'Récup' };

export function Runner({ session, date, onClose }: { session: SessionPlan; date: DateKey; onClose: () => void }) {
  const { confirm } = useApp();
  const phases = useMemo(() => buildPhases(session), [session]);
  const [k, setK] = useState(0);
  const [startAt, setStartAt] = useState(() => performance.now());
  const [extra, setExtra] = useState(0);
  const [paused, setPaused] = useState<number | null>(null);
  const [now, setNow] = useState(() => performance.now());
  const [done, setDone] = useState<{ minutes: number } | null>(null);
  const [sound, setSound] = useState(true);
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
  const sets = setsOf(ex);
  const dur = ph.dur + extra;
  const elapsed = Math.max(0, ((paused ?? now) - startAt) / 1000);
  const left = Math.max(0, dur - elapsed);
  const timed = isTimed(ex, move);
  const tempo = move?.tempo || 3;
  const reps = ex.nreps || parseInt(ex.reps || '', 10) || move?.def.reps || 0;
  const rep = Math.min(reps, Math.floor(elapsed / tempo) + 1);

  const go = useCallback(
    (to: number) => {
      if (to >= phases.length) {
        const minutes = Math.max(1, Math.round((performance.now() - t0.current - pausedTotal.current) / 60000));
        finishTraining(date, session, minutes);
        setDone({ minutes });
        beep(880, 500, 0.22);
        return;
      }
      const nk = Math.max(0, to);
      setK(nk);
      setStartAt(performance.now());
      setExtra(0);
      lastBeep.current = -1;
      const kind = phases[nk].kind;
      if (kind === 'work') beep(988, 320);
      else if (kind === 'rest' || kind === 'switch') beep(523, 320);
    },
    [phases, date, session, beep],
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

  // progression globale
  const workDone = phases.slice(0, k).filter((p) => p.kind === 'work').length;
  const workAll = phases.filter((p) => p.kind === 'work').length;
  const totalSec = Math.round(((done ? now : paused ?? now) - t0.current - pausedTotal.current) / 1000);

  // ce qui vient ensuite (pendant les pauses)
  const nextWork = phases.slice(k + 1).find((p) => p.kind === 'work');
  const nextEx = nextWork ? session.exercises[nextWork.ex] : undefined;

  const anim = done ? 'win' : ph.kind === 'rest' || ph.kind === 'switch' ? 'rest' : animOf(ex, move);
  const ring = 2 * Math.PI * 46;
  const prog = dur ? Math.min(1, elapsed / dur) : 0;
  const phrase = rank ? `RANG ${rank} · ${RANK_INFO[rank].label.toUpperCase()}` : ex.name.toUpperCase();

  if (done) {
    const reps = session.exercises.reduce((a, x) => a + (isTimed(x) ? 0 : setsOf(x) * (x.nreps || parseInt(x.reps || '', 10) || 0)), 0);
    const volume = session.exercises.reduce((a, x) => a + (x.weight || 0) * setsOf(x) * (x.nreps || parseInt(x.reps || '', 10) || 0) * (moveOf(x)?.perHand ? 2 : 1), 0);
    const best = session.exercises.map((x) => rankOf(x)).filter((r): r is Rank => !!r).sort((a, b) => rankIndex(b) - rankIndex(a))[0];
    return (
      <Stage label="Séance terminée" onClose={onClose} className="runner k-done">
        <div className="rn-bg" aria-hidden="true" />
        <div className="rn-done">
          <span className="rn-cf">
            <Confetti n={40} spread={3} />
          </span>
          <Athlete anim="win" size={230} />
          <h2>
            <Trophy aria-hidden="true" /> Séance terminée !
          </h2>
          <p className="rn-dn">{session.name}</p>
          <ul className="rn-stats">
            <li>
              <b>{done.minutes} min</b>
              <span>durée</span>
            </li>
            <li>
              <b>{session.exercises.length}</b>
              <span>exercices</span>
            </li>
            <li>
              <b>{workAll}</b>
              <span>séries</span>
            </li>
            {reps ? (
              <li>
                <b>{reps}</b>
                <span>répétitions</span>
              </li>
            ) : null}
            {volume ? (
              <li>
                <b>{Math.round(volume).toLocaleString('fr-FR')} kg</b>
                <span>soulevés</span>
              </li>
            ) : null}
            {best ? (
              <li>
                <RankBadge rank={best} size="md" />
                <span>meilleur rang</span>
              </li>
            ) : null}
          </ul>
          <p className="rn-saved">
            <Check strokeWidth={3} aria-hidden="true" /> Séance cochée comme faite
          </p>
          <button type="button" className="btn primary rn-end" onClick={onClose}>
            Terminer
          </button>
        </div>
      </Stage>
    );
  }

  return (
    <Stage label={`Séance : ${session.name}`} onClose={quit} className={`runner k-${ph.kind}${paused !== null ? ' paused' : ''}`}>
      <div className="rn-bg" aria-hidden="true" />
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
        <button type="button" className="icon-btn" onClick={() => setSound((s) => !s)} aria-label={sound ? 'Couper le son' : 'Activer le son'} aria-pressed={sound}>
          {sound ? <Volume2 /> : <VolumeX />}
        </button>
      </header>
      <ol className="rn-prog" aria-hidden="true">
        {session.exercises.map((x, i) => (
          <li key={x.id} className={i < ph.ex ? 'done' : i === ph.ex ? 'cur' : ''} style={i === ph.ex ? ({ '--p': (ph.kind === 'work' ? ph.set + prog : ph.set) / setsOf(x) } as CSSProperties) : undefined} />
        ))}
      </ol>

      <main className="rn-main">
        <div className="rn-arena" style={{ '--rk': rkColor } as CSSProperties}>
          <svg className="rn-ring" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" className="rn-ring-bg" />
            <circle cx="50" cy="50" r="46" className="rn-ring-fg" strokeDasharray={ring} strokeDashoffset={ring * (1 - prog)} transform="rotate(-90 50 50)" />
          </svg>
          <span className="rn-fig" key={anim + ph.ex}>
            <Athlete anim={anim} muscles={move?.muscles} tempo={tempo} t0={startAt} paused={paused !== null} size={300} label={ph.kind === 'work' ? `Démonstration : ${ex.name}` : 'Le mannequin récupère'} />
          </span>
        </div>
        <div className="rn-clock" aria-live="off">
          <span className="rn-kind">{paused !== null ? 'En pause' : KIND_LABEL[ph.kind]}</span>
          <b className="rn-time">{clock(left)}</b>
          {ph.kind === 'work' && !timed && reps ? (
            <span className="rn-rep" key={rep}>
              Rép. <b>{rep}</b> / {reps}
            </span>
          ) : null}
        </div>
        <div className="rn-ex" aria-live="polite">
          {ph.kind === 'rest' || ph.kind === 'switch' ? (
            <>
              <span className="eyebrow">Ensuite</span>
              {nextEx ? (
                <p className="rn-next">
                  <b>{nextEx.name}</b> · série {nextWork!.set + 1}/{setsOf(nextEx)}
                  {nextEx.weight ? ` · ${String(nextEx.weight).replace('.', ',')} kg` : ''}
                </p>
              ) : null}
            </>
          ) : (
            <>
              <span className="eyebrow">
                {ph.kind === 'prep' ? 'À toi de jouer' : `Série ${ph.set + 1} / ${sets}`}
                {rank ? <RankBadge rank={rank} size="sm" label /> : null}
              </span>
              <h2 className="rn-name">{ex.name}</h2>
              <p className="rn-detail">
                {exText(ex)}
                {ph.kind === 'prep' && move ? ` · repos ${secText(restOf(ex, move))}` : ''}
              </p>
              {ph.kind === 'prep' && move ? <p className="rn-tip">{move.tip}</p> : null}
            </>
          )}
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
        {ph.kind === 'rest' || ph.kind === 'switch' || ph.kind === 'prep' ? (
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
