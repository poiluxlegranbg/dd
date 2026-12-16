const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });

export const num = (n: number) => nf.format(n);
export const int = (n: number) => nf0.format(n);
export const pct = (ratio: number) => `${Math.round(ratio * 100)} %`;

const moneyCache = new Map<string, Intl.NumberFormat>();
export function money(n: number, currency = 'EUR', decimals = true): string {
  const k = currency + decimals;
  let f = moneyCache.get(k);
  if (!f) {
    try {
      f = new Intl.NumberFormat('fr-FR', {
        style: 'currency',
        currency,
        maximumFractionDigits: decimals ? 2 : 0,
        minimumFractionDigits: decimals ? 2 : 0,
      });
    } catch {
      f = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
    }
    moneyCache.set(k, f);
  }
  return f.format(n);
}

/** 12 500 → « 12,5 k€ » : pour les axes de graphique. */
export function compactMoney(n: number, currency = 'EUR'): string {
  try {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }).format(n);
  } catch {
    return money(n, currency, false);
  }
}

export function liters(ml: number): string {
  return `${nf.format(Math.round(ml / 100) / 10)} L`;
}

/** 7,5 → « 7 h 30 » */
export function hours(h: number): string {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return mm ? `${hh} h ${String(mm).padStart(2, '0')}` : `${hh} h`;
}

export function minutes(m: number): string {
  if (m < 60) return `${Math.round(m)} min`;
  return hours(m / 60);
}

export const clamp01 = (x: number) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

export function plural(n: number, one: string, many: string): string {
  return `${int(n)} ${Math.abs(n) >= 2 ? many : one}`;
}

/** Lit un nombre saisi en français (virgule acceptée). */
export function parseNum(s: string): number {
  const n = parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}
