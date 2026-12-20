-- Rent due board — board columns, open policies, grants and demo rows on public.tenancies.
-- Applied to project zfniyibpimktkshztkue (rent-board, ap-south-1) via the Supabase MCP apply_migration tool.

alter table public.tenancies
  add column if not exists phone text not null default '',
  add column if not exists due_date date,
  add column if not exists stage text not null default '',
  add column if not exists promise_date date,
  add column if not exists promise_amount_minor integer,
  add column if not exists note text,
  add column if not exists last_action_at timestamptz;

update public.tenancies set due_date = month where due_date is null;

alter table public.tenancies drop constraint if exists tenancies_status_check;
alter table public.tenancies
  add constraint tenancies_status_check check (status in ('paid', 'part_paid', 'not_paid'));

alter table public.tenancies enable row level security;

drop policy if exists "tenancies are readable by anyone" on public.tenancies;
drop policy if exists "tenancies are insertable by anyone" on public.tenancies;
drop policy if exists "tenancies are updatable by anyone" on public.tenancies;
drop policy if exists "tenancies are deletable by anyone" on public.tenancies;
drop policy if exists tenancies_select_anyone on public.tenancies;
drop policy if exists tenancies_insert_anyone on public.tenancies;
drop policy if exists tenancies_update_anyone on public.tenancies;
drop policy if exists tenancies_delete_anyone on public.tenancies;

create policy tenancies_select_anyone on public.tenancies
  for select to anon, authenticated using (true);
create policy tenancies_insert_anyone on public.tenancies
  for insert to anon, authenticated with check (true);
create policy tenancies_update_anyone on public.tenancies
  for update to anon, authenticated using (true) with check (true);
create policy tenancies_delete_anyone on public.tenancies
  for delete to anon, authenticated using (true);

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.tenancies to anon, authenticated;

insert into public.tenancies
  (id, building, flat, tenant_name, phone, month, due_date, rent_minor, amount_paid_minor, status, stage, promise_date, promise_amount_minor, note, last_action_at)
values
  ('a0000000-0000-4000-8000-000000000001', 'Sunrise Apartments', 'A-101', 'Ramesh Kumar', '+91 98765 00001', '2026-12-01', '2026-12-05', 1200000, 1200000, 'paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000002', 'Sunrise Apartments', 'A-102', 'Priya Sharma', '+91 98765 00002', '2026-12-01', '2026-12-05', 1500000, 700000, 'part_paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000003', 'Sunrise Apartments', 'A-103', 'Arjun Mehta', '+91 98765 00003', '2026-12-01', '2026-12-05', 1200000, 0, 'not_paid', 'Called', null, null, null, '2026-12-18T10:15:00+05:30'),
  ('a0000000-0000-4000-8000-000000000004', 'Sunrise Apartments', 'A-104', 'Fatima Sheikh', '+91 98765 00004', '2026-12-01', '2026-12-19', 1800000, 0, 'not_paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000005', 'Lakeview Flats', 'B-201', 'Vikram Rao', '+91 98765 00005', '2026-12-01', '2026-12-05', 1400000, 1400000, 'paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000006', 'Lakeview Flats', 'B-202', 'Sneha Patil', '+91 98765 00006', '2026-12-01', '2026-12-05', 1400000, 1400000, 'paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000007', 'Lakeview Flats', 'B-203', 'Imran Qureshi', '+91 98765 00007', '2026-12-01', '2026-12-05', 1600000, 500000, 'part_paid', 'Promised', '2026-12-22', 800000, 'Salary credit on Monday', '2026-12-19T18:40:00+05:30'),
  ('a0000000-0000-4000-8000-000000000008', 'Lakeview Flats', 'B-204', 'Deepa Nair', '+91 98765 00008', '2026-12-01', '2026-12-10', 1300000, 0, 'not_paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000009', 'Palm Court', 'C-301', 'Suresh Reddy', '+91 98765 00009', '2026-12-01', '2026-12-05', 1100000, 1100000, 'paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000010', 'Palm Court', 'C-302', 'Ananya Iyer', '+91 98765 00010', '2026-12-01', '2026-12-20', 1100000, 0, 'not_paid', '', null, null, null, null),
  ('a0000000-0000-4000-8000-000000000011', 'Palm Court', 'C-303', 'Rajesh Verma', '+91 98765 00011', '2026-12-01', '2026-12-05', 1250000, 0, 'not_paid', 'Called', null, null, null, '2026-12-17T09:05:00+05:30'),
  ('a0000000-0000-4000-8000-000000000012', 'Palm Court', 'C-304', 'Kavita Joshi', '+91 98765 00012', '2026-12-01', '2026-12-15', 1250000, 900000, 'part_paid', '', null, null, null, null)
on conflict (id) do nothing;
