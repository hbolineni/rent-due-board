import { BoardApp } from "@/components/board-app";

export const dynamic = "force-dynamic";

/**
 * The one screen. The two Supabase settings are read on the server at request time
 * and passed in, so a missing setting is reported by name instead of a blank page.
 * Only the publishable (browser) key is used — there is no service key in this app.
 */
export default function Page() {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").trim();
  const publishableKey = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "").trim();
  return <BoardApp env={{ url, publishableKey }} />;
}
