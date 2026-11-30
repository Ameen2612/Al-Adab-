import { createClient } from '@/utils/supabase/server'
import { getSession } from '@/utils/supabase/auth'
import { naira, fullName, methodLabel } from '@/utils/format'
import { Banknote, Plus, FileText, Users, Wallet, Landmark, Smartphone, ClipboardList, AlertCircle } from 'lucide-react'
import Link from 'next/link'
import BillTermCard from './BillTermCard'

const accountIcon: Record<string, any> = { cash: Wallet, bank: Landmark, pos: Smartphone }

export default async function FinancePage() {
  const supabase = await createClient()
  const session = await getSession()
  const canSeeAll = session?.role === 'admin' || session?.role === 'proprietor'

  const { data: current } = await supabase
    .from('academic_sessions').select('id, name, current_term').eq('is_current', true).single()
  const term = current?.current_term || '1st Term'

  const monthStart = new Date(); monthStart.setDate(1)
  const monthStartStr = monthStart.toISOString().slice(0, 10)

  const [balancesRes, termPaymentsRes, accountsRes, pendingRes, monthExpRes, recentRes] = await Promise.all([
    supabase.from('student_balances').select('student_id, total_charged, total_paid, balance'),
    supabase.from('student_ledger').select('amount, reverses_id')
      .eq('entry_type', 'payment').eq('session_id', current?.id ?? '').eq('term', term),
    supabase.from('account_balances').select('account_id, name, kind, balance, money_in, money_out').order('name'),
    supabase.from('expenses').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('expenses').select('amount').eq('status', 'approved').gte('spent_on', monthStartStr),
    supabase.from('student_ledger')
      .select('id, amount, method, paid_on, receipt_no, students(id, admission_number, profiles:student_profile_link(first_name, last_name))')
      .eq('entry_type', 'payment').is('reverses_id', null)
      .order('created_at', { ascending: false }).limit(8),
  ])

  const balances = balancesRes.data || []
  const owing = balances.filter(b => Number(b.balance) > 0)
  const totalOwed = owing.reduce((s, b) => s + Number(b.balance), 0)
  const collectedThisTerm = (termPaymentsRes.data || [])
    .reduce((s, r: any) => s + (r.reverses_id ? -Number(r.amount) : Number(r.amount)), 0)
  const accounts = accountsRes.data || []
  const totalMoney = accounts.reduce((s, a) => s + Number(a.balance), 0)
  const spentThisMonth = (monthExpRes.data || []).reduce((s, e) => s + Number(e.amount), 0)
  const pendingExpenses = pendingRes.count || 0
  const recent: any[] = recentRes.data || []

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Finance</h1>
          <p className="text-slate-500 mt-1">{current?.name ? `${current.name} · ${term}` : 'No active session'}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/finance/owing" className="inline-flex items-center gap-2 bg-white text-slate-700 border border-slate-300 px-4 py-2.5 rounded-lg hover:bg-slate-50 font-medium">
            <Users className="w-5 h-5" /> Who owes
          </Link>
          <Link href="/finance/expenses" className="inline-flex items-center gap-2 bg-white text-slate-700 border border-slate-300 px-4 py-2.5 rounded-lg hover:bg-slate-50 font-medium">
            <ClipboardList className="w-5 h-5" /> Expenses
            {pendingExpenses > 0 && <span className="bg-orange-500 text-white text-xs rounded-full px-2 py-0.5">{pendingExpenses}</span>}
          </Link>
          <Link href="/finance/reports" className="inline-flex items-center gap-2 bg-white text-slate-700 border border-slate-300 px-4 py-2.5 rounded-lg hover:bg-slate-50 font-medium">
            <FileText className="w-5 h-5" /> Reports
          </Link>
          {canSeeAll && (
            <Link href="/finance/fees" className="inline-flex items-center gap-2 bg-white text-slate-700 border border-slate-300 px-4 py-2.5 rounded-lg hover:bg-slate-50 font-medium">
              <FileText className="w-5 h-5" /> Fee structure
            </Link>
          )}
          <Link href="/finance/record" className="inline-flex items-center gap-2 bg-brand-600 text-white px-5 py-2.5 rounded-lg hover:bg-brand-700 font-bold shadow-lg shadow-green-900/20">
            <Plus className="w-5 h-5" /> Record payment
          </Link>
        </div>
      </div>

      {/* Headline numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-brand-600 text-white p-6 rounded-2xl shadow-lg shadow-green-900/20">
          <p className="text-green-100 text-sm font-medium">Money on hand</p>
          <h2 className="text-3xl font-bold mt-1">{naira(totalMoney)}</h2>
          <p className="text-xs text-green-200 mt-2">Cash, bank and POS together</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-slate-500 text-sm font-medium">Collected this term</p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">{naira(collectedThisTerm)}</h2>
          <p className="text-xs text-slate-400 mt-2">{term}</p>
        </div>
        <Link href="/finance/owing" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-red-200 transition-colors">
          <p className="text-slate-500 text-sm font-medium">Still owed to the school</p>
          <h2 className={`text-2xl font-bold mt-1 ${totalOwed > 0 ? 'text-red-600' : 'text-brand-600'}`}>{naira(totalOwed)}</h2>
          <p className="text-xs text-slate-400 mt-2">{owing.length} student{owing.length === 1 ? '' : 's'} owing</p>
        </Link>
        <Link href="/finance/expenses" className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-slate-300 transition-colors">
          <p className="text-slate-500 text-sm font-medium">Spent this month</p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">{naira(spentThisMonth)}</h2>
          <p className="text-xs text-slate-400 mt-2">Approved expenses only</p>
        </Link>
      </div>

      {/* Where the money is */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {accounts.map((a: any) => {
          const Icon = accountIcon[a.kind] || Wallet
          return (
            <div key={a.account_id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-green-100 text-brand-600 rounded-lg"><Icon className="w-5 h-5" /></div>
                <h3 className="font-semibold text-slate-800">{a.name}</h3>
              </div>
              <p className="text-2xl font-bold text-slate-900">{naira(a.balance)}</p>
              <p className="text-xs text-slate-400 mt-1">In {naira(a.money_in)} · Out {naira(a.money_out)}</p>
            </div>
          )
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex justify-between items-center">
            <h3 className="font-bold text-slate-900">Recent payments</h3>
            <span className="text-xs text-slate-500">Last 8</span>
          </div>
          <div className="divide-y divide-slate-100">
            {recent.map(p => (
              <Link key={p.id} href={`/finance/receipt/${p.id}`} className="flex items-center justify-between p-4 hover:bg-slate-50 group">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-green-100 text-brand-600 flex items-center justify-center shrink-0"><Banknote className="w-5 h-5" /></div>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 text-sm truncate group-hover:text-brand-600">{fullName(p.students?.profiles)}</p>
                    <p className="text-xs text-slate-500">{p.paid_on} · {methodLabel[p.method] || p.method} · {p.receipt_no}</p>
                  </div>
                </div>
                <p className="font-bold text-slate-900 text-sm shrink-0">{naira(p.amount)}</p>
              </Link>
            ))}
            {recent.length === 0 && <div className="p-8 text-center text-slate-500 text-sm">No payments recorded yet.</div>}
          </div>
        </div>

        <div className="space-y-6">
          <BillTermCard term={term} />
          {balances.length > 0 && owing.length === 0 && (
            <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-brand-700 text-sm flex gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p>Nobody owes anything right now. If you haven&apos;t charged fees yet, use the button above, and add old balances from each student&apos;s statement.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
