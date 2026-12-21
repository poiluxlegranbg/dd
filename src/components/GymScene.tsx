// La salle de sport de la séance guidée : le mannequin y fait ses séries avec le matériel adapté,
// un minuteur est accroché au mur, et pendant la récup il va boire à sa gourde près de la fontaine,
// s'étire, puis revient à son poste juste avant la fin du repos.
// Le décor s'adapte au matériel : salle de sport, parc (street workout) ou maison.
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Building2, House, Trees } from 'lucide-react';
import { Athlete, GymGear, WALK_SPEED } from './Athlete';
import { clock } from './GymBits';
import { getProgram, useDocs } from '../lib/data';
import { gymDoc } from '../lib/progress';
import { store } from '../lib/store';
import type { EquipmentId, GymDoc, MuscleId, SessionPlan } from '../lib/types';

export type SceneMode = 'work' | 'prep' | 'side' | 'rest';
export type Decor = 'salle' | 'parc' | 'maison';

/* ---------- Géométrie (unités du dessin du mannequin) ---------- */
const VW = 200;
const VH = 140;
const FLOOR = 126;
const STATION = 100; // poste de travail (centre de la salle)
const DRINK = 36; // devant la fontaine
const DOOR = -34; // entrée (hors champ, à gauche)

type Seg = { anim: string; mirror: boolean; x0: number; x1: number; from: number; to: number; drink?: boolean };

/** Ce que fait le mannequin pendant une étape : suite de segments (temps en secondes depuis le début de l'étape). */
function choreo(mode: SceneMode, dur: number, first: boolean, anim: string, mirror: boolean): Seg[] {
  const at = (a: string, m: boolean, from: number, to: number, x = STATION): Seg => ({ anim: a, mirror: m, x0: x, x1: x, from, to });
  const walk = (x0: number, x1: number, from: number): Seg => ({ anim: 'walk', mirror: x1 < x0, x0, x1, from, to: from + Math.abs(x1 - x0) / WALK_SPEED });
  if (mode === 'work') return [at(anim, mirror, 0, Infinity)];
  if (mode === 'side') return [at('rest', mirror, 0, Infinity)];
  if (mode === 'prep') {
    if (!first) return [at('stand', false, 0, Infinity)];
    const w = walk(DOOR, STATION, 0.3);
    return [at('walk', false, 0, 0.3, DOOR), w, at('stand', false, w.to, Infinity)];
  }
  // récup : aller boire si on a le temps
  const tw = Math.abs(STATION - DRINK) / WALK_SPEED;
  if (dur < tw * 2 + 9) return [at('rest', false, 0, Infinity)];
  const out: Seg[] = [at('rest', false, 0, 0.8)];
  const go = walk(STATION, DRINK, 0.8);
  out.push(go);
  const drinkEnd = Math.min(go.to + 4.2, dur - tw - 1.6);
  out.push({ ...at('drink', true, go.to, drinkEnd, DRINK), drink: true });
  const back = dur - tw - 1.6;
  const mid = back - drinkEnd;
  if (mid >= 6.5) {
    out.push(at('stretch', false, drinkEnd, drinkEnd + 6.5, DRINK));
    if (mid > 6.5) out.push(at('rest', false, drinkEnd + 6.5, back, DRINK));
  } else if (mid > 0) out.push(at('rest', false, drinkEnd, back, DRINK));
  const ret = walk(DRINK, STATION, back);
  out.push(ret, at('stand', false, ret.to, Infinity));
  return out;
}

const segAt = (segs: Seg[], e: number) => Math.max(0, segs.findIndex((s) => e >= s.from && e < s.to));
const xAt = (s: Seg, e: number) => (s.x0 === s.x1 ? s.x0 : s.x0 + (s.x1 - s.x0) * Math.min(1, Math.max(0, (e - s.from) / (s.to - s.from))));

/** Décor choisi automatiquement selon le matériel coché. */
export function autoDecor(equip: EquipmentId[] | undefined): Decor {
  if (!equip?.length) return 'salle';
  const has = (e: EquipmentId) => equip.includes(e);
  if (has('barbell') || has('bench')) return 'salle';
  if ((has('pullup') || has('dip')) && !has('dumbbell') && !has('kettlebell')) return 'parc';
  return 'maison';
}
const DECORS: { id: Decor; label: string; Icon: typeof Building2 }[] = [
  { id: 'salle', label: 'Salle de sport', Icon: Building2 },
  { id: 'parc', label: 'Parc', Icon: Trees },
  { id: 'maison', label: 'Maison', Icon: House },
];

type Sky = 'day' | 'dusk' | 'night';
const skyNow = (): Sky => {
  const h = new Date().getHours();
  return h >= 8 && h < 18 ? 'day' : (h >= 6 && h < 8) || (h >= 18 && h < 21) ? 'dusk' : 'night';
};

/* ---------- Le décor (dessiné une seule fois) ---------- */
function SkyDefs({ sky }: { sky: Sky }) {
  const c = sky === 'day' ? ['#7cc8ff', '#c9ecff'] : sky === 'dusk' ? ['#5a4fd6', '#ff9a6b'] : ['#0b1030', '#2a2f6e'];
  return (
    <linearGradient id="gs-sky" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor={c[0]} />
      <stop offset="1" stopColor={c[1]} />
    </linearGradient>
  );
}

function SkyBits({ sky, x, y, w, h }: { sky: Sky; x: number; y: number; w: number; h: number }) {
  if (sky === 'night')
    return (
      <g className="gs-stars">
        {[0.15, 0.4, 0.7, 0.85, 0.3, 0.6].map((f, i) => (
          <circle key={i} cx={x + w * f} cy={y + h * (0.15 + ((i * 37) % 50) / 100)} r={i % 2 ? 0.6 : 0.9} style={{ animationDelay: `${i * 0.7}s` }} />
        ))}
        <circle cx={x + w * 0.78} cy={y + h * 0.22} r={4} className="gs-moon" />
      </g>
    );
  return (
    <g>
      <circle cx={x + w * 0.75} cy={y + h * (sky === 'day' ? 0.22 : 0.62)} r={sky === 'day' ? 5 : 6.5} className={sky === 'day' ? 'gs-sun' : 'gs-sunset'} />
      <g className="gs-clouds">
        <path d={`M${x + 4},${y + h * 0.42} a4,4 0 0 1 7,-3 a5,5 0 0 1 9,1 a3.5,3.5 0 0 1 2,6 h-18 a3,3 0 0 1 0,-4 z`} />
      </g>
    </g>
  );
}

/** Fenêtre de la salle ou de la maison. */
function Win({ x, y, w, h, sky, curtains }: { x: number; y: number; w: number; h: number; sky: Sky; curtains?: boolean }) {
  return (
    <g className="gs-win">
      <rect x={x - 1.6} y={y - 1.6} width={w + 3.2} height={h + 3.2} rx={2} className="gs-win-frame" />
      <svg x={x} y={y} width={w} height={h} viewBox={`${x} ${y} ${w} ${h}`} overflow="hidden">
        <rect x={x} y={y} width={w} height={h} fill="url(#gs-sky)" />
        <SkyBits sky={sky} x={x} y={y} w={w} h={h} />
        <path d={`M${x},${y + h} L${x + w * 0.2},${y + h * 0.78} L${x + w * 0.34},${y + h * 0.86} L${x + w * 0.52},${y + h * 0.7} L${x + w * 0.7},${y + h * 0.84} L${x + w},${y + h * 0.74} L${x + w},${y + h} Z`} className="gs-hills" />
        <rect x={x} y={y} width={w} height={h} className="gs-glass" />
      </svg>
      <path d={`M${x + w / 2},${y} V${y + h} M${x},${y + h / 2} H${x + w}`} className="gs-win-bar" />
      <rect x={x - 3} y={y + h + 1.6} width={w + 6} height={2.4} rx={1} className="gs-win-sill" />
      {curtains ? (
        <>
          <path d={`M${x - 6},${y - 5} C${x + 2},${y + h * 0.3} ${x - 2},${y + h * 0.7} ${x + 3},${y + h + 6} L${x - 8},${y + h + 6} Z`} className="gs-curtain" />
          <path d={`M${x + w + 6},${y - 5} C${x + w - 2},${y + h * 0.3} ${x + w + 2},${y + h * 0.7} ${x + w - 3},${y + h + 6} L${x + w + 8},${y + h + 6} Z`} className="gs-curtain" />
          <rect x={x - 10} y={y - 6.5} width={w + 20} height={2} rx={1} className="gs-rod" />
        </>
      ) : null}
    </g>
  );
}

/** Fontaine à eau (bonbonne qui fait des bulles) ou fontaine de parc. */
function Fountain({ outdoor }: { outdoor?: boolean }) {
  if (outdoor)
    return (
      <g className="gs-fountain out">
        <rect x={8} y={FLOOR - 30} width={9} height={30} rx={2} className="gs-stone" />
        <path d={`M4,${FLOOR - 33} h17 l-2,4 h-13 z`} className="gs-stone" />
        <path d={`M15,${FLOOR - 36} q4,-6 7,1`} className="gs-jet" />
      </g>
    );
  return (
    <g className="gs-fountain">
      <rect x={5} y={FLOOR - 30} width={16} height={30} rx={2.5} className="gs-cooler" />
      <rect x={7.5} y={FLOOR - 24} width={11} height={7} rx={1.5} className="gs-cooler-hole" />
      <rect x={11.2} y={FLOOR - 25.5} width={3.6} height={2.6} rx={0.8} className="gs-tap" />
      <path d={`M6.6,${FLOOR - 30} C5.6,${FLOOR - 44} 20.4,${FLOOR - 44} 19.4,${FLOOR - 30} Z`} className="gs-jug" />
      <rect x={10.8} y={FLOOR - 44.6} width={4.4} height={3} rx={0.6} className="gs-jug-neck" />
      <g className="gs-bubbles">
        <circle cx={10} cy={FLOOR - 32} r={0.8} />
        <circle cx={14.5} cy={FLOOR - 33} r={0.6} style={{ animationDelay: '0.9s' }} />
        <circle cx={12.5} cy={FLOOR - 31} r={0.7} style={{ animationDelay: '1.7s' }} />
      </g>
    </g>
  );
}

const Bottle = ({ x, hidden }: { x: number; hidden: boolean }) => (
  <g className={`gs-bottle${hidden ? ' gone' : ''}`} transform={`translate(${x} ${FLOOR - 5.2})`}>
    <rect x={-2.2} y={-5.2} width={4.4} height={10.4} rx={1.8} className="gs-bottle-body" />
    <rect x={-2.2} y={-1.4} width={4.4} height={3.2} className="gs-bottle-label" />
    <rect x={-1.3} y={-7.4} width={2.6} height={2.6} rx={0.7} className="gs-bottle-cap" />
  </g>
);

const Decor = memo(function Decor({ decor, sky }: { decor: Decor; sky: Sky }) {
  const lamps = [40, 160];
  if (decor === 'parc')
    return (
      <g className="gs-decor parc">
        <rect x={0} y={0} width={VW} height={FLOOR} fill="url(#gs-sky)" />
        <SkyBits sky={sky} x={0} y={0} w={VW} h={FLOOR * 0.8} />
        <path d={`M0,${FLOOR - 22} h12 v-14 h8 v8 h10 v-20 h9 v16 h7 v-9 h12 v15 h14 v-24 h10 v12 h9 v-6 h11 v18 h12 v-13 h8 v9 h14 v-17 h9 v11 h12 v-5 h14 v15 V${FLOOR} H0 Z`} className="gs-city" />
        <g className="gs-tree">
          <rect x={30} y={FLOOR - 30} width={3} height={30} rx={1} className="gs-trunk" />
          <circle cx={31.5} cy={FLOOR - 36} r={11} />
          <circle cx={24} cy={FLOOR - 30} r={7} />
          <circle cx={39} cy={FLOOR - 31} r={8} />
        </g>
        <g className="gs-tree">
          <rect x={176} y={FLOOR - 34} width={3.4} height={34} rx={1} className="gs-trunk" />
          <circle cx={177.5} cy={FLOOR - 42} r={13} />
          <circle cx={168} cy={FLOOR - 34} r={8} />
          <circle cx={188} cy={FLOOR - 35} r={9} />
        </g>
        {/* portique de street workout auquel est accroché le minuteur */}
        <g className="gs-frame">
          <rect x={64} y={4} width={3} height={FLOOR - 4} rx={1} />
          <rect x={133} y={4} width={3} height={FLOOR - 4} rx={1} />
          <rect x={60} y={3} width={80} height={3} rx={1.5} />
        </g>
        <rect x={0} y={FLOOR - 4} width={VW} height={VH - FLOOR + 4} className="gs-grass" />
        <path d={`M0,${FLOOR + 3} H${VW}`} className="gs-path" />
        <Fountain outdoor />
      </g>
    );
  if (decor === 'maison')
    return (
      <g className="gs-decor maison">
        <rect x={0} y={0} width={VW} height={FLOOR} className="gs-wall" />
        <g className="gs-paper">
          {Array.from({ length: 20 }, (_, i) => (
            <path key={i} d={`M${i * 10 + 5},0 V${FLOOR - 10}`} />
          ))}
        </g>
        <Win x={30} y={26} w={36} h={50} sky={sky} curtains />
        <g className="gs-lightbeam">
          <path d={`M30,76 L66,76 L96,${FLOOR + 6} L44,${FLOOR + 6} Z`} />
        </g>
        <g className="gs-shelf">
          <rect x={150} y={52} width={38} height={2} rx={1} />
          <rect x={153} y={43} width={3} height={9} rx={0.6} className="b1" />
          <rect x={156.5} y={44.5} width={3} height={7.5} rx={0.6} className="b2" />
          <rect x={160} y={42} width={3.4} height={10} rx={0.6} className="b3" />
          <rect x={164} y={46} width={6} height={6} rx={3} className="b4" />
          <path d={`M176,52 c0,-6 8,-6 8,0`} className="b2" />
        </g>
        <g className="gs-lamp-floor">
          <rect x={194} y={FLOOR - 46} width={1.6} height={46} />
          <path d={`M188,${FLOOR - 46} h14 l-3,-9 h-8 z`} className="gs-shade" />
        </g>
        <rect x={0} y={FLOOR - 10} width={VW} height={2.2} className="gs-base" />
        <rect x={0} y={FLOOR - 8} width={VW} height={VH - FLOOR + 8} className="gs-parquet" />
        <g className="gs-planks">
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${i * 24 + (i % 2) * 8},${FLOOR - 8} l-6,${VH - FLOOR + 8}`} />
          ))}
          <path d={`M0,${FLOOR + 4} H${VW}`} />
        </g>
        <ellipse cx={STATION} cy={FLOOR + 3} rx={58} ry={5} className="gs-rug" />
        <g className="gs-plant">
          <path d={`M178,${FLOOR - 12} h12 l-2,12 h-8 z`} className="gs-pot" />
          <path d={`M184,${FLOOR - 12} c-8,-8 -10,-18 -4,-22 M184,${FLOOR - 12} c4,-10 10,-14 12,-20 M184,${FLOOR - 12} c0,-10 -2,-16 2,-26`} />
        </g>
        <Fountain />
      </g>
    );
  return (
    <g className="gs-decor salle">
      <rect x={0} y={0} width={VW} height={FLOOR} className="gs-wall" />
      <g className="gs-panels">
        {Array.from({ length: 6 }, (_, i) => (
          <rect key={i} x={i * 36 - 6} y={0} width={34} height={FLOOR - 10} />
        ))}
      </g>
      <rect x={0} y={FLOOR - 30} width={VW} height={2.2} className="gs-stripe" />
      <Win x={22} y={16} w={36} h={58} sky={sky} />
      <Win x={142} y={16} w={36} h={58} sky={sky} />
      {sky !== 'night' ? (
        <g className="gs-lightbeam">
          <path d={`M22,74 L58,74 L92,${FLOOR + 6} L40,${FLOOR + 6} Z`} />
          <path d={`M142,74 L178,74 L206,${FLOOR + 6} L160,${FLOOR + 6} Z`} />
        </g>
      ) : null}
      {lamps.map((x) => (
        <g key={x} className="gs-lamp">
          <path d={`M${x},0 V3`} />
          <path d={`M${x - 5},6 L${x - 3},3 h6 l2,3 z`} className="gs-shade" />
          <ellipse cx={x} cy={6.6} rx={4} ry={1.2} className="gs-bulb" />
        </g>
      ))}
      {/* râtelier d'haltères */}
      <g className="gs-rack">
        <rect x={166} y={FLOOR - 26} width={2.4} height={26} rx={1} />
        <rect x={196} y={FLOOR - 26} width={2.4} height={26} rx={1} />
        <rect x={164} y={FLOOR - 24} width={36} height={2} rx={1} />
        <rect x={164} y={FLOOR - 12} width={36} height={2} rx={1} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} className="gs-db" transform={`translate(${170 + i * 8} ${FLOOR - 26.5})`}>
            <rect x={-3} y={-1.8 - i * 0.2} width={2.2} height={3.6 + i * 0.4} rx={0.8} />
            <rect x={-1} y={-0.5} width={2} height={1} />
            <rect x={0.8} y={-1.8 - i * 0.2} width={2.2} height={3.6 + i * 0.4} rx={0.8} />
          </g>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <g key={i} className="gs-db" transform={`translate(${170 + i * 8} ${FLOOR - 14.8})`}>
            <rect x={-3.2} y={-2.6} width={2.4} height={5.2} rx={0.9} />
            <rect x={-1} y={-0.5} width={2} height={1} />
            <rect x={0.8} y={-2.6} width={2.4} height={5.2} rx={0.9} />
          </g>
        ))}
      </g>
      <g className="gs-plates">
        <circle cx={160} cy={FLOOR - 9} r={9} />
        <circle cx={160} cy={FLOOR - 9} r={2} className="hub" />
        <circle cx={154} cy={FLOOR - 7} r={7} className="p2" />
        <circle cx={154} cy={FLOOR - 7} r={1.6} className="hub" />
      </g>
      <rect x={0} y={FLOOR - 10} width={VW} height={2} className="gs-base" />
      <rect x={0} y={FLOOR - 8} width={VW} height={VH - FLOOR + 8} className="gs-floor" />
      <g className="gs-tiles">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M${i * 25},${FLOOR - 8} l-${4 + i},${VH - FLOOR + 8}`} />
        ))}
        <path d={`M0,${FLOOR + 5} H${VW}`} />
      </g>
      <ellipse cx={STATION} cy={FLOOR + 2} rx={62} ry={6} className="gs-spot" />
      <Fountain />
    </g>
  );
});

/** Minuteur LED accroché au mur. */
function WallTimer({ mode, text, label, progress }: { mode: SceneMode; text: string; label: string; progress: number }) {
  return (
    <g className={`gs-timer m-${mode}`} transform="translate(72 4)">
      <path d="M14,-9 V0 M42,-9 V0" className="gs-timer-hang" />
      <rect x={0} y={0} width={56} height={20} rx={3.2} className="gs-timer-box" />
      <rect x={1.8} y={1.8} width={52.4} height={16.4} rx={2.2} className="gs-timer-screen" />
      <text x={28} y={6.4} className="gs-timer-label">
        {label}
      </text>
      <text x={28} y={14.6} className="gs-timer-digits">
        {text}
      </text>
      <rect x={6} y={16} width={44} height={1} rx={0.5} className="gs-timer-track" />
      <rect x={6} y={16} width={44 * Math.min(1, Math.max(0, progress))} height={1} rx={0.5} className="gs-timer-bar" />
    </g>
  );
}

export function GymScene({
  session,
  exIndex,
  mode,
  mirror,
  anim,
  muscles,
  tempo,
  t0,
  paused,
  left,
  dur,
  elapsed,
  label,
  reps,
}: {
  session: SessionPlan;
  exIndex: number;
  nextIndex?: number;
  mode: SceneMode;
  mirror: boolean;
  anim: string;
  muscles?: MuscleId[];
  tempo: number;
  t0: number;
  paused: boolean;
  left: number;
  dur: number;
  elapsed: number;
  label: string;
  reps?: boolean;
}) {
  const docs = useDocs();
  const pick = (gymDoc(docs) as GymDoc).decor;
  const decor: Decor = pick && pick !== 'auto' ? pick : autoDecor(getProgram(docs).equipment);
  const [sky] = useState(skyNow);
  const first = exIndex === 0 && mode === 'prep' && session.exercises.length > 0;
  const segs = useMemo(() => choreo(mode, Math.round(dur), first, anim, mirror), [mode, dur, first, anim, mirror]);
  const [si, setSi] = useState(() => segAt(segs, elapsed));
  const seg = segs[Math.min(si, segs.length - 1)];
  const fig = useRef<SVGGElement>(null);
  const live = useRef({ segs, t0, paused, elapsed });
  live.current = { segs, t0, paused, elapsed };

  // déplacement fluide du mannequin (et changement d'activité au bon moment)
  useEffect(() => {
    let raf = 0;
    let last = -1;
    const tick = (now: number) => {
      const L = live.current;
      const e = L.paused ? L.elapsed : Math.max(0, (now - L.t0) / 1000);
      const i = segAt(L.segs, e);
      const x = xAt(L.segs[i], e);
      fig.current?.setAttribute('transform', `translate(${(x - 64).toFixed(2)} ${FLOOR - 104})`);
      if (i !== last) {
        last = i;
        setSi(i);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [segs]);

  const cycleDecor = () => {
    const i = DECORS.findIndex((d) => d.id === decor);
    const next = DECORS[(i + 1) % DECORS.length].id;
    store.set('gym', { ...gymDoc(store.getDocs()), decor: next });
  };
  const D = DECORS.find((d) => d.id === decor) || DECORS[0];

  const timerText = mode === 'work' && reps ? clock(elapsed) : clock(left);
  const timerLabel = mode === 'work' ? (reps ? 'SÉRIE' : 'EFFORT') : mode === 'prep' ? 'PRÊT ?' : mode === 'side' ? 'AUTRE CÔTÉ' : 'RÉCUP';
  const progress = mode === 'work' && reps ? 1 : dur > 0 ? 1 - left / dur : 0;
  const working = mode === 'work';
  const startX = xAt(seg, elapsed);

  return (
    <div className={`gs d-${decor} s-${sky} m-${mode}`}>
      <svg className="gs-svg" viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={`${D.label} · ${label}`}>
        <defs>
          <SkyDefs sky={sky} />
          <linearGradient id="gs-beam" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="gs-spotg">
            <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <filter id="gs-glow" x="-30%" y="-60%" width="160%" height="220%">
            <feGaussianBlur stdDeviation="0.9" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g className="gs-cam">
        <Decor decor={decor} sky={sky} />
        <Bottle x={26} hidden={!!seg.drink} />
        <WallTimer mode={mode} text={timerText} label={timerLabel} progress={progress} />
        <g className="ath gs-gear" key={anim} transform={`translate(${STATION - 60} ${FLOOR - 94})`}>
          <g transform={working && mirror ? 'translate(120 0) scale(-1 1)' : undefined}>
            <GymGear anim={anim} dropped={!working} />
          </g>
        </g>
        <g ref={fig} transform={`translate(${(startX - 64).toFixed(2)} ${FLOOR - 104})`}>
          <Athlete
            anim={seg.anim}
            muscles={working ? muscles : []}
            tempo={seg.anim === anim ? tempo : 3}
            size={128}
            t0={t0 + (Number.isFinite(seg.from) ? seg.from * 1000 : 0)}
            paused={paused}
            mirror={seg.mirror}
            bare
            fit={false}
            className="gs-fig"
            label={label}
          />
        </g>
        </g>
      </svg>
      <button type="button" className="gs-decor-btn" onClick={cycleDecor} aria-label={`Décor : ${D.label}. Changer de décor`}>
        <D.Icon aria-hidden="true" /> <span>{D.label}</span>
      </button>
    </div>
  );
}
