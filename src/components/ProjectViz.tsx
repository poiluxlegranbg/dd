// Projets : anneau d'avancement, une brique par tâche, prochaine tâche à cocher avec une coche animée.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { useLive, useTween } from './Fun';
import type { Project, Task } from '../lib/types';

const P_COLORS = ['var(--c-projects)', 'var(--c-water)', 'var(--c-sport)', 'var(--c-sleep)', 'var(--c-money)', 'var(--c-habits)', 'var(--c-goals)'];

/** Couleur propre à chaque projet : selon son rang dans la liste, pour que deux projets voisins ne se ressemblent pas. */
export function projectColor(p: Project, all: Project[]): string {
  let i = all.findIndex((x) => x.id === p.id);
  if (i < 0) {
    i = 0;
    for (const ch of p.id) i = (i * 31 + ch.charCodeAt(0)) >>> 0;
  }
  return P_COLORS[i % P_COLORS.length];
}

/** Anneau d'avancement avec le pourcentage au centre. */
export function ProjectRing({ ratio, color, size = 54, stroke = 7, children }: { ratio: number; color: string; size?: number; stroke?: number; children?: ReactNode }) {
  const live = useLive();
  const gid = useId().replace(/:/g, '');
  const v = live ? Math.max(0, Math.min(1, ratio || 0)) : 0;
  const shown = useTween(Math.round(v * 100), 900);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className={`pring${ratio >= 1 ? ' full' : ''}`} style={{ width: size, height: size, '--pc': color } as CSSProperties} aria-hidden="true">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${color} 55%, #fff)` }} />
            <stop offset="1" style={{ stopColor: color }} />
          </linearGradient>
        </defs>
        <circle className="pr-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
        <circle
          className="pr-arc"
          cx={size / 2}
          cy={size / 2}
          r={r}
          strokeWidth={stroke}
          stroke={`url(#${gid})`}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="pr-in">{children ?? <b>{Math.round(shown)}<small>%</small></b>}</span>
    </span>
  );
}

/** Une brique par tâche : pleine quand elle est faite, la prochaine clignote doucement. */
export function TaskBlocks({ tasks, max = 16 }: { tasks: Task[]; max?: number }) {
  const ordered = [...tasks.filter((t) => t.done), ...tasks.filter((t) => !t.done)];
  const done = tasks.filter((t) => t.done).length;
  const shown = ordered.slice(0, max);
  return (
    <ol className="blocks" aria-hidden="true">
      {shown.map((t, i) => (
        <li key={t.id} className={t.done ? 'on' : i === done ? 'next' : ''} style={{ '--i': i } as CSSProperties}>
          {t.done ? <Check strokeWidth={3.5} /> : null}
        </li>
      ))}
      {ordered.length > max ? <li className="more">+{ordered.length - max}</li> : null}
    </ol>
  );
}

/** Prochaine tâche : un appui coche la case (la coche se dessine), barre le texte, puis passe à la suivante. */
export function NextTask({ task, onDone, color }: { task: Task; onDone: () => void; color: string }) {
  const [going, setGoing] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`ntask${going ? ' going' : ''}`}
      style={{ '--pc': color } as CSSProperties}
      aria-label={`Terminer la tâche : ${task.text}`}
      disabled={going}
      onClick={() => {
        setGoing(true);
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        timer.current = window.setTimeout(onDone, reduce ? 0 : 650);
      }}
    >
      <span className="nt-box" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M5.5 12.5l4.2 4.2L18.5 7.8" pathLength={1} />
        </svg>
      </span>
      <span className="nt-text">{task.text}</span>
      <span className="nt-tag" aria-hidden="true">
        à faire
      </span>
    </button>
  );
}
