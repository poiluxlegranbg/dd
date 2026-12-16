import type { CSSProperties } from 'react';
import { MODULES, WHEEL_ORDER } from '../lib/modules';
import type { DaySegment } from '../lib/data';
import type { Route } from '../lib/modules';

// Roue du jour : un pétale par domaine quotidien, sa longueur = part de l'objectif atteinte.
const R_IN = 54;
const R_OUT = 138;
const R_LABEL = 160;
const GAP = 0.06; // radians entre les pétales

function wedge(r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)}A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)}Z`;
}

export function DayWheel({ segments, score, onPick }: { segments: DaySegment[]; score: number; onPick: (r: Route) => void }) {
  const n = WHEEL_ORDER.length;
  const step = (2 * Math.PI) / n;
  return (
    <svg className="wheel" viewBox="-215 -200 430 400" role="img" aria-label={`Équilibre du jour : ${Math.round(score * 100)} %`}>
      {WHEEL_ORDER.map((id, i) => {
        const seg = segments.find((s) => s.id === id);
        const m = MODULES[id];
        const ratio = seg?.ratio ?? 0;
        const a0 = -Math.PI / 2 - step / 2 + i * step + GAP / 2;
        const a1 = a0 + step - GAP;
        const r1 = R_IN + (R_OUT - R_IN) * ratio;
        const mid = (a0 + a1) / 2;
        const lx = R_LABEL * Math.cos(mid);
        const ly = R_LABEL * Math.sin(mid);
        const anchor = Math.abs(lx) < 30 ? 'middle' : lx > 0 ? 'start' : 'end';
        const dy = ly < -100 ? -10 : ly > 100 ? 18 : 4;
        return (
          <g
            key={id}
            className="petal"
            style={{ color: m.color, '--d': i } as CSSProperties}
            role="link"
            tabIndex={0}
            aria-label={`${m.label} : ${Math.round(ratio * 100)} %, ${seg?.detail ?? ''}`}
            onClick={() => onPick(m.route)}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(m.route))}
          >
            <path d={wedge(R_IN, R_OUT, a0, a1)} className="petal-track" />
            {ratio > 0 ? <path d={wedge(R_IN, Math.max(r1, R_IN + 3), a0, a1)} className="petal-fill" /> : null}
            <text x={lx} y={ly + dy} textAnchor={anchor} className="petal-label">
              <tspan className="petal-name">{m.short}</tspan>
              <tspan x={lx} dy="21" className="petal-pct">
                {Math.round(ratio * 100)} %
              </tspan>
            </text>
          </g>
        );
      })}
      <circle r={R_IN - 8} className="wheel-core" />
      <text y="6" textAnchor="middle" className="wheel-score">
        {Math.round(score * 100)}
        <tspan className="wheel-unit">%</tspan>
      </text>
      <text y="30" textAnchor="middle" className="wheel-sub">
        du jour
      </text>
    </svg>
  );
}
