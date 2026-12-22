// Ma journée en images : un livre ouvert sur un pupitre (on y écrit la journée),
// et au fond une grande bibliothèque où chaque livre est un jour (coloré s'il est écrit).
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, ChevronLeft, ChevronRight, Feather, Flame, Library } from 'lucide-react';
import { DayGlance, JournalNote, noteStreak, WeekNotes } from './Journal';
import { getDay, useDocs } from '../lib/data';
import { addDays, addMonths, daysInMonth, fromKey, monthLabel, monthOf } from '../lib/date';
import type { DateKey } from '../lib/types';

/* Petit générateur fixe (même dessin à chaque affichage). */
const rnd = (seed: number) => (((Math.sin(seed * 12.9898) * 43758.5453) % 1) + 1) % 1;
const hashOf = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

/** Couleurs de reliure (cuir, toile) des livres écrits. */
const BINDINGS = ['#8e2f3f', '#24447e', '#2f6a46', '#b0682c', '#2c7480', '#6a347e', '#9a4630', '#3f5a9e', '#7d6a22', '#b23a6a', '#3d7d5c', '#5a3a8e'];
const bindingOf = (date: DateKey) => BINDINGS[hashOf(date) % BINDINGS.length];

/* =================================================================
   Le décor : le fond de la bibliothèque (boiseries, rayonnages, lampes)
   ================================================================= */
const DECO = (() => {
  const shelves: { y: number; books: { x: number; w: number; h: number; c: string; t: number }[] }[] = [];
  for (let r = 0; r < 7; r++) {
    const y = 120 + r * 130;
    const books: (typeof shelves)[number]['books'] = [];
    let x = 30;
    let i = 0;
    while (x < 970) {
      const k = r * 97 + i;
      const w = 9 + rnd(k + 1) * 12;
      const h = 60 + rnd(k + 2) * 40;
      const gap = rnd(k + 3) < 0.08 ? 18 : 1.5;
      books.push({ x, w, h, c: BINDINGS[Math.floor(rnd(k + 4) * BINDINGS.length)], t: rnd(k + 5) < 0.05 ? -8 : 0 });
      x += w + gap;
      i++;
    }
    shelves.push({ y, books });
  }
  return shelves;
})();

function LibraryWall() {
  return (
    <svg className="lbw-svg" viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="lbw-lamp">
          <stop offset="0" stopColor="#ffd38a" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb35a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lbw-wood" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#7a4a2a" />
          <stop offset="1" stopColor="#4a2a16" />
        </linearGradient>
      </defs>
      {DECO.map((s, r) => (
        <g key={r}>
          {s.books.map((b, i) => (
            <rect key={i} x={b.x} y={s.y - b.h} width={b.w} height={b.h} rx={1.5} fill={b.c} transform={b.t ? `rotate(${b.t} ${b.x} ${s.y})` : undefined} className="lbw-book" />
          ))}
          <rect x="0" y={s.y} width="1000" height="14" fill="url(#lbw-wood)" />
          <rect x="0" y={s.y + 14} width="1000" height="6" className="lbw-shadow" />
        </g>
      ))}
      {[0, 333, 666, 1000].map((x, i) => (
        <rect key={i} x={x - 12} y="0" width="24" height="1000" fill="url(#lbw-wood)" />
      ))}
      <circle cx="170" cy="70" r="260" fill="url(#lbw-lamp)" className="lbw-glow" />
      <circle cx="840" cy="70" r="260" fill="url(#lbw-lamp)" className="lbw-glow g2" />
      <rect x="0" y="0" width="1000" height="1000" className="lbw-veil" />
    </svg>
  );
}

const DUST = Array.from({ length: 18 }, (_, i) => ({ x: rnd(i + 1) * 100, d: 9 + rnd(i + 7) * 9, t: -rnd(i + 3) * 14, s: 2 + rnd(i + 5) * 3 }));

export function LibraryBackdrop() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.querySelector<HTMLElement>('.backdrop') || document.body), []);
  if (!host) return null;
  return createPortal(
    <div className="lbw" aria-hidden="true">
      <LibraryWall />
      <div className="lbw-dust">
        {DUST.map((p, i) => (
          <i key={i} style={{ left: `${p.x}%`, width: p.s, height: p.s, animationDuration: `${p.d}s`, animationDelay: `${p.t}s` }} />
        ))}
      </div>
    </div>,
    host,
  );
}

/* =================================================================
   Le livre ouvert sur le pupitre
   ================================================================= */
const fmtDow = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });
const fmtMonth = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

export function Lectern({ date, today, onDate }: { date: DateKey; today: DateKey; onDate: (d: DateKey) => void }) {
  const docs = useDocs();
  const d = fromKey(date);
  const has = (k: DateKey) => !!getDay(docs, k).journal;
  const streak = noteStreak(has, date);
  const canNext = date < today;
  return (
    <section className="jl" aria-label="Le livre du jour">
      <div className="jlb" style={{ '--bc': bindingOf(date) } as CSSProperties}>
        <span className="jlb-cover" aria-hidden="true" />
        <div className="jlb-page left" key={`l${date}`}>
          <p className="jlb-dow">{fmtDow.format(d)}</p>
          <p className="jlb-num">{d.getDate()}</p>
          <p className="jlb-month">{fmtMonth.format(d)}</p>
          <span className="jlb-orn" aria-hidden="true">
            ❦
          </span>
          <h3 className="jlb-h">Ce jour-là</h3>
          <DayGlance date={date} />
          <h3 className="jlb-h">Ma semaine d’écriture</h3>
          <WeekNotes date={date} />
          {streak > 1 ? null : <p className="jlb-tip">Une phrase chaque soir, et un livre de plus dans ta bibliothèque.</p>}
          <button type="button" className="jlb-corner prev" onClick={() => onDate(addDays(date, -1))} aria-label="Jour précédent">
            <ChevronLeft />
          </button>
        </div>
        <span className="jlb-gutter" aria-hidden="true" />
        <div className="jlb-page right" key={`r${date}`}>
          <JournalNote key={date} date={date} rows={6} />
          <button type="button" className="jlb-corner next" onClick={() => canNext && onDate(addDays(date, 1))} disabled={!canNext} aria-label="Jour suivant">
            <ChevronRight />
          </button>
        </div>
        <span className="jlb-ribbon" aria-hidden="true" />
      </div>
      {/* le pupitre et son nécessaire d'écriture */}
      <svg className="jl-stand" viewBox="0 0 400 162" preserveAspectRatio="xMidYMin meet" aria-hidden="true">
        <defs>
          <linearGradient id="jl-wood" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#9a5f34" />
            <stop offset="1" stopColor="#5e3518" />
          </linearGradient>
          <linearGradient id="jl-wood2" x1="0" x2="1">
            <stop offset="0" stopColor="#5e3518" />
            <stop offset="0.5" stopColor="#8a5329" />
            <stop offset="1" stopColor="#5e3518" />
          </linearGradient>
          <radialGradient id="jl-flame">
            <stop offset="0" stopColor="#fff6c4" />
            <stop offset="0.6" stopColor="#ffb347" />
            <stop offset="1" stopColor="#ff7a2e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path d="M14,0 H386 L376,16 H24 Z" fill="url(#jl-wood)" />
        <rect x="24" y="16" width="352" height="6" fill="#4a2a12" opacity="0.5" />
        <path d="M176,22 H224 L218,128 H182 Z" fill="url(#jl-wood2)" />
        <rect x="168" y="44" width="64" height="8" rx="3" fill="#7a4520" />
        <rect x="170" y="100" width="60" height="7" rx="3" fill="#7a4520" />
        <path d="M120,148 C150,130 250,130 280,148 L286,158 H114 Z" fill="url(#jl-wood)" />
        {/* chandelier et bougie, au pied du pupitre */}
        <g transform="translate(92 0)">
          <circle cx="0" cy="58" r="30" fill="url(#jl-flame)" className="jl-glow" />
          <ellipse cx="0" cy="155" rx="20" ry="5" fill="#a8822e" />
          <path d="M-3,152 L-2,96 H2 L3,152 Z" fill="#c9a24a" />
          <ellipse cx="0" cy="96" rx="13" ry="4" fill="#c9a24a" />
          <rect x="-6" y="68" width="12" height="28" rx="3" fill="#fff4dc" />
          <path d="M0,52 C5,58 5,63 0,67 C-5,63 -5,58 0,52 Z" fill="#ffcf5a" className="jl-flame" />
        </g>
        {/* pile de livres, encrier et plume */}
        <g transform="translate(300 0)">
          <rect x="-30" y="140" width="64" height="16" rx="3" fill="#8e2f3f" />
          <rect x="-26" y="126" width="58" height="14" rx="3" fill="#24447e" />
          <rect x="-22" y="113" width="50" height="13" rx="3" fill="#2f6a46" />
          <path d="M-30,146 H34 M-26,132 H32 M-22,119 H28" stroke="#e8c77a" strokeWidth="1.2" />
          <path d="M-6,113 C-8,103 -3,98 4,98 C11,98 16,103 14,113 Z" fill="#20243e" />
          <rect x="-1" y="93" width="10" height="6" rx="2" fill="#2e3456" />
          <path d="M5,95 C12,74 24,56 40,48 C34,64 22,82 8,97 Z" fill="#f4efe6" stroke="#c9b8a0" strokeWidth="1" className="jl-quill" />
          <path d="M6,96 C16,78 27,62 38,52" stroke="#c9b8a0" strokeWidth="0.8" fill="none" />
        </g>
      </svg>
    </section>
  );
}

/* =================================================================
   La bibliothèque des jours : une étagère par mois, un livre par jour
   ================================================================= */
export function DayLibrary({ date, today, onPick }: { date: DateKey; today: DateKey; onPick: (d: DateKey) => void }) {
  const docs = useDocs();
  const [more, setMore] = useState(0);
  // depuis le premier jour écrit (au moins les 3 derniers mois), du plus récent au plus ancien
  const months = useMemo(() => {
    let first = today;
    for (const k in docs) if (k.startsWith('day-') && docs[k] && (docs[k] as { journal?: string }).journal && k.slice(4) < first) first = k.slice(4);
    const out: string[] = [];
    let m = monthOf(today);
    const stop = monthOf(first) < monthOf(addDays(today, -62)) ? monthOf(first) : monthOf(addDays(today, -62));
    for (let n = 0; n < 120 && m >= stop; n++) {
      out.push(m);
      m = addMonths(m, -1);
    }
    return out;
  }, [docs, today]);
  const shown = months.slice(0, 6 + more * 6);
  const has = (k: DateKey) => !!getDay(docs, k).journal;
  let written = 0;
  for (const k in docs) if (k.startsWith('day-') && (docs[k] as { journal?: string })?.journal) written++;
  const streak = noteStreak(has, today);
  return (
    <section className="dlib" aria-label="Ma bibliothèque">
      <header className="dlib-top">
        <span className="dlib-plaque">
          <Library aria-hidden="true" /> Ma bibliothèque
        </span>
        <span className="dlib-stats">
          <b>{written}</b> livre{written > 1 ? 's' : ''} écrit{written > 1 ? 's' : ''}
          {streak > 1 ? (
            <>
              {' '}
              · <Flame aria-hidden="true" /> {streak} jours d’affilée
            </>
          ) : null}
        </span>
      </header>
      <div className="dlib-case">
        {shown.map((m) => {
          const n = daysInMonth(m);
          const days = Array.from({ length: n }, (_, i) => `${m}-${String(i + 1).padStart(2, '0')}`).filter((k) => k <= today);
          const w = days.filter(has).length;
          return (
            <div key={m} className="dlib-shelf">
              <p className="dlib-label">
                {monthLabel(m)} <small>· {w} écrit{w > 1 ? 's' : ''}</small>
              </p>
              <div className="dlib-row">
                {days.map((k) => {
                  const on = has(k);
                  const day = fromKey(k).getDate();
                  const h = 70 + (hashOf(k + 'h') % 26);
                  return (
                    <button
                      key={k}
                      type="button"
                      className={`dbk${on ? ' on' : ''}${k === date ? ' sel' : ''}${k === today ? ' today' : ''}`}
                      style={{ '--c': on ? bindingOf(k) : undefined, '--h': `${on ? h : h - 14}%` } as CSSProperties}
                      onClick={() => onPick(k)}
                      aria-label={`${day} ${monthLabel(m)}${on ? ' : journée écrite' : ' : pas encore écrite'}`}
                      aria-current={k === date ? 'date' : undefined}
                    >
                      <span className="dbk-n">{day}</span>
                    </button>
                  );
                })}
                <span className="dlib-end" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>
      {months.length > shown.length ? (
        <button type="button" className="btn ghost dlib-more" onClick={() => setMore((x) => x + 1)}>
          <BookOpen /> Voir les étagères plus anciennes
        </button>
      ) : null}
      <p className="dlib-help">
        <Feather aria-hidden="true" /> Chaque livre est un jour : il prend ses couleurs quand tu l’écris. Touche un livre pour l’ouvrir sur le pupitre.
      </p>
    </section>
  );
}
