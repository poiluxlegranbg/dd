// Décor du Panthéon, en trois couches :
//   - RomanBackdrop : la campagne romaine au coucher du soleil et le sol de marbre, sur tout l'écran ;
//   - Drapes : les rideaux de velours rouge sur les bords et le lambrequin en haut ;
//   - Monument : la colonne ionique, le rang d'athlète gravé à la feuille d'or, la statue (le mannequin).
import { memo, type CSSProperties } from 'react';
import { Body } from './Body';
import { RANK_INFO } from '../lib/gym';
import type { MuscleId, Rank } from '../lib/types';

/* ---------- Dégradés communs ---------- */
function Defs() {
  return (
    <defs>
      <linearGradient id="ps-sky" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#24144a" />
        <stop offset="0.35" stopColor="#7a2d6e" />
        <stop offset="0.62" stopColor="#e2566a" />
        <stop offset="0.84" stopColor="#ff9a5a" />
        <stop offset="1" stopColor="#ffd08a" />
      </linearGradient>
      <radialGradient id="ps-sun">
        <stop offset="0" stopColor="#fffbe6" />
        <stop offset="0.6" stopColor="#ffe08a" />
        <stop offset="1" stopColor="#ffb050" />
      </radialGradient>
      <radialGradient id="ps-halo">
        <stop offset="0" stopColor="#ffd27a" stopOpacity="0.75" />
        <stop offset="0.5" stopColor="#ff8a5a" stopOpacity="0.25" />
        <stop offset="1" stopColor="#ff8a5a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ps-velvet" x1="0" x2="0.16" y1="0" y2="0" spreadMethod="reflect">
        <stop offset="0" stopColor="#4a0610" />
        <stop offset="0.45" stopColor="#9e0f26" />
        <stop offset="0.8" stopColor="#d7263d" />
        <stop offset="1" stopColor="#7a0a1c" />
      </linearGradient>
      <linearGradient id="ps-velvet-h" x1="0" x2="0.04" y1="0" y2="0" spreadMethod="reflect">
        <stop offset="0" stopColor="#5a0812" />
        <stop offset="0.6" stopColor="#b5142e" />
        <stop offset="1" stopColor="#7a0a1c" />
      </linearGradient>
      <linearGradient id="ps-marble" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#c7b8a6" />
        <stop offset="0.22" stopColor="#f6efe6" />
        <stop offset="0.5" stopColor="#fffaf3" />
        <stop offset="0.78" stopColor="#e8dccd" />
        <stop offset="1" stopColor="#a8957f" />
      </linearGradient>
      <linearGradient id="ps-goldtext" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#fff6c2" />
        <stop offset="0.45" stopColor="#f5c542" />
        <stop offset="1" stopColor="#a8660a" />
      </linearGradient>
      <linearGradient id="ps-shine" x1="0" x2="1" y1="0" y2="0.3">
        <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
        <stop offset="0.65" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="ps-floor" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stopColor="#f3d9c4" />
        <stop offset="0.5" stopColor="#dcb3a4" />
        <stop offset="1" stopColor="#9c6d78" />
      </linearGradient>
      <radialGradient id="ps-aura">
        <stop offset="0" stopColor="#ffe08a" stopOpacity="0.9" />
        <stop offset="0.45" stopColor="#ffb347" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/* ---------- Fond : campagne romaine et sol de marbre ---------- */
const BW = 1000;
const BH = 640;
const HORIZON = 425;

/** Le fond plein écran. `sunX` place le soleil, `vp` le point de fuite du sol (sous la colonne). */
export const RomanBackdrop = memo(function RomanBackdrop({ sunX = 500, vp = 500 }: { sunX?: number; vp?: number }) {
  const sy = 378;
  const ray = (a: number) => `${sunX + Math.cos((a * Math.PI) / 180) * 1100},${sy + Math.sin((a * Math.PI) / 180) * 1100}`;
  return (
    <svg className="ps-back" viewBox={`0 0 ${BW} ${BH}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <Defs />
      <rect x={0} y={0} width={BW} height={HORIZON + 10} fill="url(#ps-sky)" />
      <g className="ps-rays" style={{ transformOrigin: `${sunX}px ${sy}px` }}>
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${sunX},${sy} L${ray(i * 22.5)} L${ray(i * 22.5 + 8)} Z`} />
        ))}
      </g>
      <circle cx={sunX} cy={sy} r={250} fill="url(#ps-halo)" className="ps-halo" />
      <circle cx={sunX} cy={sy} r={46} fill="url(#ps-sun)" className="ps-sun" />
      <g className="ps-clouds">
        <rect x={80} y={250} width={300} height={9} rx={4.5} className="c1" />
        <rect x={180} y={272} width={180} height={6} rx={3} className="c2" />
        <rect x={560} y={236} width={320} height={10} rx={5} className="c1" />
        <rect x={640} y={262} width={180} height={6} rx={3} className="c2" />
        <rect x={380} y={302} width={260} height={6} rx={3} className="c3" />
        <rect x={820} y={292} width={160} height={5} rx={2.5} className="c3" />
      </g>
      <g className="ps-birds">
        <path d="M250,180 q6,-6 12,0 q6,-6 12,0" />
        <path d="M282,166 q4,-4 8,0 q4,-4 8,0" />
        <path d="M232,160 q4,-4 8,0 q4,-4 8,0" />
        <path d="M300,190 q3,-3 6,0 q3,-3 6,0" />
      </g>
      <path d="M0,392 L90,350 L170,376 L260,334 L360,370 L450,346 L540,378 L640,340 L740,368 L840,336 L920,362 L1000,344 L1000,440 L0,440 Z" className="ps-mount" />
      <path d="M0,412 C150,380 300,402 430,394 C580,386 700,408 1000,382 L1000,440 L0,440 Z" className="ps-hill1" />
      <g className="ps-aqueduct">
        <rect x={58} y={366} width={470} height={10} />
        {Array.from({ length: 16 }, (_, i) => (
          <path key={i} d={`M${60 + i * 29},376 h26 v40 h-5 v-14 a8,8 0 0 0 -16,0 v14 h-5 z`} />
        ))}
      </g>
      <g className="ps-temple">
        <path d="M640,352 L712,324 L784,352 Z" />
        <rect x={636} y={352} width={152} height={6} />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={646 + i * 18.5} y={358} width={7} height={36} />
        ))}
        <rect x={630} y={394} width={164} height={7} />
      </g>
      <path d="M0,440 C160,404 320,428 480,416 C640,404 780,430 1000,406 L1000,440 L0,440 Z" className="ps-hill2" />
      <g className="ps-cypress">
        {[
          [70, 404, 9, 36],
          [92, 410, 7, 26],
          [560, 398, 8, 34],
          [582, 404, 6, 24],
          [880, 392, 9, 38],
          [902, 400, 7, 26],
          [340, 408, 6, 24],
          [960, 396, 6, 28],
        ].map(([x, y, rx, ry], i) => (
          <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
      </g>
      <rect x={0} y={HORIZON} width={BW} height={BH - HORIZON} fill="url(#ps-floor)" />
      <g className="ps-tiles">
        {Array.from({ length: 25 }, (_, i) => (
          <path key={i} d={`M${vp + (i - 12) * 34},${HORIZON} L${vp + (i - 12) * 190},${BH}`} />
        ))}
        <path d={`M0,${HORIZON + 22} H${BW} M0,${HORIZON + 58} H${BW} M0,${HORIZON + 118} H${BW} M0,${HORIZON + 200} H${BW}`} />
      </g>
      <path d={`M${sunX - 40},${HORIZON} L${sunX + 40},${HORIZON} L${sunX + 160},${BH} L${sunX - 120},${BH} Z`} className="ps-reflect" />
    </svg>
  );
});

/* ---------- Rideaux ---------- */
function CurtainSvg({ right }: { right?: boolean }) {
  return (
    <svg className={`ps-drape ${right ? 'r' : 'l'}`} viewBox="0 0 140 600" preserveAspectRatio="none" aria-hidden="true">
      <Defs />
      <g transform={right ? 'translate(140 0) scale(-1 1)' : undefined}>
        <g className="ps-curtain">
          <path d="M-6,0 L140,0 C128,110 104,220 70,312 C64,326 64,340 68,352 C88,440 104,520 110,600 L-6,600 Z" fill="url(#ps-velvet)" />
          <path d="M140,0 C128,110 104,220 70,312 C64,326 64,340 68,352 C88,440 104,520 110,600" className="ps-curtain-edge" />
          <path d="M0,330 C22,322 50,322 72,334" className="ps-rope" />
          <ellipse cx={72} cy={336} rx={5} ry={4} className="ps-gold" />
          <path d="M68,340 L63,372 L81,372 L76,340 Z" className="ps-gold ps-tassel" />
        </g>
      </g>
    </svg>
  );
}

export function Drapes() {
  const swags = 10;
  const w = 1000 / swags;
  const d = Array.from({ length: swags }, (_, i) => `Q${1000 - w / 2 - i * w},${74} ${1000 - w - i * w},28`).join(' ');
  return (
    <div className="ps-drapes" aria-hidden="true">
      <CurtainSvg />
      <CurtainSvg right />
      <svg className="ps-valance" viewBox="0 0 1000 80" preserveAspectRatio="none">
        <Defs />
        <path d={`M-4,0 H1004 V28 ${d} Z`} fill="url(#ps-velvet-h)" />
        <path d={`M1004,28 ${d}`} className="ps-fringe" />
        <rect x={-4} y={0} width={1008} height={8} className="ps-gold" />
      </svg>
    </div>
  );
}

/* ---------- La colonne et la statue ---------- */
const CX = 200;
const TOP = 226; // dessus du chapiteau, où se tient la statue

/** Une branche de laurier (feuilles le long d'un arc). */
function Laurel({ side, r = 34, cx = CX, cy = 346 }: { side: 1 | -1; r?: number; cx?: number; cy?: number }) {
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const a = (100 + i * 17) * (Math.PI / 180);
    const x = cx + side * Math.cos(a - Math.PI / 2) * r * -1;
    const y = cy + Math.sin(a - Math.PI / 2) * r * -1;
    const rot = side * (i * 17 - 10);
    return <ellipse key={i} cx={x} cy={y} rx={2.6} ry={6.4} transform={`rotate(${rot} ${x} ${y})`} className="ps-leaf" style={{ animationDelay: `${i * 0.12}s` }} />;
  });
  return <g className="ps-laurel">{leaves}</g>;
}

function Column({ rank }: { rank: Rank }) {
  const info = RANK_INFO[rank];
  const long = rank.length > 1;
  return (
    <g className="ps-column">
      <ellipse cx={CX} cy={496} rx={96} ry={10} className="ps-shadow" />
      <rect x={134} y={466} width={132} height={28} rx={2} fill="url(#ps-marble)" className="ps-stone" />
      <text x={CX} y={485} className="ps-engr small">
        RANG D’ATHLÈTE
      </text>
      <rect x={146} y={452} width={108} height={14} rx={6} fill="url(#ps-marble)" className="ps-stone" />
      <rect x={154} y={443} width={92} height={10} rx={5} fill="url(#ps-marble)" className="ps-stone" />
      <path d="M166,443 L170,250 L230,250 L234,443 Z" fill="url(#ps-marble)" className="ps-stone" />
      <g className="ps-flutes">
        {[-24, -16, -8, 0, 8, 16, 24].map((dx) => (
          <path key={dx} d={`M${CX + dx * 1.12},440 L${CX + dx},253`} />
        ))}
      </g>
      <g className="ps-carving">
        <text x={CX} y={300} className="ps-engr">
          RANG
        </text>
        <Laurel side={1} />
        <Laurel side={-1} />
        <text x={CX + 0.8} y={365} className={`ps-letter-sh${long ? ' long' : ''}`}>
          {rank}
        </text>
        <text x={CX} y={364} className={`ps-letter${long ? ' long' : ''}`} fill="url(#ps-goldtext)">
          {rank}
        </text>
        <text x={CX} y={412} className="ps-engr title" {...(info.label.length > 7 ? { textLength: 58, lengthAdjust: 'spacingAndGlyphs' } : {})}>
          {info.label.toUpperCase()}
        </text>
      </g>
      <rect x={168} y={250} width={64} height={190} className="ps-shine" fill="url(#ps-shine)" />
      <rect x={160} y={238} width={80} height={13} rx={3} fill="url(#ps-marble)" className="ps-stone" />
      <g className="ps-volute">
        <circle cx={160} cy={244} r={9.5} fill="url(#ps-marble)" className="ps-stone" />
        <path d="M160,244 m0,-6 a6,6 0 1 1 -6,6 a4,4 0 1 1 4,4 a2,2 0 1 1 2,-2" />
        <circle cx={240} cy={244} r={9.5} fill="url(#ps-marble)" className="ps-stone" />
        <path d="M240,244 m0,-6 a6,6 0 1 0 6,6 a4,4 0 1 0 -4,4 a2,2 0 1 0 -2,-2" />
      </g>
      <rect x={150} y={TOP} width={100} height={12} rx={2} fill="url(#ps-marble)" className="ps-stone" />
    </g>
  );
}

const SPARKS = Array.from({ length: 16 }, (_, i) => ({ x: 104 + ((i * 53) % 192), y: 40 + ((i * 37) % 400), s: 0.6 + ((i * 7) % 5) / 6, d: (i * 0.37) % 3 }));

/** La colonne et la statue (fond transparent). */
export function Monument({ rank, colors, className = '' }: { rank: Rank; colors: Partial<Record<MuscleId, string>>; className?: string }) {
  const statueH = 176;
  const statueW = (statueH * 100) / 162;
  return (
    <svg className={`ps-mon ${className}`} viewBox="92 22 216 486" style={{ '--rk': RANK_INFO[rank].color } as CSSProperties} role="img" aria-label={`Rang d’athlète ${rank}, ${RANK_INFO[rank].label}`}>
      <Defs />
      <circle cx={CX} cy={150} r={112} fill="url(#ps-aura)" className="ps-aura" />
      <Column rank={rank} />
      <g transform={`translate(${CX - statueW / 2} ${TOP - statueH * 0.975})`} className="ps-statue">
        <Body muscles={[]} colors={colors} state="done" view="front" size={statueH} label="Mon mannequin, muscles colorés selon leur rang" />
      </g>
      <g className="ps-crown">
        <Laurel side={1} r={15} cx={CX} cy={TOP - statueH * 0.9} />
        <Laurel side={-1} r={15} cx={CX} cy={TOP - statueH * 0.9} />
      </g>
      <g className="ps-sparks">
        {SPARKS.map((s, i) => (
          <path key={i} d="M0,-4 L1,-1 L4,0 L1,1 L0,4 L-1,1 L-4,0 L-1,-1 Z" transform={`translate(${s.x} ${s.y}) scale(${s.s})`} style={{ animationDelay: `${s.d}s` }} />
        ))}
      </g>
    </svg>
  );
}
