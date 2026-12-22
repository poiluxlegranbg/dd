// Page Hydratation en images : 3 décors au choix (lagon, source en montagne, jardin japonais),
// la carafe animée et le mannequin qui boit, les boissons illustrées, le verre à remplir du doigt,
// la série en gouttes, le bonus après le sport, et l'aquarium à collectionner.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, Dumbbell, Fish as FishIcon, Flower2, Mountain, Plus, Sparkles, Waves } from 'lucide-react';
import { Athlete } from './Athlete';
import { FishArt } from './Fish';
import { Stage } from './GymBits';
import { Sheet } from './ui';
import { getDay, getSettings, updateSettings, useDocs, waterGoalFor, waterTotal, type WaterGoal } from '../lib/data';
import { aquariumOf, countBySpecies, dailyCatch, rarityColor, rarityText, SPECIES, STREAK_SPECIES, TIER, TIERS, type Catch, type Species } from '../lib/aquarium';
import { addDays, lastDays, shortDate } from '../lib/date';
import { liters } from '../lib/format';
import type { DateKey } from '../lib/types';

export type WaterScene = 'lagon' | 'source' | 'zen';
export const sceneOf = (v?: string): WaterScene => (v === 'source' || v === 'zen' ? v : 'lagon');
const vol = (ml: number) => (ml >= 1000 ? liters(ml) : `${ml} ml`);

/* =================================================================
   Les décors (fond fixe derrière la page)
   ================================================================= */
const BUBBLES = Array.from({ length: 22 }, (_, i) => ({ x: (i * 41) % 100, s: 4 + ((i * 7) % 12), d: 7 + ((i * 13) % 9), t: -((i * 1.7) % 12) }));
const PETALS = Array.from({ length: 18 }, (_, i) => ({ x: (i * 37) % 100, s: 8 + ((i * 5) % 8), d: 9 + ((i * 11) % 8), t: -((i * 1.3) % 14), r: (i * 47) % 360 }));

function Lagon() {
  return (
    <>
      <svg className="ws-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ws-sea" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#7ee8f5" />
            <stop offset="0.22" stopColor="#25b4e0" />
            <stop offset="0.6" stopColor="#0c66b8" />
            <stop offset="1" stopColor="#06306a" />
          </linearGradient>
          <linearGradient id="ws-ray" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ws-sand" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#f2d9a0" />
            <stop offset="1" stopColor="#c9a26a" />
          </linearGradient>
        </defs>
        <rect width="1000" height="1000" fill="url(#ws-sea)" />
        <g className="ws-rays">
          {[120, 300, 470, 650, 840].map((x, i) => (
            <path key={x} d={`M${x},0 L${x + 70},0 L${x + 230},1000 L${x + 60},1000 Z`} fill="url(#ws-ray)" style={{ animationDelay: `${i * 1.3}s` }} />
          ))}
        </g>
        <g className="ws-caustic">
          {[30, 70, 110].map((y, i) => (
            <path key={y} d={`M-100,${y} C0,${y - 26} 100,${y + 26} 200,${y} S400,${y - 26} 500,${y} S700,${y + 26} 800,${y} S1000,${y - 26} 1100,${y}`} style={{ animationDelay: `${-i * 2}s` }} />
          ))}
        </g>
        <g className="ws-school">
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M${(i % 3) * 26},${Math.floor(i / 3) * 16 + (i % 2) * 6} q10,-6 20,0 q-10,6 -20,0 z m0,0 l-7,-5 v10 z`} />
          ))}
        </g>
        <path d="M0,880 Q120,840 260,868 T520,860 T780,870 T1000,850 V1000 H0 Z" fill="url(#ws-sand)" />
        <g className="ws-coral">
          <path d="M120,880 q-8,-50 6,-80 m-6,80 q-30,-30 -20,-64 m20,64 q26,-26 22,-58" />
          <path d="M820,870 q-6,-60 10,-90 m-10,90 q-36,-28 -26,-66 m26,66 q30,-30 26,-62" className="c2" />
        </g>
        <g className="ws-kelp">
          {[60, 210, 380, 600, 720, 930].map((x, i) => (
            <path key={x} d={`M${x},900 C${x - 30},800 ${x + 30},720 ${x},620 C${x - 26},540 ${x + 20},470 ${x + 6},400`} style={{ animationDelay: `${-i * 0.9}s` }} />
          ))}
        </g>
        <ellipse cx="480" cy="905" rx="46" ry="16" className="ws-rock" />
        <ellipse cx="530" cy="912" rx="30" ry="11" className="ws-rock" />
      </svg>
      <div className="ws-bubbles">
        {BUBBLES.map((b, i) => (
          <i key={i} style={{ left: `${b.x}%`, width: b.s, height: b.s, animationDuration: `${b.d}s`, animationDelay: `${b.t}s` }} />
        ))}
      </div>
    </>
  );
}

function Source() {
  return (
    <svg className="ws-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="ws-sky2" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#6cc3ff" />
          <stop offset="0.6" stopColor="#c9ecff" />
          <stop offset="1" stopColor="#eaf8ff" />
        </linearGradient>
        <linearGradient id="ws-fall" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#bfe9ff" />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="1" stopColor="#9fdcff" />
        </linearGradient>
        <linearGradient id="ws-pond" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4fc3ff" />
          <stop offset="1" stopColor="#1f7fd0" />
        </linearGradient>
      </defs>
      <rect width="1000" height="1000" fill="url(#ws-sky2)" />
      <circle cx="780" cy="160" r="60" className="ws-sun" />
      <g className="ws-clouds2">
        <path d="M100,200 a40,40 0 0 1 70,-20 a50,50 0 0 1 90,10 a35,35 0 0 1 20,60 h-170 a30,30 0 0 1 -10,-50 z" />
        <path d="M560,120 a30,30 0 0 1 52,-14 a38,38 0 0 1 68,8 a26,26 0 0 1 14,44 h-126 a22,22 0 0 1 -8,-38 z" />
      </g>
      <path d="M0,560 L120,380 L220,470 L340,300 L460,450 L560,340 L700,480 L820,320 L1000,500 V700 H0 Z" className="ws-mtn far" />
      <path d="M340,300 L380,360 L360,350 L340,372 L318,350 L300,360 Z M820,320 L860,380 L838,370 L820,392 L800,370 L780,380 Z" className="ws-snow" />
      <path d="M0,640 L160,480 L280,580 L420,450 L520,560 L620,470 L760,600 L1000,520 V760 H0 Z" className="ws-mtn near" />
      {/* falaise et cascade */}
      <path d="M560,420 L680,410 L700,760 L540,760 Z" className="ws-cliff" />
      <rect x="590" y="420" width="70" height="350" fill="url(#ws-fall)" className="ws-fall" />
      <g className="ws-fall-lines">
        {[600, 615, 632, 648].map((x, i) => (
          <path key={x} d={`M${x},420 V770`} style={{ animationDelay: `${-i * 0.3}s` }} />
        ))}
      </g>
      <ellipse cx="625" cy="770" rx="120" ry="26" className="ws-mist" />
      {/* sapins */}
      <g className="ws-pines">
        {[60, 120, 190, 800, 870, 940, 420].map((x, i) => (
          <path key={x} d={`M${x},${700 - (i % 3) * 20} l-30,70 h18 l-24,50 h72 l-24,-50 h18 z`} />
        ))}
      </g>
      <path d="M0,760 Q250,730 500,760 T1000,750 V1000 H0 Z" className="ws-grass" />
      <ellipse cx="560" cy="860" rx="380" ry="90" fill="url(#ws-pond)" />
      <g className="ws-ripples">
        {[0, 1, 2].map((i) => (
          <ellipse key={i} cx="625" cy="830" rx="60" ry="14" style={{ animationDelay: `${i * 1.2}s` }} />
        ))}
      </g>
      <g className="ws-stones">
        <ellipse cx="230" cy="880" rx="40" ry="18" />
        <ellipse cx="880" cy="900" rx="54" ry="22" />
        <ellipse cx="930" cy="870" rx="26" ry="12" />
      </g>
    </svg>
  );
}

function Zen() {
  return (
    <>
      <svg className="ws-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ws-sky3" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#ffd6e4" />
            <stop offset="0.55" stopColor="#fff1ec" />
            <stop offset="1" stopColor="#e9f7f2" />
          </linearGradient>
          <linearGradient id="ws-pond3" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#5fcfc2" />
            <stop offset="1" stopColor="#2a8f9e" />
          </linearGradient>
        </defs>
        <rect width="1000" height="1000" fill="url(#ws-sky3)" />
        <circle cx="720" cy="230" r="110" className="ws-zsun" />
        <path d="M0,620 Q200,540 420,600 T1000,560 V720 H0 Z" className="ws-zhill" />
        <path d="M0,690 Q260,640 520,680 T1000,650 V760 H0 Z" className="ws-zhill near" />
        {/* bambous */}
        <g className="ws-bamboo">
          {[860, 900, 940].map((x, i) => (
            <g key={x} style={{ animationDelay: `${-i * 0.8}s` }}>
              <rect x={x} y={300 + i * 30} width="14" height={480 - i * 30} rx="6" />
              {[0, 1, 2, 3, 4].map((k) => (
                <rect key={k} x={x - 2} y={360 + i * 30 + k * 90} width="18" height="4" rx="2" className="knot" />
              ))}
              <path d={`M${x + 14},${380 + i * 30} q40,-20 70,-6 q-40,6 -70,6 z`} className="leaf" />
            </g>
          ))}
        </g>
        {/* lanterne de pierre */}
        <g className="ws-lantern">
          <rect x="120" y="640" width="60" height="14" rx="3" />
          <rect x="138" y="600" width="24" height="40" rx="3" />
          <path d="M104,600 L196,600 L176,570 L124,570 Z" />
          <rect x="132" y="575" width="36" height="22" className="glow" />
          <path d="M114,570 L186,570 L150,540 Z" />
          <rect x="134" y="654" width="32" height="70" rx="4" />
          <rect x="110" y="720" width="80" height="14" rx="4" />
        </g>
        <ellipse cx="520" cy="860" rx="440" ry="110" fill="url(#ws-pond3)" />
        <g className="ws-lily">
          <path d="M300,850 a34,18 0 1 0 0.1,0 z" />
          <path d="M700,890 a40,20 0 1 0 0.1,0 z" />
          <circle cx="702" cy="880" r="8" className="flower" />
        </g>
        <g className="ws-koi">
          <g className="k1">
            <ellipse cx="0" cy="0" rx="34" ry="11" />
            <path d="M-34,0 l-16,-10 v20 z" />
            <circle cx="10" cy="-2" r="5" className="spot" />
          </g>
          <g className="k2">
            <ellipse cx="0" cy="0" rx="28" ry="9" />
            <path d="M-28,0 l-14,-8 v16 z" />
            <circle cx="-4" cy="1" r="4" className="spot" />
          </g>
        </g>
        <g className="ws-ripples z">
          {[0, 1].map((i) => (
            <ellipse key={i} cx="440" cy="840" rx="50" ry="12" style={{ animationDelay: `${i * 1.6}s` }} />
          ))}
        </g>
        {/* branche de cerisier */}
        <g className="ws-sakura">
          <path d="M-20,120 C140,120 260,170 380,260 M200,150 C240,110 280,100 320,104 M300,215 C330,250 340,290 336,330" />
          {[
            [140, 130],
            [210, 150],
            [250, 112],
            [300, 104],
            [330, 230],
            [380, 262],
            [336, 320],
            [180, 108],
            [270, 180],
          ].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`} className="bloom">
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx="0" cy="-9" rx="6" ry="9" transform={`rotate(${a})`} />
              ))}
              <circle r="4" className="heart" />
            </g>
          ))}
        </g>
      </svg>
      <div className="ws-petals">
        {PETALS.map((p, i) => (
          <i key={i} style={{ left: `${p.x}%`, width: p.s, height: p.s * 0.7, animationDuration: `${p.d}s`, animationDelay: `${p.t}s`, '--r': `${p.r}deg` } as CSSProperties} />
        ))}
      </div>
    </>
  );
}

export function WaterBackdrop({ scene }: { scene: WaterScene }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.querySelector<HTMLElement>('.backdrop') || document.body), []);
  if (!host) return null;
  return createPortal(
    <div className={`ws ws-${scene}`} aria-hidden="true">
      {scene === 'lagon' ? <Lagon /> : scene === 'source' ? <Source /> : <Zen />}
    </div>,
    host,
  );
}

const SCENES: { id: WaterScene; label: string; Icon: typeof Waves }[] = [
  { id: 'lagon', label: 'Lagon', Icon: Waves },
  { id: 'source', label: 'Source', Icon: Mountain },
  { id: 'zen', label: 'Jardin', Icon: Flower2 },
];
export function ScenePicker({ scene }: { scene: WaterScene }) {
  return (
    <div className="ws-pick seg small" role="radiogroup" aria-label="Décor de la page">
      {SCENES.map((s) => (
        <button key={s.id} type="button" role="radio" aria-checked={scene === s.id} className={scene === s.id ? 'on' : ''} onClick={() => updateSettings({ waterScene: s.id })}>
          <s.Icon aria-hidden="true" /> {s.label}
        </button>
      ))}
    </div>
  );
}

/* =================================================================
   La carafe et le mannequin qui boit
   ================================================================= */
const CARAFE = 'M60,8 H100 V14 Q96,16 96,24 V48 Q140,70 142,122 Q144,200 120,210 H40 Q16,200 18,122 Q20,70 64,48 V24 Q64,16 60,14 Z';
const WAVE = 'M0 0 Q20 -7 40 0 T80 0 T120 0 T160 0 T200 0 T240 0 T280 0 T320 0 V240 H0 Z';

export function Carafe({ total, goal, pour }: { total: number; goal: WaterGoal; pour: number }) {
  const id = 'cf' + useMemo(() => Math.random().toString(36).slice(2, 8), []);
  const ratio = total / Math.max(1, goal.goal);
  const fill = Math.min(1, ratio);
  const level = 210 - fill * 172;
  const [drink, setDrink] = useState(false);
  useEffect(() => {
    if (!pour) return;
    setDrink(true);
    const t = window.setTimeout(() => setDrink(false), 4300);
    return () => window.clearTimeout(t);
  }, [pour]);
  return (
    <div className={`cf${ratio >= 1 ? ' full' : ''}`}>
      <div className="cf-jar">
        <svg viewBox="0 0 160 220" className="cf-svg" role="img" aria-label={`${liters(total)} bus sur ${liters(goal.goal)}, ${Math.round(ratio * 100)} %`}>
          <defs>
            <clipPath id={`${id}-c`}>
              <path d={CARAFE} />
            </clipPath>
            <linearGradient id={`${id}-w`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#7fe0ff" />
              <stop offset="1" stopColor="#1f7fe0" />
            </linearGradient>
          </defs>
          <path d={CARAFE} className="cf-glass" />
          <g clipPath={`url(#${id}-c)`}>
            <g className="cf-level" style={{ transform: `translateY(${level}px)` }}>
              <path d={WAVE} className="cf-wave back" fill={`url(#${id}-w)`} />
              <path d={WAVE} className="cf-wave front" fill={`url(#${id}-w)`} />
            </g>
            {fill > 0.05 ? (
              <g className="cf-bubbles">
                {[44, 70, 96, 118, 58, 104].map((x, i) => (
                  <circle key={i} cx={x} cy={200} r={1.6 + (i % 3)} style={{ animationDelay: `${i * 0.6}s` }} />
                ))}
              </g>
            ) : null}
            {pour ? (
              <g key={pour} className="cf-pour">
                <rect x="73" y="-40" width="14" height={level + 40} rx="7" />
                <g className="cf-splash" style={{ transform: `translateY(${level}px)` }}>
                  <circle cx="64" cy="-4" r="3" />
                  <circle cx="96" cy="-6" r="2.4" />
                  <circle cx="72" cy="-10" r="2" />
                  <circle cx="90" cy="-12" r="2.6" />
                </g>
              </g>
            ) : null}
          </g>
          <path d="M34,90 Q28,130 34,180" className="cf-shine" />
          <path d="M70,16 V40" className="cf-shine thin" />
          {[0.25, 0.5, 0.75].map((f) => (
            <g key={f} className="cf-mark">
              <path d={`M118,${210 - f * 172} h14`} />
            </g>
          ))}
        </svg>
        <div className="cf-txt">
          <b>{liters(total)}</b>
          <small>sur {liters(goal.goal)}</small>
          <span className="cf-pct">{Math.round(ratio * 100)} %</span>
        </div>
      </div>
      <span className="cf-fig">
        <Athlete anim={drink ? 'drink' : ratio >= 1 ? 'win' : 'stand'} size={150} label={drink ? 'Le mannequin boit à sa gourde' : 'Le mannequin'} />
      </span>
    </div>
  );
}

/* =================================================================
   Les boissons illustrées
   ================================================================= */
type Drink = { id: string; label: string; ml: number; kind: 'glass' | 'tall' | 'bottle' | 'gourde' | 'cup' };
function DrinkIcon({ kind }: { kind: Drink['kind'] }) {
  const shapes: Record<Drink['kind'], { d: string; top: number; bottom: number }> = {
    glass: { d: 'M14,10 H46 L42,54 H18 Z', top: 14, bottom: 54 },
    tall: { d: 'M16,4 H44 L41,56 H19 Z', top: 8, bottom: 56 },
    bottle: { d: 'M25,2 H35 V10 Q44,14 44,24 V54 Q44,58 40,58 H20 Q16,58 16,54 V24 Q16,14 25,10 Z', top: 18, bottom: 58 },
    gourde: { d: 'M22,4 H38 V12 Q46,14 46,22 V52 Q46,58 40,58 H20 Q14,58 14,52 V22 Q14,14 22,12 Z', top: 16, bottom: 58 },
    cup: { d: 'M10,18 H44 V44 Q44,56 27,56 Q10,56 10,44 Z', top: 22, bottom: 56 },
  };
  const s = shapes[kind];
  const id = 'dk' + kind;
  return (
    <svg viewBox="0 0 60 60" className={`dk dk-${kind}`} aria-hidden="true">
      <defs>
        <clipPath id={id}>
          <path d={s.d} />
        </clipPath>
      </defs>
      <path d={s.d} className="dk-glass" />
      <g clipPath={`url(#${id})`}>
        <rect x="0" y={s.top} width="60" height={s.bottom - s.top + 4} className={`dk-water${kind === 'cup' ? ' tea' : ''}`} />
      </g>
      <path d={s.d} className="dk-line" />
      {kind === 'cup' ? <path d="M44,26 Q54,26 54,34 Q54,42 44,42" className="dk-line" /> : null}
      {kind === 'cup' ? <path className="dk-steam" d="M22,14 q-4,-6 0,-10 M32,14 q-4,-6 0,-10" /> : null}
      {kind === 'gourde' ? <rect x="20" y="0" width="20" height="6" rx="2" className="dk-cap" /> : null}
      {kind === 'bottle' ? <rect x="24" y="0" width="12" height="5" rx="1.5" className="dk-cap" /> : null}
    </svg>
  );
}

export function DrinkGrid({ onAdd }: { onAdd: (ml: number) => void }) {
  const s = getSettings(useDocs());
  const drinks: Drink[] = [
    { id: 'verre', label: 'Verre', ml: 250, kind: 'glass' },
    { id: 'grand', label: 'Grand verre', ml: s.glassSize, kind: 'tall' },
    { id: 'bouteille', label: 'Bouteille', ml: 500, kind: 'bottle' },
    { id: 'gourde', label: 'Gourde', ml: s.bottleSize, kind: 'gourde' },
    { id: 'tasse', label: 'Thé, tisane', ml: 250, kind: 'cup' },
  ];
  const [hit, setHit] = useState<{ id: string; n: number } | null>(null);
  return (
    <div className="dg" role="group" aria-label="Ajouter une boisson">
      {drinks.map((d, i) => (
        <button
          key={d.id}
          type="button"
          className={`dg-b${hit?.id === d.id ? ' hit' : ''}`}
          style={{ '--i': i } as CSSProperties}
          onClick={() => {
            onAdd(d.ml);
            setHit({ id: d.id, n: (hit?.n || 0) + 1 });
          }}
          aria-label={`${d.label} : ajouter ${vol(d.ml)}`}
        >
          <span className="dg-ic" key={hit?.id === d.id ? hit.n : 0}>
            <DrinkIcon kind={d.kind} />
          </span>
          <b>{d.label}</b>
          <small>{vol(d.ml)}</small>
          {hit?.id === d.id ? (
            <span className="dg-float" key={'f' + hit.n} aria-hidden="true">
              +{vol(d.ml)}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  );
}

/** Autre quantité : un verre qu'on remplit en glissant le doigt. */
export function GlassSlider({ onAdd }: { onAdd: (ml: number) => void }) {
  const [ml, setMl] = useState(330);
  const ref = useRef<HTMLDivElement>(null);
  const MAX = 1500;
  const fromY = (y: number) => {
    const r = ref.current!.getBoundingClientRect();
    const f = 1 - (y - r.top) / r.height;
    setMl(Math.max(50, Math.min(MAX, Math.round((f * MAX) / 50) * 50)));
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    fromY(e.clientY);
  };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowRight') setMl((v) => Math.min(MAX, v + 50));
    else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') setMl((v) => Math.max(50, v - 50));
    else return;
    e.preventDefault();
  };
  return (
    <div className="gsl">
      <div
        ref={ref}
        className="gsl-glass"
        role="slider"
        tabIndex={0}
        aria-label="Autre quantité"
        aria-valuemin={50}
        aria-valuemax={MAX}
        aria-valuenow={ml}
        aria-valuetext={vol(ml)}
        onPointerDown={down}
        onPointerMove={(e) => e.buttons && fromY(e.clientY)}
        onKeyDown={key}
      >
        <span className="gsl-water" style={{ height: `${(ml / MAX) * 100}%` }}>
          <i />
        </span>
        <span className="gsl-grad" aria-hidden="true">
          <i>1,5 L</i>
          <i>1 L</i>
          <i>0,5 L</i>
        </span>
      </div>
      <div className="gsl-side">
        <span className="gsl-lbl">Autre quantité</span>
        <b className="gsl-val">{vol(ml)}</b>
        <small>Glisse le doigt dans le verre</small>
        <button type="button" className="btn primary" onClick={() => onAdd(ml)}>
          <Plus /> Ajouter
        </button>
      </div>
    </div>
  );
}

/* =================================================================
   Jauges : série en gouttes et moyenne
   ================================================================= */
export function WaterGauges({ date, today }: { date: DateKey; today: DateKey }) {
  const docs = useDocs();
  const reached = (d: DateKey) => waterTotal(getDay(docs, d)) >= waterGoalFor(docs, d).goal;
  let streak = 0;
  for (let k = reached(today) ? today : addDays(today, -1), n = 0; n < 400 && reached(k); k = addDays(k, -1), n++) streak++;
  const days = lastDays(today, 10);
  const end = date > today ? today : date;
  const vals = lastDays(end, 14)
    .map((d) => waterTotal(getDay(docs, d)))
    .filter((v) => v > 0);
  const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
  const base = getSettings(docs).waterGoal;
  const af = Math.min(1, avg / base);
  return (
    <section className="wg">
      <div className="wg-t t-streak">
        <span className="wg-lbl">Objectif atteint</span>
        <span className="wg-chain" aria-label={`10 derniers jours : ${days.filter(reached).length} réussis`}>
          {days.map((d, i) => (
            <span key={d} className={`wg-drop${reached(d) ? ' on' : ''}${d === today ? ' today' : ''}`} style={{ '--i': i } as CSSProperties}>
              <svg viewBox="0 0 20 26" aria-hidden="true">
                <path d="M10,1 C7,7 2,12 2,17 A8,8 0 0 0 18,17 C18,12 13,7 10,1 Z" />
              </svg>
            </span>
          ))}
        </span>
        <b className="wg-big">
          {streak} <small>{streak > 1 ? 'jours d’affilée' : 'jour d’affilée'}</small>
        </b>
      </div>
      <div className="wg-t t-avg">
        <span className="wg-lbl">Moyenne 14 jours</span>
        <span className="wg-glass" aria-hidden="true">
          <i style={{ height: `${Math.round(af * 100)}%` }} />
        </span>
        <b className="wg-big">{avg ? liters(avg) : '–'}</b>
        <small className="wg-sub">{avg ? `${Math.round((avg / base) * 100)} % de l’objectif` : 'pas encore de données'}</small>
      </div>
    </section>
  );
}

/* =================================================================
   Le bonus après le sport
   ================================================================= */
export function SportBoost({ goal }: { goal: WaterGoal }) {
  if (!goal.boost) return null;
  return (
    <section className="sb">
      <span className="sb-fig">
        <Athlete anim="drink" size={90} />
      </span>
      <div className="sb-t">
        <b>
          <Dumbbell aria-hidden="true" /> Tu t’es entraîné aujourd’hui
        </b>
        {goal.reasons.map((r, i) => (
          <span key={i}>
            {r.label}
            {r.minutes ? ` (${r.minutes} min)` : ''} : <b>+{vol(r.ml)}</b>
          </span>
        ))}
        <small>
          Objectif du jour : {liters(goal.base)} + {vol(goal.boost)} = <b>{liters(goal.goal)}</b>
        </small>
      </div>
    </section>
  );
}

/* =================================================================
   L'aquarium
   ================================================================= */
type Swimmer = { key: string; s: Species; top: number; dur: number; delay: number; c: Catch };
function swimmersOf(catches: Catch[], max = 36): Swimmer[] {
  const counts = new Map<string, number>();
  const out: Swimmer[] = [];
  for (let i = catches.length - 1; i >= 0 && out.length < max; i--) {
    const c = catches[i];
    const n = counts.get(c.species.id) || 0;
    if (n >= 3) continue;
    counts.set(c.species.id, n + 1);
    const h = (c.date + c.species.id).split('').reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7);
    const big = (c.species.size || 1) > 1.4;
    out.push({ key: c.date + c.species.id + n, s: c.species, top: big ? 10 + (h % 30) : 14 + (h % 58), dur: 16 + (h % 14) + (c.species.size || 1) * 6, delay: -(h % 30), c });
  }
  return out;
}

export function Tank({ catches, max, size = 64, onPick }: { catches: Catch[]; max?: number; size?: number; onPick?: (c: Catch) => void }) {
  const fish = useMemo(() => swimmersOf(catches, max), [catches, max]);
  return (
    <div className="tank">
      <div className="tank-water" aria-hidden="true">
        <span className="tank-rays" />
        <span className="tank-bub">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <i key={i} style={{ animationDelay: `${-i * 0.7}s` }} />
          ))}
        </span>
      </div>
      {fish.map((f) => (
        <button
          key={f.key}
          type="button"
          className={`swim sh-${f.s.shape}`}
          style={{ top: `${f.top}%`, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` } as CSSProperties}
          onClick={() => onPick?.(f.c)}
          aria-label={`${f.s.name}, pêché le ${shortDate(f.c.date)}`}
          tabIndex={onPick ? 0 : -1}
        >
          <span className="swim-bob">
            <FishArt s={f.s} size={size * (f.s.size || 1)} />
          </span>
        </button>
      ))}
      <div className="tank-floor" aria-hidden="true">
        <svg viewBox="0 0 400 70" preserveAspectRatio="none">
          <path d="M0,40 Q60,26 120,36 T240,34 T400,30 V70 H0 Z" className="tf-sand" />
          <path d="M40,40 C30,20 50,10 40,-10 M60,40 C70,18 52,6 62,-14" className="tf-plant" />
          <path d="M330,36 C320,14 340,4 330,-16 M350,36 C360,16 344,2 352,-18" className="tf-plant b" />
          <ellipse cx="200" cy="40" rx="26" ry="9" className="tf-rock" />
          <ellipse cx="226" cy="44" rx="16" ry="6" className="tf-rock" />
          <path d="M140,42 q4,-14 10,-16 q2,-10 8,-4 q6,4 2,14 q-2,6 -20,6 z" className="tf-shell" />
        </svg>
      </div>
    </div>
  );
}

export function AquariumCard({ date, today, onOpen }: { date: DateKey; today: DateKey; onOpen: () => void }) {
  const docs = useDocs();
  const aq = aquariumOf(docs, today);
  const species = countBySpecies(aq.catches);
  const reachedToday = aq.catches.some((c) => c.date === today && !c.streak);
  const g = waterGoalFor(docs, today);
  const left = Math.max(0, g.goal - waterTotal(getDay(docs, today)));
  const nextStreak = STREAK_SPECIES.find((s) => s.streak! > aq.streak);
  const todayFish = dailyCatch(today);
  return (
    <section className="aqc">
      <div className="aqc-tank">
        <Tank catches={aq.catches} max={8} size={46} />
      </div>
      <div className="aqc-body">
        <h2 className="card-title">
          <FishIcon aria-hidden="true" /> Mon aquarium
        </h2>
        <p className="aqc-stats">
          <b>{aq.catches.length}</b> animaux · <b>{species.size}</b>/{SPECIES.length} espèces
        </p>
        {reachedToday ? (
          <p className="aqc-today ok" style={{ '--rc': rarityColor(todayFish) } as CSSProperties}>
            <FishArt s={todayFish} size={44} /> Pêche du jour : <b>{todayFish.name}</b> <i>{rarityText(todayFish)}</i>
          </p>
        ) : (
          <p className="aqc-today">
            <Sparkles aria-hidden="true" /> {date === today ? `Encore ${liters(left)} pour pêcher le poisson du jour` : 'Atteins ton objectif pour pêcher un poisson'}
          </p>
        )}
        {nextStreak ? (
          <p className="aqc-next">
            Série en cours : {aq.streak} jour{aq.streak > 1 ? 's' : ''} · encore {nextStreak.streak! - aq.streak} pour : {nextStreak.name}
          </p>
        ) : null}
        <button type="button" className="btn aqc-go" onClick={onOpen}>
          <FishIcon /> Ouvrir l’aquarium
        </button>
      </div>
    </section>
  );
}

function CollectionSheet({ onClose }: { onClose: () => void }) {
  const docs = useDocs();
  const aq = aquariumOf(docs);
  const counts = countBySpecies(aq.catches);
  const groups: { label: string; color: string; list: Species[]; note?: string }[] = [
    { label: 'Séries', color: '#ef3b3b', list: STREAK_SPECIES, note: 'à gagner en atteignant l’objectif plusieurs jours d’affilée' },
    ...[...TIERS].reverse().map((t) => ({ label: `${t.label} · ${t.pct} %`, color: t.color, list: SPECIES.filter((s) => s.tier === t.id) })),
  ];
  return (
    <Sheet title="Collection" onClose={onClose}>
      <p className="aqs-help">Chaque jour où tu atteins ton objectif, tu pêches un poisson tiré au sort selon sa rareté. Les animaux de série se gagnent en enchaînant les jours.</p>
      <ul className="aqs-odds">
        {TIERS.map((t) => (
          <li key={t.id} style={{ '--rc': t.color } as CSSProperties}>
            {t.label} <b>{t.pct} %</b>
          </li>
        ))}
      </ul>
      {groups.map((g) => (
        <section key={g.label} className="aqs-g">
          <h3 style={{ color: g.color }}>
            {g.label} {g.note ? <small>· {g.note}</small> : null}
          </h3>
          <div className="aqs-grid">
            {g.list.map((s) => {
              const c = counts.get(s.id);
              return (
                <div key={s.id} className={`aqs-c${c ? ' own' : ''}`} style={{ '--rc': rarityColor(s) } as CSSProperties}>
                  <span className="aqs-fig">
                    <FishArt s={s} size={70} shadow={!c} />
                  </span>
                  <b>{c ? s.name : '???'}</b>
                  <small>{c ? `×${c.n} · le ${shortDate(c.first)}` : s.streak ? `Série de ${s.streak} jours` : 'Pas encore pêché'}</small>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </Sheet>
  );
}

export function AquariumHall({ onClose }: { onClose: () => void }) {
  const docs = useDocs();
  const aq = aquariumOf(docs);
  const counts = countBySpecies(aq.catches);
  const [pick, setPick] = useState<Catch | null>(null);
  const [showCol, setShowCol] = useState(false);
  useEffect(() => {
    if (!pick) return;
    const t = window.setTimeout(() => setPick(null), 3200);
    return () => window.clearTimeout(t);
  }, [pick]);
  return (
    <Stage label="Mon aquarium" onClose={onClose} className="aqua">
      <Tank catches={aq.catches} size={86} onPick={setPick} />
      <header className="aqh-top">
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Retour à l’hydratation">
          <ChevronLeft />
        </button>
        <h1>
          <FishIcon aria-hidden="true" /> Mon aquarium
        </h1>
        <span className="aqh-stat">
          {aq.catches.length} animaux · {counts.size}/{SPECIES.length}
        </span>
      </header>
      {pick ? (
        <div className="aqh-pick" style={{ '--rc': rarityColor(pick.species) } as CSSProperties} role="status">
          <FishArt s={pick.species} size={60} />
          <span>
            <b>{pick.species.name}</b>
            <small>
              {rarityText(pick.species)} · pêché le {shortDate(pick.date)}
            </small>
          </span>
        </div>
      ) : null}
      {aq.catches.length ? null : (
        <p className="aqh-empty">Ton aquarium est vide pour l’instant : atteins ton objectif d’eau pour pêcher ton premier poisson !</p>
      )}
      <footer className="aqh-foot">
        <span>Série en cours : {aq.streak} jour{aq.streak > 1 ? 's' : ''}</span>
        <button type="button" className="btn aqc-go" onClick={() => setShowCol(true)}>
          <Sparkles /> Collection
        </button>
      </footer>
      {showCol ? <CollectionSheet onClose={() => setShowCol(false)} /> : null}
    </Stage>
  );
}

/** Le poisson du jour sort de sa bulle. */
export function CatchReveal({ items, onClose, onOpen }: { items: Catch[]; onClose: () => void; onOpen: () => void }) {
  const [i, setI] = useState(0);
  const c = items[i];
  if (!c) return null;
  const color = rarityColor(c.species);
  const last = i + 1 >= items.length;
  return (
    <div className="cr" role="dialog" aria-label={`Nouveau : ${c.species.name}`} style={{ '--rc': color } as CSSProperties} key={i}>
      <div className="cr-bg" aria-hidden="true">
        {Array.from({ length: 14 }, (_, k) => (
          <i key={k} style={{ left: `${(k * 37) % 100}%`, animationDelay: `${(k % 7) * 0.3}s` }} />
        ))}
      </div>
      <p className="cr-eyebrow">{c.streak ? `Série de ${c.streak} jours !` : 'Objectif atteint : pêche du jour !'}</p>
      <div className="cr-stage">
        <span className="cr-bubble" aria-hidden="true" />
        <span className="cr-burst" aria-hidden="true" />
        <span className="cr-ring" aria-hidden="true" />
        <span className="cr-fish">
          <FishArt s={c.species} size={170} />
        </span>
      </div>
      <h2 className="cr-name">{c.species.name}</h2>
      <p className="cr-rar">{c.species.streak ? `Animal de série · ${c.species.streak} jours` : `${TIER[c.species.tier!].label} · ${TIER[c.species.tier!].pct} % de chances`}</p>
      <div className="cr-btns">
        <button type="button" className="btn ghost" onClick={onOpen}>
          <FishIcon /> Voir l’aquarium
        </button>
        <button type="button" className="btn primary" onClick={() => (last ? onClose() : setI(i + 1))}>
          {last ? 'Super !' : 'Suivant'}
        </button>
      </div>
    </div>
  );
}
