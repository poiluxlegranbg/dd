import { useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUp, Check, EyeOff, Eye, Palette, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../app-context';
import { DayWheel } from '../components/DayWheel';
import { DateNav } from '../components/PageHead';
import { Chip, Sheet } from '../components/ui';
import { BackdropPicker, MotionToggle } from '../components/Backdrop';
import { daySegments, getSettings, updateSettings, useDocs } from '../lib/data';
import { MODULES } from '../lib/modules';
import type { WidgetPref } from '../lib/types';
import { WIDGETS } from '../widgets/Widgets';

function greeting(name: string) {
  const h = new Date().getHours();
  const base = h < 5 ? 'Bonne nuit' : h < 18 ? 'Bonjour' : 'Bonsoir';
  return name ? `${base}, ${name}` : base;
}

export function Dashboard() {
  const { date, go, openSheet } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const { segments, score } = daySegments(docs, date);
  const [editing, setEditing] = useState(false);

  const visible = s.widgets.filter((w) => w.visible);
  const hidden = s.widgets.filter((w) => !w.visible);
  const save = (list: WidgetPref[]) => updateSettings({ widgets: list });
  const move = (i: number, d: -1 | 1) => {
    const list = [...s.widgets];
    const from = list.indexOf(visible[i]);
    const to = list.indexOf(visible[i + d]);
    if (from < 0 || to < 0) return;
    [list[from], list[to]] = [list[to], list[from]];
    save(list);
  };
  const setVisible = (id: string, v: boolean) => save(s.widgets.map((w) => (w.id === id ? { ...w, visible: v } : w)));

  const weakest = segments.filter((x) => x.counted).sort((a, b) => a.ratio - b.ratio)[0];

  return (
    <div className="dash">
      <section className="hero" aria-label="Résumé du jour">
        <button
          type="button"
          className="icon-btn hero-bd"
          aria-label="Changer le fond d'écran"
          title="Fond d'écran"
          onClick={() =>
            openSheet((c) => (
              <Sheet title="Fond d'écran" onClose={c}>
                <div className="form">
                  <BackdropPicker />
                  <MotionToggle />
                </div>
              </Sheet>
            ))
          }
        >
          <Palette />
        </button>
        <div className="hero-text">
          <h1>{greeting(s.name)}</h1>
          <DateNav />
          <ul className="hero-list">
            {segments.map((seg) => {
              const m = MODULES[seg.id];
              return (
                <li key={seg.id} style={{ '--mc': m.color } as CSSProperties}>
                  <button type="button" onClick={() => go(m.route)}>
                    <Chip icon={m.icon} color={m.color} size="sm" />
                    <span className="hl-name">{m.label}</span>
                    <span className="hl-detail">{seg.detail}</span>
                    {seg.ratio >= 1 ? <Check className="hl-ok" aria-label="objectif atteint" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {weakest && weakest.ratio < 1 ? (
            <p className="hero-tip">
              Prochain petit pas : <b>{MODULES[weakest.id].label.toLowerCase()}</b>.
            </p>
          ) : (
            <p className="hero-tip">Journée complète. Belle régularité !</p>
          )}
        </div>
        <div className="hero-wheel">
          <DayWheel segments={segments} score={score} onPick={go} />
        </div>
      </section>

      <div className="section-head">
        <h2>Mes widgets</h2>
        <button type="button" className={editing ? 'btn primary' : 'btn ghost'} onClick={() => setEditing(!editing)} aria-pressed={editing}>
          {editing ? <Check /> : <SlidersHorizontal />} {editing ? 'Terminé' : 'Personnaliser'}
        </button>
      </div>

      <div className={editing ? 'grid editing' : 'grid'}>
        {visible.map((w, i) => {
          const W = WIDGETS[w.id];
          return (
            <div className={`grid-item gi-${w.id}`} key={w.id} style={{ '--i': i } as CSSProperties}>
              {editing ? (
                <div className="edit-bar">
                  <span>{MODULES[w.id].label}</span>
                  <button type="button" className="icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Monter ${MODULES[w.id].label}`}>
                    <ArrowUp />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => move(i, 1)} disabled={i === visible.length - 1} aria-label={`Descendre ${MODULES[w.id].label}`}>
                    <ArrowDown />
                  </button>
                  <button type="button" className="icon-btn" onClick={() => setVisible(w.id, false)} aria-label={`Masquer ${MODULES[w.id].label}`}>
                    <EyeOff />
                  </button>
                </div>
              ) : null}
              <W />
            </div>
          );
        })}
      </div>

      {editing && hidden.length ? (
        <div className="card hidden-list">
          <h3>Widgets masqués</h3>
          <ul>
            {hidden.map((w) => (
              <li key={w.id}>
                <Chip icon={MODULES[w.id].icon} color={MODULES[w.id].color} size="sm" />
                <span>{MODULES[w.id].label}</span>
                <button type="button" className="btn soft small" onClick={() => setVisible(w.id, true)}>
                  <Eye /> Afficher
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
