# Database migrations

Run these in the Supabase **SQL Editor**, one file at a time, in filename order.
Each file is safe to run again.

| File | What it does |
| --- | --- |
| `20261130000001_add_finance_roles.sql` | Adds the `bursar` and `proprietor` roles. Run it alone first. |
| `20261130000002_security_baseline.sql` | Turns on row-level security everywhere, replaces the old policies, closes the open file uploads, creates the private passport bucket. |
| `20261130000003_finance_core.sql` | Finance tables, receipts, expenses, views. |
| `20261130000004_reset_requests.sql` | Student password-reset requests for the school office. |

Also, in the Supabase dashboard:

- Authentication > Sign In / Providers: turn **off** "Allow new users to sign up" and anonymous sign-ins.
- If the service-role key was ever committed or shared, rotate it (Project Settings > API) and update the `SUPABASE_SERVICE_ROLE_KEY` environment variable.

After running, create the first proprietor account: add a user in Authentication > Users, then
`update public.profiles set role = 'proprietor' where email = '<their email>';`
(insert the profile row first if one does not exist yet).
