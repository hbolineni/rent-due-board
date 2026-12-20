import type { BoardData, BoardTenant, BuildingGroup, PaymentState, TenancyRow } from "./types";

/** Money rule: paid when the balance is zero; part paid when something was paid; not paid when nothing was. */
export function paymentState(
  rentMinor: number | null | undefined,
  paidMinor: number | null | undefined,
): { state: PaymentState; balance: number; invalidReason: string | null } {
  const rent = typeof rentMinor === "number" ? rentMinor : NaN;
  const paid = typeof paidMinor === "number" ? paidMinor : NaN;
  if (!Number.isFinite(rent) || rent <= 0) return { state: "invalid", balance: 0, invalidReason: "Rent amount is missing or not positive" };
  if (!Number.isFinite(paid) || paid < 0) return { state: "invalid", balance: 0, invalidReason: "Amount paid is missing or negative" };
  const balance = Math.max(rent - paid, 0);
  if (balance === 0) return { state: "paid", balance: 0, invalidReason: null };
  if (paid > 0) return { state: "part_paid", balance, invalidReason: null };
  return { state: "not_paid", balance, invalidReason: null };
}

/** Validate a YYYY-MM-DD calendar date; returns it or null. */
export function normalizeDate(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = String(raw).trim().slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() + 1 !== mo || dt.getUTCDate() !== d) return null;
  return `${m[1]}-${m[2]}-${m[3]}`;
}

/** Whole calendar days between the due date and today (YYYY-MM-DD strings). 0 or less means not late. */
export function daysLate(dueDate: string | null | undefined, today: string): number | null {
  const due = normalizeDate(dueDate);
  const now = normalizeDate(today);
  if (!due || !now) return null;
  const dueMs = Date.parse(`${due}T00:00:00Z`);
  const nowMs = Date.parse(`${now}T00:00:00Z`);
  return Math.max(Math.round((nowMs - dueMs) / 86_400_000), 0);
}

/** Local calendar date of "today" as YYYY-MM-DD. */
export function todayIso(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** The latest rent period present in the rows (e.g. "2026-12-01"), or null. */
export function latestPeriod(rows: TenancyRow[]): string | null {
  let latest: string | null = null;
  for (const r of rows) {
    const m = normalizeDate(r.month);
    if (m && (latest === null || m > latest)) latest = m;
  }
  return latest;
}

/** Turn the tenancy rows into the board for the latest rent period. */
export function buildBoard(rows: TenancyRow[], today: string): BoardData {
  const period = latestPeriod(rows);
  const periodRows = period ? rows.filter((r) => normalizeDate(r.month) === period) : [];

  const tenants: BoardTenant[] = periodRows.map((row) => {
    const { state, balance, invalidReason } = paymentState(row.rent_minor, row.amount_paid_minor);
    const late = daysLate(row.due_date, today);
    return {
      ...row,
      building: (row.building ?? "").trim(),
      tenant_name: (row.tenant_name ?? "").trim(),
      flat: (row.flat ?? "").trim(),
      phone: (row.phone ?? "").trim(),
      stage: (row.stage ?? "").trim(),
      state,
      balance,
      daysLate: state === "paid" || state === "invalid" ? null : late,
      invalidReason,
    };
  });

  const groups = new Map<string, BuildingGroup>();
  for (const t of tenants) {
    let g = groups.get(t.building);
    if (!g) {
      g = { building: t.building, tenants: [], buildingTotal: 0 };
      groups.set(t.building, g);
    }
    g.tenants.push(t);
    if (t.state === "not_paid" || t.state === "part_paid") g.buildingTotal += t.balance;
  }

  const buildings = [...groups.values()];
  const totalToCollect = buildings.reduce((sum, g) => sum + g.buildingTotal, 0);

  let promisedTotal = 0;
  let promisedCount = 0;
  let calledCount = 0;
  let unpaidCount = 0;
  for (const t of tenants) {
    if (t.stage === "Promised") {
      promisedCount += 1;
      promisedTotal += Math.max(t.promise_amount_minor ?? 0, 0);
    } else if (t.stage === "Called") {
      calledCount += 1;
    }
    if (t.state === "not_paid" || t.state === "part_paid") unpaidCount += 1;
  }

  return {
    period,
    buildings,
    totalToCollect,
    promisedTotal,
    promisedCount,
    calledCount,
    unpaidCount,
    tenantCount: tenants.length,
  };
}

/**
 * Parse an optional promise amount typed by the owner ("8,000", "₹8,000", "8000.50")
 * into minor units. Blank -> null. Anything else that is not a positive number -> NaN.
 */
export function parsePromiseAmount(raw: string | null | undefined): number | null {
  if (raw == null) return null;
  const text = String(raw).trim().replace(/[₹,\s]/g, "");
  if (text === "") return null;
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return NaN;
  const [whole, frac = ""] = text.split(".");
  return Number(whole) * 100 + Number(frac.padEnd(2, "0"));
}
