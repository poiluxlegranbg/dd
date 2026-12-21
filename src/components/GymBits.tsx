// Petites pièces de l'univers musculation : badge de rang, icônes de matériel, compteurs,
// calendrier du mois et coque plein écran.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Minus, PersonStanding, Plus } from 'lucide-react';
import { RANK_INFO } from '../lib/gym';
import { addMonths, daysInMonth, DOW_LETTERS, fromKey, monthLabel, todayKey, weekday } from '../lib/date';
import type { EquipmentId, Rank } from '../lib/types';

/* ---------- Badge de rang ---------- */
export function RankBadge({ rank, size = 'md', label }: { rank: Rank; size?: 'sm' | 'md' | 'lg' | 'xl'; label?: boolean }) {
  const info = RANK_INFO[rank];
  return (
    <span className={`rk rk-${size} rk-${rank}`} style={{ '--rk': info.color } as CSSProperties} title={`Rang ${rank} · ${info.label}`}>
      <b>{rank}</b>
      {label ? <span>{info.label}</span> : null}
    </span>
  );
}

/* ---------- Icônes de matériel ---------- */
export function EquipIcon({ id }: { id: EquipmentId }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (id) {
    case 'body':
      return <PersonStanding aria-hidden="true" />;
    case 'dumbbell':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <path d="M8 12h8" />
          <rect x="3.5" y="7" width="4" height="10" rx="1.4" />
          <rect x="16.5" y="7" width="4" height="10" rx="1.4" />
          <path d="M2 10v4M22 10v4" />
        </svg>
      );
    case 'barbell':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <path d="M1 12h22" />
          <rect x="4" y="5" width="3" height="14" rx="1" />
          <rect x="17" y="5" width="3" height="14" rx="1" />
          <rect x="7.5" y="8" width="1.6" height="8" rx="0.6" />
          <rect x="14.9" y="8" width="1.6" height="8" rx="0.6" />
        </svg>
      );
    case 'kettlebell':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <path d="M8.5 9.5V8a3.5 3.5 0 0 1 7 0v1.5" />
          <path d="M6.5 14.5a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0" />
          <path d="M8 21h8" />
        </svg>
      );
    case 'pullup':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <path d="M2 5h20M5 5v16M19 5v16" />
          <path d="M10 5v4M14 5v4M12 11.5v5M10 21l2-4.5 2 4.5" />
          <circle cx="12" cy="10.5" r="1.4" />
        </svg>
      );
    case 'bench':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <rect x="2" y="9" width="20" height="4" rx="1.6" />
          <path d="M5 13v7M19 13v7M9 13v3M15 13v3" />
        </svg>
      );
    case 'dip':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <path d="M3 8h9M12 13h9" />
          <path d="M5 8v13M10 8v13M14 13v8M19 13v8" />
        </svg>
      );
    case 'band':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <path d="M4 7c3-3 5 3 8 0s5 3 8 0" />
          <path d="M4 17c3-3 5 3 8 0s5 3 8 0" />
          <path d="M4 7v10M20 7v10" />
        </svg>
      );
    case 'vest':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" {...p}>
          <path d="M8 3l-4 3v14h7V9M16 3l4 3v14h-7V9" />
          <path d="M8 3c1 2 2.5 3 4 3s3-1 4-3" />
          <path d="M6 14h3M15 14h3" />
        </svg>
      );
    default:
      return null;
  }
}

/* ---------- Compteur − / + ---------- */
export function Counter({
  label,
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  unit,
  format,
  big,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number | ((v: number, dir: 1 | -1) => number);
  unit?: string;
  format?: (v: number) => string;
  big?: boolean;
}) {
  const st = (dir: 1 | -1) => (typeof step === 'function' ? step(value, dir) : step);
  const set = (dir: 1 | -1) => {
    const n = Math.round((value + dir * st(dir)) * 100) / 100;
    onChange(Math.max(min, Math.min(max, n)));
  };
  return (
    <div className={`ctr${big ? ' big' : ''}`} role="group" aria-label={label}>
      <span className="sp-label">{label}</span>
      <div className="sp-row">
        <button type="button" className="sp-btn" aria-label={`Moins (${label})`} disabled={value <= min} onClick={() => set(-1)}>
          <Minus strokeWidth={3} />
        </button>
        <output className="sp-val" aria-live="polite" key={value}>
          {format ? format(value) : String(value).replace('.', ',')}
          {unit ? <small>{unit}</small> : null}
        </output>
        <button type="button" className="sp-btn" aria-label={`Plus (${label})`} disabled={value >= max} onClick={() => set(1)}>
          <Plus strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}

/** Durée lisible : 45 s, 1 min 30, 2 min. */
export function secText(s: number): string {
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  const r = s % 60;
  return r ? `${m} min ${String(r).padStart(2, '0')}` : `${m} min`;
}
/** Chrono : 1:05 */
export function clock(s: number): string {
  const v = Math.max(0, Math.ceil(s));
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
}

/* ---------- Calendrier du mois ---------- */
export function MonthGrid({
  month,
  onMonth,
  cell,
  onPick,
  label,
}: {
  month: string;
  onMonth: (m: string) => void;
  cell: (date: string) => { on?: boolean; cls?: string; content?: ReactNode; title?: string };
  onPick: (date: string) => void;
  label: string;
}) {
  const first = `${month}-01`;
  const lead = weekday(first);
  const n = daysInMonth(month);
  const today = todayKey();
  const days: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  return (
    <div className="mgrid" role="group" aria-label={label}>
      <div className="mg-nav">
        <button type="button" className="icon-btn" aria-label="Mois précédent" onClick={() => onMonth(addMonths(month, -1))}>
          <ChevronLeft />
        </button>
        <b>{monthLabel(month)}</b>
        <button type="button" className="icon-btn" aria-label="Mois suivant" onClick={() => onMonth(addMonths(month, 1))}>
          <ChevronRight />
        </button>
      </div>
      <div className="mg-days">
        {DOW_LETTERS.map((d, i) => (
          <span key={i} className="mg-dow" aria-hidden="true">
            {d}
          </span>
        ))}
        {days.map((d, i) => {
          if (!d) return <span key={`x${i}`} />;
          const c = cell(d);
          const dn = fromKey(d).getDate();
          return (
            <button
              type="button"
              key={d}
              className={`mg-day${c.on ? ' on' : ''}${d === today ? ' today' : ''}${d < today ? ' past' : ''}${c.cls ? ' ' + c.cls : ''}`}
              aria-pressed={c.on}
              title={c.title}
              aria-label={`${fromKey(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}${c.title ? ' · ' + c.title : ''}`}
              onClick={() => onPick(d)}
            >
              <span className="mg-n">{dn}</span>
              {c.content}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Coque plein écran (atelier, séance) ---------- */
export function Stage({ label, onClose, className = '', children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // une feuille ouverte par-dessus se ferme d'abord ; seule la dernière scène réagit
      if (document.querySelector('.overlay')) return;
      const stages = document.querySelectorAll('.stage');
      if (stages[stages.length - 1] === ref.current) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('locked');
    return () => {
      document.removeEventListener('keydown', onKey);
      if (!document.querySelector('.stage')) document.body.classList.remove('locked');
      prev?.focus?.();
    };
  }, []);
  return (
    <div className={`stage ${className}`} role="dialog" aria-modal="true" aria-label={label} ref={ref} tabIndex={-1}>
      {children}
    </div>
  );
}
