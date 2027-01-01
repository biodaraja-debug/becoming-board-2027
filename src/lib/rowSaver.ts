import type { SaveStatus } from "./daySaver";

export type Table =
  | "transactions" | "planned_months" | "applications" | "goals" | "goal_history" | "quarter_reviews"
  | "weekly_reviews" | "monthly_scores" | "habits" | "settings" | "reminder_settings";
export type Change = { table: Table; id: string; row: object | null };
type Saved = Change & { savedAt: string | null };
export type SaverState = {
  status: SaveStatus;
  /** Not confirmed by the database yet. Also kept on this device. */
  unsent: Record<string, Change>;
  /** Confirmed since the board was opened, so pages stay right without loading again. */
  saved: Record<string, Saved>;
};

/** Saves or deletes one row. Returns when it was last changed. Throws if it does not succeed. */
export type RowBackend = (change: Change) => Promise<string | null>;
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const EMPTY_STATE: SaverState = { status: "idle", unsent: {}, saved: {} };
export const unsavedRowsKey = (userId: string) => `becoming-board:unsaved-rows:${userId}`;

/**
 * Saves rows for the list pages. Every row has an id before it is sent, so trying
 * again can never add it twice, and nothing is forgotten until the database confirms it.
 */
export class RowSaver {
  private state = EMPTY_STATE;
  private store: Store | null = null;
  private listeners = new Set<() => void>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: Promise<void> | null = null;

  constructor(private backend: RowBackend, private key: string, private retry = 15_000) {}

  read = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** Picks up anything left unsaved on this device. */
  start(store: Store | null) {
    this.store = store;
    try {
      const kept = JSON.parse(store?.getItem(this.key) ?? "{}");
      this.set({ unsent: { ...kept, ...this.state.unsent } });
    } catch {
      // Nothing readable was kept.
    }
    void this.flush();
  }

  stop() {
    clearTimeout(this.timer);
  }

  put(table: Table, id: string, row: object, delay = 0) {
    this.change({ table, id, row }, delay);
  }

  remove(table: Table, id: string) {
    this.change({ table, id, row: null }, 0);
  }

  flush(): Promise<void> {
    clearTimeout(this.timer);
    if (!this.running) {
      if (!Object.keys(this.state.unsent).length) return Promise.resolve();
      this.running = this.run().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private change(change: Change, delay: number) {
    this.set({ status: "saving", unsent: { ...this.state.unsent, [`${change.table}:${change.id}`]: change } });
    this.persist();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private async run() {
    this.set({ status: "saving" });
    // One row that fails must not hold back the others.
    const failed = new Set<Change>();
    for (;;) {
      const next = Object.entries(this.state.unsent).find(([, change]) => !failed.has(change));
      if (!next) break;
      const [key, sent] = next;
      try {
        const savedAt = await this.backend(sent);
        const unsent = { ...this.state.unsent };
        if (unsent[key] === sent) delete unsent[key];
        this.set({ unsent, saved: { ...this.state.saved, [key]: { ...sent, savedAt } } });
        this.persist();
      } catch {
        failed.add(sent);
      }
    }
    this.set({ status: failed.size ? "error" : "saved" });
    if (failed.size) {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.flush(), this.retry);
    }
  }

  private set(part: Partial<SaverState>) {
    this.state = { ...this.state, ...part };
    this.listeners.forEach((listener) => listener());
  }

  private persist() {
    try {
      if (Object.keys(this.state.unsent).length) this.store?.setItem(this.key, JSON.stringify(this.state.unsent));
      else this.store?.removeItem(this.key);
    } catch {
      // Private browsing or full storage: changes are still held in memory.
    }
  }
}

/** Puts this device's changes on top of what the database returned. */
export function overlayRows<T extends { updated_at?: string }>(
  table: Table, rows: T[], idOf: (row: T) => string, state: SaverState,
): T[] {
  const result = new Map(rows.map((row) => [idOf(row), row]));
  const apply = ({ id, row }: Change) => (row ? result.set(id, row as T) : result.delete(id));
  for (const change of Object.values(state.saved)) {
    if (change.table !== table) continue;
    const loaded = result.get(change.id)?.updated_at;
    // A newer copy means I changed it on another device since.
    if (loaded && change.savedAt && loaded > change.savedAt) continue;
    apply(change);
  }
  for (const change of Object.values(state.unsent)) if (change.table === table) apply(change);
  return [...result.values()];
}
