import type { TenancyRow } from "./types";

export const SETTING_URL = "NEXT_PUBLIC_SUPABASE_URL";
export const SETTING_KEY = "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY";

export type EnvSettings = {
  url?: string | null;
  publishableKey?: string | null;
};

export type BoardState =
  | { kind: "missing-setting"; missing: string[] }
  | { kind: "loading" }
  | { kind: "fetch-failed"; message: string }
  | { kind: "empty" }
  | { kind: "ready"; rows: TenancyRow[] };

/** Names of the settings that are absent or blank. Empty array when both are present. */
export function missingSettings(env: EnvSettings): string[] {
  const missing: string[] = [];
  if (!env.url || !env.url.trim()) missing.push(SETTING_URL);
  if (!env.publishableKey || !env.publishableKey.trim()) missing.push(SETTING_KEY);
  return missing;
}

/** The state the screen starts in: missing-setting (naming the setting) or loading. */
export function initialState(env: EnvSettings): BoardState {
  const missing = missingSettings(env);
  return missing.length > 0 ? { kind: "missing-setting", missing } : { kind: "loading" };
}

/** Classify the outcome of the Supabase call into the three non-ready states or ready. */
export function classifyResult(result: { rows?: TenancyRow[] | null; error?: string | null }): BoardState {
  const error = (result.error ?? "").trim();
  if (error) return { kind: "fetch-failed", message: error };
  const rows = result.rows ?? [];
  if (rows.length === 0) return { kind: "empty" };
  return { kind: "ready", rows };
}

export function errorMessage(err: unknown): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === "string" && err.trim()) return err.trim();
  return "Unknown network error";
}
