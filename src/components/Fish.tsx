// Les animaux de l'aquarium, dessinés en SVG (tournés vers la droite), avec queue et tentacules animées.
import { useId, type ReactNode } from 'react';
import type { Species } from '../lib/aquarium';

/** Un animal de l'aquarium. `shadow` : silhouette sombre (pas encore pêché). */
export function FishArt({ s, size = 80, shadow = false, className = '' }: { s: Species; size?: number; shadow?: boolean; className?: string }) {
  const id = 'f' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const tall = s.shape === 'seahorse' || s.shape === 'jelly' || s.shape === 'octopus';
  const vb = tall ? '0 0 100 80' : '0 0 100 60';
  const h = tall ? size * 0.8 : size * 0.6;
  const body = shadow ? '#1c2a48' : `url(#${id}-b)`;
  const fin = shadow ? '#1c2a48' : s.fin;
  const pc = s.pc || '#fff';
  const eye = (cx: number, cy: number, r = 3.6) =>
    shadow ? null : (
      <g className="fi-eye">
        <circle cx={cx} cy={cy} r={r} fill="#fff" />
        <circle cx={cx + r * 0.25} cy={cy} r={r * 0.58} fill="#14142a" />
        <circle cx={cx + r * 0.45} cy={cy - r * 0.3} r={r * 0.2} fill="#fff" />
      </g>
    );
  const pattern = (clip: string) =>
    shadow || !s.pattern ? null : (
      <g clipPath={`url(#${id}-${clip})`} className="fi-pat">
        {s.pattern === 'stripes'
          ? [34, 48, 62, 76].map((x) => <rect key={x} x={x} y={0} width={4.5} height={80} fill={pc} opacity={0.75} transform={`rotate(8 ${x} 30)`} />)
          : s.pattern === 'band'
            ? [44, 68].map((x) => (
                <g key={x}>
                  <rect x={x - 1.4} y={0} width={9.8} height={80} fill="#1a1a2e" opacity={0.85} />
                  <rect x={x} y={0} width={7} height={80} fill={pc} />
                </g>
              ))
            : s.pattern === 'spots'
              ? [
                  [40, 24],
                  [52, 34],
                  [62, 22],
                  [70, 36],
                  [48, 18],
                  [78, 28],
                  [34, 34],
                ].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 2.4 : 3.2} fill={pc} opacity={0.85} />)
              : s.pattern === 'line'
                ? <rect x={10} y={27} width={90} height={4.5} rx={2} fill={pc} opacity={0.9} />
                : null}
      </g>
    );
  let art: ReactNode = null;
  switch (s.shape) {
    case 'fish':
    case 'long': {
      const long = s.shape === 'long';
      const ry = long ? 10 : 17;
      const rx = long ? 38 : 33;
      art = (
        <>
          <path className="fi-tail" d={long ? 'M22,30 L6,20 Q10,30 6,40 Z' : 'M24,30 L4,12 Q9,30 4,48 Z'} fill={fin} />
          <path d={long ? 'M46,21 Q56,14 66,21 Z' : 'M40,15 Q54,0 72,13 L62,18 Z'} fill={fin} opacity={0.95} />
          <path d={long ? 'M50,39 Q56,45 62,39 Z' : 'M46,44 Q54,56 64,45 Z'} fill={fin} opacity={0.95} />
          <clipPath id={`${id}-c`}>
            <ellipse cx={58} cy={30} rx={rx} ry={ry} />
          </clipPath>
          <ellipse cx={58} cy={30} rx={rx} ry={ry} fill={body} />
          {pattern('c')}
          {shadow ? null : <ellipse cx={60} cy={36} rx={rx * 0.7} ry={ry * 0.4} fill="#fff" opacity={0.18} />}
          {shadow ? null : <path d={long ? 'M80,23 Q77,30 80,37' : 'M76,18 Q71,30 76,42'} stroke="rgba(0,0,0,0.18)" strokeWidth={1.6} fill="none" />}
          <path className="fi-pect" d={long ? 'M70,32 Q66,38 62,34 Z' : 'M68,32 Q60,42 56,34 Z'} fill={fin} opacity={0.8} />
          {eye(long ? 86 : 82, long ? 27 : 25, long ? 2.8 : 4)}
        </>
      );
      break;
    }
    case 'round':
      art = (
        <>
          <path className="fi-tail" d="M30,30 L12,18 Q16,30 12,42 Z" fill={fin} />
          <path d="M44,12 Q56,-6 74,10 Z" fill={fin} />
          <path d="M44,48 Q56,66 74,50 Z" fill={fin} />
          <clipPath id={`${id}-c`}>
            <ellipse cx={56} cy={30} rx={24} ry={22} />
          </clipPath>
          <ellipse cx={56} cy={30} rx={24} ry={22} fill={body} />
          {pattern('c')}
          {eye(70, 25, 3.6)}
        </>
      );
      break;
    case 'puffer':
      art = (
        <>
          <path className="fi-tail" d="M30,30 L18,22 Q21,30 18,38 Z" fill={fin} />
          {shadow
            ? null
            : Array.from({ length: 12 }, (_, i) => {
                const a = (i / 12) * Math.PI * 2;
                const x = 54 + Math.cos(a) * 22;
                const y = 30 + Math.sin(a) * 20;
                return <path key={i} d={`M${x},${y} L${54 + Math.cos(a) * 27},${30 + Math.sin(a) * 25}`} stroke={fin} strokeWidth={2} strokeLinecap="round" />;
              })}
          <clipPath id={`${id}-c`}>
            <ellipse cx={54} cy={30} rx={22} ry={20} />
          </clipPath>
          <ellipse cx={54} cy={30} rx={22} ry={20} fill={body} />
          {pattern('c')}
          {eye(66, 24, 5)}
        </>
      );
      break;
    case 'shrimp':
      art = (
        <>
          <path className="fi-tail" d="M20,40 L6,32 L8,46 Z" fill={fin} />
          <path d="M20,40 Q26,18 52,16 Q78,16 84,28 Q80,38 62,38 Q42,38 30,46 Z" fill={body} />
          {shadow ? null : [36, 46, 56, 66].map((x) => <path key={x} d={`M${x},${x < 50 ? 24 : 18} Q${x + 3},30 ${x},38`} stroke="rgba(0,0,0,0.15)" strokeWidth={1.4} fill="none" />)}
          <path className="fi-tent" d="M82,24 Q94,8 98,4 M82,26 Q96,16 99,14" stroke={fin} strokeWidth={1.2} fill="none" />
          {shadow ? null : [44, 52, 60, 68].map((x) => <path key={x} d={`M${x},38 l-2,7`} stroke={fin} strokeWidth={1.4} strokeLinecap="round" />)}
          {eye(78, 24, 2.6)}
        </>
      );
      break;
    case 'seahorse':
      art = (
        <>
          <path d="M58,10 Q72,6 74,16 Q76,24 66,26 Q58,36 64,48 Q68,60 56,66 Q44,70 44,60 Q46,54 52,56 Q56,52 54,46 Q44,36 52,24 Q48,14 58,10 Z" fill={body} />
          <path d="M72,13 L88,16 L72,19 Z" fill={body} />
          <path className="fi-tail" d="M54,34 Q40,36 44,44 Q48,40 54,40 Z" fill={fin} />
          {shadow ? null : [22, 30, 38, 46, 54].map((y) => <path key={y} d={`M${y < 40 ? 54 : 56},${y} q6,1 10,0`} stroke="rgba(0,0,0,0.15)" strokeWidth={1.2} fill="none" />)}
          {eye(66, 15, 2.6)}
        </>
      );
      break;
    case 'jelly':
      art = (
        <>
          {[34, 42, 50, 58, 66].map((x, i) => (
            <path key={x} className="fi-tent" style={{ animationDelay: `${i * 0.2}s` }} d={`M${x},30 Q${x - 5},44 ${x},56 Q${x + 5},66 ${x - 2},78`} stroke={fin} strokeWidth={2.2} strokeLinecap="round" fill="none" opacity={0.85} />
          ))}
          <path className="fi-bell" d="M26,32 Q26,6 50,6 Q74,6 74,32 Q64,27 50,31 Q36,27 26,32 Z" fill={body} />
          {shadow ? null : <ellipse cx={44} cy={14} rx={9} ry={4} fill="#fff" opacity={0.45} />}
          {eye(42, 22, 2.4)}
          {eye(58, 22, 2.4)}
        </>
      );
      break;
    case 'manta':
      art = (
        <>
          <path className="fi-tail" d="M30,30 L2,31" stroke={fin} strokeWidth={2} strokeLinecap="round" />
          <path className="fi-wing" d="M88,30 Q70,6 34,2 Q46,22 30,30 Q46,38 34,58 Q70,54 88,30 Z" fill={body} />
          <path d="M86,24 L96,18 M86,36 L96,42" stroke={fin} strokeWidth={3} strokeLinecap="round" />
          {shadow ? null : <path d="M44,22 Q60,30 44,38" stroke="#fff" strokeWidth={2} opacity={0.35} fill="none" />}
          {eye(82, 26, 2.4)}
        </>
      );
      break;
    case 'turtle':
      art = (
        <>
          <path className="fi-pect" d="M62,18 Q72,2 86,6 Q76,14 70,22 Z" fill={fin} />
          <path className="fi-pect b" d="M62,42 Q72,58 86,54 Q76,46 70,38 Z" fill={fin} />
          <path d="M26,22 Q16,14 12,18 Q18,24 28,26 Z M26,38 Q16,46 12,42 Q18,36 28,34 Z" fill={fin} />
          <ellipse cx={80} cy={30} rx={9} ry={7} fill={shadow ? fin : s.fin} />
          <ellipse cx={50} cy={30} rx={28} ry={18} fill={body} />
          {shadow ? null : <path d="M38,20 L50,14 L62,20 L62,40 L50,46 L38,40 Z M38,20 L28,30 L38,40 M62,20 L72,30 L62,40 M50,14 L50,46" stroke="rgba(255,255,255,0.35)" strokeWidth={1.4} fill="none" />}
          {eye(84, 27, 2.4)}
        </>
      );
      break;
    case 'dolphin':
      art = (
        <>
          <path className="fi-tail" d="M16,32 L2,20 Q8,32 2,44 Z" fill={fin} />
          <path d="M50,19 Q56,4 66,18 Z" fill={fin} />
          <path d="M10,30 Q30,16 60,17 Q82,19 92,29 Q82,35 62,38 Q34,42 14,36 Z" fill={body} />
          <path d="M88,27 L99,30.5 L88,33 Z" fill={body} />
          {shadow ? null : <path d="M30,34 Q56,40 86,31 Q70,36 56,37 Q40,38 30,34 Z" fill={s.c2} opacity={0.9} />}
          <path className="fi-pect" d="M60,34 Q56,44 50,46 Q52,38 56,34 Z" fill={fin} />
          {eye(82, 25, 2)}
        </>
      );
      break;
    case 'whale':
      art = (
        <>
          <path className="fi-tail" d="M14,30 L0,16 Q6,30 0,44 Z" fill={fin} />
          <clipPath id={`${id}-c`}>
            <path d="M8,30 Q20,10 56,10 Q92,10 96,32 Q92,50 56,50 Q22,50 8,30 Z" />
          </clipPath>
          <path d="M8,30 Q20,10 56,10 Q92,10 96,32 Q92,50 56,50 Q22,50 8,30 Z" fill={body} />
          {pattern('c')}
          {shadow ? null : [40, 46, 52].map((y) => <path key={y} d={`M54,${y} Q74,${y - 2} 90,${y - 6}`} stroke="#fff" strokeWidth={1.2} opacity={0.35} fill="none" />)}
          <path className="fi-pect" d="M58,40 Q52,54 42,56 Q46,46 52,40 Z" fill={fin} />
          {eye(84, 28, 2.2)}
        </>
      );
      break;
    case 'octopus':
      art = (
        <>
          {[28, 38, 48, 58, 68, 78].map((x, i) => (
            <path key={x} className="fi-tent" style={{ animationDelay: `${i * 0.18}s` }} d={`M${44 + i * 3},38 Q${x - 4},54 ${x},62 Q${x + 6},72 ${x + (i % 2 ? 8 : -6)},70`} stroke={body} strokeWidth={6} strokeLinecap="round" fill="none" />
          ))}
          <path className="fi-bell" d="M34,26 Q34,4 54,4 Q74,4 74,26 Q74,40 54,42 Q34,40 34,26 Z" fill={body} />
          {shadow ? null : <ellipse cx={48} cy={14} rx={8} ry={4} fill="#fff" opacity={0.3} />}
          {eye(46, 26, 3.4)}
          {eye(62, 26, 3.4)}
        </>
      );
      break;
  }
  const rainbow = s.pattern === 'rainbow';
  return (
    <svg className={`fish sh-${s.shape}${shadow ? ' shadow' : ''} ${className}`} viewBox={vb} width={size} height={h} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-b`} x1="0" x2={rainbow ? '1' : '0'} y1="0" y2={rainbow ? '0' : '1'}>
          {rainbow ? (
            <>
              <stop offset="0" stopColor="#ef3b3b" />
              <stop offset="0.25" stopColor="#ffb347" />
              <stop offset="0.5" stopColor="#5be3a0" />
              <stop offset="0.75" stopColor="#4fc3ff" />
              <stop offset="1" stopColor="#a855f7" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor={s.c1} />
              <stop offset="1" stopColor={s.c2} />
            </>
          )}
        </linearGradient>
      </defs>
      <g className="fi-body">{art}</g>
    </svg>
  );
}
