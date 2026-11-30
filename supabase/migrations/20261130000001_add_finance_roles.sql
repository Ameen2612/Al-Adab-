-- Phase 1, step 1 of 2: new roles.
-- Run this on its own, FIRST. Postgres will not let a new enum value be used
-- in the same transaction that adds it, so it lives in its own file.

alter type public.user_role add value if not exists 'bursar';
alter type public.user_role add value if not exists 'proprietor';
