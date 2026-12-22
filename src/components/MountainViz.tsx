// Objectifs en expédition : chaque objectif est un alpiniste qui gravit le Mont Équilibre.
// Le sentier passe par 3 camps (25, 50, 75 %), l'altitude suit l'avancement,
// et chaque objectif atteint plante son drapeau au sommet.
import { useEffect, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Check, Flag, Minus, Mountain, Pencil, Tent } from 'lucide-react';
import { Confetti } from './Fun';
import { goalStep } from './GoalViz';
import { goalProgress } from '../lib/data';
import { diffDays, shortDate, todayKey } from '../lib/date';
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
   Le décor : ciel du lever du soleil, chaînes lointaines, nuages, oiseaux
   ================================================================= */
export function MountainBackdrop() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.querySelector<HTMLElement>('.backdrop') || document.body), []);
  if (!host) return null;
  return createPortal(
    <div className="mtb" aria-hidden="true">
      <svg className="mtb-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax slice">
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

export function Ascent({ goals, onPick }: { goals: Goal[]; onPick: (id: string) => void }) {
  const narrow = useNarrow();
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
      <svg viewBox={narrow ? '74 0 650 660' : '0 0 1000 660'} className={`asc-svg${narrow ? ' narrow' : ''}`} role="img" aria-label={`${active.length} objectifs en cours d’ascension, ${goals.length - active.length} sommets atteints`}>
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
        </defs>
        {/* le Mont Équilibre et son voisin */}
        <path d="M640,660 L860,236 L1000,420 L1000,660 Z" fill="url(#asc-rock2)" />
        <path d="M816,322 L860,236 L902,292 L880,286 L866,306 L848,296 Z" fill="url(#asc-snow)" />
        <path d="M40,660 L600,60 L1000,560 L1000,660 Z" fill="url(#asc-rock)" />
        <path d="M600,60 L1000,560 L1000,660 L760,660 C820,520 700,330 600,60 Z" className="asc-shade" />
        <path d="M600,60 L700,186 L676,180 L656,214 L632,190 L604,226 L584,196 L560,214 L540,178 L512,196 Z" fill="url(#asc-snow)" />
        <path d="M0,660 L0,600 C120,570 220,600 330,585 C460,568 560,610 700,600 C820,592 920,610 1000,600 L1000,660 Z" fill="url(#asc-grass)" />
        {/* le sentier en lacets */}
        <polyline points={trail} className="asc-trail-bg" />
        <polyline points={trail} className="asc-trail" />
        {/* les camps */}
        {CAMPS.map((c, i) => {
          const t = trailAt(c);
          return (
            <g key={c} transform={`translate(${t.x + (t.dir > 0 ? -62 : 62)} ${t.y + 2})`} className="asc-camp">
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
        <g transform="translate(152 640)" className="asc-camp">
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
        {/* les alpinistes */}
        {placed.map(({ g, i, p }) => {
          const t = trailAt(p);
          const s = shifts.get(g.id) || 0;
          return (
            <g
              key={g.id}
              transform={`translate(${t.x + s * 16 * -t.dir} ${t.y})`}
              className="asc-c"
              role="button"
              tabIndex={0}
              aria-label={`${g.title} : ${Math.round(p * 100)} %, ${fmtAlt(altitudeOf(p))}`}
              onClick={() => onPick(g.id)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(g.id)}
            >
              <Climber color={goalStyle(g.category).color} dir={t.dir} n={i + 1} cheer={p >= 0.9} scale={narrow ? 1.9 : 1.5} />
            </g>
          );
        })}
      </svg>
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
      <line x1={at(0).x} y1={at(0).y} x2={c.x} y2={c.y} className="mc-done" style={{ stroke: color }} />
      {CAMPS.map((q, i) => {
        const t = at(q);
        return <path key={q} d={`M${t.x - 7},${t.y + 2} L${t.x},${t.y - 9} L${t.x + 7},${t.y + 2} Z`} className={`mc-tent${p >= q ? ' on' : ''}`} style={p >= q ? { fill: color } : undefined} aria-label={CAMP_NAME[i + 1]} />;
      })}
      <g transform={`translate(${at(1).x} ${at(1).y - 2})`}>
        <line y2="-22" className="smf-pole" />
        <path d="M0,-22 L14,-18 L0,-13 Z" className={`mc-flag${g.doneAt ? ' on' : ''}`} style={g.doneAt ? { fill: color } : undefined} />
      </g>
      <g transform={`translate(${c.x} ${c.y})`}>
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
