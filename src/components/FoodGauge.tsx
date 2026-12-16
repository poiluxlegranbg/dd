// Jauges imagées de l'alimentation : une flamme (calories), une cuisse de poulet (protéines),
// un bonbon (glucides) et une bouteille d'huile (lipides) qui se remplissent comme la goutte d'eau.
import { useEffect, useId, useState } from 'react';

export type GaugeKind = 'kcal' | 'protein' | 'carbs' | 'fat';

type Shape = { body: string; top: number; bottom: number };
const SHAPES: Record<GaugeKind, Shape> = {
  kcal: {
    body: 'M32 3C34.5 13 45 19 48 30C51 41 48.5 53 40 57.5C35.5 60 28.5 60 24 57.5C15 53 12.5 41 17.5 31.5C19.5 27.5 23 25 24.5 20.5C27.5 24.5 27.5 28.5 29 31C30.5 22 28 12 32 3Z',
    top: 6,
    bottom: 59.5,
  },
  protein: {
    body: 'M40.5 36.5C44 31 45 22 39.5 15.5C33 8 20 8 13.5 15.5C7 23 9 36 17 42.5C23 47.5 31.5 46 36.5 41.5C38 40.5 39.5 38.5 40.5 36.5Z',
    top: 9.8,
    bottom: 46.2,
  },
  carbs: {
    body: 'M18 32C18 24 24.5 20.5 32 20.5C39.5 20.5 46 24 46 32C46 40 39.5 43.5 32 43.5C24.5 43.5 18 40 18 32Z',
    top: 20.5,
    bottom: 43.5,
  },
  fat: {
    body: 'M29 10H35V20C35 23 44.5 25 45 31V54C45 57 43 59 40 59H24C21 59 19 57 19 54V31C19.5 25 29 23 29 20Z',
    top: 11,
    bottom: 59,
  },
};
// deux périodes de vague (32 de large chacune) pour un défilement continu
const WAVE = 'M0 0Q8 -3 16 0T32 0T48 0T64 0T80 0T96 0V80H0Z';
const BONE = 'M36.5 41.5L44.5 49.5C43.5 52 44.5 55 47 56C49.5 57 52 55.5 52.5 53C55 53.5 57.5 51.5 57 49C56.5 46.5 54 45.5 51.5 46.5L43.5 38.5L40.5 36.5Z';
const WRAP_L = 'M19.5 27.5L8 20C6.5 23 7.5 26 6 28.5C7.5 31 6.5 33.5 7.5 35.5C6 38 7 41 6 44L19.5 36.5Z';
const WRAP_R = 'M44.5 27.5L56 20C57.5 23 56.5 26 58 28.5C56.5 31 57.5 33.5 56.5 35.5C58 38 57 41 58 44L44.5 36.5Z';

export function FoodGauge({ kind, value, goal, size = 72, label }: { kind: GaugeKind; value: number; goal: number; size?: number; label: string }) {
  const id = 'fg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const sh = SHAPES[kind];
  const ratio = Math.max(0, value / Math.max(1, goal));
  const fill = Math.min(ratio, 1);
  // au premier affichage la jauge est vide, puis elle monte jusqu'à son niveau
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const shown = ready ? fill : 0;
  const level = shown > 0 ? sh.bottom - shown * (sh.bottom - sh.top + 3) : sh.bottom + 5;
  // petit rebond quand la valeur augmente
  const [bump, setBump] = useState(0);
  const [prev, setPrev] = useState(value);
  if (value !== prev) {
    setPrev(value);
    if (value > prev) setBump((b) => b + 1);
  }
  return (
    <svg
      className={`fg fg-${kind}${ratio >= 1 ? ' full' : ''}${bump ? ` bump${bump % 2}` : ''}`}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role="img"
      aria-label={label}
    >
      <defs>
        <clipPath id={`${id}-c`}>
          <path d={sh.body} />
        </clipPath>
        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1="-2" x2="0" y2="48">
          <stop offset="0" className="fg-hi" />
          <stop offset="1" className="fg-lo" />
        </linearGradient>
        <radialGradient id={`${id}-gl`} cx="0.32" cy="0.28" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g className="fg-shape">
        {/* éléments derrière la jauge */}
        {kind === 'protein' ? <path d={BONE} className="fg-bone" /> : null}
        {kind === 'carbs' ? (
          <>
            <path d={WRAP_L} className="fg-wrap l" />
            <path d={WRAP_R} className="fg-wrap r" />
          </>
        ) : null}
        {kind === 'fat' ? <rect x="27.5" y="4" width="9" height="7" rx="1.6" className="fg-cork" /> : null}

        <path d={sh.body} className="fg-glass" />
        <g clipPath={`url(#${id}-c)`}>
          <g className="fg-level" style={{ transform: `translateY(${level}px)` }}>
            <path d={WAVE} className="fg-wave back" fill={`url(#${id}-g)`} />
            <path d={WAVE} className="fg-wave front" fill={`url(#${id}-g)`} />
          </g>
          {kind === 'carbs' ? (
            <g className="fg-stripes">
              <path d="M23 18L29 18L21 46L15 46Z" />
              <path d="M35 18L41 18L33 46L27 46Z" />
              <path d="M47 18L53 18L45 46L39 46Z" />
            </g>
          ) : null}
          {kind === 'kcal' ? <path d="M32 30C33 36 39 39 39 46C39 52 35.5 55 32 55C28.5 55 25 52 25 47C25 42 29 40 30 35C31 37 31.5 38 32 38Z" className="fg-core" /> : null}
          {kind === 'fat' ? (
            <g className="fg-label">
              <rect x="23" y="37" width="18" height="12" rx="3" />
              <path d="M32 39.5C33.6 41.6 34.4 43 34.4 44.2A2.4 2.4 0 0 1 29.6 44.2C29.6 43 30.4 41.6 32 39.5Z" />
            </g>
          ) : null}
          {fill > 0.12 ? (
            <g className="fg-bubbles" aria-hidden="true">
              <circle cx="26" cy={sh.bottom - 3} r="1.3" />
              <circle cx="36" cy={sh.bottom - 2} r="1" />
              <circle cx="31" cy={sh.bottom - 4} r="0.8" />
            </g>
          ) : null}
          <path d={sh.body} fill={`url(#${id}-gl)`} />
        </g>
        <path d={sh.body} className="fg-rim" />
      </g>
      {ratio >= 1 ? (
        <g className="fg-check" aria-hidden="true">
          <circle cx="53" cy="11" r="7.5" />
          <path d="M49.6 11.2L52.1 13.6L56.6 8.6" />
        </g>
      ) : null}
    </svg>
  );
}
