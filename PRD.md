# PRD — Rent due board

**Status: DRAFT**

> **Read section 2, "Check these first", before anything else.** It lists every
> question the one-line idea leaves open and which way you have to decide. This
> document does not answer them for you. **Resolved so far:** OPEN-1 (two
> separate fields — payment state and chase stage) and OPEN-11 ("still to
> collect" is unpaid money; calls and promises do not reduce it). Every other
> question is still open.

### The open questions at a glance

Each one is explained in full in section 2, with the choice you have to make.
A real client would have answered these in the brief; the brief does not.

**A. The stage model**
- **OPEN-1** — Is a tenant's status one thing or two? **RESOLVED** — two separate fields (payment state and chase stage).
- **OPEN-2** — What is the complete list of stages, and in what order?
- **OPEN-3** — What must a "promise to pay" record?
- **OPEN-4** — What happens when a promise is broken?
- **OPEN-5** — What happens on a second call to the same tenant?

**B. Money and dates**
- **OPEN-6** — What does a tenant owe, and where does that number come from?
- **OPEN-7** — Who decides "part paid" — arithmetic or the owner?
- **OPEN-8** — What is the rent cycle, and what is the due date?
- **OPEN-9** — How are "days late" counted?
- **OPEN-10** — Current period only, or running arrears?
- **OPEN-11** — What exactly is "total still to collect", and how does it "change with" a logged call or promise? **RESOLVED** — unpaid money only; a call or a promise does not reduce it.
- **OPEN-12** — Currency and formats.

**C. Who opens it, and how**
- **OPEN-13** — Who may see the board, and how is it protected?
- **OPEN-14** — Who records payments, and where?
- **OPEN-15** — What devices will the owner use, and what does "one-page" mean on them?
- **OPEN-16** — How many buildings and tenants — today, and in two years?
- **OPEN-17** — One owner per board, or several owners on one board?

**D. The records and the edges**
- **OPEN-18** — What does the spreadsheet look like today?
- **OPEN-19** — Must the board keep a history of what was logged?
- **OPEN-20** — What happens to tenants who leave, and to empty units?

*This document answers one question only: what are we building, and for whom?
It does not answer how, and it names no technology. Wherever it had to assume
something a real client would have told us, the assumption is marked `[A-n]` in
the text and collected in section 9. Open questions are marked `OPEN-n` and
collected in section 2.*

---

## 1. What was said, and what it means for the build

The brief is one line. The idea names three products in its fourth sentence;
by the rule that this document names no technology, those three product names
are removed from the quote and replaced in square brackets with what each one
does:

> "Rent due board: A one-page board the owner opens each morning, showing every building and tenant as paid, part paid or not paid, with the total still to collect. Each row carries the phone number and the days late. Logging a call or a promise to pay moves the tenant to a new stage and the totals change with it. Built with [the build tool] and [the hosting service], keeping the records in [a spreadsheet]. It is for: Building owners who has multiple building with multiple tenants in each building"

The three replaced terms are: the **build tool** (an AI coding assistant), the
**hosting service** (a place that publishes a page at a link anyone can open),
and the **spreadsheet** (the shared rows the owner already uses). Entries 12–14
translate what those three words cost.

### 1. "Rent due board"
- **Implies:** a status board about rent that is owed. A view of a situation, not a ledger or an accounting package.
- **Costs:** every feature must earn its place by answering "who owes what, and who has been chased". Bookkeeping depth, statements and money handling are out.

### 2. "one-page"
- **Implies:** a single screen with no menus and no second page. The whole answer lives in one place.
- **Costs:** every building and every tenant must share one page. A page that works for three buildings is not automatically usable for thirty; on a phone it is tighter still. What "one page" allows when the list is long must be decided (OPEN-15, OPEN-16).

### 3. "the owner opens each morning"
- **Implies:** a daily ritual, at a fixed time, first thing, fast — most likely on a phone. It is a personal working tool.
- **Costs:** access must be friction-free (a private link or a sign-in — OPEN-13). The data must be current the moment it is opened, which makes whoever records payments a first-class dependency. "Opens each morning" also becomes a usage target (section 7).

### 4. "showing every building and tenant"
- **Implies:** a two-level list — buildings, with their tenants under them. Nothing hidden: paid tenants are shown too, not only the late ones.
- **Costs:** every record must carry which building it belongs to. "Every" sets a scale question (OPEN-16) and needs a rule for tenants who leave and units that stand empty (OPEN-20).

### 5. "as paid, part paid or not paid"
- **Implies:** exactly three payment states. A closed set, not free text.
- **Costs:** each state needs a rule — above all, what makes a tenant "part paid" and who says so (OPEN-7). How these three sit beside "moves the tenant to a new stage" is settled: two separate fields (OPEN-1, resolved).

### 6. "with the total still to collect"
- **Implies:** one money figure rolled up across every building and tenant, always visible.
- **Costs:** an amount due and an amount paid must exist per tenant, with one currency and consistent rounding (OPEN-6, OPEN-12). What counts inside the total is settled: unpaid balances only, with promised money kept out (OPEN-11, resolved). Whether older arrears count too is OPEN-10.

### 7. "Each row carries the phone number"
- **Implies:** the contact detail sits on the row because the owner acts on it by phone. Each tenant row is the unit of action.
- **Costs:** personal data (names, phone numbers) is stored and displayed. Protection of the page is not optional (OPEN-13), and the phone numbers must be supplied and kept accurate by the client (section 8).

### 8. "and the days late"
- **Implies:** a count of overdue days per tenant, worked out from a due date.
- **Costs:** a rent cycle and a due date must exist for every tenant (OPEN-8). How the count starts, whether there is a grace period, and what paid or part-paid tenants show are OPEN-9. "Days late" cannot be built without a date to count from.

### 9. "Logging a call or a promise to pay"
- **Implies:** two actions the owner records. The call is made outside the product; the product records its outcome. These are the only inputs the owner creates.
- **Costs:** exactly what each action captures must be decided — a promise with no date or amount is barely a record (OPEN-3), and whether repeated actions accumulate is OPEN-5 and OPEN-19.

### 10. "moves the tenant to a new stage"
- **Implies:** tenants have a chase status separate from money, and logging an action changes it. "Stage" suggests an ordered set of steps.
- **Costs:** the complete list and order of stages is not given (OPEN-2). The stage sits beside the payment state as a second field (OPEN-1, resolved). What happens after a promise date passes unpaid is OPEN-4.

### 11. "and the totals change with it"
- **Implies:** the summary is live and recomputes on every logged action.
- **Costs:** a call brings in no money and a promise brings in no money, yet the brief says totals change with them. This is settled (OPEN-11, resolved): "still to collect" counts unpaid balances only, and a call or a promise does not reduce it — the chase stage changes, and only recorded money moves the money total. Anything the owner wants to see move on a promise must be a separate figure kept outside "still to collect".

### 12. "Built with [the build tool] and [the hosting service]"
- **Implies:** the page is produced quickly with an AI coding assistant and published by a hosting service at a link the owner can open from anywhere. No install, no store.
- **Costs:** someone must own the hosting account and the address [A-17]. It is reachable by anyone holding the link unless access is added (OPEN-13). There is no offline use.

### 13. "keeping the records in [a spreadsheet]"
- **Implies:** the spreadsheet is the system of record. The owner can open, edit and export it at any time; the board reads from it and writes back to it.
- **Costs:** the spreadsheet's layout is the data model, so a layout must be agreed (OPEN-18). Someone may edit it by hand; the board must tolerate that (OPEN-14). The spreadsheet holds names and phone numbers, so its sharing has to be managed. It also remains the owner's escape hatch, so the board can never be the only copy of anything [A-9].

### 14. "It is for: Building owners who has multiple building with multiple tenants in each building"
- **Implies:** the user is an owner of several buildings, each let to several tenants. Not a tenant. Not a large firm with departments.
- **Costs:** the product is sized for one operator with a handful to a few dozen buildings [A-1]. Multi-user roles are not implied (OPEN-13). The line says "the owner" (one) in one place and "owners" (many) here; whether a board serves one owner or several is OPEN-17.

### What the line adds up to

A single daily screen (1–3) over a two-level list of buildings and tenants (4),
carrying a three-way payment state (5), one rolled-up money total (6), a phone
number and a count of late days per row (7–8), with two actions that change a
tenant's stage and the totals (9–11), delivered as a quickly built hosted page
(12) on top of the owner's own spreadsheet (13), for a multi-building,
multi-tenant landlord (14).

It is not a ledger, not a payment system, and not a tenant tool. And it cannot
be built until three things the line never states are settled: **what a tenant
owes, when it was due, and what the full set of stages is** (OPEN-6, OPEN-8,
OPEN-2).

---

## 2. Check these first

Every item below is something the brief does not say, or says two ways. Each
ends with **You decide:** and the choices visible from here. An item marked
**RESOLVED** was answered by the client on the date shown; every other item is
still open and is not resolved here. Items are grouped by theme; sections 4–6
point back to them where an answer moves the scope.

### A. The stage model

**OPEN-1. Is a tenant's status one thing or two?**
The brief gives two kinds of status: "paid, part paid or not paid" (a fact
about money) and a stage that moves "when logging a call or a promise to pay"
(a fact about chasing). "Moves the tenant to a new stage" reads as one field
replacing the other — which would mean a tenant who has *promised* to pay no
longer reads as "not paid", although no money has arrived.
**You decide:** one combined status (the three payment states and the chase
stages become a single list), or two fields shown together (payment state stays
factual; chase stage changes with calls and promises).

**RESOLVED — client decision, 20 Dec 2026:** two separate fields shown together.
The payment state remains the factual paid | part paid | not paid position and
is never changed by a call or a promise. The chase stage sits beside it and is
the only thing a logged call or promise moves. A tenant who has promised to pay
therefore still shows their true payment state, with the promise shown as their
chase stage.

**OPEN-2. What is the complete list of stages, and in what order?**
Only two moves are named: a call, and a promise to pay. The brief does not say
what a tenant starts as, what comes between, how a promise ends, or whether the
owner can add stages of their own.
**You decide:** the fixed list of stages and their order, and whether the owner
may edit the list.

**OPEN-3. What must a "promise to pay" record?**
A promise with no date is just a sentence. The brief names no date, no amount
and no note.
**You decide:** whether a promise requires a date, whether it requires an
amount, and whether a short note is kept.

**OPEN-4. What happens when a promise is broken?**
The promised date passes and no money comes. The brief is silent on the day
after.
**You decide:** whether there is a "promise broken" stage, whether the board
flags the tenant, or whether nothing changes until the next call is logged.

**OPEN-5. What happens on a second call to the same tenant?**
Does the stage stay, advance, or is the earlier record rewritten?
**You decide:** whether repeated calls add to a history or only the latest
action counts.

### B. Money and dates

**OPEN-6. What does a tenant owe, and where does that number come from?**
"Paid, part paid or not paid" and "total still to collect" both require an
amount due per tenant — but the brief never says what it is made of (rent
alone, or rent plus other charges), whether every tenant owes the same, or who
keeps it current.
**You decide:** what the amount due consists of, and where it is recorded.

**OPEN-7. Who decides "part paid" — arithmetic or the owner?**
If amount due and amount received are both recorded, "part paid" can be worked
out. If only a state is recorded, the owner sets it by hand.
**You decide:** computed from the amounts, chosen by the owner, or computed
with the owner able to override.

**OPEN-8. What is the rent cycle, and what is the due date?**
"Days late" needs a date to count from. The brief does not say rent is monthly,
whether every building or tenant shares a due day, or whether there is a grace
period.
**You decide:** the cycle, the due date (same for all, or per building or
tenant), and whether a grace period exists.

**OPEN-9. How are "days late" counted?**
From the due date or after a grace period? Only for the current month, or from
the oldest unpaid month? What does a fully paid tenant show — 0, or blank? What
does a tenant who paid half, late, show?
**You decide:** the starting point for the count, and what it shows for paid
and part-paid tenants.

**OPEN-10. Current period only, or running arrears?**
A tenant who did not pay last month either: is that one combined balance, or
does the board look only at this month?
**You decide:** current cycle only, or every unpaid cycle carried forward.

**OPEN-11. What exactly is "total still to collect", and how does it "change with" a logged call or promise?**
A logged call brings in no money; a promise brings in no money either — yet the
brief says "the totals change with it". Either the total is money owed (so a
call should not reduce it, and a promise reduces it only if you choose to count
promises as expected income), or the total includes something other than money
(for example a count of tenants).
**You decide:** what is added up; which totals change when a call or a promise
is logged; and by how much.

**RESOLVED — client decision, 20 Dec 2026:** "still to collect" is unpaid money
only — the sum of balances on tenants marked not paid or part paid. Logging a
call leaves it unchanged. Logging a promise leaves it unchanged too: the promise
moves only the chase stage and, if shown, appears as its own separate figure,
never inside the total. The total falls only when money is recorded.

**OPEN-12. Currency and formats.**
**You decide:** the one currency the board works in, and the date and number
format the owner reads.

### C. Who opens it, and how

**OPEN-13. Who may see the board, and how is it protected?**
The page shows tenant names and phone numbers. The brief says "the owner opens"
it and says nothing about keeping everyone else out.
**You decide:** who has access; how they prove it (an unlisted private link, a
password, individual accounts); and whether anyone besides the owner — a
manager, a family member, an accountant — needs in.

**OPEN-14. Who records payments, and where?**
The board and the spreadsheet will both hold the record, and the brief only
describes the owner logging calls. It does not say whether payments are marked
paid on the board, in the spreadsheet, or both, nor who else may edit either.
**You decide:** who writes which facts and in which place; and what the board
should do when someone edits the spreadsheet by hand.

**OPEN-15. What devices will the owner use, and what does "one-page" mean on them?**
"Opens each morning" suggests a phone; "one-page board" suggests a screen where
everything fits. Those two pull against each other once there are many tenants.
**You decide:** phone first, computer first, or both; and whether "one page"
means everything fits without scrolling or a single page with sections you
scroll through.

**OPEN-16. How many buildings and tenants — today, and in two years?**
"Every building and every tenant on one page" has a practical ceiling.
**You decide:** the real counts, so the one-page design is sized to them.

**OPEN-17. One owner per board, or several owners on one board?**
The brief says "the owner" (singular) in one place and "owners" (plural) in the
line that says who it is for.
**You decide:** one board per owner, or one board shared by several owners of
the same buildings.

### D. The records and the edges

**OPEN-18. What does the spreadsheet look like today?**
Does the owner already keep one — with which columns and tabs, edited by hand
by whom — or is this a fresh template we define?
**You decide / provide:** the current spreadsheet, or the go-ahead for a new
layout, with its columns and example rows.

**OPEN-19. Must the board keep a history of what was logged?**
"Logging a call" could mean the stage changes and nothing more, or that a dated
record of every call and promise is kept and visible.
**You decide:** current stage only, or a visible history of actions per tenant.

**OPEN-20. What happens to tenants who leave, and to empty units?**
"Showing every tenant" includes people who moved out last year unless there is
a rule.
**You decide:** whether a departed tenant disappears, is archived, or is marked
as moved out; and whether vacant units appear at all.

---

## 3. Who this is for

### The owner — the primary user
**Who:** owns two or more buildings, each let to several tenants; no
property-management office and no finance team [A-1]. Opens the board each
morning, likely on a phone [A-11], before making the day's calls.

**What the owner is trying to get done:**
1. **See the whole position in under a minute** — every building, every
   tenant, who has paid, who has part paid, who has not, and the total still to
   collect — before the first call of the day.
2. **Know who to ring first and why** — each row carries a phone number and how
   many days late the tenant is, so there is no hunting through a spreadsheet.
3. **Record what happened while it is fresh** — after a call, mark the call;
   after a promise, mark the promise. The stage moves, and the totals move
   with it.
4. **Trust the board** — it must say what the records say. A board the owner
   has to double-check is a board the owner stops opening.

**What gets in the owner's way today:** the tenants and payments live in a
spreadsheet [A-5], and working out who is late, by how long, and what it all
adds to means reading it row by row every morning.

**What success looks like to this person:** "It is 7am, I open it, and in under
a minute I know who to ring and roughly what I am still owed."

### The record keeper — secondary
**Who:** the person who enters payments received and keeps tenant details
current. Usually the owner; sometimes a family member, assistant or bookkeeper
[A-2].
**What they need:** one place to record who paid what, with the board reading
from it. They must never have to enter the same fact twice.
**Depends on:** OPEN-13 and OPEN-14.

### The caller — conditional
**Who:** if the owner hands the phoning to someone else (a manager or
assistant), that person needs to see the late list and log calls without being
able to change the rent records [A-6].
**Note:** this person exists only if the answer to OPEN-13 says so. The brief
names only the owner.

### Who this is explicitly not for
- **Tenants.** They never see the board, log nothing and are not contacted by
  the product [A-7]. The brief does not name them as users.
- **A property-management company with staff and roles.** The brief names the
  owner of the buildings, not a team running someone else's portfolio.
- **An accountant or auditor.** The spreadsheet remains the book of record; the
  board is not a report for them.
- **The public.** It is a private working tool.

---

## 4. Scope, locked

In scope for the first release. Where an item's shape depends on an open
question, the question number is given — the client's answer settles that
detail, this document does not.

1. **One board page.** A single screen opened from a link, with no navigation
   to other pages; the morning view and the place where actions are logged are
   the same page.
2. **Every building, every tenant.** All buildings are listed, and every tenant
   appears under the building they belong to [A-3]. Paid tenants are shown
   alongside unpaid ones. (Scale: OPEN-16; the one-page form on a phone: OPEN-15.)
3. **Row content.** Each tenant row shows: the tenant's name [A-4], the payment
   state from the closed set paid | part paid | not paid, the amount still owed
   on that tenant, the phone number, the days late, and the tenant's current
   chase stage once one has been logged. Payment state and chase stage are two
   separate fields shown together, per the OPEN-1 decision; the payment state is
   never changed by logging a call or promise. (Stage list: OPEN-2; who sets
   "part paid": OPEN-7; days-late rule: OPEN-8, OPEN-9.)
4. **Totals.** A grand total "still to collect" across all buildings: the sum of
   unpaid balances of tenants marked not paid or part paid (the OPEN-11
   decision). It is recomputed whenever a payment amount or payment state
   changes and is not reduced by logging a call or a promise. Promised amounts,
   if shown, are a separate figure clearly outside this total.
5. **Two actions per tenant.** "Log a call" and "log a promise to pay". Each
   moves the tenant to its stage (OPEN-2) and automatically records the date
   and time of the action [A-8]. Promise fields: OPEN-3. Repeated actions:
   OPEN-5.
6. **Stage and totals respond together.** When an action is logged, the
   tenant's stage, the row and the totals are all up to date by the time the
   action is finished.
7. **Records in the owner's spreadsheet.** Tenants, phone numbers, amounts due
   and paid, due dates, logged actions and stages all live in the spreadsheet
   [A-9]. The board reads from it every time it is opened and writes logged
   actions back to it (and payment state changes too, if OPEN-14 decides the
   owner records payments on the board). The owner can still open, edit and
   export the spreadsheet directly.
8. **The board matches the spreadsheet.** What the owner sees on opening is the
   spreadsheet's current state, not an older copy [A-10]. A hand edit to the
   spreadsheet is reflected on the next open.
9. **Private access for the owner** from a phone and a computer through a link
   [A-11]; the level of protection is OPEN-13's to decide.
10. **A defined spreadsheet layout.** Columns for building, tenant, phone
    number, amount due, amount paid and due date; somewhere to hold the logged
    stage. A template is supplied if the owner's current spreadsheet does not
    have this shape (OPEN-18).
11. **Checks at the edge.** The board refuses to save an action with no tenant
    attached, and it does not allow a tenant to show as paid while their
    recorded balance is above zero [A-12].

---

## 5. Not building, and why

| Not building | Why |
|---|---|
| **Collecting rent** — online payments, transfers, cards | The brief is a board that shows status. Money moves as it does now; collecting it means handling funds, fees and reconciliation, none of which was asked for. |
| **Anything the tenant sees or receives** — statements, receipts, notices, reminders, a tenant sign-in | Tenants are not users in the brief; the board is the owner's morning view [A-7]. |
| **Sending messages automatically** — text, chat or email reminders | The brief's action is "logging a call", made by a person. Automatic messaging is a separate job with its own consent, cost and failure modes. |
| **Bookkeeping and accounts** — invoices, deposits, expenses, profit, tax, month-end reports | The spreadsheet remains the book of record. A board is not a ledger, and the brief asks for a position, not a set of accounts. |
| **Generating rent charges** | The amount owed is a record kept in the spreadsheet [A-13]; the brief asks to show what is due, not to bill it. |
| **Reading the bank to mark tenants paid by itself** | Not in the brief; payment facts are entered by a person (OPEN-14). |
| **Lease management, rent increases, maintenance requests, marketing empty units** | A different product; nothing in the brief touches them. |
| **An installable phone application, or working without a connection** | A page opened from a link does what "opens each morning" asks; an installable application adds a store, updates and a second place to be. |
| **User roles and permissions for staff** | The brief names one owner. If OPEN-13 adds other people, that changes the scope deliberately — not by default. |
| **Trends, charts, month-on-month history, extra dashboards** | The brief asks for today's position and one total; more views would crowd the one page. |
| **Rules that decide who to call, or calls in what order; self-firing reminders** | The brief gives the owner the facts; the judgement stays with the owner. |
| **Importing from other bookkeeping systems** | Records start in, and stay in, the owner's spreadsheet (OPEN-18). |
| **A public website, marketing pages, a custom brand identity** | The only user is the owner. No brand kit exists in the project folder today [A-14]; for a private tool a brand is optional. |

---

## 6. Phasing

**Phase 1 — "The morning picture" (ships first).**
The board reading the owner's real spreadsheet: every building and tenant, the
payment state, the amount owed, the phone number, the days late, and the total
still to collect; opened from a private link on phone and computer. No stage
logging yet. This phase proves the numbers match the records and that the
owner can read the whole position in under a minute.
*Starts when:* OPEN-6, OPEN-8, OPEN-9, OPEN-12, OPEN-15, OPEN-16, OPEN-18 are
answered.

**Phase 2 — "The chase" (the second sentence of the brief).**
Log a call; log a promise to pay; the tenant moves to its stage; the totals
recompute; the action is written to the spreadsheet and survives the next open.
*Starts when:* OPEN-2, OPEN-3, OPEN-4, OPEN-5, OPEN-14 are answered (OPEN-1
and OPEN-11 are already resolved).

**Phase 3 — "The answers" (waits).**
Everything that exists only once an open question is settled: history of
actions (OPEN-19), broken-promise flagging (OPEN-4), repeated-call behaviour
(OPEN-5), running arrears (OPEN-10), extra people with access (OPEN-13),
several owners on one board (OPEN-17), departing tenants and vacant units
(OPEN-20). Each is built only if the client's answer asks for it.
*Starts when:* the relevant OPEN items are answered.

**In no phase:** everything in section 5.

Phase 1 and Phase 2 together are the brief. Nothing in section 5 becomes a
phase later.

---

## 7. Success metrics

The brief contains no numbers, so these targets are proposals for the client
to agree [A-15].

| # | Metric | Target | How it is measured |
|---|---|---|---|
| 1 | Time to read the position | The owner can state the total still to collect and the first tenant to call within 60 seconds of opening | Timed at 5 real morning opens |
| 2 | Daily habit | The owner opens the board on at least 5 of 7 mornings, for 4 weeks running | Open log |
| 3 | Freshness | 100% of opens show the spreadsheet's current values; a hand edit is reflected on the next open | Side-by-side check each morning for the first 2 weeks |
| 4 | Total accuracy | Board total equals the sum of per-tenant balances in the spreadsheet, to the currency unit, on 100% of daily checks | Daily check |
| 5 | Totals update | A recorded payment change moves the total by exactly that amount before the next morning | Checked on every change |
| 6 | Completeness | Every tenant in the spreadsheet appears exactly once under the right building — 0 missing, 0 duplicates | Count check |
| 7 | Logging speed | A call or a promise is logged in at most 2 taps and at most 10 seconds per tenant | Timed session |
| 8 | No false "paid" | 0 tenants shown as paid with a non-zero recorded balance, in every check | Daily check |
| 9 | Action coverage | After 4 weeks, at least 80% of tenants shown as not paid or part paid have a logged call or promise | Board count |
| 10 | Replacement | In week 4, 100% of the owner's morning status checks happen on the board, not in the spreadsheet | Owner's own count |
| 11 | First load on a phone | The board first shows the list within 3 seconds on an ordinary mobile connection | 5 timed opens |
| 12 | Stage clarity | In week 2, the owner can say, unprompted, what stage any 5 named tenants are in | Spot check |
| 13 | Total holds on calls and promises | Logging a call or a promise leaves the "still to collect" total unchanged — movement of 0 | Checked on every logged action |

---

## 8. Open dependencies

**Waiting on the client** (the first one blocks the most):

1. **Answers to the open questions.** The ones that gate each phase:
   Phase 1 — OPEN-6, OPEN-8, OPEN-9, OPEN-12, OPEN-15, OPEN-16, OPEN-18.
   Phase 2 — OPEN-2, OPEN-3, OPEN-4, OPEN-5, OPEN-14 (OPEN-1, OPEN-11 already resolved).
   Phase 3 — OPEN-10, OPEN-13, OPEN-17, OPEN-19, OPEN-20.
2. **The spreadsheet.** A copy of the owner's current spreadsheet, or agreement
   to a new template; its columns; who else edits it; access granted for the
   board to read and write (OPEN-18).
3. **The tenant records.** The list of buildings and tenants, phone numbers,
   and the amounts due and paid as they stand today. The client supplies these
   and is responsible for their accuracy and for holding the tenants' personal
   details [A-16].
4. **Account ownership.** Who owns the hosting account and the spreadsheet
   account, and who grants the board access [A-17].
5. **Who works the board besides the owner** (OPEN-13, OPEN-14).
6. **Confirmation that the phase-gate answers above are final** before work on
   that phase starts.
7. **Optional: a brand kit** — colours, logo, pictures. None is in the project
   folder today; for a private single-owner tool this is optional.

**Waiting on the build side** (the documents after this one):

- `TECH-STACK.md` and `IMPLEMENTATION-PLAN.md` exist as of 20 Dec 2026, written
  from this PRD and the stated scale of 100 users. (Edited here: this bullet
  said the two documents did not exist yet; they now do.) Every rule that
  depends on an open question in this PRD is held as a named constant or a
  stored mapping in those documents, so a phase-gate answer is an edit, not a
  rebuild.
- The first visual of the board waits on OPEN-15 (devices) and the brand answer
  above; the plan uses phone-first and no brand kit as the placeholder.

---

## 9. Assumptions

Each entry is a place where a real client briefing would have filled a blank.
None of them answers an OPEN question; where an assumption touches one, the
question is named. If any assumption is wrong, say so and the statements that
rely on it change.

- **A-1. One owner runs the business** — no finance team, no property-management office. (If others need access: OPEN-13.)
- **A-2. The record keeper is usually the owner**; possibly a family member, assistant or bookkeeper. (OPEN-13, OPEN-14.)
- **A-3. Each tenant belongs to exactly one building and appears once on the board**; there is no separate unit or apartment level.
- **A-4. Each tenant row is identified by the tenant's name**, shown beside the phone number.
- **A-5. Today the owner keeps tenants and payments in a spreadsheet** and reads it by hand each morning to see who is late.
- **A-6. A caller, if there is one, is someone the owner trusts with the late list** but who does not change rent records.
- **A-7. Tenants are never users**: they do not see the board, log anything or receive messages from the product.
- **A-8. Every logged action automatically records the date and time it happened.**
- **A-9. The spreadsheet is the single record**: every tenant fact and every logged action lives there, not in a private store beside it.
- **A-10. The board is read fresh each time it is opened** and never shows an older copy of the spreadsheet.
- **A-11. The owner uses the board on both a phone and a computer** (phone in the morning, perhaps a desk computer later).
- **A-12. The board refuses an action with no tenant attached** and does not allow a tenant to show as paid while a recorded balance is above zero.
- **A-13. The amount a tenant owes is a record kept in the spreadsheet**, not something the board computes or generates.
- **A-14. No brand kit (colours, logo, pictures) has been supplied**; none is in the project folder today.
- **A-15. The success targets in section 7 are proposals**; the brief contains no numbers.
- **A-16. The client supplies the tenant data and is responsible for its accuracy** and for holding the tenants' personal details.
- **A-17. The client owns the hosting and spreadsheet accounts** the board runs on; nothing is billed to the builder.
