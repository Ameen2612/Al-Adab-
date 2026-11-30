import { createClient } from '@/utils/supabase/server'
import { getSession } from '@/utils/supabase/auth'
import { naira } from '@/utils/format'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import ExpenseForm from './ExpenseForm'
import ExpenseActions from './ExpenseActions'

const badge: Record<string, string> = {
  pending: 'bg-orange-100 text-orange-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
  void: 'bg-slate-100 text-slate-500',
}

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const supabase = await createClient()
  const session = await getSession()
  const { status } = await searchParams
  const canDecide = session?.role === 'admin' || session?.role === 'proprietor'

  let query = supabase.from('expenses')
    .select('id, spent_on, description, payee, amount, status, decision_note, expense_categories(name), money_accounts(name)')
    .order('spent_on', { ascending: false }).order('created_at', { ascending: false }).limit(200)
  if (status) query = query.eq('status', status)

  const [{ data: expenses }, { data: categories }, { data: accounts }] = await Promise.all([
    query,
    supabase.from('expense_categories').select('id, name').eq('is_active', true).order('name'),
    supabase.from('money_accounts').select('id, name').eq('is_active', true).order('name'),
  ])

  const rows: any[] = expenses || []
  const approvedTotal = rows.filter(r => r.status === 'approved').reduce((s, r) => s + Number(r.amount), 0)
  const pendingTotal = rows.filter(r => r.status === 'pending').reduce((s, r) => s + Number(r.amount), 0)

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/finance" className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ArrowLeft className="w-6 h-6" /></Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Expenses</h1>
          <p className="text-slate-500">Approved {naira(approvedTotal)} · Waiting for approval {naira(pendingTotal)}</p>
        </div>
      </div>

      <ExpenseForm categories={categories || []} accounts={accounts || []} />

      <div className="flex gap-2 my-6 text-sm">
        {[['', 'All'], ['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['void', 'Void']].map(([v, l]) => (
          <Link key={v} href={v ? `/finance/expenses?status=${v}` : '/finance/expenses'}
            className={`px-3 py-1.5 rounded-full border ${((status || '') === v) ? 'bg-green-700 text-white border-green-700' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{l}</Link>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm divide-y divide-slate-100">
        {rows.map(e => (
          <div key={e.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-slate-900">{e.description}</p>
              <p className="text-xs text-slate-500">
                {e.spent_on} · {e.expense_categories?.name} · from {e.money_accounts?.name}{e.payee ? ` · ${e.payee}` : ''}
              </p>
              {e.decision_note && <p className="text-xs text-slate-400 mt-0.5">Note: {e.decision_note}</p>}
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className={`text-xs font-bold px-2 py-1 rounded-full capitalize ${badge[e.status]}`}>{e.status}</span>
              <span className="font-bold text-slate-900 w-28 text-right">{naira(e.amount)}</span>
              {canDecide && <ExpenseActions id={e.id} status={e.status} />}
            </div>
          </div>
        ))}
        {rows.length === 0 && <div className="p-8 text-center text-slate-500 text-sm">No expenses here yet.</div>}
      </div>
    </div>
  )
}
