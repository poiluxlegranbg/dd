import type { CSSProperties, ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../app-context';
import { addDays, longDate, relativeDay } from '../lib/date';
import { MODULES } from '../lib/modules';
import type { ModuleId } from '../lib/types';
import { Chip } from './ui';

export function DateNav({ compact }: { compact?: boolean }) {
  const { date, setDate, today } = useApp();
  const isToday = date === today;
  return (
    <div className={compact ? 'datenav compact' : 'datenav'}>
      <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, -1))} aria-label="Jour précédent">
        <ChevronLeft />
      </button>
      <div className="datenav-label">
        <b>{relativeDay(date, today)}</b>
        {isToday || date === addDays(today, -1) ? <span>{longDate(date)}</span> : null}
      </div>
      <button type="button" className="icon-btn" onClick={() => setDate(addDays(date, 1))} aria-label="Jour suivant" disabled={date >= today}>
        <ChevronRight />
      </button>
      {!isToday ? (
        <button type="button" className="btn ghost small" onClick={() => setDate(today)}>
          Aujourd'hui
        </button>
      ) : null}
    </div>
  );
}

export function PageHead({ id, title, sub, children, dated }: { id?: ModuleId; title?: string; sub?: ReactNode; children?: ReactNode; dated?: boolean }) {
  const m = id ? MODULES[id] : null;
  return (
    <header className="page-head" style={m ? ({ '--mc': m.color } as CSSProperties) : undefined}>
      <div className="page-title">
        {m ? <Chip icon={m.icon} color={m.color} size="lg" /> : null}
        <div>
          <h1>{title || m?.label}</h1>
          {sub ? <p className="muted">{sub}</p> : null}
        </div>
      </div>
      <div className="page-actions">
        {dated ? <DateNav /> : null}
        {children}
      </div>
    </header>
  );
}

export function Kpis({ items }: { items: { label: string; value: ReactNode; note?: ReactNode }[] }) {
  return (
    <dl className="kpis">
      {items.map((k) => (
        <div key={k.label} className="kpi">
          <dt>{k.label}</dt>
          <dd>
            <b>{k.value}</b>
            {k.note ? <small>{k.note}</small> : null}
          </dd>
        </div>
      ))}
    </dl>
  );
}
