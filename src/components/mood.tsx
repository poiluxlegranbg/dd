import { Angry, Frown, Laugh, Meh, Smile, type LucideIcon } from 'lucide-react';
import { MOODS } from '../lib/labels';

export const MOOD_ICONS: Record<number, LucideIcon> = { 1: Angry, 2: Frown, 3: Meh, 4: Smile, 5: Laugh };

export function MoodPicker({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  return (
    <div className="moods" role="radiogroup" aria-label="Humeur du jour">
      {MOODS.map((m) => {
        const Icon = MOOD_ICONS[m.value];
        const on = value === m.value;
        return (
          <button
            type="button"
            key={m.value}
            role="radio"
            aria-checked={on}
            className={on ? `mood on m${m.value}` : `mood m${m.value}`}
            onClick={() => onChange(on ? undefined : m.value)}
          >
            <Icon aria-hidden="true" />
            <span>{m.label}</span>
          </button>
        );
      })}
    </div>
  );
}
