// Mannequin musculaire en SVG (vue de face et de dos), articulé et animé.
// - `state` donne la pose et la carrure :
//     done   = musclé, bras fléchis, couleurs chaudes et étincelles
//     todo   = mains sur les hanches, muscles ciblés qui pulsent
//     future = debout, muscles ciblés plus pâles
//     missed = maigre, gris et avachi
//     rest   = détendu, yeux fermés, « z z z »
// - `muscles` : groupes ciblés, mis en couleur
// - `onToggle` : rend chaque muscle cliquable (éditeur de séance), le mannequin reste immobile
// Les articulations sont des groupes transformés en CSS : quand l'état change (séance cochée),
// le mannequin passe d'une pose à l'autre en douceur.
import { useEffect, useId, useState, type CSSProperties } from 'react';
import type { MuscleId } from '../lib/types';
import type { TrainingState } from '../lib/data';
import { MUSCLE_LABEL } from '../lib/labels';

type View = 'front' | 'back';
type Shape = { m?: MuscleId; d: string };

/* ---------- Formes (coordonnées locales ; côté gauche de l'image, l'autre côté est en miroir) ---------- */
const rr = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x + r}Q${x},${y + h} ${x},${y + h - r}V${y + r}Q${x},${y} ${x + r},${y}Z`;

// bras (origine à l'épaule, vers le bas) et avant-bras (origine au coude)
const ARM = 'M-4.6,0C-5.3,7 -4.5,16 -3.3,23L3.3,23C4.5,16 5.3,7 4.6,0C3,-3.6 -3,-3.6 -4.6,0Z';
const DELT = 'M-5.6,1.5C-6.6,-3.8 -2.4,-6.6 1.6,-5.8C5,-5 6.2,-1.4 5.4,2.2C4.6,6.8 2.4,10.2 0,11.2C-2.8,9.8 -5.2,6.2 -5.6,1.5Z';
const BICEPS = 'M-3.3,8C-4.5,12 -3.7,17.4 -1.4,20.6C0.8,21.2 2.9,18.2 3.3,13.8C3.6,10.4 2.2,7.4 0,7C-1.4,6.9 -2.6,7.2 -3.3,8Z';
const TRICEPS = 'M-4,6.5C-4.8,11.5 -4,17 -2.2,21L2.2,21C4,17 4.8,11.5 4,6.5C2,5 -2,5 -4,6.5Z';
const FORE = 'M-3.5,-1C-4.3,5 -3.3,13 -2.3,19.2L2.3,19.2C3.1,13 4,5 3.4,-1C2,-3.2 -2.1,-3.2 -3.5,-1Z';
const FORE_M = 'M-3.7,0.4C-4.4,4.6 -3.4,9.8 -1.2,12.8C0.7,10.2 1.9,5.2 1.7,0.4C0,-1 -2.4,-1 -3.7,0.4Z';
// cuisse (origine à la hanche) et jambe (origine au genou)
const THIGH = 'M-7,-4C-8,8 -6.8,22 -4.7,33L4.5,33C5.4,23 6.4,10 5.8,-4Z';
const QUAD = 'M-5.8,5C-6.8,13 -5.8,24 -2.5,30.4C-0.4,31.6 2.3,30.6 3.5,27.6C4.9,19.6 4.7,10.6 3.7,4.6C1,2.6 -3.7,2.6 -5.8,5Z';
const HAM = 'M-5.6,8C-6.2,16 -5.2,25 -2,31L2,31C4.8,25 5.2,16 4.8,8C2,6 -3,6 -5.6,8Z';
const SHIN = 'M-4.5,-1C-5.3,8 -4.1,20 -2.7,29L2.7,29C3.7,20 4.7,8 4,-1Z';
const CALF_F = ['M-4.7,3C-6.6,7 -6.2,13 -4.1,17.4C-3.1,13 -3.1,7 -4.7,3Z', 'M4,4C5.6,8 5.2,13 3.5,16.4C2.7,12 2.7,8 4,4Z'];
const CALF_B = 'M-4.8,2C-6.6,7 -5.6,14 -1,19.6L1,19.6C5.2,14 6.2,7 4.4,2C2,0 -2.8,0 -4.8,2Z';
const SHOE = 'M-3.6,27.6L3.4,27.6C4.9,29.2 5.6,31.2 5.4,33.2L-5.2,33.2C-5.8,31.2 -5.1,29.2 -3.6,27.6Z';
const SOLE = 'M-5.4,32.4L5.6,32.4L5.4,34.8L-5.2,34.8Z';
// tronc (moitié gauche, axe en x = 0, y absolus)
const NECK = 'M-3.6,19L3.6,19L4.3,31L-4.3,31Z';
const TORSO = 'M0.6,29L-4.4,29C-8,30.8 -12,32.2 -15,33.3C-18.6,34.4 -19.2,38 -17.8,42C-15.8,47 -14.2,52 -13.3,56C-12,63 -10.7,70 -10.9,76C-11,79.5 -12,82.5 -12.4,86L0.6,86Z';
const SHORTS = 'M0.6,76.5L-11.1,76.5C-12.6,82 -14.3,89 -14.8,96.5L-2.6,97.4C-1.6,94.4 -0.6,92.4 0.6,91.6Z';
const TORSO_FRONT: Shape[] = [
  { m: 'trapezes', d: 'M-4.2,29.6C-7.6,31 -11,32.3 -13.6,33.4C-10.6,34.6 -7.2,34.4 -4.8,33Z' },
  { m: 'pecs', d: 'M-0.8,36.6C-5,35 -11,35 -14.4,37.6C-15.7,41.2 -14.6,45.2 -11.6,47.6C-8,49.2 -3.4,48.8 -0.8,47.2Z' },
  { m: 'dos', d: 'M-13.4,43.5C-14.8,48 -14.4,53 -12.5,57.5C-11.9,52.5 -11.9,48 -13.4,43.5Z' },
  { m: 'obliques', d: 'M-7.6,50C-10.6,52 -12,58 -11.6,64C-11.2,69 -9.8,73 -7.2,75.4C-6.8,67 -7,58 -7.6,50Z' },
  ...[50, 56.4, 62.8].map((y) => ({ m: 'abdos' as MuscleId, d: rr(-6.3, y, 5.3, 5.5, 1.8) })),
  { m: 'abdos', d: 'M-6,69.4C-5.6,73.6 -3.4,77.4 -0.9,79.4L-0.9,69.4Z' },
];
const TORSO_BACK: Shape[] = [
  { m: 'trapezes', d: 'M0.6,26C-3,29.6 -9,32 -14.2,33.8C-9.4,37.4 -4,42.4 0.6,51Z' },
  { m: 'dos', d: 'M-1.8,49C-6,43.4 -12,40 -15.4,40.8C-16.4,46.6 -14.8,54.6 -11.8,62.4C-8,64.4 -4,63.4 -1.6,60.4Z' },
  { m: 'lombaires', d: 'M-1,61.6C-3.6,62.4 -5.6,63.6 -6.4,65.4C-6.6,70.4 -6,75.4 -4.4,79.6L-1,79.6Z' },
];
const GLUTE = 'M-0.7,80.4C-4.2,79.2 -10,79.8 -12.2,83.4C-13.6,88.4 -12.2,93.4 -8.6,95.2C-5.2,96.4 -2.2,95.4 -0.7,93.2Z';
// tête (origine à la base du cou)
const HEAD = 'M0,-25.4C5.8,-25.4 8.8,-20.8 8.6,-14.8C8.4,-9 5.2,-5.2 0,-5C-5.2,-5.2 -8.4,-9 -8.6,-14.8C-8.8,-20.8 -5.8,-25.4 0,-25.4Z';
const HAIR_F = 'M-8.8,-14C-9.6,-21.4 -5.8,-26.6 0,-26.6C5.8,-26.6 9.6,-21.4 8.8,-14C7.6,-17.6 4.4,-20.4 0,-20.2C-4.4,-20.4 -7.6,-17.6 -8.8,-14Z';
const HAIR_B = 'M-8.9,-12C-9.8,-21.4 -5.8,-26.6 0,-26.6C5.8,-26.6 9.8,-21.4 8.9,-12C6,-9.2 -6,-9.2 -8.9,-12Z';
const BAND_F = 'M-8.7,-17.8C-4,-20.4 4,-20.4 8.7,-17.8L8.8,-15.2C4,-17.6 -4,-17.6 -8.8,-15.2Z';
const BAND_B = 'M-8.9,-16.6C-4,-14.8 4,-14.8 8.9,-16.6L8.9,-14C4,-12.2 -4,-12.2 -8.9,-14Z';
const STAR = 'M0,-3.2L0.85,-0.85L3.2,0L0.85,0.85L0,3.2L-0.85,0.85L-3.2,0L-0.85,-0.85Z';
const DROP = 'M0,-2.6C1.5,-0.5 1.9,0.7 1.9,1.4A1.9,1.9 0 0 1 -1.9,1.4C-1.9,0.7 -1.5,-0.5 0,-2.6Z';

/* ---------- Poses et carrures ---------- */
type Pose = { sh: number; el: number; hip: number; knee: number; lean: number; upper: number; head: number; hy: number; drop: number };
const POSES: Record<'stand' | 'ready' | 'flex' | 'slouch' | 'relax', Pose> = {
  stand: { sh: 8, el: -5, hip: 2.5, knee: -0.5, lean: 0, upper: 0, head: 0, hy: 0, drop: 0 },
  ready: { sh: 30, el: -92, hip: 5, knee: -1, lean: 0, upper: 0, head: 0, hy: 0, drop: 0 },
  flex: { sh: 98, el: 112, hip: 8, knee: -1.5, lean: 0, upper: 0, head: -4, hy: 0, drop: -0.8 },
  slouch: { sh: 3, el: 4, hip: 1.5, knee: -4, lean: 2.5, upper: 3.5, head: 9, hy: 4, drop: 3.5 },
  relax: { sh: 6, el: -14, hip: 2.5, knee: 0, lean: 0, upper: 0, head: 9, hy: 1, drop: 1 },
};
const POSE_OF: Record<TrainingState, keyof typeof POSES> = { done: 'flex', todo: 'ready', future: 'stand', missed: 'slouch', rest: 'relax' };
// t = tronc, a = bras, l = jambes
const BUILD: Record<TrainingState, { t: number; a: number; l: number }> = {
  done: { t: 1.13, a: 1.34, l: 1.2 },
  todo: { t: 1, a: 1, l: 1 },
  future: { t: 1, a: 1, l: 1 },
  rest: { t: 0.97, a: 0.95, l: 0.96 },
  missed: { t: 0.84, a: 0.68, l: 0.74 },
};

const tf = (s: string): CSSProperties => ({ transform: s });

type Ctx = {
  view: View;
  muscles: MuscleId[];
  colors?: Partial<Record<MuscleId, string>>; // couleur par muscle (rang de chaque muscle)
  onToggle?: (m: MuscleId) => void;
  id: string;
};

function Muscle({ s, c, extra = '' }: { s: Shape; c: Ctx; extra?: string }) {
  const col = s.m ? c.colors?.[s.m] : undefined;
  const on = !!s.m && (!!col || c.muscles.includes(s.m));
  const click = !!c.onToggle && !!s.m;
  return (
    <path
      d={s.d}
      className={`mq-m${on ? ' on' : ''}${col ? ' rk' : ''}${click ? ' mq-click' : ''}${extra}`}
      style={col ? { fill: col } : on ? { fill: `url(#${c.id}-on)` } : undefined}
      onClick={click ? () => c.onToggle!(s.m!) : undefined}
    >
      {s.m ? <title>{MUSCLE_LABEL[s.m]}</title> : null}
    </path>
  );
}

/** Un côté du corps : bras et jambe (l'autre côté est dessiné en miroir). */
function Arm({ c, p, b, shX, shY }: { c: Ctx; p: Pose; b: { a: number }; shX: number; shY: number }) {
  const lim = `url(#${c.id}-lim)`;
  return (
    <g className="mq-j" style={tf(`translate(${shX}px, ${shY}px) rotate(${p.sh}deg)`)}>
      <g className="mq-j" style={tf(`scale(${b.a}, 1)`)}>
        <path d={ARM} className="mq-skin" style={{ fill: lim }} />
        <Muscle c={c} s={{ m: c.view === 'front' ? 'biceps' : 'triceps', d: c.view === 'front' ? BICEPS : TRICEPS }} extra=" mq-arm-m" />
      </g>
      <g className="mq-j" style={tf(`translate(0px, 23px) rotate(${p.el}deg)`)}>
        <g className="mq-pump">
          <g className="mq-j" style={tf(`scale(${0.5 + b.a / 2}, 1)`)}>
            <circle r={3.4} className="mq-skin" style={{ fill: lim }} />
            <path d={FORE} className="mq-skin" style={{ fill: lim }} />
            <Muscle c={c} s={{ m: 'avant-bras', d: FORE_M }} />
          </g>
          <ellipse cy={21.6} rx={3} ry={3.5} className="mq-skin mq-hand" style={{ fill: lim }} />
        </g>
      </g>
      {/* l'épaule par-dessus le haut du bras */}
      <g className="mq-j" style={tf(`scale(${0.6 + b.a * 0.4}, ${0.8 + b.a * 0.2})`)}>
        <Muscle c={c} s={{ m: 'epaules', d: DELT }} />
      </g>
    </g>
  );
}

function Leg({ c, p, b, hipX }: { c: Ctx; p: Pose; b: { l: number }; hipX: number }) {
  const lim = `url(#${c.id}-lim)`;
  const front = c.view === 'front';
  return (
    <g className="mq-j" style={tf(`translate(${hipX}px, 88px) rotate(${p.hip}deg)`)}>
      <g className="mq-j" style={tf(`scale(${b.l}, 1)`)}>
        <path d={THIGH} className="mq-skin" style={{ fill: lim }} />
        <Muscle c={c} s={{ m: front ? 'quadriceps' : 'ischios', d: front ? QUAD : HAM }} />
      </g>
      <g className="mq-j" style={tf(`translate(0px, 33px) rotate(${p.knee}deg)`)}>
        <g className="mq-j" style={tf(`scale(${0.4 + b.l * 0.6}, 1)`)}>
          <circle r={4.5} className="mq-skin" style={{ fill: lim }} />
          <path d={SHIN} className="mq-skin" style={{ fill: lim }} />
          {front ? CALF_F.map((d, i) => <Muscle key={i} c={c} s={{ m: 'mollets', d }} />) : <Muscle c={c} s={{ m: 'mollets', d: CALF_B }} />}
        </g>
        <path d={SHOE} className="mq-shoe" />
        <path d={SOLE} className="mq-sole" />
      </g>
    </g>
  );
}

/** Les deux moitiés d'une forme symétrique (la seconde en miroir). */
function Sym({ children }: { children: (side: 0 | 1) => JSX.Element }) {
  return (
    <>
      {children(0)}
      <g transform="scale(-1 1)">{children(1)}</g>
    </>
  );
}

function Figure({ c, state, still }: { c: Ctx; state: TrainingState; still: boolean }) {
  const p = POSES[still ? 'stand' : POSE_OF[state]];
  const b = still ? BUILD.future : BUILD[state];
  const front = c.view === 'front';
  const shX = -15.6 * b.t;
  const shY = 36 + p.drop;
  const hipX = -6.6 * (0.6 + 0.4 * b.t);
  const sides = (render: (mirror: boolean) => JSX.Element) => (
    <>
      {render(false)}
      <g transform="translate(100 0) scale(-1 1)">{render(true)}</g>
    </>
  );
  return (
    <g className="mq-fig">
      <ellipse className="mq-shadow" cx={50} cy={157.5} rx={18 * b.t} ry={2.4} />
      <g className="mq-j" style={tf(`translate(50px, 156px) rotate(${p.lean}deg) translate(-50px, -156px)`)}>
        {sides(() => (
          <Leg c={c} p={p} b={b} hipX={50 + hipX} />
        ))}
        <g className="mq-j" style={tf(`translate(50px, 86px) rotate(${p.upper}deg) translate(-50px, -86px)`)}>
          <g className="mq-breath">
            {/* tronc et short */}
            <g className="mq-j" style={tf(`translate(50px, 0px) scale(${b.t}, 1)`)}>
              <path d={NECK} className="mq-skin" style={{ fill: `url(#${c.id}-lim)` }} />
              <Sym>{() => <path d={TORSO} className="mq-skin" style={{ fill: `url(#${c.id}-tor)` }} />}</Sym>
              <Sym>
                {(i) => (
                  <g key={i}>
                    {(front ? TORSO_FRONT : TORSO_BACK).map((s, k) => (
                      <Muscle key={k} c={c} s={s} />
                    ))}
                  </g>
                )}
              </Sym>
              {front ? <path d="M0,37V48" className="mq-line" /> : <path d="M0,30V80" className="mq-line" />}
              <Sym>
                {() => (
                  <g>
                    <path d={SHORTS} className="mq-shorts" style={{ fill: `url(#${c.id}-sh)` }} />
                    <path d="M-12.3,80.5C-13.3,85 -14,90 -14.3,96" className="mq-stripe" />
                  </g>
                )}
              </Sym>
              <path d="M-11,78.6H11" className="mq-belt" />
              {!front ? <Sym>{() => <Muscle c={c} s={{ m: 'fessiers', d: GLUTE }} extra=" mq-glute" />}</Sym> : null}
            </g>
            {sides(() => (
              <Arm c={c} p={p} b={b} shX={50 + shX} shY={shY} />
            ))}
            {/* tête */}
            <g className="mq-j" style={tf(`translate(50px, ${29 + p.drop + p.hy}px) rotate(${p.head}deg)`)}>
              <ellipse cx={-8.5} cy={-14} rx={1.5} ry={2.7} className="mq-skin" />
              <ellipse cx={8.5} cy={-14} rx={1.5} ry={2.7} className="mq-skin" />
              <path d={HEAD} className="mq-skin" style={{ fill: `url(#${c.id}-head)` }} />
              <path d={front ? HAIR_F : HAIR_B} className="mq-hair" />
              {state === 'done' && !still ? <path d={front ? BAND_F : BAND_B} className="mq-band" /> : null}
              {front ? <Face state={still ? 'future' : state} /> : null}
            </g>
          </g>
        </g>
      </g>
    </g>
  );
}

function Face({ state }: { state: TrainingState }) {
  if (state === 'done')
    return (
      <g className="mq-face">
        <path d="M-4.4,-12.8Q-3,-14.9 -1.6,-12.8M1.6,-12.8Q3,-14.9 4.4,-12.8" />
        <path d="M-2.4,-9.4Q0,-7 2.4,-9.4" />
      </g>
    );
  if (state === 'missed')
    return (
      <g className="mq-face">
        <path d="M-4.3,-13.4L-1.8,-12.7M1.8,-12.7L4.3,-13.4" />
        <path d="M-1.8,-8.4Q0,-9.8 1.8,-8.4" />
      </g>
    );
  if (state === 'rest')
    return (
      <g className="mq-face">
        <path d="M-4.4,-13.6Q-3,-12.1 -1.6,-13.6M1.6,-13.6Q3,-12.1 4.4,-13.6" />
        <circle cy={-8.6} r={0.9} className="mq-dot" />
      </g>
    );
  return (
    <g className="mq-face">
      <circle cx={-3} cy={-13.4} r={1} className="mq-dot" />
      <circle cx={3} cy={-13.4} r={1} className="mq-dot" />
      <path d="M-1.7,-9Q0,-7.9 1.7,-9" />
    </g>
  );
}

/** Décor selon l'état : étincelles, « z », goutte de sueur. */
function Decor({ state }: { state: TrainingState }) {
  if (state === 'done')
    return (
      <g className="mq-fx" aria-hidden="true">
        <g transform="translate(9 34) scale(1.2)">
          <path d={STAR} className="mq-star s1" />
        </g>
        <g transform="translate(90 8) scale(0.95)">
          <path d={STAR} className="mq-star s2" />
        </g>
        <g transform="translate(88 58) scale(0.75)">
          <path d={STAR} className="mq-star s3" />
        </g>
      </g>
    );
  if (state === 'rest')
    return (
      <g className="mq-fx" aria-hidden="true">
        <text x={63} y={12} className="mq-z z1">z</text>
        <text x={69} y={6} className="mq-z z2">z</text>
        <text x={76} y={0} className="mq-z z3">z</text>
      </g>
    );
  if (state === 'missed')
    return (
      <g className="mq-fx" aria-hidden="true">
        <g transform="translate(37 12)">
          <path d={DROP} className="mq-sweat" />
        </g>
      </g>
    );
  return null;
}

export function Body({
  muscles,
  state = 'todo',
  view = 'both',
  size = 160,
  onToggle,
  label,
  colors,
}: {
  muscles: MuscleId[];
  state?: TrainingState;
  view?: View | 'both';
  size?: number;
  onToggle?: (m: MuscleId) => void;
  label?: string;
  colors?: Partial<Record<MuscleId, string>>;
}) {
  const id = 'mq' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const still = !!onToggle;
  // première image : mannequin debout et neutre, puis il prend sa pose (transition)
  const [live, setLive] = useState(false);
  useEffect(() => {
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => setLive(true))));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, []);
  const shown: TrainingState = live ? state : 'future';
  const both = view === 'both';
  const w = both ? 200 : 100;
  const aria = label || (muscles.length ? `Muscles ciblés : ${muscles.map((m) => MUSCLE_LABEL[m].toLowerCase()).join(', ')}` : 'Aucun muscle ciblé');
  const fig = (v: View, x: number) => (
    <svg x={x} y={0} width={100} height={162} viewBox="0 0 100 162" overflow="visible" key={v}>
      <Figure c={{ view: v, muscles, onToggle, id, colors }} state={shown} still={still} />
      {!still && v === 'front' ? <Decor state={shown} /> : null}
      {!still && v === 'back' && view === 'back' ? <Decor state={shown} /> : null}
    </svg>
  );
  return (
    <svg
      className={`mq mq-${state}${still ? ' still' : ''}${live ? ' live' : ''}`}
      viewBox={`0 0 ${w} 162`}
      width={(size * w) / 162}
      height={size}
      role={onToggle ? 'group' : 'img'}
      aria-label={aria}
    >
      <defs>
        <linearGradient id={`${id}-lim`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="g-hi" />
          <stop offset="0.45" className="g-mid" />
          <stop offset="1" className="g-lo" />
        </linearGradient>
        <linearGradient id={`${id}-tor`} x1="0" x2="1" y1="0" y2="0.25">
          <stop offset="0" className="g-lo" />
          <stop offset="0.55" className="g-mid" />
          <stop offset="1" className="g-hi" />
        </linearGradient>
        <radialGradient id={`${id}-head`} cx="0.38" cy="0.35" r="0.75">
          <stop offset="0" className="g-hi" />
          <stop offset="0.6" className="g-mid" />
          <stop offset="1" className="g-lo" />
        </radialGradient>
        <linearGradient id={`${id}-on`} x1="0" x2="0.6" y1="0" y2="1">
          <stop offset="0" className="g-on-hi" />
          <stop offset="1" className="g-on" />
        </linearGradient>
        <linearGradient id={`${id}-sh`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" className="g-sh-hi" />
          <stop offset="1" className="g-sh" />
        </linearGradient>
      </defs>
      {view !== 'back' ? fig('front', 0) : null}
      {view !== 'front' ? fig('back', both ? 100 : 0) : null}
    </svg>
  );
}
