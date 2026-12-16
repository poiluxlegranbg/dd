import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Minus, Plus, X } from 'lucide-react';

/* ---------- Pastille d'icône colorée ---------- */
export function Chip({ icon: Icon, color, size = 'md' }: { icon: LucideIcon | (() => JSX.Element); color: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={`chip chip-${size}`} style={{ '--mc': color } as CSSProperties} aria-hidden="true">
      <Icon strokeWidth={2.2} />
    </span>
  );
}

/* ---------- Barre de progression ---------- */
export function Progress({ value, color, label, thin }: { value: number; color: string; label?: string; thin?: boolean }) {
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div
      className={thin ? 'progress thin' : 'progress'}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-label={label}
      style={{ '--mc': color } as CSSProperties}
    >
      <span style={{ width: `${v * 100}%` }} />
    </div>
  );
}

/* ---------- Anneau ---------- */
export function Ring({ value, color, size = 96, stroke = 10, children }: { value: number; color: string; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="ring" style={{ width: size, height: size, '--mc': color } as CSSProperties}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${c * v} ${c}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring-arc"
        />
      </svg>
      <div className="ring-in">{children}</div>
    </div>
  );
}

/* ---------- Histogramme simple (une série) ---------- */
export type BarDatum = { key: string; label: string; value: number; tip: string; current?: boolean };

export function Bars({ data, color, goal, goalLabel, height = 120, max }: { data: BarDatum[]; color: string; goal?: number; goalLabel?: string; height?: number; max?: number }) {
  const top = Math.max(max ?? 0, goal ? goal * 1.15 : 0, ...data.map((d) => d.value), 1);
  const cls = ['bars', data.length > 10 ? 'dense' : '', data.length > 16 ? 'sparse-x' : ''].join(' ').trim();
  return (
    <div className={cls} style={{ '--mc': color, '--h': `${height}px` } as CSSProperties}>
      <div className="bars-plot">
        {goal ? (
          <div className="bars-goal" style={{ bottom: `${(goal / top) * 100}%` }}>
            <span>{goalLabel || 'objectif'}</span>
          </div>
        ) : null}
        {data.map((d) => (
          <div key={d.key} className={d.current ? 'bar cur' : 'bar'} tabIndex={0} aria-label={d.tip} data-tip={d.tip}>
            <span style={{ height: d.value > 0 ? `max(3px, ${(d.value / top) * 100}%)` : 0 }} />
          </div>
        ))}
      </div>
      <div className="bars-x" aria-hidden="true">
        {data.map((d) => (
          <span key={d.key} className={d.current ? 'cur' : undefined}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Compteur +/- ---------- */
export function Stepper({ value, onChange, min = 0, max = 99, label, unit }: { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string; unit?: string }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" className="icon-btn" onClick={() => onChange(Math.max(min, value - 1))} aria-label={`${label} : moins`} disabled={value <= min}>
        <Minus />
      </button>
      <output aria-live="polite">
        <b>{value}</b>
        {unit ? <small> {unit}</small> : null}
      </output>
      <button type="button" className="icon-btn" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`${label} : plus`} disabled={value >= max}>
        <Plus />
      </button>
    </div>
  );
}

/* ---------- Choix segmenté ---------- */
export function Segmented<T extends string | number>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={String(o.value)} role="radio" aria-checked={o.value === value} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Champ de formulaire ---------- */
export function Field({ label, children, hint }: { label: string; children: (id: string) => ReactNode; hint?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children(id)}
      {hint ? <small className="hint">{hint}</small> : null}
    </div>
  );
}

/* ---------- Feuille (modale) ---------- */
export function Sheet({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const first = el?.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea, button:not(.sheet-close)');
    (first || el)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('locked');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('locked');
      prev?.focus?.();
    };
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} tabIndex={-1}>
        <header className="sheet-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Fermer">
            <X />
          </button>
        </header>
        <div className="sheet-body">{children}</div>
        {footer ? <footer className="sheet-foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

/* ---------- État vide ---------- */
export function Empty({ icon: Icon, color, title, text, action }: { icon: LucideIcon; color: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty" style={{ '--mc': color } as CSSProperties}>
      <span className="empty-ico" aria-hidden="true">
        <Icon />
      </span>
      <p className="empty-title">{title}</p>
      {text ? <p className="empty-text">{text}</p> : null}
      {action}
    </div>
  );
}
