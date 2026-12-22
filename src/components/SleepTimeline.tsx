// Frise de la nuit, de 20 h à 13 h, dessinée comme un ciel : crépuscule, nuit étoilée, aube, matinée.
// Un point (lune) pour le coucher, un point (soleil) pour le lever : ils se déplacent au doigt,
// à la souris ou au clavier (pas de 15 min). Sous les heures, la date de la veille et celle du jour.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { addDays, fromKey, minToTime, timeToMin } from '../lib/date';
import type { DateKey } from '../lib/types';
import { hours } from '../lib/format';

const START = 20 * 60; // 20:00
const SPAN = 17 * 60; // jusqu'à 13:00 le lendemain
const MIDNIGHT = 4 * 60; // minuit, 4 h après le début
const STEP = 15;
const MIN_GAP = 30;
const HOURS = Array.from({ length: 18 }, (_, i) => (20 + i) % 24);
// étoiles de la partie nuit : [position en minutes depuis 20 h, hauteur en %, taille en px]
const STARS: [number, number, number][] = [
  [70, 22, 2], [120, 64, 1.5], [170, 34, 2.5], [215, 74, 1.5], [262, 20, 2], [300, 52, 1.5], [345, 30, 2.5],
  [392, 70, 2], [440, 18, 1.5], [480, 46, 2], [520, 76, 1.5], [560, 26, 2], [600, 60, 1.5],
];

/** 'HH:MM' → minutes depuis 20:00 (0 … 1020). */
export function toLine(t: string): number {
  const m = timeToMin(t);
  const x = m >= START ? m - START : m + 24 * 60 - START;
  return Math.max(0, Math.min(SPAN, x));
}
export const fromLine = (x: number) => minToTime(START + x);
const snap = (x: number) => Math.max(0, Math.min(SPAN, Math.round(x / STEP) * STEP));

const fmtDow = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' });
const fmtDayMonth = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
const dayParts = (key: DateKey) => {
  const d = fromKey(key);
  return { dow: fmtDow.format(d), day: d.getDate(), month: fmtDayMonth.format(d), long: d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) };
};

type Which = 'bed' | 'wake';

export function SleepTimeline({
  bed,
  wake,
  date,
  ghost,
  onChange,
}: {
  bed: string;
  wake: string;
  /** jour du réveil : la nuit va de la veille au soir à ce matin-là */
  date: DateKey;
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

  const eve = dayParts(addDays(date, -1));
  const morn = dayParts(date);
  const dayOf = (x: number) => (x < MIDNIGHT ? eve : morn);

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
    if ((e.target as HTMLElement).closest('.st-knob')) return;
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
    const d = dayOf(x);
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
        aria-valuetext={`${t.replace(':', ' h ')}, ${d.long}${ghost ? ', non noté' : ''}`}
        onPointerDown={down(which)}
        onPointerMove={move(which)}
        onPointerUp={up(which)}
        onPointerCancel={up(which)}
        onKeyDown={key(which)}
      >
        <span className="st-halo" aria-hidden="true" />
        {which === 'bed' ? (
          <svg viewBox="0 0 24 24" className="st-ill" aria-hidden="true">
            <circle cx="11" cy="12.5" r="8" fill="#ffd96a" />
            <circle cx="15" cy="9.5" r="7.2" fill="#eee9ff" />
            <circle cx="8" cy="14" r="1.1" fill="#e9b94a" />
            <circle cx="11" cy="17.4" r="0.8" fill="#e9b94a" />
          </svg>
        ) : (
          <svg viewBox="-12 -12 24 24" className="st-ill" aria-hidden="true">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <line key={a} x1="0" y1="-8" x2="0" y2="-10.6" stroke="#ffad1f" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${a})`} />
            ))}
            <circle r="5.8" fill="#ffc93c" />
            <circle r="3.6" cx="-1.2" cy="-1.2" fill="#ffe28a" />
          </svg>
        )}
        <span className="st-time">{t}</span>
      </button>
    );
  };

  return (
    <div className={`stl${ghost ? ' ghost' : ''}${drag ? ' dragging' : ''}`}>
      <div className="st-track" ref={track} onPointerDown={tapTrack}>
        <div className="st-sky" aria-hidden="true">
          {STARS.map(([x, y, s], i) => (
            <i key={i} className="st-star" style={{ left: pct(x), top: `${y}%`, width: s, height: s, '--d': `${(i % 5) * 0.55}s` } as CSSProperties} />
          ))}
          <i className="st-setsun" style={{ left: pct(25) }} />
          <i className="st-risesun" style={{ left: pct(11.6 * 60) }} />
          <svg className="st-hill" viewBox="0 0 100 20" preserveAspectRatio="none">
            <path d="M0,20 L0,13 C7,9 13,12 21,9 C29,6 36,11 45,9 C55,7 61,12 71,9 C81,6 89,10 100,8 L100,20 Z" />
          </svg>
          <i className="st-cloud c1" />
          <i className="st-cloud c2" />
          <i className="st-midnight" style={{ left: pct(MIDNIGHT) }} />
        </div>
        <div className="st-sleep" style={{ left: pct(pos.bed), width: pct(pos.wake - pos.bed) }} aria-hidden="true">
          <span className="st-dur">{hours(dur)}</span>
          <span className="st-zz">
            <i>z</i>
            <i>z</i>
            <i>z</i>
          </span>
        </div>
        {handle('bed')}
        {handle('wake')}
      </div>
      <div className="st-hours" aria-hidden="true">
        {HOURS.map((h, i) => (
          <span key={i} style={{ left: pct(i * 60) }} className={`${h % 2 ? 'odd' : ''}${h === 0 ? ' zero' : ''}`}>
            {h === 0 ? '0 h' : h}
          </span>
        ))}
      </div>
      <div className="st-days" aria-hidden="true">
        <span className="st-day eve" style={{ width: pct(MIDNIGHT) }}>
          {eve.dow} {eve.day}
        </span>
        <span className="st-day morn" style={{ left: pct(MIDNIGHT), width: pct(SPAN - MIDNIGHT) }}>
          {morn.dow} {morn.day}
          <span className="st-month"> {morn.month}</span>
        </span>
      </div>
    </div>
  );
}
