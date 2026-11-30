import { createClient } from '@/utils/supabase/server'
import { getSession } from '@/utils/supabase/auth'
import { FINANCE } from '@/utils/roles'
import { fullName } from '@/utils/format'
import { paymentDay } from '@/utils/finance-summary'

// Every payment, reversal and approved expense in a date range, for Excel.
export async function GET(request: Request) {
  const session = await getSession()
  if (!session || !FINANCE.includes(session.role)) return new Response('Forbidden', { status: 403 })

  const url = new URL(request.url)
  const ok = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)
  const from = ok(url.searchParams.get('from'))
  const to = ok(url.searchParams.get('to'))
  if (!from || !to) return new Response('Bad dates', { status: 400 })

  const supabase = await createClient()
  const [{ data: pays }, { data: exps }] = await Promise.all([
    supabase.from('student_ledger')
      .select('amount, method, paid_on, reverses_id, created_at, receipt_no, reason, money_accounts(name), students(admission_number, profiles:student_profile_link(first_name, last_name))')
      .eq('entry_type', 'payment')
      .or(`and(reverses_id.is.null,paid_on.gte.${from},paid_on.lte.${to}),and(reverses_id.not.is.null,created_at.gte.${from}T00:00:00Z,created_at.lte.${to}T23:59:59Z)`),
    supabase.from('expenses')
      .select('spent_on, description, payee, amount, expense_categories(name), money_accounts(name)')
      .eq('status', 'approved').gte('spent_on', from).lte('spent_on', to),
  ])

  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows: string[][] = []
  for (const r of (pays || []) as any[]) {
    const sign = r.reverses_id ? -1 : 1
    rows.push([paymentDay(r), r.reverses_id ? 'Payment reversed' : 'Payment', `${fullName(r.students?.profiles)} (${r.students?.admission_number ?? ''})`,
      r.method ?? '', r.money_accounts?.name ?? '', String(sign * Number(r.amount)), r.receipt_no ?? r.reason ?? ''])
  }
  for (const e of (exps || []) as any[]) {
    rows.push([e.spent_on, 'Expense', e.description, e.expense_categories?.name ?? '', e.money_accounts?.name ?? '', String(-Number(e.amount)), e.payee ?? ''])
  }
  rows.sort((a, b) => a[0].localeCompare(b[0]))

  const csv = ['Date,Type,Details,Method / Category,Account,Amount (+in / -out),Reference', ...rows.map(r => r.map(q).join(','))].join('\n')
  return new Response(csv, {
    headers: { 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename="finance-${from}-to-${to}.csv"` },
  })
}
