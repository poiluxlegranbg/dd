// Scène du Panthéon : le mannequin posé comme une statue sur une colonne grecque,
// le rang d'athlète gravé à la feuille d'or dans le marbre, des rideaux de velours rouge
// ouverts sur la campagne romaine au coucher du soleil (aqueduc, temple, cyprès).
import { memo, type CSSProperties } from 'react';
import { Body } from './Body';
import { RANK_INFO } from '../lib/gym';
import type { MuscleId, Rank } from '../lib/types';

const W = 400;
const H = 520;
const CX = 200;
const TOP = 226; // dessus du chapiteau, où se tient la statue
const SUN = { x: 120, y: 268 }; // le soleil se couche derrière l'aqueduc

/** Une branche de laurier (feuilles le long d'un arc). */
function Laurel({ side, r = 34, cx = CX, cy = 346 }: { side: 1 | -1; r?: number; cx?: number; cy?: number }) {
  const leaves = Array.from({ length: 9 }, (_, i) => {
    const a = (100 + i * 17) * (Math.PI / 180); // de bas en haut
    const x = cx + side * Math.cos(a - Math.PI / 2) * r * -1;
    const y = cy + Math.sin(a - Math.PI / 2) * r * -1;
    const rot = side * (i * 17 - 10);
    return (
      <ellipse key={i} cx={x} cy={y} rx={2.6} ry={6.4} transform={`rotate(${rot} ${x} ${y})`} className="ps-leaf" style={{ animationDelay: `${i * 0.12}s` }} />
    );
  });
  return <g className="ps-laurel">{leaves}</g>;
}

const Sky = memo(function Sky() {
  return (
    <g className="ps-view">
      <rect x={0} y={0} width={W} height={340} fill="url(#ps-sky)" />
      {/* rayons du soleil */}
      <g className="ps-rays">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d={`M${SUN.x},${SUN.y} L${SUN.x + Math.cos((i * 30 * Math.PI) / 180) * 480},${SUN.y + Math.sin((i * 30 * Math.PI) / 180) * 480} L${SUN.x + Math.cos(((i * 30 + 7) * Math.PI) / 180) * 480},${SUN.y + Math.sin(((i * 30 + 7) * Math.PI) / 180) * 480} Z`} />
        ))}
      </g>
      <circle cx={SUN.x} cy={SUN.y} r={130} fill="url(#ps-halo)" className="ps-halo" />
      <circle cx={SUN.x} cy={SUN.y} r={32} fill="url(#ps-sun)" className="ps-sun" />
      {/* nuages étirés */}
      <g className="ps-clouds">
        <rect x={40} y={196} width={150} height={6} rx={3} className="c1" />
        <rect x={90} y={210} width={90} height={4} rx={2} className="c2" />
        <rect x={232} y={186} width={140} height={7} rx={3.5} className="c1" />
        <rect x={262} y={202} width={80} height={4} rx={2} className="c2" />
        <rect x={150} y={236} width={120} height={4} rx={2} className="c3" />
      </g>
      {/* oiseaux */}
      <g className="ps-birds">
        <path d="M120,150 q4,-4 8,0 q4,-4 8,0" />
        <path d="M140,140 q3,-3 6,0 q3,-3 6,0" />
        <path d="M108,136 q3,-3 6,0 q3,-3 6,0" />
      </g>
      {/* montagnes lointaines */}
      <path d="M0,292 L40,272 L76,284 L120,262 L170,282 L214,270 L262,286 L300,264 L346,280 L400,266 L400,340 L0,340 Z" className="ps-mount" />
      {/* collines avec l'aqueduc */}
      <path d="M0,306 C60,288 120,300 170,296 C230,292 280,304 400,290 L400,340 L0,340 Z" className="ps-hill1" />
      <g className="ps-aqueduct">
        <rect x={14} y={278} width={196} height={5} />
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${16 + i * 15},283 h13 v20 h-2.6 v-8 a3.9,3.9 0 0 0 -7.8,0 v8 h-2.6 z`} />
        ))}
      </g>
      {/* temple sur la colline */}
      <g className="ps-temple">
        <path d="M292,262 L330,248 L368,262 Z" />
        <rect x={290} y={262} width={80} height={3} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={294 + i * 13} y={265} width={4} height={20} />
        ))}
        <rect x={288} y={285} width={84} height={4} />
      </g>
      <path d="M0,326 C70,306 140,320 210,312 C280,304 330,318 400,306 L400,340 L0,340 Z" className="ps-hill2" />
      {/* cyprès */}
      <g className="ps-cypress">
        {[
          [30, 300, 7, 26],
          [44, 304, 5, 20],
          [252, 296, 6, 24],
          [266, 300, 5, 18],
          [370, 292, 7, 28],
          [384, 298, 5, 20],
          [150, 306, 5, 18],
        ].map(([x, y, rx, ry], i) => (
          <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} style={{ animationDelay: `${i * 0.4}s` }} />
        ))}
      </g>
      {/* chemin de la villa */}
      <path d="M190,340 C196,330 214,326 222,318" className="ps-road" />
    </g>
  );
});

/** Rideau de velours (gauche ; le droit est dessiné en miroir). */
function Curtain() {
  return (
    <g className="ps-curtain">
      <path d="M-6,0 L128,0 C118,90 96,190 64,262 C58,276 58,288 62,300 C80,380 96,450 102,530 L-6,530 Z" fill="url(#ps-velvet)" />
      <path d="M128,0 C118,90 96,190 64,262 C58,276 58,288 62,300 C80,380 96,450 102,530" className="ps-curtain-edge" />
      {/* embrasse dorée */}
      <path d="M0,280 C20,272 46,272 66,282" className="ps-rope" />
      <circle cx={66} cy={284} r={5} className="ps-gold" />
      <path d="M62,288 L58,318 L74,318 L70,288 Z" className="ps-gold ps-tassel" />
    </g>
  );
}

function Valance() {
  return (
    <g className="ps-valance">
      <path d={`M-4,0 H${W + 4} V22 ${Array.from({ length: 5 }, (_, i) => `Q${W - 40 - i * 80},${58} ${W - 80 - i * 80},22`).join(' ')} Z`} fill="url(#ps-velvet-h)" />
      <path d={`M${W + 4},22 ${Array.from({ length: 5 }, (_, i) => `Q${W - 40 - i * 80},${58} ${W - 80 - i * 80},22`).join(' ')}`} className="ps-fringe" />
      <rect x={-4} y={0} width={W + 8} height={7} className="ps-gold" />
    </g>
  );
}

/** Colonne ionique en marbre, rang gravé à la feuille d'or. */
function Column({ rank }: { rank: Rank }) {
  const info = RANK_INFO[rank];
  const long = rank.length > 1;
  return (
    <g className="ps-column">
      <ellipse cx={CX} cy={496} rx={96} ry={10} className="ps-shadow" />
      {/* socle */}
      <rect x={134} y={466} width={132} height={28} rx={2} fill="url(#ps-marble)" className="ps-stone" />
      <text x={CX} y={485} className="ps-engr small">
        RANG D’ATHLÈTE
      </text>
      <rect x={146} y={452} width={108} height={14} rx={6} fill="url(#ps-marble)" className="ps-stone" />
      <rect x={154} y={443} width={92} height={10} rx={5} fill="url(#ps-marble)" className="ps-stone" />
      {/* fût cannelé */}
      <path d={`M166,443 L170,250 L230,250 L234,443 Z`} fill="url(#ps-marble)" className="ps-stone" />
      <g className="ps-flutes">
        {[-24, -16, -8, 0, 8, 16, 24].map((dx) => (
          <path key={dx} d={`M${CX + dx * 1.12},440 L${CX + dx},253`} />
        ))}
      </g>
      {/* gravure : RANG · lettre dans une couronne de laurier · titre */}
      <g className="ps-carving">
        <text x={CX} y={300} className="ps-engr">
          RANG
        </text>
        <Laurel side={1} />
        <Laurel side={-1} />
        <text x={CX + 0.8} y={364 + 1} className={`ps-letter-sh${long ? ' long' : ''}`}>
          {rank}
        </text>
        <text x={CX} y={364} className={`ps-letter${long ? ' long' : ''}`} fill="url(#ps-goldtext)">
          {rank}
        </text>
        <text x={CX} y={412} className="ps-engr title">
          {info.label.toUpperCase()}
        </text>
      </g>
      <rect x={168} y={250} width={64} height={190} className="ps-shine" fill="url(#ps-shine)" />
      {/* chapiteau ionique */}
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

/** Étincelles dorées. */
const SPARKS = Array.from({ length: 18 }, (_, i) => ({ x: 60 + ((i * 53) % 290), y: 70 + ((i * 37) % 360), s: 0.6 + ((i * 7) % 5) / 6, d: (i * 0.37) % 3 }));

export function PantheonStage({ rank, colors, className = '' }: { rank: Rank; colors: Partial<Record<MuscleId, string>>; className?: string }) {
  const statueH = 176;
  const statueW = (statueH * 100) / 162;
  return (
    <div className={`ps ${className}`} style={{ '--rk': RANK_INFO[rank].color } as CSSProperties}>
      <svg className="ps-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" role="img" aria-label={`Panthéon : rang d’athlète ${rank}, ${RANK_INFO[rank].label}`}>
        <defs>
          <linearGradient id="ps-sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#2a1852" />
            <stop offset="0.35" stopColor="#7a2d6e" />
            <stop offset="0.62" stopColor="#e2566a" />
            <stop offset="0.82" stopColor="#ff9a5a" />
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
          <linearGradient id="ps-velvet-h" x1="0" x2="0.1" y1="0" y2="0" spreadMethod="reflect">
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
            <stop offset="1" stopColor="#b98a86" />
          </linearGradient>
          <radialGradient id="ps-aura">
            <stop offset="0" stopColor="#ffe08a" stopOpacity="0.9" />
            <stop offset="0.45" stopColor="#ffb347" stopOpacity="0.35" />
            <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
          </radialGradient>
        </defs>
        <Sky />
        {/* sol de marbre où se reflète le couchant */}
        <rect x={0} y={338} width={W} height={H - 338} fill="url(#ps-floor)" />
        <g className="ps-tiles">
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} d={`M${CX + (i - 5) * 14},338 L${CX + (i - 5) * 70},${H}`} />
          ))}
          <path d={`M0,360 H${W} M0,392 H${W} M0,440 H${W}`} />
        </g>
        <path d={`M${SUN.x - 26},338 L${SUN.x + 26},338 L${SUN.x + 80},${H} L${SUN.x - 60},${H} Z`} className="ps-reflect" />
        <circle cx={CX} cy={150} r={110} fill="url(#ps-aura)" className="ps-aura" />
        <Column rank={rank} />
        {/* la statue */}
        <g transform={`translate(${CX - statueW / 2} ${TOP - statueH * 0.975})`} className="ps-statue">
          <Body muscles={[]} colors={colors} state="done" view="front" size={statueH} label="Mon mannequin, muscles colorés selon leur rang" />
        </g>
        {/* couronne de laurier au-dessus de la tête */}
        <g className="ps-crown">
          <Laurel side={1} r={15} cx={CX} cy={TOP - statueH * 0.9} />
          <Laurel side={-1} r={15} cx={CX} cy={TOP - statueH * 0.9} />
        </g>
        <g className="ps-sparks">
          {SPARKS.map((s, i) => (
            <path key={i} d="M0,-4 L1,-1 L4,0 L1,1 L0,4 L-1,1 L-4,0 L-1,-1 Z" transform={`translate(${s.x} ${s.y}) scale(${s.s})`} style={{ animationDelay: `${s.d}s` }} />
          ))}
        </g>
        <g>
          <Curtain />
          <g transform={`translate(${W} 0) scale(-1 1)`}>
            <Curtain />
          </g>
        </g>
        <Valance />
      </svg>
    </div>
  );
}
