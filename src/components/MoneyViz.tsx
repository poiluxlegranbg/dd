// Argent, en images : la tirelire (taux d'épargne), les dépenses fixes et variables,
// et la comparaison avec le mois précédent.
import { useEffect, useId, useState, type CSSProperties } from 'react';
import { ArrowDownRight, ArrowUpRight, Equal, Lock, Shuffle } from 'lucide-react';
import type { monthCompare, monthStats } from '../lib/data';
import { monthLabel } from '../lib/date';
import { money } from '../lib/format';

type Stats = ReturnType<typeof monthStats>;
type Compare = ReturnType<typeof monthCompare>;

const PIG = 'M12 34C12 23 22 16 34 16C44 16 51 21 54 28L58 28C59.5 28 60 29 60 30.5V36C60 37.5 59.5 38.5 58 38.5H55C53.5 43 50 46.5 46 48.5V54C46 55.5 45 56 43.5 56H40C38.5 56 38 55 38 53.5V51C35 51.6 31 51.6 28 51V53.5C28 55 27.5 56 26 56H22.5C21 56 20 55.5 20 54V48C15 45 12 40 12 34Z';
const WAVE = 'M0 0Q8 -3 16 0T32 0T48 0T64 0T80 0T96 0V80H0Z';
const TOP = 16;
const BOTTOM = 56;

/** Tirelire qui se remplit jusqu'à l'objectif d'épargne. */
export function PiggyGauge({ rate, goal, size = 110, label }: { rate: number | null; goal: number; size?: number; label: string }) {
  const id = 'pg' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const fill = rate === null ? 0 : Math.max(0, Math.min(1, rate / Math.max(0.01, goal)));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(r);
  }, []);
  const shown = ready ? fill : 0;
  const level = shown > 0 ? BOTTOM - shown * (BOTTOM - TOP + 3) : BOTTOM + 5;
  const neg = rate !== null && rate < 0;
  return (
    <svg className={`pig${fill >= 1 ? ' full' : ''}${neg ? ' neg' : ''}`} viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={label}>
      <defs>
        <clipPath id={`${id}-c`}>
          <path d={PIG} />
        </clipPath>
        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1="-2" x2="0" y2="40">
          <stop offset="0" className="pg-hi" />
          <stop offset="1" className="pg-lo" />
        </linearGradient>
        <radialGradient id={`${id}-gl`} cx="0.35" cy="0.25" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.6" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      {rate !== null && rate > 0 ? (
        <g className="pg-coin" aria-hidden="true">
          <circle cx="33" cy="6" r="4.2" />
          <path d="M31.6 6H34.4" />
        </g>
      ) : null}
      <path d="M38 18.5L41.5 9.5L46.5 20Z" className="pg-ear" />
      <path d="M12.5 31C8.5 30.5 7 27 9.5 25.8C11.5 25 12.2 27.6 10.3 28.6" className="pg-tail" />
      <path d={PIG} className="pg-glass" />
      <g clipPath={`url(#${id}-c)`}>
        <g className="pg-level" style={{ transform: `translateY(${level}px)` }}>
          <path d={WAVE} className="pg-wave back" fill={`url(#${id}-g)`} />
          <path d={WAVE} className="pg-wave front" fill={`url(#${id}-g)`} />
        </g>
        <path d={PIG} fill={`url(#${id}-gl)`} />
      </g>
      <path d={PIG} className="pg-rim" />
      <rect x="27" y="18.6" width="11" height="2.4" rx="1.2" className="pg-slot" />
      <circle cx="48.5" cy="27.5" r="1.7" className="pg-eye" />
      <circle cx="57.6" cy="31.6" r="0.9" className="pg-eye" />
      <circle cx="57.6" cy="35.2" r="0.9" className="pg-eye" />
      {fill >= 1 ? (
        <g className="pg-star" aria-hidden="true">
          <path d="M10 10L11.2 13.2L14.5 14.4L11.2 15.6L10 18.8L8.8 15.6L5.5 14.4L8.8 13.2Z" />
        </g>
      ) : null}
    </svg>
  );
}

/** Carte « épargne du mois » : tirelire + taux + objectif. */
export function SavingsRate({ st, goalPct, currency, size = 112 }: { st: Stats; goalPct: number; currency: string; size?: number }) {
  const m = (v: number) => money(v, currency, false);
  const pct = st.rate === null ? null : Math.round(st.rate * 100);
  const label =
    pct === null ? "Taux d'épargne : pas encore de revenus ce mois-ci" : `Taux d'épargne : ${pct} % de tes revenus mis de côté, objectif ${goalPct} %`;
  return (
    <div className="savings">
      <PiggyGauge rate={st.rate} goal={goalPct / 100} size={size} label={label} />
      <div className="sv-text">
        <span className="label">Taux d'épargne</span>
        {pct === null ? (
          <>
            <b className="big">–</b>
            <span className="muted small">Ajoute tes revenus du mois pour le calculer.</span>
          </>
        ) : (
          <>
            <b className={`big${pct < 0 ? ' neg' : ''}`}>{pct} %</b>
            <span className="muted small">
              {pct >= 0 ? `${m(st.balance)} mis de côté sur ${m(st.income)} gagnés` : `${m(-st.balance)} dépensés de plus que gagnés`}
            </span>
            <span className={`sv-goal${pct >= goalPct ? ' ok' : ''}`}>{pct >= goalPct ? `Objectif ${goalPct} % atteint` : `Objectif ${goalPct} % · encore ${m(Math.max(0, (goalPct / 100) * st.income - st.balance))}`}</span>
            {st.savings > 0 ? <span className="muted small">dont {m(st.savings)} virés sur l'épargne</span> : null}
          </>
        )}
      </div>
    </div>
  );
}

/** Dépenses fixes et variables : barre partagée, deux tuiles et le reste à vivre. */
export function FixedSplit({ st, currency }: { st: Stats; currency: string }) {
  const m = (v: number) => money(v, currency, false);
  const total = st.fixed + st.variable;
  if (!total) return <p className="muted small">Aucune dépense ce mois-ci.</p>;
  const fp = Math.round((st.fixed / total) * 100);
  const afterFixed = st.income - st.fixed;
  return (
    <div className="fixsplit">
      <div className="fx-bar" role="img" aria-label={`Dépenses fixes ${m(st.fixed)} (${fp} %), variables ${m(st.variable)} (${100 - fp} %)`}>
        <span className="fx-f" style={{ width: `${fp}%` }}>
          {fp >= 18 ? `${fp} %` : ''}
        </span>
        <span className="fx-v" style={{ width: `${100 - fp}%` }}>
          {100 - fp >= 18 ? `${100 - fp} %` : ''}
        </span>
      </div>
      <div className="fx-tiles">
        <div className="fx-tile f">
          <span className="fx-ico" aria-hidden="true">
            <Lock />
          </span>
          <span className="label">Fixes</span>
          <b>{m(st.fixed)}</b>
          <ul className="fx-items">
            {st.fixedItems.slice(0, 4).map((t) => (
              <li key={t.id}>
                <span>{t.label}</span>
                <span>{m(t.amount)}</span>
              </li>
            ))}
            {st.fixedItems.length > 4 ? <li className="muted">+ {st.fixedItems.length - 4} autres</li> : null}
          </ul>
        </div>
        <div className="fx-tile v">
          <span className="fx-ico" aria-hidden="true">
            <Shuffle />
          </span>
          <span className="label">Variables</span>
          <b>{m(st.variable)}</b>
          <ul className="fx-items">
            {st.varCats.slice(0, 4).map(([c, v]) => (
              <li key={c}>
                <span>{c}</span>
                <span>{m(v)}</span>
              </li>
            ))}
            {st.varCats.length > 4 ? <li className="muted">+ {st.varCats.length - 4} autres</li> : null}
          </ul>
        </div>
      </div>
      {st.income > 0 ? (
        <p className="fx-after">
          Après les charges fixes, il te reste <b>{m(afterFixed)}</b> ({Math.round((afterFixed / st.income) * 100)} % de tes revenus) pour le quotidien et l'épargne.
        </p>
      ) : null}
    </div>
  );
}

function Delta({ d, currency }: { d: number; currency: string }) {
  const m = (v: number) => money(v, currency, false);
  if (Math.abs(d) < 0.5) {
    return (
      <span className="dl same">
        <Equal aria-hidden="true" />
        <span className="sr">identique</span>
      </span>
    );
  }
  return (
    <span className={d > 0 ? 'dl up' : 'dl down'}>
      {d > 0 ? <ArrowUpRight aria-hidden="true" /> : <ArrowDownRight aria-hidden="true" />}
      {d > 0 ? '+' : '−'}
      {m(Math.abs(d))}
    </span>
  );
}

/** Comparaison avec le mois précédent, catégorie par catégorie. */
export function MonthCompare({ cmp, currency, max = 7 }: { cmp: Compare; currency: string; max?: number }) {
  const m = (v: number) => money(v, currency, false);
  const prevName = monthLabel(cmp.prevMonth).replace(/ \d{4}$/, '').toLowerCase();
  const when = cmp.partial ? `au ${Number(cmp.cut!.slice(8))} ${prevName}` : `en ${prevName}`;
  const d = cmp.cur.expense - cmp.prev.expense;
  const rows = cmp.rows.slice(0, max);
  const top = Math.max(1, ...rows.map((r) => Math.max(r.cur, r.prev)));
  if (!cmp.cur.expense && !cmp.prev.expense) return <p className="muted small">Pas encore de dépenses à comparer.</p>;
  return (
    <div className="cmp">
      <div className={`cmp-head${d > 0.5 ? ' up' : d < -0.5 ? ' down' : ''}`}>
        <span className="cmp-ico" aria-hidden="true">
          {d > 0.5 ? <ArrowUpRight /> : d < -0.5 ? <ArrowDownRight /> : <Equal />}
        </span>
        <p>
          {Math.abs(d) < 0.5 ? (
            <>Autant de dépenses qu'{when}.</>
          ) : (
            <>
              <b>
                {m(Math.abs(d))} {d > 0 ? 'de plus' : 'de moins'}
              </b>{' '}
              qu'{when}
              {cmp.prev.expense ? ` (${d > 0 ? '+' : '−'}${Math.round((Math.abs(d) / cmp.prev.expense) * 100)} %)` : ''}.
            </>
          )}
          <span className="muted small">
            {' '}
            {m(cmp.cur.expense)} ce mois-ci contre {m(cmp.prev.expense)}
            {cmp.partial ? ' à la même date' : ''}.
          </span>
        </p>
      </div>
      <ul className="cmp-rows">
        {rows.map((r, i) => (
          <li key={r.cat} style={{ '--i': i } as CSSProperties}>
            <span className="cmp-cat">{r.cat}</span>
            <span className="cmp-bars" aria-hidden="true">
              <span className="cb prev" style={{ width: `${(r.prev / top) * 100}%` }} />
              <span className="cb cur" style={{ width: `${(r.cur / top) * 100}%` }} />
            </span>
            <span className="cmp-val">
              <b>{m(r.cur)}</b>
              <span className="sr"> contre {m(r.prev)}</span>
            </span>
            <Delta d={r.cur - r.prev} currency={currency} />
          </li>
        ))}
      </ul>
      <p className="cmp-legend muted small" aria-hidden="true">
        <i className="cur" /> ce mois-ci <i className="prev" /> {cmp.partial ? `${prevName}, même date` : prevName}
      </p>
    </div>
  );
}
