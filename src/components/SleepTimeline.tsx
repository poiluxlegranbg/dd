// Frise de la nuit, de 20 h à 13 h : un point pour le coucher, un point pour le lever.
// Les points se déplacent au doigt, à la souris ou au clavier (pas de 15 min).
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Moon, Sun } from 'lucide-react';
import { minToTime, timeToMin } from '../lib/date';
import { hours } from '../lib/format';

const START = 20 * 60; // 20:00
const SPAN = 17 * 60; // jusqu'à 13:00 le lendemain
const STEP = 15;
const MIN_GAP = 30;
const HOURS = Array.from({ length: 18 }, (_, i) => (20 + i) % 24);

/** 'HH:MM' → minutes depuis 20:00 (0 … 1020). */
export function toLine(t: string): number {
  const m = timeToMin(t);
  const x = m >= START ? m - START : m + 24 * 60 - START;
  return Math.max(0, Math.min(SPAN, x));
}
export const fromLine = (x: number) => minToTime(START + x);
const snap = (x: number) => Math.max(0, Math.min(SPAN, Math.round(x / STEP) * STEP));

type Which = 'bed' | 'wake';

export function SleepTimeline({
  bed,
  wake,
  ghost,
  onChange,
}: {
  bed: string;
  wake: string;
  /** vrai tant que la nuit n'est pas notée : points proposés, en transparence */
  ghost?: boolean;
  onChange: (bed: string, wake: string) => void;
}) {
  const [pos, setPos] = useState({ bed: toLine(bed), wake: toLine(wake) });
  const [drag, setDrag] = useState<Which | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const latest = useRef(pos);
  latest.current = pos;

  useEffect(() => {
    if (!drag) setPos({ bed: toLine(bed), wake: toLine(wake) });
  }, [bed, wake, drag]);

  const place = (which: Which, x: number, p = latest.current) => {
    const v = snap(x);
    return which === 'bed' ? { bed: Math.min(v, p.wake - MIN_GAP), wake: p.wake } : { bed: p.bed, wake: Math.max(v, p.bed + MIN_GAP) };
  };
  const commit = (p: { bed: number; wake: number }) => onChange(fromLine(Math.max(0, p.bed)), fromLine(Math.min(SPAN, p.wake)));
  const xOf = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return ((clientX - r.left) / r.width) * SPAN;
  };

  const down = (which: Which) => (e: PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.focus();
    setDrag(which);
  };
  const move = (which: Which) => (e: PointerEvent<HTMLButtonElement>) => {
    if (drag !== which) return;
    setPos(place(which, xOf(e.clientX)));
  };
  const up = (which: Which) => () => {
    if (drag !== which) return;
    setDrag(null);
    commit(latest.current);
  };
  const key = (which: Which) => (e: KeyboardEvent<HTMLButtonElement>) => {
    const d = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP, PageUp: 60, PageDown: -60 }[e.key];
    let next;
    if (d) next = place(which, latest.current[which] + d);
    else if (e.key === 'Home') next = place(which, which === 'bed' ? 0 : latest.current.bed + MIN_GAP);
    else if (e.key === 'End') next = place(which, which === 'bed' ? latest.current.wake - MIN_GAP : SPAN);
    if (!next) return;
    e.preventDefault();
    setPos(next);
    commit(next);
  };
  // toucher la frise : le point le plus proche vient s'y placer
  const tapTrack = (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const x = xOf(e.clientX);
    const which: Which = Math.abs(x - pos.bed) <= Math.abs(x - pos.wake) ? 'bed' : 'wake';
    const next = place(which, x);
    setPos(next);
    commit(next);
  };

  const pct = (x: number) => `${(x / SPAN) * 100}%`;
  const dur = (pos.wake - pos.bed) / 60;
  const handle = (which: Which) => {
    const x = pos[which];
    const t = fromLine(x);
    const label = which === 'bed' ? 'Heure de coucher' : 'Heure de lever';
    return (
      <button
        type="button"
        className={`st-knob ${which}${drag === which ? ' drag' : ''}`}
        style={{ left: pct(x) }}
        role="slider"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={SPAN}
        aria-valuenow={x}
        aria-valuetext={`${t.replace(':', ' h ')}${ghost ? ', non noté' : ''}`}
        onPointerDown={down(which)}
        onPointerMove={move(which)}
        onPointerUp={up(which)}
        onPointerCancel={up(which)}
        onKeyDown={key(which)}
      >
        {which === 'bed' ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
        <span className="st-time">{t}</span>
      </button>
    );
  };

  return (
    <div className={`stl${ghost ? ' ghost' : ''}${drag ? ' dragging' : ''}`}>
      <div className="st-track" ref={track} onPointerDown={tapTrack}>
        <div className="st-sky" aria-hidden="true" />
        <div className="st-sleep" style={{ left: pct(pos.bed), width: pct(pos.wake - pos.bed) }} aria-hidden="true">
          <span>{hours(dur)}</span>
        </div>
        {handle('bed')}
        {handle('wake')}
      </div>
      <div className="st-hours" aria-hidden="true">
        {HOURS.map((h, i) => (
          <span key={i} style={{ left: pct(i * 60) }} className={h % 2 ? 'odd' : ''}>
            {h}
          </span>
        ))}
      </div>
    </div>
  );
}
