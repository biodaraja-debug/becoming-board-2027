"use client";

import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { SaveBar } from "@/components/SaveBar";
import { todayIn, type Day } from "@/lib/dates";
import { fetchRows, rowBackend } from "@/lib/rows";
import { EMPTY_STATE, overlayRows, RowSaver, unsavedRowsKey, type Table } from "@/lib/rowSaver";
import { createClient } from "@/lib/supabase/client";

type Shared = { saver: RowSaver; supabase: ReturnType<typeof createClient> };
const Context = createContext<Shared | null>(null);

/** Stays open while I move between pages, so nothing waiting to be saved is left behind. */
export function RowsProvider({ userId, children }: { userId: string; children: React.ReactNode }) {
  const [shared] = useState<Shared>(() => {
    const supabase = createClient();
    return { supabase, saver: new RowSaver(rowBackend(supabase), unsavedRowsKey(userId)) };
  });
  useEffect(() => {
    const { saver } = shared;
    let store: Storage | null = null;
    try { store = window.localStorage; } catch { /* storage blocked */ }
    saver.start(store);
    const save = () => void saver.flush();
    window.addEventListener("online", save);
    window.addEventListener("pagehide", save);
    document.addEventListener("visibilitychange", save);
    return () => {
      window.removeEventListener("online", save);
      window.removeEventListener("pagehide", save);
      document.removeEventListener("visibilitychange", save);
      saver.stop();
    };
  }, [shared]);
  return <Context value={shared}>{children}</Context>;
}

const useShared = () => useContext(Context)!;
const useSaverState = () => {
  const { saver } = useShared();
  return useSyncExternalStore(saver.subscribe, saver.read, () => EMPTY_STATE);
};

export const useSaver = () => useShared().saver;

/** Runs when I come back to the board, for example the next morning. */
function useOnReturn(action: () => void) {
  useEffect(() => {
    const check = () => { if (document.visibilityState === "visible") action(); };
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [action]);
}

/** My rows in a table: what the database has, plus anything I just changed here. */
export function useRows<T extends { updated_at?: string }>(table: Table, initial: T[], idOf: (row: T) => string): T[] {
  const { supabase } = useShared();
  const state = useSaverState();
  const [loaded, setLoaded] = useState(initial);
  const [reload] = useState(() => () => void fetchRows<T>(supabase, table).then(setLoaded, () => {}));
  useOnReturn(reload);
  return useMemo(() => overlayRows(table, loaded, idOf, state), [table, loaded, idOf, state]);
}

export function useToday(timezone: string, initial: Day): Day {
  const [today, setToday] = useState(initial);
  const [check] = useState(() => () => setToday(todayIn(timezone)));
  useOnReturn(check);
  return today;
}

export function RowsSaveBar() {
  const { saver } = useShared();
  return <SaveBar status={useSaverState().status} onRetry={() => void saver.flush()} />;
}
