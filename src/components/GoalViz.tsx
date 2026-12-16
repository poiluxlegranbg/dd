// Objectifs : un parcours avec repères et drapeau d'arrivée, un marqueur qui avance à chaque pas.
import { useState, type CSSProperties } from 'react';
import { CalendarClock, Flag, Trophy } from 'lucide-react';
import { Confetti, useLive, useTween } from './Fun';
import { goalProgress, todayKey } from '../lib/data';
import { diffDays, shortDate } from '../lib/date';
import { num } from '../lib/format';
import { goalStyle } from '../lib/icons';
import type { Goal } from '../lib/types';

export function goalStep(g: Goal): number {
  const t = g.target;
  if (t <= 30) return 1;
  if (t <= 300) return 5;
  if (t <= 3000) return 50;
  return 100;
}

export function bumpGoal(list: Goal[], id: string, delta: number): Goal[] {
  return list.map((g) => {
    if (g.id !== id) return g;
    const current = Math.max(0, Math.round((g.current + delta) * 100) / 100);
    return { ...g, current, doneAt: current >= g.target ? g.doneAt || todayKey() : undefined };
  });
}

/** Parcours de l'objectif : la jauge avance jusqu'au drapeau, les repères 25 / 50 / 75 % s'allument. */
export function GoalTrail({ ratio, color, done, label }: { ratio: number; color: string; done?: boolean; label: string }) {
  const live = useLive();
  const v = Math.max(0, Math.min(1, ratio || 0));
  const r = live ? v : 0;
  const shown = useTween(Math.round(r * 100), 900);
  return (
    <div
      className={`trail${done ? ' done' : ''}`}
      style={{ '--gc': color, '--r': r } as CSSProperties}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-label={label}
    >
      <span className="tr-road">
        <span className="tr-fill" />
        {[0.25, 0.5, 0.75].map((m) => (
          <i key={m} className={`tr-mile${r >= m ? ' on' : ''}`} style={{ left: `${m * 100}%` }} />
        ))}
        <span className="tr-mark" aria-hidden="true">
          {Math.round(shown)} %
        </span>
      </span>
      <span className="tr-flag" aria-hidden="true">
        {done ? <Trophy strokeWidth={2.4} /> : <Flag strokeWidth={2.4} />}
      </span>
    </div>
  );
}

/** Échéance en jours : « J-12 », « aujourd'hui », « en retard ». */
export function Deadline({ date, done }: { date?: string; done?: boolean }) {
  if (!date) return null;
  const left = diffDays(todayKey(), date);
  const cls = done ? '' : left < 0 ? ' late' : left <= 7 ? ' soon' : '';
  const text = done ? shortDate(date) : left < 0 ? 'en retard' : left === 0 ? "aujourd'hui" : `J-${left}`;
  return (
    <span className={`dl-chip${cls}`} title={`Échéance : ${shortDate(date)}`}>
      <CalendarClock aria-hidden="true" />
      {text}
    </span>
  );
}

/** Une ligne d'objectif du widget : icône de catégorie, parcours, bouton + avec bulle qui s'envole. */
export function GoalRow({ g, onBump, cheer }: { g: Goal; onBump: (delta: number) => void; cheer?: number }) {
  const st = goalStyle(g.category);
  const Icon = st.icon;
  const step = goalStep(g);
  const [hits, setHits] = useState(0);
  const done = !!g.doneAt;
  return (
    <li className={`gl-row${done ? ' done' : ''}`} style={{ '--gc': st.color } as CSSProperties}>
      <div className="gr-top">
        <span className="gr-ico" aria-hidden="true">
          <Icon strokeWidth={2.3} />
        </span>
        <span className="gr-txt">
          <b>{g.title}</b>
          <small>
            <span className="gr-val">
              {num(g.current)} / {num(g.target)} {g.unit}
            </span>
            <Deadline date={g.deadline} done={done} />
          </small>
        </span>
        {done ? (
          <span className="gr-won">
            <Trophy aria-hidden="true" /> Atteint
          </span>
        ) : (
          <button
            type="button"
            className="gr-plus"
            aria-label={`Ajouter ${num(step)} ${g.unit} à ${g.title}`}
            onClick={() => {
              setHits((n) => n + 1);
              onBump(step);
            }}
          >
            +{num(step)}
            {hits ? (
              <span className="gr-float" key={hits} aria-hidden="true">
                +{num(step)} {g.unit}
              </span>
            ) : null}
          </button>
        )}
        {cheer ? (
          <span className="gr-cheer" key={cheer}>
            <Confetti n={22} spread={1.3} />
          </span>
        ) : null}
      </div>
      <GoalTrail ratio={goalProgress(g)} color={st.color} done={done} label={`${g.title} : ${num(g.current)} sur ${num(g.target)} ${g.unit}`} />
    </li>
  );
}
