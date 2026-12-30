import { beforeEach, expect, test, vi } from "vitest";
import { allPages } from "@/lib/rows";
import { EMPTY_STATE, overlayRows, RowSaver, type Change } from "@/lib/rowSaver";

const memory = () => {
  const kept = new Map<string, string>();
  return { kept, getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
};
beforeEach(() => void vi.useFakeTimers());
type R = { id: string; n?: number; updated_at?: string };
const see = (saver: RowSaver, rows: R[] = []) => overlayRows<R>("transactions", rows, (r) => r.id, saver.read());

test("a failed save is kept on the device, then retried with the same id", async () => {
  const store = memory(), sent: Change[] = [];
  let online = false;
  const saver = new RowSaver(async (c) => { sent.push(c); if (!online) throw new Error("offline"); return "t1"; }, "k");
  saver.start(store);
  saver.put("transactions", "a", { id: "a", n: 1 });
  await vi.advanceTimersByTimeAsync(1);
  expect(saver.read().status).toBe("error");
  expect(see(saver)).toEqual([{ id: "a", n: 1 }]);
  expect(store.kept.get("k")).toContain('"n":1');

  online = true;
  const reopened = new RowSaver(async (c) => { sent.push(c); return "t1"; }, "k");
  reopened.start(store);
  await vi.advanceTimersByTimeAsync(1);
  expect(reopened.read().status).toBe("saved");
  expect(store.kept.size).toBe(0);
  expect(see(reopened)).toEqual([{ id: "a", n: 1 }]);
  expect(new Set(sent.map((c) => c.id))).toEqual(new Set(["a"]));
});

test("one bad row does not hold back the others", async () => {
  const saver = new RowSaver(async (c) => { if (c.id === "bad") throw new Error(); return null; }, "k");
  saver.put("transactions", "bad", {});
  saver.put("transactions", "good", {});
  await vi.advanceTimersByTimeAsync(1);
  expect(Object.keys(saver.read().unsent)).toEqual(["transactions:bad"]);
  expect(Object.keys(saver.read().saved)).toEqual(["transactions:good"]);
});

test("an edit made while saving is saved too", async () => {
  const sent: unknown[] = [];
  const saver = new RowSaver(async (c) => {
    sent.push(c.row);
    if (sent.length === 1) saver.put("transactions", "a", { id: "a", n: 2 });
    return null;
  }, "k");
  saver.put("transactions", "a", { id: "a", n: 1 });
  await vi.advanceTimersByTimeAsync(1);
  expect(sent).toEqual([{ id: "a", n: 1 }, { id: "a", n: 2 }]);
  expect(saver.read().status).toBe("saved");
});

test("deleted rows stay gone, and newer changes from another device win", () => {
  const rows = [{ id: "a", n: 1, updated_at: "2027-01-02" }, { id: "b", n: 1, updated_at: "2027-01-04" }, { id: "c" }];
  const state = { ...EMPTY_STATE, saved: {
    a: { table: "transactions" as const, id: "a", row: { id: "a", n: 9 }, savedAt: "2027-01-03" },
    b: { table: "transactions" as const, id: "b", row: { id: "b", n: 9 }, savedAt: "2027-01-03" },
    c: { table: "transactions" as const, id: "c", row: null, savedAt: null },
  } };
  expect(overlayRows<R>("transactions", rows, (r) => r.id, state).map((r) => r.n)).toEqual([9, 1]);
});

test("more rows than one page holds are all loaded", async () => {
  const all = Array.from({ length: 25 }, (_, i) => i);
  expect(await allPages(async (from, to) => all.slice(from, to + 1), 10)).toEqual(all);
});
