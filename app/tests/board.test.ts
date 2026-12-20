import { describe, expect, it } from "vitest";
import {
  buildBoard,
  daysLate,
  latestPeriod,
  normalizeDate,
  parsePromiseAmount,
  paymentState,
  todayIso,
} from "@/lib/board";
import { DEMO_ROWS, DEMO_TODAY, OLDER_ROWS } from "@/lib/fixture";

describe("paymentState", () => {
  it("paid when amount paid equals rent", () => {
    expect(paymentState(1_500_000, 1_500_000)).toMatchObject({ state: "paid", balance: 0, invalidReason: null });
  });
  it("part paid when one paise short or partially paid", () => {
    expect(paymentState(1_500_000, 1_499_900)).toMatchObject({ state: "part_paid", balance: 100 });
    expect(paymentState(1_500_000, 700_000)).toMatchObject({ state: "part_paid", balance: 800_000 });
  });
  it("not paid when nothing paid", () => {
    expect(paymentState(1_200_000, 0)).toMatchObject({ state: "not_paid", balance: 1_200_000 });
  });
  it("overpayment is paid with zero balance", () => {
    expect(paymentState(1_200_000, 1_300_000)).toMatchObject({ state: "paid", balance: 0 });
  });
  it("invalid rows are never paid and never counted", () => {
    expect(paymentState(0, 0).state).toBe("invalid");
    expect(paymentState(-5, 0).state).toBe("invalid");
    expect(paymentState(1_200_000, -1).state).toBe("invalid");
    expect(paymentState(null as unknown as number, 100).state).toBe("invalid");
    expect(paymentState(1_200_000, undefined as unknown as number).state).toBe("invalid");
  });
});

describe("dates and days late", () => {
  it("counts calendar days from the due date", () => {
    expect(daysLate("2026-12-05", "2026-12-20")).toBe(15);
    expect(daysLate("2026-12-19", "2026-12-20")).toBe(1);
    expect(daysLate("2026-12-20", "2026-12-20")).toBe(0);
    expect(daysLate("2026-12-25", "2026-12-20")).toBe(0);
  });
  it("returns null for missing or impossible dates", () => {
    expect(daysLate(null, "2026-12-20")).toBeNull();
    expect(daysLate("2026-02-30", "2026-12-20")).toBeNull();
    expect(daysLate("2026-12-05", "nope")).toBeNull();
  });
  it("normalizeDate validates ISO dates", () => {
    expect(normalizeDate("2026-12-05")).toBe("2026-12-05");
    expect(normalizeDate("2026-13-01")).toBeNull();
    expect(normalizeDate("")).toBeNull();
  });
  it("todayIso formats the local calendar date", () => {
    expect(todayIso(new Date(2026, 11, 20, 9, 30))).toBe("2026-12-20");
    expect(todayIso(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("buildBoard — the 12-tenant demo (hand-computed oracle)", () => {
  const board = buildBoard(DEMO_ROWS, DEMO_TODAY);

  it("shows the latest rent period only", () => {
    expect(board.period).toBe("2026-12-01");
    expect(board.tenantCount).toBe(12);
    expect(board.buildings.map((b) => b.building)).toEqual(["Sunrise Apartments", "Lakeview Flats", "Palm Court"]);
    expect(board.buildings.map((b) => b.tenants.length)).toEqual([4, 4, 4]);
  });

  it("states: 4 paid, 3 part paid, 5 not paid; 8 of 12 still owe", () => {
    const all = board.buildings.flatMap((b) => b.tenants);
    expect(all.filter((t) => t.state === "paid").length).toBe(4);
    expect(all.filter((t) => t.state === "part_paid").length).toBe(3);
    expect(all.filter((t) => t.state === "not_paid").length).toBe(5);
    expect(board.unpaidCount).toBe(8);
  });

  it("still to collect equals the hand-summed 89,000.00 (typed by hand, not computed by the code)", () => {
    // 8000 + 12000 + 18000 + 11000 + 13000 + 11000 + 12500 + 3500 = 89000
    expect(board.totalToCollect).toBe(8_900_000);
  });

  it("building subtotals are 38,000 / 24,000 / 27,000", () => {
    expect(board.buildings.map((b) => b.buildingTotal)).toEqual([3_800_000, 2_400_000, 2_700_000]);
  });

  it("promised total is kept outside still-to-collect: 8,000 from 1 promise, 2 called", () => {
    expect(board.promisedTotal).toBe(800_000);
    expect(board.promisedCount).toBe(1);
    expect(board.calledCount).toBe(2);
  });

  it("days late: paid shows none; unpaid count from the due date", () => {
    const byName = Object.fromEntries(board.buildings.flatMap((b) => b.tenants).map((t) => [t.tenant_name, t]));
    expect(byName["Ramesh Kumar"].daysLate).toBeNull();
    expect(byName["Priya Sharma"].daysLate).toBe(15);
    expect(byName["Fatima Sheikh"].daysLate).toBe(1);
    expect(byName["Deepa Nair"].daysLate).toBe(10);
    expect(byName["Ananya Iyer"].daysLate).toBe(0);
    expect(byName["Kavita Joshi"].daysLate).toBe(5);
  });

  it("a promise changes the promised figure and stage counts, never still-to-collect", () => {
    const changed = DEMO_ROWS.map((r) =>
      r.tenant_name === "Fatima Sheikh"
        ? { ...r, stage: "Promised", promise_date: "2026-12-24", promise_amount_minor: 500_000 }
        : r,
    );
    const b2 = buildBoard(changed, DEMO_TODAY);
    expect(b2.totalToCollect).toBe(8_900_000);
    expect(b2.promisedTotal).toBe(1_300_000);
    expect(b2.promisedCount).toBe(2);
  });

  it("ignores older months when newer rows exist, and keeps them untouched", () => {
    const withOld = buildBoard([...OLDER_ROWS, ...DEMO_ROWS], DEMO_TODAY);
    expect(withOld.period).toBe("2026-12-01");
    expect(withOld.tenantCount).toBe(12);
    expect(withOld.totalToCollect).toBe(8_900_000);
    expect(latestPeriod(DEMO_ROWS)).toBe("2026-12-01");
    expect(latestPeriod([...OLDER_ROWS, ...DEMO_ROWS])).toBe("2026-12-01");
    expect(latestPeriod(OLDER_ROWS)).toBe("2026-11-01");
    expect(latestPeriod([])).toBeNull();
  });

  it("an empty list gives an empty board", () => {
    const b = buildBoard([], DEMO_TODAY);
    expect(b.tenantCount).toBe(0);
    expect(b.totalToCollect).toBe(0);
    expect(b.period).toBeNull();
  });

  it("invalid rows are flagged and excluded from every total", () => {
    const rows = [
      { ...DEMO_ROWS[1], id: "bad-1", tenant_name: "Bad Paid", rent_minor: 0, amount_paid_minor: 0 },
      { ...DEMO_ROWS[1], id: "bad-2", tenant_name: "Negative", amount_paid_minor: -1 },
      { ...DEMO_ROWS[1], id: "ok-1", tenant_name: "Good", rent_minor: 1_000_000, amount_paid_minor: 0 },
    ];
    const b = buildBoard(rows, DEMO_TODAY);
    const all = Object.fromEntries(b.buildings.flatMap((g) => g.tenants).map((t) => [t.tenant_name, t]));
    expect(all["Bad Paid"].state).toBe("invalid");
    expect(all["Negative"].state).toBe("invalid");
    expect(all["Bad Paid"].daysLate).toBeNull();
    expect(all["Good"].state).toBe("not_paid");
    expect(b.totalToCollect).toBe(1_000_000);
  });

  it("the amount columns win over a stale status column", () => {
    const rows = [{ ...DEMO_ROWS[1], status: "paid" }]; // Priya actually paid only 7,000 of 15,000
    const b = buildBoard(rows, DEMO_TODAY);
    expect(b.buildings[0].tenants[0].state).toBe("part_paid");
    expect(b.totalToCollect).toBe(800_000);
  });
});

describe("parsePromiseAmount", () => {
  it("parses blanks, commas, rupee sign and decimals", () => {
    expect(parsePromiseAmount("")).toBeNull();
    expect(parsePromiseAmount("   ")).toBeNull();
    expect(parsePromiseAmount("8,000")).toBe(800_000);
    expect(parsePromiseAmount("₹8,000")).toBe(800_000);
    expect(parsePromiseAmount("8000.50")).toBe(800_050);
    expect(parsePromiseAmount("1,23,456")).toBe(12_345_600);
  });
  it("returns NaN for junk and negative values", () => {
    expect(Number.isNaN(parsePromiseAmount("abc") as number)).toBe(true);
    expect(Number.isNaN(parsePromiseAmount("-5") as number)).toBe(true);
    expect(Number.isNaN(parsePromiseAmount("8.999") as number)).toBe(true);
  });
});
