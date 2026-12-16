// Fond d'écran animé (taches de couleur qui dérivent lentement) et son sélecteur.
import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { getSettings, updateSettings, useDocs } from '../lib/data';
import { BACKDROPS } from '../lib/labels';
import type { Backdrop as BackdropId } from '../lib/types';

type Scene = Exclude<BackdropId, 'heure'>;

/** Ambiance du moment pour le fond « Selon l'heure ». */
export function sceneForHour(h = new Date().getHours()): Scene {
  if (h >= 5 && h < 10) return 'aurore';
  if (h >= 10 && h < 17) return 'lagon';
  if (h >= 17 && h < 21) return 'couchant';
  return 'minuit';
}

export function Backdrop() {
  const s = getSettings(useDocs());
  const [hourScene, setHourScene] = useState(sceneForHour);
  useEffect(() => {
    if (s.backdrop !== 'heure') return;
    const t = window.setInterval(() => setHourScene(sceneForHour()), 5 * 60 * 1000);
    return () => window.clearInterval(t);
  }, [s.backdrop]);
  const scene = s.backdrop === 'heure' ? hourScene : s.backdrop;
  useEffect(() => {
    document.documentElement.dataset.scene = scene;
  }, [scene]);
  return (
    <div className={`backdrop bd-${scene}${s.motion ? '' : ' still'}`} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </div>
  );
}

export function BackdropPicker() {
  const s = getSettings(useDocs());
  return (
    <div className="bd-pick" role="radiogroup" aria-label="Fond d'écran">
      {BACKDROPS.map((b) => {
        const scene = b.value === 'heure' ? sceneForHour() : b.value;
        const on = s.backdrop === b.value;
        return (
          <button type="button" key={b.value} role="radio" aria-checked={on} className={on ? 'on' : ''} onClick={() => updateSettings({ backdrop: b.value })}>
            <span className={`bd-swatch sw-${scene}${b.value === 'heure' ? ' sw-clock' : ''}`} aria-hidden="true">
              {on ? <Check strokeWidth={3} /> : null}
            </span>
            <b>{b.label}</b>
            <small>{b.text}</small>
          </button>
        );
      })}
    </div>
  );
}

export function MotionToggle() {
  const s = getSettings(useDocs());
  return (
    <label className="switch-line">
      <span>
        <b>Fond animé</b>
        <small>Les couleurs ondulent doucement</small>
      </span>
      <input type="checkbox" role="switch" className="switch" checked={s.motion} onChange={(e) => updateSettings({ motion: e.target.checked })} />
    </label>
  );
}
