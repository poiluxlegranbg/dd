// Courbe simple (une série) avec aire, survol et info-bulle. S'adapte à la largeur.
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';

export type LinePoint = { key: string; value: number; label: string; tip: string };

function niceTicks(min: number, max: number, n = 3): number[] {
  if (max === min) return [min];
  const raw = (max - min) / n;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw) || raw;
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(Math.round(v * 100) / 100);
  return out;
}

export function LineChart({
  data,
  color,
  height = 160,
  format,
  axis = true,
  label,
}: {
  data: LinePoint[];
  color: string;
  height?: number;
  format: (v: number) => string;
  axis?: boolean;
  label: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(320);
  const [hover, setHover] = useState<number | null>(null);
  const gid = useId().replace(/:/g, '');
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(120, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!data.length) return null;
  const vals = data.map((d) => d.value);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const pad = (hi - lo) * 0.12 || Math.abs(hi) * 0.1 || 1;
  lo -= pad;
  hi += pad;
  const ticks = axis ? niceTicks(lo, hi, 3).filter((t) => t >= lo && t <= hi) : [];
  const left = 4;
  const right = axis ? 64 : 8;
  const top = 10;
  const bottom = axis ? 24 : 8;
  const iw = w - left - right;
  const ih = height - top - bottom;
  const x = (i: number) => left + (data.length === 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => top + (1 - (v - lo) / (hi - lo)) * ih;
  const line = data.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1).toFixed(1)} ${top + ih} L${x(0).toFixed(1)} ${top + ih} Z`;
  const last = data.length - 1;
  const h = hover ?? null;
  const every = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(iw / 56))));

  const pick = (clientX: number) => {
    const r = box.current!.getBoundingClientRect();
    const px = clientX - r.left - left;
    const i = Math.round((px / iw) * (data.length - 1));
    setHover(Math.max(0, Math.min(last, i)));
  };

  return (
    <div
      className="lchart"
      ref={box}
      style={{ '--mc': color, height } as CSSProperties}
      onPointerMove={(e) => pick(e.clientX)}
      onPointerDown={(e) => pick(e.clientX)}
      onPointerLeave={() => setHover(null)}
      tabIndex={0}
      role="img"
      aria-label={`${label}. ${data[0].tip}. ${data[last].tip}.`}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') setHover((v) => Math.max(0, (v ?? last) - 1));
        if (e.key === 'ArrowRight') setHover((v) => Math.min(last, (v ?? -1) + 1));
        if (e.key === 'Escape') setHover(null);
      }}
      onBlur={() => setHover(null)}
    >
      <svg width={w} height={height} aria-hidden="true">
        <defs>
          <linearGradient id={`la-${gid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.32" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t} className="lc-tick">
            <line x1={left} x2={left + iw} y1={y(t)} y2={y(t)} />
            <text x={w - 4} y={y(t) + 4} textAnchor="end">
              {format(t)}
            </text>
          </g>
        ))}
        <path d={area} fill={`url(#la-${gid})`} className="lc-area" />
        <path d={line} pathLength={1} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" className="lc-line" />
        {axis
          ? data.map((d, i) =>
              (i % every === 0 || i === last) && d.label ? (
                <text key={d.key} x={x(i)} y={height - 6} textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'} className="lc-x">
                  {d.label}
                </text>
              ) : null,
            )
          : null}
        <circle cx={x(last)} cy={y(data[last].value)} r="4.5" fill={color} className="lc-last" />
        {h !== null ? (
          <g className="lc-hover">
            <line x1={x(h)} x2={x(h)} y1={top} y2={top + ih} />
            <circle cx={x(h)} cy={y(data[h].value)} r="5" fill={color} />
          </g>
        ) : null}
      </svg>
      {h !== null ? (
        <div className="lc-tip" style={{ left: Math.min(Math.max(x(h), 70), w - 70), top: Math.max(0, y(data[h].value) - 46) }}>
          {data[h].tip}
        </div>
      ) : null}
    </div>
  );
}
