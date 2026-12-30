import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DaySaver, EMPTY_TEXTS, type DayBackend, type SaveStatus } from "@/lib/daySaver";

function setup(kept: Record<string, string> = {}) {
  const online = { value: true };
  const saved: Record<string, unknown> = {};
  const statuses: SaveStatus[] = [];
  const need = async () => {
    await Promise.resolve();
    if (!online.value) throw new Error("offline");
  };
  const backend: DayBackend = {
    saveTexts: async (day, texts) => { await need(); saved[day] = { ...(saved[day] as object), ...texts }; },
    addTicks: async (day, ids) => { await need(); ids.forEach((id) => (saved[`${day}/${id}`] = true)); },
    removeTicks: async (day, ids) => { await need(); ids.forEach((id) => delete saved[`${day}/${id}`]); },
  };
  const store = {
    getItem: (k: string) => kept[k] ?? null,
    setItem: (k: string, v: string) => { kept[k] = v; },
    removeItem: (k: string) => { delete kept[k]; },
  };
  const create = () => new DaySaver(backend, store, "k", (s) => statuses.push(s));
  return { online, saved, statuses, kept, backend, create };
}

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

test("typing is saved shortly after I stop, sending only what changed", async () => {
  const t = setup();
  const saver = t.create();
  saver.setText("2027-01-01", "courage", "I ask");
  saver.setText("2027-01-01", "courage", "I asked");
  await vi.advanceTimersByTimeAsync(699);
  expect(t.saved).toEqual({});
  await vi.advanceTimersByTimeAsync(10);
  expect(t.saved).toEqual({ "2027-01-01": { courage: "I asked" } });
  expect(t.statuses.at(-1)).toBe("saved");
  expect(t.kept).toEqual({});
});

test("a failed save says so, keeps my words through a reload, and retries", async () => {
  const t = setup();
  t.online.value = false;
  t.create().setText("2027-01-01", "learned", "I am braver than I think");
  await vi.advanceTimersByTimeAsync(800);
  expect(t.statuses.at(-1)).toBe("error");

  const reopened = t.create();
  expect(reopened.overlay("2027-01-01", { texts: EMPTY_TEXTS, ticked: [] }).texts.learned).toBe("I am braver than I think");
  t.online.value = true;
  await vi.advanceTimersByTimeAsync(15_000);
  expect(t.saved).toEqual({ "2027-01-01": { learned: "I am braver than I think" } });
  expect(t.statuses.at(-1)).toBe("saved");
});

test("changes made while a save is under way are not lost", async () => {
  const t = setup();
  const saver = t.create();
  saver.setTick("2027-01-01", "h1", true);
  const saving = saver.flush();
  saver.setTick("2027-01-01", "h1", false);
  saver.setText("2027-01-02", "courage", "second day");
  await saving;
  await vi.runAllTimersAsync();
  expect(t.saved).toEqual({ "2027-01-02": { courage: "second day" } });
  expect(saver.hasUnsaved).toBe(false);
});
