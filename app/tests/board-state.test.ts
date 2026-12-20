import { describe, expect, it } from "vitest";
import {
  classifyResult,
  errorMessage,
  initialState,
  missingSettings,
  SETTING_KEY,
  SETTING_URL,
} from "@/lib/board-state";
import { DEMO_ROWS } from "@/lib/fixture";

describe("missingSettings — names the setting that is missing", () => {
  it("both missing", () => {
    expect(missingSettings({ url: "", publishableKey: "" })).toEqual([SETTING_URL, SETTING_KEY]);
    expect(missingSettings({})).toEqual([SETTING_URL, SETTING_KEY]);
  });
  it("only the URL is missing", () => {
    expect(missingSettings({ url: "  ", publishableKey: "sb_publishable_x" })).toEqual(["NEXT_PUBLIC_SUPABASE_URL"]);
  });
  it("only the publishable key is missing", () => {
    expect(missingSettings({ url: "https://x.supabase.co", publishableKey: "" })).toEqual([
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    ]);
  });
  it("nothing missing", () => {
    expect(missingSettings({ url: "https://x.supabase.co", publishableKey: "sb_publishable_x" })).toEqual([]);
  });
});

describe("initialState", () => {
  it("is missing-setting (with names) when a setting is absent, loading otherwise", () => {
    expect(initialState({ url: "", publishableKey: "k" })).toEqual({
      kind: "missing-setting",
      missing: ["NEXT_PUBLIC_SUPABASE_URL"],
    });
    expect(initialState({ url: "https://x.supabase.co", publishableKey: "k" })).toEqual({ kind: "loading" });
  });
});

describe("classifyResult — failed call vs empty table vs ready", () => {
  it("an error from Supabase is fetch-failed, even if rows are also present", () => {
    expect(classifyResult({ error: "Invalid API key" })).toEqual({ kind: "fetch-failed", message: "Invalid API key" });
    expect(classifyResult({ rows: DEMO_ROWS, error: "timeout" })).toEqual({ kind: "fetch-failed", message: "timeout" });
  });
  it("no error and no rows is empty", () => {
    expect(classifyResult({ rows: [], error: null })).toEqual({ kind: "empty" });
    expect(classifyResult({ rows: null, error: null })).toEqual({ kind: "empty" });
  });
  it("rows without an error is ready", () => {
    const res = classifyResult({ rows: DEMO_ROWS, error: null });
    expect(res.kind).toBe("ready");
    if (res.kind === "ready") expect(res.rows).toHaveLength(12);
  });
});

describe("errorMessage", () => {
  it("reads Errors, strings and unknown values", () => {
    expect(errorMessage(new Error("Failed to fetch"))).toBe("Failed to fetch");
    expect(errorMessage("  network down ")).toBe("network down");
    expect(errorMessage(null)).toBe("Unknown network error");
  });
});
