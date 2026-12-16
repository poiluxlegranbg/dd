// Stockage d'Équilibre.
//
// Les données sont un ensemble de documents (clé → valeur JSON).
// - Toujours : copie dans le localStorage du navigateur (marche hors ligne).
// - En plus, quand l'app tourne comme artefact Claude avec la capacité `db` :
//   synchronisation privée dans `data/users/<id>/<clé>` (téléphone ↔ ordinateur).

export type Docs = Readonly<Record<string, unknown>>;
export type SyncState = 'local' | 'connecting' | 'synced' | 'saving' | 'offline' | 'error';

const PREFIX = 'equilibre.v1.';
const DEBOUNCE_MS = 600;

function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    const probe = PREFIX + '__probe';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}

/* ---- Typage minimal de la capacité `db` (voir describe_capabilities) ---- */
type Snap = { id: string; exists: boolean; data(): Record<string, unknown> | undefined; metadata: { fromCache: boolean; hasPendingWrites: boolean } };
type QuerySnap = { docs: Snap[]; metadata: { fromCache: boolean; hasPendingWrites: boolean } };
type DocRef = { set(d: Record<string, unknown>): Promise<void>; delete(): Promise<void> };
type ColRef = { doc(id: string): DocRef; onSnapshot(next: (s: QuerySnap) => void, err?: (e: { code: string }) => void): () => void };
type ClaudeDb = { collection(path: string): ColRef };
type ClaudeUser = { id(): Promise<string | null> };
type ClaudeGlobal = { use(name: string): Promise<unknown> };

class Store {
  private docs: Docs = {};
  private listeners = new Set<() => void>();
  private syncListeners = new Set<() => void>();
  private storage = safeStorage();
  private col: ColRef | null = null;
  private timers = new Map<string, number>();
  private inflight = new Map<string, Promise<void>>();
  private dirty = new Set<string>();
  private remoteReady = false;
  sync: SyncState = 'local';
  hasPersistentStorage = this.storage !== null;

  constructor() {
    this.docs = this.readLocal();
  }

  /* ---------- API React ---------- */
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  subscribeSync = (fn: () => void) => {
    this.syncListeners.add(fn);
    return () => this.syncListeners.delete(fn);
  };
  getDocs = () => this.docs;
  getSync = () => this.sync;

  get<T>(key: string): T | undefined {
    return this.docs[key] as T | undefined;
  }

  set(key: string, value: unknown) {
    if (value === undefined) return this.remove(key);
    this.docs = { ...this.docs, [key]: value };
    this.writeLocal(key, value);
    this.queueRemote(key);
    this.emit();
  }

  remove(key: string) {
    if (!(key in this.docs)) return;
    const next = { ...this.docs };
    delete next[key];
    this.docs = next;
    try {
      this.storage?.removeItem(PREFIX + key);
    } catch {
      /* rien */
    }
    this.queueRemote(key);
    this.emit();
  }

  /** Remplace toutes les données (import, exemple, remise à zéro). */
  replaceAll(next: Record<string, unknown>) {
    const keys = new Set([...Object.keys(this.docs), ...Object.keys(next)]);
    this.docs = { ...next };
    for (const k of keys) {
      if (k in next) this.writeLocal(k, next[k]);
      else
        try {
          this.storage?.removeItem(PREFIX + k);
        } catch {
          /* rien */
        }
      this.queueRemote(k);
    }
    this.emit();
  }

  exportAll(): Record<string, unknown> {
    return { ...this.docs };
  }

  /* ---------- localStorage ---------- */
  private readLocal(): Docs {
    const out: Record<string, unknown> = {};
    const s = this.storage;
    if (!s) return out;
    try {
      for (let i = 0; i < s.length; i++) {
        const k = s.key(i);
        if (!k || !k.startsWith(PREFIX) || k.endsWith('__probe')) continue;
        try {
          out[k.slice(PREFIX.length)] = JSON.parse(s.getItem(k) || 'null');
        } catch {
          /* document illisible : ignoré */
        }
      }
    } catch {
      /* rien */
    }
    return out;
  }

  private writeLocal(key: string, value: unknown) {
    try {
      this.storage?.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* quota plein ou stockage bloqué */
    }
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private setSync(s: SyncState) {
    if (this.sync === s) return;
    this.sync = s;
    for (const fn of this.syncListeners) fn();
  }

  /* ---------- Synchronisation Claude (facultative) ---------- */
  async connectClaude() {
    const claude = (window as unknown as { claude?: ClaudeGlobal }).claude;
    if (!claude || typeof claude.use !== 'function') return;
    this.setSync('connecting');
    try {
      const [db, user] = (await Promise.all([claude.use('db'), claude.use('user')])) as [ClaudeDb | null, ClaudeUser | null];
      if (!db || !user) return this.setSync('local');
      const uid = await user.id();
      if (!uid) return this.setSync('local');
      const col = db.collection('data/users/' + uid);
      this.col = col;
      const timeout = window.setTimeout(() => {
        if (!this.remoteReady) this.setSync('offline');
      }, 10000);
      col.onSnapshot(
        (snap) => {
          if (snap.metadata.fromCache && !this.remoteReady) return; // on attend la réponse définitive
          window.clearTimeout(timeout);
          this.applyRemote(snap);
        },
        () => {
          window.clearTimeout(timeout);
          this.setSync('error');
        },
      );
    } catch {
      this.setSync('local');
    }
  }

  private applyRemote(snap: QuerySnap) {
    const remote: Record<string, unknown> = {};
    for (const d of snap.docs) {
      const body = d.data();
      if (d.exists && body && 'v' in body) remote[d.id] = body.v;
    }
    if (!this.remoteReady) {
      this.remoteReady = true;
      const localKeys = Object.keys(this.docs);
      if (snap.docs.length === 0 && localKeys.length > 0) {
        // Première connexion : on envoie ce qui a déjà été saisi sur cet appareil.
        for (const k of localKeys) this.queueRemote(k);
        this.setSync('saving');
        return;
      }
    }
    // Les documents en cours d'écriture locale gardent la version locale.
    const busy = new Set([...this.timers.keys(), ...this.inflight.keys(), ...this.dirty]);
    const next: Record<string, unknown> = {};
    for (const k of busy) if (k in this.docs) next[k] = this.docs[k];
    for (const [k, v] of Object.entries(remote)) if (!busy.has(k)) next[k] = v;
    const changed =
      Object.keys(next).length !== Object.keys(this.docs).length ||
      Object.keys(next).some((k) => JSON.stringify(next[k]) !== JSON.stringify(this.docs[k]));
    if (changed) {
      for (const k of Object.keys(this.docs)) if (!(k in next)) this.storage?.removeItem(PREFIX + k);
      for (const [k, v] of Object.entries(next)) this.writeLocal(k, v);
      this.docs = next;
      this.emit();
    }
    if (!busy.size) this.setSync('synced');
  }

  private queueRemote(key: string) {
    if (!this.col || !this.remoteReady) return;
    const old = this.timers.get(key);
    if (old) window.clearTimeout(old);
    this.setSync('saving');
    this.timers.set(
      key,
      window.setTimeout(() => {
        this.timers.delete(key);
        this.flush(key);
      }, DEBOUNCE_MS),
    );
  }

  /** Une seule écriture à la fois par document. */
  private flush(key: string) {
    if (!this.col) return;
    if (this.inflight.has(key)) {
      this.dirty.add(key);
      return;
    }
    const ref = this.col.doc(key);
    const value = this.docs[key];
    const p = (value === undefined ? ref.delete() : ref.set({ v: value as never, t: Date.now() }))
      .catch(() => this.setSync('error'))
      .finally(() => {
        this.inflight.delete(key);
        if (this.dirty.delete(key)) this.flush(key);
        else if (!this.inflight.size && !this.timers.size && this.sync !== 'error') this.setSync('synced');
      });
    this.inflight.set(key, p);
  }
}

export const store = new Store();
