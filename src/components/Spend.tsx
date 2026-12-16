// Focus du mois : ce que j'ai gagné et comment je le dépense (barre empilée + légende).
import type { CSSProperties } from 'react';
import { money } from '../lib/format';
import type { Transaction } from '../lib/types';
import { SAVINGS_CAT } from '../lib/labels';

// ordre de couleurs validé pour le daltonisme (voisins bien distincts)
const CAT_COLORS = ['var(--c-water)', 'var(--c-sport)', 'var(--c-sleep)', 'var(--c-habits)'];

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
  const parts = sorted.slice(0, top).map(([label, value], i) => ({ label, value, color: CAT_COLORS[i] }));
  const rest = sorted.slice(top).reduce((a, [, v]) => a + v, 0);
  if (rest > 0) parts.push({ label: 'Autres', value: rest, color: 'var(--c-journal)' });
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
