import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import { naira, fullName, methodLabel } from '@/utils/format'
import { CheckCircle2, XCircle } from 'lucide-react'
import Link from 'next/link'
import PrintButton from '@/app/(portal)/results/student/[id]/PrintButton'

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { id } = await params

  const { data: payment } = await supabase
    .from('student_ledger')
    .select(`
      *,
      students (
        id, admission_number,
        profiles:student_profile_link (first_name, last_name),
        classes (name)
      ),
      academic_sessions (name),
      money_accounts (name)
    `)
    .eq('id', id)
    .eq('entry_type', 'payment')
    .is('reverses_id', null)
    .single()

  if (!payment) notFound()

  const [{ data: reversal }, { data: bal }] = await Promise.all([
    supabase.from('student_ledger').select('reason, created_at').eq('reverses_id', id).maybeSingle(),
    supabase.from('student_balances').select('balance').eq('student_id', payment.student_id).single(),
  ])
  const reversed = !!reversal

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 print:p-0 print:max-w-none">
      <div className="flex items-center justify-between mb-6 print:hidden">
        <Link href="/finance" className="text-sm font-medium text-slate-500 hover:text-slate-900">&larr; Back to Finance</Link>
        <PrintButton />
      </div>

      <div className="bg-white border border-slate-200 shadow-sm overflow-hidden print:border-none print:shadow-none">
        <div className="bg-green-800 text-white p-8 text-center print:bg-white print:text-black print:border-b print:border-black">
          <h1 className="text-2xl font-bold uppercase tracking-widest">Al-Adab School</h1>
          <p className="text-green-200 text-sm mt-1 print:text-slate-600">Official payment receipt</p>
        </div>

        <div className="p-8">
          <div className="flex justify-between items-end border-b border-slate-100 pb-6 mb-6">
            <div>
              <p className="text-xs text-slate-400 uppercase font-bold">Receipt no.</p>
              <p className="text-lg font-mono font-bold text-slate-900">{payment.receipt_no}</p>
            </div>
            {reversed ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-bold uppercase"><XCircle className="w-3 h-3" /> Cancelled</span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 text-green-700 text-xs font-bold uppercase"><CheckCircle2 className="w-3 h-3" /> Paid</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-y-6 gap-x-4 mb-8">
            <Field label="Student" value={fullName(payment.students?.profiles)} />
            <Field label="Admission no." value={payment.students?.admission_number} mono />
            <Field label="Class" value={payment.students?.classes?.name} />
            <Field label="Session / term" value={`${payment.academic_sessions?.name ?? ''} · ${payment.term ?? ''}`} />
            <Field label="Date paid" value={payment.paid_on ? new Date(payment.paid_on).toDateString() : ''} />
            <Field label="Method" value={`${methodLabel[payment.method] || payment.method} → ${payment.money_accounts?.name ?? ''}`} />
            {payment.payer_name && <Field label="Paid by" value={payment.payer_name} />}
            {payment.description && <Field label="Note" value={payment.description} />}
          </div>

          <div className={`rounded-xl p-6 text-center border ${reversed ? 'bg-red-50 border-red-100' : 'bg-slate-50 border-slate-100'} print:border-slate-300`}>
            <p className="text-xs text-slate-500 uppercase font-bold mb-1">Amount paid</p>
            <p className={`text-4xl font-black ${reversed ? 'text-red-700 line-through' : 'text-slate-900'}`}>{naira(payment.amount)}</p>
            {!reversed && bal && (
              <p className="text-sm text-slate-500 mt-3">
                {Number(bal.balance) > 0 ? <>Balance still owing: <strong className="text-slate-800">{naira(bal.balance)}</strong></> : 'Account fully paid up'}
              </p>
            )}
            {reversed && <p className="text-sm text-red-700 mt-3">Cancelled: {reversal?.reason}</p>}
          </div>
        </div>

        <div className="p-8 border-t border-slate-100 print:mt-12 flex justify-between items-end">
          <div className="text-xs text-slate-400">
            <p>Printed {new Date().toLocaleString()}</p>
          </div>
          <div className="text-right">
            <div className="h-10 w-36 border-b border-slate-300 mb-1" />
            <p className="text-[10px] uppercase font-bold text-slate-400">Bursar&apos;s signature</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Field({ label, value, mono }: { label: string; value?: string | null; mono?: boolean }) {
  return (
    <div>
      <p className="text-xs text-slate-400 uppercase font-bold mb-1">{label}</p>
      <p className={`text-slate-900 ${mono ? 'font-mono' : 'font-medium'}`}>{value || '-'}</p>
    </div>
  )
}
