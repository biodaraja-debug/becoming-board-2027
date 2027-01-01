import { strToU8, zipSync } from "fflate";

/** Every table in the board, and the column that keeps its rows in order. */
export const EXPORT_TABLES: Record<string, string> = {
  settings: "timezone", habits: "id", essential_periods: "id", daily_entries: "day", habit_ticks: "day,habit_id",
  weekly_reviews: "sunday", monthly_scores: "month", goals: "id", goal_history: "id", quarter_reviews: "quarter",
  transactions: "id", planned_months: "month", applications: "id", reminder_settings: "kind", reminder_log: "id",
};
export type Row = Record<string, unknown>;
export type Tables = Record<string, Row[]>;

/** One table as a spreadsheet file. Money columns are written in euros, for example 12.50. */
export function toCsv(rows: Row[]): string {
  if (!rows.length) return "";
  const columns = Object.keys(rows[0]);
  const isMoney = (c: string) => c.endsWith("_cents");
  const cell = (value: unknown, column: string) => {
    if (value === null || value === undefined) return "";
    if (isMoney(column)) return (Number(value) / 100).toFixed(2);
    let text = String(value);
    // Stops a spreadsheet from treating my words as a formula.
    if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const header = columns.map((c) => (isMoney(c) ? c.replace(/_cents$/, "_euros") : c)).join(",");
  return [header, ...rows.map((row) => columns.map((c) => cell(row[c], c)).join(","))].join("\r\n") + "\r\n";
}

/** All tables as one file of spreadsheets. The mark at the start helps Excel show € and accents. */
export const toCsvZip = (tables: Tables) =>
  zipSync(Object.fromEntries(Object.entries(tables).map(([name, rows]) => [`${name}.csv`, strToU8(`\uFEFF${toCsv(rows)}`)])));

export const toJson = (tables: Tables, exportedAt: string) =>
  JSON.stringify({ board: "The 2027 Becoming Board", exported_at: exportedAt, tables }, null, 2);
