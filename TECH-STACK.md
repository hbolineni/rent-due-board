# TECH STACK — Rent due board

**Status: current as of 20 Dec 2026.** Inputs: `PRD.md` (DRAFT; 2 of its 20
open questions are answered by the client — OPEN-1 and OPEN-11) and the stated
scale: **100 users**. This document answers one question: *what do we build it
with, and why that?*

*Scope reminder from the PRD: the owner's spreadsheet is the system of record;
the board reads it fresh on every open and writes logged actions back to it.
Both of those were already decided before this document.*

---

## 0. The answer in one table

| Layer | MVP choice | Constraint that forced it |
|---|---|---|
| Database | **Supabase Postgres**, one project (Free → Pro) | "One Supabase project only" rule; app state needs a home that is not the tenant record (links, tokens, idempotency); free tier covers 100 users by a factor of 100+ |
| Authentication | **Supabase Auth, Google provider**, one OAuth grant that also carries the Sheets scope | Owners already have a Google account (their records sit in a Google Sheet); the board needs a Google token to read/write that sheet; one sign-in instead of two; no email delivery vendor needed |
| Frontend framework | **Next.js (App Router), React, TypeScript, Tailwind CSS** | One codebase for the phone page and the server functions; server-side rendering so tokens and keys never reach the browser; Vercel is named in the brief and Next.js is its native framework |
| Hosting | **Vercel** — Hobby now, Pro at the first commercial owner | Named in the brief; free tier is ~10–50× above what 100 users consume; Hobby's commercial-use terms are the real limit, not traffic |
| Server functions | **Next.js Server Actions + one Route Handler**, running as Vercel Functions (Node runtime, one region) | Every secret (Google tokens, service key, encryption key) must stay server-side; one function per board open; no second server to operate |
| The record | **Owner's Google Sheet** via **Google Sheets API v4** — one batched read per open, atomic batched writes | PRD scope 7–8 and A-9/A-10: records live in the sheet; board matches the sheet on every open; Sheets API is free and its 300 req/min quota is 3× a worst-case 100-user morning |
| Backend-as-a-service | **Supabase, one project only** — Auth + Postgres with RLS (no separate dev project) | Rule from the brief; the app's own data is small and re-creatable, so one project is genuinely safe here (section 4) |
| UI layer | Tailwind CSS v4, `next/font` (two fonts), inline SVG icons, native `<details>`, no component library | Phone-first one-page board; two fonts and one radius per `AGENTS.md` 3c; no brand kit exists yet [PRD A-14] |
| Tests | Vitest for the money/date rules + a small Playwright smoke test on a 375 px viewport | PRD metrics 4, 5, 8, 13 are arithmetic claims: they must be tested, not eyeballed |

---

## 1. The shape of the thing

```
Phone / computer (browser)
        │  HTTPS
        ▼
Vercel — Next.js app (one region)
  ├── page (server-rendered board, phone-first)
  ├── Server Action  "log a call / log a promise"
  └── Route Handler  /auth/callback, /api/health
        │                                   │
        ▼                                   ▼
Supabase (one project)                  Google APIs
  Auth: who is signed in                 OAuth: exchange refresh token for access token
  Postgres: the app's own small state    Sheets API: read the owner's sheet, write a logged action
  (profiles, sheet_connections,
   action_attempts)
        │
        ▼
The owner's Google Sheet  ← the system of record for tenants, money, stages
```

**Who is a "user" here.** 100 users = 100 owner accounts. Each owner is their
own tenant of the app: one Google account, one spreadsheet, one board. Nobody
sees another owner's rows or sheet. *(PRD OPEN-17 — one owner per board or
several co-owners on one board — is still open. This design takes the shape
that is safe either way: every account owns its own data; if co-owners must
share a board, a `board_members` table is added additively in Phase 3.)*

**What lives where — the split that everything depends on**

| Data | Home | Why |
|---|---|---|
| Buildings, tenants, phone numbers, rent due, amount paid, due date, current stage, action rows | **Owner's Google Sheet** | PRD A-9, scope 7–8: the sheet is the record; the owner can open, edit and export it |
| Who the owner is, their timezone and currency | Supabase `profiles` | Not tenant data; needed to render dates and money |
| Which spreadsheet belongs to which owner, tab/column mapping, encrypted Google refresh token | Supabase `sheet_connections` | Tokens and mapping cannot live in the sheet — the board has to find the sheet before it can read it |
| One row per attempted write, keyed by a client-generated id | Supabase `action_attempts` | Makes a double-tap or a phone retry write **one** action row, not two; not tenant data |

---

## 2. Scale arithmetic for 100 users

Assumptions: 100 owner accounts; each opens the board 6 times a day; each
logged action is 5 per owner per day. Per month: ~18,000 board opens, ~15,000
logged actions, ~33,000 server-function invocations.

| Resource | Need at 100 users | Free allowance (checked 20 Dec 2026) | Headroom |
|---|---|---|---|
| Vercel Function invocations | ~33,000 / mo | 1,000,000 / mo (Hobby) | ~30× |
| Vercel Active CPU | ~0.5–1.5 CPU-hr / mo (≈ 0.05–0.15 s CPU per invocation) | 4 CPU-hr / mo (Hobby) | ~3–8× |
| Vercel Fast Data Transfer | ~2 GB / mo (page ~80 KB gzip + JSON) | 100 GB / mo (Hobby) | ~50× |
| Vercel function duration | ≤ 5 s per open (one Sheets call + one DB query) | 300 s max (Hobby) | no risk |
| Supabase DB size | < 50 MB (rows are a few hundred bytes × 100 owners + pruned attempts) | 500 MB (Free) | ~10× |
| Supabase egress | ~70 MB / mo | 5 GB / mo (Free) | ~70× |
| Supabase MAU | 100 | 50,000 (Free) | 500× |
| Google Sheets reads | ~600 / day; worst-case morning burst 100 in one minute | 300 / min per project, 60 / min per user (free, no daily cap) | worst burst at 33% of quota; a batch read counts as **one** request |
| Google Sheets writes | ~500 / day; burst < 100 / min | 300 / min per project (free) | 3× at the theoretical worst burst |

Verdict: **the free tier holds 100 users comfortably on every meter except the
two non-meter limits in section 6** (Vercel's commercial-use terms and Google's
OAuth publishing status). Nothing in the arithmetic requires a cache, a queue,
a replica, or a separate service.

---

## 3. Layer by layer: choice, constraint, rejected

### 3.1 Database — Supabase Postgres (one project)

- **Choice:** one Supabase project holds the app's own state in three small
  tables (`profiles`, `sheet_connections`, `action_attempts`) with Row Level
  Security default-deny. Tenant/rent records stay in the Google Sheet (section 1).
  The Google refresh token is stored **encrypted from day one** with
  AES-256-GCM using a key that lives only in Vercel's server environment, so
  the database row alone is useless.
- **Constraint:** the "one Supabase project only" rule; Supabase Auth brings a
  Postgres with RLS at no extra vendor; the app needs somewhere durable to put
  identity, the sheet link and the token, and the sheet cannot hold those.
- **Rejected:**
  - *Postgres holding the tenant records too, with the sheet as an export* —
    contradicts the PRD (sheet is the record, A-9) and reverses the most
    expensive decision later. No.
  - *Sheet as the only store (token in a hidden tab)* — a Google token in the
    owner's own spreadsheet is visible to the owner, and the sheet cannot do
    row-level security or a unique key for idempotency.
  - *SQLite/Turso, Neon, Firebase, MongoDB* — a second vendor beside Supabase,
    against the one-project rule, or wrong data model for no gain.
  - *A second Supabase project for staging* — forbidden by the brief; section 4
    shows the isolation rule used instead.

### 3.2 Authentication — Supabase Auth, Google provider, Sheets scope in the same grant

- **Choice:** "Continue with Google" via Supabase Auth (`@supabase/ssr`, PKCE,
  server-side cookies). The OAuth request asks for `openid email profile` **and**
  `https://www.googleapis.com/auth/spreadsheets` with `access_type=offline` and
  `prompt=consent`. The `/auth/callback` route captures the
  `provider_refresh_token`, encrypts it, and writes `sheet_connections`. The
  board never asks the owner for a password and never sees a token in the browser.
- **Constraint:** the owner's records already live in a Google Sheet, so the
  owner has a Google account and the app needs a Google grant; one consent
  screen is the fewest steps an owner can be asked for; no email is ever sent,
  so no SMTP vendor is needed.
- **Rejected:**
  - *Supabase email magic link + a second "Connect Google Sheet" button* — two
    sign-in flows and Supabase's built-in email sender is rate-limited for real
    use, needing a third vendor (e.g. Resend) just to log in.
  - *Email + password* — password resets need the same email vendor; more
    friction for an owner opening the board at 7am.
  - *Shared secret link (no accounts)* — fails OPEN-13: tenant names and phone
    numbers would be visible to anyone holding the link, and one owner could
    not be isolated from another.
  - *Clerk / Auth0 / custom JWT auth* — another vendor above what a Google
    provider with two free tiers already gives; custom auth is a security
    liability written from scratch.
- **Consequence to plan around (section 6):** while the Google OAuth app is in
  "Testing" status, only listed test users can sign in and their refresh tokens
  expire after **7 days**. That is fine for tonight's pilot and not fine for 100
  owners — publish the app (and verify it) before real onboarding. Console
  setting, no code change.

### 3.3 Frontend framework — Next.js (App Router) + React + TypeScript + Tailwind CSS

- **Choice:** Next.js App Router, server components for the board, Server
  Actions for the two actions, TypeScript strict, Tailwind CSS v4. Fonts via
  `next/font` (one display, one body — neither Inter, Roboto, Arial nor the
  system default). Icons are inline SVG (the three status marks and the two
  action icons). No client state library: the page is server-rendered and
  `useOptimistic` covers the sub-second wait while a tap saves.
- **Constraint:** one deployable does both the screen and the secret-holding
  server code; the phone must paint the list in ≤ 3 s (PRD metric 11) — server
  rendering means the list arrives as HTML after one Sheets read, with no
  client-side fetch waterfall; the owner is on a mid-range phone on mobile data,
  so the bundle stays small (one page, no component library).
- **Rejected:**
  - *Vite SPA + separate API server* — two deployments, CORS, and the browser
    would need a token strategy it should never have.
  - *Plain server-rendered HTML + htmx* — workable, but no first-party Supabase
    auth helpers and more hand-rolled session code for zero gain at this size.
  - *SvelteKit or Remix* — equally capable; rejected only because Next.js is the
    native Vercel runtime and has the most documented Supabase/Sheets patterns,
    so the agent spends its minutes on the board, not on wiring.
  - *A component library (MUI, Chakra, shadcn/ui)* — one screen with three
    pills and two buttons does not need one; it costs bundle size and a
    second design language beside the brand rules.
  - *Redux / Zustand / React Query* — there is no client cache to manage; the
    page is re-read from the sheet on every open by design.

### 3.4 Hosting — Vercel (Hobby → Pro)

- **Choice:** the Next.js app on Vercel, one project, deployed from Git on push.
  Functions pinned to one region (the one nearest the pilot owner; Supabase
  project created in the same region at Step 1). `.vercel.app` domain at first;
  a custom domain is a later config switch.
- **Constraint:** Vercel is named in the brief; the Hobby free tier covers the
  100-user arithmetic in section 2 with wide headroom; Git-push deploys give
  every step in the plan a URL that opens on a phone immediately.
- **Rejected:**
  - *Cloudflare Workers/Pages* — has a more permissive commercial free tier,
    but it is not what the brief names, splits the runtime from Next.js, and
    adds a second deployment model to learn for no feature gain.
  - *Netlify* — same shape as Vercel, no reason to deviate from the brief.
  - *A $5 VPS (Node + reverse proxy)* — works, but TLS renewal, patching,
    process supervision and backups become the owner's problem; the hosting
    brief was explicitly a platform.
  - *Hosting the page inside Supabase* — Supabase is the backend here; serving
    Next.js from it is not what it is for.
- **One honesty note:** Vercel's Hobby plan is intended for non-commercial,
  personal use under its fair-use terms (section 6). Run the pilot on Hobby;
  move to Pro ($20/month, one developer seat) at the first real owner.

### 3.5 Server functions — Next.js Server Actions + one Route Handler, on Vercel Functions (Node runtime)

- **Choice:** 
  - `loadBoard(owner)` — called by the board page on every open: read session →
    read `sheet_connections` (service-role client, server-only) → refresh the
    Google access token → **one** `spreadsheets.values.batchGet` covering the
    Tenants and Actions tabs → compute per-tenant state, days late, and the
    total in a pure module → return rows to the server component.
  - `logAction(tenantKey, action, payload)` — a Server Action: validate against
    a fresh read of the sheet → insert into `action_attempts` keyed by a
    client-generated UUID (unique index; a replay returns "already done" and
    changes nothing) → refresh token → **one** atomic `spreadsheets.values.batchUpdate`
    (append the Actions row and set the tenant's Stage cell) → re-read and
    return the fresh board. Atomic on the Sheets side means a half-written
    action is not possible.
  - `/auth/callback` (Route Handler) and `/api/health` (Route Handler).
- **Constraint:** every secret stays server-side; one Sheets call per board
  open keeps the free quota in section 2 safe; writes must be idempotent and
  atomic because a phone will double-fire taps and the sheet cannot have a
  duplicate "call" row (PRD metric 7 and the A-12 guard).
- **Rejected:**
  - *Supabase Edge Functions* — a second deployment surface (Deno) beside
    Vercel, same job; no reason to run two function products.
  - *A separate Express/Fastify server* — a third host to pay for and operate.
  - *Calling Google from the browser* — would expose the owner's Google token
    to the page; also CORS.
  - *Vercel Cron to sync the sheet into Postgres* — Hobby cron is daily (not
    "each morning"), and it would put a second copy of tenant data in Postgres,
    breaking A-9/A-10. The fresh-read-per-open is the design, not a shortcut.

### 3.6 What the PRD's features specifically demand

- **Google Sheets API v4 (reading and writing the owner's sheet).**
  - Template contract (default, to be locked at Step 3; adapted per owner via
    a mapping stored in `sheet_connections`): tab **`Tenants`** — columns
    `Building | Tenant | Phone | Rent Due | Amount Paid | Due Date | Stage`;
    tab **`Actions`** — `When | Building | Tenant | Action | Stage | Promise Date | Promise Amount | By`.
    A template spreadsheet is provided to owners ("Make a copy"); an owner's
    existing sheet is mapped by header name at connect time, so OPEN-18 is a
    data-mapping task, not a code change.
  - Reads: `values.batchGet` (one request for both tabs). Writes:
    `values.batchUpdate` (one atomic request). On HTTP 429, one exponential
    backoff retry; then a plain error message.
  - The owner never has to make the sheet public: access is with the owner's
    own OAuth grant.
  - **Rejected:** Apps Script as the backend (logic in the sheet is invisible
    to tests and cannot be versioned properly); a service account added to
    every sheet (owner must share their sheet with a robot account; less
    natural than signing in); CSV export polling (no writes, no freshness).
- **Money arithmetic.** Integer minor units in code (paisa/cents), never floats;
  one parser for sheet cells (handles `1,200`, `₹1,200`, `1200`); one formatter
  via `Intl.NumberFormat` using the owner's currency. **Rejected:** decimal
  money libraries (overkill for sum-and-compare); storing money as floats.
- **Dates and "days late".** All date logic in one pure module
  `lib/rules.ts`, computed in the owner's timezone (`date-fns` +
  `date-fns-tz`). Every rule that depends on an open question is a named
  constant in that file (`GRACE_DAYS`, `DAYS_LATE_FROM`, `STAGES`, …), so the
  client's answer to OPEN-8/9 is a one-line edit, not a rebuild. **Rejected:**
  computing "today" in the server's UTC timezone (would make days-late wrong
  every evening for owners east of UTC).
- **Phone numbers.** Stored and shown as text; row renders `tel:` link. No
  number-parsing library in the MVP.
- **The page (per `AGENTS.md` 3c).** Built 375 px first; one corner radius;
  two fonts loaded via `next/font`; paid/part paid/not paid each carry colour +
  text (never colour alone); WCAG AA contrast ratios computed and logged in
  `WORKLOG.md`; tap targets ≥ 44 px; one gentle CSS reveal animation,
  switched off under `prefers-reduced-motion`.
- **Testing and evidence.** Vitest for `lib/rules.ts` (payment state, days
  late, total, cell parsing, idempotency key generation); a Playwright smoke
  test at 375 px (sign-in guard, board rows from a fixture, two taps → one
  action). **Rejected:** an end-to-end suite against real Google accounts
  (slow, flaky, touches real data — the sheet adapter is tested with a
  recorded fixture instead).
- **Logging and monitoring.** Vercel runtime logs + Supabase logs; log owner id
  and request id, never phone numbers or tokens; `/api/health` (process up +
  database reachable) for an external free uptime check. **Rejected:** Sentry
  or a full APM — a paid third vendor for one function and 100 users.

---

## 4. One Supabase project only — what that means in practice

The free plan allows two projects; the brief says use one, so development and
production share it. That is acceptable **only because of what is in it**:
identity links and tokens (re-creatable by the owner signing in again) plus one
idempotency table (disposable). No tenant or rent record lives in this database.
A mistake here costs a re-sign-in, not data.

The rules that make it safe:

1. **One project, one database, no staging copy.** Migrations live in
   `supabase/migrations/`, are additive only, and are applied to the one project.
2. **Dev fixtures are rows with a dedicated test owner id**, never the pilot
   owner's row. Unit tests do not touch the database at all; the RLS test
   creates its own two test users and deletes them.
3. **The service-role key exists only in Vercel's server environment** (and
   local `.env.local`, never committed). Browser code uses the anon key under
   RLS; the token table has no client-visible policy at all.
4. **Region is chosen once, at creation** (nearest the owners). Moving it later
   means a new project, which the one-project rule makes expensive — so this
   is on the "expensive to reverse" list.
5. **Schema backup before each migration** (`pg_dump --schema-only`), kept in
   the repo. Three tables do not need more ceremony than that.

---

## 5. MVP vs production at 100 users

| Item | MVP (tonight / pilot) | Production (100 users) | Config switch or rewrite? |
|---|---|---|---|
| Vercel plan | Hobby $0 | Pro $20/mo (one developer seat) | **Config switch** (upgrade + env vars unchanged) |
| Supabase plan | Free | Pro $25/mo — no pausing, backups included; PITR optional add-on | **Config switch** (billing on the same project) |
| Google OAuth app status | Testing (pilot account as test user; 7-day re-consent) | Published + verified (no test-user cap, refresh tokens no longer expire weekly) | **Console config switch** (no app code change; verification review takes time) |
| Domain | `*.vercel.app` | Custom domain | **Config switch** |
| Supabase region | Chosen at creation, nearest owners | Unchanged | No change (would be a migration because of the one-project rule) |
| Board reads | Live `batchGet` per open | Same | No change |
| Sheet read cache | None | None needed (section 2); only if opens exceed 300/min would a short-TTL cache in Postgres/Vercel cache be added | **The one rewrite** if it ever happens: `loadBoard`'s data-access module, not the UI or schema |
| Token storage | AES-256-GCM encrypted column, key in Vercel env | Same (moving to Vault later is a small data migration) | No change |
| Logs | Hobby: 1 hour of runtime logs | Pro: 1 day | **Config switch** |
| Co-owners on one board (if OPEN-17 says yes) | Not built | `board_members` table + one authorization lookup | **Additive migration + small code change** |

**The honest summary:** at 100 users, production is four billing/console
switches and zero rewrites — *provided* the day-1 decisions in section 8 are
taken now. The single plausible rewrite is the read cache, and the arithmetic
says 100 users do not get near the quota that would force it.

---

## 6. The exact limits that would force us off the free tier

| Service | Free limit that matters | At 100 users | What forces the move, and the cost |
|---|---|---|---|
| **Vercel Hobby** | Non-commercial, personal-use terms of the Hobby plan; then 100 GB transfer, 1M invocations, 4 CPU-hr, 360 GB-hr, 300 s function max per month | Traffic limits at ≤ 35% of allowance; function caps untouched | **First real owner using the board for their rental business** (commercial use) → Vercel Pro, **$20/month**. Traffic alone would need ~10× more users before hitting Hobby caps; exceeding a Hobby cap pauses the team until the 30-day period resets |
| **Supabase Free** | 2 projects (we use 1), 500 MB DB, 5 GB egress, 50,000 MAU, projects can be paused after inactivity, no PITR | DB < 50 MB, egress ~70 MB/mo, 100 MAU | A board that must never pause while idle, or that needs point-in-time recovery → Supabase Pro, **$25/month**. Size/egress/MAU never force it for this app |
| **Google Sheets API** | Free, no daily cap; **300 read + 300 write requests/min per project**; 60/min per user; 429 on exceed | Worst burst 100 reads/min (33% of quota) because a batch read is one request | Only if opens exceed ~300 per minute (≈ 100 users all opening at the same second *and* each doing more than one request). Response: add the read cache (rewrite, section 5) or request a free quota increase from Google |
| **Google OAuth consent screen** | Testing: ≤ **100 test users**, refresh tokens expire after **7 days**; Published-but-unverified: "unverified app" warning and a **100-user cap**; verified: no cap | Exactly at the testing cap | Before the first real owner outside the pilot → publish the app in the Google Cloud console and submit for verification (free; config, not code). Until verified, keep the user count ≤ 100 |
| **Google OAuth token endpoint** | Generous per-project quotas; not a limit at 100 users (one refresh per open at most, cached in memory per request) | ≤ ~600/day | Nothing at this scale |

---

## 7. Where the numbers in this document came from

Checked on 20 Dec 2026:

- Google Sheets API limits and quotas — https://developers.google.com/sheets/api/limits
  (300 read / 300 write per minute per project; 60 per minute per user; batch
  request counts as one request; free, no daily cap; quota increase on request).
- Vercel Hobby allowance and plan comparison — https://vercel.com/docs/plans/hobby and
  https://vercel.com/pricing (100 GB Fast Data Transfer, 1M function
  invocations, 4 CPU-hr, 360 GB-hr, 300 s max duration, 100 deployments/day,
  Pro $20/mo per developer seat, 1 hour runtime logs on Hobby vs 1 day on Pro).
- Vercel fair use — https://vercel.com/docs/limits/fair-use-guidelines (Hobby
  caps pause the team, typically until the 30-day period resets).
- Supabase billing and free plan — https://supabase.com/docs/guides/platform/billing-on-supabase
  (2 free projects, 500 MB DB, 5 GB egress, 50,000 MAU, Free projects can be
  paused while Pro projects are not; Pro $25/mo).
- Google OAuth "Testing" status: 100 test users and 7-day refresh-token expiry,
  and the unverified-app 100-user cap — from Google's OAuth consent screen
  documentation; **UNVERIFIED in this session** (page not fetched) — re-check
  the console the day the app is published.
- Supabase Pro price ($25/month): **UNVERIFIED in this session** — the billing
  docs page fetched confirms the free allowances and that Pro projects are not
  paused, but its dollar price was not on the fetched page. Check
  https://supabase.com/pricing before quoting it to the client.
- Vercel Hobby non-commercial terms: the Hobby plan and fair-use docs fetched
  describe caps and pausing but the fetched pricing page does not print the
  non-commercial sentence; **UNVERIFIED in this session** — confirm Vercel's
  Fair Use clause before the first real owner is onboarded.

Anything in this document not marked UNVERIFIED was fetched on that date.

---

## 8. The decision most expensive to reverse

**The owner's Google Sheet is the system of record, read live on every board
open, with a fixed tab/column contract that the board both reads and writes.**

That single choice sets the shape of every layer above it: the Postgres
database is deliberately kept small and re-creatable because the real records
are not in it; the OAuth grant exists first to reach a sheet; the server
function is a read-compute-render over the sheet; the stage lives as a cell the
owner can see and edit; the idempotency table exists only because writes go to
a place with no transactions across requests.

Undoing it in six months — after real owners have put their buildings and
months of payments into the sheet contract — would mean: choosing and migrating
all owners' data into our database, building an importer and a two-way sync or
a one-time cutover flow, rewriting the read model, the totals, the action
writes and the tests, changing what the OAuth grant is for, and telling owners
their records no longer live where the brief promised. That is a new project,
not a refactor.

Runner-up, and why it is second: **identity = Google sign-in carrying the
Sheets grant.** Changing it (email + password first, separate sheet connect)
means re-issuing tokens for 100 owners, adding an email vendor, and migrating
`sheet_connections` — painful, but every record survives and the change can be
done owner by owner. The sheet-as-record choice cannot be done owner by owner.

