import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StatusPanel } from "@/components/status-cards";
import type { BoardState } from "@/lib/board-state";

/** Render a state the same way the page renders it, without any server. */
function html(state: BoardState): string {
  return renderToStaticMarkup(<StatusPanel state={state} />);
}

describe("the three failure states read differently on screen", () => {
  const missingUrl = html({ kind: "missing-setting", missing: ["NEXT_PUBLIC_SUPABASE_URL"] });
  const missingKey = html({ kind: "missing-setting", missing: ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] });
  const missingBoth = html({ kind: "missing-setting", missing: ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"] });
  const failed = html({ kind: "fetch-failed", message: "Failed to fetch" });
  const empty = html({ kind: "empty" });
  const loading = html({ kind: "loading" });

  it("missing setting: names the exact setting that is missing", () => {
    expect(missingUrl).toContain("A Supabase setting is missing");
    expect(missingUrl).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(missingUrl).not.toContain("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");

    expect(missingKey).toContain("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
    expect(missingKey).not.toContain("NEXT_PUBLIC_SUPABASE_URL");

    expect(missingBoth).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(missingBoth).toContain("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  });

  it("Supabase call failed: says the call failed and shows the message", () => {
    expect(failed).toContain("Could not reach Supabase");
    expect(failed).toContain("The call to Supabase failed");
    expect(failed).toContain("Failed to fetch");
    expect(failed).not.toContain("is missing");
    expect(failed).not.toContain("is empty");
  });

  it("empty table: says Supabase answered but the table has no rows", () => {
    expect(empty).toContain("The tenancies table is empty");
    expect(empty).toContain("tenancies");
    expect(empty).not.toContain("Could not reach Supabase");
    expect(empty).not.toContain("is missing");
  });

  it("each state carries its own data-state marker and heading (never the same blank page)", () => {
    expect(missingUrl).toContain('data-state="missing-setting"');
    expect(failed).toContain('data-state="fetch-failed"');
    expect(empty).toContain('data-state="empty"');
    expect(loading).toContain('data-state="loading"');
    const headings = [
      (missingBoth.match(/<h1>([^<]+)<\/h1>/) || [])[1],
      (failed.match(/<h1>([^<]+)<\/h1>/) || [])[1],
      (empty.match(/<h1>([^<]+)<\/h1>/) || [])[1],
      (loading.match(/<h1>([^<]+)<\/h1>/) || [])[1],
    ];
    expect(new Set(headings).size).toBe(4);
  });

  it("ready renders nothing (the board takes over)", () => {
    expect(html({ kind: "ready", rows: [] })).toBe("");
  });
});
