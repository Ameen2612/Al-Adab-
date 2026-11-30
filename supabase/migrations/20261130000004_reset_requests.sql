-- Students have no real inbox, so "forgot password" for them becomes a request
-- the school office sees and answers with a new temporary password.
begin;

create table if not exists public.password_reset_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  requested_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','done','dismissed')),
  handled_by uuid,
  handled_at timestamptz
);

-- One open request per student, so repeated clicks do not pile up.
create unique index if not exists password_reset_one_pending
  on public.password_reset_requests (profile_id) where status = 'pending';

alter table public.password_reset_requests enable row level security;

drop policy if exists "reset requests: admins read" on public.password_reset_requests;
create policy "reset requests: admins read" on public.password_reset_requests
  for select to authenticated using (public.has_role('admin','proprietor'));

-- No insert/update policies: the app writes with the server-side key only.

commit;
