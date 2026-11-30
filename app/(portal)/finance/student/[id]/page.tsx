import { createClient } from '@/utils/supabase/server'
import { getSession } from '@/utils/supabase/auth'
import { notFound } from 'next/navigation'
import { naira, fullName, methodLabel } from '@/utils/format'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import PrintButton from '@/app/(portal)/results/student/[id]/PrintButton'
import ReverseButton from './ReverseButton'
import OpeningBalanceForm from './OpeningBalanceForm'

const label: Record<string, string> = { charge: 'Fee charged', opening_balance: 'Balance brought forward', payment: 'Payment' }

export default async function StudentStatementPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const session = await getSession()
  const { id } = await params
  const canReverse = session?.role === 'admin' || session?.role === 'proprietor'

  const [{ data: studentRaw }, { data: entries }, { data: bal }] = await Promise.all([
    supabase.from('students')
      .select('id, admission_number, profiles:student_profile_link(first_name, last_name, phone_number), classes(name)')
      .eq('id', id).single(),
    supabase.from('student_ledger').select('*').eq('student_id', id).order('created_at', { ascending: true }),
    supabase.from('student_balances').select('total_charged, total_paid, balance').eq('student_id', id).single(),
  ])
  if (!studentRaw) notFound()
  const student: any = studentRaw

  const rows = entries || []
  const reversedIds = new Set(rows.filter(r => r.reverses_id).map(r => r.reverses_id as string))

  // Running balance: positive = owes
  let running = 0
  const view = rows.map(r => {
    const sign = (r.entry_type === 'payment' ? -1 : 1) * (r.reverses_id ? -1 : 1)
    running += sign * Number(r.amount)
    return { ...r, sign, running }
  })

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center justify-between gap-4 mb-6 print:hidden">
        <div className="flex items-center gap-4">
          <Link href="/finance/owing" className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ArrowLeft className="w-6 h-6" /></Link>
          <h1 className="text-2xl font-bold text-slate-900">Fee statement</h1>
        </div>
        <div className="flex gap-2">
          <Link href={`/finance/record?student=${id}`} className="px-4 py-2 bg-green-700 text-white rounded-lg font-bold hover:bg-green-800 text-sm">Record payment</Link>
          <PrintButton />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-6 print:border-none print:shadow-none">
        <p className="hidden print:block text-lg font-bold mb-3">Al-Adab School: fee statement</p>
        <div className="flex flex-wrap justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{fullName(student.profiles)}</h2>
            <p className="text-sm text-slate-500">{student.admission_number} · {student.classes?.name}</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400 uppercase font-bold">{Number(bal?.balance ?? 0) > 0 ? 'Owes' : 'Balance'}</p>
            <p className={`text-3xl font-black ${Number(bal?.balance ?? 0) > 0 ? 'text-red-600' : 'text-green-700'}`}>{naira(Math.abs(Number(bal?.balance ?? 0)))}</p>
            {Number(bal?.balance ?? 0) < 0 && <p className="text-xs text-green-700">paid ahead</p>}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto print:border-none print:shadow-none">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="text-left p-3">Date</th>
              <th className="text-left p-3">Details</th>
              <th className="text-right p-3">Charged</th>
              <th className="text-right p-3">Paid</th>
              <th className="text-right p-3">Balance</th>
              {canReverse && <th className="p-3 print:hidden" />}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {view.map(r => {
              const isDebit = r.sign > 0
              const struck = reversedIds.has(r.id)
              return (
                <tr key={r.id} className={struck ? 'text-slate-400' : ''}>
                  <td className="p-3 whitespace-nowrap">{(r.paid_on || r.created_at).slice(0, 10)}</td>
                  <td className="p-3">
                    <span className={struck ? 'line-through' : ''}>
                      {r.reverses_id ? 'Reversal: ' : ''}{label[r.entry_type]}{r.term ? ` (${r.term})` : ''}
                      {r.entry_type === 'payment' && r.method ? ` · ${methodLabel[r.method] || r.method}` : ''}
                    </span>
                    {r.description && <p className="text-xs text-slate-400">{r.description}</p>}
                    {r.reason && <p className="text-xs text-red-500">Reason: {r.reason}</p>}
                    {r.receipt_no && !r.reverses_id && <Link href={`/finance/receipt/${r.id}`} className="text-xs text-green-700 hover:underline print:hidden">{r.receipt_no}</Link>}
                  </td>
                  <td className="p-3 text-right">{isDebit ? naira(r.amount) : ''}</td>
                  <td className="p-3 text-right">{!isDebit ? naira(r.amount) : ''}</td>
                  <td className="p-3 text-right font-medium">{naira(r.running)}</td>
                  {canReverse && (
                    <td className="p-3 text-right print:hidden">
                      {!r.reverses_id && !struck && <ReverseButton entryId={r.id} />}
                    </td>
                  )}
                </tr>
              )
            })}
            {view.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-slate-500">Nothing on this account yet.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="mt-8 print:hidden">
        <OpeningBalanceForm studentId={id} />
      </div>
    </div>
  )
}
