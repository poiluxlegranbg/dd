import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { store } from './lib/store';
import { todayKey } from './lib/date';
import { ROUTES, type Route } from './lib/modules';
import type { DateKey } from './lib/types';
import { Sheet } from './components/ui';

type Toast = { id: number; text: string; undo?: () => void };
type ConfirmOpts = { title: string; text?: string; ok?: string; danger?: boolean };
type SheetRender = (close: () => void) => ReactNode;

interface AppApi {
  route: Route;
  go: (r: Route) => void;
  date: DateKey; // jour consulté / saisi
  setDate: (d: DateKey) => void;
  today: DateKey;
  toast: (text: string, undo?: () => void) => void;
  /** Exécute `fn`, puis propose « Annuler » qui restaure les documents `keys`. */
  undoable: (keys: string[], text: string, fn: () => void) => void;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
  openSheet: (render: SheetRender) => void;
}

const Ctx = createContext<AppApi | null>(null);

export function useApp(): AppApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp hors du fournisseur');
  return v;
}

function readRoute(): Route {
  const h = (typeof location !== 'undefined' ? location.hash : '').replace('#', '') as Route;
  return ROUTES.includes(h) ? h : 'accueil';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<Route>(readRoute);
  const [today, setToday] = useState(todayKey);
  const [date, setDate] = useState(todayKey);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [sheets, setSheets] = useState<{ id: number; render: SheetRender }[]>([]);
  const [confirmState, setConfirmState] = useState<(ConfirmOpts & { resolve: (b: boolean) => void }) | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Changement de jour (app laissée ouverte la nuit, retour au premier plan).
  useEffect(() => {
    const check = () => {
      const t = todayKey();
      setToday((prev) => {
        if (prev !== t) setDate((d) => (d === prev ? t : d));
        return t;
      });
    };
    const iv = window.setInterval(check, 60000);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearInterval(iv);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  const go = useCallback((r: Route) => {
    if (location.hash.replace('#', '') === r) window.scrollTo({ top: 0, behavior: 'smooth' });
    else location.hash = r;
  }, []);

  const toast = useCallback((text: string, undo?: () => void) => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-2), { id, text, undo }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), undo ? 6000 : 3000);
  }, []);

  const undoable = useCallback(
    (keys: string[], text: string, fn: () => void) => {
      const before = keys.map((k) => [k, store.get<unknown>(k)] as const);
      fn();
      toast(text, () => {
        for (const [k, v] of before) {
          if (v === undefined) store.remove(k);
          else store.set(k, v);
        }
      });
    },
    [toast],
  );

  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setConfirmState({ ...o, resolve })), []);

  const openSheet = useCallback((render: SheetRender) => {
    const id = ++seq.current;
    setSheets((s) => [...s, { id, render }]);
  }, []);

  const api = useMemo<AppApi>(
    () => ({ route, go, date, setDate, today, toast, undoable, confirm, openSheet }),
    [route, go, date, today, toast, undoable, confirm, openSheet],
  );

  const closeConfirm = (v: boolean) => {
    confirmState?.resolve(v);
    setConfirmState(null);
  };

  return (
    <Ctx.Provider value={api}>
      {children}
      {sheets.map((s) => (
        <SheetHost key={s.id} render={s.render} close={() => setSheets((all) => all.filter((x) => x.id !== s.id))} />
      ))}
      {confirmState ? (
        <Sheet
          title={confirmState.title}
          onClose={() => closeConfirm(false)}
          footer={
            <>
              <button type="button" className="btn ghost" onClick={() => closeConfirm(false)}>
                Annuler
              </button>
              <button type="button" className={confirmState.danger ? 'btn danger' : 'btn primary'} onClick={() => closeConfirm(true)}>
                {confirmState.ok || 'Confirmer'}
              </button>
            </>
          }
        >
          {confirmState.text ? <p className="muted">{confirmState.text}</p> : null}
        </Sheet>
      ) : null}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div className="toast" key={t.id}>
            <span>{t.text}</span>
            {t.undo ? (
              <button
                type="button"
                onClick={() => {
                  t.undo?.();
                  setToasts((all) => all.filter((x) => x.id !== t.id));
                }}
              >
                Annuler
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

function SheetHost({ render, close }: { render: SheetRender; close: () => void }) {
  // `close` change à chaque rendu du parent : on fige la première version.
  const closeRef = useRef(close);
  closeRef.current = close;
  const stableClose = useCallback(() => closeRef.current(), []);
  return <>{render(stableClose)}</>;
}
