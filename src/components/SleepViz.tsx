// Page Sommeil en images : 2 décors au choix (ciel étoilé, ville endormie), le lit et son dormeur,
// les jauges illustrées, la qualité en vignettes de ciel, la durée en colonnes de ciel,
// « Mon ciel » à collectionner et le mode « Bonne nuit » (respiration guidée, puis réveil).
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Building2, ChevronLeft, Moon, Sparkles, Star, Sun, X } from 'lucide-react';
import { Stage } from './GymBits';
import { Sheet } from './ui';
import { getDay, getSettings, sleepOf, updateDay, updateSettings, useDocs } from '../lib/data';
import { fromKey, lastDays, minToTime, nowTime, shortDate, sleepHours, timeToMin, todayKey } from '../lib/date';
import { hours } from '../lib/format';
import { sleepQ3 } from '../lib/labels';
import { CONSTELLATIONS, countByKind, nightReached, SKY_KINDS, SKY_TIER, SKY_TIERS, skyColor, skyOf, skyRarityText, type Constellation, type SkyKind, type SkyStar } from '../lib/sky';
import type { DateKey } from '../lib/types';

export type SleepScene = 'etoiles' | 'ville';
export const sleepSceneOf = (v?: string): SleepScene => (v === 'ville' ? v : 'etoiles');

/** Petit générateur fixe (même dessin à chaque affichage). */
const seq = (n: number, f: (i: number, r: (k: number) => number) => any) =>
  Array.from({ length: n }, (_, i) => f(i, (k: number) => (((Math.sin((i + 1) * 12.9898 * k) * 43758.5453) % 1) + 1) % 1));

/* =================================================================
   Les décors (fond fixe derrière la page)
   ================================================================= */
const STARS = seq(110, (_i, r) => ({ x: r(1) * 1000, y: r(2) * 760, s: 0.6 + r(3) * 1.9, d: r(4) * 6, t: 2.5 + r(5) * 4 }));
const SPARKS = seq(8, (_i, r) => ({ x: 60 + r(1) * 880, y: 40 + r(2) * 480, s: 7 + r(3) * 7, d: r(4) * 5 }));
const SHOOTS = [
  { x: 640, y: 90, d: 1.5 },
  { x: 300, y: 160, d: 8.5 },
  { x: 820, y: 250, d: 15 },
];
/** Position de la lune selon l'heure : elle traverse le ciel de 20 h à 7 h. */
function moonAt(now = new Date()) {
  const m = now.getHours() * 60 + now.getMinutes();
  const t = Math.min(1, Math.max(0, ((m - 20 * 60 + 1440) % 1440) / (11 * 60)));
  // reste dans la partie visible sur un téléphone (le décor est recadré sur les côtés)
  return { x: 250 + 500 * t, y: 330 - Math.sin(Math.PI * t) * 200 };
}

function StarField({ n = STARS.length }: { n?: number }) {
  return (
    <g className="ns-stars">
      {STARS.slice(0, n).map((s, i) => (
        <circle key={i} cx={s.x} cy={s.y} r={s.s} style={{ animationDelay: `-${s.d}s`, animationDuration: `${s.t}s` }} />
      ))}
    </g>
  );
}
/** Croissant de lune tourné vers la gauche, rayon r. */
const crescent = (r: number) => `M${r * 0.2},${-r} A${r},${r} 0 1 0 ${r * 0.2},${r} A${r * 0.72},${r * 0.86} 0 1 1 ${r * 0.2},${-r} Z`;
const sparkle = (s: number) => `M0,${-s} C${s * 0.16},${-s * 0.16} ${s * 0.16},${-s * 0.16} ${s},0 C${s * 0.16},${s * 0.16} ${s * 0.16},${s * 0.16} 0,${s} C${-s * 0.16},${s * 0.16} ${-s * 0.16},${s * 0.16} ${-s},0 C${-s * 0.16},${-s * 0.16} ${-s * 0.16},${-s * 0.16} 0,${-s} Z`;

function MoonDisc({ x, y, r = 46 }: { x: number; y: number; r?: number }) {
  return (
    <g className="ns-moon" transform={`translate(${x} ${y})`}>
      <circle r={r * 3.2} fill="url(#ns-glow)" />
      <circle r={r} fill="#fff6dc" />
      <circle r={r} fill="url(#ns-moonsh)" />
      <circle cx={-r * 0.3} cy={-r * 0.25} r={r * 0.17} className="ns-crater" />
      <circle cx={r * 0.32} cy={r * 0.1} r={r * 0.12} className="ns-crater" />
      <circle cx={-r * 0.05} cy={r * 0.42} r={r * 0.09} className="ns-crater" />
    </g>
  );
}

function SkyDefs() {
  return (
    <defs>
      <radialGradient id="ns-glow">
        <stop offset="0" stopColor="#fff3c4" stopOpacity="0.55" />
        <stop offset="0.35" stopColor="#c9b8ff" stopOpacity="0.18" />
        <stop offset="1" stopColor="#7a6cff" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="ns-moonsh" cx="0.7" cy="0.72" r="0.9">
        <stop offset="0" stopColor="#d9c9a4" stopOpacity="0.55" />
        <stop offset="0.6" stopColor="#fff6dc" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ns-aur1" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#5dffb0" stopOpacity="0" />
        <stop offset="0.55" stopColor="#5dffb0" stopOpacity="0.55" />
        <stop offset="1" stopColor="#4ad0ff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ns-aur2" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#ff7ad9" stopOpacity="0" />
        <stop offset="0.6" stopColor="#b27bff" stopOpacity="0.45" />
        <stop offset="1" stopColor="#6a5cff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ns-shoot" x1="0" x2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#fff" />
      </linearGradient>
      <filter id="ns-blur" x="-20%" y="-50%" width="140%" height="200%">
        <feGaussianBlur stdDeviation="22" />
      </filter>
    </defs>
  );
}

function Etoiles() {
  const [moon, setMoon] = useState(moonAt);
  useEffect(() => {
    const t = window.setInterval(() => setMoon(moonAt()), 60000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <>
      <svg className="ns-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
        <SkyDefs />
        <rect width="1000" height="1000" className="ns-bg" />
        <ellipse cx="520" cy="360" rx="620" ry="90" transform="rotate(-24 520 360)" className="ns-milky" filter="url(#ns-blur)" />
        <g className="ns-aurora">
          <path d="M-60,250 C120,170 260,320 440,230 C620,140 760,300 1060,200 L1060,520 C760,600 620,440 440,530 C260,620 120,470 -60,560 Z" fill="url(#ns-aur1)" className="a1" />
          <path d="M-60,330 C160,250 330,390 520,300 C700,215 840,350 1060,290 L1060,560 C840,620 700,500 520,580 C330,660 160,520 -60,600 Z" fill="url(#ns-aur2)" className="a2" />
        </g>
        <StarField />
        <g className="ns-sparks">
          {SPARKS.map((s, i) => (
            <path key={i} d={sparkle(s.s)} transform={`translate(${s.x} ${s.y})`} style={{ animationDelay: `-${s.d}s` }} />
          ))}
        </g>
        {SHOOTS.map((s, i) => (
          <g key={i} transform={`translate(${s.x} ${s.y}) rotate(152)`}>
            <line x1="0" y1="0" x2="150" y2="0" className="ns-shoot" style={{ animationDelay: `${s.d}s` }} />
          </g>
        ))}
        <MoonDisc x={moon.x} y={moon.y} />
        <path d="M0,830 C140,780 260,800 380,770 C520,735 640,790 760,760 C860,735 940,750 1000,740 L1000,1000 L0,1000 Z" className="ns-hill far" />
        <path d="M0,880 C120,850 230,880 360,850 C480,822 600,870 720,850 C840,830 930,860 1000,850 L1000,1000 L0,1000 Z" className="ns-hill near" />
        <g className="ns-pines">
          {[70, 110, 150, 820, 870, 925].map((x, i) => (
            <path key={i} d={`M${x},${862 - (i % 2) * 10} l-16,44 h10 l-14,34 h40 l-14,-34 h10 Z`} />
          ))}
        </g>
      </svg>
    </>
  );
}

/* La ville endormie : les fenêtres s'éteignent une à une, des nuages passent devant la lune. */
const BUILDINGS = (() => {
  const out: { x: number; w: number; h: number; layer: number; roof: number; wins: { x: number; y: number; d: number; t: number; on: boolean }[] }[] = [];
  for (const [layer, base, hmin, hmax, step] of [
    [0, 760, 140, 300, 60],
    [1, 820, 150, 340, 80],
    [2, 880, 110, 260, 100],
  ] as const) {
    let x = -20 - layer * 30;
    let i = 0;
    while (x < 1020) {
      const r = (k: number) => (((Math.sin((i + 1) * (layer + 3) * 7.31 * k) * 9631.17) % 1) + 1) % 1;
      const w = step * (0.7 + r(1) * 0.7);
      const h = hmin + r(2) * (hmax - hmin);
      const wins: (typeof out)[number]['wins'] = [];
      if (layer > 0) {
        for (let wy = base - h + 22; wy < base - 18; wy += 26) {
          for (let wx = x + 12; wx < x + w - 16; wx += 20) {
            const q = r(wx * 0.013 + wy * 0.007);
            if (q < 0.7) wins.push({ x: wx, y: wy, d: q * 40, t: 26 + r(wy * 0.01) * 30, on: q < 0.12 });
          }
        }
      }
      out.push({ x, w, h, layer, roof: r(3), wins });
      x += w + 4 + r(4) * 10;
      i++;
    }
  }
  return out;
})();
const CLOUDS = [
  { y: 200, s: 1, d: 0 },
  { y: 320, s: 0.7, d: -38 },
  { y: 140, s: 0.55, d: -70 },
];
const cloudPath = 'M0,40 C0,22 18,14 32,20 C38,4 64,0 76,14 C90,6 112,12 114,30 C130,30 140,40 136,52 L4,52 C-2,50 -2,44 0,40 Z';

function Ville() {
  return (
    <svg className="ns-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax slice">
      <SkyDefs />
      <rect width="1000" height="1000" className="ns-bg" />
      <StarField n={55} />
      {/* la lune : en haut sur un téléphone, plus bas sur un écran large (le haut du décor y est coupé) */}
      <g className="ns-m-port">
        <MoonDisc x={610} y={190} r={58} />
      </g>
      <g className="ns-m-land">
        <MoonDisc x={700} y={470} r={58} />
      </g>
      <g className="ns-clouds">
        {CLOUDS.map((c, i) => (
          <g key={i} style={{ animationDelay: `${c.d}s` }} className="ns-cloud">
            <path d={cloudPath} transform={`translate(0 ${c.y}) scale(${2.4 * c.s})`} />
          </g>
        ))}
      </g>
      <rect y="700" width="1000" height="300" className="ns-glow-city" />
      {BUILDINGS.map((b, i) => {
        const base = [760, 820, 880][b.layer];
        return (
          <g key={i} className={`ns-b l${b.layer}`}>
            <rect x={b.x} y={base - b.h} width={b.w} height={b.h + 200} rx={3} />
            {b.roof > 0.7 ? <rect x={b.x + b.w * 0.6} y={base - b.h - 26} width={3} height={26} /> : null}
            {b.roof < 0.2 && b.layer === 1 ? <path d={`M${b.x + b.w * 0.2},${base - b.h} l10,-22 h20 l10,22 Z`} /> : null}
            {b.wins.map((w, j) => (
              <rect key={j} x={w.x} y={w.y} width={9} height={12} rx={1.5} className={`ns-win${w.on ? ' stay' : ''}`} style={{ animationDelay: `-${w.d}s`, animationDuration: `${w.t}s` }} />
            ))}
          </g>
        );
      })}
      {/* un chat sur un toit */}
      <g className="ns-cat" transform="translate(300 610)">
        <path d="M0,0 C-2,-12 4,-20 12,-20 L14,-28 L19,-21 L24,-28 L25,-18 C30,-12 30,-2 26,0 Z" />
        <path d="M2,-2 C-14,-4 -20,-16 -14,-26" className="ns-tail" />
        <circle cx="16" cy="-13" r="1.6" className="ns-eye" />
        <circle cx="22" cy="-13" r="1.6" className="ns-eye" />
      </g>
    </svg>
  );
}

export function SleepBackdrop({ scene }: { scene: SleepScene }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.querySelector<HTMLElement>('.backdrop') || document.body), []);
  if (!host) return null;
  return createPortal(
    <div className={`ns ns-${scene}`} aria-hidden="true">
      {scene === 'etoiles' ? <Etoiles /> : <Ville />}
    </div>,
    host,
  );
}

const SCENES: { id: SleepScene; label: string; Icon: typeof Moon }[] = [
  { id: 'etoiles', label: 'Ciel étoilé', Icon: Sparkles },
  { id: 'ville', label: 'Ville endormie', Icon: Building2 },
];
export function SleepScenePicker({ scene }: { scene: SleepScene }) {
  return (
    <div className="ws-pick ns-pick seg small" role="radiogroup" aria-label="Décor de la page">
      {SCENES.map((s) => (
        <button key={s.id} type="button" role="radio" aria-checked={scene === s.id} className={scene === s.id ? 'on' : ''} onClick={() => updateSettings({ sleepScene: s.id })}>
          <s.Icon aria-hidden="true" /> {s.label}
        </button>
      ))}
    </div>
  );
}

/* =================================================================
   Le lit et son dormeur : l'ambiance suit la qualité de la nuit
   ================================================================= */
type Mood = 'good' | 'mid' | 'bad' | 'none';
const moodOf = (q?: number): Mood => (!q ? 'none' : sleepQ3(q) === 4 ? 'good' : sleepQ3(q) === 3 ? 'mid' : 'bad');
const MOOD_TEXT: Record<Mood, string> = {
  good: 'Belle nuit étoilée',
  mid: 'Nuit un peu nuageuse',
  bad: 'Nuit agitée',
  none: 'Nuit pas encore notée',
};

export function SleepHero({ date, wake }: { date: DateKey; wake: number }) {
  const docs = useDocs();
  const night = getDay(docs, date).sleep;
  const mood = moodOf(night?.quality);
  const [waking, setWaking] = useState(false);
  useEffect(() => {
    if (!wake) return;
    setWaking(true);
    const t = window.setTimeout(() => setWaking(false), 2800);
    return () => window.clearTimeout(t);
  }, [wake]);
  return (
    <div className={`sh m-${mood}${waking ? ' waking' : ''}`}>
      <svg viewBox="0 0 360 200" className="sh-svg" role="img" aria-label={MOOD_TEXT[mood]}>
        <defs>
          <linearGradient id="sh-blanket" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" className="sh-b1" />
            <stop offset="1" className="sh-b2" />
          </linearGradient>
          <radialGradient id="sh-lamp">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
        </defs>
        {/* le ciel au-dessus du lit */}
        <g className="sh-sky">
          {seq(14, (i, r) => (
            <path key={i} d={sparkle(1.6 + r(1) * 2.4)} transform={`translate(${30 + r(2) * 300} ${12 + r(3) * 70})`} className="sh-star" style={{ animationDelay: `-${r(4) * 3}s` }} />
          ))}
          <g className="sh-moon" transform="translate(248 46) rotate(-18)">
            <path d={crescent(20)} className="sh-moon-disc" />
          </g>
          <g className="sh-cloud">
            <path d={cloudPath} transform="translate(196 34) scale(0.78)" />
          </g>
          <g className="sh-storm">
            <path d={cloudPath} transform="translate(130 18) scale(1.15)" />
            <path d="M188,78 l-10,18 h9 l-7,16 18,-22 h-9 l7,-12 Z" className="sh-bolt" />
            {seq(7, (i) => (
              <line key={i} x1={150 + i * 12} y1={84} x2={146 + i * 12} y2={96} className="sh-drop" style={{ animationDelay: `-${(i % 4) * 0.25}s` }} />
            ))}
          </g>
          <g className="sh-sun" transform="translate(292 70)">
            <circle r="34" fill="url(#sh-lamp)" />
            <circle r="15" />
          </g>
        </g>
        {/* chevet et lampe */}
        <circle cx="38" cy="112" r="40" fill="url(#sh-lamp)" className="sh-lamp-glow" />
        <rect x="18" y="140" width="40" height="40" rx="5" className="sh-table" />
        <path d="M28,108 L48,108 L54,124 L22,124 Z" className="sh-shade" />
        <rect x="36" y="124" width="4" height="16" className="sh-table" />
        {/* le lit */}
        <rect x="64" y="96" width="14" height="88" rx="6" className="sh-head" />
        <rect x="72" y="140" width="268" height="26" rx="8" className="sh-mattress" />
        <rect x="80" y="166" width="10" height="18" rx="3" className="sh-head" />
        <rect x="322" y="166" width="10" height="18" rx="3" className="sh-head" />
        <ellipse cx="112" cy="134" rx="34" ry="13" className="sh-pillow" />
        {/* le dormeur */}
        <g className="sh-sleeper">
          <path d="M104,150 C102,138 106,131 118,131 C130,131 135,138 134,150 Z" className="sh-pyjama" />
          <g className="sh-arms">
            <path d="M107,138 C98,126 96,112 100,100" className="sh-arm" />
            <path d="M131,138 C140,126 142,112 138,100" className="sh-arm" />
            <circle cx="100" cy="98" r="4.4" className="sh-hand" />
            <circle cx="138" cy="98" r="4.4" className="sh-hand" />
          </g>
          <g className="sh-face">
            <circle cx="118" cy="120" r="17" className="sh-skin" />
            <path d="M101,118 C100,104 110,97 121,98 C130,99 136,105 135,112 C127,108 116,108 108,113 C105,115 103,117 101,118 Z" className="sh-hair" />
            <path d="M102,112 C110,106 126,104 135,108 L135,113 C126,110 111,111 103,117 Z" className="sh-band" />
            <path d="M112,123 q3,2.6 6,0" className="sh-eye-closed" />
            <path d="M124,122 q3,2.6 6,0" className="sh-eye-closed" />
            <circle cx="115" cy="122.5" r="1.4" className="sh-eye-open" />
            <circle cx="127" cy="121.5" r="1.4" className="sh-eye-open" />
            <ellipse cx="110" cy="128" rx="3" ry="1.6" className="sh-blush" />
            <ellipse cx="132" cy="127" rx="3" ry="1.6" className="sh-blush" />
            <path d="M118,130 q3,1.6 6,0" className="sh-mouth" />
          </g>
        </g>
        <path d="M134,124 C170,112 250,114 300,118 C326,120 338,130 338,142 L338,150 L128,150 C126,138 128,128 134,124 Z" fill="url(#sh-blanket)" className="sh-blanket" />
        <path d="M150,132 C190,126 250,128 320,134" className="sh-fold" />
        <g className="sh-pattern">
          {[176, 214, 252, 290].map((x, i) => (
            <path key={i} d={sparkle(3.2)} transform={`translate(${x} ${136 + (i % 2) * 6})`} />
          ))}
        </g>
        <g className="sh-zzz">
          <text x="150" y="98">z</text>
          <text x="164" y="84">z</text>
          <text x="180" y="68">Z</text>
        </g>
      </svg>
      <p className="sh-mood">{waking ? 'Bonjour ! Bien dormi ?' : MOOD_TEXT[mood]}</p>
    </div>
  );
}

/* =================================================================
   Les 4 jauges illustrées
   ================================================================= */
export function SleepGauges({ avg, goal, avgBed, target, spread, debt, n }: { avg: number; goal: number; avgBed: number; target: string; spread: number; debt: number; n: number }) {
  const f = Math.min(1, avg / Math.max(1, goal));
  const r = 22;
  // réveil : l'aiguille des heures sur le coucher moyen
  const bedDeg = avgBed ? ((avgBed % 720) / 720) * 360 : 0;
  const minDeg = avgBed ? ((avgBed % 60) / 60) * 360 : 0;
  const late = avgBed ? Math.round(avgBed - (timeToMin(target) < 720 ? timeToMin(target) + 1440 : timeToMin(target))) : 0;
  const amp = Math.min(1, spread / 120) * 13 + 1.5;
  const wave = `M0,30 ${Array.from({ length: 8 }, (_, i) => `Q${i * 30 + 15},${i % 2 ? 30 + amp : 30 - amp} ${i * 30 + 30},30`).join(' ')} V60 H0 Z`;
  const charge = n ? Math.max(0, 1 - debt / 7) : 1;
  const bc = charge > 0.66 ? '#22c46b' : charge > 0.33 ? '#f2a600' : '#ef4b3b';
  return (
    <section className="sg">
      <div className="sg-t t-moon">
        <span className="sg-lbl">Moyenne 7 nuits</span>
        <svg viewBox="-30 -30 60 60" className="sg-art" aria-hidden="true">
          <defs>
            <clipPath id="sg-moonclip">
              <circle r={r} />
            </clipPath>
          </defs>
          <circle r={r + 6} className="sg-moon-glow" />
          <circle r={r} className="sg-moon-dark" />
          <g clipPath="url(#sg-moonclip)">
            <circle r={r} className="sg-moon-lit" />
            <circle r={r + 1} cx={-2 * r * f - 1} className="sg-moon-dark" />
          </g>
        </svg>
        <b className="sg-big">{avg ? hours(avg) : '–'}</b>
        <small className="sg-sub">{avg ? `${Math.round(f * 100)} % de l’objectif (${hours(goal)})` : `objectif ${hours(goal)}`}</small>
      </div>
      <div className="sg-t t-clock">
        <span className="sg-lbl">Coucher moyen</span>
        <svg viewBox="-30 -30 60 60" className="sg-art" aria-hidden="true">
          <circle cx="-15" cy="-19" r="7" className="sg-bell" />
          <circle cx="15" cy="-19" r="7" className="sg-bell" />
          <path d="M-14,20 l-5,7 M14,20 l5,7" className="sg-leg" />
          <circle r="21" className="sg-clock" />
          <circle r="17" className="sg-face" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1="0" y1="-14.5" x2="0" y2={i % 3 ? -13 : -12} transform={`rotate(${i * 30})`} className="sg-tick" />
          ))}
          <line x1="0" y1="0" x2="0" y2="-9" transform={`rotate(${bedDeg})`} className="sg-hand h" />
          <line x1="0" y1="0" x2="0" y2="-13" transform={`rotate(${minDeg})`} className="sg-hand m" />
          <circle r="1.8" className="sg-pin" />
        </svg>
        <b className="sg-big">{avgBed ? minToTime(avgBed) : '–'}</b>
        <small className="sg-sub">{avgBed ? (Math.abs(late) < 10 ? `pile à l’heure visée (${target})` : `${Math.abs(late)} min ${late > 0 ? 'plus tard' : 'plus tôt'} que ${target}`) : `visé ${target}`}</small>
      </div>
      <div className="sg-t t-wave">
        <span className="sg-lbl">Régularité</span>
        <svg viewBox="0 0 120 60" className="sg-art wide" preserveAspectRatio="none" aria-hidden="true">
          <g className="sg-sea">
            <path d={wave} />
          </g>
        </svg>
        <b className="sg-big">{spread ? `± ${Math.round(spread / 2)} min` : '–'}</b>
        <small className="sg-sub">{!spread ? 'note quelques nuits' : spread <= 40 ? 'mer calme : très régulier' : spread <= 90 ? 'quelques vagues' : 'mer agitée : horaires variables'}</small>
      </div>
      <div className="sg-t t-bat">
        <span className="sg-lbl">Dette de sommeil</span>
        <svg viewBox="0 0 70 40" className="sg-art" aria-hidden="true">
          <rect x="2" y="6" width="58" height="28" rx="6" className="sg-bat" />
          <rect x="61" y="14" width="6" height="12" rx="2" className="sg-bat-cap" />
          <rect x="6" y="10" width={Math.max(2, 50 * charge)} height="20" rx="3" fill={bc} className="sg-bat-in" />
          {charge < 1 ? <path d="M36,10 l-8,11 h6 l-3,9 9,-12 h-6 l3,-8 Z" className="sg-bolt" /> : null}
        </svg>
        <b className="sg-big">{n ? hours(debt) : '–'}</b>
        <small className="sg-sub">{!n ? 'sur 7 nuits' : debt < 0.25 ? 'batterie pleine : aucune dette' : 'à rattraper sur 7 nuits'}</small>
      </div>
    </section>
  );
}

/* =================================================================
   La qualité en vignettes de ciel
   ================================================================= */
function MiniSky({ mood }: { mood: Mood }) {
  return (
    <svg viewBox="0 0 40 40" className="qs-art" aria-hidden="true">
      {mood === 'good' ? (
        <>
          <path d={sparkle(2.4)} transform="translate(10 12)" className="qs-star" />
          <path d={sparkle(1.6)} transform="translate(30 30)" className="qs-star" />
          <path d={sparkle(1.4)} transform="translate(9 31)" className="qs-star" />
          <path d={crescent(8)} transform="translate(25 15) rotate(-18)" className="qs-moon" />
        </>
      ) : mood === 'mid' ? (
        <>
          <circle cx="24" cy="14" r="8" className="qs-moon" />
          <path d={cloudPath} transform="translate(5 14) scale(0.22)" className="qs-cloud" />
        </>
      ) : mood === 'bad' ? (
        <>
          <path d={cloudPath} transform="translate(5 6) scale(0.22)" className="qs-storm" />
          <path d="M21,20 l-4,7 h3.6 l-2.6,6 7,-8.5 h-3.6 l2.6,-4.5 Z" className="qs-bolt" />
          <path d="M11,22 l-2,5 M15,24 l-2,5 M28,22 l-2,5" className="qs-rain" />
        </>
      ) : (
        <text x="20" y="26" className="qs-q">?</text>
      )}
    </svg>
  );
}

export function QualitySkies({ end, date }: { end: DateKey; date: DateKey }) {
  const docs = useDocs();
  const days = lastDays(end, 14);
  const moods = days.map((d) => moodOf(getDay(docs, d).sleep?.quality));
  const count = (m: Mood) => moods.filter((x) => x === m).length;
  return (
    <section className="card qs">
      <h2 className="card-title">Qualité · 14 nuits</h2>
      <ol className="qs-grid">
        {days.map((d, i) => (
          <li key={d} className={`qs-t m-${moods[i]}${d === date ? ' sel' : ''}`} style={{ '--i': i } as CSSProperties} title={`${shortDate(d)} : ${MOOD_TEXT[moods[i]]}`}>
            <MiniSky mood={moods[i]} />
            <span>{fromKey(d).getDate()}</span>
          </li>
        ))}
      </ol>
      <p className="qs-sum">
        <span className="m-good">
          <MiniSky mood="good" /> Bonne <b>{count('good')}</b>
        </span>
        <span className="m-mid">
          <MiniSky mood="mid" /> Moyenne <b>{count('mid')}</b>
        </span>
        <span className="m-bad">
          <MiniSky mood="bad" /> Mauvaise <b>{count('bad')}</b>
        </span>
      </p>
      <p className="muted small">Comment tu te sens au réveil : ciel étoilé, nuageux ou orageux.</p>
    </section>
  );
}

/* =================================================================
   La durée en colonnes de ciel
   ================================================================= */
export function SkyColumns({ end, date, goal }: { end: DateKey; date: DateKey; goal: number }) {
  const docs = useDocs();
  const days = lastDays(end, 14);
  const vals = days.map((d) => sleepOf(getDay(docs, d)));
  const top = Math.max(goal * 1.18, ...vals.map((v) => v * 1.08), 6);
  const W = 14 * 30;
  const H = 170;
  const base = 150;
  const y = (h: number) => base - (h / top) * (base - 16);
  const gy = y(goal);
  return (
    <svg viewBox={`0 0 ${W} ${H + 4}`} className="sc" role="img" aria-label={`Durée des 14 dernières nuits, objectif ${hours(goal)}`}>
      <defs>
        <linearGradient id="sc-col" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#1b1850" />
          <stop offset="0.55" stopColor="#4a33a8" />
          <stop offset="1" stopColor="#9a7bff" />
        </linearGradient>
        <linearGradient id="sc-col-on" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#241a63" />
          <stop offset="0.5" stopColor="#6a4ce2" />
          <stop offset="1" stopColor="#ff9ad5" />
        </linearGradient>
      </defs>
      {days.map((d, i) => {
        const v = vals[i];
        const x = i * 30 + 4;
        const top0 = y(v);
        const ok = v >= goal;
        return (
          <g key={d} className={`sc-c${d === date ? ' sel' : ''}${v ? '' : ' empty'}`} style={{ '--i': i } as CSSProperties}>
            {v ? (
              <>
                <rect x={x} y={top0} width={22} height={base - top0} rx={8} fill={ok ? 'url(#sc-col-on)' : 'url(#sc-col)'} className="sc-bar" />
                {seq(5, (k, r) => (r(1) * (base - top0) > 10 ? <circle key={k} cx={x + 4 + r(2 + i) * 14} cy={top0 + 10 + r(3 + i) * (base - top0 - 14)} r={0.8 + r(4) * 0.8} className="sc-star" /> : null))}
                <g transform={`translate(${x + 11} ${top0 - 7}) rotate(-18)`} className={`sc-moon${ok ? ' ok' : ''}`}>
                  <path d={crescent(5)} />
                </g>
              </>
            ) : (
              <rect x={x} y={base - 10} width={22} height={10} rx={5} className="sc-none" />
            )}
            <text x={x + 11} y={H} className="sc-day">
              {fromKey(d).getDate()}
            </text>
            {d === date && v ? (
              <text x={x + 11} y={top0 - 16} className="sc-val">
                {hours(v)}
              </text>
            ) : null}
          </g>
        );
      })}
      <g className="sc-goal">
        {Array.from({ length: 30 }, (_, i) => (
          <path key={i} d={sparkle(2)} transform={`translate(${i * 14 + 6} ${gy})`} />
        ))}
        <text x={W - 2} y={gy - 6}>
          {hours(goal)}
        </text>
      </g>
    </svg>
  );
}

/* =================================================================
   Les trésors du ciel
   ================================================================= */
export function SkyArt({ k, size = 60, shadow = false }: { k: SkyKind; size?: number; shadow?: boolean }) {
  const id = useMemo(() => 'sk' + Math.random().toString(36).slice(2, 7), []);
  const c1 = shadow ? '#3a3f63' : k.c1;
  const c2 = shadow ? '#262a48' : k.c2;
  const glow = shadow ? null : <circle cx="50" cy="50" r="40" fill={`url(#${id}g)`} />;
  let body: ReactNode = null;
  switch (k.shape) {
    case 'star':
      body = <path d={sparkle(26)} transform="translate(50 50)" fill={c1} stroke={c2} strokeWidth="2" />;
      break;
    case 'double':
      body = (
        <>
          <path d={sparkle(20)} transform="translate(40 44)" fill={c1} />
          <path d={sparkle(13)} transform="translate(66 64)" fill={c2} />
        </>
      );
      break;
    case 'shooting':
      body = (
        <>
          <path d="M14,82 L58,46 L62,52 Z" fill={`url(#${id}t)`} />
          <path d={sparkle(14)} transform="translate(62 44)" fill={c1} />
        </>
      );
      break;
    case 'planet':
      body = (
        <>
          <circle cx="50" cy="50" r="24" fill={c2} />
          <path d="M28,42 C40,46 60,46 74,40 M26,54 C42,58 60,58 75,52 M30,64 C44,68 58,67 70,62" stroke={c1} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
        </>
      );
      break;
    case 'ringed':
      body = (
        <>
          <ellipse cx="50" cy="52" rx="40" ry="11" fill="none" stroke={c2} strokeWidth="5" transform="rotate(-16 50 52)" />
          <circle cx="50" cy="50" r="21" fill={c1} />
          <path d="M14,62 C30,70 70,58 86,42" stroke={c2} strokeWidth="5" fill="none" transform="rotate(-3 50 52)" />
        </>
      );
      break;
    case 'comet':
      body = (
        <>
          <path d="M8,88 C30,70 50,56 66,40 L72,48 C56,62 36,76 8,88 Z" fill={`url(#${id}t)`} />
          <circle cx="70" cy="40" r="11" fill={c1} />
        </>
      );
      break;
    case 'moon':
      body = (
        <>
          <circle cx="50" cy="50" r="26" fill={c1} />
          <circle cx="62" cy="42" r="23" fill={shadow ? '#1d2140' : '#0f1438'} />
        </>
      );
      break;
    case 'nebula':
      body = (
        <>
          <circle cx="40" cy="46" r="24" fill={c1} opacity="0.7" />
          <circle cx="60" cy="56" r="22" fill={c2} opacity="0.75" />
          <circle cx="52" cy="40" r="12" fill="#fff" opacity="0.35" />
          <path d={sparkle(5)} transform="translate(30 66)" fill="#fff" />
          <path d={sparkle(4)} transform="translate(70 30)" fill="#fff" />
        </>
      );
      break;
    case 'aurora':
      body = (
        <>
          <path d="M10,70 C20,30 34,24 42,50 C50,74 62,20 72,40 C80,56 86,40 92,30 L92,70 Z" fill={c1} opacity="0.75" />
          <path d="M10,78 C24,52 36,46 46,64 C56,80 66,44 92,52 L92,80 Z" fill={c2} opacity="0.7" />
        </>
      );
      break;
    case 'rain':
      body = (
        <>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <path d={`M${14 + i * 18},${30 + i * 10} L${40 + i * 18},${12 + i * 10}`} stroke={c2} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
              <path d={sparkle(6)} transform={`translate(${42 + i * 18} ${11 + i * 10})`} fill={c1} />
            </g>
          ))}
        </>
      );
      break;
    case 'eclipse':
      body = (
        <>
          <circle cx="50" cy="50" r="30" fill="none" stroke={c1} strokeWidth="6" opacity="0.9" />
          <circle cx="50" cy="50" r="34" fill="none" stroke={c2} strokeWidth="3" opacity="0.6" />
          <circle cx="50" cy="50" r="27" fill={shadow ? '#1d2140' : '#0b0d26'} />
        </>
      );
      break;
    case 'galaxy':
      body = (
        <>
          <path d="M50,50 C50,30 74,30 76,48 C78,70 46,80 30,64 C16,48 26,22 48,18" stroke={c2} strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.85" />
          <path d="M50,50 C50,70 26,70 24,52 C22,30 54,20 70,36 C84,52 74,78 52,82" stroke={c1} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
          <circle cx="50" cy="50" r="8" fill="#fff" />
        </>
      );
      break;
  }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`ska${shadow ? ' shadow' : ''}`} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={c2} stopOpacity="0.55" />
          <stop offset="1" stopColor={c2} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}t`} x1="0" x2="1" y1="1" y2="0">
          <stop offset="0" stopColor={c2} stopOpacity="0" />
          <stop offset="1" stopColor={c1} />
        </linearGradient>
      </defs>
      {glow}
      {body}
    </svg>
  );
}

/** Une constellation dessinée dans un cadre de `size` px. */
function ConstArt({ c, size = 90, dim = false }: { c: Constellation; size?: number; dim?: boolean }) {
  const p = (q: [number, number]): [number, number] => [8 + (q[0] / 100) * 84, 8 + (q[1] / 100) * 84];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`cst${dim ? ' dim' : ''}`} aria-hidden="true">
      {c.lines.map(([a, b], i) => {
        const [x1, y1] = p(c.stars[a]);
        const [x2, y2] = p(c.stars[b]);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {c.stars.map((q, i) => {
        const [x, y] = p(q);
        return <path key={i} d={sparkle(5)} transform={`translate(${x} ${y})`} />;
      })}
    </svg>
  );
}

/* =================================================================
   « Mon ciel » : la carte, le grand ciel, la collection, la révélation
   ================================================================= */
function SkyMap({ stars, unlocked, onPick, big = false }: { stars: SkyStar[]; unlocked: Constellation[]; onPick?: (s: SkyStar) => void; big?: boolean }) {
  const shown = big ? stars : stars.slice(-40);
  return (
    <div className={`skm${big ? ' big' : ''}`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="skm-lines" aria-hidden="true">
        {CONSTELLATIONS.map((c) => {
          const on = unlocked.some((u) => u.id === c.id);
          if (!on && !big) return null;
          return (
            <g key={c.id} className={on ? 'on' : 'off'}>
              {c.lines.map(([a, b], i) => (
                <line
                  key={i}
                  x1={c.at[0] + (c.stars[a][0] / 100) * c.size}
                  y1={c.at[1] + (c.stars[a][1] / 100) * c.size}
                  x2={c.at[0] + (c.stars[b][0] / 100) * c.size}
                  y2={c.at[1] + (c.stars[b][1] / 100) * c.size}
                />
              ))}
            </g>
          );
        })}
      </svg>
      {CONSTELLATIONS.map((c) => {
        const on = unlocked.some((u) => u.id === c.id);
        if (!on && !big) return null;
        return (
          <span key={c.id}>
            {c.stars.map((q, i) => (
              <i key={i} className={`skm-cs${on ? ' on' : ''}`} style={{ left: `${c.at[0] + (q[0] / 100) * c.size}%`, top: `${c.at[1] + (q[1] / 100) * c.size}%` }} />
            ))}
            {big ? (
              <em className={`skm-cn${on ? ' on' : ''}`} style={{ left: `${c.at[0] + c.size / 2}%`, top: `${c.at[1] + c.size + 3}%` }}>
                {on ? c.name : `${c.streak} nuits`}
              </em>
            ) : null}
          </span>
        );
      })}
      {shown.map((s) => {
        const sz = (big ? 26 : 14) * (s.kind.tier === 'commun' ? 0.75 : s.kind.tier === 'peu' ? 0.95 : 1.25);
        const style = { left: `${s.x}%`, top: `${s.y}%`, width: sz, height: sz, '--d': `${(s.x % 5) * 0.5}s` } as CSSProperties;
        return onPick ? (
          <button key={s.date} type="button" className="skm-s" style={style} onClick={() => onPick(s)} aria-label={`${s.kind.name}, nuit du ${shortDate(s.date)}`}>
            <SkyArt k={s.kind} size={sz} />
          </button>
        ) : (
          <span key={s.date} className="skm-s" style={style}>
            <SkyArt k={s.kind} size={sz} />
          </span>
        );
      })}
    </div>
  );
}

export function SkyCard({ date, today, onOpen }: { date: DateKey; today: DateKey; onOpen: () => void }) {
  const docs = useDocs();
  const sky = skyOf(docs, today);
  const kinds = countByKind(sky.stars);
  const tonight = sky.stars.find((s) => s.date === date);
  const next = CONSTELLATIONS.find((c) => c.streak > sky.streak && !sky.unlocked.some((u) => u.c.id === c.id));
  const goal = getSettings(docs).sleepGoal;
  return (
    <section className="skc">
      <div className="skc-sky">
        <SkyMap stars={sky.stars} unlocked={sky.unlocked.map((u) => u.c)} />
      </div>
      <div className="skc-body">
        <h2 className="card-title">
          <Sparkles aria-hidden="true" /> Mon ciel
        </h2>
        <p className="skc-stats">
          <b>{sky.stars.length}</b> étoiles · <b>{kinds.size}</b>/{SKY_KINDS.length} trésors · <b>{sky.unlocked.length}</b>/{CONSTELLATIONS.length} constellations
        </p>
        {tonight ? (
          <p className="skc-today ok" style={{ '--rc': skyColor(tonight.kind) } as CSSProperties}>
            <SkyArt k={tonight.kind} size={40} /> Étoile de la nuit : <b>{tonight.kind.name}</b> <i>{skyRarityText(tonight.kind)}</i>
          </p>
        ) : (
          <p className="skc-today">
            <Star aria-hidden="true" /> Dors au moins {hours(goal)} pour allumer une étoile
          </p>
        )}
        {next ? (
          <p className="skc-next">
            Série : {sky.streak} nuit{sky.streak > 1 ? 's' : ''} · encore {next.streak - sky.streak} pour : {next.name}
          </p>
        ) : null}
        <button type="button" className="btn skc-go" onClick={onOpen}>
          <Moon /> Ouvrir mon ciel
        </button>
      </div>
    </section>
  );
}

function SkyCollection({ onClose }: { onClose: () => void }) {
  const docs = useDocs();
  const sky = skyOf(docs);
  const counts = countByKind(sky.stars);
  return (
    <Sheet title="Collection du ciel" onClose={onClose}>
      <p className="aqs-help">Chaque nuit où tu atteins ton objectif allume une étoile et fait apparaître un trésor du ciel, tiré au sort selon sa rareté. Les constellations se dessinent quand tu enchaînes les bonnes nuits.</p>
      <section className="aqs-g">
        <h3 style={{ color: '#ff7ad9' }}>Constellations · séries de bonnes nuits</h3>
        <div className="aqs-grid">
          {CONSTELLATIONS.map((c) => {
            const u = sky.unlocked.find((x) => x.c.id === c.id);
            return (
              <div key={c.id} className={`aqs-c sks-c${u ? ' own' : ''}`} style={{ '--rc': '#ff7ad9' } as CSSProperties}>
                <span className="aqs-fig">
                  <ConstArt c={c} size={70} dim={!u} />
                </span>
                <b>{u ? c.name : '???'}</b>
                <small>{u ? `dessinée le ${shortDate(u.date)}` : `${c.streak} nuits d’affilée`}</small>
              </div>
            );
          })}
        </div>
      </section>
      {[...SKY_TIERS].reverse().map((t) => (
        <section key={t.id} className="aqs-g">
          <h3 style={{ color: t.color }}>
            {t.label} · {t.pct} %
          </h3>
          <div className="aqs-grid">
            {SKY_KINDS.filter((k) => k.tier === t.id).map((k) => {
              const c = counts.get(k.id);
              return (
                <div key={k.id} className={`aqs-c sks-c${c ? ' own' : ''}`} style={{ '--rc': t.color } as CSSProperties}>
                  <span className="aqs-fig">
                    <SkyArt k={k} size={64} shadow={!c} />
                  </span>
                  <b>{c ? k.name : '???'}</b>
                  <small>{c ? `×${c.n} · le ${shortDate(c.first)}` : 'Pas encore vu'}</small>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </Sheet>
  );
}

export function SkyHall({ onClose }: { onClose: () => void }) {
  const docs = useDocs();
  const sky = skyOf(docs);
  const kinds = countByKind(sky.stars);
  const [pick, setPick] = useState<SkyStar | null>(null);
  const [col, setCol] = useState(false);
  useEffect(() => {
    if (!pick) return;
    const t = window.setTimeout(() => setPick(null), 3400);
    return () => window.clearTimeout(t);
  }, [pick]);
  return (
    <Stage label="Mon ciel" onClose={onClose} className="skyhall">
      <div className="skh-bg" aria-hidden="true">
        {STARS.slice(0, 80).map((s, i) => (
          <i key={i} style={{ left: `${s.x / 10}%`, top: `${s.y / 8}%`, width: s.s * 1.4, height: s.s * 1.4, animationDelay: `-${s.d}s` }} />
        ))}
      </div>
      <SkyMap stars={sky.stars} unlocked={sky.unlocked.map((u) => u.c)} onPick={setPick} big />
      <header className="aqh-top">
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Retour au sommeil">
          <ChevronLeft />
        </button>
        <h1>
          <Sparkles aria-hidden="true" /> Mon ciel
        </h1>
        <span className="aqh-stat">
          {sky.stars.length} étoiles · {kinds.size}/{SKY_KINDS.length}
        </span>
      </header>
      {pick ? (
        <div className="aqh-pick" style={{ '--rc': skyColor(pick.kind) } as CSSProperties} role="status">
          <SkyArt k={pick.kind} size={54} />
          <span>
            <b>{pick.kind.name}</b>
            <small>
              {skyRarityText(pick.kind)} · nuit du {shortDate(pick.date)} · {hours(pick.hours)}
            </small>
          </span>
        </div>
      ) : null}
      {sky.stars.length ? null : <p className="aqh-empty">Ton ciel est encore noir : atteins ton objectif de sommeil pour allumer ta première étoile !</p>}
      <footer className="aqh-foot">
        <span>
          Série : {sky.streak} nuit{sky.streak > 1 ? 's' : ''} · record {sky.best}
        </span>
        <button type="button" className="btn skc-go" onClick={() => setCol(true)}>
          <Sparkles /> Collection
        </button>
      </footer>
      {col ? <SkyCollection onClose={() => setCol(false)} /> : null}
    </Stage>
  );
}

/** L'étoile de la nuit apparaît (et la constellation dessinée cette nuit-là). */
export function SkyReveal({ date, onClose, onOpen }: { date: DateKey; onClose: () => void; onOpen: () => void }) {
  const docs = useDocs();
  const sky = skyOf(docs);
  const star = sky.stars.find((s) => s.date === date);
  const cons = sky.unlocked.filter((u) => u.date === date).map((u) => u.c);
  const [i, setI] = useState(0);
  const slides = [...(star ? [{ star }] : []), ...cons.map((c) => ({ c }))];
  const cur = slides[i];
  if (!cur) return null;
  const last = i + 1 >= slides.length;
  const color = 'star' in cur && cur.star ? skyColor(cur.star.kind) : '#ff7ad9';
  return (
    <div className="cr skr" role="dialog" aria-label="Nouvelle étoile" style={{ '--rc': color } as CSSProperties} key={i}>
      <div className="cr-bg" aria-hidden="true">
        {Array.from({ length: 14 }, (_, k) => (
          <i key={k} style={{ left: `${(k * 37) % 100}%`, animationDelay: `${(k % 7) * 0.3}s` }} />
        ))}
      </div>
      {'star' in cur && cur.star ? (
        <>
          <p className="cr-eyebrow">Objectif atteint : une étoile s’allume !</p>
          <div className="cr-stage">
            <span className="cr-burst" aria-hidden="true" />
            <span className="cr-ring" aria-hidden="true" />
            <span className="cr-fish">
              <SkyArt k={cur.star.kind} size={170} />
            </span>
          </div>
          <h2 className="cr-name">{cur.star.kind.name}</h2>
          <p className="cr-rar">
            {SKY_TIER[cur.star.kind.tier].label} · {SKY_TIER[cur.star.kind.tier].pct} % de chances
          </p>
        </>
      ) : 'c' in cur && cur.c ? (
        <>
          <p className="cr-eyebrow">{cur.c.streak} bonnes nuits d’affilée !</p>
          <div className="cr-stage">
            <span className="cr-burst" aria-hidden="true" />
            <span className="cr-fish">
              <ConstArt c={cur.c} size={190} />
            </span>
          </div>
          <h2 className="cr-name">{cur.c.name}</h2>
          <p className="cr-rar">Constellation débloquée</p>
        </>
      ) : null}
      <div className="cr-btns">
        <button type="button" className="btn ghost" onClick={onOpen}>
          <Moon /> Voir mon ciel
        </button>
        <button type="button" className="btn primary" onClick={() => (last ? onClose() : setI(i + 1))}>
          {last ? 'Super !' : 'Suivant'}
        </button>
      </div>
    </div>
  );
}

/* =================================================================
   Mode « Bonne nuit » : respiration guidée, coucher noté, puis réveil
   ================================================================= */
function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(t);
  }, []);
  return now;
}
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Respiration guidée : on inspire 4 s, on expire 6 s. */
function Breath() {
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  useEffect(() => {
    let t = 0;
    const loop = (p: 'in' | 'out') => {
      setPhase(p);
      t = window.setTimeout(() => loop(p === 'in' ? 'out' : 'in'), p === 'in' ? 4000 : 6000);
    };
    loop('in');
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className={`gn-breath ${phase}`} aria-live="polite">
      <span className="gn-ring r1" aria-hidden="true" />
      <span className="gn-ring r2" aria-hidden="true" />
      <span className="gn-core">{phase === 'in' ? 'Inspire…' : 'Expire…'}</span>
    </div>
  );
}

export function GoodNightStage({ onClose, onWake }: { onClose: () => void; onWake: () => void }) {
  const docs = useDocs();
  const s = getSettings(docs);
  const now = useClock();
  const pending = s.sleepPending;
  const alarm = minToTime(now.getHours() * 60 + now.getMinutes() + s.sleepGoal * 60 + 15);
  const asleep = !!pending;
  return (
    <Stage label="Bonne nuit" onClose={onClose} className={`gn${asleep ? ' asleep' : ''}`}>
      <div className="gn-sky" aria-hidden="true">
        {STARS.slice(0, 70).map((st, i) => (
          <i key={i} style={{ left: `${st.x / 10}%`, top: `${st.y / 9}%`, width: st.s * 1.3, height: st.s * 1.3, animationDelay: `-${st.d}s` }} />
        ))}
        <span className="gn-moon" />
      </div>
      <button type="button" className="icon-btn gn-x" onClick={onClose} aria-label="Fermer">
        <X />
      </button>
      <p className="gn-time">{hhmm(now)}</p>
      {asleep ? (
        <>
          <p className="gn-msg">Dors bien… couché à {pending!.bed}</p>
          <p className="gn-hint">Pose ton téléphone. Demain matin, ouvre l’appli et touche « Je me réveille ».</p>
          <div className="gn-btns">
            <button type="button" className="btn gn-wake" onClick={onWake}>
              <Sun /> Je me réveille
            </button>
          </div>
        </>
      ) : (
        <>
          <Breath />
          <p className="gn-msg">Respire tranquillement quelques fois.</p>
          <p className="gn-hint">
            Pour dormir {hours(s.sleepGoal)}, réveil conseillé vers <b>{alarm}</b>.
          </p>
          <div className="gn-btns">
            <button type="button" className="btn ghost gn-cancel" onClick={onClose}>
              Pas encore
            </button>
            <button type="button" className="btn gn-go" onClick={() => updateSettings({ sleepPending: { bed: nowTime(), at: new Date().toISOString() } })}>
              <Moon /> Bonne nuit
            </button>
          </div>
        </>
      )}
    </Stage>
  );
}

const QUALITY: { q: number; mood: Mood; label: string }[] = [
  { q: 2, mood: 'bad', label: 'Mauvaise' },
  { q: 3, mood: 'mid', label: 'Moyenne' },
  { q: 4, mood: 'good', label: 'Bonne' },
];

export function WakeStage({ onClose, onSaved }: { onClose: () => void; onSaved: (date: DateKey) => void }) {
  const docs = useDocs();
  const s = getSettings(docs);
  const pending = s.sleepPending;
  const now = useClock();
  const [q, setQ] = useState(0);
  const wake = hhmm(now);
  const h = pending ? sleepHours(pending.bed, wake) : 0;
  const save = () => {
    if (!pending) return;
    const date = todayKey();
    updateDay(date, (d) => ({ ...d, sleep: { ...d.sleep, bed: pending.bed, wake, quality: q || 3 } }));
    updateSettings({ sleepPending: undefined });
    onSaved(date);
  };
  return (
    <Stage label="Bonjour" onClose={onClose} className="gn wake">
      <div className="gn-dawn" aria-hidden="true">
        <span className="gn-sun" />
        <span className="gn-hill" />
      </div>
      <button type="button" className="icon-btn gn-x" onClick={onClose} aria-label="Fermer">
        <X />
      </button>
      <p className="gn-time">{wake}</p>
      <p className="gn-msg">Bonjour ! Tu as dormi {hours(h)}.</p>
      <p className="gn-hint">Couché à {pending?.bed}. Comment tu te sens ?</p>
      <div className="gn-q" role="radiogroup" aria-label="Qualité de la nuit">
        {QUALITY.map((x) => (
          <button key={x.q} type="button" role="radio" aria-checked={q === x.q} className={`gn-qb m-${x.mood}${q === x.q ? ' on' : ''}`} onClick={() => setQ(x.q)}>
            <MiniSky mood={x.mood} /> {x.label}
          </button>
        ))}
      </div>
      <div className="gn-btns">
        <button type="button" className="btn gn-go" onClick={save} disabled={!pending}>
          <Sun /> Enregistrer ma nuit
        </button>
      </div>
    </Stage>
  );
}

/** Bandeau du matin quand une nuit est commencée, ou bouton « Je vais me coucher ». */
export function GoodNightBar({ onNight, onWake }: { onNight: () => void; onWake: () => void }) {
  const docs = useDocs();
  const p = getSettings(docs).sleepPending;
  if (!p) {
    return (
      <button type="button" className="gnb" onClick={onNight}>
        <span className="gnb-ic">
          <Moon />
        </span>
        <span>
          <b>Je vais me coucher</b>
          <small>respiration guidée, puis ton coucher est noté</small>
        </span>
      </button>
    );
  }
  const age = (Date.now() - new Date(p.at).getTime()) / 3600000;
  if (age > 20) {
    return (
      <div className="gnb old" role="status">
        <span className="gnb-ic">
          <Moon />
        </span>
        <span>
          <b>Nuit commencée le {shortDate(p.at.slice(0, 10))} à {p.bed}</b>
          <small>elle n’a pas été terminée</small>
        </span>
        <button type="button" className="btn ghost small" onClick={() => updateSettings({ sleepPending: undefined })}>
          Effacer
        </button>
      </div>
    );
  }
  return (
    <button type="button" className="gnb morning" onClick={onWake}>
      <span className="gnb-ic">
        <Sun />
      </span>
      <span>
        <b>Bonjour ! Je me réveille</b>
        <small>couché à {p.bed} · touche pour noter ta nuit</small>
      </span>
    </button>
  );
}

/** Ajoute une nuit : vrai si elle vient d'atteindre l'objectif (pour la révélation de l'étoile). */
export const justReached = (before: boolean, docs: Parameters<typeof nightReached>[0], date: DateKey) => !before && nightReached(docs, date);
