-- Phase 1, step 2 of 2: lock the database down.
-- Run AFTER 20261130000001_add_finance_roles.sql.
--
-- What this does
--   1. Adds helper functions that answer "what is this user's role?" without
--      tripping over row-level security on the profiles table.
--   2. Removes every old policy and turns row-level security ON for all tables.
--   3. Creates the new, role-based policies.
--   4. Removes the trigger that made every new sign-up a student.
--   5. Closes the public upload hole in storage and creates a private bucket
--      for applicants' passport photos.
--
-- Safe to run more than once.
--
-- Note: the server actions use the service-role key for account management,
-- which bypasses these policies on purpose. Everything else in the app runs as
-- the signed-in user and is limited by what is written below.

begin;

-- ---------------------------------------------------------------------------
-- 1. Helper functions
--    SECURITY DEFINER so they can read profiles without recursing into the
--    profiles policies. Roles are compared as text so this file does not
--    depend on enum values being usable inside the same transaction.
-- ---------------------------------------------------------------------------

create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid()
$$;

create or replace function public.has_role(variadic allowed text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public.app_role() = any (allowed), false)
$$;

-- Students this user may see: themselves, or their children (parents).
create or replace function public.my_student_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select s.id from public.students s where s.profile_id = auth.uid()
  union
  select ps.student_id from public.parent_student ps where ps.parent_id = auth.uid()
$$;

-- Is this user a teacher of the class (class teacher or listed on the class)?
create or replace function public.teaches_class(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.class_teachers ct where ct.class_id = cid and ct.teacher_id = auth.uid())
      or exists (select 1 from public.classes c where c.id = cid and c.class_teacher_id = auth.uid())
$$;

-- Is this subject assigned to this user?
create or replace function public.teaches_subject(sid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.subjects s where s.id = sid and s.teacher_id = auth.uid())
$$;

-- ---------------------------------------------------------------------------
-- 2. Remove the old sign-up trigger and the fee-check stub
-- ---------------------------------------------------------------------------

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. Remove every old policy, then switch row-level security on everywhere
-- ---------------------------------------------------------------------------

do $$
declare r record;
begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

drop function if exists public.is_fee_cleared(uuid, uuid, public.term_type);

alter table public.academic_sessions enable row level security;
alter table public.admissions        enable row level security;
alter table public.attendance        enable row level security;
alter table public.class_teachers    enable row level security;
alter table public.classes           enable row level security;
alter table public.events            enable row level security;
alter table public.fee_structures    enable row level security;
alter table public.gallery           enable row level security;
alter table public.notices           enable row level security;
alter table public.parent_student    enable row level security;
alter table public.payments          enable row level security;
alter table public.posts             enable row level security;
alter table public.profiles          enable row level security;
alter table public.results           enable row level security;
alter table public.students          enable row level security;
alter table public.subjects          enable row level security;
alter table public.timetables        enable row level security;

-- ---------------------------------------------------------------------------
-- 4. Policies
--    Role groups (same as utils/roles.ts):
--      ADMINS  = admin, proprietor
--      LEADERS = admin, proprietor, principal
--      FINANCE = admin, proprietor, bursar
--    No write policy = nobody can write from the browser. Those tables are
--    written by server actions using the service-role key.
-- ---------------------------------------------------------------------------

-- academic_sessions: everyone signed in can read; administrators manage
create policy "Signed-in read sessions" on public.academic_sessions
  for select to authenticated using (true);
create policy "Admins manage sessions" on public.academic_sessions
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

-- admissions: the public form writes through the server (service role), so
-- there is NO anonymous access. Administrators review and update.
create policy "Admins read applications" on public.admissions
  for select to authenticated using (public.has_role('admin','proprietor'));
create policy "Admins update applications" on public.admissions
  for update to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));
create policy "Admins delete applications" on public.admissions
  for delete to authenticated using (public.has_role('admin','proprietor'));

-- attendance
create policy "Read attendance" on public.attendance
  for select to authenticated
  using (
    public.has_role('admin','proprietor','principal')
    or (public.has_role('teacher') and public.teaches_class(class_id))
    or student_id in (select public.my_student_ids())
  );
create policy "Mark attendance" on public.attendance
  for insert to authenticated
  with check (
    public.has_role('admin','proprietor')
    or (public.has_role('teacher') and public.teaches_class(class_id))
  );
create policy "Edit attendance" on public.attendance
  for update to authenticated
  using (
    public.has_role('admin','proprietor')
    or (public.has_role('teacher') and public.teaches_class(class_id))
  )
  with check (
    public.has_role('admin','proprietor')
    or (public.has_role('teacher') and public.teaches_class(class_id))
  );
create policy "Admins delete attendance" on public.attendance
  for delete to authenticated using (public.has_role('admin','proprietor'));

-- class_teachers
create policy "Signed-in read class teachers" on public.class_teachers
  for select to authenticated using (true);
create policy "Leaders manage class teachers" on public.class_teachers
  for all to authenticated
  using (public.has_role('admin','proprietor','principal'))
  with check (public.has_role('admin','proprietor','principal'));

-- classes: the public admission form lists classes, so anonymous read is allowed
create policy "Anyone reads classes" on public.classes
  for select to anon, authenticated using (true);
create policy "Leaders manage classes" on public.classes
  for all to authenticated
  using (public.has_role('admin','proprietor','principal'))
  with check (public.has_role('admin','proprietor','principal'));

-- events (public website)
create policy "Anyone reads events" on public.events
  for select to anon, authenticated using (true);
create policy "Admins manage events" on public.events
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

-- fee_structures
create policy "Signed-in read fees" on public.fee_structures
  for select to authenticated using (true);
create policy "Admins manage fees" on public.fee_structures
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

-- gallery (public website)
create policy "Anyone reads gallery" on public.gallery
  for select to anon, authenticated using (true);
create policy "Admins manage gallery" on public.gallery
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

-- notices
create policy "Read notices for my audience" on public.notices
  for select to authenticated
  using (
    audience = 'all'
    or (audience = 'student' and public.has_role('student','parent','admin','proprietor','principal'))
    or (audience = 'staff'   and public.has_role('teacher','principal','bursar','admin','proprietor'))
  );
create policy "Leaders manage notices" on public.notices
  for all to authenticated
  using (public.has_role('admin','proprietor','principal'))
  with check (public.has_role('admin','proprietor','principal'));

-- parent_student
create policy "Read own parent links" on public.parent_student
  for select to authenticated
  using (parent_id = auth.uid() or public.has_role('admin','proprietor'));
create policy "Admins manage parent links" on public.parent_student
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

-- payments: money is only ever added from the browser side. No update or
-- delete policy exists, so a recorded payment cannot be edited or removed.
create policy "Read payments" on public.payments
  for select to authenticated
  using (
    public.has_role('admin','proprietor','bursar')
    or student_id in (select public.my_student_ids())
  );
create policy "Finance records payments" on public.payments
  for insert to authenticated
  with check (public.has_role('admin','proprietor','bursar'));

-- posts (public blog)
create policy "Anyone reads published posts" on public.posts
  for select to anon, authenticated using (published = true);
create policy "Admins manage posts" on public.posts
  for all to authenticated
  using (public.has_role('admin','proprietor'))
  with check (public.has_role('admin','proprietor'));

-- profiles: nobody can write from the browser (this closes role escalation).
-- Staff can read everyone; everyone else sees themselves and school staff.
create policy "Read profiles" on public.profiles
  for select to authenticated
  using (
    id = auth.uid()
    or public.has_role('admin','proprietor','principal','bursar','teacher')
    or role::text in ('teacher','principal','bursar','admin','proprietor')
  );

-- results
create policy "Read results" on public.results
  for select to authenticated
  using (
    public.has_role('admin','proprietor','principal')
    or (public.has_role('teacher') and (public.teaches_subject(subject_id) or public.teaches_class(class_id)))
    or student_id in (select public.my_student_ids())
  );
create policy "Enter results" on public.results
  for insert to authenticated
  with check (
    public.has_role('admin','proprietor')
    or (public.has_role('teacher') and public.teaches_subject(subject_id))
  );
create policy "Edit results" on public.results
  for update to authenticated
  using (
    public.has_role('admin','proprietor')
    or (public.has_role('teacher') and public.teaches_subject(subject_id))
  )
  with check (
    public.has_role('admin','proprietor')
    or (public.has_role('teacher') and public.teaches_subject(subject_id))
  );
create policy "Admins delete results" on public.results
  for delete to authenticated using (public.has_role('admin','proprietor'));

-- students: staff see everyone; a student or parent sees only their own
create policy "Read students" on public.students
  for select to authenticated
  using (
    public.has_role('admin','proprietor','principal','bursar','teacher')
    or id in (select public.my_student_ids())
  );

-- subjects
create policy "Signed-in read subjects" on public.subjects
  for select to authenticated using (true);
create policy "Leaders manage subjects" on public.subjects
  for all to authenticated
  using (public.has_role('admin','proprietor','principal'))
  with check (public.has_role('admin','proprietor','principal'));

-- timetables
create policy "Signed-in read timetables" on public.timetables
  for select to authenticated using (true);
create policy "Leaders manage timetables" on public.timetables
  for all to authenticated
  using (public.has_role('admin','proprietor','principal'))
  with check (public.has_role('admin','proprietor','principal'));

-- ---------------------------------------------------------------------------
-- 5. Storage
-- ---------------------------------------------------------------------------

-- Old rules let anyone on the internet upload to, and list, the documents bucket.
drop policy if exists "Public Uploads" on storage.objects;
drop policy if exists "Public View Files" on storage.objects;
drop policy if exists "Admins upload site images" on storage.objects;
drop policy if exists "Admins manage site images" on storage.objects;

-- The documents bucket stays public so website images load by their link
-- (public links do not need a select policy). Only administrators may add or
-- change files, and only in the folders the website admin uses.
create policy "Admins upload site images" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and public.has_role('admin','proprietor')
    and (name like 'blog/%' or name like 'gallery/%')
  );
create policy "Admins manage site images" on storage.objects
  for all to authenticated
  using (bucket_id = 'documents' and public.has_role('admin','proprietor'))
  with check (bucket_id = 'documents' and public.has_role('admin','proprietor'));

-- Private bucket for applicants' passport photos: no policies at all, so only
-- the server (service role) can read or write it. Admins see photos through
-- short-lived signed links.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('applicant-passports', 'applicant-passports', false, 5242880,
        array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

commit;
