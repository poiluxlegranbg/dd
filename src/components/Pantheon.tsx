// Panthéon : mon rang d'athlète, le rang de chaque muscle (couleurs sur le mannequin)
// et le rang de chaque exercice, avec le prochain défi à relever.
import { useState, type CSSProperties } from 'react';
import { ChevronDown, Crown, Dumbbell, Flame, Gauge, Scale, Sparkles, Trophy } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from './Athlete';
import { Body } from './Body';
import { Counter, RankBadge } from './GymBits';
import { PantheonStage } from './PantheonStage';
import { PlacementSheet } from './Placement';
import { Sheet } from './ui';
import { latestWeight, updateDay, useDocs } from '../lib/data';
import { getBW, isBWKnown, MOVES, RANK_INFO, rankIndex, RANKS, stepOf, type Move } from '../lib/gym';
import { athleteOf, musclesOf, perfText, progressOf, type MoveState } from '../lib/progress';
import { MUSCLE_LABEL, MUSCLES } from '../lib/labels';
import type { MuscleId, Rank } from '../lib/types';

const kg = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Poids de corps : sert à calculer les rangs des exercices chargés. */
function WeightSheet({ onClose }: { onClose: () => void }) {
  const { date, toast } = useApp();
  const docs = useDocs();
  const [w, setW] = useState(latestWeight(docs) || 75);
  const save = () => {
    updateDay(date, (d) => ({ ...d, weight: Math.round(w * 10) / 10 }));
    toast(`Poids noté : ${kg(w)} kg`);
    onClose();
  };
  return (
    <Sheet
      title="Mon poids de corps"
      onClose={onClose}
      footer={
        <button type="button" className="btn primary" onClick={save}>
          Enregistrer
        </button>
      }
    >
      <p className="pt-help">Les rangs des exercices avec charge se calculent par rapport à ton poids : soulever 60 kg ne vaut pas la même chose à 60 kg ou à 90 kg.</p>
      <div className="xs-params">
        <Counter label="Poids" value={w} onChange={setW} min={30} max={250} step={0.5} unit="kg" big />
      </div>
    </Sheet>
  );
}

/** Choisir l'exercice du test de niveau. */
function TestList({ onClose }: { onClose: () => void }) {
  const { openSheet } = useApp();
  const docs = useDocs();
  const prog = progressOf(docs);
  const groups = MUSCLES.map((mu) => ({ mu, moves: MOVES.filter((m) => m.muscles[0] === mu) })).filter((g) => g.moves.length);
  return (
    <Sheet title="Test de niveau" onClose={onClose}>
      <p className="pt-help">Tu t’entraînes déjà ? Indique ce que tu sais faire sur un exercice et tu démarres directement au bon rang, sans refaire tous les défis depuis E.</p>
      <div className="pt-tl">
        {groups.map((g) => (
          <section key={g.mu}>
            <h3>{MUSCLE_LABEL[g.mu]}</h3>
            <ul>
              {g.moves.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => openSheet((c) => <PlacementSheet move={m} onClose={c} />)}>
                    <span>{m.name}</span>
                    {prog[m.id].touched ? <RankBadge rank={prog[m.id].rank} size="sm" /> : <small>à tester</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}

/** Muscles vus de face ou de dos sur la vignette. */
const BACK: MuscleId[] = ['dos', 'trapezes', 'lombaires', 'fessiers', 'ischios', 'triceps', 'mollets'];

function ExCard({ st, onTest, i }: { st: MoveState; onTest: () => void; i: number }) {
  const m = st.move;
  const step = stepOf(m, st.rank);
  const nx = st.next;
  const last = st.perfs.slice(-6);
  const top = Math.max(1, ...last.map((p) => p.value));
  const hot = rankIndex(st.rank) >= 5;
  return (
    <article className={`pt-ex${hot ? ' hot' : ''}`} style={{ '--rk': RANK_INFO[st.rank].color, '--i': i } as CSSProperties}>
      <span className="pt-ex-fig">
        <Athlete anim={step.anim} muscles={m.muscles} tempo={m.tempo} size={112} label={`Démonstration : ${step.name}`} />
      </span>
      <div className="pt-ex-t">
        <div className="pt-ex-h">
          <b>{m.name}</b>
        </div>
        <small className="pt-ex-v">{m.std ? RANK_INFO[st.rank].label : step.name}</small>
        {st.record ? (
          <span className="pt-rec">
            <Trophy aria-hidden="true" /> {perfText(st.record)}
          </span>
        ) : (
          <span className="pt-rec dim">Placé par le test de niveau</span>
        )}
        {last.length > 1 ? (
          <span className="pt-spark" aria-hidden="true">
            {last.map((p, k) => (
              <i key={k} className={k === last.length - 1 ? 'cur' : ''} style={{ height: `${Math.max(12, (p.value / top) * 100)}%` }} />
            ))}
          </span>
        ) : null}
        {st.legend ? (
          <span className="pt-next legend">
            <Crown aria-hidden="true" /> Légende
          </span>
        ) : nx && (m.std ? rankIndex(st.rank) < 7 : true) ? (
          <span className="pt-next">
            <span>
              <Flame aria-hidden="true" /> {nx.text} → {m.std || rankIndex(st.rank) < 7 ? `rang ${nx.rank}` : 'Légende'}
            </span>
            <span className="xs-bar">
              <i style={{ width: `${Math.round(nx.progress * 100)}%` }} />
            </span>
          </span>
        ) : null}
      </div>
      <span className="pt-ex-rank">
        <RankBadge rank={st.rank} size="lg" />
      </span>
      <button type="button" className="link-btn pt-test" onClick={onTest} aria-label={`Test de niveau : ${m.name}`}>
        <Gauge aria-hidden="true" /> Test
      </button>
    </article>
  );
}

export function Pantheon() {
  const { openSheet } = useApp();
  const docs = useDocs();
  const prog = progressOf(docs);
  const mus = musclesOf(docs);
  const ath = athleteOf(docs);
  const [tab, setTab] = useState<'ex' | 'mu'>('ex');
  const [showAll, setShowAll] = useState(false);
  const touched = Object.values(prog)
    .filter((p) => p.touched)
    .sort((a, b) => rankIndex(b.rank) - rankIndex(a.rank) || b.perfs.length - a.perfs.length);
  const untouched = MOVES.filter((m) => !prog[m.id].touched);
  const colors: Partial<Record<MuscleId, string>> = {};
  for (const m of MUSCLES) if (mus[m].top.length) colors[m] = RANK_INFO[mus[m].rank].color;
  const ai = rankIndex(ath.rank);
  const next: Rank | undefined = RANKS[ai + 1];
  const frac = ath.value - ai;
  const test = (m: Move) => openSheet((c) => <PlacementSheet move={m} onClose={c} />);
  return (
    <div className="pt">
      <section className="pt-stage">
        <PantheonStage rank={ath.rank} colors={colors} />
      </section>
      <section className="pt-hud">
          {next ? (
            <div className="pt-up">
              <span>
                <Crown aria-hidden="true" /> {RANK_INFO[ath.rank].label} · vers le rang {next} : {Math.round(frac * 100)} %
              </span>
              <span className="xs-bar">
                <i style={{ width: `${Math.max(3, Math.round(frac * 100))}%` }} />
              </span>
            </div>
          ) : (
            <div className="pt-up">
              <span>
                <Crown aria-hidden="true" /> Légende absolue
              </span>
            </div>
          )}
          <div className="pt-btns">
            <button type="button" className="btn pt-gold" onClick={() => openSheet((c) => <TestList onClose={c} />)}>
              <Gauge /> Test de niveau
            </button>
            <button type="button" className="btn pt-glass" onClick={() => openSheet((c) => <WeightSheet onClose={c} />)}>
              <Scale /> {isBWKnown() ? `${kg(getBW())} kg` : 'Mon poids'}
            </button>
          </div>
      </section>

      <section className="pt-side">
        <div className="pt-tabs seg" role="tablist" aria-label="Panthéon">
          <button type="button" role="tab" aria-selected={tab === 'ex'} className={tab === 'ex' ? 'on' : ''} onClick={() => setTab('ex')}>
            <Dumbbell aria-hidden="true" /> Exercices <small>{touched.length}</small>
          </button>
          <button type="button" role="tab" aria-selected={tab === 'mu'} className={tab === 'mu' ? 'on' : ''} onClick={() => setTab('mu')}>
            <Sparkles aria-hidden="true" /> Muscles
          </button>
        </div>
        <ol className="pt-scale" aria-label="Couleurs des rangs">
          {RANKS.map((r) => (
            <li key={r} style={{ '--rk': RANK_INFO[r].color } as CSSProperties} className={r === ath.rank ? 'on' : ''}>
              {r}
            </li>
          ))}
        </ol>
        {tab === 'ex' ? (
          <>
            {touched.length ? (
              <div className="pt-exs">
                {touched.map((st, i) => (
                  <ExCard key={st.move.id} st={st} i={i} onTest={() => test(st.move)} />
                ))}
              </div>
            ) : (
              <p className="pt-help">Lance une séance guidée ou fais le test de niveau : tes exercices apparaîtront ici avec leur rang et leur prochain défi.</p>
            )}
            {untouched.length ? (
              <div className="pt-todo">
                <button type="button" className="link-btn" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
                  <ChevronDown className={showAll ? 'up' : ''} aria-hidden="true" /> Pas encore pratiqués ({untouched.length})
                </button>
                {showAll ? (
                  <ul>
                    {untouched.map((m) => (
                      <li key={m.id}>
                        <button type="button" onClick={() => test(m)}>
                          {m.name}
                          <small>Tester</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </>
        ) : (
          <>
            <p className="pt-help">Le rang d’un muscle, c’est la moyenne de tes 2 meilleurs exercices pour ce muscle.</p>
            <ul className="pt-mus">
              {[...MUSCLES]
                .sort((a, b) => mus[b].value - mus[a].value)
                .map((m, i) => {
                  const ms = mus[m];
                  const on = ms.top.length > 0;
                  const f = ms.value - rankIndex(ms.rank);
                  const color = RANK_INFO[ms.rank].color;
                  return (
                    <li key={m} className={on ? '' : 'off'} style={{ '--rk': color, '--i': i } as CSSProperties}>
                      <span className="pt-mu-fig">
                        <Body muscles={[]} colors={on ? { [m]: color } : { [m]: '#b9b3c9' }} state={on ? 'done' : 'future'} view={BACK.includes(m) ? 'back' : 'front'} size={64} label={MUSCLE_LABEL[m]} />
                      </span>
                      <span className="pt-mt">
                        <b>{MUSCLE_LABEL[m]}</b>
                        <small>{on ? ms.top.map((t) => t.move.name).join(' · ') : 'Pas encore travaillé'}</small>
                        <span className="xs-bar" aria-hidden="true">
                          <i style={{ width: `${on ? Math.max(4, Math.round(f * 100)) : 0}%` }} />
                        </span>
                      </span>
                      <RankBadge rank={ms.rank} size="md" />
                    </li>
                  );
                })}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
