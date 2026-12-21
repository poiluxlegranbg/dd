// Test de niveau : on indique ce qu'on sait déjà faire, et l'appli place directement au bon rang
// (sans devoir refaire tous les défis depuis le rang E).
import { useState, type CSSProperties } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { useApp } from '../app-context';
import { Athlete } from './Athlete';
import { Counter, RankBadge, secText } from './GymBits';
import { Sheet } from './ui';
import { useDocs } from '../lib/data';
import { CH_REPS, getBW, goalText, isBWKnown, ladder, perfRank, RANK_INFO, rankIndex, RANKS, type Move } from '../lib/gym';
import { gymDoc, setPlacement } from '../lib/progress';

const kg = (n: number) => String(n).replace('.', ',');

export function PlacementSheet({ move, onClose }: { move: Move; onClose: () => void }) {
  const { toast } = useApp();
  const docs = useDocs();
  const cur = gymDoc(docs).placement?.[move.id];
  const l = ladder(move);
  const weighted = !!move.std;
  const timed = !!move.time;
  // paliers : le défi le plus dur déjà réussi (-1 = aucun)
  const [hit, setHit] = useState(cur?.rank ? rankIndex(cur.rank) - 1 : -1);
  const [weight, setWeight] = useState(cur?.weight ?? l[2].kg ?? 10);
  const [reps, setReps] = useState(cur?.reps ?? CH_REPS);
  const [secs, setSecs] = useState(cur?.secs ?? 30);
  const rank = weighted ? perfRank(move, weight, timed ? 0 : reps, timed ? secs : 0) : RANKS[Math.min(RANKS.length - 1, hit + 1)];
  const st = l[rankIndex(rank)];
  const save = () => {
    if (weighted) setPlacement(move.id, timed ? { weight, secs } : { weight, reps });
    else setPlacement(move.id, hit < 0 ? null : { rank });
    toast(`${move.name} : rang ${rank}`);
    onClose();
  };
  const reset = () => {
    setPlacement(move.id, null);
    toast('Test de niveau effacé');
    onClose();
  };
  const hand = move.perHand ? ' par main' : '';
  return (
    <Sheet
      title={`Test de niveau · ${move.name}`}
      onClose={onClose}
      footer={
        <>
          {cur ? (
            <button type="button" className="btn ghost" onClick={reset}>
              <RotateCcw /> Effacer
            </button>
          ) : null}
          <button type="button" className="btn primary" onClick={save}>
            <Check strokeWidth={3} /> Me placer au rang {rank}
          </button>
        </>
      }
    >
      <div className="pl">
        <div className="pl-hero" style={{ '--rk': RANK_INFO[rank].color } as CSSProperties}>
          <span className="pl-fig" key={st.anim}>
            <Athlete anim={st.anim} muscles={move.muscles} tempo={move.tempo} size={170} />
          </span>
          <div>
            <RankBadge rank={rank} size="xl" label />
            <p className="pl-res" key={rank}>
              {weighted ? `Tu démarres au rang ${rank}.` : hit < 0 ? 'Tu démarres au début.' : `Tu démarres au rang ${rank} : ${st.name.toLowerCase()}.`}
            </p>
          </div>
        </div>
        {weighted ? (
          <>
            <p className="pl-q">Ta meilleure série récente, bien exécutée :</p>
            <div className="xs-params">
              <Counter
                label={move.perHand ? 'Poids par main' : 'Poids'}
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
              {timed ? (
                <Counter label="Tenu pendant" value={secs} onChange={setSecs} min={5} max={300} step={5} format={secText} big />
              ) : (
                <Counter label="Répétitions" value={reps} onChange={setReps} min={1} max={30} big />
              )}
            </div>
            <p className="pl-note">
              {timed ? `${kg(weight)} kg${hand} pendant ${secText(secs)}` : `${reps} × ${kg(weight)} kg${hand}`} → rang {rank} · {RANK_INFO[rank].label}.{' '}
              {isBWKnown() ? `Calculé pour ton poids de ${kg(getBW())} kg.` : `Calculé pour 75 kg : note ton poids pour un rang plus juste.`}
            </p>
          </>
        ) : (
          <>
            <p className="pl-q">Quel est le défi le plus dur que tu réussis déjà ?</p>
            <ul className="pl-list" role="radiogroup" aria-label="Défi le plus dur déjà réussi">
              <li>
                <button type="button" role="radio" aria-checked={hit < 0} className={hit < 0 ? 'on' : ''} onClick={() => setHit(-1)}>
                  <span className="pl-dot" />
                  <span className="pl-t">
                    <b>Aucun pour l’instant</b>
                    <small>Je commence au rang E</small>
                  </span>
                </button>
              </li>
              {l.map((s, i) => (
                <li key={s.rank} style={{ '--rk': RANK_INFO[s.rank].color } as CSSProperties}>
                  <button type="button" role="radio" aria-checked={hit === i} className={hit === i ? 'on' : ''} onClick={() => setHit(i)}>
                    <RankBadge rank={s.rank} size="sm" />
                    <span className="pl-t">
                      <b>{s.name}</b>
                      <small>{goalText(s)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Sheet>
  );
}
