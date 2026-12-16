// Petits effets partagés : nombres qui défilent, entrée animée, confettis.
import { useEffect, useRef, useState, type CSSProperties } from 'react';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Nombre qui défile jusqu'à sa nouvelle valeur. */
export function useTween(value: number, ms = 500) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    if (a === value || reduced()) {
      from.current = value;
      setShown(value);
      return;
    }
    let raf = 0;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms);
      const v = a + (value - a) * (1 - Math.pow(1 - k, 3));
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return shown;
}

/** Devient vrai juste après le premier affichage : les jauges partent de zéro puis glissent à leur valeur. */
export function useLive() {
  const [live, setLive] = useState(false);
  useEffect(() => {
    let r2 = 0;
    const r1 = requestAnimationFrame(() => {
      r2 = requestAnimationFrame(() => setLive(true));
    });
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, []);
  return live;
}

const CF_COLORS = ['var(--c-goals)', 'var(--c-habits)', 'var(--c-water)', 'var(--c-money)', 'var(--c-sport)', 'var(--c-sleep)'];

/** Petite explosion de confettis autour du centre de l'élément parent (décoratif). */
export function Confetti({ n = 18, colors = CF_COLORS, spread = 1 }: { n?: number; colors?: string[]; spread?: number }) {
  return (
    <span className="confetti" aria-hidden="true">
      {Array.from({ length: n }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--a': `${(i / n) * 360 + (i % 3) * 11}deg`,
              '--d': `${(34 + ((i * 37) % 34)) * spread}px`,
              '--c': colors[i % colors.length],
              '--r': `${(i * 97) % 360}deg`,
              '--t': `${(i % 4) * 35}ms`,
            } as CSSProperties
          }
        />
      ))}
    </span>
  );
}
