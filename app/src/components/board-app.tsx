"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { buildBoard, parsePromiseAmount, todayIso } from "@/lib/board";
import { classifyResult, errorMessage, missingSettings, type BoardState } from "@/lib/board-state";
import type { BoardTenant, TenancyRow } from "@/lib/types";
import { BoardView, type PromiseInput } from "./board-view";
import { AppShell } from "./app-shell";
import { StatusPanel } from "./status-cards";

export type BoardEnv = { url: string; publishableKey: string };

export function BoardApp({ env }: { env: BoardEnv }) {
  const url = env.url.trim();
  const key = env.publishableKey.trim();
  const missing = useMemo(() => missingSettings({ url, publishableKey: key }), [url, key]);

  const supabase = useMemo(() => {
    if (missing.length > 0) return null;
    return createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }, [missing, url, key]);

  const [state, setState] = useState<BoardState>(() =>
    missing.length > 0 ? { kind: "missing-setting", missing } : { kind: "loading" },
  );
  const [today, setToday] = useState<string>(() => todayIso());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (missing.length > 0) {
        setState({ kind: "missing-setting", missing });
        return;
      }
      if (!supabase) return;
      if (!opts?.silent) setState({ kind: "loading" });
      setRefreshing(true);
      setToday(todayIso());
      try {
        const { data, error } = await supabase
          .from("tenancies")
          .select("*")
          .order("building", { ascending: true })
          .order("flat", { ascending: true });
        setState(classifyResult({ rows: (data as TenancyRow[] | null) ?? null, error: error ? error.message : null }));
      } catch (err) {
        setState(classifyResult({ error: errorMessage(err) }));
      } finally {
        setRefreshing(false);
      }
    },
    [missing, supabase],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(() => {
    setNotice("");
    setActionError("");
    void load();
  }, [load]);

  const onLogCall = useCallback(
    async (t: BoardTenant) => {
      if (!supabase || busyId) return;
      setBusyId(t.id);
      setNotice("");
      setActionError("");
      const { error } = await supabase
        .from("tenancies")
        .update({
          stage: "Called",
          promise_date: null,
          promise_amount_minor: null,
          note: null,
          last_action_at: new Date().toISOString(),
        })
        .eq("id", t.id);
      if (error) {
        setActionError(`Could not save the call for ${t.tenant_name}: ${error.message}`);
      } else {
        setNotice(`Call logged for ${t.tenant_name}. Stage is now Called; still to collect did not change.`);
        await load({ silent: true });
      }
      setBusyId(null);
    },
    [supabase, busyId, load],
  );

  const onLogPromise = useCallback(
    async (t: BoardTenant, p: PromiseInput) => {
      if (!supabase || busyId) return;
      setNotice("");
      setActionError("");
      const date = p.date.trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        setActionError("Enter the date the tenant promised to pay.");
        return;
      }
      const amountMinor = parsePromiseAmount(p.amount);
      if (amountMinor !== null && Number.isNaN(amountMinor)) {
        setActionError("Promise amount must be a positive number, for example 8,000.");
        return;
      }
      setBusyId(t.id);
      const { error } = await supabase
        .from("tenancies")
        .update({
          stage: "Promised",
          promise_date: date,
          promise_amount_minor: amountMinor,
          note: p.note.trim() || null,
          last_action_at: new Date().toISOString(),
        })
        .eq("id", t.id);
      if (error) {
        setActionError(`Could not save the promise for ${t.tenant_name}: ${error.message}`);
      } else {
        setNotice(`Promise saved for ${t.tenant_name}. Stage is now Promised; still to collect did not change.`);
        await load({ silent: true });
      }
      setBusyId(null);
    },
    [supabase, busyId, load],
  );

  if (state.kind !== "ready") {
    return (
      <AppShell>
        <StatusPanel state={state} onRetry={onRefresh} />
      </AppShell>
    );
  }

  const board = buildBoard(state.rows, today);
  if (board.tenantCount === 0) {
    return (
      <AppShell>
        <StatusPanel state={{ kind: "empty" }} onRetry={onRefresh} />
      </AppShell>
    );
  }

  return (
    <BoardView
      board={board}
      busyId={busyId}
      refreshing={refreshing}
      notice={notice}
      error={actionError}
      onRefresh={onRefresh}
      onLogCall={onLogCall}
      onLogPromise={onLogPromise}
    />
  );
}
