export type PaymentState = "paid" | "part_paid" | "not_paid" | "invalid";

/** One row of public.tenancies as returned by Supabase. */
export type TenancyRow = {
  id: string;
  created_at?: string;
  building: string;
  flat: string;
  tenant_name: string;
  phone: string | null;
  /** Rent period, first day of the month (YYYY-MM-DD). */
  month: string;
  /** Date rent was due (YYYY-MM-DD). */
  due_date: string | null;
  /** Rent due in minor units (paise). */
  rent_minor: number;
  /** Amount received in minor units (paise). */
  amount_paid_minor: number;
  status?: string;
  /** Chase stage: "", "Called" or "Promised". */
  stage: string | null;
  promise_date: string | null;
  promise_amount_minor: number | null;
  note: string | null;
  last_action_at: string | null;
};

export type BoardTenant = TenancyRow & {
  state: PaymentState;
  /** Unpaid balance in minor units; 0 for paid or invalid rows. */
  balance: number;
  daysLate: number | null;
  invalidReason: string | null;
};

export type BuildingGroup = {
  building: string;
  tenants: BoardTenant[];
  buildingTotal: number;
};

export type BoardData = {
  period: string | null;
  buildings: BuildingGroup[];
  /** Still to collect: unpaid balances of not-paid and part-paid tenants. */
  totalToCollect: number;
  /** Promised to pay: sum of promise amounts on tenants whose stage is Promised (kept outside the total). */
  promisedTotal: number;
  promisedCount: number;
  calledCount: number;
  unpaidCount: number;
  tenantCount: number;
};
