// Schéma d'un muscle découpé en zones (haut / milieu / bas des pecs, faisceaux de l'épaule…).
// Les zones visées sont coloriées ; avec `onToggle`, on les touche pour filtrer les exercices.
import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { ZONES, ZONE_LABEL, type ZoneId } from '../lib/gym';
import { MUSCLE_LABEL } from '../lib/labels';
import type { MuscleId } from '../lib/types';

const mirror = (d: string) => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${(160 - Number(x)).toFixed(1)},${y}`);

type Shape = { zone: ZoneId; d?: string; band?: [number, number]; vband?: [number, number] };
interface Schema {
  view?: string;
  context: string[]; // silhouette autour (décor)
  clip?: string[]; // forme du muscle (pour les bandes)
  shapes: Shape[];
  fibers?: string[];
  tags?: { x: number; y: number; t: string }[];
}

const PEC = 'M80,24 C66,20 46,21 34,29 C28,34 26,43 30,51 C35,61 47,69 61,69 C70,69 76,66 80,62 Z';
const LAT = 'M74,34 C60,36 42,40 30,48 C33,64 44,84 64,98 C70,94 74,86 77,78 Z';
const GLUTE = 'M78,44 C64,40 44,44 38,58 C34,72 40,88 56,94 C66,97 74,94 79,88 Z';
const GMED = 'M78,26 C62,22 44,26 34,38 C34,46 38,52 44,56 C52,48 66,44 78,44 Z';

const SCHEMAS: Partial<Record<MuscleId, Schema>> = {
  pecs: {
    context: ['M18,30 C30,14 60,12 80,14 C100,12 130,14 142,30 L148,60 C140,90 120,104 80,106 C40,104 20,90 12,60 Z'],
    clip: [PEC, mirror(PEC)],
    shapes: [
      { zone: 'pec-haut', band: [14, 37] },
      { zone: 'pec-milieu', band: [37, 53] },
      { zone: 'pec-bas', band: [53, 74] },
    ],
    fibers: ['M80,30 L36,34', 'M80,40 L33,42', 'M80,50 L36,50', 'M80,58 L48,62', 'M80,30 L124,34', 'M80,40 L127,42', 'M80,50 L124,50', 'M80,58 L112,62'],
    tags: [
      { x: 80, y: 10, t: 'haut' },
      { x: 80, y: 84, t: 'bas' },
    ],
  },
  epaules: {
    context: ['M20,40 C24,20 50,8 80,8 C110,8 136,20 140,40 L130,108 L30,108 Z', 'M62,80 C60,96 62,106 66,110 L110,110 C114,100 114,90 110,80 Z'],
    clip: ['M40,32 C54,14 104,12 120,30 C128,42 124,58 114,72 C106,82 98,90 88,98 C80,92 70,84 60,74 C48,62 34,46 40,32 Z'],
    shapes: [
      { zone: 'delt-ant', vband: [20, 66] },
      { zone: 'delt-lat', vband: [66, 98] },
      { zone: 'delt-post', vband: [98, 140] },
    ],
    fibers: ['M52,30 L82,92', 'M80,18 L86,94', 'M110,26 L90,94'],
    tags: [
      { x: 38, y: 104, t: 'avant' },
      { x: 124, y: 104, t: 'arrière' },
    ],
  },
  dos: {
    context: ['M20,22 C40,10 120,10 140,22 L146,60 C140,90 120,108 80,110 C40,108 20,90 14,60 Z', 'M79,8 L81,8 L81,108 L79,108 Z'],
    shapes: [
      { zone: 'dos-largeur', d: `${LAT} ${mirror(LAT)}` },
      { zone: 'dos-epaisseur', d: 'M80,24 L98,34 L92,62 L80,72 L68,62 L62,34 Z' },
    ],
    fibers: ['M74,44 L38,52', 'M76,62 L46,74', 'M86,44 L122,52', 'M84,62 L114,74'],
  },
  biceps: {
    context: ['M48,6 C40,30 40,70 50,104 L110,104 C120,70 120,30 112,6 Z'],
    shapes: [
      { zone: 'bi-courte', d: 'M62,14 C56,34 56,60 66,82 C72,86 78,84 80,78 C82,58 80,30 76,14 Z' },
      { zone: 'bi-longue', d: 'M84,14 C80,30 80,58 82,78 C86,86 94,84 98,78 C106,58 106,34 98,14 Z' },
      { zone: 'brachial', d: 'M54,70 C52,82 56,96 64,102 L70,96 C64,90 60,80 60,70 Z M106,70 C108,82 104,96 96,102 L90,96 C96,90 100,80 100,70 Z' },
    ],
    tags: [
      { x: 30, y: 60, t: 'int.' },
      { x: 132, y: 60, t: 'ext.' },
    ],
  },
  triceps: {
    context: ['M48,6 C40,30 40,70 50,104 L110,104 C120,70 120,30 112,6 Z'],
    shapes: [
      { zone: 'tri-longue', d: 'M58,12 C52,36 54,66 64,92 C70,96 78,94 80,88 C80,60 76,32 72,12 Z' },
      { zone: 'tri-laterale', d: 'M80,10 C78,30 82,52 92,66 C100,62 106,48 106,32 C104,20 98,12 92,8 Z' },
    ],
    fibers: ['M70,88 C76,96 86,96 92,90'],
    tags: [
      { x: 30, y: 60, t: 'int.' },
      { x: 132, y: 60, t: 'ext.' },
    ],
  },
  abdos: {
    context: ['M44,6 C40,40 40,80 50,106 L110,106 C120,80 120,40 116,6 Z'],
    shapes: [
      { zone: 'abs-haut', d: 'M58,14 h19 v17 h-19 Z M83,14 h19 v17 h-19 Z M58,35 h19 v18 h-19 Z M83,35 h19 v18 h-19 Z' },
      { zone: 'abs-bas', d: 'M58,57 h19 v17 h-19 Z M83,57 h19 v17 h-19 Z M60,78 h17 v6 C77,92 74,98 70,100 C64,94 60,86 60,78 Z M83,78 h17 C100,86 96,94 90,100 C86,98 83,92 83,84 Z' },
    ],
  },
  fessiers: {
    context: ['M24,18 C40,10 120,10 136,18 L142,60 C138,92 120,108 80,108 C40,108 22,92 18,60 Z'],
    shapes: [
      { zone: 'fess-moyen', d: `${GMED} ${mirror(GMED)}` },
      { zone: 'fess-grand', d: `${GLUTE} ${mirror(GLUTE)}` },
    ],
  },
  mollets: {
    context: ['M54,4 C46,30 48,70 60,108 L100,108 C112,70 114,30 106,4 Z'],
    shapes: [
      { zone: 'mollet-soleaire', d: 'M56,40 C52,60 56,84 66,100 L94,100 C104,84 108,60 104,40 C96,66 88,74 80,76 C72,74 64,66 56,40 Z' },
      { zone: 'mollet-gastro', d: 'M60,10 C54,28 58,52 72,68 C78,62 80,40 79,12 Z M100,10 C106,28 102,52 88,68 C82,62 80,40 81,12 Z' },
    ],
  },
};

export const hasZones = (m: MuscleId) => !!SCHEMAS[m] && !!ZONES[m];

export function MuscleZones({
  muscle,
  on,
  onToggle,
  size = 160,
  children,
}: {
  muscle: MuscleId;
  on: ZoneId[];
  onToggle?: (z: ZoneId) => void;
  size?: number;
  children?: ReactNode;
}) {
  const id = 'mz' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const sc = SCHEMAS[muscle];
  if (!sc) return null;
  const key = (z: ZoneId) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onToggle?.(z);
    }
  };
  const zoneProps = (z: ZoneId) =>
    onToggle
      ? { role: 'button', tabIndex: 0, 'aria-pressed': on.includes(z), 'aria-label': ZONE_LABEL[z], onClick: () => onToggle(z), onKeyDown: key(z) }
      : { role: 'img', 'aria-label': `${ZONE_LABEL[z]}${on.includes(z) ? ' (ciblé)' : ''}` };
  return (
    <svg className={`mz${onToggle ? ' mz-pick' : ''}`} viewBox={sc.view || '0 0 160 116'} width={size} height={(size * 116) / 160} aria-label={`Zones : ${MUSCLE_LABEL[muscle]}`}>
      <defs>
        {sc.clip ? (
          <clipPath id={`${id}-c`}>
            {sc.clip.map((d) => (
              <path key={d} d={d} />
            ))}
          </clipPath>
        ) : null}
      </defs>
      {sc.context.map((d) => (
        <path key={d} d={d} className="mz-ctx" />
      ))}
      <g clipPath={sc.clip ? `url(#${id}-c)` : undefined}>
        {sc.shapes.map((s) => {
          const cls = `mz-zone${on.includes(s.zone) ? ' on' : ''}`;
          if (s.band) return <rect key={s.zone} x={0} y={s.band[0]} width={160} height={s.band[1] - s.band[0]} className={cls} {...zoneProps(s.zone)} />;
          if (s.vband) return <rect key={s.zone} x={s.vband[0]} y={0} width={s.vband[1] - s.vband[0]} height={116} className={cls} {...zoneProps(s.zone)} />;
          return <path key={s.zone} d={s.d} className={cls} {...zoneProps(s.zone)} />;
        })}
        {(sc.fibers || []).map((d) => (
          <path key={d} d={d} className="mz-fiber" />
        ))}
      </g>
      {sc.clip ? sc.clip.map((d) => <path key={'o' + d} d={d} className="mz-outline" />) : null}
      {(sc.tags || []).map((t) => (
        <text key={t.t} x={t.x} y={t.y} className="mz-tag" textAnchor="middle">
          {t.t}
        </text>
      ))}
      {children}
    </svg>
  );
}
