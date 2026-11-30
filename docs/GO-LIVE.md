# Go-live checklist

## Before the first real day
- [ ] Supabase > Authentication: public sign-ups **off**, anonymous sign-ins **off**
- [ ] Service-role key rotated if it was ever shared; the new one is in Vercel
- [ ] Vercel environment variables set: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- [ ] All three migrations in `supabase/migrations/` have been run, in order
- [ ] Proprietor account exists and can sign in
- [ ] One account stays `admin` as a spare
- [ ] Current academic session exists and is marked current, with the right term
- [ ] Fee structure entered for every class (Finance > Fee structure)
- [ ] Money accounts match reality (cash box, bank, POS). Opening cash/bank balances set if needed:
      `update public.money_accounts set opening_balance = 0 where name = 'Cash box';`

## Loading the paper ledger
1. Finance > **Charge fees now** bills every student the current term's fees (safe to repeat).
2. Open each student with an old debt (Who owes > student) and add the **old balance** from the paper ledger.
3. Record payments already collected this term with their real dates (Record payment).
4. Compare **Who owes** (print or CSV) against the paper book for a few classes before trusting it.

## Test by role (do this once)
| Sign in as | Should see | Should NOT see |
| --- | --- | --- |
| Proprietor | Everything, Finance, Staff, expenses approval | |
| Bursar | Finance, record payments, add expenses | Approve expenses, reverse payments, Staff, Website CMS |
| Principal | Students, Academics, Notices, Staff | Finance |
| Teacher | Own classes' attendance, own subjects' results | Finance, Staff, other teachers' subjects |
| Student | Own dashboard, own results | Other students, Finance |

## Weekly email to the proprietor (optional)
1. Make a free account at resend.com and verify the school's domain.
2. In Vercel add: `CRON_SECRET` (any long random text), `RESEND_API_KEY`, `SUMMARY_FROM` (e.g. `Al-Adab <reports@yourdomain.com>`), `NEXT_PUBLIC_SITE_URL` (the live address).
3. Redeploy. It sends every Monday at 7am Lagos time (see `vercel.json`).
4. To test: open `/api/cron/weekly-summary` with the header `Authorization: Bearer <CRON_SECRET>`. Without the Resend keys it just shows what it would send.

## Backups
Supabase free plan has no automatic point-in-time backups. Before each term, run **Database > Backups** or export the key tables (student_ledger, expenses, students) to CSV.
