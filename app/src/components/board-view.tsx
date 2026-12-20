"use client";

import { useState, type FormEvent } from "react";
import type { BoardData, BoardTenant } from "@/lib/types";
import { daysLateLabel, formatClock, formatDate, formatMoney, periodLabel, stateLabel } from "@/lib/format";
import { BrandMark } from "./app-shell";

export type PromiseInput = { date: string; amount: string; note: string };

export type BoardViewProps = {
  board: BoardData;
  busyId: string | null;
  refreshing: boolean;
  notice: string;
  error: string;
  onRefresh: () => void;
  onLogCall: (t: BoardTenant) => void;
  onLogPromise: (t: BoardTenant, p: PromiseInput) => void;
};

function moneyText(t: BoardTenant): string {
  if (t.state === "invalid" || typeof t.rent_minor !== "number" || typeof t.amount_paid_minor !== "number") {
    return "Not counted in the total";
  }
  if (t.state === "paid") return `Paid in full · ${formatMoney(t.rent_minor)}`;
  return `${formatMoney(t.balance)} still due of ${formatMoney(t.rent_minor)}`;
}

function stageDetail(t: BoardTenant): string | null {
  if (t.stage !== "Promised") return null;
  const parts: string[] = [];
  if (t.promise_date) parts.push(`by ${formatDate(t.promise_date)}`);
  if (typeof t.promise_amount_minor === "number" && t.promise_amount_minor > 0) parts.push(formatMoney(t.promise_amount_minor));
  if (t.note) parts.push(`“${t.note}”`);
  return parts.length ? `Promise ${parts.join(" · ")}` : null;
}

function TenantRow({
  t,
  busyId,
  onLogCall,
  onLogPromise,
}: {
  t: BoardTenant;
  busyId: string | null;
  onLogCall: (t: BoardTenant) => void;
  onLogPromise: (t: BoardTenant, p: PromiseInput) => void;
}) {
  const [open, setOpen] = useState(false);
  const busy = busyId === t.id;
  const lateClass = t.state === "invalid" ? "invalid-note" : t.daysLate === null || t.daysLate === 0 ? "late-none" : "late";

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    onLogPromise(t, {
      date: String(fd.get("promiseDate") ?? ""),
      amount: String(fd.get("promiseAmount") ?? ""),
      note: String(fd.get("note") ?? ""),
    });
  };

  return (
    <li className="tenant" data-state={t.state} data-tenant={t.tenant_name}>
      <div className="tenant-top">
        <div>
          <h3 className="tenant-name">
            {t.flat ? <span className="flat">{t.flat}</span> : null}
            {t.tenant_name || "Unnamed tenant"}
          </h3>
          <p className="tenant-money">{moneyText(t)}</p>
        </div>
        <span className={`pill pill-${t.state}`}>{stateLabel(t.state)}</span>
      </div>

      <div className="tenant-meta">
        {t.phone ? (
          <a className="phone" href={`tel:${t.phone.replace(/[^0-9+]/g, "")}`} aria-label={`Call ${t.tenant_name || "tenant"} at ${t.phone}`}>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ marginRight: 6 }}>
              <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.7a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.9 2.2z" />
            </svg>
            {t.phone}
          </a>
        ) : (
          <span className="late-none">No phone on record</span>
        )}
        {t.state !== "paid" ? <span className={lateClass}>{daysLateLabel(t.daysLate, t.state, t.due_date)}</span> : null}
        {t.stage ? <span className="stage">Stage: {t.stage}</span> : null}
      </div>
      {stageDetail(t) ? <p className="stage-detail">{stageDetail(t)}</p> : null}
      {t.invalidReason ? <p className="invalid-note">{t.invalidReason}</p> : null}

      {t.state !== "invalid" ? (
        <div className="actions">
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onLogCall(t)}>
            {busy ? "Saving…" : "Log call"}
          </button>
          <details className="promise" open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}>
            <summary className="btn btn-ghost">Log promise</summary>
            <form className="promise-form" onSubmit={submit}>
              <label>
                Promise date
                <input type="date" name="promiseDate" required defaultValue={t.promise_date ?? ""} />
              </label>
              <label>
                Amount (optional)
                <input
                  type="text"
                  name="promiseAmount"
                  inputMode="decimal"
                  placeholder="e.g. 8,000"
                  autoComplete="off"
                  defaultValue={typeof t.promise_amount_minor === "number" && t.promise_amount_minor > 0 ? String(t.promise_amount_minor / 100) : ""}
                />
              </label>
              <label>
                Note (optional)
                <input type="text" name="note" placeholder="e.g. salary on Friday" autoComplete="off" defaultValue={t.note ?? ""} />
              </label>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save promise"}
              </button>
            </form>
          </details>
        </div>
      ) : null}
    </li>
  );
}

export function BoardView({ board, busyId, refreshing, notice, error, onRefresh, onLogCall, onLogPromise }: BoardViewProps) {
  const period = periodLabel(board.period);
  return (
    <>
      <header className="band">
        <div className="band-inner">
          <div className="brand-row">
            <span className="brand">
              <BrandMark />
              Rent due board
            </span>
            <span className="band-clock">as of {formatClock()}</span>
          </div>
          <p className="total-label">Still to collect · {period}</p>
          <p className="total" data-testid="total-to-collect">
            {formatMoney(board.totalToCollect)}
          </p>
          <div className="band-meta">
            <span>
              {board.buildings.length} {board.buildings.length === 1 ? "building" : "buildings"} · {board.tenantCount}{" "}
              {board.tenantCount === 1 ? "tenant" : "tenants"}
            </span>
            <button type="button" className="refresh" onClick={onRefresh} disabled={refreshing}>
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          </div>
          <div className="stat-row">
            <span className="stat-chip" data-testid="promised-total">
              Promised to pay: {formatMoney(board.promisedTotal)} ({board.promisedCount} {board.promisedCount === 1 ? "promise" : "promises"})
            </span>
            <span className="stat-chip">
              Chase stages: {board.calledCount} called · {board.promisedCount} promised
            </span>
            <span className="stat-chip">
              {board.unpaidCount} of {board.tenantCount} still owe
            </span>
          </div>
        </div>
      </header>

      <main>
        {notice ? (
          <p className="notice" role="status">
            {notice}
          </p>
        ) : null}
        {error ? (
          <p className="notice notice-err" role="alert">
            {error}
          </p>
        ) : null}

        {board.buildings.map((g) => (
          <section className="building" key={g.building || "(no building)"} aria-label={`Building: ${g.building}`}>
            <div className="building-head">
              <h2>{g.building || "No building name"}</h2>
              <span className="building-count">
                {g.tenants.length} {g.tenants.length === 1 ? "tenant" : "tenants"} · {formatMoney(g.buildingTotal)} to collect
              </span>
            </div>
            <ul className="tenant-list">
              {g.tenants.map((t) => (
                <TenantRow key={t.id} t={t} busyId={busyId} onLogCall={onLogCall} onLogPromise={onLogPromise} />
              ))}
            </ul>
          </section>
        ))}
      </main>
    </>
  );
}
