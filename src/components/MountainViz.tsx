// Objectifs en expédition : chaque objectif est un alpiniste qui gravit le Mont Équilibre.
// Le sentier passe par 3 camps (25, 50, 75 %), l'altitude suit l'avancement,
// et chaque objectif atteint plante son drapeau au sommet.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flag, Minus, Mountain, Pencil, Tent, X } from 'lucide-react';
import { Confetti } from './Fun';
import { goalStep } from './GoalViz';
import { goalProgress } from '../lib/data';
import { addDays, diffDays, shortDate, todayKey } from '../lib/date';
import { num } from '../lib/format';
import { goalStyle } from '../lib/icons';
import { GOAL_CAT_LABEL } from '../lib/labels';
import type { Goal } from '../lib/types';

export const SUMMIT_M = 4000;
export const CAMPS = [0.25, 0.5, 0.75];
export const altitudeOf = (p: number) => Math.round((p * SUMMIT_M) / 10) * 10;
export const campOf = (p: number) => (p >= 1 ? 4 : CAMPS.filter((c) => p >= c).length);
const CAMP_NAME = ['Camp de base', 'Camp 1', 'Camp 2', 'Camp 3', 'Sommet'];
const fmtAlt = (m: number) => `${m.toLocaleString('fr-FR')} m`;

/* =================================================================
   Le moment de la journée (le ciel suit l'heure)
   ================================================================= */
export type DayPhase = 'aube' | 'jour' | 'couchant' | 'nuit';
const phaseAt = (d = new Date()): DayPhase => {
  const h = d.getHours() + d.getMinutes() / 60;
  return h < 5.5 || h >= 21.5 ? 'nuit' : h < 8.5 ? 'aube' : h < 17.5 ? 'jour' : 'couchant';
};
export function useDayPhase(): DayPhase {
  const [p, setP] = useState(phaseAt);
  useEffect(() => {
    const t = window.setInterval(() => setP(phaseAt()), 5 * 60000);
    return () => window.clearInterval(t);
  }, []);
  return p;
}

/* =================================================================
   La météo de l'expédition : le rythme réel comparé à l'échéance
   ================================================================= */
export type Weather = 'soleil' | 'nuages' | 'tempete';
const rate = (v: number) => num(v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);
export function paceOf(g: Goal, today: string = todayKey()) {
  const left = Math.max(0, g.target - g.current);
  const days = Math.max(1, diffDays(g.createdAt, today));
  const pace = g.current / days;
  const daysLeft = g.deadline ? diffDays(today, g.deadline) : null;
  const need = daysLeft !== null && daysLeft > 0 ? left / daysLeft : null;
  const eta = pace > 0 && left > 0 ? addDays(today, Math.ceil(left / pace)) : null;
  let w: Weather;
  if (g.doneAt) w = 'soleil';
  else if (daysLeft !== null && daysLeft < 0) w = 'tempete';
  else if (need !== null) w = pace >= need ? 'soleil' : pace >= need * 0.6 ? 'nuages' : 'tempete';
  else w = pace > 0 ? 'soleil' : 'nuages';
  let text: string;
  if (w === 'soleil') text = eta ? `Beau temps · à ce rythme, sommet le ${shortDate(eta)}` : 'Beau temps sur l’expédition';
  else if (w === 'nuages') text = need !== null ? `Nuageux · il faudrait ${rate(need)} ${g.unit} par jour (tu en fais ${rate(pace)})` : 'Nuageux · pas encore de pas : on démarre ?';
  else text = daysLeft !== null && daysLeft < 0 ? 'Tempête · l’échéance est passée, repousse-la ou accélère' : `Tempête · il faut ${rate(need || 0)} ${g.unit} par jour pour arriver à temps`;
  return { pace, need, eta, daysLeft, w, text };
}

/** Petit pictogramme météo (soleil, nuage, orage), centré sur (0, 0). */
function WeatherGlyph({ w, s = 1 }: { w: Weather; s?: number }) {
  return (
    <g className={`wgl w-${w}`} transform={`scale(${s})`}>
      {w === 'soleil' ? (
        <>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="0" y1="-8.5" x2="0" y2="-11.5" transform={`rotate(${a})`} className="wgl-ray" />
          ))}
          <circle r="6" className="wgl-sun" />
        </>
      ) : (
        <>
          <path d="M-9,4 C-12,4 -12,-2 -8,-2 C-8,-7 -1,-9 2,-5 C5,-8 11,-6 10,-1 C14,-1 14,4 10,4 Z" className="wgl-cloud" />
          {w === 'tempete' ? <path d="M1,4 l-4,7 h3.6 l-2,6 6,-8 h-3.6 l2,-5 Z" className="wgl-bolt" /> : null}
        </>
      )}
    </g>
  );
}

/** Les grands sommets du monde, pour mesurer l'altitude cumulée. */
const PEAKS = [
  { n: 'Puy de Dôme', h: 1465 },
  { n: 'Mont Blanc', h: 4806 },
  { n: 'Kilimandjaro', h: 5895 },
  { n: 'Aconcagua', h: 6961 },
  { n: 'Everest', h: 8849 },
];
export function AltitudeLadder({ goals }: { goals: Goal[] }) {
  const total = goals.reduce((a, g) => a + altitudeOf(goalProgress(g)), 0);
  const passed = [...PEAKS].reverse().find((p) => total >= p.h);
  const next = PEAKS.find((p) => total < p.h);
  const ever = Math.floor(total / 8849);
  const top = 8849 * 1.16;
  const sx = (i: number) => 40 + i * 70;
  const sy = (h: number) => 150 - (Math.min(h, top) / top) * 130;
  const you = sy(Math.min(total, 8849 * 1.08));
  return (
    <section className="card alad">
      <div className="alad-txt">
        <h2 className="card-title">
          <Mountain aria-hidden="true" /> Altitude cumulée
        </h2>
        <p className="alad-big">{fmtAlt(total)}</p>
        <p className="alad-sub">
          {ever >= 1
            ? `L’équivalent de ${ever > 1 ? `${ever} Everest` : 'l’Everest'} ! Prochain palier : ${ever + 1} Everest (${fmtAlt((ever + 1) * 8849)}).`
            : passed
              ? `Plus haut que le ${passed.n} (${fmtAlt(passed.h)}) !${next ? ` Prochain sommet : le ${next.n}, encore ${fmtAlt(next.h - total)}.` : ''}`
              : next
                ? `Prochain sommet : le ${next.n}, encore ${fmtAlt(next.h - total)}.`
                : ''}
        </p>
        <p className="muted small">Toutes tes expéditions additionnées : chaque sommet conquis compte {fmtAlt(SUMMIT_M)}.</p>
      </div>
      <svg viewBox="0 0 400 170" className="alad-svg" aria-hidden="true">
        {PEAKS.map((p, i) => {
          const y = sy(p.h);
          const on = total >= p.h;
          return (
            <g key={p.n} className={`alad-p${on ? ' on' : ''}`}>
              <path d={`M${sx(i) - 34},152 L${sx(i)},${y} L${sx(i) + 34},152 Z`} />
              <path d={`M${sx(i) - 9},${y + 13} L${sx(i)},${y} L${sx(i) + 9},${y + 13} L${sx(i) + 4},${y + 10} L${sx(i)},${y + 15} L${sx(i) - 4},${y + 10} Z`} className="alad-snow" />
              <text x={sx(i)} y="166" className="alad-n">
                {p.n}
              </text>
            </g>
          );
        })}
        <line x1="4" x2="396" y1={you} y2={you} className="alad-you" />
        <g transform={`translate(372 ${you})`}>
          <Climber color="var(--c-goals)" cheer={!!passed} scale={1} />
        </g>
        <text x="8" y={you - 6} className="alad-yt">
          Toi · {fmtAlt(total)}
          {ever >= 1 ? ` · ${ever} × l’Everest` : ''}
        </text>
      </svg>
    </section>
  );
}

/* =================================================================
   Le décor : le ciel suit l'heure (aube, jour, couchant, nuit étoilée)
   ================================================================= */
const SKY_STARS = Array.from({ length: 70 }, (_, i) => ({ x: (((Math.sin((i + 1) * 12.9898) * 43758.5453) % 1) + 1) % 1, y: (((Math.sin((i + 1) * 78.233) * 43758.5453) % 1) + 1) % 1, r: 0.8 + ((i * 7) % 10) / 6 }));
export function MountainBackdrop({ phase = 'aube' }: { phase?: DayPhase }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.querySelector<HTMLElement>('.backdrop') || document.body), []);
  if (!host) return null;
  return createPortal(
    <div className={`mtb t-${phase}`} aria-hidden="true">
      <svg className="mtb-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax slice">
        <g className="mtb-stars">
          {SKY_STARS.map((st, i) => (
            <circle key={i} cx={st.x * 1000} cy={st.y * 520} r={st.r} style={{ animationDelay: `-${(i % 7) * 0.6}s` }} />
          ))}
        </g>
        {[
          ['ns-m-port', 640, 170],
          ['ns-m-land', 800, 440],
        ].map(([c, x, y]) => (
          <g key={c} className={`mtb-moon ${c}`} transform={`translate(${x} ${y})`}>
            <circle r="70" className="mtb-moon-glow" />
            <path d="M8,-34 A34,34 0 1 0 8,34 A25,29 0 1 1 8,-34 Z" className="mtb-moon-disc" />
          </g>
        ))}
        <defs>
          <radialGradient id="mtb-sun">
            <stop offset="0" stopColor="#fff6d6" />
            <stop offset="0.35" stopColor="#ffd38a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ff9a7a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="720" cy="560" r="260" fill="url(#mtb-sun)" className="mtb-sun" />
        <path d="M0,640 L120,520 L210,590 L330,470 L440,560 L560,430 L680,540 L790,450 L900,530 L1000,470 L1000,1000 L0,1000 Z" className="mtb-far" />
        <path d="M0,720 L90,640 L200,700 L300,610 L420,690 L520,620 L640,700 L760,630 L880,700 L1000,640 L1000,1000 L0,1000 Z" className="mtb-mid" />
        <path d="M0,800 C120,760 240,790 360,770 C500,745 620,790 760,770 C860,755 940,770 1000,760 L1000,1000 L0,1000 Z" className="mtb-near" />
        <g className="mtb-clouds">
          <path d="M0,40 C0,22 18,14 32,20 C38,4 64,0 76,14 C90,6 112,12 114,30 C130,30 140,40 136,52 L4,52 C-2,50 -2,44 0,40 Z" transform="translate(0 200) scale(2.2)" />
          <path d="M0,40 C0,22 18,14 32,20 C38,4 64,0 76,14 C90,6 112,12 114,30 C130,30 140,40 136,52 L4,52 C-2,50 -2,44 0,40 Z" transform="translate(0 330) scale(1.4)" className="c2" />
        </g>
        <g className="mtb-birds">
          <path d="M0,0 q6,-6 12,0 q6,-6 12,0" transform="translate(260 260)" />
          <path d="M0,0 q5,-5 10,0 q5,-5 10,0" transform="translate(300 245)" />
          <path d="M0,0 q4,-4 8,0 q4,-4 8,0" transform="translate(285 285)" />
        </g>
      </svg>
    </div>,
    host,
  );
}

/* =================================================================
   Le grand sentier : de la base au sommet, avec camps et alpinistes
   ================================================================= */
const TRAIL: [number, number][] = [
  [140, 612],
  [380, 578],
  [250, 522],
  [462, 470],
  [330, 410],
  [522, 356],
  [420, 298],
  [566, 244],
  [500, 194],
  [588, 142],
  [600, 84],
];
const SEG = TRAIL.slice(1).map((p, i) => Math.hypot(p[0] - TRAIL[i][0], p[1] - TRAIL[i][1]));
const TOTAL = SEG.reduce((a, b) => a + b, 0);
/** Point du sentier à une fraction `p` (0 → 1), et le sens de la marche. */
function trailAt(p: number): { x: number; y: number; dir: number } {
  let d = Math.max(0, Math.min(1, p)) * TOTAL;
  for (let i = 0; i < SEG.length; i++) {
    if (d <= SEG[i] || i === SEG.length - 1) {
      const t = SEG[i] ? Math.min(1, d / SEG[i]) : 0;
      const a = TRAIL[i];
      const b = TRAIL[i + 1];
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dir: b[0] >= a[0] ? 1 : -1 };
    }
    d -= SEG[i];
  }
  return { x: TRAIL[TRAIL.length - 1][0], y: TRAIL[TRAIL.length - 1][1], dir: 1 };
}

/** Un alpiniste : veste et sac à la couleur de l'objectif, bâton de marche, bonnet. */
function Climber({ color, dir = 1, n, cheer = false, scale = 1 }: { color: string; dir?: number; n?: number; cheer?: boolean; scale?: number }) {
  return (
    <g className={`clb${cheer ? ' cheer' : ''}`} transform={`scale(${dir * scale} ${scale})`}>
      <ellipse cx="0" cy="1" rx="8" ry="2.2" className="clb-shadow" />
      <g className="clb-body">
        <path d="M-1,-12 L-4,0 M2,-12 L5,-1" className="clb-leg" />
        <rect x="-8" y="-23" width="6" height="11" rx="2.5" fill={color} className="clb-pack" />
        <rect x="-3.5" y="-24" width="8" height="13" rx="3.5" fill={color} />
        <path d="M4,-18 L10,0" className="clb-pole" />
        <circle cx="1" cy="-28" r="4.4" className="clb-skin" />
        <path d="M-3.4,-29 C-3.4,-34 5.4,-34 5.4,-29 Z" fill={color} className="clb-hat" />
        <circle cx="1" cy="-34" r="1.6" className="clb-pom" />
        {cheer ? <path d="M3,-21 L9,-31" className="clb-arm" /> : null}
      </g>
      {n ? (
        <g transform={`scale(${dir} 1) translate(0 -46)`}>
          <circle r="8" fill={color} className="clb-badge" />
          <text y="3.5" className="clb-n">
            {n}
          </text>
        </g>
      ) : null}
    </g>
  );
}

function SummitFlag({ color, x, y, i }: { color: string; x: number; y: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="smf" style={{ animationDelay: `${-i * 0.4}s` }}>
      <line x1="0" y1="0" x2="0" y2="-34" className="smf-pole" />
      <path d="M0,-34 C8,-36 14,-30 22,-32 L22,-20 C14,-18 8,-24 0,-22 Z" fill={color} className="smf-cloth" />
    </g>
  );
}

/** Vrai sur un écran étroit (téléphone en portrait) : on zoome sur le sentier. */
function useNarrow() {
  const q = '(max-width: 699px)';
  const [n, setN] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setN(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return n;
}

const SNOW = Array.from({ length: 22 }, (_, i) => ({ x: 470 + ((i * 53) % 260), d: 4 + (i % 5), t: -((i * 1.3) % 6), r: 1.2 + (i % 3) * 0.7 }));

export function Ascent({ goals, onPick }: { goals: Goal[]; onPick: (id: string) => void }) {
  const narrow = useNarrow();
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    if (!sel) return;
    const t = window.setTimeout(() => setSel(null), 6000);
    return () => window.clearTimeout(t);
  }, [sel]);
  const vb = narrow ? [74, 0, 650, 660] : [0, 0, 1000, 660];
  const top = Math.max(0, ...goals.filter((g) => !g.doneAt).map(goalProgress));
  const active = goals.filter((g) => !g.doneAt);
  const done = goals.filter((g) => g.doneAt).slice(-9);
  // les alpinistes proches s'écartent un peu pour ne pas se cacher
  const placed = active.map((g, i) => ({ g, i, p: goalProgress(g) })).sort((a, b) => a.p - b.p);
  const shifts = new Map<string, number>();
  placed.forEach((c, k) => {
    let s = 0;
    for (let j = 0; j < k; j++) if (Math.abs(placed[j].p - c.p) < 0.05) s++;
    shifts.set(c.g.id, s);
  });
  const trail = TRAIL.map((p) => p.join(',')).join(' ');
  return (
    <section className="asc" aria-label="L’ascension de tes objectifs">
      <svg viewBox={vb.join(' ')} className={`asc-svg${narrow ? ' narrow' : ''}`} role="img" aria-label={`${active.length} objectifs en cours d’ascension, ${goals.length - active.length} sommets atteints`}>
        <defs>
          <linearGradient id="asc-rock" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#8c7fb8" />
            <stop offset="0.55" stopColor="#5d5290" />
            <stop offset="1" stopColor="#3b3466" />
          </linearGradient>
          <linearGradient id="asc-rock2" x1="1" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#6d62a0" />
            <stop offset="1" stopColor="#2f2a55" />
          </linearGradient>
          <linearGradient id="asc-snow" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#dfe6ff" />
          </linearGradient>
          <linearGradient id="asc-grass" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#4fae7a" />
            <stop offset="1" stopColor="#2a6e4e" />
          </linearGradient>
          <radialGradient id="asc-lamp">
            <stop offset="0" stopColor="#ffe39a" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* le Mont Équilibre et son voisin */}
        <path d="M640,660 L860,236 L1000,420 L1000,660 Z" fill="url(#asc-rock2)" />
        <path d="M816,322 L860,236 L902,292 L880,286 L866,306 L848,296 Z" fill="url(#asc-snow)" />
        <path d="M40,660 L600,60 L1000,560 L1000,660 Z" fill="url(#asc-rock)" />
        <path d="M600,60 L1000,560 L1000,660 L760,660 C820,520 700,330 600,60 Z" className="asc-shade" />
        <path d="M600,60 L700,186 L676,180 L656,214 L632,190 L604,226 L584,196 L560,214 L540,178 L512,196 Z" fill="url(#asc-snow)" />
        <path d="M0,660 L0,600 C120,570 220,600 330,585 C460,568 560,610 700,600 C820,592 920,610 1000,600 L1000,660 Z" fill="url(#asc-grass)" />
        {/* la neige soufflée au sommet */}
        <g className="asc-snowfall">
          {SNOW.map((f, i) => (
            <circle key={i} cx={f.x} cy="40" r={f.r} style={{ animationDuration: `${f.d}s`, animationDelay: `${f.t}s` }} />
          ))}
        </g>
        {/* le sentier en lacets */}
        <polyline points={trail} className="asc-trail-bg" />
        <polyline points={trail} className="asc-trail" />
        {/* les camps */}
        {CAMPS.map((c, i) => {
          const t = trailAt(c);
          return (
            <g key={c} transform={`translate(${t.x + (t.dir > 0 ? -62 : 62)} ${t.y + 2})`} className={`asc-camp${top >= c ? ' lit' : ''}`}>
              <circle cy="-8" r="26" fill="url(#asc-lamp)" className="asc-lantern" />
              <path d="M-14,0 L0,-20 L14,0 Z" className={`asc-tent t${i}`} />
              <path d="M0,-20 L0,0" className="asc-tent-line" />
              <text y="17" className="asc-camp-t">
                {CAMP_NAME[i + 1]}
              </text>
              <text y="32" className="asc-camp-t alt">
                {fmtAlt(altitudeOf(c))}
              </text>
            </g>
          );
        })}
        <g transform="translate(152 640)" className="asc-camp lit">
          {/* feu de camp et sa fumée */}
          <g transform="translate(34 -2)">
            <circle cy="-6" r="20" fill="url(#asc-lamp)" className="asc-lantern" />
            <path d="M-7,0 L7,-3 M-7,-3 L7,0" className="asc-log" />
            <path d="M0,-16 C5,-10 5,-5 0,-2 C-5,-5 -5,-10 0,-16 Z" className="asc-fire" />
            <circle cy="-24" r="4" className="asc-smoke" />
            <circle cy="-24" r="3" className="asc-smoke s2" />
          </g>
          <path d="M-16,0 L0,-22 L16,0 Z" className="asc-tent t3" />
          <text y="14" className="asc-camp-t">
            Camp de base
          </text>
        </g>
        {/* le sommet et les drapeaux des objectifs atteints */}
        <text x="600" y="24" className="asc-summit-t">
          Sommet · {fmtAlt(SUMMIT_M)}
        </text>
        {done.map((g, i) => (
          <SummitFlag key={g.id} color={goalStyle(g.category).color} x={600 + (i % 2 ? 1 : -1) * (8 + Math.floor(i / 2) * 14)} y={70 + Math.floor(i / 2) * 9} i={i} />
        ))}
        {/* les pins du premier plan */}
        <g className="asc-pines">
          {[30, 70, 880, 930, 970].map((x, i) => (
            <path key={i} d={`M${x},${640 - (i % 2) * 12} l-18,-2 l18,-50 l18,50 Z`} />
          ))}
        </g>
        {/* un banc de nuages traverse la montagne à mi-hauteur */}
        <g className="asc-clouds">
          <path d="M0,40 C0,22 18,14 32,20 C38,4 64,0 76,14 C90,6 112,12 114,30 C130,30 140,40 136,52 L4,52 C-2,50 -2,44 0,40 Z" transform="translate(0 300) scale(1.6)" />
          <path d="M0,40 C0,22 18,14 32,20 C38,4 64,0 76,14 C90,6 112,12 114,30 C130,30 140,40 136,52 L4,52 C-2,50 -2,44 0,40 Z" transform="translate(0 210) scale(1.1)" className="c2" />
        </g>
        {/* l'aigle qui tourne autour du pic */}
        <g className="asc-eagle">
          <path d="M-14,0 C-8,-6 -3,-6 0,-1 C3,-6 8,-6 14,0 C8,-3 3,-2 0,2 C-3,-2 -8,-3 -14,0 Z">
            <animateMotion dur="26s" repeatCount="indefinite" path="M600,150 C760,150 820,60 700,30 C600,5 470,40 460,110 C450,170 520,150 600,150 Z" />
          </path>
        </g>
        {/* les alpinistes */}
        {placed.map(({ g, i, p }) => {
          const t = trailAt(p);
          const s = shifts.get(g.id) || 0;
          const sc = narrow ? 1.9 : 1.5;
          const x = t.x + s * 16 * -t.dir;
          return (
            <g
              key={g.id}
              style={{ transform: `translate(${x}px, ${t.y}px)` }}
              className={`asc-c${sel === g.id ? ' sel' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${g.title} : ${Math.round(p * 100)} %, ${fmtAlt(altitudeOf(p))}`}
              onClick={() => setSel(sel === g.id ? null : g.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSel(g.id)}
            >
              <rect x={-14 * sc} y={-56 * sc} width={28 * sc} height={58 * sc} className="clb-hit" />
              <Climber color={goalStyle(g.category).color} dir={t.dir} n={i + 1} cheer={p >= 0.9} scale={sc} />
              <g transform={`translate(${16 * sc} ${-50 * sc})`}>
                <WeatherGlyph w={paceOf(g).w} s={narrow ? 1.25 : 1} />
              </g>
            </g>
          );
        })}
      </svg>
      {(() => {
        const g = sel ? active.find((x) => x.id === sel) : null;
        if (!g) return null;
        const t = trailAt(goalProgress(g));
        const pc = paceOf(g);
        const left = ((t.x - vb[0]) / vb[2]) * 100;
        return (
          <div className="asc-bub" style={{ left: `clamp(130px, ${left}%, calc(100% - 130px))`, top: `${(t.y / vb[3]) * 100}%`, '--gc': goalStyle(g.category).color } as CSSProperties} role="status">
            <button type="button" className="asc-bub-x" onClick={() => setSel(null)} aria-label="Fermer">
              <X />
            </button>
            <b>{g.title}</b>
            <span>
              {fmtAlt(altitudeOf(goalProgress(g)))} · {Math.round(goalProgress(g) * 100)} % · {CAMP_NAME[campOf(goalProgress(g))]}
            </span>
            <span className={`asc-bub-w w-${pc.w}`}>{pc.text}</span>
            <button type="button" className="btn small asc-bub-go" onClick={() => onPick(g.id)}>
              Voir la fiche
            </button>
          </div>
        );
      })()}
      {active.length ? null : (
        <p className="asc-empty">
          <Tent aria-hidden="true" /> {goals.length ? 'Tous tes sommets sont conquis : prépare une nouvelle expédition !' : 'Le camp de base t’attend : crée ton premier objectif pour commencer l’ascension.'}
        </p>
      )}
    </section>
  );
}

/* =================================================================
   Les chiffres de l'expédition
   ================================================================= */
export function ExpedStats({ goals }: { goals: Goal[] }) {
  const active = goals.filter((g) => !g.doneAt);
  const avg = active.length ? active.reduce((a, g) => a + goalProgress(g), 0) / active.length : 0;
  const best = [...active].sort((a, b) => goalProgress(b) - goalProgress(a))[0];
  return (
    <section className="xs4">
      <div className="xs4-t t1">
        <Mountain aria-hidden="true" />
        <b>{active.length}</b>
        <span>expédition{active.length > 1 ? 's' : ''} en cours</span>
      </div>
      <div className="xs4-t t2">
        <Flag aria-hidden="true" />
        <b>{goals.length - active.length}</b>
        <span>sommet{goals.length - active.length > 1 ? 's' : ''} conquis</span>
      </div>
      <div className="xs4-t t3">
        <span className="xs4-alt" aria-hidden="true">
          <i style={{ height: `${Math.round(avg * 100)}%` }} />
        </span>
        <b>{active.length ? fmtAlt(altitudeOf(avg)) : '–'}</b>
        <span>altitude moyenne</span>
      </div>
      <div className="xs4-t t4">
        <Tent aria-hidden="true" />
        <b>{best ? CAMP_NAME[campOf(goalProgress(best))] : '–'}</b>
        <span>{best ? `le plus haut : ${best.title}` : 'aucune cordée'}</span>
      </div>
    </section>
  );
}

/* =================================================================
   La fiche d'expédition (un objectif)
   ================================================================= */
function MiniClimb({ g, n }: { g: Goal; n: number }) {
  const p = goalProgress(g);
  const color = goalStyle(g.category).color;
  const at = (q: number) => ({ x: 22 + q * 236, y: 104 - q * 88 });
  const c = at(p);
  return (
    <svg viewBox="0 -24 300 144" className="mc" aria-hidden="true">
      <path d="M0,120 L258,10 L300,40 L300,120 Z" className="mc-rock" />
      <path d="M258,10 L300,40 L300,120 L280,120 C292,80 282,40 258,10 Z" className="mc-shade" />
      <path d="M226,24 L258,10 L280,26 L268,24 L258,32 L246,26 Z" className="mc-snow" />
      <line x1={at(0).x} y1={at(0).y} x2={at(1).x} y2={at(1).y} className="mc-trail" />
      <line x1={at(0).x} y1={at(0).y} x2={at(1).x} y2={at(1).y} pathLength={1} className="mc-done" style={{ stroke: color, strokeDasharray: 1, strokeDashoffset: 1 - p }} />
      {CAMPS.map((q, i) => {
        const t = at(q);
        return <path key={q} d={`M${t.x - 7},${t.y + 2} L${t.x},${t.y - 9} L${t.x + 7},${t.y + 2} Z`} className={`mc-tent${p >= q ? ' on' : ''}`} style={p >= q ? { fill: color } : undefined} aria-label={CAMP_NAME[i + 1]} />;
      })}
      <g transform={`translate(${at(1).x} ${at(1).y - 2})`}>
        <line y2="-22" className="smf-pole" />
        <path d="M0,-22 L14,-18 L0,-13 Z" className={`mc-flag${g.doneAt ? ' on' : ''}`} style={g.doneAt ? { fill: color } : undefined} />
      </g>
      <g className="mc-walker" style={{ transform: `translate(${c.x}px, ${c.y}px)` }}>
        <Climber color={color} n={n} cheer={!!g.doneAt} scale={0.95} />
      </g>
    </svg>
  );
}

export function ExpedCard({
  g,
  n,
  onBump,
  onEdit,
  onReopen,
  flash,
}: {
  g: Goal;
  n: number;
  onBump: (delta: number) => void;
  onEdit: () => void;
  onReopen: () => void;
  /** nom du camp qui vient d'être atteint (bandeau furtif) */
  flash?: string | null;
}) {
  const step = goalStep(g);
  const p = goalProgress(g);
  const color = goalStyle(g.category).color;
  const Icon = goalStyle(g.category).icon;
  const camp = campOf(p);
  const next = CAMPS.find((c) => p < c) ?? 1;
  const toNext = Math.max(0, Math.ceil((next * g.target - g.current) * 100) / 100);
  const left = g.deadline ? diffDays(todayKey(), g.deadline) : null;
  const pc = paceOf(g);
  // l'altitude gagnée s'envole à chaque pas
  const alt = altitudeOf(p);
  const prev = useRef(alt);
  const [gain, setGain] = useState<{ v: number; k: number } | null>(null);
  useEffect(() => {
    if (alt > prev.current) setGain({ v: alt - prev.current, k: Date.now() });
    prev.current = alt;
  }, [alt]);
  useEffect(() => {
    if (!gain) return;
    const t = window.setTimeout(() => setGain(null), 1500);
    return () => window.clearTimeout(t);
  }, [gain]);
  return (
    <article id={`goal-${g.id}`} className={`card xc${g.doneAt ? ' won' : ''}`} style={{ '--gc': color } as CSSProperties}>
      <div className="gtop">
        <span className="g-cat">
          <span className="gr-ico" aria-hidden="true">
            <Icon strokeWidth={2.3} />
          </span>
          {GOAL_CAT_LABEL[g.category]}
        </span>
        <button type="button" className="icon-btn" aria-label={`Modifier ${g.title}`} onClick={onEdit}>
          <Pencil />
        </button>
      </div>
      <h3>{g.title}</h3>
      <MiniClimb g={g} n={n} />
      <p className="xc-alt">
        {gain ? (
          <span className="xc-gain" key={gain.k} aria-hidden="true">
            +{fmtAlt(gain.v)}
          </span>
        ) : null}
        <b>{fmtAlt(altitudeOf(p))}</b>
        <span className="muted">
          {' '}
          · {num(g.current)} / {num(g.target)} {g.unit}
        </span>
      </p>
      <p className="xc-camp">
        <Tent aria-hidden="true" />
        {g.doneAt ? (
          <>
            Sommet atteint le <b>{shortDate(g.doneAt)}</b>
          </>
        ) : (
          <>
            {CAMP_NAME[camp]} · encore {num(toNext)} {g.unit} pour {next >= 1 ? 'le sommet' : CAMP_NAME[campOf(next)].toLowerCase()}
          </>
        )}
      </p>
      {!g.doneAt ? (
        <p className={`xc-w w-${pc.w}`}>
          <svg viewBox="-14 -14 28 28" aria-hidden="true">
            <WeatherGlyph w={pc.w} />
          </svg>
          {pc.text}
        </p>
      ) : null}
      {left !== null && !g.doneAt ? <p className={`xc-dl${left < 0 ? ' late' : left <= 7 ? ' soon' : ''}`}>{left < 0 ? 'Échéance passée' : left === 0 ? 'Échéance aujourd’hui' : `Encore ${left} jour${left > 1 ? 's' : ''} avant l’échéance`}</p> : null}
      <div className="xc-foot">
        {!g.doneAt ? (
          <>
            <button type="button" className="icon-btn" aria-label={`Redescendre de ${num(step)} ${g.unit}`} onClick={() => onBump(-step)}>
              <Minus />
            </button>
            <button type="button" className="btn xc-go" onClick={() => onBump(step)}>
              <Mountain /> Grimper · +{num(step)}
            </button>
            <button type="button" className="icon-btn" aria-label={`Atteindre le sommet : ${g.title}`} onClick={() => onBump(g.target - g.current)}>
              <Check />
            </button>
          </>
        ) : (
          <button type="button" className="btn ghost small" onClick={onReopen}>
            Repartir en expédition
          </button>
        )}
      </div>
      {flash ? (
        <p className="xc-flash" role="status" key={flash}>
          <Tent aria-hidden="true" /> {flash} atteint !
        </p>
      ) : null}
    </article>
  );
}

/** Le drapeau planté au sommet. */
export function SummitParty({ g, onClose }: { g: Goal; onClose: () => void }) {
  const color = goalStyle(g.category).color;
  return (
    <div className="smp" role="dialog" aria-label={`Sommet atteint : ${g.title}`} style={{ '--gc': color } as CSSProperties}>
      <svg viewBox="0 0 400 300" className="smp-svg" aria-hidden="true">
        <defs>
          <linearGradient id="smp-rock" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="#9a8fc8" />
            <stop offset="1" stopColor="#433b78" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="120" r="110" className="smp-sun" />
        <path d="M0,300 L200,90 L400,300 Z" fill="url(#smp-rock)" />
        <path d="M200,90 L250,150 L236,146 L222,166 L206,150 L190,168 L176,150 L160,160 L150,142 Z" fill="#fff" />
        <g className="smp-flag" transform="translate(200 92)">
          <line x1="0" y1="0" x2="0" y2="-70" className="smf-pole" />
          <path d="M0,-70 C16,-74 28,-62 44,-66 L44,-40 C28,-36 16,-48 0,-44 Z" fill={color} className="smf-cloth" />
        </g>
        <g transform="translate(232 140)">
          <Climber color={color} cheer scale={2.2} />
        </g>
      </svg>
      <span className="smp-confetti">
        <Confetti n={28} />
      </span>
      <p className="smp-eyebrow">Sommet atteint · {fmtAlt(SUMMIT_M)}</p>
      <h2 className="smp-title">{g.title}</h2>
      <p className="smp-sub">
        {num(g.target)} {g.unit} : ton drapeau flotte au sommet du Mont Équilibre.
      </p>
      <button type="button" className="btn primary" onClick={onClose}>
        Bravo !
      </button>
    </div>
  );
}
