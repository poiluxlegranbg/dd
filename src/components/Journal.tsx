// Ma journée : éphéméride, journée en icônes, semaine écrite et page de carnet à valider.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, Flame, PenLine, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../app-context';
import { Confetti } from './Fun';
import { getDay, getHabits, getSettings, habitsForDay, macroTotals, sleepOf, sportMinutes, trainingState, updateDay, useDocs, waterGoalFor, waterTotal } from '../lib/data';
import { addDays, DOW_LETTERS, fromKey, lastDays, longDate, shortDate, weekday } from '../lib/date';
import { hours, int, liters, minutes } from '../lib/format';
import { MODULES } from '../lib/modules';
import type { ModuleId } from '../lib/types';

const fmtMonth = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
const fmtDay = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' });

/** Page d'éphéméride : mois, numéro du jour, jour de la semaine. */
export function Ephemeride({ date }: { date: string }) {
  const d = fromKey(date);
  return (
    <div className="eph" key={date} aria-hidden="true">
      <span className="eph-rings">
        <i />
        <i />
      </span>
      <span className="eph-m">{fmtMonth.format(d).replace('.', '')}</span>
      <b className="eph-d">{d.getDate()}</b>
      <span className="eph-w">{fmtDay.format(d)}</span>
    </div>
  );
}

type GlanceItem = { id: ModuleId; text: string; ok?: boolean; label: string };

/** Ce qui a été noté ce jour-là dans les autres domaines, en pastilles. */
export function DayGlance({ date }: { date: string }) {
  const { today } = useApp();
  const docs = useDocs();
  const s = getSettings(docs);
  const day = getDay(docs, date);
  const items: GlanceItem[] = [];
  const w = waterTotal(day);
  if (w) items.push({ id: 'water', text: liters(w), ok: w >= waterGoalFor(docs, date, day).goal, label: `Eau : ${liters(w)}` });
  const sl = sleepOf(day);
  if (sl) items.push({ id: 'sleep', text: hours(sl), ok: sl >= s.sleepGoal, label: `Sommeil : ${hours(sl)}` });
  const tr = trainingState(docs, date, today);
  const mins = sportMinutes(day);
  if (tr.session && tr.state === 'done') {
    const name = tr.session.short || tr.session.name;
    items.push({ id: 'sport', text: name, ok: true, label: `Séance faite : ${name}` });
  } else if (mins) items.push({ id: 'sport', text: minutes(mins), label: `Sport : ${minutes(mins)}` });
  const kcal = macroTotals(day).kcal;
  if (kcal) items.push({ id: 'food', text: `${int(kcal)} kcal`, ok: kcal >= s.kcalGoal * 0.9 && kcal <= s.kcalGoal * 1.1, label: `Repas : ${int(kcal)} kcal` });
  const hs = habitsForDay(getHabits(docs), date);
  const hd = hs.filter((h) => (day.habits[h.id] || 0) >= h.target).length;
  if (hd) items.push({ id: 'habits', text: `${hd}/${hs.length}`, ok: hd === hs.length, label: `Habitudes : ${hd} sur ${hs.length}` });
  if (!items.length) return <p className="glance-empty">Rien d’autre de noté ce jour-là pour l’instant.</p>;
  return (
    <ul className="glance" aria-label="Ta journée en un coup d’œil">
      {items.map((it, i) => {
        const Icon = MODULES[it.id].icon;
        return (
          <li key={it.id} className={it.ok ? 'ok' : ''} style={{ '--mc': MODULES[it.id].color, '--i': i } as CSSProperties} aria-label={it.label}>
            <Icon aria-hidden="true" strokeWidth={2.4} />
            <span aria-hidden="true">{it.text}</span>
            {it.ok ? <Check className="gl-ok" aria-hidden="true" strokeWidth={3.2} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

/** Nombre de jours d'affilée avec une note (en partant du jour donné, ou de la veille s'il n'est pas encore écrit). */
export function noteStreak(has: (k: string) => boolean, date: string): number {
  let k = has(date) ? date : addDays(date, -1);
  let n = 0;
  while (has(k) && n < 400) {
    n++;
    k = addDays(k, -1);
  }
  return n;
}

/** Les 7 derniers jours : une page pleine pour chaque jour écrit, et la série en cours. */
export function WeekNotes({ date }: { date: string }) {
  const docs = useDocs();
  const has = (k: string) => !!getDay(docs, k).journal;
  const days = lastDays(date, 7);
  const streak = noteStreak(has, date);
  const written = days.filter(has).length;
  return (
    <div className="wn">
      <ol className="wn-days" aria-label={`${written} jour${written > 1 ? 's' : ''} écrit${written > 1 ? 's' : ''} sur les 7 derniers`}>
        {days.map((k) => (
          <li key={k} className={`${has(k) ? 'on' : ''}${k === date ? ' cur' : ''}`} title={`${longDate(k)}${has(k) ? ' · écrit' : ''}`}>
            <i />
            <span>{DOW_LETTERS[weekday(k)]}</span>
          </li>
        ))}
      </ol>
      {streak > 1 ? (
        <span className="wn-streak">
          <Flame aria-hidden="true" /> {streak} jours d’affilée
        </span>
      ) : null}
    </div>
  );
}

const PROMPTS = [
  'Qu’est-ce qui t’a fait sourire aujourd’hui ?',
  'Une petite victoire du jour ?',
  'Ce que tu retiens de ta journée…',
  'Une phrase pour résumer ta journée…',
  'Une fierté du jour ?',
  'Qu’as-tu appris aujourd’hui ?',
  'Un moment à garder en mémoire ?',
];

// Brouillon gardé sur l'appareil tant que la note n'est pas ajoutée (hors des données synchronisées).
const draftKey = (date: string) => `equilibre-draft:journal:${date}`;
function readDraft(date: string): string | null {
  try {
    return window.localStorage.getItem(draftKey(date));
  } catch {
    return null;
  }
}
function writeDraft(date: string, v: string | null) {
  try {
    if (v === null) window.localStorage.removeItem(draftKey(date));
    else window.localStorage.setItem(draftKey(date), v);
  } catch {
    /* stockage indisponible : le brouillon reste en mémoire */
  }
}

/** Page de carnet : on écrit, puis « Ajouter ma note » l'enregistre (tampon à l'appui). */
export function JournalNote({ date, rows = 3 }: { date: string; rows?: number }) {
  const { undoable } = useApp();
  const docs = useDocs();
  const saved = getDay(docs, date).journal || '';
  const [draft, setDraftState] = useState(() => readDraft(date) ?? saved);
  const [focus, setFocus] = useState(false);
  const [stamp, setStamp] = useState(0);
  const prevSaved = useRef(saved);
  const lastAdd = useRef<string | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // une note arrivée d'un autre appareil remplace le texte s'il n'avait pas été touché ;
    // après « Annuler » dans le toast, le texte reste là, prêt à être ajouté de nouveau
    if (draft === prevSaved.current && draft !== lastAdd.current) setDraftState(saved);
    else if (draft !== saved) writeDraft(date, draft);
    prevSaved.current = saved;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);

  // la page s'agrandit avec le texte
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  const setDraft = (v: string) => {
    lastAdd.current = null;
    setDraftState(v);
    writeDraft(date, v === saved ? null : v);
  };
  const clean = draft.trim();
  const dirty = clean !== saved.trim();
  const add = () => {
    if (!dirty) return;
    undoable(['day-' + date], !clean ? 'Note effacée' : saved ? 'Note mise à jour' : 'Note ajoutée', () =>
      updateDay(date, (d) => ({ ...d, journal: clean || undefined })),
    );
    writeDraft(date, null);
    lastAdd.current = clean;
    setDraftState(clean);
    if (clean) setStamp((n) => n + 1);
  };
  const cancel = () => {
    writeDraft(date, null);
    setDraftState(saved);
  };
  const sealed = !!saved && !dirty;
  const prompt = PROMPTS[Math.floor(fromKey(date).getTime() / 864e5) % PROMPTS.length];

  return (
    <div className={`jn${sealed ? ' sealed' : ''}${dirty ? ' dirty' : ''}`}>
      <div className={`jn-paper${stamp ? ` thump${stamp % 2}` : ''}${focus ? ' focus' : ''}`}>
        <span className="jn-tape" aria-hidden="true" />
        <textarea
          ref={area}
          className="jn-text"
          aria-label="Ma journée en quelques mots"
          rows={rows}
          value={draft}
          placeholder={prompt}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              add();
            }
          }}
        />
        {sealed ? (
          <span className={`jn-stamp${stamp ? ' fresh' : ''}`} key={`s${stamp}`} aria-hidden="true">
            <Check strokeWidth={3.4} />
            <span>
              Notée
              <small>{shortDate(date)}</small>
            </span>
          </span>
        ) : (
          <PenLine className={`jn-pen${dirty && focus ? ' writing' : ''}`} aria-hidden="true" />
        )}
      </div>
      <div className="jn-actions">
        {dirty ? (
          <>
            {clean ? (
              <button type="button" className="btn jn-add" onClick={add}>
                {saved ? <Check strokeWidth={3} /> : <Plus strokeWidth={3} />}
                {saved ? 'Mettre à jour' : 'Ajouter ma note'}
              </button>
            ) : (
              <button type="button" className="btn jn-add erase" onClick={add}>
                <Trash2 /> Effacer la note
              </button>
            )}
            {saved ? (
              <button type="button" className="btn ghost small" onClick={cancel}>
                Annuler
              </button>
            ) : null}
          </>
        ) : sealed ? (
          <span className="jn-ok" role="status" key={`ok${stamp}`}>
            <Check strokeWidth={3} aria-hidden="true" /> Note du jour enregistrée
          </span>
        ) : (
          <button type="button" className="btn jn-add" disabled>
            <Plus strokeWidth={3} /> Ajouter ma note
          </button>
        )}
        {stamp ? (
          <span className="jn-burst" key={`b${stamp}`}>
            <Confetti n={16} colors={['var(--c-journal)', 'var(--c-goals)', 'var(--c-habits)', 'var(--c-money)']} />
          </span>
        ) : null}
      </div>
    </div>
  );
}
