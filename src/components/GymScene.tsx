// La salle de sport de la séance guidée : le mannequin y fait ses séries avec le matériel adapté,
// un minuteur est accroché au mur, et pendant la récup il va boire à sa gourde près de la fontaine,
// s'étire, puis revient à son poste juste avant la fin du repos.
// Le décor s'adapte au matériel : salle de sport, parc (street workout) ou maison.
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Building2, House, Trees } from 'lucide-react';
import { Athlete, DRINK_CYCLE, GymGear, WALK_SPEED } from './Athlete';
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

/** Étendue du décor : la salle « carte » d'origine, ou toute la salle quand la scène remplit l'écran. */
type Box = { x0: number; x1: number; y0: number; y1: number; top: number };
const COMPACT: Box = { x0: 0, x1: VW, y0: 0, y1: VH, top: 0 };
const wide = (top: number): Box => ({ x0: -280, x1: 480, y0: -340, y1: FLOOR + 340, top });

/** Cadrage plein écran : le mannequin assez grand, le sol en bas pour les commandes, le minuteur au mur. */
function camera(w: number, h: number) {
  const portrait = w < h * 0.9;
  const side = !portrait && w >= 700; // écran horizontal : compteur et programme dans une colonne à droite
  const panel = side ? (w >= 1000 ? 412 : 330) : 0;
  const scale = portrait ? w / Math.max(128, w / 5.2) : Math.min(h / (h < 520 ? 165 : 210), (w - panel) / 200);
  const vw = w / scale;
  const vh = h / scale;
  const top = FLOOR - (portrait ? 0.58 : 0.74) * vh;
  const half = (w - panel) / 2 / scale; // du bord gauche au centre de la zone libre
  const ty = top + 74 / scale; // sous la barre du haut
  const ts = Math.max(1, Math.min(1.8, (24 - ty) / 20));
  return { vw, vh, top, half, ty, ts };
}
const camTarget = (x: number, half: number) => Math.min(STATION, Math.max(x + 28, Math.min(STATION, half)));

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
  if (dur < tw * 2 + DRINK_CYCLE + 5) return [at('rest', false, 0, Infinity)];
  const out: Seg[] = [at('rest', false, 0, 0.8)];
  const go = walk(STATION, DRINK, 0.8);
  out.push(go);
  const drinkEnd = Math.min(go.to + DRINK_CYCLE, dur - tw - 1.6);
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

/** Bouton « décor » pour la barre du haut de la séance (salle → parc → maison). */
export function DecorButton() {
  const docs = useDocs();
  const pick = (gymDoc(docs) as GymDoc).decor;
  const decor: Decor = pick && pick !== 'auto' ? pick : autoDecor(getProgram(docs).equipment);
  const D = DECORS.find((d) => d.id === decor) || DECORS[0];
  const next = () => {
    const i = DECORS.findIndex((d) => d.id === decor);
    store.set('gym', { ...gymDoc(store.getDocs()), decor: DECORS[(i + 1) % DECORS.length].id });
  };
  return (
    <button type="button" className="icon-btn gs-decor-top" onClick={next} aria-label={`Décor : ${D.label}. Changer de décor`} title={D.label}>
      <D.Icon />
    </button>
  );
}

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

const Decor = memo(function Decor({ decor, sky, box }: { decor: Decor; sky: Sky; box: Box }) {
  const { x0, x1, y0, y1, top } = box;
  const W = x1 - x0;
  const big = x0 < 0;
  const range = (start: number, step: number) => {
    const out: number[] = [];
    for (let x = start + Math.ceil((x0 - start) / step) * step; x <= x1; x += step) out.push(x);
    return out;
  };
  const wins = big ? range(22, 120) : [22, 142];
  const lamps = big ? range(40, 120) : [40, 160];
  const lampY = big ? top + 2 : 0;
  if (decor === 'parc')
    return (
      <g className="gs-decor parc">
        <rect x={x0} y={y0} width={W} height={FLOOR - y0} fill="url(#gs-sky)" />
        <SkyBits sky={sky} x={0} y={big ? top : 0} w={VW} h={(FLOOR - (big ? top : 0)) * 0.8} />
        {(big ? range(0, 200) : [0]).map((cx) => (
          <path key={cx} transform={`translate(${cx} 0)`} d={`M0,${FLOOR - 22} h12 v-14 h8 v8 h10 v-20 h9 v16 h7 v-9 h12 v15 h14 v-24 h10 v12 h9 v-6 h11 v18 h12 v-13 h8 v9 h14 v-17 h9 v11 h12 v-5 h14 v15 V${FLOOR} H0 Z`} className="gs-city" />
        ))}
        {(big ? range(0, 200) : [0]).map((cx) => (
          <g key={cx} transform={`translate(${cx} 0)`}>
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
          </g>
        ))}
        {/* portique de street workout auquel est accroché le minuteur */}
        <g className="gs-frame">
          <rect x={64} y={4} width={3} height={FLOOR - 4} rx={1} />
          <rect x={133} y={4} width={3} height={FLOOR - 4} rx={1} />
          <rect x={60} y={3} width={80} height={3} rx={1.5} />
        </g>
        <rect x={x0} y={FLOOR - 4} width={W} height={y1 - FLOOR + 4} className="gs-grass" />
        <path d={`M${x0},${FLOOR + 3} H${x1}`} className="gs-path" />
        <Fountain outdoor />
      </g>
    );
  if (decor === 'maison')
    return (
      <g className="gs-decor maison">
        <rect x={x0} y={y0} width={W} height={FLOOR - y0} className="gs-wall" />
        <g className="gs-paper">
          {range(5, 10).map((x) => (
            <path key={x} d={`M${x},${y0} V${FLOOR - 10}`} />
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
        {big ? (
          <g className="gs-sofa">
            <rect x={222} y={FLOOR - 30} width={70} height={14} rx={6} />
            <rect x={216} y={FLOOR - 22} width={82} height={16} rx={5} className="seat" />
            <rect x={212} y={FLOOR - 26} width={12} height={22} rx={5} />
            <rect x={290} y={FLOOR - 26} width={12} height={22} rx={5} />
            <rect x={228} y={FLOOR - 32} width={16} height={12} rx={4} className="pillow" />
          </g>
        ) : null}
        {big ? <Win x={-110} y={26} w={36} h={50} sky={sky} curtains /> : null}
        <rect x={x0} y={FLOOR - 10} width={W} height={2.2} className="gs-base" />
        <rect x={x0} y={FLOOR - 8} width={W} height={y1 - FLOOR + 8} className="gs-parquet" />
        <g className="gs-planks">
          {range(0, 24).map((x, i) => (
            <path key={x} d={`M${x + (i % 2) * 8},${FLOOR - 8} L${STATION + (x + (i % 2) * 8 - STATION) * (big ? 2.4 : 1.03)},${big ? y1 : VH}`} />
          ))}
          <path d={`M${x0},${FLOOR + 4} H${x1}`} />
          {big ? <path d={`M${x0},${FLOOR + 16} H${x1} M${x0},${FLOOR + 36} H${x1} M${x0},${FLOOR + 66} H${x1}`} /> : null}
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
      <rect x={x0} y={y0} width={W} height={FLOOR - y0} className="gs-wall" />
      <g className="gs-panels">
        {range(-6, 36).map((x) => (
          <rect key={x} x={x} y={y0} width={34} height={FLOOR - 10 - y0} />
        ))}
      </g>
      <rect x={x0} y={FLOOR - 30} width={W} height={2.2} className="gs-stripe" />
      {big ? <rect x={x0} y={FLOOR - 26} width={W} height={0.8} className="gs-stripe two" /> : null}
      {wins.map((x) => (
        <Win key={x} x={x} y={16} w={36} h={58} sky={sky} />
      ))}
      {sky !== 'night' ? (
        <g className="gs-lightbeam">
          {wins.map((x) => (
            <path key={x} d={`M${x},74 L${x + 36},74 L${x + 64},${FLOOR + 6} L${x + 18},${FLOOR + 6} Z`} />
          ))}
        </g>
      ) : null}
      {lamps.map((x) => (
        <g key={x} className="gs-lamp">
          <path d={`M${x},${y0} V${lampY + 3}`} />
          <path d={`M${x - 5},${lampY + 6} L${x - 3},${lampY + 3} h6 l2,3 z`} className="gs-shade" />
          <ellipse cx={x} cy={lampY + 6.6} rx={4} ry={1.2} className="gs-bulb" />
        </g>
      ))}
      {big ? (
        <>
          <g className="gs-door">
            <rect x={-74} y={FLOOR - 62} width={34} height={62} rx={2} />
            <rect x={-70} y={FLOOR - 58} width={26} height={30} rx={1.5} className="glass" />
            <circle cx={-46} cy={FLOOR - 30} r={1.4} className="knob" />
            <rect x={-72} y={FLOOR - 74} width={30} height={8} rx={2} className="sign" />
            <text x={-57} y={FLOOR - 68.4} className="gs-sign">
              VESTIAIRES
            </text>
          </g>
          <g className="gs-lockers">
            {[0, 1, 2, 3, 4].map((i) => (
              <g key={i} transform={`translate(${-190 + i * 20} ${FLOOR - 64})`}>
                <rect width={19} height={64} rx={1.5} />
                <rect x={3} y={6} width={13} height={1.2} className="slot" />
                <rect x={3} y={9} width={13} height={1.2} className="slot" />
                <rect x={14} y={28} width={1.6} height={6} rx={0.8} className="handle" />
              </g>
            ))}
          </g>
          <g className="gs-kbs">
            {[0, 1, 2, 3].map((i) => (
              <g key={i} transform={`translate(${212 + i * 9} ${FLOOR})`} className={`k${i}`}>
                <path d={`M-2.4,${-6.6 - i * 0.6} a2.6,2.6 0 0 1 4.8,0`} className="h" />
                <circle cy={-3.2 - i * 0.3} r={3.2 + i * 0.3} />
              </g>
            ))}
          </g>
          <g className="gs-bench-bg">
            <rect x={258} y={FLOOR - 16} width={40} height={4.5} rx={2} className="pad" />
            <rect x={262} y={FLOOR - 11.5} width={2.6} height={11.5} rx={1} />
            <rect x={291} y={FLOOR - 11.5} width={2.6} height={11.5} rx={1} />
          </g>
          <g className="gs-cage">
            <rect x={320} y={FLOOR - 92} width={3} height={92} rx={1} />
            <rect x={366} y={FLOOR - 92} width={3} height={92} rx={1} />
            <rect x={318} y={FLOOR - 94} width={53} height={3} rx={1.5} />
            <rect x={316} y={FLOOR - 50} width={57} height={2.4} rx={1.2} className="bar" />
            <circle cx={314} cy={FLOOR - 48.8} r={6} className="plate" />
            <circle cx={375} cy={FLOOR - 48.8} r={6} className="plate" />
          </g>
          <g className="gs-plants">
            <path d={`M-28,${FLOOR - 10} h10 l-2,10 h-6 z`} className="pot" />
            <path d={`M-23,${FLOOR - 10} c-6,-6 -8,-14 -3,-18 M-23,${FLOOR - 10} c3,-8 8,-11 10,-16 M-23,${FLOOR - 10} c0,-8 -1,-13 1,-20`} />
          </g>
        </>
      ) : null}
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
      <rect x={x0} y={FLOOR - 10} width={W} height={2} className="gs-base" />
      <rect x={x0} y={FLOOR - 8} width={W} height={y1 - FLOOR + 8} className="gs-floor" />
      <g className="gs-tiles">
        {(big ? range(0, 25) : Array.from({ length: 9 }, (_, i) => i * 25)).map((x, i) => (
          <path key={x} d={big ? `M${x},${FLOOR - 8} L${STATION + (x - STATION) * 2.6},${y1}` : `M${x},${FLOOR - 8} l-${4 + i},${VH - FLOOR + 8}`} />
        ))}
        <path d={`M${x0},${FLOOR + 5} H${x1}`} />
        {big ? <path d={`M${x0},${FLOOR + 18} H${x1} M${x0},${FLOOR + 40} H${x1} M${x0},${FLOOR + 74} H${x1}`} /> : null}
      </g>
      <ellipse cx={STATION} cy={FLOOR + 2} rx={62} ry={6} className="gs-spot" />
      {big ? <ellipse cx={STATION} cy={FLOOR + 4} rx={90} ry={16} className="gs-spot wide" /> : null}

      <Fountain />
    </g>
  );
});

/** Minuteur LED accroché au mur. */
function WallTimer({ mode, text, label, progress, y = 4, k = 1 }: { mode: SceneMode; text: string; label: string; progress: number; y?: number; k?: number }) {
  return (
    <g className={`gs-timer m-${mode}`} transform={`translate(${STATION - 28 * k} ${y}) scale(${k})`}>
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
  full = false,
  timerLabel: tLabel,
  timerText: tText,
  decor: decorOverride,
  chrome = true,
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
  full?: boolean; // la salle remplit tout l'écran (caméra qui suit le mannequin)
  timerLabel?: string; // texte du minuteur mural imposé (carte de la séance du jour)
  timerText?: string;
  decor?: Decor; // décor imposé
  chrome?: boolean; // bouton de décor dans la scène
}) {
  const docs = useDocs();
  const pick = (gymDoc(docs) as GymDoc).decor;
  const decor: Decor = decorOverride || (pick && pick !== 'auto' ? pick : autoDecor(getProgram(docs).equipment));
  const [sky] = useState(skyNow);
  const first = exIndex === 0 && mode === 'prep' && session.exercises.length > 0;
  const segs = useMemo(() => choreo(mode, Math.round(dur), first, anim, mirror), [mode, dur, first, anim, mirror]);
  const [si, setSi] = useState(() => segAt(segs, elapsed));
  const seg = segs[Math.min(si, segs.length - 1)];
  const fig = useRef<SVGGElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    if (!full || !host.current) return;
    const el = host.current;
    const read = () => setSize((o) => (o && o.w === el.clientWidth && o.h === el.clientHeight ? o : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(read) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [full]);
  const cam = useMemo(() => (full && size && size.w > 0 && size.h > 0 ? camera(size.w, size.h) : null), [full, size]);
  const box = useMemo(() => (cam ? wide(cam.top) : COMPACT), [cam]);
  const live = useRef({ segs, t0, paused, elapsed, cam });
  live.current = { segs, t0, paused, elapsed, cam };
  const camX = useRef<number | null>(null);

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
      // caméra qui suit le mannequin (plein écran)
      const c = L.cam;
      if (c && svg.current) {
        const target = camTarget(x, c.half);
        camX.current = camX.current === null ? target : camX.current + (target - camX.current) * 0.08;
        svg.current.setAttribute('viewBox', `${(camX.current - c.half).toFixed(2)} ${c.top.toFixed(2)} ${c.vw.toFixed(2)} ${c.vh.toFixed(2)}`);
      }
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

  const timerText = tText ?? (mode === 'work' && reps ? clock(elapsed) : clock(left));
  const timerLabel = tLabel ?? (mode === 'work' ? (reps ? 'SÉRIE' : 'EFFORT') : mode === 'prep' ? 'PRÊT ?' : mode === 'side' ? 'AUTRE CÔTÉ' : 'RÉCUP');
  const progress = mode === 'work' && reps ? 1 : dur > 0 ? 1 - left / dur : 0;
  const working = mode === 'work';
  const startX = xAt(seg, elapsed);

  return (
    <div className={`gs d-${decor} s-${sky} m-${mode}${full ? ' full' : ''}`} ref={host}>
      <svg
        ref={svg}
        className="gs-svg"
        viewBox={cam ? `${(camX.current ?? camTarget(startX, cam.half)) - cam.half} ${cam.top} ${cam.vw} ${cam.vh}` : `0 0 ${VW} ${VH}`}
        preserveAspectRatio={full ? 'xMidYMid slice' : undefined}
        role="img"
        aria-label={`${D.label} · ${label}`}
      >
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
        <Decor decor={decor} sky={sky} box={box} />
        <Bottle x={26} hidden={!!seg.drink} />
        <WallTimer mode={mode} text={timerText} label={timerLabel} progress={progress} y={cam ? cam.ty : 4} k={cam ? cam.ts : 1} />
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
      {full || !chrome ? null : (
        <button type="button" className="gs-decor-btn" onClick={cycleDecor} aria-label={`Décor : ${D.label}. Changer de décor`}>
          <D.Icon aria-hidden="true" /> <span>{D.label}</span>
        </button>
      )}
    </div>
  );
}
