import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

export type Summary = {
  from: string
  to: string
  collected: number
  byMethod: Record<string, number>
  byAccount: Record<string, number>
  byDay: Record<string, number>
  spent: number
  byCategory: Record<string, number>
  net: number
  owedTotal: number
  owingCount: number
  pendingExpenses: number
  pendingTotal: number
}

const add = (m: Record<string, number>, k: string, v: number) => { m[k] = (m[k] ?? 0) + v }

// Payments count on the day they were paid; a reversal counts on the day it
// was made, so a cancelled payment shows up as money going back out.
export const paymentDay = (r: { reverses_id: string | null; paid_on: string | null; created_at: string }) =>
  r.reverses_id ? r.created_at.slice(0, 10) : (r.paid_on as string)

export async function buildSummary(supabase: SupabaseClient, from: string, to: string): Promise<Summary> {
  const [paymentsRes, expensesRes, balancesRes, pendingRes] = await Promise.all([
    supabase.from('student_ledger')
      .select('amount, method, paid_on, reverses_id, created_at, money_accounts(name)')
      .eq('entry_type', 'payment')
      .or(`and(reverses_id.is.null,paid_on.gte.${from},paid_on.lte.${to}),and(reverses_id.not.is.null,created_at.gte.${from}T00:00:00Z,created_at.lte.${to}T23:59:59Z)`),
    supabase.from('expenses')
      .select('amount, expense_categories(name)')
      .eq('status', 'approved').gte('spent_on', from).lte('spent_on', to),
    supabase.from('student_balances').select('balance').gt('balance', 0),
    supabase.from('expenses').select('amount').eq('status', 'pending'),
  ])

  const byMethod: Record<string, number> = {}
  const byAccount: Record<string, number> = {}
  const byDay: Record<string, number> = {}
  let collected = 0
  for (const r of (paymentsRes.data || []) as any[]) {
    const v = (r.reverses_id ? -1 : 1) * Number(r.amount)
    collected += v
    add(byMethod, r.method ?? 'other', v)
    add(byAccount, r.money_accounts?.name ?? 'Unknown', v)
    add(byDay, paymentDay(r), v)
  }

  const byCategory: Record<string, number> = {}
  let spent = 0
  for (const e of (expensesRes.data || []) as any[]) {
    spent += Number(e.amount)
    add(byCategory, e.expense_categories?.name ?? 'Other', Number(e.amount))
  }

  const owing = balancesRes.data || []
  const pending = pendingRes.data || []

  return {
    from, to, collected, byMethod, byAccount, byDay, spent, byCategory,
    net: collected - spent,
    owedTotal: owing.reduce((s, b: any) => s + Number(b.balance), 0),
    owingCount: owing.length,
    pendingExpenses: pending.length,
    pendingTotal: pending.reduce((s, e: any) => s + Number(e.amount), 0),
  }
}
