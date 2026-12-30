import type { Day } from "./dates";

export const TEXT_FIELDS = ["priority_1", "priority_2", "priority_3", "courage", "learned"] as const;
export type TextField = (typeof TEXT_FIELDS)[number];
export type DayTexts = Record<TextField, string>;
export type DayData = { texts: DayTexts; ticked: string[] };
export type SaveStatus = "idle" | "saving" | "saved" | "error";

type Pending = { texts: Partial<DayTexts>; ticks: Record<string, boolean> };

/** What the saver needs from the database. Each call throws if it does not succeed. */
export type DayBackend = {
  saveTexts(day: Day, texts: Partial<DayTexts>): Promise<void>;
  addTicks(day: Day, habitIds: string[]): Promise<void>;
  removeTicks(day: Day, habitIds: string[]): Promise<void>;
};

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export const EMPTY_TEXTS: DayTexts = {
  priority_1: "",
  priority_2: "",
  priority_3: "",
  courage: "",
  learned: "",
};

/**
 * Saves changes automatically. Every change is first kept on this device, and is only
 * forgotten once the database confirms it, so a failed save or closed tab loses nothing.
 */
export class DaySaver {
  private pending: Record<Day, Pending> = {};
  private timer: ReturnType<typeof setTimeout> | undefined;
  private running: Promise<void> | null = null;
  /** Goes up with every edit, so slow page loads can tell if they are out of date. */
  edits = 0;

  constructor(
    private backend: DayBackend,
    private store: Store | null,
    private key: string,
    private onStatus: (status: SaveStatus) => void,
    private delays = { text: 700, retry: 15_000 },
  ) {
    try {
      this.pending = JSON.parse(store?.getItem(key) ?? "{}");
    } catch {
      this.pending = {};
    }
  }

  get hasUnsaved() {
    return Object.keys(this.pending).length > 0;
  }

  setText(day: Day, field: TextField, value: string) {
    this.entry(day).texts[field] = value;
    this.changed(this.delays.text);
  }

  setTick(day: Day, habitId: string, ticked: boolean) {
    this.entry(day).ticks[habitId] = ticked;
    this.changed(0);
  }

  /** Puts anything not saved yet on top of what the database returned. */
  overlay(day: Day, data: DayData): DayData {
    const waiting = this.pending[day];
    if (!waiting) return data;
    const ticked = new Set(data.ticked);
    for (const [id, on] of Object.entries(waiting.ticks)) {
      if (on) ticked.add(id);
      else ticked.delete(id);
    }
    return { texts: { ...data.texts, ...waiting.texts }, ticked: [...ticked] };
  }

  /** Saves everything waiting, now. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    if (!this.running) {
      if (!this.hasUnsaved) return Promise.resolve();
      this.running = this.run().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  /** Stops timers. Unsaved changes stay on the device. */
  stop() {
    clearTimeout(this.timer);
  }

  private entry(day: Day): Pending {
    return (this.pending[day] ??= { texts: {}, ticks: {} });
  }

  private changed(delay: number) {
    this.edits += 1;
    this.persist();
    this.onStatus("saving");
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private async run() {
    this.onStatus("saving");
    try {
      while (this.hasUnsaved) {
        for (const day of Object.keys(this.pending)) await this.saveDay(day);
      }
      this.onStatus("saved");
    } catch {
      this.onStatus("error");
      clearTimeout(this.timer);
      this.timer = setTimeout(() => void this.flush(), this.delays.retry);
    }
  }

  private async saveDay(day: Day) {
    const sent: Pending = structuredClone(this.pending[day]);
    const ids = Object.keys(sent.ticks);
    const on = ids.filter((id) => sent.ticks[id]);
    const off = ids.filter((id) => !sent.ticks[id]);

    if (Object.keys(sent.texts).length) await this.backend.saveTexts(day, sent.texts);
    if (on.length) await this.backend.addTicks(day, on);
    if (off.length) await this.backend.removeTicks(day, off);

    // Forget only what was sent; anything changed meanwhile is saved on the next round.
    const now = this.pending[day];
    for (const field of Object.keys(sent.texts) as TextField[]) {
      if (now.texts[field] === sent.texts[field]) delete now.texts[field];
    }
    for (const id of ids) if (now.ticks[id] === sent.ticks[id]) delete now.ticks[id];
    if (!Object.keys(now.texts).length && !Object.keys(now.ticks).length) delete this.pending[day];
    this.persist();
  }

  private persist() {
    try {
      if (this.hasUnsaved) this.store?.setItem(this.key, JSON.stringify(this.pending));
      else this.store?.removeItem(this.key);
    } catch {
      // Private browsing or full storage: changes are still held in memory.
    }
  }
}

export const unsavedKey = (userId: string) => `becoming-board:unsaved:${userId}`;
