// Grande goutte d'eau qui se remplit selon l'objectif du jour, avec vagues animées.
import { useId } from 'react';
import { liters } from '../lib/format';

const DROP = 'M60 4 C52 20 14 58 14 96 A46 46 0 0 0 106 96 C106 58 68 20 60 4 Z';
const TOP = 4;
const BOTTOM = 142;
// deux périodes de vague (largeur 120 chacune) pour un défilement continu
const WAVE = 'M0 0 Q15 -6 30 0 T60 0 T90 0 T120 0 T150 0 T180 0 T210 0 T240 0 V160 H0 Z';

export function WaterDrop({ total, goal, size = 170 }: { total: number; goal: number; size?: number }) {
  const id = useId().replace(/:/g, '');
  const ratio = Math.max(0, total / Math.max(1, goal));
  const fill = Math.min(ratio, 1);
  // niveau : vide = sous la goutte, plein = un peu au-dessus de la pointe
  const level = BOTTOM - fill * (BOTTOM - TOP + 6) + (fill === 0 ? 8 : 0);
  const pct = Math.round(ratio * 100);
  const levelStyle = { transform: `translateY(${level}px)` };
  return (
    <svg
      className={`drop${ratio >= 1 ? ' full' : ''}`}
      viewBox="0 0 120 146"
      width={(size * 120) / 146}
      height={size}
      role="img"
      aria-label={`Hydratation : ${liters(total)} bus sur ${liters(goal)}, ${pct} %`}
    >
      <defs>
        <clipPath id={`dc-${id}`}>
          <path d={DROP} />
        </clipPath>
        <clipPath id={`wc-${id}`}>
          <rect className="drop-level" x="0" y="0" width="120" height="160" style={levelStyle} />
        </clipPath>
        <linearGradient id={`wg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--drop-hi)" />
          <stop offset="1" stopColor="var(--drop-lo)" />
        </linearGradient>
        <radialGradient id={`gl-${id}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>

      <path d={DROP} className="drop-glass" />
      <g clipPath={`url(#dc-${id})`}>
        <g className="drop-level" style={levelStyle}>
          <path d={WAVE} className="drop-wave back" fill={`url(#wg-${id})`} />
          <path d={WAVE} className="drop-wave front" fill={`url(#wg-${id})`} />
        </g>
        {fill > 0.08 ? (
          <g className="drop-bubbles" aria-hidden="true">
            <circle cx="40" cy="132" r="2.2" />
            <circle cx="66" cy="136" r="1.6" />
            <circle cx="82" cy="130" r="2.6" />
            <circle cx="54" cy="138" r="1.3" />
          </g>
        ) : null}
        <path d={DROP} fill={`url(#gl-${id})`} />
      </g>
      <path d={DROP} className="drop-rim" />
      <path d="M34 78 C34 66 40 54 46 46" className="drop-shine" />

      <g className="drop-text" textAnchor="middle">
        <text x="60" y="98" className="drop-big">
          {liters(total)}
        </text>
        <text x="60" y="114" className="drop-sub">
          {pct} %
        </text>
      </g>
      <g className="drop-text on-water" textAnchor="middle" clipPath={`url(#wc-${id})`} aria-hidden="true">
        <text x="60" y="98" className="drop-big">
          {liters(total)}
        </text>
        <text x="60" y="114" className="drop-sub">
          {pct} %
        </text>
      </g>
    </svg>
  );
}

/** Icône de gourde (même style que les icônes Lucide). */
export function BottleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9.5" y="1.8" width="5" height="3" rx="1" />
      <path d="M9.2 4.8h5.6v2.4c1.9.8 3.2 2.5 3.2 4.6v7.7a2.7 2.7 0 0 1-2.7 2.7H8.7A2.7 2.7 0 0 1 6 19.5v-7.7c0-2.1 1.3-3.8 3.2-4.6z" />
      <path d="M6 13.5c2 .9 4 .9 6 0s4-.9 6 0" />
    </svg>
  );
}

/** Icône de verre. */
export function GlassIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 3h14l-1.7 16.3a2 2 0 0 1-2 1.7H8.7a2 2 0 0 1-2-1.7z" />
      <path d="M6 10c2 1 4 1 6 0s4-1 6 0" />
    </svg>
  );
}
