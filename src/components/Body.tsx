// Mannequin musculaire en SVG (vue de face et de dos).
// - `state` : done = coloré et musclé ; missed = gris, maigre et avachi ; todo/future = neutre ; rest = au repos
// - `muscles` : groupes ciblés, mis en couleur
// - `onToggle` : rend chaque muscle cliquable (éditeur de séance)
import type { MuscleId } from '../lib/types';
import type { TrainingState } from '../lib/data';
import { MUSCLE_LABEL } from '../lib/labels';

type Ell = { k: 'e'; m?: MuscleId; cx: number; cy: number; rx: number; ry: number; rot?: number };
type Seg = { k: 'l'; x1: number; y1: number; x2: number; y2: number; w: number };
type Poly = { k: 'p'; pts: [number, number][]; w: number };
type Shape = Ell | Seg | Poly;

const C = 50; // axe vertical

/** Duplique une forme à gauche et à droite de l'axe (dx = distance à l'axe). */
const pair = (e: Omit<Ell, 'k' | 'cx'> & { dx: number }): Ell[] => [
  { k: 'e', m: e.m, cx: C - e.dx, cy: e.cy, rx: e.rx, ry: e.ry, rot: e.rot },
  { k: 'e', m: e.m, cx: C + e.dx, cy: e.cy, rx: e.rx, ry: e.ry, rot: e.rot ? -e.rot : undefined },
];
const limb = (dx1: number, y1: number, dx2: number, y2: number, w: number): Seg[] => [
  { k: 'l', x1: C - dx1, y1, x2: C - dx2, y2, w },
  { k: 'l', x1: C + dx1, y1, x2: C + dx2, y2, w },
];

/** Silhouette + muscles selon la carrure (b) et l'avachissement (s). */
function build(view: 'front' | 'back', b: number, s: number) {
  const k = 0.55 + 0.45 * b; // épaisseur du tronc
  const S = 13.5 + 3.5 * b - 1.5 * s; // demi-largeur des épaules
  const d = 3 * s; // les épaules tombent
  const L = 7.2 * (0.85 + 0.15 * b); // écart des jambes

  const head: Shape[] = [{ k: 'e', cx: C, cy: 14, rx: 8.4, ry: 10 }];
  const silhouetteUpper: Shape[] = [
    { k: 'l', x1: C, y1: 22, x2: C, y2: 33, w: 8 },
    {
      k: 'p',
      w: 6,
      pts: [
        [C - S + 3, 36 + d],
        [C + S - 3, 36 + d],
        [C + 10.5 * k, 58],
        [C + 9 * k, 74],
        [C + 10.5 * k, 84],
        [C - 10.5 * k, 84],
        [C - 9 * k, 74],
        [C - 10.5 * k, 58],
      ],
    },
    ...limb(S - 1, 40 + d, S + 2.4 - s, 61 + d, 8.6 * b),
    ...limb(S + 2.4 - s, 62 + d, S + 4 - 2 * s, 79 + d, 6.6 * b),
    ...pair({ dx: S + 4.3 - 2 * s, cy: 83.5 + d, rx: 2.8, ry: 3.6 }),
  ];
  const musclesUpper: Ell[] = [
    ...pair({ m: 'epaules', dx: S - 1.2, cy: 40 + d, rx: 5.6 * b, ry: 6.6, rot: 20 }),
    ...pair({ m: view === 'front' ? 'biceps' : 'triceps', dx: S + 1.3 - s / 2, cy: 52 + d, rx: 3.5 * b, ry: 7.6, rot: 7 }),
    ...pair({ m: 'avant-bras', dx: S + 3.2 - 1.5 * s, cy: 69 + d, rx: 2.9 * b, ry: 6.6, rot: 5 }),
  ];
  if (view === 'front') {
    musclesUpper.push(
      ...pair({ m: 'trapezes', dx: 7, cy: 33 + d * 0.7, rx: 4.6 * k, ry: 2.4, rot: 22 }),
      ...pair({ m: 'pecs', dx: 6.4 * k + 0.4, cy: 45 + d, rx: 7.1 * k, ry: 5.6 * (0.8 + 0.2 * b), rot: -7 }),
      ...pair({ m: 'dos', dx: 11.6 * k, cy: 54 + d * 0.6, rx: 2.1 * k, ry: 6, rot: -12 }),
      ...pair({ m: 'obliques', dx: 8.6 * k, cy: 66, rx: 2.4 * k, ry: 7, rot: -5 }),
      ...[54.5, 61.5, 68.5].flatMap((y) => pair({ m: 'abdos', dx: 3 * k, cy: y + d * 0.3, rx: 2.6 * k, ry: 3 })),
    );
  } else {
    musclesUpper.push(
      ...pair({ m: 'trapezes', dx: 5.2, cy: 37 + d * 0.7, rx: 6.2 * k, ry: 4.4, rot: 32 }),
      ...pair({ m: 'dos', dx: 7.4 * k + 0.6, cy: 53 + d * 0.5, rx: 6 * k, ry: 10, rot: -14 }),
      ...pair({ m: 'lombaires', dx: 2.9 * k, cy: 70, rx: 2.6 * k, ry: 5.8 }),
    );
  }
  const silhouetteLower: Shape[] = [
    ...limb(L, 86, L + 0.5, 119, 12 * b),
    ...limb(L + 0.5, 122, L + 1, 149, 7.6 * b),
    ...pair({ dx: L + 1.6, cy: 152.5, rx: 4.2, ry: 2.3 }),
  ];
  const musclesLower: Ell[] =
    view === 'front'
      ? [
          ...pair({ m: 'quadriceps', dx: L, cy: 102, rx: 5.1 * b, ry: 13, rot: -2 }),
          ...pair({ m: 'mollets', dx: L + 0.8, cy: 134, rx: 3 * b, ry: 9 }),
        ]
      : [
          ...pair({ m: 'fessiers', dx: 5.2 * k + 0.3, cy: 86, rx: 5.8 * k, ry: 5.8 }),
          ...pair({ m: 'ischios', dx: L, cy: 105, rx: 4.8 * b, ry: 11.5, rot: -2 }),
          ...pair({ m: 'mollets', dx: L + 0.8, cy: 133, rx: 4 * b, ry: 9.5 }),
        ];
  return { head, silhouetteUpper, musclesUpper, silhouetteLower, musclesLower };
}

const BUILD: Record<TrainingState, number> = { done: 1.28, missed: 0.62, todo: 1, future: 1, rest: 0.95 };
const SLOUCH: Record<TrainingState, number> = { done: 0, missed: 1, todo: 0, future: 0, rest: 0.12 };

function Figure({ view, muscles, state, onToggle, x = 0 }: { view: 'front' | 'back'; muscles: MuscleId[]; state: TrainingState; onToggle?: (m: MuscleId) => void; x?: number }) {
  const s = SLOUCH[state];
  const f = build(view, BUILD[state], s);
  const sil = (sh: Shape, i: number) =>
    sh.k === 'l' ? (
      <line key={i} x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} strokeWidth={sh.w} className="mq-sil-l" />
    ) : sh.k === 'p' ? (
      <polygon key={i} points={sh.pts.map((p) => p.join(',')).join(' ')} strokeWidth={sh.w} className="mq-sil-p" />
    ) : (
      <ellipse key={i} cx={sh.cx} cy={sh.cy} rx={sh.rx} ry={sh.ry} className="mq-sil" />
    );
  const mus = (e: Ell, i: number) => {
    const on = !!e.m && muscles.includes(e.m);
    const interactive = !!onToggle && !!e.m;
    return (
      <ellipse
        key={i}
        className={`mq-m${on ? ' on' : ''}${interactive ? ' mq-click' : ''}`}
        cx={e.cx}
        cy={e.cy}
        rx={e.rx}
        ry={e.ry}
        transform={e.rot ? `rotate(${e.rot} ${e.cx} ${e.cy})` : undefined}
        onClick={interactive ? () => onToggle!(e.m!) : undefined}
      >
        {e.m ? <title>{MUSCLE_LABEL[e.m]}</title> : null}
      </ellipse>
    );
  };
  return (
    <g transform={x ? `translate(${x} 0)` : undefined}>
      {/* avachi : tout le corps penche, le haut s'affaisse et la tête tombe */}
      <g transform={s ? `rotate(${4 * s} ${C} 152)` : undefined}>
        {f.silhouetteLower.map(sil)}
        {f.musclesLower.map(mus)}
        <g transform={s ? `rotate(${3.5 * s} ${C} 84)` : undefined}>
          {f.silhouetteUpper.map(sil)}
          {f.musclesUpper.map(mus)}
          <g transform={s ? `translate(${1.5 * s} ${3.5 * s}) rotate(${14 * s} ${C} 24)` : undefined}>{f.head.map(sil)}</g>
        </g>
      </g>
    </g>
  );
}

export function Body({
  muscles,
  state = 'todo',
  view = 'both',
  size = 160,
  onToggle,
  label,
}: {
  muscles: MuscleId[];
  state?: TrainingState;
  view?: 'front' | 'back' | 'both';
  size?: number;
  onToggle?: (m: MuscleId) => void;
  label?: string;
}) {
  const both = view === 'both';
  const w = both ? 196 : 100;
  const aria = label || (muscles.length ? `Muscles ciblés : ${muscles.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}` : 'Aucun muscle ciblé');
  return (
    <svg className={`mq mq-${state}`} viewBox={`0 0 ${w} 158`} width={(size * w) / 158} height={size} role={onToggle ? 'group' : 'img'} aria-label={aria}>
      {view !== 'back' ? <Figure view="front" muscles={muscles} state={state} onToggle={onToggle} /> : null}
      {view !== 'front' ? <Figure view="back" muscles={muscles} state={state} onToggle={onToggle} x={both ? 96 : 0} /> : null}
    </svg>
  );
}
