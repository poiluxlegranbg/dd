import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Download, Eye, EyeOff, Sparkles, Trash2, Upload } from 'lucide-react';
import { useApp } from '../app-context';
import { PageHead } from '../components/PageHead';
import { BackdropPicker, MotionToggle } from '../components/Backdrop';
import { Chip, Field, Segmented } from '../components/ui';
import { getSettings, updateSettings, useDocs, useSync } from '../lib/data';
import { buildDemo } from '../lib/demo';
import { todayKey } from '../lib/date';
import { parseNum } from '../lib/format';
import { MODULES } from '../lib/modules';
import { MEAL_TYPES } from '../lib/labels';
import { store } from '../lib/store';
import type { Settings, Theme } from '../lib/types';

function NumField({ label, value, onSave, unit, hint, step = 1 }: { label: string; value: number; onSave: (n: number) => void; unit?: string; hint?: string; step?: number }) {
  const [v, setV] = useState(String(value).replace('.', ','));
  useEffect(() => setV(String(value).replace('.', ',')), [value]);
  return (
    <Field label={unit ? `${label} (${unit})` : label} hint={hint}>
      {(id) => (
        <input
          id={id}
          inputMode="decimal"
          value={v}
          step={step}
          onChange={(e) => setV(e.target.value)}
          onBlur={() => {
            const n = parseNum(v);
            if (Number.isFinite(n) && n >= 0) onSave(n);
            else setV(String(value).replace('.', ','));
          }}
        />
      )}
    </Field>
  );
}

const MG_COLS = [
  { key: 'kcal', label: 'kcal' },
  { key: 'protein', label: 'Prot. (g)' },
  { key: 'carbs', label: 'Gluc. (g)' },
  { key: 'fat', label: 'Lip. (g)' },
] as const;

function MealCell({ value, label, onSave }: { value: number; label: string; onSave: (n: number) => void }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return (
    <input
      aria-label={label}
      inputMode="numeric"
      value={v}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => {
        const n = Math.round(parseNum(v));
        if (Number.isFinite(n) && n >= 0) onSave(n);
        else setV(String(value));
      }}
    />
  );
}

/** Repères par repas : calories et macros de chaque repas de la journée. */
function MealGoals({ s, set }: { s: Settings; set: (p: Partial<Settings>) => void }) {
  const sum = (k: (typeof MG_COLS)[number]['key']) => MEAL_TYPES.reduce((a, mt) => a + s.mealGoals[mt.value][k], 0);
  return (
    <div className="meal-goals">
      <h4 className="mg-title">Par repas</h4>
      <div className="mg-grid" role="table" aria-label="Repères par repas">
        <div role="row" className="mg-row head">
          <span role="columnheader">Repas</span>
          {MG_COLS.map((c) => (
            <span role="columnheader" key={c.key}>
              {c.label}
            </span>
          ))}
        </div>
        {MEAL_TYPES.map((mt) => (
          <div role="row" className="mg-row" key={mt.value}>
            <span role="rowheader">{mt.label}</span>
            {MG_COLS.map((c) => (
              <span role="cell" key={c.key}>
                <MealCell
                  value={s.mealGoals[mt.value][c.key]}
                  label={`${mt.label}, ${c.label}`}
                  onSave={(n) => set({ mealGoals: { ...s.mealGoals, [mt.value]: { ...s.mealGoals[mt.value], [c.key]: n } } })}
                />
              </span>
            ))}
          </div>
        ))}
        <div role="row" className="mg-row total">
          <span role="rowheader">Total</span>
          {MG_COLS.map((c) => (
            <span role="cell" key={c.key}>
              {sum(c.key).toLocaleString('fr-FR')}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const SYNC_TEXT: Record<string, string> = {
  local: 'Tes données sont enregistrées dans ce navigateur, sur cet appareil.',
  connecting: 'Connexion à ton espace Claude…',
  synced: 'Synchronisé avec ton espace Claude : retrouve tes données sur tous tes appareils.',
  saving: 'Enregistrement en cours…',
  offline: "Ton espace Claude ne répond pas pour l'instant ; tes saisies restent sur cet appareil.",
  error: "La synchronisation a échoué ; tes saisies restent sur cet appareil.",
};

export function SettingsPage() {
  const { toast, confirm, undoable } = useApp();
  const docs = useDocs();
  const sync = useSync();
  const s = getSettings(docs);
  const set = (patch: Partial<Settings>) => {
    updateSettings(patch);
    toast('Réglage enregistré');
  };
  const [importText, setImportText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const json = () => JSON.stringify({ app: 'equilibre', version: 1, exportedAt: new Date().toISOString(), data: store.exportAll() }, null, 1);
  const download = () => {
    try {
      const blob = new Blob([json()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `equilibre-${todayKey()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch {
      toast('Téléchargement impossible ici : utilise « Copier ».');
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json());
      toast('Sauvegarde copiée dans le presse-papiers');
    } catch {
      setImportText(json());
      toast('Copie automatique refusée : le texte est dans le champ ci-dessous.');
    }
  };
  const doImport = async (text: string) => {
    try {
      const parsed = JSON.parse(text);
      const data = parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('format');
      const keys = Object.keys(data).filter((k) => /^(settings|habits|goals|projects|program|mealLibrary|day-\d{4}-\d{2}-\d{2}|money-\d{4}-\d{2})$/.test(k));
      if (!keys.length) throw new Error('vide');
      const ok = await confirm({ title: 'Importer cette sauvegarde ?', text: `${keys.length} éléments seront importés et remplaceront tes données actuelles.`, ok: 'Importer', danger: true });
      if (!ok) return;
      const clean: Record<string, unknown> = {};
      for (const k of keys) clean[k] = data[k];
      const before = store.exportAll();
      store.replaceAll(clean);
      setImportText('');
      toast('Sauvegarde importée', () => store.replaceAll(before));
    } catch {
      toast("Ce texte n'est pas une sauvegarde Équilibre valide.");
    }
  };
  const loadDemo = async () => {
    const ok = await confirm({ title: 'Charger des données d’exemple ?', text: '5 semaines de données fictives remplaceront tes données actuelles. Tu pourras annuler juste après, ou tout effacer plus tard.', ok: 'Charger l’exemple', danger: true });
    if (!ok) return;
    const before = store.exportAll();
    store.replaceAll(buildDemo(todayKey()));
    toast('Exemple chargé', () => store.replaceAll(before));
  };
  const wipe = async () => {
    const ok = await confirm({ title: 'Tout effacer ?', text: 'Toutes tes habitudes, saisies, objectifs, opérations et projets seront supprimés.', ok: 'Tout effacer', danger: true });
    if (!ok) return;
    const before = store.exportAll();
    store.replaceAll({});
    toast('Données effacées', () => store.replaceAll(before));
  };
  const moveW = (i: number, d: number) => {
    const list = [...s.widgets];
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    undoable(['settings'], 'Ordre des widgets modifié', () => updateSettings({ widgets: list }));
  };

  return (
    <div className="page">
      <PageHead title="Réglages" sub="Tes objectifs, l'apparence et tes données." />

      <section className="card">
        <h2 className="card-title">Apparence</h2>
        <div className="field">
          <span className="label">Fond d'écran</span>
          <BackdropPicker />
        </div>
        <div className="appearance-row">
          <div className="field">
            <span className="label">Thème</span>
            <Segmented<Theme>
              label="Thème"
              value={s.theme}
              onChange={(theme) => set({ theme })}
              options={[
                { value: 'auto', label: 'Automatique' },
                { value: 'light', label: 'Clair' },
                { value: 'dark', label: 'Sombre' },
              ]}
            />
          </div>
          <MotionToggle />
        </div>
      </section>

      <div className="cols">
        <section className="card">
          <h2 className="card-title">Toi</h2>
          <Field label="Prénom" hint="Pour personnaliser l'accueil (facultatif)">
            {(id) => <input id={id} key={s.name} defaultValue={s.name} placeholder="Ton prénom" onBlur={(e) => e.target.value.trim() !== s.name && set({ name: e.target.value.trim() })} />}
          </Field>
          <Field label="Devise">
            {(id) => (
              <select id={id} value={s.currency} onChange={(e) => set({ currency: e.target.value })}>
                {['EUR', 'CHF', 'CAD', 'USD', 'GBP', 'XOF', 'MAD', 'TND', 'DZD'].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            )}
          </Field>
          <div className="row2">
            <NumField label="Budget mensuel" unit={s.currency} value={s.monthlyBudget} onSave={(n) => set({ monthlyBudget: Math.round(n) })} />
            <NumField label="Épargne visée" unit="%" value={s.savingsGoal} hint="Part de tes revenus à mettre de côté" onSave={(n) => set({ savingsGoal: Math.min(90, Math.max(1, Math.round(n))) })} />
          </div>
          <div className="row2">
            <NumField label="Capital de départ" unit={s.currency} value={s.capitalStart} onSave={(n) => set({ capitalStart: Math.round(n * 100) / 100, capitalStartDate: s.capitalStartDate || todayKey() })} />
            <Field label="À la date du">
              {(id) => <input id={id} type="date" value={s.capitalStartDate} max={todayKey()} onChange={(e) => set({ capitalStartDate: e.target.value })} />}
            </Field>
          </div>
        </section>

        <section className="card wide">
          <h2 className="card-title">Mes objectifs quotidiens</h2>
          <h3 className="sub-title">Hydratation & sommeil</h3>
          <div className="row3">
            <NumField label="Eau par jour" unit="ml" value={s.waterGoal} onSave={(n) => set({ waterGoal: Math.max(250, Math.round(n)) })} />
            <NumField label="Gourde" unit="ml" value={s.bottleSize} onSave={(n) => set({ bottleSize: Math.max(100, Math.round(n)) })} />
            <NumField label="Verre" unit="ml" value={s.glassSize} onSave={(n) => set({ glassSize: Math.max(50, Math.round(n)) })} />
            <NumField label="Sommeil" unit="h" value={s.sleepGoal} onSave={(n) => set({ sleepGoal: Math.min(14, Math.max(4, n)) })} />
            <Field label="Heure de coucher visée">{(id) => <input id={id} type="time" value={s.bedtime} onChange={(e) => e.target.value && set({ bedtime: e.target.value })} />}</Field>
          </div>
          <h3 className="sub-title">Alimentation</h3>
          <div className="row3">
            <NumField label="Calories" unit="kcal" value={s.kcalGoal} onSave={(n) => set({ kcalGoal: Math.max(500, Math.round(n)) })} />
            <NumField label="Protéines" unit="g" value={s.proteinGoal} onSave={(n) => set({ proteinGoal: Math.max(1, Math.round(n)) })} />
            <NumField label="Glucides" unit="g" value={s.carbsGoal} onSave={(n) => set({ carbsGoal: Math.max(1, Math.round(n)) })} />
            <NumField label="Lipides" unit="g" value={s.fatGoal} onSave={(n) => set({ fatGoal: Math.max(1, Math.round(n)) })} />
          </div>
          <MealGoals s={s} set={set} />
          <h3 className="sub-title">Activité libre</h3>
          <div className="row3">
            <NumField label="Par jour" unit="min" value={s.sportDailyGoal} onSave={(n) => set({ sportDailyGoal: Math.max(5, Math.round(n)) })} />
            <NumField label="Par semaine" unit="min" value={s.sportWeeklyGoal} hint="L'OMS conseille au moins 150 min" onSave={(n) => set({ sportWeeklyGoal: Math.max(10, Math.round(n)) })} />
          </div>
        </section>
      </div>

      <div className="cols">
        <section className="card">
          <h2 className="card-title">Widgets de l'accueil</h2>
          <ul className="wlist">
            {s.widgets.map((w, i) => (
              <li key={w.id} className={w.visible ? '' : 'off'}>
                <Chip icon={MODULES[w.id].icon} color={MODULES[w.id].color} size="sm" />
                <span>{MODULES[w.id].label}</span>
                <button type="button" className="icon-btn" onClick={() => moveW(i, -1)} disabled={i === 0} aria-label={`Monter ${MODULES[w.id].label}`}>
                  <ArrowUp />
                </button>
                <button type="button" className="icon-btn" onClick={() => moveW(i, 1)} disabled={i === s.widgets.length - 1} aria-label={`Descendre ${MODULES[w.id].label}`}>
                  <ArrowDown />
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-pressed={w.visible}
                  aria-label={w.visible ? `Masquer ${MODULES[w.id].label}` : `Afficher ${MODULES[w.id].label}`}
                  onClick={() => updateSettings({ widgets: s.widgets.map((x) => (x.id === w.id ? { ...x, visible: !x.visible } : x)) })}
                >
                  {w.visible ? <Eye /> : <EyeOff />}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="card wide">
          <h2 className="card-title">Mes données</h2>
          <p className={`sync-note s-${sync}`}>{SYNC_TEXT[sync]}</p>
          {!store.hasPersistentStorage && sync === 'local' ? <p className="error">Ce navigateur bloque l'enregistrement : pense à exporter une sauvegarde avant de fermer.</p> : null}
          <div className="btn-row">
            <button type="button" className="btn soft" onClick={download}>
              <Download /> Télécharger une sauvegarde
            </button>
            <button type="button" className="btn soft" onClick={copy}>
              <Copy /> Copier
            </button>
            <button type="button" className="btn ghost" onClick={() => fileRef.current?.click()}>
              <Upload /> Importer un fichier
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              hidden
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) doImport(await f.text());
                e.target.value = '';
              }}
            />
          </div>
          <Field label="…ou colle une sauvegarde ici">
            {(id) => <textarea id={id} rows={3} value={importText} onChange={(e) => setImportText(e.target.value)} placeholder='{"app":"equilibre", …}' />}
          </Field>
          {importText.trim() ? (
            <button type="button" className="btn primary" onClick={() => doImport(importText)}>
              Importer ce texte
            </button>
          ) : null}
          <hr />
          <div className="btn-row">
            <button type="button" className="btn ghost" onClick={loadDemo}>
              <Sparkles /> Charger un exemple
            </button>
            <button type="button" className="btn ghost danger-text" onClick={wipe}>
              <Trash2 /> Tout effacer
            </button>
          </div>
        </section>
      </div>
      <p className="muted small center">Équilibre · version 2.0 · tes données ne quittent jamais ton appareil ou ton espace Claude.</p>
    </div>
  );
}
