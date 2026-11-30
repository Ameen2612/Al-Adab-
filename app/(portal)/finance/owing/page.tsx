import { createClient } from '@/utils/supabase/server'
import { naira, fullName } from '@/utils/format'
import { ArrowLeft, Download } from 'lucide-react'
import Link from 'next/link'
import PrintButton from '@/app/(portal)/results/student/[id]/PrintButton'

export default async function OwingPage({ searchParams }: { searchParams: Promise<{ classId?: string; q?: string }> }) {
  const supabase = await createClient()
  const { classId, q } = await searchParams

  const [studentsRes, balancesRes, classesRes] = await Promise.all([
    supabase.from('students')
      .select('id, admission_number, current_class_id, profiles:student_profile_link(first_name, last_name, phone_number), classes(name)'),
    supabase.from('student_balances').select('student_id, total_charged, total_paid, balance').gt('balance', 0),
    supabase.from('classes').select('id, name').order('name'),
  ])

  const byId = new Map((studentsRes.data || []).map((s: any) => [s.id, s]))
  const needle = (q || '').trim().toLowerCase()
  const rows = (balancesRes.data || [])
    .map(b => ({ ...b, s: byId.get(b.student_id) as any }))
    .filter(r => r.s)
    .filter(r => !classId || r.s.current_class_id === classId)
    .filter(r => !needle || fullName(r.s.profiles).toLowerCase().includes(needle) || (r.s.admission_number || '').toLowerCase().includes(needle))
    .sort((a, b) => Number(b.balance) - Number(a.balance))

  const total = rows.reduce((s, r) => s + Number(r.balance), 0)
  const csvHref = `/finance/owing/export${classId ? `?classId=${classId}` : ''}`

  return (
    <div className="max-w-5xl mx-auto pb-20">
      <div className="flex items-center justify-between gap-4 mb-6 print:hidden">
        <div className="flex items-center gap-4">
          <Link href="/finance" className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ArrowLeft className="w-6 h-6" /></Link>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Who owes</h1>
            <p className="text-slate-500">{rows.length} student{rows.length === 1 ? '' : 's'} · {naira(total)} outstanding</p>
          </div>
        </div>
        <div className="flex gap-2">
          <a href={csvHref} className="inline-flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"><Download className="w-4 h-4" /> CSV</a>
          <PrintButton />
        </div>
      </div>

      <h1 className="hidden print:block text-xl font-bold mb-4">Al-Adab School: outstanding fees ({new Date().toLocaleDateString()})</h1>

      <form className="flex flex-col sm:flex-row gap-3 mb-6 print:hidden">
        <input name="q" defaultValue={q} placeholder="Search name or admission number" className="flex-1 p-2.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-green-600" />
        <select name="classId" defaultValue={classId || ''} className="p-2.5 border border-slate-200 rounded-lg bg-white">
          <option value="">All classes</option>
          {classesRes.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button className="px-5 py-2.5 bg-green-700 text-white rounded-lg font-bold hover:bg-green-800">Filter</button>
      </form>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left p-3">Student</th>
              <th className="text-left p-3">Class</th>
              <th className="text-right p-3">Charged</th>
              <th className="text-right p-3">Paid</th>
              <th className="text-right p-3">Owes</th>
              <th className="p-3 print:hidden" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map(r => (
              <tr key={r.student_id} className="hover:bg-slate-50">
                <td className="p-3">
                  <Link href={`/finance/student/${r.student_id}`} className="font-medium text-slate-900 hover:text-green-700">{fullName(r.s.profiles)}</Link>
                  <p className="text-xs text-slate-400">{r.s.admission_number}{r.s.profiles?.phone_number ? ` · ${r.s.profiles.phone_number}` : ''}</p>
                </td>
                <td className="p-3 text-slate-600">{r.s.classes?.name}</td>
                <td className="p-3 text-right text-slate-600">{naira(r.total_charged)}</td>
                <td className="p-3 text-right text-slate-600">{naira(r.total_paid)}</td>
                <td className="p-3 text-right font-bold text-red-600">{naira(r.balance)}</td>
                <td className="p-3 text-right print:hidden"><Link href={`/finance/record?student=${r.student_id}`} className="text-green-700 font-medium hover:underline">Record payment</Link></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-500">Nobody owes anything for this filter.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
