// Projets : deux univers au choix.
// - La ville en chantier : un bâtiment par projet, un étage par tâche cochée, une grue qui pose les briques.
// - La base spatiale : une fusée par projet, une pièce par tâche, le décollage à la fin ; les projets finis deviennent des planètes.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Building2, HardHat, Orbit, RefreshCw, Rocket } from 'lucide-react';
import { Confetti } from './Fun';
import { NextTask } from './ProjectViz';
import type { DayPhase, Weather } from './MountainViz';
import { projectProgress, updateSettings } from '../lib/data';
import { addDays, diffDays, shortDate, todayKey } from '../lib/date';
import type { Project, ProjectStatus, Task } from '../lib/types';

export type BuildScene = 'ville' | 'espace';
export const buildSceneOf = (v?: string): BuildScene => (v === 'espace' ? v : 'ville');

const GROUND = 440;
const SLOT = 150;
const GAP = 46;
const PAD = 50;
const VBH = 520;

const hash = (s: string) => {
  let x = 0;
  for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  return x;
};
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};
const short = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? 's' : ''}`;

/** Les mots de chaque univers. */
export const DISTRICT: Record<BuildScene, Record<ProjectStatus | 'all', string>> = {
  ville: { idea: 'Terrain à bâtir', active: 'Chantiers', paused: 'À l’arrêt', done: 'Quartier fini', all: 'Toute la ville' },
  espace: { idea: 'Hangar à idées', active: 'Pas de tir', paused: 'Vols reportés', done: 'Dans l’espace', all: 'Toute la base' },
};
export const STATUS_TAG: Record<BuildScene, Record<ProjectStatus, string>> = {
  ville: { idea: 'Sur plan', active: 'En chantier', paused: 'Chantier à l’arrêt', done: 'Inauguré' },
  espace: { idea: 'À l’étude', active: 'Sur le pas de tir', paused: 'Vol reporté', done: 'En orbite' },
};

/** Nombre d'étages (ou de pièces) prévus et construits. */
export function unitsOf(p: Project) {
  const n = Math.min(10, Math.max(3, p.tasks.length));
  const built = p.status === 'done' ? n : Math.round(projectProgress(p) * n);
  return { n, built };
}

/** Renvoie une clé quand la valeur augmente (une brique vient d'être posée), puis null après `ms`. */
export function useBump(v: number, ms = 2600) {
  const prev = useRef(v);
  const [k, setK] = useState<number | null>(null);
  useEffect(() => {
    if (v > prev.current) setK(Date.now());
    prev.current = v;
  }, [v]);
  useEffect(() => {
    if (k === null) return;
    const t = window.setTimeout(() => setK(null), ms);
    return () => window.clearTimeout(t);
  }, [k, ms]);
  return k;
}

/** Compte à rebours de l'échéance, dans les mots de l'univers. */
export function countdown(p: Project, scene: BuildScene, today: string = todayKey()) {
  if (!p.deadline || p.status === 'done') return null;
  const left = diffDays(today, p.deadline);
  if (scene === 'ville') return { left, tag: left < 0 ? 'En retard' : left === 0 ? 'Aujourd’hui' : `J-${left}`, text: left < 0 ? `En retard · prévu le ${shortDate(p.deadline)}` : left === 0 ? 'Livraison prévue aujourd’hui' : `J-${left} · livraison le ${shortDate(p.deadline)}` };
  return { left, tag: left < 0 ? 'Retard' : `T-${left} j`, text: left < 0 ? `Lancement en retard · prévu le ${shortDate(p.deadline)}` : left === 0 ? 'Lancement aujourd’hui !' : `T-${left} j · lancement le ${shortDate(p.deadline)}` };
}

/** La météo du chantier : le rythme réel comparé à l'échéance. */
export function sitePace(p: Project, scene: BuildScene, today: string = todayKey()) {
  const total = p.tasks.length;
  const done = p.tasks.filter((t) => t.done).length;
  const left = total - done;
  const days = Math.max(1, diffDays(p.createdAt, today) + 1);
  const pace = done / days;
  const daysLeft = p.deadline ? diffDays(today, p.deadline) : null;
  const need = daysLeft !== null && daysLeft > 0 ? left / daysLeft : null;
  const eta = pace > 0 && left > 0 ? addDays(today, Math.ceil(left / pace)) : null;
  let w: Weather;
  if (!left) w = 'soleil';
  else if (daysLeft !== null && daysLeft < 0) w = 'tempete';
  else if (need !== null) w = pace >= need ? 'soleil' : pace >= need * 0.6 ? 'nuages' : 'tempete';
  else w = pace > 0 ? 'soleil' : 'nuages';
  const v = scene === 'ville';
  const unit = v ? 'brique' : 'pièce';
  const perWeek = (x: number) => plural(Math.max(1, Math.round(x * 7)), unit);
  let text: string;
  if (w === 'soleil') {
    if (!left) text = v ? 'Beau temps · tout est posé, prêt pour l’inauguration' : 'Météo favorable · la fusée est prête au décollage';
    else if (eta) text = v ? `Beau temps sur le chantier · fini vers le ${shortDate(eta)}` : `Météo favorable · décollage prévu vers le ${shortDate(eta)}`;
    else text = v ? 'Beau temps sur le chantier' : 'Météo favorable pour le lancement';
  } else if (w === 'nuages') {
    text =
      need !== null
        ? `${v ? 'Ciel couvert' : 'Vents contraires'} · il faudrait ${perWeek(need)} par semaine${pace > 0 ? ` (tu en poses ${Math.max(1, Math.round(pace * 7))})` : ''}`
        : v
          ? 'Ciel couvert · pose une première brique pour lancer le chantier'
          : 'Vents contraires · assemble une première pièce pour lancer le compte à rebours';
  } else {
    text =
      daysLeft !== null && daysLeft < 0
        ? v
          ? 'Orage · l’échéance est passée : repousse-la ou accélère'
          : 'Orage sur la base · lancement en retard : repousse la date ou accélère'
        : `${v ? 'Orage' : 'Orage sur la base'} · il faut ${perWeek(need || 0)} par semaine pour ${v ? 'finir' : 'décoller'} à temps`;
  }
  return { w, text };
}

/* =================================================================
   Le choix de l'univers
   ================================================================= */
const SCENES: { id: BuildScene; label: string; Icon: typeof Rocket }[] = [
  { id: 'ville', label: 'Ville en chantier', Icon: Building2 },
  { id: 'espace', label: 'Base spatiale', Icon: Rocket },
];
export function BuildScenePicker({ scene }: { scene: BuildScene }) {
  return (
    <div className="ws-pick pj-pick seg small" role="radiogroup" aria-label="Univers de la page">
      {SCENES.map((s) => (
        <button key={s.id} type="button" role="radio" aria-checked={scene === s.id} className={scene === s.id ? 'on' : ''} onClick={() => updateSettings({ projectScene: s.id })}>
          <s.Icon aria-hidden="true" /> {s.label}
        </button>
      ))}
    </div>
  );
}

/* =================================================================
   Le décor plein écran
   ================================================================= */
function skyline(seed: number, minH: number, maxH: number, minW: number, maxW: number) {
  let d = 'M-20,1000';
  const tops: { x: number; w: number; h: number }[] = [];
  let x = -20;
  let i = 0;
  while (x < 1020) {
    const w = minW + rnd(seed + i) * (maxW - minW);
    const h = minH + rnd(seed + 100 + i) * (maxH - minH);
    d += ` V${(1000 - h).toFixed(0)} H${(x + w).toFixed(0)}`;
    tops.push({ x, w, h });
    x += w;
    i++;
  }
  return { d: d + ' V1000 Z', tops };
}
const FAR = skyline(3, 150, 330, 34, 70);
const NEAR = skyline(41, 70, 210, 40, 86);
const CITY_WIN = NEAR.tops.flatMap((t, i) =>
  Array.from({ length: Math.floor(t.h / 26) * 2 }, (_, j) => ({
    x: t.x + 8 + (j % 2) * (t.w / 2 - 4),
    y: 1000 - t.h + 12 + Math.floor(j / 2) * 26,
    on: rnd(i * 31 + j) > 0.45,
  })).filter((w) => w.on),
);
const SPACE_STARS = Array.from({ length: 140 }, (_, i) => ({ x: rnd(i + 1) * 1000, y: rnd(i + 300) * 820, r: 0.6 + rnd(i + 600) * 1.6, d: (i % 9) * 0.5 }));
const CLOUD = 'M0,40 C0,22 18,14 32,20 C38,4 64,0 76,14 C90,6 112,12 114,30 C130,30 140,40 136,52 L4,52 C-2,50 -2,44 0,40 Z';

export function ProjectBackdrop({ scene, phase }: { scene: BuildScene; phase: DayPhase }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.querySelector<HTMLElement>('.backdrop') || document.body), []);
  if (!host) return null;
  return createPortal(
    scene === 'ville' ? (
      <div className={`pjb v t-${phase}`} aria-hidden="true">
        <svg className="pjb-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax slice">
          <g className="pjb-stars">
            {SPACE_STARS.slice(0, 60).map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y * 0.6} r={s.r * 0.8} style={{ animationDelay: `-${s.d}s` }} />
            ))}
          </g>
          <circle cx="500" cy="660" r="80" className="pjb-sun" />
          <path d="M508,-30 A30,30 0 1 0 508,30 A22,26 0 1 1 508,-30 Z" transform="translate(150 200)" className="pjb-moon pjb-port" />
          <path d="M508,-30 A30,30 0 1 0 508,30 A22,26 0 1 1 508,-30 Z" transform="translate(300 240)" className="pjb-moon pjb-land" />
          <g className="pjb-clouds">
            <g transform="translate(120 180) scale(1.5)">
              <path d={CLOUD} />
            </g>
            <g transform="translate(600 300) scale(1.1)">
              <path d={CLOUD} className="c2" />
            </g>
          </g>
          <g className="pjb-plane">
            <path d="M0,0 L26,0 L32,-4 L34,0 L26,3 L6,3 Z M12,0 L18,-8 L22,-8 L18,0 Z" />
            <circle cx="34" cy="0" r="2" className="pjb-blink" />
          </g>
          <path d={FAR.d} className="pjb-far" />
          <path d={NEAR.d} className="pjb-near" />
          <g className="pjb-win">
            {CITY_WIN.map((w, i) => (
              <rect key={i} x={w.x} y={w.y} width="6" height="9" />
            ))}
          </g>
        </svg>
      </div>
    ) : (
      <div className="pjb e" aria-hidden="true">
        <svg className="pjb-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax slice">
          <defs>
            <radialGradient id="pjb-neb1">
              <stop offset="0" stopColor="#b05cff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#b05cff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="pjb-neb2">
              <stop offset="0" stopColor="#2fd0d8" stopOpacity="0.4" />
              <stop offset="1" stopColor="#2fd0d8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="pjb-neb3">
              <stop offset="0" stopColor="#ff6fa8" stopOpacity="0.35" />
              <stop offset="1" stopColor="#ff6fa8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="pjb-pl" cx="0.35" cy="0.35">
              <stop offset="0" stopColor="#ffd08a" />
              <stop offset="0.6" stopColor="#ff7a6a" />
              <stop offset="1" stopColor="#8a3a8a" />
            </radialGradient>
          </defs>
          <ellipse cx="300" cy="300" rx="380" ry="220" fill="url(#pjb-neb1)" className="pjb-neb" />
          <ellipse cx="760" cy="520" rx="320" ry="200" fill="url(#pjb-neb2)" className="pjb-neb n2" />
          <ellipse cx="560" cy="160" rx="260" ry="150" fill="url(#pjb-neb3)" className="pjb-neb n3" />
          <g className="pjb-stars on">
            {SPACE_STARS.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={s.r} style={{ animationDelay: `-${s.d}s` }} />
            ))}
          </g>
          {[
            ['pjb-port', 640, 250, 0.7],
            ['pjb-land', 840, 270, 1],
          ].map(([c, x, y, s]) => (
            <g key={c} className={`pjb-planet ${c}`} transform={`translate(${x} ${y}) scale(${s})`}>
              <ellipse rx="150" ry="30" className="pjb-ring back" transform="rotate(-16)" />
              <circle r="86" fill="url(#pjb-pl)" />
              <path d="M-150,0 A150,30 0 0 0 150,0" className="pjb-ring" transform="rotate(-16)" />
            </g>
          ))}
          <line x1="0" y1="0" x2="90" y2="30" className="pjb-shoot" />
          <g className="pjb-sat">
            <rect x="-4" y="-4" width="8" height="8" />
            <rect x="-18" y="-2" width="12" height="4" className="pn" />
            <rect x="6" y="-2" width="12" height="4" className="pn" />
            <circle cx="0" cy="0" r="1.6" className="pjb-blink" />
          </g>
          <path d="M-20,1000 L-20,880 C120,840 220,900 360,870 C500,840 620,900 760,866 C880,840 960,880 1020,860 L1020,1000 Z" className="pjb-hills" />
          {[120, 400, 690, 900].map((x, i) => (
            <g key={x} transform={`translate(${x} ${872 - (i % 2) * 14})`} className="pjb-mast">
              <line x1="0" y1="0" x2="0" y2="-40" />
              <circle cy="-42" r="3" className="pjb-blink" style={{ animationDelay: `-${i * 0.4}s` }} />
            </g>
          ))}
        </svg>
      </div>
    ),
    host,
  );
}

/* =================================================================
   Un bâtiment (ville) : un étage par tâche, la grue, les échafaudages
   ================================================================= */
function Worker({ x, y, flip = false, hammer = false }: { x: number; y: number; flip?: boolean; hammer?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`} className="bd-wk">
      <rect x="-3" y="-13" width="6" height="9" rx="1.5" className="bd-wk-vest" />
      <line x1="-2" y1="-4" x2="-2" y2="0" className="bd-wk-leg" />
      <line x1="2" y1="-4" x2="2" y2="0" className="bd-wk-leg" />
      <circle cy="-16" r="3" className="bd-wk-skin" />
      <path d="M-3.6,-16.5 A3.6,3.6 0 0 1 3.6,-16.5 L4.6,-16 L-4.6,-16 Z" className="bd-wk-hat" />
      <g className={hammer ? 'bd-wk-arm hm' : 'bd-wk-arm'}>
        <line x1="2" y1="-11" x2="8" y2="-15" />
        {hammer ? <rect x="6.5" y="-19" width="5" height="3" rx="0.6" className="bd-wk-tool" /> : null}
      </g>
    </g>
  );
}

function Building({ p, cx, ground = GROUND, bump }: { p: Project; cx: number; ground?: number; bump: number | null }) {
  const { n, built } = unitsOf(p);
  const st = p.status;
  const fh = Math.min(34, 300 / n);
  const bw = 96;
  const x0 = cx - bw / 2;
  const top = ground - n * fh;
  const topBuilt = ground - built * fh;
  const seed = hash(p.id);
  const working = st === 'active' || st === 'paused';
  const tx = x0 + bw + 22;
  const jibY = top - 30;
  const hookY = built < n ? topBuilt - 30 : top - 6;
  return (
    <g className={`bd st-${st}`}>
      {st === 'done' ? <ellipse cx={cx} cy={ground - (n * fh) / 2} rx={bw} ry={(n * fh) / 2 + 30} className="bd-glow" /> : null}
      {/* le plan (idée) */}
      {st === 'idea' ? (
        <g className="bd-plan">
          <rect x={x0} y={top} width={bw} height={n * fh} className="bd-bp" />
          {Array.from({ length: n - 1 }, (_, i) => (
            <line key={`h${i}`} x1={x0} x2={x0 + bw} y1={ground - (i + 1) * fh} y2={ground - (i + 1) * fh} className="bd-bp-l" />
          ))}
          {[1, 2, 3].map((i) => (
            <line key={`v${i}`} x1={x0 + (bw / 4) * i} x2={x0 + (bw / 4) * i} y1={top} y2={ground} className="bd-bp-l" />
          ))}
          <rect x={x0 - 12} y={ground - 3} width={bw + 24} height={6} className="bd-plot" />
          <g className="bd-sign" transform={`translate(${cx - 18} ${ground})`}>
            <line x1="0" y1="0" x2="0" y2="-30" />
            <rect x="-40" y="-70" width="80" height="40" rx="5" />
            <text x="0" y="-54">Bientôt</text>
            <text x="0" y="-38">ici</text>
          </g>
        </g>
      ) : null}
      {/* les étages construits */}
      {Array.from({ length: built }, (_, i) => {
        const y = ground - (i + 1) * fh;
        const fresh = i === built - 1 && bump;
        return (
          <g key={`${i}-${fresh ? bump : ''}`} className={`bd-fl${fresh ? ' drop' : ''}`}>
            <rect x={x0} y={y} width={bw} height={fh} className={`bd-wall${i % 2 ? ' alt' : ''}`} />
            {i === 0 ? (
              <>
                <rect x={cx - 10} y={y + fh * 0.32} width="20" height={fh * 0.68} className="bd-door" />
                <path d={`M${cx - 15},${y + fh * 0.32} h30 l-4,-6 h-22 Z`} className="bd-awn" />
                {[x0 + 9, x0 + bw - 27].map((wx, j) => (
                  <rect key={j} x={wx} y={y + fh * 0.3} width="18" height={fh * 0.42} rx="2" className={`bd-win${(seed + j) % 3 ? ' lit' : ''}`} />
                ))}
              </>
            ) : (
              [x0 + 11, x0 + 39, x0 + 67].map((wx, j) => (
                <rect key={j} x={wx} y={y + fh * 0.24} width="18" height={fh * 0.5} rx="2" className={`bd-win${(seed + i * 7 + j * 3) % 5 < 3 ? ' lit' : ''}`} />
              ))
            )}
            <line x1={x0} x2={x0 + bw} y1={y} y2={y} className="bd-sep" />
            {fresh ? (
              <g className="bd-dust">
                <circle cx={x0 - 4} cy={y + fh} r="7" />
                <circle cx={x0 + bw + 4} cy={y + fh} r="7" />
              </g>
            ) : null}
          </g>
        );
      })}
      {built > 0 ? <rect x={x0 - 4} y={topBuilt - 5} width={bw + 8} height="5" rx="1.5" className="bd-roof" /> : null}
      {/* fini : drapeau, antenne, jardin */}
      {st === 'done' ? (
        <g className="bd-fin">
          <line x1={cx + 28} y1={topBuilt - 5} x2={cx + 28} y2={topBuilt - 42} className="bd-pole" />
          <path d={`M${cx + 28},${topBuilt - 42} c10,-4 18,4 28,0 v14 c-10,4 -18,-4 -28,0 Z`} className="bd-flag" />
          <line x1={cx - 26} y1={topBuilt - 5} x2={cx - 26} y2={topBuilt - 22} className="bd-pole thin" />
          <circle cx={cx - 26} cy={topBuilt - 23} r="2.4" className="bd-blink" />
          {[x0 - 13, x0 + bw + 13].map((x, i) => (
            <g key={i} transform={`translate(${x} ${ground})`} className="bd-tree">
              <line x1="0" y1="0" x2="0" y2="-12" />
              <circle cy="-22" r="12" />
              <circle cx={i ? -5 : 5} cy="-28" r="7" className="hi" />
            </g>
          ))}
        </g>
      ) : null}
      {/* échafaudages sur les étages à venir */}
      {working && built < n ? (
        <g className="bd-scaf">
          <rect x={x0} y={top} width={bw} height={topBuilt - top} className="bd-ghost" />
          <line x1={x0 - 5} x2={x0 - 5} y1={top - 6} y2={ground} />
          <line x1={x0 + bw + 5} x2={x0 + bw + 5} y1={top - 6} y2={ground} />
          {Array.from({ length: n - built + 1 }, (_, k) => {
            const y = topBuilt - k * fh;
            return <line key={`p${k}`} x1={x0 - 9} x2={x0 + bw + 9} y1={y} y2={y} className="plank" />;
          })}
          {Array.from({ length: n - built }, (_, k) => {
            const y = topBuilt - k * fh;
            return k % 2 ? <line key={`b${k}`} x1={x0 - 5} y1={y} x2={x0 + bw + 5} y2={y - fh} /> : <line key={`b${k}`} x1={x0 + bw + 5} y1={y} x2={x0 - 5} y2={y - fh} />;
          })}
        </g>
      ) : null}
      {st === 'paused' && built < n ? (
        <g className="bd-tarp">
          <path d={`M${x0 - 9},${top - 8} H${x0 + bw + 9} V${topBuilt - 2} q-${bw / 4},8 -${bw / 2 + 9},2 t-${bw / 2 + 9},2 Z`} />
          <path d={`M${x0 + 8},${top} L${x0 + bw / 2},${topBuilt - 6} M${x0 + bw - 6},${top + 4} L${x0 + bw / 2 + 10},${topBuilt - 8}`} className="fold" />
          <line x1={x0 + bw / 3} x2={x0 + bw / 3} y1={top - 8} y2={topBuilt} className="strap" />
          <line x1={x0 + (2 * bw) / 3} x2={x0 + (2 * bw) / 3} y1={top - 8} y2={topBuilt} className="strap" />
        </g>
      ) : null}
      {/* la grue */}
      {working ? (
        <g className="bd-crane">
          <rect x={tx - 4} y={jibY} width="8" height={ground - jibY} className="bd-cr-tower" />
          <polyline
            points={Array.from({ length: Math.floor((ground - jibY) / 10) + 1 }, (_, k) => `${tx + (k % 2 ? 4 : -4)},${ground - k * 10}`).join(' ')}
            className="bd-cr-lat"
          />
          <path d={`M${tx},${jibY - 20} L${tx - 118},${jibY} M${tx},${jibY - 20} L${tx + 24},${jibY}`} className="bd-cr-tie" />
          <rect x={tx - 120} y={jibY} width="146" height="5" className="bd-cr-jib" />
          <rect x={tx + 12} y={jibY + 5} width="14" height="11" className="bd-cr-cw" />
          <rect x={tx - 9} y={jibY + 5} width="13" height="11" rx="2" className="bd-cr-cab" />
          <path d={`M${tx - 4},${jibY} L${tx},${jibY - 20} L${tx + 4},${jibY} Z`} className="bd-cr-apex" />
          <g className="bd-trolley">
            <rect x={cx - 6} y={jibY + 5} width="12" height="5" className="bd-cr-tr" />
            <g className="bd-swing" style={{ transformOrigin: `${cx}px ${jibY + 10}px` }}>
              <line x1={cx} y1={jibY + 10} x2={cx} y2={hookY} className="bd-cr-cable" />
              <path d={`M${cx},${hookY} l-12,10 M${cx},${hookY} l12,10`} className="bd-cr-cable" />
              <rect x={cx - 16} y={hookY + 10} width="32" height="12" rx="2" className="bd-cr-load" />
              <line x1={cx - 16} x2={cx + 16} y1={hookY + 16} y2={hookY + 16} className="bd-cr-load-l" />
            </g>
          </g>
          {st === 'active' ? (
            <>
              <Worker x={cx - 26} y={built ? topBuilt - 5 : ground} hammer />
              <Worker x={cx + 14} y={built ? topBuilt - 5 : ground} flip />
            </>
          ) : null}
        </g>
      ) : null}
      {st === 'paused' ? (
        <g className="bd-stop">
          {[x0 - 16, x0 + bw + 2].map((x, i) => (
            <g key={i} transform={`translate(${x + 7} ${ground})`} className="bd-cone">
              <path d="M-7,0 L-2,-17 L2,-17 L7,0 Z" />
              <path d="M-4.6,-7 L4.6,-7 L3.6,-10.5 L-3.6,-10.5 Z" className="w" />
            </g>
          ))}
          <line x1={x0 - 4} x2={x0 + bw + 4} y1={ground - 26} y2={ground - 26} className="bd-bar" />
          <line x1={x0 - 4} x2={x0 + bw + 4} y1={ground - 26} y2={ground - 26} className="bd-bar w" />
          <line x1={x0 + 4} x2={x0 + 4} y1={ground - 26} y2={ground} className="bd-bar-leg" />
          <line x1={x0 + bw - 4} x2={x0 + bw - 4} y1={ground - 26} y2={ground} className="bd-bar-leg" />
        </g>
      ) : null}
    </g>
  );
}

/* =================================================================
   Une fusée (base spatiale) : une pièce par tâche, la tour, le compte à rebours
   ================================================================= */
function RocketParts({ cx, base, n, built, ph, bump, ghost = true }: { cx: number; base: number; n: number; built: number; ph: number; bump: number | null; ghost?: boolean }) {
  const rw = 44;
  const l = cx - rw / 2;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const y = base - (i + 1) * ph;
        const on = i < built;
        if (!on && !ghost) return null;
        const kind = i === 0 ? 'engine' : i === n - 1 ? 'nose' : i === n - 2 && n >= 4 ? 'cabin' : 'tank';
        const fresh = on && i === built - 1 && bump;
        let body: ReactNode;
        if (kind === 'nose')
          body = (
            <>
              <path d={`M${l},${y + ph} C${l},${y + ph * 0.25} ${cx - 8},${y - ph * 0.45} ${cx},${y - ph * 0.7} C${cx + 8},${y - ph * 0.45} ${l + rw},${y + ph * 0.25} ${l + rw},${y + ph} Z`} className="rk-acc" />
              <path d={`M${cx + 6},${y - ph * 0.3} C${l + rw - 4},${y + ph * 0.2} ${l + rw},${y + ph * 0.5} ${l + rw},${y + ph} L${cx + 8},${y + ph} Z`} className="rk-shade" />
            </>
          );
        else
          body = (
            <>
              <rect x={l} y={y} width={rw} height={ph} className="rk-body" />
              {kind === 'engine' ? (
                <>
                  <path d={`M${l},${y + ph * 0.15} L${l - 15},${y + ph + 8} L${l},${y + ph} Z`} className="rk-acc" />
                  <path d={`M${l + rw},${y + ph * 0.15} L${l + rw + 15},${y + ph + 8} L${l + rw},${y + ph} Z`} className="rk-acc" />
                  <path d={`M${cx - 12},${base} L${cx + 12},${base} L${cx + 16},${base + 10} L${cx - 16},${base + 10} Z`} className="rk-noz" />
                </>
              ) : kind === 'cabin' ? (
                <>
                  <circle cx={cx} cy={y + ph / 2} r={Math.min(9, ph * 0.32)} className="rk-win-f" />
                  <circle cx={cx} cy={y + ph / 2} r={Math.min(6.5, ph * 0.23)} className="rk-win" />
                </>
              ) : (
                <rect x={l} y={y + ph * 0.38} width={rw} height={ph * 0.24} className="rk-acc" />
              )}
              <rect x={cx + 6} y={y} width={rw / 2 - 6} height={ph} className="rk-shade" />
              <line x1={l} x2={l + rw} y1={y} y2={y} className="rk-sep" />
            </>
          );
        return (
          <g key={`${i}-${fresh ? bump : ''}`} className={`rk-part${on ? ' on' : ' ghost'}${!on && i === built ? ' next' : ''}${fresh ? ' drop' : ''}`}>
            {body}
            {fresh ? (
              <g className="rk-spark">
                {[0, 60, 120, 180, 240, 300].map((a) => (
                  <line key={a} x1={cx} y1={y + ph / 2} x2={cx} y2={y + ph / 2 - 30} transform={`rotate(${a} ${cx} ${y + ph / 2})`} />
                ))}
              </g>
            ) : null}
          </g>
        );
      })}
    </>
  );
}

function RocketPad({ p, cx, ground = GROUND, bump }: { p: Project; cx: number; ground?: number; bump: number | null }) {
  const { n, built } = unitsOf(p);
  const st = p.status;
  const padH = 14;
  const base = ground - padH - 10;
  const ph = Math.min(32, 270 / n);
  const top = base - n * ph - ph * 0.7;
  const tx = cx + 54;
  const armY = built < n ? base - built * ph - ph / 2 : base - n * ph + ph / 2;
  return (
    <g className={`rkt st-${st}`}>
      {st === 'idea' ? (
        <g className="rk-hangar">
          <path d={`M${cx - 66},${ground} V${top + 40} Q${cx},${top - 40} ${cx + 66},${top + 40} V${ground} Z`} />
        </g>
      ) : null}
      {/* la tour de lancement */}
      {st === 'active' || st === 'paused' ? (
        <g className="rk-tower">
          <line x1={tx - 6} x2={tx - 6} y1={ground - padH} y2={top - 10} />
          <line x1={tx + 6} x2={tx + 6} y1={ground - padH} y2={top - 10} />
          <polyline points={Array.from({ length: Math.floor((ground - padH - top + 10) / 12) + 1 }, (_, k) => `${tx + (k % 2 ? 6 : -6)},${ground - padH - k * 12}`).join(' ')} />
          <rect x={tx - 9} y={top - 14} width="18" height="5" className="rk-tw-top" />
          <circle cx={tx} cy={top - 20} r="4" className="rk-beacon" />
          <g className="rk-arm">
            <rect x={cx + 24} y={armY - 3} width={tx - 6 - cx - 24} height="6" />
            <path d={`M${cx + 24},${armY - 8} v16`} className="rk-grip" />
          </g>
        </g>
      ) : null}
      {/* le pas de tir */}
      <g className="rk-pad">
        <path d={`M${cx - 30},${ground - padH} L${cx - 40},${ground} M${cx + 30},${ground - padH} L${cx + 40},${ground}`} className="rk-leg" />
        <rect x={cx - 56} y={ground - padH} width="112" height="8" rx="2" />
        <line x1={cx - 56} x2={cx + 56} y1={ground - padH + 1} y2={ground - padH + 1} className="rk-hz" />
      </g>
      {st === 'active' ? (
        <g className="rk-vapor">
          <circle cx={cx - 22} cy={ground - padH - 4} r="6" />
          <circle cx={cx + 22} cy={ground - padH - 4} r="6" className="v2" />
        </g>
      ) : null}
      <RocketParts cx={cx} base={base} n={n} built={built} ph={ph} bump={bump} ghost={st !== 'done'} />
      {st === 'idea' ? (
        <g className="bd-sign rk-sign" transform={`translate(${cx} ${ground - 24})`}>
          <rect x="-40" y="-30" width="80" height="24" rx="5" />
          <text x="0" y="-13">À l’étude</text>
        </g>
      ) : null}
      {st === 'paused' ? (
        <g className="rk-hold" transform={`translate(${cx} ${top - 18})`}>
          <rect x="-32" y="-12" width="64" height="22" rx="5" />
          <text x="0" y="3.5">EN PAUSE</text>
        </g>
      ) : null}
    </g>
  );
}

/** Une planète : un projet fini dans la base spatiale. */
function Planet({ p, x, y, r, i }: { p: Project; x: number; y: number; r: number; i: number }) {
  const gid = `pl-${p.id}`;
  return (
    <g className="plnt" transform={`translate(${x} ${y})`} style={{ animationDelay: `-${i * 1.3}s` }}>
      <defs>
        <radialGradient id={gid} cx="0.35" cy="0.35">
          <stop offset="0" style={{ stopColor: 'color-mix(in srgb, var(--pc) 35%, #fff)' }} />
          <stop offset="1" style={{ stopColor: 'var(--pc)' }} />
        </radialGradient>
      </defs>
      {i % 2 ? <ellipse rx={r * 1.8} ry={r * 0.42} className="plnt-ring back" transform="rotate(-18)" /> : null}
      <circle r={r} fill={`url(#${gid})`} />
      <path d={`M${-r * 0.6},${-r * 0.2} q${r * 0.6},${r * 0.3} ${r * 1.2},0`} className="plnt-band" />
      {i % 2 ? <path d={`M${-r * 1.8},0 A${r * 1.8},${r * 0.42} 0 0 0 ${r * 1.8},0`} className="plnt-ring" transform="rotate(-18)" /> : null}
      <line x1="0" y1={-r} x2="0" y2={-r - 14} className="plnt-pole" />
      <path d={`M0,${-r - 14} l12,4 l-12,4 Z`} className="plnt-flag" />
    </g>
  );
}

/* =================================================================
   La grande scène : tous les projets côte à côte, rangés par quartier
   ================================================================= */
function Slot({ p, cx, scene, color, onPick }: { p: Project; cx: number; scene: BuildScene; color: string; onPick: (id: string) => void }) {
  const bump = useBump(p.tasks.filter((t) => t.done).length);
  const cd = countdown(p, scene);
  const pct = Math.round(projectProgress(p) * 100);
  return (
    <g
      className={`bslot st-${p.status}`}
      style={{ '--pc': color } as CSSProperties}
      role="button"
      tabIndex={0}
      aria-label={`${p.name} : ${STATUS_TAG[scene][p.status]}, ${pct} %`}
      onClick={() => onPick(p.id)}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(p.id)}
    >
      <rect x={cx - SLOT / 2} y="30" width={SLOT} height={GROUND} className="clb-hit" />
      {scene === 'ville' ? <Building p={p} cx={cx} bump={bump} /> : <RocketPad p={p} cx={cx} bump={bump} />}
      <g className="bslot-plate">
        <rect x={cx - 70} y={GROUND + 3} width="140" height="25" rx="12.5" />
        <text x={cx} y={GROUND + 20.5}>
          {short(p.name, 16)}
        </text>
      </g>
      {cd ? (
        <text x={cx} y={GROUND + 44} className={`bslot-cd${cd.left < 0 ? ' late' : cd.left <= 7 ? ' soon' : ''}`}>
          {cd.tag}
        </text>
      ) : p.status !== 'idea' && p.status !== 'done' ? (
        <text x={cx} y={GROUND + 44} className="bslot-cd">
          {pct} %
        </text>
      ) : null}
    </g>
  );
}

export function ProjectStage({ projects, scene, colorOf, onPick }: { projects: Project[]; scene: BuildScene; colorOf: (p: Project) => string; onPick: (id: string) => void }) {
  const order: ProjectStatus[] = scene === 'ville' ? ['done', 'active', 'paused', 'idea'] : ['active', 'paused', 'idea'];
  const groups = order.map((s) => ({ s, list: projects.filter((p) => p.status === s) })).filter((g) => g.list.length);
  let x = PAD;
  const slots: { p: Project; cx: number }[] = [];
  const districts: { s: ProjectStatus; x0: number; x1: number }[] = [];
  groups.forEach((g, gi) => {
    if (gi) x += GAP;
    const x0 = x;
    g.list.forEach((p) => {
      slots.push({ p, cx: x + SLOT / 2 });
      x += SLOT;
    });
    districts.push({ s: g.s, x0, x1: x });
  });
  x += PAD;
  const vbW = Math.max(x, 620);
  const off = (vbW - x) / 2;
  const planets = scene === 'espace' ? projects.filter((p) => p.status === 'done') : [];
  // on recadre le ciel vide au-dessus du plus haut bâtiment (ou de la plus haute fusée)
  const needs = slots.map(({ p }) => {
    const { n } = unitsOf(p);
    if (scene === 'ville') return GROUND - n * Math.min(34, 300 / n) - (p.status === 'done' ? 52 : 62);
    const ph = Math.min(32, 270 / n);
    return GROUND - 24 - n * ph - ph * 0.7 - 30;
  });
  const vbY = slots.length ? Math.max(0, Math.min(250, Math.min(...needs) - (planets.length ? 96 : 14))) : planets.length ? 120 : 240;
  const vbH = VBH - vbY;
  const scroller = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const firstActive = slots.find((s) => s.p.status === 'active');
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const check = () => setOver(el.scrollWidth > el.clientWidth + 4);
    check();
    // on montre d'abord les chantiers en cours
    if (firstActive && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, ((firstActive.cx + off - SLOT) / vbW) * el.scrollWidth - 10);
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, vbW]);
  const v = scene === 'ville';
  return (
    <section className={`bst s-${scene}`} aria-label={v ? 'Ta ville en construction' : 'Ta base de lancement'}>
      <div className="bst-scroll" ref={scroller}>
        <svg viewBox={`0 ${vbY} ${vbW} ${vbH}`} className="bst-svg" style={{ '--ar': vbW / vbH } as CSSProperties} preserveAspectRatio="xMidYMax meet">
          {/* le sol */}
          {v ? (
            <g className="bst-ground">
              <rect x="-3000" y={GROUND} width={vbW + 6000} height="30" className="sidewalk" />
              <rect x="-3000" y={GROUND + 30} width={vbW + 6000} height={VBH} className="road" />
              <line x1="-3000" x2={vbW + 3000} y1={GROUND + 30} y2={GROUND + 30} className="curb" />
              {Array.from({ length: Math.ceil(vbW / 60) + 2 }, (_, i) => (
                <line key={i} x1={i * 60 - 40} x2={i * 60 - 12} y1={GROUND + 74} y2={GROUND + 74} className="lane" />
              ))}
            </g>
          ) : (
            <g className="bst-ground">
              <rect x="-3000" y={GROUND} width={vbW + 6000} height={VBH} className="field" />
              <line x1="-3000" x2={vbW + 3000} y1={GROUND} y2={GROUND} className="edge" />
              {Array.from({ length: Math.ceil(vbW / 30) + 2 }, (_, i) => (
                <circle key={i} cx={i * 30 - 15} cy={GROUND + 3} r="1.8" className="rwl" style={{ animationDelay: `${(i % 6) * 0.25}s` }} />
              ))}
            </g>
          )}
          {/* les réverbères de la ville */}
          {v
            ? slots.map(({ cx }, i) => (
                <g key={i} transform={`translate(${cx + off - SLOT / 2 + 2} ${GROUND})`} className="bst-lamp">
                  <circle cy="-62" r="16" className="glow" />
                  <line x1="0" y1="0" x2="0" y2="-60" />
                  <path d="M0,-60 q0,-6 8,-6" />
                  <circle cx="9" cy="-64" r="3.4" className="bulb" />
                </g>
              ))
            : null}
          {/* les noms des quartiers, peints au sol */}
          {districts.map((d) => {
            const label = DISTRICT[scene][d.s].toUpperCase();
            const w = label.length * 13 + 26;
            const cx = (d.x0 + d.x1) / 2 + off;
            return (
              <g key={d.s} className="bst-district-g">
                <rect x={cx - w / 2} y={GROUND + 56} width={w} height="22" rx="4" className="dbg" />
                <text x={cx} y={GROUND + 72} className="bst-district">
                  {label}
                </text>
              </g>
            );
          })}
          {/* les planètes : les projets finis de la base */}
          {planets.length ? (
            <g className="bst-planets">
              <text x="16" y={vbY + 24} className="bst-space-t">
                {DISTRICT.espace.done}
              </text>
              {planets.map((p, i) => {
                const px = (vbW * (i + 1)) / (planets.length + 1);
                const py = vbY + 50 + (i % 2) * 28;
                return (
                  <g
                    key={p.id}
                    style={{ '--pc': colorOf(p) } as CSSProperties}
                    role="button"
                    tabIndex={0}
                    aria-label={`${p.name} : en orbite`}
                    onClick={() => onPick(p.id)}
                    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onPick(p.id)}
                    className="bst-pl"
                  >
                    <Planet p={p} x={px} y={py} r={15 + Math.min(8, p.tasks.length)} i={i} />
                    <text x={px} y={py + 34 + Math.min(8, p.tasks.length)} className="bst-pl-t">
                      {short(p.name, 16)}
                    </text>
                  </g>
                );
              })}
            </g>
          ) : null}
          {/* les projets */}
          {slots.map(({ p, cx }) => (
            <Slot key={p.id} p={p} cx={cx + off} scene={scene} color={colorOf(p)} onPick={onPick} />
          ))}
          {!slots.length ? (
            <g className="bd-sign bst-empty" transform={`translate(${vbW / 2} ${GROUND})`}>
              {v ? null : (
                <g className="rk-pad">
                  <rect x="-56" y="-14" width="112" height="8" rx="2" />
                </g>
              )}
              <line x1="0" y1="0" x2="0" y2="-40" />
              <rect x="-80" y="-84" width="160" height="46" rx="6" />
              <text x="0" y="-65">{v ? 'Ton prochain chantier' : 'Pas de tir libre'}</text>
              <text x="0" y="-48">{v ? 'ici' : 'pour ta prochaine fusée'}</text>
            </g>
          ) : null}
        </svg>
      </div>
      {over ? (
        <p className="bst-hint" aria-hidden="true">
          Fais glisser pour voir {v ? 'toute la ville' : 'toute la base'} →
        </p>
      ) : null}
    </section>
  );
}

/** L'illustration d'une fiche : le bâtiment, la fusée, ou la planète d'un projet fini. */
export function ProjectArt({ p, scene, color, bump }: { p: Project; scene: BuildScene; color: string; bump: number | null }) {
  const v = scene === 'ville';
  return (
    <svg viewBox="-40 0 280 390" className={`bc-art s-${scene}`} style={{ '--pc': color } as CSSProperties} aria-hidden="true">
      {!v ? (
        <g className="bc-stars">
          {SPACE_STARS.slice(0, 26).map((s, i) => (
            <circle key={i} cx={-40 + (s.x / 1000) * 280} cy={(s.y / 820) * 300} r={s.r} />
          ))}
        </g>
      ) : null}
      {v ? (
        <>
          <rect x="-40" y="360" width="280" height="30" className="bc-gr v" />
          <Building p={p} cx={100} ground={360} bump={bump} />
        </>
      ) : p.status === 'done' ? (
        <>
          <ellipse cx="100" cy="190" rx="122" ry="34" className="bc-orb-l" />
          <Planet p={p} x={100} y={190} r={62} i={1} />
          <g className="bc-orbit">
            <g transform="rotate(90) scale(0.32) translate(0 20)">
              <RocketParts cx={0} base={60} n={4} built={4} ph={34} bump={null} ghost={false} />
            </g>
            <animateMotion dur="9s" repeatCount="indefinite" rotate="auto" path="M-22,190 A122,34 0 1 0 222,190 A122,34 0 1 0 -22,190 Z" />
          </g>
        </>
      ) : (
        <>
          <rect x="-40" y="360" width="280" height="30" className="bc-gr e" />
          <RocketPad p={p} cx={92} ground={360} bump={bump} />
        </>
      )}
    </svg>
  );
}

/* =================================================================
   Les chiffres illustrés
   ================================================================= */
function Pile({ n, scene }: { n: number; scene: BuildScene }) {
  const spots: [number, number][] = [];
  [4, 3, 2, 1].forEach((row, r) => {
    for (let k = 0; k < row; k++) spots.push([4 + r * 6.5 + k * 13, 30 - r * 7.5]);
  });
  return (
    <svg viewBox="0 0 60 36" className={`bs4-pile s-${scene}`} aria-hidden="true">
      {spots.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="12" height="6.5" rx={scene === 'ville' ? 1 : 3} className={i < n ? 'on' : ''} style={{ animationDelay: `${i * 0.06}s` }} />
      ))}
    </svg>
  );
}

export function BuildStats({ projects, scene }: { projects: Project[]; scene: BuildScene }) {
  const today = todayKey();
  const week = projects.reduce((a, p) => a + p.tasks.filter((t) => t.done && t.doneAt && diffDays(t.doneAt, today) < 7).length, 0);
  const active = projects.filter((p) => p.status === 'active').length;
  const done = projects.filter((p) => p.status === 'done').length;
  const next = projects.filter((p) => p.status !== 'done' && p.deadline).sort((a, b) => (a.deadline || '').localeCompare(b.deadline || ''))[0];
  const cd = next ? countdown(next, scene, today) : null;
  const v = scene === 'ville';
  return (
    <section className={`xs4 bs4 s-${scene}`}>
      <div className="xs4-t t1">
        <Pile n={week} scene={scene} />
        <b>{week}</b>
        <span>{v ? (week > 1 ? 'briques posées' : 'brique posée') : week > 1 ? 'pièces assemblées' : 'pièce assemblée'} cette semaine</span>
      </div>
      <div className="xs4-t t2">
        {v ? <HardHat aria-hidden="true" /> : <Rocket aria-hidden="true" />}
        <b>{active}</b>
        <span>{v ? `chantier${active > 1 ? 's' : ''} en cours` : `fusée${active > 1 ? 's' : ''} sur le pas de tir`}</span>
      </div>
      <div className="xs4-t t3">
        {v ? <Building2 aria-hidden="true" /> : <Orbit aria-hidden="true" />}
        <b>{done}</b>
        <span>{v ? `bâtiment${done > 1 ? 's' : ''} inauguré${done > 1 ? 's' : ''}` : `planète${done > 1 ? 's' : ''} conquise${done > 1 ? 's' : ''}`}</span>
      </div>
      <div className="xs4-t t4">
        <span className={`bs4-board${cd && cd.left < 0 ? ' late' : ''}`}>{cd ? cd.tag : '–'}</span>
        <span>
          {v ? 'prochaine livraison' : 'prochain lancement'}
          {next ? (
            <>
              <br />
              <b className="bs4-name">{short(next.name, 22)}</b>
            </>
          ) : null}
        </span>
      </div>
    </section>
  );
}

/* =================================================================
   La tâche du jour : le chef de chantier ou le directeur de vol
   ================================================================= */
function Foreman() {
  return (
    <g className="ftc-man">
      <path d="M22,140 C24,104 38,92 60,92 C82,92 96,104 98,140 Z" className="ftc-shirt" />
      <path d="M34,140 L38,100 C46,95 52,94 60,94 C68,94 74,95 82,100 L86,140 Z" className="ftc-vest" />
      <path d="M36,118 H84 M35,128 H85" className="ftc-strip" />
      <path d="M52,94 L60,110 L68,94" className="ftc-collar" />
      <g className="ftc-hd">
        <circle cx="60" cy="62" r="23" className="ftc-skin" />
        <circle cx="52" cy="60" r="2.4" className="ftc-eye" />
        <circle cx="68" cy="60" r="2.4" className="ftc-eye" />
        <path d="M48,71 C52,67 58,68 60,70 C62,68 68,67 72,71 C68,74 64,73 60,72 C56,73 52,74 48,71 Z" className="ftc-must" />
        <path d="M54,78 Q60,82 66,78" className="ftc-mouth" />
        <path d="M35,52 C35,30 85,30 85,52 Z" className="ftc-hat" />
        <path d="M30,52 H90 V56 H30 Z" className="ftc-hat brim" />
        <rect x="56" y="34" width="8" height="18" rx="3" className="ftc-hat ridge" />
      </g>
      <g className="ftc-clip">
        <rect x="86" y="96" width="26" height="34" rx="3" />
        <rect x="90" y="102" width="18" height="24" className="pp" />
        <path d="M92,108 h12 M92,113 h14 M92,118 h10" />
      </g>
    </g>
  );
}
function FlightDirector() {
  return (
    <g className="ftc-man">
      <path d="M22,140 C24,104 38,92 60,92 C82,92 96,104 98,140 Z" className="ftc-suit" />
      <path d="M50,94 L60,140 L70,94 Z" className="ftc-white" />
      <path d="M57,100 L60,96 L63,100 L61.5,124 L60,128 L58.5,124 Z" className="ftc-tie" />
      <rect x="36" y="112" width="12" height="7" rx="2" className="ftc-badge" />
      <g className="ftc-hd">
        <circle cx="60" cy="62" r="23" className="ftc-skin" />
        <path d="M37,58 C36,36 50,32 62,33 C76,34 86,42 83,58 C78,46 68,42 56,44 C46,45 40,50 37,58 Z" className="ftc-hair" />
        <circle cx="52" cy="62" r="2.4" className="ftc-eye" />
        <circle cx="68" cy="62" r="2.4" className="ftc-eye" />
        <path d="M53,74 Q60,79 67,74" className="ftc-mouth" />
        <path d="M34,62 C32,34 88,34 86,62" className="ftc-hs" />
        <rect x="30" y="56" width="9" height="15" rx="4" className="ftc-ear" />
        <rect x="81" y="56" width="9" height="15" rx="4" className="ftc-ear" />
        <path d="M34,70 C36,80 44,82 50,80" className="ftc-mic" />
        <circle cx="51" cy="80" r="2.6" className="ftc-mic-h" />
      </g>
      <g className="ftc-clip tab">
        <rect x="84" y="98" width="30" height="22" rx="3" />
        <rect x="87" y="101" width="24" height="16" rx="1.5" className="pp" />
        <path d="M89,113 l5,-5 l4,3 l6,-7 l4,4" />
      </g>
    </g>
  );
}

export function TodayTask({ projects, scene, colorOf, onDone }: { projects: Project[]; scene: BuildScene; colorOf: (p: Project) => string; onDone: (p: Project, t: Task) => void }) {
  const today = todayKey();
  const cands = projects
    .filter((p) => p.status === 'active')
    .map((p) => ({ p, t: p.tasks.find((t) => !t.done) }))
    .filter((c): c is { p: Project; t: Task } => !!c.t)
    .sort((a, b) => (a.p.deadline || '9999').localeCompare(b.p.deadline || '9999') || projectProgress(b.p) - projectProgress(a.p));
  const [k, setK] = useState(0);
  const c = cands.length ? cands[k % cands.length] : null;
  const v = scene === 'ville';
  let why = '';
  if (c) {
    const open = c.p.tasks.filter((t) => !t.done).length;
    if (c.p.deadline) {
      const left = diffDays(today, c.p.deadline);
      why = left < 0 ? 'l’échéance est dépassée, on rattrape !' : left === 0 ? 'échéance aujourd’hui !' : `échéance dans ${plural(left, 'jour')}`;
    } else why = open === 1 ? (v ? 'la dernière brique avant l’inauguration !' : 'la dernière pièce avant le décollage !') : `encore ${plural(open, v ? 'brique' : 'pièce')} pour finir`;
  }
  return (
    <section className={`card ftc s-${scene}`}>
      <svg viewBox="0 0 120 140" className="ftc-guy" aria-hidden="true">
        {v ? <Foreman /> : <FlightDirector />}
      </svg>
      <div className="ftc-bub">
        <p className="ftc-eye-t">{v ? 'Le chef de chantier' : 'Le directeur de vol'}</p>
        {c ? (
          <>
            <p className="ftc-say">{v ? 'Aujourd’hui, on pose cette brique :' : 'Ta mission du jour :'}</p>
            <NextTask key={c.t.id} task={c.t} color={colorOf(c.p)} onDone={() => onDone(c.p, c.t)} />
            <p className="ftc-why">
              <i style={{ background: colorOf(c.p) }} />
              <span>
                <b>{c.p.name}</b> · {why}
              </span>
            </p>
            {cands.length > 1 ? (
              <button type="button" className="btn ghost small ftc-alt" onClick={() => setK(k + 1)}>
                <RefreshCw aria-hidden="true" /> {v ? 'Une autre brique' : 'Une autre mission'}
              </button>
            ) : null}
          </>
        ) : (
          <p className="ftc-say">{v ? 'Rien à poser pour l’instant : ouvre un chantier ou ajoute une brique à un projet.' : 'Aucune mission en attente : installe une fusée sur le pas de tir.'}</p>
        )}
      </div>
    </section>
  );
}

/* =================================================================
   La fête : l'inauguration ou le décollage
   ================================================================= */
export function BuildParty({ p, scene, color, onClose }: { p: Project; scene: BuildScene; color: string; onClose: () => void }) {
  const v = scene === 'ville';
  const full: Project = { ...p, status: 'done' };
  const fn = unitsOf(full).n;
  const bsc = Math.min(1.35, 205 / (fn * Math.min(34, 300 / fn) + 46));
  const rx = 48 * bsc + 22;
  return (
    <div className={`bpt s-${scene}`} role="dialog" aria-label={v ? `Inauguration : ${p.name}` : `Décollage : ${p.name}`} style={{ '--pc': color } as CSSProperties}>
      {v ? (
        <svg viewBox="0 0 400 330" className="bpt-svg" aria-hidden="true">
          {[
            [80, 70, 0],
            [320, 60, 0.5],
            [210, 34, 1],
            [120, 140, 1.5],
            [290, 150, 0.8],
          ].map(([x, y, d], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <g className="bpt-fw" style={{ animationDelay: `${d}s` }}>
                {Array.from({ length: 12 }, (_, k) => (
                  <line key={k} x1="0" y1="-8" x2="0" y2="-30" transform={`rotate(${k * 30})`} style={{ stroke: ['#ffd84a', '#ff6fa8', '#5fd0ff', '#8cf07a'][(i + k) % 4] }} />
                ))}
              </g>
            </g>
          ))}
          <rect x="-20" y="300" width="440" height="14" className="bpt-gr" />
          <rect x="-20" y="314" width="440" height="30" className="bpt-road" />
          <path d="M-10,330 H410" className="bpt-lane" />
          <g transform={`translate(200 300) scale(${bsc}) translate(-200 -440)`}>
            <Building p={full} cx={200} bump={null} />
          </g>
          <g className="bpt-rib" style={{ '--lx': `${200 - rx}px`, '--rx': `${200 + rx}px` } as CSSProperties}>
            <line x1={200 - rx} y1="300" x2={200 - rx} y2="270" className="bpt-post" />
            <line x1={200 + rx} y1="300" x2={200 + rx} y2="270" className="bpt-post" />
            <path d={`M${200 - rx},274 Q${200 - rx / 2},282 200,280`} className="bpt-r l" />
            <path d={`M${200 + rx},274 Q${200 + rx / 2},282 200,280`} className="bpt-r r" />
            <g className="bpt-bow">
              <g transform="translate(200 280)">
                <path d="M0,0 L-14,-9 L-14,9 Z M0,0 L14,-9 L14,9 Z" />
                <circle r="3.5" />
              </g>
            </g>
          </g>
        </svg>
      ) : (
        <svg viewBox="0 0 400 360" className="bpt-svg" aria-hidden="true">
          <g className="bpt-stars">
            {SPACE_STARS.slice(0, 50).map((s, i) => (
              <circle key={i} cx={(s.x / 1000) * 400} cy={(s.y / 820) * 330} r={s.r} />
            ))}
          </g>
          <g className="bpt-newpl">
            <g transform="translate(320 70)">
              <circle r="26" className="bpt-pl" />
              <ellipse rx="44" ry="9" className="bpt-pl-ring" transform="rotate(-16)" />
            </g>
          </g>
          <rect x="-20" y="330" width="440" height="40" className="bpt-field" />
          <g className="bpt-pad">
            <rect x="144" y="316" width="112" height="8" rx="2" />
          </g>
          <g className="bpt-rk">
            <path d="M188,306 Q200,350 212,306 Z" className="bpt-flame" />
            <path d="M193,306 Q200,334 207,306 Z" className="bpt-flame in" />
            <RocketParts cx={200} base={306} n={unitsOf(full).n} built={unitsOf(full).n} ph={Math.min(32, 230 / unitsOf(full).n)} bump={null} ghost={false} />
          </g>
          <g className="bpt-smoke">
            {Array.from({ length: 9 }, (_, i) => (
              <circle key={i} cx={200 + (i - 4) * 16} cy={322} r={14 + (i % 3) * 4} style={{ animationDelay: `${0.4 + (i % 4) * 0.12}s`, '--dx': `${(i - 4) * 22}px` } as CSSProperties} />
            ))}
          </g>
        </svg>
      )}
      <span className="smp-confetti">
        <Confetti n={30} />
      </span>
      <p className="smp-eyebrow">{v ? 'Inauguration' : 'Décollage réussi'}</p>
      <h2 className="smp-title">{p.name}</h2>
      <p className="smp-sub">{v ? 'Le ruban est coupé : un nouveau bâtiment s’élève dans ta ville.' : 'Ta fusée est en orbite : une nouvelle planète rejoint ta galaxie.'}</p>
      <button type="button" className="btn primary" onClick={onClose}>
        Bravo !
      </button>
    </div>
  );
}
