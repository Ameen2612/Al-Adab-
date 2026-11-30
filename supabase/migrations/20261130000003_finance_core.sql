-- Phase 2: finance data model.
-- Run AFTER the two Phase 1 files. Safe to run more than once.
--
-- Ideas
--   * Every student has an account. What they owe = charges - payments.
--   * Money rows are never edited or deleted. A mistake is fixed by adding a
--     REVERSAL row that points at the original (so the history stays honest).
--   * Every payment says which money account it went into (cash box, bank, POS).
--   * Expenses are submitted by the bursar and approved by the proprietor/admin.
--   * Every change to money is written to an audit log.

begin;

-- Where money physically sits ------------------------------------------------
create table if not exists public.money_accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  kind text not null check (kind in ('cash','bank','pos')),
  opening_balance numeric(14,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.money_accounts (name, kind) values
  ('Cash box', 'cash'),
  ('School bank account', 'bank'),
  ('POS terminal', 'pos')
on conflict (name) do nothing;

-- Student ledger: fees charged, opening balances, payments -------------------
create sequence if not exists public.receipt_seq start 1001;

create table if not exists public.student_ledger (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  session_id uuid references public.academic_sessions(id),
  term public.term_type,
  entry_type text not null check (entry_type in ('charge','opening_balance','payment')),
  amount numeric(14,2) not null check (amount > 0),
  description text,
  -- payments only
  method text check (method in ('cash','transfer','pos')),
  account_id uuid references public.money_accounts(id),
  paid_on date,
  payer_name text,
  receipt_no text unique,
  -- charges only
  fee_structure_id uuid references public.fee_structures(id),
  -- fixing mistakes
  reverses_id uuid unique references public.student_ledger(id),
  reason text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint payment_needs_details check (
    entry_type <> 'payment' or (method is not null and account_id is not null and paid_on is not null)
  ),
  constraint reversal_needs_reason check (reverses_id is null or reason is not null)
);

create index if not exists student_ledger_student_idx on public.student_ledger (student_id);
create index if not exists student_ledger_period_idx  on public.student_ledger (session_id, term);

-- One fee line is billed to a student once per term (unless reversed).
create unique index if not exists student_ledger_no_double_bill
  on public.student_ledger (student_id, session_id, term, fee_structure_id)
  where entry_type = 'charge' and reverses_id is null and fee_structure_id is not null;

-- Expenses -------------------------------------------------------------------
create table if not exists public.expense_categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  is_active boolean not null default true
);

insert into public.expense_categories (name) values
  ('Salaries'), ('Utilities'), ('Maintenance'), ('Stationery & supplies'),
  ('Transport'), ('Events'), ('Other')
on conflict (name) do nothing;

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null default current_date,
  category_id uuid not null references public.expense_categories(id),
  description text not null,
  payee text,
  amount numeric(14,2) not null check (amount > 0),
  account_id uuid not null references public.money_accounts(id),
  status text not null default 'pending' check (status in ('pending','approved','rejected','void')),
  submitted_by uuid references public.profiles(id) on delete set null,
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  decision_note text,
  created_at timestamptz not null default now()
);

create index if not exists expenses_status_idx on public.expenses (status, spent_on);

-- Audit log ------------------------------------------------------------------
create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  table_name text not null,
  row_id uuid,
  details jsonb
);

create or replace function public.log_money_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.audit_log (actor_id, action, table_name, row_id, details)
  values (auth.uid(), tg_op, tg_table_name, new.id, to_jsonb(new));
  return new;
end $$;

drop trigger if exists audit_student_ledger on public.student_ledger;
create trigger audit_student_ledger after insert on public.student_ledger
  for each row execute function public.log_money_change();

drop trigger if exists audit_expenses on public.expenses;
create trigger audit_expenses after insert or update on public.expenses
  for each row execute function public.log_money_change();

-- Receipt numbers and "ledger rows never change" ------------------------------
create or replace function public.ledger_before_insert()
returns trigger language plpgsql as $$
begin
  if new.entry_type = 'payment' and new.receipt_no is null and new.reverses_id is null then
    new.receipt_no := 'RCP-' || lpad(nextval('public.receipt_seq')::text, 6, '0');
  end if;
  return new;
end $$;

drop trigger if exists ledger_before_insert on public.student_ledger;
create trigger ledger_before_insert before insert on public.student_ledger
  for each row execute function public.ledger_before_insert();

create or replace function public.block_changes()
returns trigger language plpgsql as $$
begin
  raise exception 'Money records cannot be changed or deleted. Add a reversal instead.';
end $$;

drop trigger if exists ledger_no_update on public.student_ledger;
create trigger ledger_no_update before update or delete on public.student_ledger
  for each row execute function public.block_changes();

-- Expenses: only the decision fields may change, and rows can never be deleted
create or replace function public.expense_guard()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Expenses cannot be deleted. Mark them void instead.';
  end if;
  if new.amount <> old.amount or new.account_id <> old.account_id
     or new.category_id <> old.category_id or new.spent_on <> old.spent_on then
    raise exception 'Expense amount, account, category and date cannot be changed. Void it and add a new one.';
  end if;
  return new;
end $$;

drop trigger if exists expense_guard on public.expenses;
create trigger expense_guard before update or delete on public.expenses
  for each row execute function public.expense_guard();

-- Views ----------------------------------------------------------------------
-- A reversal undoes whatever the original row did.
create or replace view public.ledger_signed
with (security_invoker = true) as
select
  l.*,
  (case when l.entry_type = 'payment' then -1 else 1 end)
  * (case when l.reverses_id is not null then -1 else 1 end) * l.amount as owed_effect
from public.student_ledger l;

-- What each student owes now (positive = owes, negative = paid ahead)
create or replace view public.student_balances
with (security_invoker = true) as
select
  s.id as student_id,
  coalesce(sum(case when l.entry_type in ('charge','opening_balance') and l.reverses_id is null then l.amount
                    when l.entry_type in ('charge','opening_balance') and l.reverses_id is not null then -l.amount
                    else 0 end), 0) as total_charged,
  coalesce(sum(case when l.entry_type = 'payment' and l.reverses_id is null then l.amount
                    when l.entry_type = 'payment' and l.reverses_id is not null then -l.amount
                    else 0 end), 0) as total_paid,
  coalesce(sum(l.owed_effect), 0) as balance
from public.students s
left join public.ledger_signed l on l.student_id = s.id
group by s.id;

-- Money in each cash box / bank: opening + payments in - approved expenses out
create or replace view public.account_balances
with (security_invoker = true) as
select
  a.id as account_id,
  a.name,
  a.kind,
  a.opening_balance,
  coalesce((select sum(case when l.reverses_id is null then l.amount else -l.amount end)
            from public.student_ledger l
            where l.account_id = a.id and l.entry_type = 'payment'), 0) as money_in,
  coalesce((select sum(e.amount) from public.expenses e
            where e.account_id = a.id and e.status = 'approved'), 0) as money_out,
  a.opening_balance
    + coalesce((select sum(case when l.reverses_id is null then l.amount else -l.amount end)
                from public.student_ledger l
                where l.account_id = a.id and l.entry_type = 'payment'), 0)
    - coalesce((select sum(e.amount) from public.expenses e
                where e.account_id = a.id and e.status = 'approved'), 0) as balance
from public.money_accounts a;

-- Reversal rows have no account_id of their own; give them the original's.
create or replace function public.ledger_fill_reversal()
returns trigger language plpgsql as $$
declare o public.student_ledger;
begin
  if new.reverses_id is not null then
    select * into o from public.student_ledger where id = new.reverses_id;
    if o.id is null then raise exception 'Original entry not found.'; end if;
    if o.reverses_id is not null then raise exception 'A reversal cannot itself be reversed.'; end if;
    new.student_id := o.student_id;
    new.session_id := o.session_id;
    new.term := o.term;
    new.entry_type := o.entry_type;
    new.amount := o.amount;
    new.account_id := o.account_id;
    new.method := o.method;
    new.paid_on := coalesce(new.paid_on, o.paid_on);
    new.fee_structure_id := o.fee_structure_id;
  end if;
  return new;
end $$;

drop trigger if exists ledger_fill_reversal on public.student_ledger;
create trigger ledger_fill_reversal before insert on public.student_ledger
  for each row execute function public.ledger_fill_reversal();
-- (Postgres runs BEFORE triggers first and checks NOT NULL / CHECK rules
--  afterwards, so a reversal can be inserted with just reverses_id + reason.)

-- Bill a term: one charge per fee line for every student in that class --------
create or replace function public.bill_term(p_session uuid, p_term public.term_type)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  if not public.has_role('admin','proprietor','bursar') then
    raise exception 'Not allowed.';
  end if;

  insert into public.student_ledger
    (student_id, session_id, term, entry_type, amount, description, fee_structure_id, created_by)
  select s.id, f.session_id, f.term, 'charge', f.amount,
         coalesce(f.description, 'School fees'), f.id, auth.uid()
  from public.fee_structures f
  join public.students s on s.current_class_id = f.class_id
  where f.session_id = p_session and f.term = p_term and f.amount > 0
  on conflict do nothing;

  get diagnostics n = row_count;
  return n;
end $$;

-- Row-level security ----------------------------------------------------------
alter table public.money_accounts    enable row level security;
alter table public.student_ledger    enable row level security;
alter table public.expense_categories enable row level security;
alter table public.expenses          enable row level security;
alter table public.audit_log         enable row level security;

drop policy if exists "Finance reads money accounts" on public.money_accounts;
create policy "Finance reads money accounts" on public.money_accounts
  for select to authenticated using (public.has_role('admin','proprietor','bursar'));
drop policy if exists "Admins manage money accounts" on public.money_accounts;
create policy "Admins manage money accounts" on public.money_accounts
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

drop policy if exists "Read ledger" on public.student_ledger;
create policy "Read ledger" on public.student_ledger
  for select to authenticated
  using (
    public.has_role('admin','proprietor','bursar')
    or student_id in (select public.my_student_ids())
  );
drop policy if exists "Finance adds ledger rows" on public.student_ledger;
create policy "Finance adds ledger rows" on public.student_ledger
  for insert to authenticated
  with check (
    public.has_role('admin','proprietor')
    or (public.has_role('bursar') and reverses_id is null)   -- only admins/proprietor reverse
  );

drop policy if exists "Finance reads categories" on public.expense_categories;
create policy "Finance reads categories" on public.expense_categories
  for select to authenticated using (public.has_role('admin','proprietor','bursar'));
drop policy if exists "Admins manage categories" on public.expense_categories;
create policy "Admins manage categories" on public.expense_categories
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

drop policy if exists "Finance reads expenses" on public.expenses;
create policy "Finance reads expenses" on public.expenses
  for select to authenticated using (public.has_role('admin','proprietor','bursar'));
drop policy if exists "Finance submits expenses" on public.expenses;
create policy "Finance submits expenses" on public.expenses
  for insert to authenticated
  with check (
    public.has_role('admin','proprietor','bursar')
    and status = 'pending'
    and submitted_by = auth.uid()
  );
drop policy if exists "Admins decide expenses" on public.expenses;
create policy "Admins decide expenses" on public.expenses
  for update to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

drop policy if exists "Admins read audit log" on public.audit_log;
create policy "Admins read audit log" on public.audit_log
  for select to authenticated using (public.has_role('admin','proprietor'));

commit;
