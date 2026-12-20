# Rent due board

One page a building owner opens each morning: every building and its tenants as **Paid**, **Part paid** or **Not paid**, the **total still to collect**, each row's phone number and days late, and two actions — **Log call** / **Log promise** — that move the tenant's chase stage and update the promised figure, all stored in Supabase.

Built from `../PRD.md`, `../TECH-STACK.md`, `../IMPLEMENTATION-PLAN.md`, then simplified to the final brief: one main screen, data in Supabase (table `public.tenancies`), publishable (browser) key only.

## Run

```powershell
npm run dev        # http://localhost:3000
npm test           # 36 unit tests (money/date rules, state logic, the three failure screens)
npm run build
node scripts/contrast.mjs       # WCAG AA ratios (18/18)
node scripts/verify-ui.mjs      # 375 + 1440 checks, live Supabase read/write (dev server must be up)
```

`.env.local` (never committed) holds only:

```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

The server page reads these at request time and passes them to the client board, so a missing setting is reported by name.

## Supabase

- Project: `rent-board` (ref `zfniyibpimktkshztkue`, region `ap-south-1`). One project only.
- Table: `public.tenancies` — `id` (uuid, default `gen_random_uuid()`), `created_at` (default `now()`), `building`, `flat`, `tenant_name`, `phone`, `month` (rent period, first of month), `due_date`, `rent_minor`, `amount_paid_minor`, `status`, `stage`, `promise_date`, `promise_amount_minor`, `note`, `last_action_at`.
- RLS is on; policies allow **anyone (anon and authenticated) to select, insert, update and delete every row** of `tenancies`, and the migration grants `select, insert, update, delete` on the table to `anon, authenticated`. In plain words: anyone holding the publishable key (which is public in the browser) can read, add, change and delete every tenant record in this table. That is fine for a demo; a real deployment needs sign-in and per-owner policies.
- Migration applied with the Supabase MCP `apply_migration` tool: `supabase/migrations/20261220_rent_due_board.sql` (columns, policies, grants, 12 demo rows for December 2026).
- Demo data: 3 buildings (Lakeview Flats, Palm Court, Sunrise Apartments), 12 tenants, 4 paid / 3 part paid / 5 not paid, **still to collect ₹89,000**, **promised ₹8,000 (1 promise)**, 2 called. Older October rows already in the table are left untouched; the board shows only the latest rent period (December 2026).

## How it works

- `src/app/page.tsx` — the one screen; reads the two env settings on the server.
- `src/components/board-app.tsx` — browser client: `@supabase/supabase-js` with the publishable key, reads `tenancies`, handles log call / log promise, refresh.
- `src/lib/board.ts` — pure rules: payment state from rent vs paid, days late from due date, still-to-collect total (unpaid balances only), promised total kept outside it, latest-period selection, promise-amount parsing.
- `src/lib/board-state.ts` — the state machine behind the three failure screens: `missing-setting` (names the exact setting), `fetch-failed` (shows Supabase's error message), `empty` (table has no rows), plus `ready`.
- `src/components/status-cards.tsx` — the distinct screens for those states.
- `src/components/board-view.tsx` — the board: brand band with total and stat chips, building sections, tenant rows, phone links, state pills, stage chips, Log call button and Log promise form.
- `tests/` — 36 tests: rules (hand-typed oracle ₹89,000), board-state classifier, and render tests proving the three failure screens read differently (no server needed).
- `supabase/migrations/20261220_rent_due_board.sql` — the schema + policies + grants + demo rows.

## Failure states (tested without a server)

| State | Screen heading | Test |
|---|---|---|
| Setting missing | "A Supabase setting is missing" + the setting's name (`NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) | `tests/board-state.test.ts`, `tests/status-cards.test.tsx` |
| Supabase call failed | "Could not reach Supabase" + the error message + Try again | same |
| Table empty | "The tenancies table is empty" | same |

## Deploying later (Vercel)

Vercel CLI is logged in (`hbolineni`). From `app/`: `vercel` → set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the project → `vercel --prod`. No code change: it is a standard Next.js app.
