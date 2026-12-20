import type { TenancyRow } from "./types";

/**
 * Demo rows mirroring public.tenancies for December 2026 (12 tenants, 3 buildings).
 * Hand-computed still-to-collect: 8,000 + 12,000 + 18,000 + 11,000 + 13,000 + 11,000 + 12,500 + 3,500
 * = 89,000.00 -> 8,900,000 minor units. Promised: 8,000.00 -> 800,000 minor units.
 */
export const DEMO_TODAY = "2026-12-20";

function row(partial: Partial<TenancyRow> & Pick<TenancyRow, "id" | "building" | "flat" | "tenant_name" | "phone" | "due_date" | "rent_minor" | "amount_paid_minor" | "status" | "stage">): TenancyRow {
  return {
    month: "2026-12-01",
    promise_date: null,
    promise_amount_minor: null,
    note: null,
    last_action_at: null,
    ...partial,
  };
}

export const DEMO_ROWS: TenancyRow[] = [
  row({ id: "a0000000-0000-4000-8000-000000000001", building: "Sunrise Apartments", flat: "A-101", tenant_name: "Ramesh Kumar", phone: "+91 98765 00001", due_date: "2026-12-05", rent_minor: 1_200_000, amount_paid_minor: 1_200_000, status: "paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000002", building: "Sunrise Apartments", flat: "A-102", tenant_name: "Priya Sharma", phone: "+91 98765 00002", due_date: "2026-12-05", rent_minor: 1_500_000, amount_paid_minor: 700_000, status: "part_paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000003", building: "Sunrise Apartments", flat: "A-103", tenant_name: "Arjun Mehta", phone: "+91 98765 00003", due_date: "2026-12-05", rent_minor: 1_200_000, amount_paid_minor: 0, status: "not_paid", stage: "Called" }),
  row({ id: "a0000000-0000-4000-8000-000000000004", building: "Sunrise Apartments", flat: "A-104", tenant_name: "Fatima Sheikh", phone: "+91 98765 00004", due_date: "2026-12-19", rent_minor: 1_800_000, amount_paid_minor: 0, status: "not_paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000005", building: "Lakeview Flats", flat: "B-201", tenant_name: "Vikram Rao", phone: "+91 98765 00005", due_date: "2026-12-05", rent_minor: 1_400_000, amount_paid_minor: 1_400_000, status: "paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000006", building: "Lakeview Flats", flat: "B-202", tenant_name: "Sneha Patil", phone: "+91 98765 00006", due_date: "2026-12-05", rent_minor: 1_400_000, amount_paid_minor: 1_400_000, status: "paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000007", building: "Lakeview Flats", flat: "B-203", tenant_name: "Imran Qureshi", phone: "+91 98765 00007", due_date: "2026-12-05", rent_minor: 1_600_000, amount_paid_minor: 500_000, status: "part_paid", stage: "Promised", promise_date: "2026-12-22", promise_amount_minor: 800_000, note: "Salary credit on Monday" }),
  row({ id: "a0000000-0000-4000-8000-000000000008", building: "Lakeview Flats", flat: "B-204", tenant_name: "Deepa Nair", phone: "+91 98765 00008", due_date: "2026-12-10", rent_minor: 1_300_000, amount_paid_minor: 0, status: "not_paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000009", building: "Palm Court", flat: "C-301", tenant_name: "Suresh Reddy", phone: "+91 98765 00009", due_date: "2026-12-05", rent_minor: 1_100_000, amount_paid_minor: 1_100_000, status: "paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000010", building: "Palm Court", flat: "C-302", tenant_name: "Ananya Iyer", phone: "+91 98765 00010", due_date: "2026-12-20", rent_minor: 1_100_000, amount_paid_minor: 0, status: "not_paid", stage: "" }),
  row({ id: "a0000000-0000-4000-8000-000000000011", building: "Palm Court", flat: "C-303", tenant_name: "Rajesh Verma", phone: "+91 98765 00011", due_date: "2026-12-05", rent_minor: 1_250_000, amount_paid_minor: 0, status: "not_paid", stage: "Called" }),
  row({ id: "a0000000-0000-4000-8000-000000000012", building: "Palm Court", flat: "C-304", tenant_name: "Kavita Joshi", phone: "+91 98765 00012", due_date: "2026-12-15", rent_minor: 1_250_000, amount_paid_minor: 900_000, status: "part_paid", stage: "" }),
];

/** Two older rows from a previous month, used to prove the board shows only the latest period. */
export const OLDER_ROWS: TenancyRow[] = [
  { ...DEMO_ROWS[1], id: "old-1", month: "2026-11-01", due_date: "2026-11-05", tenant_name: "Old Month Tenant", amount_paid_minor: 0, stage: "" },
  { ...DEMO_ROWS[0], id: "old-2", month: "2026-10-01", due_date: "2026-10-05", tenant_name: "Older Month Tenant", stage: "" },
];
