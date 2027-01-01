"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { useSaver } from "@/components/Rows";
import { SectionTitle } from "@/components/SectionTitle";
import type { Day } from "@/lib/dates";
import { EXPORT_TABLES, toCsvZip, toJson, type Row, type Tables } from "@/lib/exportData";
import { allPages, isMissingTable } from "@/lib/rows";
import { createClient } from "@/lib/supabase/client";

async function everything(): Promise<Tables> {
  const supabase = createClient();
  const loaded = await Promise.all(Object.entries(EXPORT_TABLES).map(async ([table, order]) => {
    const rows = await allPages<Row>(async (from, to) => {
      let query = supabase.from(table).select("*");
      for (const column of order.split(",")) query = query.order(column);
      const { data, error } = await query.range(from, to);
      if (isMissingTable(error)) return [];
      if (error) throw error;
      return data.map((row: Row) => Object.fromEntries(Object.entries(row).filter(([name]) => name !== "user_id")));
    });
    return [table, rows] as const;
  }));
  return Object.fromEntries(loaded);
}

export function ExportData({ today }: { today: Day }) {
  const saver = useSaver();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function download(kind: "csv" | "json") {
    setBusy(true);
    setMessage("Gathering everything…");
    try {
      await saver.flush();
      const tables = await everything();
      const file = kind === "json"
        ? new Blob([toJson(tables, new Date().toISOString())], { type: "application/json" })
        : new Blob([toCsvZip(tables) as BlobPart], { type: "application/zip" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = `becoming-board-${today}${kind === "json" ? ".json" : "-csv.zip"}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
      setMessage("Your copy is ready. Keep it somewhere private: it holds your finances and journal.");
    } catch {
      setMessage("I couldn't gather everything, so nothing was downloaded. Check your internet and try again.");
    }
    setBusy(false);
  }

  return (
    <section aria-labelledby="export" className="card">
      <SectionTitle id="export" icon={Download} colour="#0B6B50">My <em>data</em></SectionTitle>
      <p className="mt-3">Download a copy of everything on your board. Once a month is a good habit.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <button disabled={busy} onClick={() => void download("csv")} className="min-h-14 rounded-full bg-plum px-5 font-semibold text-white disabled:opacity-60">Spreadsheets (CSV)</button>
        <button disabled={busy} onClick={() => void download("json")} className="min-h-14 rounded-full border border-plum px-5 font-semibold disabled:opacity-60">Full backup (JSON)</button>
      </div>
      <p role="status" className="mt-3 font-semibold">{message}</p>
    </section>
  );
}
