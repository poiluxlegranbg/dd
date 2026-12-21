// Montée de rang, version « feu et or » : braises, rayons de lumière, l'ancienne lettre se brise,
// la nouvelle arrive en force dans les flammes, puis la carte de ce qui est débloqué se retourne.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Flame, Sparkles } from 'lucide-react';
import { Athlete } from './Athlete';
import { Body } from './Body';
import { RANK_INFO } from '../lib/gym';
import type { MuscleId, Rank } from '../lib/types';

export interface RankUpItem {
  kind: 'move' | 'muscle' | 'athlete';
  from: Rank;
  to: Rank;
  title: string;
  sub: string;
  anim?: string;
  muscles?: MuscleId[];
  tempo?: number;
  list?: { title: string; from: Rank; to: Rank }[]; // plusieurs muscles d'un coup
}

/** Petite fanfare montante (Web Audio). */
function fanfare() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const c = new AC();
    [523, 659, 784, 1047, 1319].forEach((f, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = i === 4 ? 'triangle' : 'sine';
      o.frequency.value = f;
      const t = c.currentTime + 0.55 + i * 0.09;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (i === 4 ? 0.9 : 0.25));
      o.connect(g).connect(c.destination);
      o.start(t);
      o.stop(t + 1);
    });
    window.setTimeout(() => c.close().catch(() => undefined), 2500);
    navigator.vibrate?.([60, 40, 60, 40, 160]);
  } catch {
    /* pas de son */
  }
}

const EMBERS = Array.from({ length: 26 }, (_, i) => ({
  x: (i * 37) % 100,
  d: 2.4 + ((i * 7) % 10) / 4,
  t: ((i * 13) % 20) / 10,
  s: 3 + ((i * 5) % 6),
}));

export function RankUp({ items, onDone }: { items: RankUpItem[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [stage, setStage] = useState(0); // 0 : ancienne lettre, 1 : éclat, 2 : nouvelle lettre, 3 : carte
  const btn = useRef<HTMLButtonElement>(null);
  const it = items[i];
  useEffect(() => {
    setStage(0);
    fanfare();
    const t1 = window.setTimeout(() => setStage(1), 700);
    const t2 = window.setTimeout(() => setStage(2), 1050);
    const t3 = window.setTimeout(() => setStage(3), 2100);
    return () => [t1, t2, t3].forEach((t) => window.clearTimeout(t));
  }, [i]);
  useEffect(() => {
    if (stage === 3) btn.current?.focus();
  }, [stage]);
  if (!it) return null;
  const color = RANK_INFO[it.to].color;
  const next = () => (i + 1 < items.length ? setI(i + 1) : onDone());
  const kindText = it.kind === 'move' ? 'Exercice' : it.kind === 'muscle' ? 'Muscle' : 'Athlète';
  return (
    <div className={`ru st${stage}`} style={{ '--rk': color } as CSSProperties} role="dialog" aria-label={`Rang ${it.to} : ${it.title}`}>
      <div className="ru-bg" aria-hidden="true">
        <span className="ru-rays" />
        <span className="ru-glow" />
        {EMBERS.map((e, k) => (
          <i key={k} className="ru-ember" style={{ left: `${e.x}%`, animationDuration: `${e.d}s`, animationDelay: `${e.t}s`, width: e.s, height: e.s } as CSSProperties} />
        ))}
      </div>
      <p className="ru-eyebrow">
        <Flame aria-hidden="true" /> Rang supérieur · {kindText}
        {items.length > 1 ? ` · ${i + 1}/${items.length}` : ''}
      </p>
      <div className="ru-medal" aria-hidden="true">
        {stage < 2 ? (
          <span className="ru-old" key={'o' + i}>
            <span className="ru-half l">{it.from}</span>
            <span className="ru-half r">{it.from}</span>
          </span>
        ) : (
          <span className="ru-new" key={'n' + i}>
            <span className="ru-flames">
              <i />
              <i />
              <i />
            </span>
            <b>{it.to}</b>
          </span>
        )}
        {stage === 1 ? <span className="ru-burst" /> : null}
      </div>
      <h2 className="ru-title" aria-live="polite">
        {stage >= 2 ? (
          <>
            Rang {it.to} <span>· {RANK_INFO[it.to].label}</span>
          </>
        ) : (
          ' '
        )}
      </h2>
      <p className="ru-name">{it.title}</p>
      <div className={`ru-card${stage >= 3 ? ' show' : ''}`}>
        {it.kind === 'move' && it.anim ? (
          <span className="ru-fig">
            <Athlete anim={it.anim} muscles={it.muscles} tempo={it.tempo} size={170} />
          </span>
        ) : it.muscles ? (
          <span className="ru-fig">
            <Body muscles={it.muscles} state="done" view="both" size={120} />
          </span>
        ) : (
          <span className="ru-fig">
            <Athlete anim="win" size={150} />
          </span>
        )}
        {it.list && it.list.length > 1 ? (
          <ul className="ru-list">
            {it.list.map((l) => (
              <li key={l.title}>
                <span>{l.title}</span>
                <b className="ru-from">{l.from}</b>
                <span aria-hidden="true">→</span>
                <b className="ru-to" style={{ color: RANK_INFO[l.to].color }}>
                  {l.to}
                </b>
              </li>
            ))}
          </ul>
        ) : null}
        <p>
          <Sparkles aria-hidden="true" /> {it.sub}
        </p>
      </div>
      {items.length > 1 && i + 1 < items.length ? (
        <button type="button" className="ru-skip" onClick={onDone}>
          Tout passer
        </button>
      ) : null}
      <button type="button" ref={btn} className="btn ru-go" onClick={next}>
        {i + 1 < items.length ? 'Suivant' : 'Voir mon récap'}
      </button>
    </div>
  );
}
