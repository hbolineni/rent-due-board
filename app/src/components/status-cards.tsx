import { SETTING_KEY, SETTING_URL, type BoardState } from "@/lib/board-state";

/**
 * The screens for everything that is not a working board.
 * Each reads differently on purpose: missing setting (names it), Supabase call failed, table empty.
 */

export function SettingMissingCard({ missing }: { missing: string[] }) {
  return (
    <section className="card status-card" data-state="missing-setting" role="alert">
      <p className="status-tag tag-warn">Setup needed</p>
      <h1>A Supabase setting is missing</h1>
      <p>
        The board cannot start because {missing.length === 1 ? "this setting is" : "these settings are"} not set in{" "}
        <code>.env.local</code>:
      </p>
      <ul className="missing-list">
        {missing.map((name) => (
          <li key={name}>
            <code>{name}</code>
          </li>
        ))}
      </ul>
      <p className="muted">Add the missing {missing.length === 1 ? "value" : "values"} from your Supabase project, then restart the dev server.</p>
    </section>
  );
}

export function FetchFailedCard({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <section className="card status-card" data-state="fetch-failed" role="alert">
      <p className="status-tag tag-fail">Connection problem</p>
      <h1>Could not reach Supabase</h1>
      <p>
        The call to Supabase failed: <strong>{message}</strong>
      </p>
      <p className="muted">Nothing on the board was changed. Check your connection, then try again.</p>
      {onRetry ? (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </section>
  );
}

export function EmptyTableCard({ onRetry }: { onRetry?: () => void }) {
  return (
    <section className="card status-card" data-state="empty" role="status">
      <p className="status-tag tag-empty">No rows</p>
      <h1>The tenancies table is empty</h1>
      <p>
        Supabase answered fine, but the <code>tenancies</code> table has no rows yet. Add tenants (or run the demo-data
        migration), then refresh.
      </p>
      {onRetry ? (
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Refresh
        </button>
      ) : null}
    </section>
  );
}

export function LoadingCard() {
  return (
    <section className="card status-card" data-state="loading" aria-live="polite">
      <p className="status-tag tag-empty">Please wait</p>
      <h1>Loading the board…</h1>
      <p className="muted">Reading tenants from Supabase.</p>
    </section>
  );
}

export function StatusPanel({ state, onRetry }: { state: BoardState; onRetry?: () => void }) {
  switch (state.kind) {
    case "missing-setting":
      return <SettingMissingCard missing={state.missing} />;
    case "fetch-failed":
      return <FetchFailedCard message={state.message} onRetry={onRetry} />;
    case "empty":
      return <EmptyTableCard onRetry={onRetry} />;
    case "loading":
      return <LoadingCard />;
    case "ready":
      return null;
  }
}

export const SETTING_NAMES = { url: SETTING_URL, key: SETTING_KEY };
