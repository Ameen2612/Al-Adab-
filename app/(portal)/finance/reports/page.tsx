import { createClient } from '@/utils/supabase/server'
import { buildSummary } from '@/utils/finance-summary'
import { naira, methodLabel } from '@/utils/format'
import { ArrowLeft, Download } from 'lucide-react'
import Link from 'next/link'
import PrintButton from '@/app/(portal)/results/student/[id]/PrintButton'

const iso = (d: Date) => d.toISOString().slice(0, 10)

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const supabase = await createClient()
  const sp = await searchParams

  const now = new Date()
  const today = iso(now)
  const validDate = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined)
  const from = validDate(sp.from) ?? iso(new Date(now.getFullYear(), now.getMonth(), 1))
  const to = validDate(sp.to) ?? today

  const s = await buildSummary(supabase, from, to)
  const days = Object.entries(s.byDay).sort(([a], [b]) => b.localeCompare(a))

  const preset = (label: string, f: Date, t: Date) => (
    <Link key={label} href={`/finance/reports?from=${iso(f)}&to=${iso(t)}`} className="px-3 py-1.5 rounded-full border border-slate-200 bg-white text-slate-600 hover:bg-brand-50 text-sm">{label}</Link>
  )
  const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 6)
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center justify-between gap-4 mb-6 print:hidden">
        <div className="flex items-center gap-4">
          <Link href="/finance" className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ArrowLeft className="w-6 h-6" /></Link>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        </div>
        <div className="flex gap-2">
          <a href={`/finance/reports/export?from=${from}&to=${to}`} className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"><Download className="w-4 h-4" /> CSV</a>
          <PrintButton />
        </div>
      </div>

      <form className="flex flex-wrap items-end gap-3 mb-4 print:hidden">
        <label className="text-sm text-slate-600">From<input type="date" name="from" defaultValue={from} max={today} className="block mt-1 p-2 border border-slate-200 rounded-lg" /></label>
        <label className="text-sm text-slate-600">To<input type="date" name="to" defaultValue={to} max={today} className="block mt-1 p-2 border border-slate-200 rounded-lg" /></label>
        <button className="px-5 py-2.5 bg-brand-600 text-white rounded-lg font-bold hover:bg-brand-700">Show</button>
      </form>
      <div className="flex flex-wrap gap-2 mb-8 print:hidden">
        {preset('Today', now, now)}
        {preset('Last 7 days', weekAgo, now)}
        {preset('This month', new Date(now.getFullYear(), now.getMonth(), 1), now)}
        {preset('Last month', lastMonthStart, lastMonthEnd)}
      </div>

      <h2 className="hidden print:block text-xl font-bold mb-1">Al-Adab School: finance report</h2>
      <p className="text-slate-500 mb-6">{from} to {to}</p>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <Stat label="Money in" value={naira(s.collected)} tone="text-brand-600" />
        <Stat label="Money out (approved)" value={naira(s.spent)} />
        <Stat label="Net" value={naira(s.net)} tone={s.net >= 0 ? 'text-brand-600' : 'text-red-600'} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Block title="Money in, by method" rows={Object.entries(s.byMethod).map(([k, v]) => [methodLabel[k] || k, v])} />
        <Block title="Money in, by account" rows={Object.entries(s.byAccount)} />
        <Block title="Money out, by category" rows={Object.entries(s.byCategory).sort(([, a], [, b]) => b - a)} />
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-bold text-slate-900 mb-3">Right now</h3>
          <Line k="Fees still owed" v={naira(s.owedTotal)} />
          <Line k="Students owing" v={String(s.owingCount)} />
          <Line k="Expenses waiting for approval" v={`${s.pendingExpenses} (${naira(s.pendingTotal)})`} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 mt-6">
        <h3 className="font-bold text-slate-900 mb-3">Day by day (money in)</h3>
        {days.length === 0 && <p className="text-sm text-slate-500">No payments in this period.</p>}
        {days.map(([d, v]) => <Line key={d} k={d} v={naira(v)} />)}
      </div>
    </div>
  )
}

function Stat({ label, value, tone = 'text-slate-900' }: { label: string; value: string; tone?: string }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <p className="text-sm text-slate-500">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${tone}`}>{value}</p>
    </div>
  )
}
function Block({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5">
      <h3 className="font-bold text-slate-900 mb-3">{title}</h3>
      {rows.length === 0 && <p className="text-sm text-slate-500">Nothing in this period.</p>}
      {rows.map(([k, v]) => <Line key={k} k={k} v={naira(v)} />)}
    </div>
  )
}
function Line({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between py-1.5 text-sm border-b border-slate-50 last:border-0"><span className="text-slate-600">{k}</span><span className="font-medium text-slate-900">{v}</span></div>
}
