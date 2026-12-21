// Panthéon : mon rang d'athlète, le rang de chaque muscle (couleurs sur le mannequin)
// et le rang de chaque exercice, avec le prochain défi à relever.
import { useEffect, useState, type CSSProperties } from 'react';
import { ChevronDown, ChevronLeft, Crown, Flame, Gauge, Lock, Scale, Sparkles, Trophy } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from './Athlete';
import { Body } from './Body';
import { Counter, RankBadge, Stage } from './GymBits';
import { Drapes, Monument, RomanBackdrop } from './PantheonStage';
import { PlacementSheet } from './Placement';
import { Bars, Sheet } from './ui';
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

/** Fiche d'une relique : l'exercice en grand, son record, sa progression et son prochain défi. */
function RelicSheet({ st, onClose }: { st: MoveState; onClose: () => void }) {
  const { openSheet } = useApp();
  const m = st.move;
  const step = stepOf(m, st.rank);
  const nx = st.next;
  const last = st.perfs.slice(-8);
  return (
    <Sheet title={m.name} onClose={onClose}>
      <div className="rl-sheet" style={{ '--rk': RANK_INFO[st.rank].color } as CSSProperties}>
        <div className="rl-hero">
          <span className="rl-fig">
            <Athlete anim={step.anim} muscles={m.muscles} tempo={m.tempo} size={200} label={`Démonstration : ${step.name}`} />
          </span>
          <div className="rl-side">
            <RankBadge rank={st.rank} size="xl" label />
            <p className="rl-var">{m.std ? `${m.name}` : step.name}</p>
            {st.record ? (
              <p className="pt-rec">
                <Trophy aria-hidden="true" /> Record : {perfText(st.record)}
              </p>
            ) : (
              <p className="pt-rec dim">Placé par le test de niveau</p>
            )}
          </div>
        </div>
        {last.length > 1 ? (
          <Bars
            data={last.map((p, k) => ({ key: p.date + k, label: `${Number(p.date.slice(8))}/${Number(p.date.slice(5, 7))}`, value: p.value, tip: `${p.date} · ${perfText(p)}`, current: k === last.length - 1 }))}
            color={RANK_INFO[st.rank].color}
            goal={st.record?.value}
            goalLabel="record"
            height={90}
          />
        ) : null}
        {st.legend ? (
          <p className="pt-next legend">
            <Crown aria-hidden="true" /> Légende : défi ultime réussi
          </p>
        ) : nx && (m.std ? rankIndex(st.rank) < 7 : true) ? (
          <div className="rl-next">
            <span>
              <Flame aria-hidden="true" /> Prochain défi : <b>{nx.text}</b> → {m.std || rankIndex(st.rank) < 7 ? `rang ${nx.rank}` : 'Légende'}
            </span>
            <span className="xs-bar">
              <i style={{ width: `${Math.round(nx.progress * 100)}%` }} />
            </span>
          </div>
        ) : null}
        <button type="button" className="btn pt-gold" onClick={() => openSheet((c) => <PlacementSheet move={m} onClose={c} />)}>
          <Gauge /> Test de niveau
        </button>
      </div>
    </Sheet>
  );
}

/** Une relique exposée sur l'étagère : la statuette sous sa cloche de verre, sur son socle. */
function Relic({ st, i, onOpen }: { st: MoveState; i: number; onOpen: () => void }) {
  const m = st.move;
  const step = stepOf(m, st.rank);
  const nx = st.next;
  const hot = rankIndex(st.rank) >= 5;
  return (
    <button type="button" className={`relic${hot ? ' hot' : ''}`} style={{ '--rk': RANK_INFO[st.rank].color, '--i': i } as CSSProperties} onClick={onOpen} aria-label={`${m.name} : rang ${st.rank}. Voir la relique`}>
      <span className="relic-bell">
        <span className="relic-glow" />
        <Athlete anim={step.anim} muscles={m.muscles} tempo={m.tempo} size={140} label={`Démonstration : ${step.name}`} />
        <span className="relic-shine" />
      </span>
      <span className="relic-base">
        <RankBadge rank={st.rank} size="md" />
        {nx && !st.legend ? (
          <span className="relic-bar" aria-hidden="true">
            <i style={{ width: `${Math.round(nx.progress * 100)}%` }} />
          </span>
        ) : null}
      </span>
      <span className="relic-plaque">
        <b>{m.name}</b>
        <small>{m.std ? RANK_INFO[st.rank].label : step.name}</small>
      </span>
    </button>
  );
}

/** Un muscle exposé comme un buste sur l'étagère. */
function Bust({ m, rank, on, top, i }: { m: MuscleId; rank: Rank; on: boolean; top: string; i: number }) {
  const color = RANK_INFO[rank].color;
  return (
    <div className={`relic bust${on ? '' : ' off'}`} style={{ '--rk': color, '--i': i } as CSSProperties}>
      <span className="relic-bell">
        <span className="relic-glow" />
        <Body muscles={[]} colors={{ [m]: on ? color : '#b9b3c9' }} state={on ? 'done' : 'future'} view={BACK.includes(m) ? 'back' : 'front'} size={104} label={MUSCLE_LABEL[m]} />
        <span className="relic-shine" />
      </span>
      <span className="relic-base">
        <RankBadge rank={rank} size="md" />
      </span>
      <span className="relic-plaque">
        <b>{MUSCLE_LABEL[m]}</b>
        <small>{on ? top : 'Pas encore travaillé'}</small>
      </span>
    </div>
  );
}

/** Le Panthéon, en plein écran : décor romain, colonne, et la vitrine aux reliques. */
export function PantheonHall({ onClose }: { onClose: () => void }) {
  const { openSheet } = useApp();
  const docs = useDocs();
  const prog = progressOf(docs);
  const mus = musclesOf(docs);
  const ath = athleteOf(docs);
  const wide = useWide();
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
    <Stage label="Panthéon" onClose={onClose} className="hall ps">
      <div className="ph-bg">
        <RomanBackdrop sunX={wide ? 300 : 520} vp={wide ? 200 : 500} />
      </div>
      <Drapes />
      <div className="ph-scroll">
        <header className="ph-top">
          <button type="button" className="icon-btn ph-back" onClick={onClose} aria-label="Retour à la musculation">
            <ChevronLeft />
          </button>
          <h1 className="ph-title">
            <Crown aria-hidden="true" /> Panthéon
          </h1>
          <button type="button" className="btn pt-gold ph-btn" onClick={() => openSheet((c) => <TestList onClose={c} />)}>
            <Gauge /> <span>Test de niveau</span>
          </button>
          <button type="button" className="btn pt-glass ph-btn" onClick={() => openSheet((c) => <WeightSheet onClose={c} />)} aria-label="Mon poids de corps">
            <Scale /> <span>{isBWKnown() ? `${kg(getBW())} kg` : 'Poids'}</span>
          </button>
        </header>
        <div className="ph-body">
          <section className="ph-mon">
            <Monument rank={ath.rank} colors={colors} />
            <div className="pt-hud">
              <div className="pt-up">
                <span>
                  <Crown aria-hidden="true" /> {next ? `${RANK_INFO[ath.rank].label} · vers le rang ${next} : ${Math.round(frac * 100)} %` : 'Légende absolue'}
                </span>
                {next ? (
                  <span className="xs-bar">
                    <i style={{ width: `${Math.max(3, Math.round(frac * 100))}%` }} />
                  </span>
                ) : null}
              </div>
            </div>
          </section>

          <section className="cab" aria-label="La vitrine aux reliques">
            <div className="cab-crown">
              <span className="cab-plate">{tab === 'ex' ? 'Salle des reliques' : 'Galerie des muscles'}</span>
            </div>
            <div className="cab-head">
              <div className="cab-tabs" role="tablist" aria-label="Vitrine">
                <button type="button" role="tab" aria-selected={tab === 'ex'} className={tab === 'ex' ? 'on' : ''} onClick={() => setTab('ex')}>
                  <Trophy aria-hidden="true" /> Exercices <small>{touched.length}</small>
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
            </div>
            <div className="cab-glass">
              {tab === 'ex' ? (
                <>
                  {touched.length ? (
                    <div className="cab-shelves">
                      {touched.map((st, i) => (
                        <Relic key={st.move.id} st={st} i={i} onOpen={() => openSheet((c) => <RelicSheet st={st} onClose={c} />)} />
                      ))}
                    </div>
                  ) : (
                    <p className="cab-empty">La vitrine attend ses premières reliques : lance une séance guidée ou fais le test de niveau.</p>
                  )}
                  {untouched.length ? (
                    <div className="cab-todo">
                      <button type="button" className="cab-more" aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
                        <ChevronDown className={showAll ? 'up' : ''} aria-hidden="true" /> Reliques à découvrir ({untouched.length})
                      </button>
                      {showAll ? (
                        <ul>
                          {untouched.map((m) => (
                            <li key={m.id}>
                              <button type="button" onClick={() => test(m)}>
                                <Lock aria-hidden="true" /> {m.name}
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
                  <p className="cab-empty">Le rang d’un muscle, c’est la moyenne de tes 2 meilleurs exercices pour ce muscle.</p>
                  <div className="cab-shelves">
                    {[...MUSCLES]
                      .sort((a, b) => mus[b].value - mus[a].value)
                      .map((m, i) => (
                        <Bust key={m} m={m} rank={mus[m].rank} on={mus[m].top.length > 0} top={mus[m].top.map((t) => t.move.name).join(' · ')} i={i} />
                      ))}
                  </div>
                </>
              )}
            </div>
            <div className="cab-feet" aria-hidden="true">
              <i />
              <i />
            </div>
          </section>
        </div>
      </div>
    </Stage>
  );
}

/** Écran horizontal assez large : colonne à gauche, vitrine à droite. */
function useWide() {
  const q = '(orientation: landscape) and (min-width: 820px)';
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && !!window.matchMedia?.(q).matches);
  useEffect(() => {
    const mq = window.matchMedia?.(q);
    if (!mq) return;
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return wide;
}
