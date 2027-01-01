import type { SupabaseClient } from "@supabase/supabase-js";
import type { Tick } from "./calc";
import type { Day } from "./dates";
import type { Change, RowBackend, Table } from "./rowSaver";

const TABLES: Record<Table, { id: string; columns: string; conflict: string }> = {
  transactions: { id: "id", conflict: "id", columns: "id, day, description, category, direction, amount_cents, created_at, updated_at" },
  planned_months: { id: "month", conflict: "user_id,month", columns: "month, planned_in_cents, planned_out_cents" },
  applications: { id: "id", conflict: "id", columns: "id, organisation, country, type, status, sent_on, follow_up_on, link, notes, created_at, updated_at" },
  goals: { id: "id", conflict: "id", columns: "id, quarter, month, area, title, deadline, status, notes, sort_order, updated_at" },
  goal_history: { id: "id", conflict: "id", columns: "id, goal_id, title, quarter, deadline, changed_at" },
  quarter_reviews: { id: "quarter", conflict: "user_id,quarter", columns: "quarter, achieved, how_near, restrategise, updated_at" },
};
const PAGE = 1000; // The database hands over at most this many rows at a time.

export async function allPages<T>(fetchPage: (from: number, to: number) => Promise<T[]>, size = PAGE): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const page = await fetchPage(all.length, all.length + size - 1);
    all.push(...page);
    if (page.length < size) return all;
  }
}

/** Every row of mine in a table. */
export function fetchRows<T>(supabase: SupabaseClient, table: Table): Promise<T[]> {
  const { id, columns } = TABLES[table];
  return allPages(async (from, to) => {
    const { data, error } = await supabase.from(table).select(columns).order(id).range(from, to);
    if (error) throw error;
    return data as T[];
  });
}

/** Ticks for these habits from a date on, for working out scores. */
export function fetchTicks(supabase: SupabaseClient, habitIds: string[], from: Day): Promise<Tick[]> {
  return allPages(async (start, end) => {
    const { data, error } = await supabase.from("habit_ticks").select("habit_id, day").in("habit_id", habitIds)
      .gte("day", from).order("day").order("habit_id").range(start, end);
    if (error) throw error;
    return data;
  });
}

export const rowBackend = (supabase: SupabaseClient): RowBackend => async ({ table, id, row }: Change) => {
  const { id: idColumn, conflict } = TABLES[table];
  if (!row) {
    const { error } = await supabase.from(table).delete().eq(idColumn, id);
    if (error) throw error;
    return null;
  }
  const values: Record<string, unknown> = { ...row };
  delete values.updated_at; // The database sets this itself.
  const { data, error } = await supabase.from(table).upsert(values, { onConflict: conflict }).select().single();
  if (error) throw error;
  return (data.updated_at as string | undefined) ?? null;
};
