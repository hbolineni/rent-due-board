# IMPLEMENTATION PLAN — Rent due board

**Status: DRAFT, 20 Dec 2026.** Inputs: `PRD.md` and `TECH-STACK.md`.
This document answers one question: *in what order, and what is demonstrable
at each step?*

> **The ordering rule, which overrides everything else:** every step ends in
> something you can open on a phone and look at. Not "the schema is migrated".
> Something on a screen.

> **The verification rule:** a step is not complete until its tests have been
> run and the real output (command + output, or screenshot + what was changed)
> is pasted into `REPORT.md`. "Built" without "tested" does not count as done.

---

## 0. Before the clock starts

**Accounts and things that must exist (10 minutes, not counted in the steps):**

- Vercel account (Hobby), Supabase account (one project — the only one), a
  Google Cloud project for the OAuth client. PRD A-17 says the client owns the
  hosting and sheet accounts at handover; for tonight the pilot may run in the
  builder's accounts — write down which account owns each service in the README
  at Step 8 so the handover is a transfer, not a discovery.
- One pilot Google account and one **test Google Sheet** seeded with the
  fixture: 3 buildings, 12 tenants covering paid, part paid and not paid,
  phone numbers, rent due, amount paid, due dates (some past, one today).
- The PRD section 8 phase gates for this plan: Phase B (Steps 3–4) needs the
  OPEN-6/8/9/12/15/16/18 answers and Phase C (Steps 5–6) the OPEN-2/3/4/5/14
  answers; the placeholder table below covers every one of them until they
  arrive.
- All 20 open questions and the placeholder used until the client answers (each
  placeholder lives in **one place**, so the answer is an edit, not a rebuild):

| PRD question | Placeholder used in this plan | Where it lives |
|---|---|---|
| OPEN-2 stage list | `Called`, `Promised` | `lib/rules.ts` → `STAGES` |
| OPEN-3 promise fields | promise date required; amount optional | promise form + `lib/rules.ts` |
| OPEN-4 promise broken | no automatic flag; the stage stays until the next logged action | `lib/rules.ts` → `RULES` |
| OPEN-5 second call | each call/promise appends one `Actions` row; `Stage` = the latest action | Step 5 write path |
| OPEN-6 what is owed | a `Rent Due` column in the sheet | sheet template |
| OPEN-7 part paid | computed from `Rent Due` vs `Amount Paid` | `lib/rules.ts` |
| OPEN-8 cycle / due date | per-tenant `Due Date` column; monthly assumed | sheet template |
| OPEN-9 days late | counted from the due date; grace 0 days; paid shows none | `lib/rules.ts` → `RULES` |
| OPEN-10 arrears | current cycle only | `lib/rules.ts` |
| OPEN-12 currency / format | chosen by the owner at connect; default from browser locale | `profiles` row |
| OPEN-13 who may see the board | one private Google sign-in per owner; RLS default-deny; no shared link | Step 2 |
| OPEN-14 who records payments | the sheet (hand-edited) in Phase 1 | Step 6 optional control |
| OPEN-15 devices | phone first; one scrolling column | Step 7 |
| OPEN-16 scale | fixture: 3 buildings, 12 tenants | test sheet |
| OPEN-17 one owner or several | one owner account = one sheet = one board; co-owners not built | Supabase RLS (`TECH-STACK.md` §1) |
| OPEN-18 sheet layout | default template below | `lib/sheet-mapping.ts` + stored mapping |
| OPEN-19 history of actions | append-only `Actions` tab keeps every row; no separate history screen tonight | sheet template |
| OPEN-20 leavers / vacant units | every `Tenants` row shows; the owner removes a leaver by deleting the row in the sheet | sheet template |

**Resolved decisions this plan already follows:** OPEN-1 (payment state and
chase stage are two separate fields) and OPEN-11 ("still to collect" is unpaid
money only; calls and promises never change it).

**Sheet template (locked at Step 3, adapted per owner by header-name mapping):**

- Tab `Tenants`: `Building | Tenant | Phone | Rent Due | Amount Paid | Due Date | Stage`
- Tab `Actions`: `When | Building | Tenant | Action | Stage | Promise Date | Promise Amount | By`

---

## 1. The steps at a glance

| Step | What you can see on your phone at the end | Agent minutes |
|---|---|---|
| 1 | The board URL loads and says "Database: connected" | 20 |
| 2 | You sign in with Google and see "Connected: <your sheet title>" | 40 |
| 3 | Your sheet's 12 tenants across 3 buildings on one page, with total | 45 |
| 4 | The same board with state, days late and total proven by tests | 40 |
| 5 | Tap "Log call" / "Log promise" → the row's stage changes on screen and in the sheet | 45 |
| 6 | Edit a payment in the sheet → refresh on phone → state and total move | 30 |
| 7 | The finished board at 375 px and 1440 px, fast, accessible | 35 |
| 8 | The runbook, gates and a 100-user burst check | 20 |
| | **Total** | **275 min (≈ 4 h 35 m)** |

Phases: **A** = Steps 1–2 (foundations: online, identity, connection).
**B** = Steps 3–4 (PRD Phase 1, "the morning picture").
**C** = Steps 5–6 (PRD Phase 2, "the chase").
**D** = Steps 7–8 (finish and gates).

---

## 2. The steps in detail

### Step 1 — A live page on your phone (skeleton, deploy, database) — 20 min

**Build**
- Next.js app (TypeScript, Tailwind), one route `/`, one `/api/health` route.
- Create the **single** Supabase project in the region nearest the pilot
  owner (this choice is expensive to change later — see section 3), and pin
  the Vercel project's functions to the **same region** (`vercel.json`
  `regions`, per `TECH-STACK.md` §3.4) so the database lookup and the Sheets
  call sit on one hop.
- Migration `0001`: `app_meta`, `profiles`, `sheet_connections`,
  `action_attempts`. RLS enabled, default-deny; the only client policy is
  `profiles: select own`.
- Env vars in `.env.local` and Vercel: `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
  `TOKEN_ENCRYPTION_KEY`, `APP_URL`.
- Deploy to Vercel Hobby.

**See on the phone:** open the Vercel URL → "Rent due board", and
"Database: connected".

**Verification**
- Open the URL on the phone over mobile data → page loads and shows connected.
- `curl <url>/api/health` → `{"ok":true,"db":true}`.
- `npm run build`, then grep `.next/static` for the service-role key and the
  encryption key → **0 hits** (secrets never in the browser bundle).
- Query `sheet_connections` with the anon key only → empty/denied (default-deny
  works).
- Paste all four outputs in `REPORT.md`.

*Why first: deploy, environment and region fail most cheaply before anything
is built on top of them.*

---

### Step 2 — Sign in with Google; one sheet connected — 40 min

**Build**
- Google Cloud: OAuth consent screen (External, Testing), OAuth client with
  redirect URI `APP_URL/auth/callback`, Sheets API enabled, pilot account added
  as test user.
- Supabase Auth → Google provider (client id/secret in Supabase settings).
- Sign-in card: "Continue with Google" with scopes
  `openid email profile spreadsheets`, `access_type=offline`, `prompt=consent`,
  PKCE via `@supabase/ssr`.
- `/auth/callback`: exchange code, get the user, capture
  `provider_refresh_token`, encrypt it (AES-256-GCM, key from env), upsert
  `sheet_connections`; check the sheet is readable and record its title, tab
  names and header mapping.
- `/connect` form: paste the spreadsheet link (or spreadsheet id); on failure
  show a plain message and save nothing. Re-connect overwrites the token.
- On first sign-in, create `profiles` with timezone and currency chosen by the
  owner (defaults from the browser, editable).
- `/` now requires a session; without one, the sign-in card shows.

**See on the phone:** Google consent on the phone → back on the board →
"Connected: <sheet title>" and your email.

**Verification**
- Sign in on the phone; deny consent once → back on the sign-in card with a
  plain message; `select count(*) from sheet_connections` stays 0 for that user.
- Service-role query: `left(refresh_token_ciphertext, 4)` is a cipher prefix,
  not `1//` (paste only the prefix). Decrypt test in a script returns a valid
  token (script output pasted).
- RLS: create a second test user; with that user's JWT the anon client reads
  **0 rows** from the first user's `sheet_connections` and `profiles`.
- Reconnect after removing the app in the Google account → next open shows
  "Reconnect your sheet".
- Connect a link to a sheet the account cannot read → error, nothing saved.

*Why early: identity, OAuth scope and token handling are the least reversible
non-data decisions, and the Google "Testing" status limits surface now rather
than at owner 100.*

---

### Step 3 — The sheet contract and the board from real rows — 45 min

**Build**
- Write the fixture's **expected board** first (rows, states, days late,
  total) as a table in `REPORT.md` — the test oracle.
- Sheet adapter `lib/sheets.ts`: refresh access token (cached per request),
  one `values.batchGet` for `Tenants` + `Actions`, header-name lookup through
  the connection mapping.
- `lib/rules.ts` (first half): amount parser → integer minor units; payment
  state (balance ≤ 0 → paid; 0 < paid < due → part paid; paid = 0 → not paid);
  days late (due date in owner timezone, grace 0 placeholder); total still to
  collect = sum of positive balances of not-paid and part-paid tenants; promised
  amounts never inside the total.
- Board page (server component): building sections → tenant rows (name, state
  pill, balance, `tel:` phone link, days late, stage), header with the total
  and "as of HH:MM". Empty state, no-sheet state, permission-lost state.
- Template sheet created and shared view-only for owners to copy.

**See on the phone:** the one-page board: 3 building headings, 12 tenant rows,
a state pill on each, and "Still to collect: <sum>" at the top.

**Verification**
- Phone screenshot at 375 px; compare every row against the expected board:
  12/12 tenants once each under the right building.
- Hand-edit one `Amount Paid` cell in the sheet → reload the board → that row
  and the total change (freshness, PRD metric 3; A-10).
- Break fixtures deliberately: a row with no phone → renders with a "no phone"
  marker, no crash; delete a header cell → plain "sheet layout" error; make the
  sheet private → "Reconnect your sheet" state.
- Server log shows exactly **one** Google Sheets read per open (batchGet).
- `npm test`: parser cases (commas, currency symbol, blanks). Paste output.

---

### Step 4 — The money rules, proven — 40 min

**Build**
- Finish `lib/rules.ts` and `lib/format.ts`: state, balance, days late,
  total, `Intl.NumberFormat` money and dates, the "no paid with a non-zero
  balance" guard (PRD A-12).
- Vitest suite `rules.test.ts` encoding the boundary table.

**See on the phone:** the same board, now showing the proven state, days-late
counts and exact total.

**Verification — `npm test` output pasted, all passing:**
- amount paid exactly equals rent due → **paid**; one unit short → **part paid**;
  nothing paid → **not paid**.
- due yesterday → 1 day late; due today → 0; grace switched to 3 → 0 on day 3,
  1 on day 4.
- paid → no days-late shown; part paid and late → days still counted.
- total equals the hand-summed fixture total to the minor unit (the expected
  number is typed into the test by hand, not calculated by the code).
- integer minor units: 0.10 + 0.20 equals 0.30 with no float drift.
- a row whose paid amount is below 0 or whose due is blank → flagged invalid,
  never counted as paid.
- Each test would fail if the rule were wrong (check: change the rule by hand,
  see the test go red, change it back).

---

### Step 5 — Log a call / log a promise; the stage moves — 45 min

**Build**
- Two controls per row: **Log call** and **Log promise** (promise asks for a
  date — required; amount optional; note optional).
- Server Action `logAction`: fresh sheet read → find the tenant row by
  Building + Tenant + Phone (none or ambiguous → refuse with a message) →
  insert `action_attempts` keyed by a client-generated UUID (unique index; a
  replay returns "already done") → refresh token → **one atomic
  `values.batchUpdate`**: append the `Actions` row, set the `Stage` cell in
  `Tenants`; money cells are never touched → re-read → return the fresh board.
- Optimistic row update while saving; failure rolls the row back with a message.
- Stages from `STAGES`: call → `Called`, promise → `Promised`.

**See on the phone:** tap **Log call** on a tenant → the row's chase stage
shows "Called" within a second; the payment state beside it does not change;
"Still to collect" does not change.

**Verification**
- Tap on the phone: at most 2 taps and at most 10 seconds (PRD metric 7);
  stopwatch + screenshot.
- Double-tap test: two rapid taps → count of `Actions` rows increases by
  **exactly 1** (paste before/after counts).
- Open the sheet beside the phone: `Actions` has one new row with local
  date-time, Building, Tenant, Action, Stage; `Tenants.Stage` updated;
  `Amount Paid` unchanged.
- Total before equals total after (paste both numbers) — OPEN-11 decision held.
- Reload the phone → stage persists. Hand-edit `Stage` in the sheet → reload →
  board shows the sheet's value (the sheet is the truth).
- Fixture with two tenants of the same name in different buildings → correct
  row updated; same building + same name → refused with a plain message, sheet
  unchanged.
- Revoke the Google grant mid-session → action fails with "Reconnect your
  sheet"; nothing half-written (batchUpdate is atomic).
- Vitest: tenant-matching and idempotency-key tests.

---

### Step 6 — Payment changes travel from sheet to phone (and back, if asked) — 30 min

**Build**
- Board renders uncached on every request (`noStore`/dynamic), shows
  "Updated HH:MM" and a Refresh control.
- **Only if OPEN-14 is answered "record payments on the board":** a
  "Record payment" action (amount paid to date) that writes `Amount Paid` in
  the same atomic, idempotent batchUpdate. Otherwise this is not built.

**See on the phone:** change an `Amount Paid` cell in the sheet on a laptop →
tap Refresh on the phone → the state pill and the total move by exactly that
amount. (If the payment control was built: do the same from the phone.)

**Verification**
- Hand edit +1,000 paid on a not-paid tenant → refresh → state becomes part
  paid, total falls by exactly 1,000 (PRD metric 5).
- Pay the remainder → state becomes paid, total falls to the expected number.
- If the control exists: double-tap `Record payment` → `Amount Paid` equals the
  expected value once; overpayment shows paid with balance 0 and says so.
- Two opens in a row after a sheet change both show the change (no cache).

---

### Step 7 — Phone finish: 375 px, contrast, tap targets, states, speed — 35 min

**Build**
- 375 px first, then 1440: one column, one corner radius, two fonts via
  `next/font` (not Inter/Roboto/Arial/system), inline SVG icons, colour +
  text on every state (never colour alone), ≥ 44 px tap targets, labels on one
  line, ≥ 56 px (phone) / 96 px (laptop) between sections.
- States: loading, empty sheet, error, reconnect, sign-out.
- One gentle fade-up, off under `prefers-reduced-motion`.
- Contrast ratios computed by script and logged in `WORKLOG.md`.

**See on the phone:** the finished one-page board, on your phone; screenshots
at 375 and 1440.

**Verification**
- Script/Playwright at 375 px: `document.documentElement.scrollWidth <= innerWidth`
  (no sideways scroll), every button height ≥ 44, no label wraps — output pasted.
- Contrast script: every text/background pair, ratio ≥ 4.5 (≥ 3 for text of
  24 px or more) — output pasted.
- First load on the phone within 3 seconds (PRD metric 11): five timed opens,
  median reported.
- Look at both screenshots yourself and list what you fixed.

---

### Step 8 — Gates, runbook, handover — 20 min

**Build**
- `README.md` runbook: accounts, env var names, how to rotate the encryption
  key and reconnect, where logs live, how to copy the template to a new owner,
  and the production switches list (Vercel Pro, Google OAuth publish + verify,
  Supabase Pro, custom domain — `TECH-STACK.md` section 5).
- `/api/health` on a free external uptime check (optional).
- Burst check: a script that runs 100 concurrent board loads against the
  sheet adapter stubbed with the fixture (no live Google calls) and reports
  p95 / errors; plus 20 real opens with the pilot account inside one minute
  (under the 60/min per-user limit).

**See on the phone:** the live board URL, signed in, with the runbook in the
repo.

**Verification**
- Run the whole exit checklist (section 4) end to end on the phone; paste
  evidence into `REPORT.md`.
- Burst script: 0 errors, p95 < 1.5 s; 20 real opens: 0 errors — paste output.
- Sign out on the phone → board locked; sign back in → data back.

---

## 3. Decisions most expensive to reverse — and where they happen

They are placed at the **front** of the order, while the sheet holds fixture
rows or none: a change then costs minutes, not migrations.

| Decision | Step | Cost if reversed six months later |
|---|---|---|
| **The sheet is the system of record, read live; the tab/column contract** | Step 3 (template locked) + Step 2 (mapping stored) | Migrate every owner's records + rewrite read/write/tests — the choice named in `TECH-STACK.md` §8 |
| **Identity = Google sign-in carrying the Sheets scope via Supabase Auth; token encrypted in Postgres** | Step 2 | Re-consent 100 owners, add an email vendor, migrate `sheet_connections` |
| **One Supabase project, region chosen at creation** | Step 1 | A region move means a new project, which the one-project rule makes a migration |
| **Next.js single app on Vercel; every sheet call server-side** | Step 1 | Split frontend and API, move secrets, rewrite auth plumbing |
| **Stage = latest value in `Tenants.Stage` + append-only `Actions` rows** | Step 3 (template) + Step 5 (writes) | Cheap-ish: the append-only log already carries history, so OPEN-19 is a view, not a migration |
| **Write key = Building + Tenant + Phone** | Step 5 | Ambiguous names become refusals; moving to an explicit `Tenant ID` column later is a template change + migration |

---

## 4. Exit criteria — tick these, not a feeling

**Phase A — foundations (Steps 1–2)**
- [ ] The Vercel URL opens on a phone over mobile data and shows the sign-in card.
- [ ] "Continue with Google" on the phone signs the owner in.
- [ ] A test sheet is connected and its title shows on screen.
- [ ] A second Google account reads 0 rows of the first owner's data (RLS evidence pasted).
- [ ] The stored Google refresh token is ciphertext (prefix pasted), not a readable token.
- [ ] `npm run build` + grep of `.next/static` for every secret → 0 hits.

**Phase B — the morning picture (Steps 3–4)**
- [ ] Fixture: 3 buildings, 12 tenants → 12 rows, right building, right state, once each, on the phone.
- [ ] "Still to collect" equals the hand-computed fixture total to the minor unit.
- [ ] State / days-late boundary tests pass (`npm test` output pasted).
- [ ] Hand-edit in the sheet → reload → the board reflects it with no deploy.

**Phase C — the chase (Steps 5–6)**
- [ ] On the phone, "Log call" is at most 2 taps / 10 seconds; the chase stage changes.
- [ ] Payment state and "Still to collect" are unchanged by a call or a promise.
- [ ] The sheet shows exactly one new `Actions` row with local date-time, and `Tenants.Stage` updated.
- [ ] Two rapid taps produce exactly one `Actions` row.
- [ ] A promise with a date saves and survives a reload.
- [ ] Hand-edit of `Stage` in the sheet is what the next open shows.
- [ ] A payment changed in the sheet moves the total by exactly that amount on refresh.

**Phase D — finish (Steps 7–8)**
- [ ] At 375 px: one column, no horizontal scroll, every button ≥ 44 px, labels on one line.
- [ ] Screenshots at 375 and 1440 looked at; fixes listed.
- [ ] Contrast ratios computed and logged; all pairs pass.
- [ ] Phone first load ≤ 3 s (median of 5).
- [ ] 100-user burst check: 0 errors, p95 < 1.5 s.
- [ ] Runbook in `README.md`; sign-out and reconnect verified on the phone.

---

## 5. What we drop if we run short of time tonight

In this order — everything above the line still ships complete and tested:

1. **Never drop:** Steps 1–5 and the verification tests of Steps 3–5. Nothing
   lower on this list is worth having without them.
2. **Drop first:** Step 6's "Record payment on the board" control (≈ 15–20 min)
   — the sheet hand-edit path is already the PRD default for OPEN-14 and is
   verified in Step 3/6's refresh test.
3. **Drop:** the promised-amount figure on its own line (≈ 5 min) — OPEN-11
   already keeps promises out of the total.
4. **Drop:** promise amount field — promise date only (≈ 5 min).
5. **Drop, from Step 7 only:** motion/loading skeleton, then desktop polish,
   then the custom fonts (≈ 25 min). Keep: one column, ≥ 44 px, contrast,
   no horizontal scroll — those are never dropped.
6. **Drop:** Step 8 burst script and uptime monitor (≈ 15 min). Keep: runbook.

**Floor tonight:** if time ends after Step 4, the deliverable is still a
phone-openable board reading the owner's real sheet with tested states, days
late and total — PRD Phase 1, "the morning picture". Step 5 is next morning.

---

## 6. Why this order catches mistakes early

1. **Step 1** proves the riskiest plumbing first: the deploy, the environment
   variables, the one Supabase project and its region.
2. **Step 2** proves the external identity dance (Google consent, offline
   refresh token, test-user cap, RLS isolation) before any feature depends on it.
3. **Step 3** locks the sheet contract and proves the read path — the single
   most expensive decision — while the sheet holds fixture rows only.
4. **Step 4** proves the arithmetic that three PRD metrics depend on, with
   tests that can fail.
5. **Steps 5–6** add the only writes (idempotent, atomic) on top of a read path
   already proven fresh and correct.
6. **Steps 7–8** polish and gate — last, because none of it changes the
   architecture.

A mistake in the sheet contract found at Step 3 costs a fixture rewrite. The
same mistake found at Step 8 would mean unwinding the read, the writes, the
totals and the tests.
