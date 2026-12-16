// Focus du mois : ce que j'ai gagné et comment je le dépense (barre empilée + légende).
import { useId, useState, type CSSProperties } from 'react';
import { PiggyBank, TriangleAlert } from 'lucide-react';
import { useLive, useTween } from './Fun';
import { money } from '../lib/format';
import { catColor, catIcon } from '../lib/icons';
import type { Transaction } from '../lib/types';
import { SAVINGS_CAT } from '../lib/labels';


export function spendParts(list: Transaction[], top = 4) {
  let income = 0;
  let expense = 0;
  const byCat = new Map<string, number>();
  for (const t of list) {
    if (t.kind === 'income') income += t.amount;
    else if (t.category !== SAVINGS_CAT) {
      expense += t.amount;
      byCat.set(t.category, (byCat.get(t.category) || 0) + t.amount);
    }
  }
  const sorted = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
  const parts = sorted.slice(0, top).map(([label, value]) => ({ label, value, color: catColor(label) }));
  const rest = sorted.slice(top).reduce((a, [, v]) => a + v, 0);
  if (rest > 0) parts.push({ label: 'Autres', value: rest, color: 'var(--c-other)' });
  return { income, expense, parts, left: income - expense };
}

export function SpendBreakdown({ list, currency, legend = true }: { list: Transaction[]; currency: string; legend?: boolean }) {
  const { income, expense, parts, left } = spendParts(list);
  const base = Math.max(income, expense, 1);
  const m = (v: number) => money(v, currency, false);
  if (!income && !expense) return <p className="muted small">Aucune opération ce mois-ci.</p>;
  const savedPct = income > 0 ? Math.round((left / income) * 100) : 0;
  return (
    <div className="spend">
      <div className="spend-bar" role="img" aria-label={`Dépensé ${m(expense)} sur ${m(income)} gagnés : ${parts.map((p) => `${p.label} ${m(p.value)}`).join(', ')}${left > 0 ? `, reste ${m(left)}` : ''}`}>
        {parts.map((p) => (
          <span key={p.label} style={{ width: `${(p.value / base) * 100}%`, '--sc': p.color } as CSSProperties} title={`${p.label} · ${m(p.value)}`} />
        ))}
        {left > 0 ? <span className="spend-left" style={{ width: `${(left / base) * 100}%` }} title={`Reste · ${m(left)}`} /> : null}
      </div>
      {legend ? (
        <ul className="spend-legend">
          {parts.map((p) => (
            <li key={p.label}>
              <i style={{ background: p.color }} aria-hidden="true" />
              <span>{p.label}</span>
              <b>{m(p.value)}</b>
            </li>
          ))}
          <li className={left >= 0 ? 'keep' : 'over'}>
            <i aria-hidden="true" />
            <span>{left >= 0 ? `Reste${income ? ` · ${savedPct} %` : ''}` : 'Dépassement'}</span>
            <b>{m(Math.abs(left))}</b>
          </li>
        </ul>
      ) : null}
    </div>
  );
}

/** Donut du mois : chaque catégorie de dépense est une part de ce qui a été gagné, le reste est rayé.
 *  Un appui sur une part (ou sur la légende) l'affiche au centre. */
export function SpendDonut({ list, currency, size = 136 }: { list: Transaction[]; currency: string; size?: number }) {
  const { income, expense, parts, left } = spendParts(list, 5);
  const [sel, setSel] = useState<string | null>(null);
  const live = useLive();
  const pid = useId().replace(/:/g, '');
  const m = (v: number) => money(v, currency, false);
  const spent = useTween(live ? expense : 0, 900);
  if (!income && !expense) return <p className="muted small">Aucune opération ce mois-ci.</p>;
  const base = Math.max(income, expense, 1);
  const stroke = 17;
  const r = (size - stroke) / 2 - 4;
  const C = 2 * Math.PI * r;
  const gap = parts.length + (left > 0 ? 1 : 0) > 1 ? 2.5 : 0;
  const segs = [...parts.map((p) => ({ ...p, keep: false })), ...(left > 0 ? [{ label: 'Reste', value: left, color: 'var(--c-money)', keep: true }] : [])];
  let acc = 0;
  const arcs = segs.map((p, i) => {
    const len = (p.value / base) * C;
    const a = { ...p, i, len: Math.max(0, len - gap), off: acc };
    acc += len;
    return a;
  });
  const cur = sel ? segs.find((p) => p.label === sel) : null;
  const toggle = (label: string) => setSel((s) => (s === label ? null : label));
  const pctOf = (v: number) => (income > 0 ? `${Math.round((v / income) * 100)} % de tes revenus` : '');
  const CurIcon = cur ? (cur.keep ? PiggyBank : catIcon(cur.label)) : null;
  return (
    <div className={`donut-wrap${sel ? ' has-sel' : ''}`}>
      <div className="donut">
        <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Dépensé ${m(expense)} sur ${m(income)} gagnés : ${parts.map((p) => `${p.label} ${m(p.value)}`).join(', ')}${left > 0 ? `, reste ${m(left)}` : ''}`}>
          <defs>
            <pattern id={pid} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="7" height="7" className="dn-keep-bg" />
              <rect width="3.2" height="7" className="dn-keep-st" />
            </pattern>
          </defs>
          <circle className="dn-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} />
          <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
            {arcs.map((a) => (
              <circle
                key={a.label}
                className={`dn-seg${sel === a.label ? ' on' : ''}`}
                cx={size / 2}
                cy={size / 2}
                r={r}
                strokeWidth={stroke}
                stroke={a.keep ? `url(#${pid})` : a.color}
                strokeDasharray={`${live ? a.len : 0} ${C}`}
                strokeDashoffset={-a.off}
                style={{ '--i': a.i } as CSSProperties}
                onClick={() => toggle(a.label)}
              >
                <title>{`${a.label} · ${m(a.value)}`}</title>
              </circle>
            ))}
          </g>
        </svg>
        <div className="dn-center" key={sel || 'all'} aria-live="polite">
          {cur && CurIcon ? (
            <>
              <span className="dn-ico" style={{ '--sc': cur.color } as CSSProperties}>
                <CurIcon aria-hidden="true" />
              </span>
              <b>{m(cur.value)}</b>
              <small>{cur.label}</small>
            </>
          ) : (
            <>
              <small>dépensé</small>
              <b className={left < 0 ? 'over' : ''}>{m(Math.round(spent))}</b>
              <small>sur {m(income)}</small>
            </>
          )}
        </div>
      </div>
      <ul className="dn-legend">
        {segs.map((p, i) => {
          const Icon = p.keep ? PiggyBank : catIcon(p.label);
          return (
            <li key={p.label} className={p.keep ? 'keep' : ''} style={{ '--sc': p.color, '--i': i } as CSSProperties}>
              <button type="button" aria-pressed={sel === p.label} onClick={() => toggle(p.label)}>
                <span className="dn-ico" aria-hidden="true">
                  <Icon />
                </span>
                <span>{p.keep ? 'Reste' : p.label}</span>
                <b>{m(p.value)}</b>
              </button>
            </li>
          );
        })}
        {left < 0 ? (
          <li className="over" style={{ '--sc': 'var(--bad)', '--i': segs.length } as CSSProperties}>
            <span className="dn-row">
              <span className="dn-ico" aria-hidden="true">
                <TriangleAlert />
              </span>
              <span>Dépassement</span>
              <b>{m(-left)}</b>
            </span>
          </li>
        ) : null}
      </ul>
      {cur ? <p className="dn-note">{cur.keep ? 'Gardé ce mois-ci, pas encore dépensé.' : pctOf(cur.value)}</p> : null}
    </div>
  );
}
