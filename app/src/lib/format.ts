const CURRENCY = "INR";
const LOCALE = "en-IN";

export function formatMoney(minor: number, currency: string = CURRENCY, locale: string = LOCALE): string {
  const major = minor / 100;
  const hasFraction = minor % 100 !== 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: hasFraction ? 2 : 0,
      maximumFractionDigits: hasFraction ? 2 : 0,
    }).format(major);
  } catch {
    return `${major.toFixed(hasFraction ? 2 : 0)} ${currency}`;
  }
}

export function formatDate(iso: string | null | undefined, locale: string = LOCALE): string {
  if (!iso) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  try {
    const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
  } catch {
    return iso;
  }
}

/** "2026-12-01" -> "December 2026". */
export function periodLabel(iso: string | null | undefined): string {
  if (!iso) return "No rent period";
  const m = /^(\d{4})-(\d{2})/.exec(iso);
  if (!m) return iso;
  try {
    const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, 1, 12));
    return new Intl.DateTimeFormat(LOCALE, { month: "long", year: "numeric", timeZone: "UTC" }).format(date);
  } catch {
    return iso;
  }
}

export function stateLabel(state: string): string {
  switch (state) {
    case "paid":
      return "Paid";
    case "part_paid":
      return "Part paid";
    case "not_paid":
      return "Not paid";
    default:
      return "Invalid row";
  }
}

export function daysLateLabel(days: number | null, state: string, dueDate?: string | null): string {
  if (state === "paid") return "Paid in full";
  if (state === "invalid") return "Not counted in the total";
  if (days === null) return dueDate ? "Due date unreadable" : "No due date";
  const due = dueDate ? `Due ${formatDate(dueDate)}` : "Due date";
  if (days === 0) return `${due} · due today or not yet late`;
  return `${due} · ${days === 1 ? "1 day late" : `${days} days late`}`;
}

export function formatClock(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).format(now);
}
