// Récapitulatif de fin de séance, en graphiques :
// poids total soulevé, tonnage par exercice (comparé à la dernière fois), évolution de chaque exercice
// avec la ligne de record, records battus, rangs gagnés et conseils pour la prochaine séance.
import { useState, type CSSProperties } from 'react';
import { ArrowDownRight, ArrowUpRight, Check, Equal, Lightbulb, Trophy, Wand2 } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from './Athlete';
import { Confetti } from './Fun';
import { RankBadge } from './GymBits';
import type { Finished } from './Runner';
import { Bars } from './ui';
import { getProgram, setProgram, useDocs } from '../lib/data';
import { getBW, moveOf, rankIndex, stepOf } from '../lib/gym';
import { adviceFor, deltaPct, perfText, progressOf, volumeOf, workoutsOf, type Perf } from '../lib/progress';
import { shortDate } from '../lib/date';
import type { DateKey, Exercise, SessionPlan } from '../lib/types';

const kg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');
const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR');

function Delta({ pct, label }: { pct: number | null; label: string }) {
  if (pct === null) return <span className="rc-delta new">Première fois</span>;
  const cls = pct > 0 ? 'up' : pct < 0 ? 'down' : 'eq';
  return (
    <span className={`rc-delta ${cls}`} title={label}>
      {pct > 0 ? <ArrowUpRight aria-hidden="true" /> : pct < 0 ? <ArrowDownRight aria-hidden="true" /> : <Equal aria-hidden="true" />}
      {pct > 0 ? '+' : ''}
      {pct} % <small>{label}</small>
    </span>
  );
}


export function Recap({ session, date, finished, onClose }: { session: SessionPlan; date: DateKey; finished: Finished; onClose: () => void }) {
  const { toast } = useApp();
  const docs = useDocs();
  const [applied, setApplied] = useState(false);
  const prog = progressOf(docs);
  const me = finished.log;
  const bw = me.bw || getBW();
  const list = workoutsOf(docs);
  const idx = list.findIndex((e) => e.w.at === me.at);
  const before = idx > 0 ? list.slice(0, idx) : [];
  const prevSame = [...before].reverse().find((e) => e.w.session === me.session);
  const vol = volumeOf(me.sets, bw);
  const prevVol = prevSame ? volumeOf(prevSame.w.sets, prevSame.w.bw || bw) : undefined;
  const totalReps = me.sets.reduce((a, s) => a + (s.reps || 0), 0);
  const nSets = new Set(me.sets.map((s) => `${s.ex}-${s.set}`)).size;

  // une ligne par exercice fait
  const done = session.exercises.filter((x) => me.sets.some((s) => s.ex === x.id));
  const rows = done.map((x) => {
    const m = moveOf(x);
    const mine = me.sets.filter((s) => s.ex === x.id);
    const v = volumeOf(mine, bw);
    const st = m ? prog[m.id] : undefined;
    const perfs = st?.perfs || [];
    const todayIdx = perfs.map((p) => p.date).lastIndexOf(date);
    const today = todayIdx >= 0 ? perfs[todayIdx] : undefined;
    const prevPerfs = todayIdx > 0 ? perfs.slice(0, todayIdx) : [];
    const prev = prevPerfs[prevPerfs.length - 1];
    const better = (a: Perf, b: Perf) => (a.unit === 'kg' ? a.value > b.value : rankIndex(a.rank) > rankIndex(b.rank) || (a.rank === b.rank && a.value > b.value));
    const recordBefore = prevPerfs.reduce<Perf | undefined>((r, p) => (!r || better(p, r) ? p : r), undefined);
    const isRecord = !!today && (!recordBefore ? prevPerfs.length > 0 : better(today, recordBefore));
    const prevVolMove = (() => {
      const e = [...before].reverse().find((w) => w.w.sets.some((s) => s.ref === m?.id));
      return e ? volumeOf(e.w.sets.filter((s) => s.ref === m?.id), e.w.bw || bw) : undefined;
    })();
    const comparable = today && prev && (today.unit === 'kg' || today.rank === prev.rank);
    return { x, m, v, prevVolMove, today, prev, perfs: perfs.slice(Math.max(0, todayIdx - 5), todayIdx + 1), record: st?.record, isRecord, pct: comparable ? deltaPct(today!.value, prev!.value) : null, rankNow: st?.rank };
  });
  const records = rows.filter((r) => r.isRecord).length;
  const maxVol = Math.max(1, ...rows.map((r) => Math.max(r.v, r.prevVolMove || 0)));

  // conseils pour la prochaine fois
  const advice = done
    .map((x) => {
      const m = moveOf(x);
      if (!m) return null;
      // le poids vraiment utilisé (il a pu être corrigé pendant la séance)
      const used = Math.max(0, ...me.sets.filter((q) => q.ex === x.id).map((q) => q.weight || 0));
      return adviceFor(m, x.id, { weight: used || x.weight, reps: x.nreps || parseInt(x.reps || '', 10) || m.def.reps, secs: x.secs, rank: x.rank }, me.sets, prog[m.id]);
    })
    .filter((a): a is NonNullable<typeof a> => !!a);
  const patches = advice.filter((a) => a.patch);
  const apply = () => {
    const p = getProgram(docs);
    const sessions = p.sessions.map((s) => {
      if (s.id !== session.id) return s;
      return {
        ...s,
        exercises: s.exercises.map((x): Exercise => {
          const a = patches.find((q) => q.ex === x.id);
          if (!a?.patch) return x;
          const m = moveOf(x);
          const nx: Exercise = { ...x, ...a.patch };
          if (a.patch.nreps) nx.reps = String(a.patch.nreps);
          if (a.patch.secs) nx.reps = `${a.patch.secs} s`;
          if (a.patch.rank && m && !m.std) {
            const st = stepOf(m, a.patch.rank);
            nx.name = st.name;
            if (st.kg) nx.weight = st.kg;
            if (st.secs || st.goal?.secs) {
              nx.secs = st.goal?.secs || st.secs;
              nx.nreps = undefined;
              nx.reps = `${nx.secs} s`;
            } else if (st.goal?.reps) {
              nx.nreps = st.goal.reps;
              nx.secs = undefined;
              nx.reps = String(st.goal.reps);
            }
          }
          return nx;
        }),
      };
    });
    setProgram({ ...p, sessions });
    setApplied(true);
    toast('Séance ajustée pour la prochaine fois');
  };

  return (
    <div className="recap">
      <header className="rc-head">
        <span className="rn-cf">
          <Confetti n={34} spread={2.6} />
        </span>
        <Athlete anim="win" size={96} />
        <div>
          <h2>
            <Trophy aria-hidden="true" /> Séance terminée !
          </h2>
          <p>
            {session.name} · {finished.minutes} min
          </p>
        </div>
      </header>

      <ul className="rc-kpis">
        <li className="big">
          <span>Poids total soulevé</span>
          <b>{fmt(vol)} kg</b>
          {prevVol !== undefined ? <Delta pct={deltaPct(vol, prevVol)} label="vs dernière séance" /> : <span className="rc-delta new">Première fois</span>}
        </li>
        <li>
          <span>Séries</span>
          <b>{nSets}</b>
        </li>
        <li>
          <span>Répétitions</span>
          <b>{fmt(totalReps)}</b>
        </li>
        <li className={records ? 'gold' : ''}>
          <span>Records</span>
          <b>{records}</b>
        </li>
      </ul>

      {finished.ups.length ? (
        <section className="rc-card rc-ups">
          <h3>Rangs gagnés</h3>
          <ul>
            {finished.ups.map((u, i) => (
              <li key={i}>
                <b>{u.title}</b>
                <span className="rc-up-b">
                  <RankBadge rank={u.from} size="sm" />
                  <span aria-hidden="true">→</span>
                  <RankBadge rank={u.to} size="md" label />
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="rc-card">
        <h3>Tonnage par exercice</h3>
        <p className="rc-sub">Barre pleine : aujourd’hui · barre fine : la dernière fois</p>
        <ul className="rc-vol">
          {rows.map((r, i) => (
            <li key={r.x.id} style={{ '--i': i } as CSSProperties}>
              <span className="rc-vn">{r.x.name}</span>
              <span className="rc-vbars">
                <span className="now" style={{ width: `${(r.v / maxVol) * 100}%` }} />
                {r.prevVolMove !== undefined ? <span className="prev" style={{ width: `${(r.prevVolMove / maxVol) * 100}%` }} /> : null}
              </span>
              <b>{r.v ? `${fmt(r.v)} kg` : '—'}</b>
            </li>
          ))}
        </ul>
      </section>

      <div className="rc-grid">
        {rows.map((r) => (
          <section key={r.x.id} className={`rc-card rc-ex${r.isRecord ? ' rec' : ''}`}>
            <div className="rc-ex-top">
              <b>{r.x.name}</b>
              {r.rankNow ? <RankBadge rank={r.rankNow} size="sm" /> : null}
            </div>
            {r.today ? (
              <>
                <p className="rc-perf">
                  {perfText(r.today)}
                  {r.today.unit === 'kg' && !r.today.best.secs ? <small> · force estimée {kg(r.today.value)} kg</small> : null}
                </p>
                <div className="rc-chips">
                  <Delta pct={r.pct} label="vs dernière fois" />
                  {r.isRecord ? (
                    <span className="rc-delta rec">
                      <Trophy aria-hidden="true" /> Nouveau record
                    </span>
                  ) : null}
                </div>
                {r.perfs.length > 1 ? (
                  <Bars
                    data={r.perfs.map((p, k) => ({ key: p.date + k, label: `${Number(p.date.slice(8))}/${Number(p.date.slice(5, 7))}`, value: p.value, tip: `${shortDate(p.date)} · ${perfText(p)}`, current: k === r.perfs.length - 1 }))}
                    color="var(--c-sport)"
                    goal={r.record?.value}
                    goalLabel="record"
                    height={80}
                  />
                ) : (
                  <p className="rc-sub">Ton premier point : le graphique se remplira séance après séance.</p>
                )}
              </>
            ) : (
              <p className="rc-sub">Exercice libre : pas de suivi de rang.</p>
            )}
          </section>
        ))}
      </div>

      {advice.length ? (
        <section className="rc-card rc-advice">
          <h3>
            <Lightbulb aria-hidden="true" /> Pour la prochaine fois
          </h3>
          <ul>
            {advice.map((a) => (
              <li key={a.ex}>{a.text}</li>
            ))}
          </ul>
          {patches.length ? (
            <button type="button" className="btn soft" disabled={applied} onClick={apply}>
              {applied ? <Check /> : <Wand2 />} {applied ? 'Séance ajustée' : 'Appliquer à ma séance'}
            </button>
          ) : null}
        </section>
      ) : null}

      <p className="rn-saved">
        <Check strokeWidth={3} aria-hidden="true" /> Séance enregistrée et cochée comme faite
      </p>
      <button type="button" className="btn primary rn-end" onClick={onClose}>
        Terminer
      </button>
    </div>
  );
}
